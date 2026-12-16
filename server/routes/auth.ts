import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import type { Response } from 'express';
import {
  clearSessionCookie,
  createSession,
  hashPassword,
  requireAuth,
  revokeSessionByHash,
  setSessionCookie,
  verifyPassword,
} from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { getDb, resolveDatabasePath } from '../db.ts';
import {
  parseAvatarImageData,
  sanitizeImageUrl,
  sanitizeSingleLine,
  validateLoginInput,
  validateRegisterInput,
} from '../validation.ts';

const router = Router();

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  bio: string;
  avatar_url: string;
  role: string;
  created_at: string;
}

export function getAvatarsDir(): string {
  const dbDir = path.dirname(resolveDatabasePath());
  return path.resolve(dbDir, 'avatars');
}

function saveAvatarFile(
  userId: number,
  buffer: Buffer,
  ext: 'png' | 'jpg' | 'webp'
): string {
  const avatarsDir = getAvatarsDir();
  if (!fs.existsSync(avatarsDir)) {
    fs.mkdirSync(avatarsDir, { recursive: true });
  }
  const suffix = crypto.randomBytes(8).toString('hex');
  const filename = `${userId}-${suffix}.${ext}`;
  const targetPath = path.resolve(avatarsDir, filename);
  if (!targetPath.startsWith(avatarsDir + path.sep)) {
    throw new Error('Invalid avatar path resolution.');
  }
  fs.writeFileSync(targetPath, buffer);
  return `/api/avatars/${filename}`;
}

router.post('/register', async (req, res: Response, next) => {
  try {
    const validation = validateRegisterInput(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;

    let parsedUpload: { buffer: Buffer; ext: 'png' | 'jpg' | 'webp' } | null =
      null;
    if (typeof body.avatarImageData === 'string' && body.avatarImageData.trim()) {
      const check = parseAvatarImageData(body.avatarImageData);
      if (!check.ok) {
        res.status(400).json({
          error: check.error,
          fieldErrors: { avatarUrl: check.error },
        });
        return;
      }
      parsedUpload = { buffer: check.buffer, ext: check.ext };
    }

    const { name, email, password, bio } = validation.data;
    let finalAvatarUrl = validation.data.avatarUrl;
    const db = getDb();

    const existing = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(email) as { id: number } | undefined;

    if (existing) {
      res.status(409).json({
        error: 'An account with this email address is already registered.',
        fieldErrors: {
          email: 'An account with this email address is already registered.',
        },
      });
      return;
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();

    const result = db
      .prepare(
        'INSERT INTO users (name, email, password_hash, bio, avatar_url, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(name, email, passwordHash, bio, finalAvatarUrl, createdAt);

    const userId = Number(result.lastInsertRowid);

    if (parsedUpload) {
      finalAvatarUrl = saveAvatarFile(
        userId,
        parsedUpload.buffer,
        parsedUpload.ext
      );
      db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(
        finalAvatarUrl,
        userId
      );
    }

    const session = createSession(userId);
    setSessionCookie(req, res, session.token);

    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      user: {
        id: userId,
        name,
        email,
        bio,
        avatarUrl: finalAvatarUrl,
        role: 'author',
        createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res: Response, next) => {
  try {
    const validation = validateLoginInput(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const { email, password } = validation.data;
    const db = getDb();

    const userRow = db
      .prepare(
        'SELECT id, name, email, password_hash, bio, avatar_url, role, created_at FROM users WHERE email = ?'
      )
      .get(email) as UserRow | undefined;

    if (!userRow) {
      res.status(401).json({
        error: 'Invalid email address or password.',
      });
      return;
    }

    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      res.status(401).json({
        error: 'Invalid email address or password.',
      });
      return;
    }

    const session = createSession(userRow.id);
    setSessionCookie(req, res, session.token);

    res.status(200).json({
      token: session.token,
      expiresAt: session.expiresAt,
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        bio: userRow.bio,
        avatarUrl: userRow.avatar_url || '',
        role: userRow.role === 'editor' ? 'editor' : 'author',
        createdAt: userRow.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

function removeOldUploadedAvatar(previousUrl: string, userId: number): void {
  if (!previousUrl || !previousUrl.startsWith('/api/avatars/')) {
    return;
  }
  const filename = previousUrl.slice('/api/avatars/'.length);
  if (!/^[0-9]+-[a-f0-9]+\.(png|jpg|webp)$/.test(filename)) {
    return;
  }
  if (!filename.startsWith(`${userId}-`)) {
    return;
  }
  const avatarsDir = getAvatarsDir();
  const targetPath = path.resolve(avatarsDir, filename);
  if (targetPath.startsWith(avatarsDir + path.sep) && fs.existsSync(targetPath)) {
    try {
      fs.unlinkSync(targetPath);
    } catch {
      // Ignore cleanup failure
    }
  }
}

router.put(
  '/avatar',
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const userId = req.user!.id;
      const previousAvatarUrl = req.user!.avatarUrl || '';
      const db = getDb();
      let nextAvatarUrl = '';

      if (typeof body.avatarImageData === 'string' && body.avatarImageData.trim()) {
        const parsed = parseAvatarImageData(body.avatarImageData);
        if (!parsed.ok) {
          res.status(400).json({ error: parsed.error });
          return;
        }
        nextAvatarUrl = saveAvatarFile(userId, parsed.buffer, parsed.ext);
      } else if (typeof body.avatarUrl === 'string') {
        const raw = sanitizeSingleLine(body.avatarUrl);
        if (raw) {
          const clean = sanitizeImageUrl(raw);
          if (!clean) {
            res.status(400).json({
              error: 'Avatar URL must begin with http:// or https://.',
            });
            return;
          }
          nextAvatarUrl = clean;
        }
      }

      db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(
        nextAvatarUrl,
        userId
      );

      if (previousAvatarUrl && previousAvatarUrl !== nextAvatarUrl) {
        removeOldUploadedAvatar(previousAvatarUrl, userId);
      }

      res.status(200).json({
        user: {
          ...req.user!,
          avatarUrl: nextAvatarUrl,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/logout',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    if (req.authTokenHash) {
      revokeSessionByHash(req.authTokenHash);
    }
    clearSessionCookie(req, res);
    res.status(200).json({ message: 'Logged out successfully.' });
  }
);

router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({ user: req.user });
});

export default router;
