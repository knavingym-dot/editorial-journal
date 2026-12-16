import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getDb } from './db.ts';

const SCRYPT_KEYLEN = 64;
const SCRYPT_COST = 16384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;
const SESSION_TTL_DAYS = 7;
export const SESSION_COOKIE_NAME = 'folio_session';

export type UserRole = 'author' | 'editor';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  bio: string;
  avatarUrl: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  authTokenHash?: string;
}

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(
      password,
      salt,
      SCRYPT_KEYLEN,
      {
        N: SCRYPT_COST,
        r: SCRYPT_BLOCK_SIZE,
        p: SCRYPT_PARALLELIZATION,
      },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
      }
    );
  });
}

export function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      resolve(false);
      return;
    }

    const salt = parts[1];
    const hashHex = parts[2];
    if (!salt || !hashHex) {
      resolve(false);
      return;
    }

    const expectedBuffer = Buffer.from(hashHex, 'hex');
    crypto.scrypt(
      password,
      salt,
      expectedBuffer.length,
      {
        N: SCRYPT_COST,
        r: SCRYPT_BLOCK_SIZE,
        p: SCRYPT_PARALLELIZATION,
      },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        if (derivedKey.length !== expectedBuffer.length) {
          resolve(false);
          return;
        }
        resolve(crypto.timingSafeEqual(derivedKey, expectedBuffer));
      }
    );
  });
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId: number): {
  token: string;
  expiresAt: string;
} {
  const db = getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  db.prepare(
    'DELETE FROM sessions WHERE expires_at <= ?'
  ).run(new Date().toISOString());

  db.prepare(
    'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
  ).run(userId, tokenHash, expiresAt);

  return { token, expiresAt };
}

export function revokeSessionByHash(tokenHash: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.secure;
}

export function setSessionCookie(
  req: Request,
  res: Response,
  token: string
): void {
  const maxAgeSeconds = SESSION_TTL_DAYS * 24 * 60 * 60;
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const match = /^Bearer\s+([a-fA-F0-9]{32,128})$/.exec(authHeader.trim());
  return match ? match[1] : null;
}

function extractCookieToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return null;
  }
  const segments = cookieHeader.split(';');
  for (const segment of segments) {
    const idx = segment.indexOf('=');
    if (idx === -1) continue;
    const key = segment.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      const val = segment.slice(idx + 1).trim();
      if (/^[a-fA-F0-9]{32,128}$/.test(val)) {
        return val;
      }
      return null;
    }
  }
  return null;
}

function isValidSameOriginOrAjax(req: Request): boolean {
  const xrw = req.headers['x-requested-with'];
  if (typeof xrw === 'string' && xrw.toLowerCase() === 'xmlhttprequest') {
    return true;
  }

  const origin = req.headers.origin;
  const rawHost =
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host']
      : req.headers.host) || '';
  const expectedHost = rawHost.split(',')[0].trim().toLowerCase();

  if (typeof origin === 'string' && expectedHost) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === expectedHost;
    } catch {
      return false;
    }
  }

  return false;
}

function resolveUserFromToken(token: string): {
  user: AuthenticatedUser;
  tokenHash: string;
} | null {
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.bio, u.avatar_url, u.role, u.created_at, s.expires_at
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: number;
        name: string;
        email: string;
        bio: string;
        avatar_url: string;
        role: string;
        created_at: string;
        expires_at: string;
      }
    | undefined;

  if (!row) {
    return null;
  }

  if (row.expires_at <= nowIso) {
    revokeSessionByHash(tokenHash);
    return null;
  }

  return {
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio,
      avatarUrl: row.avatar_url || '',
      role: row.role === 'editor' ? 'editor' : 'author',
      createdAt: row.created_at,
    },
    tokenHash,
  };
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const bearerToken = extractBearerToken(req);
  const cookieToken = bearerToken ? null : extractCookieToken(req);
  const token = bearerToken || cookieToken;

  if (!token) {
    res.status(401).json({
      error: 'Authentication required. Please log in to continue.',
    });
    return;
  }

  // Enforce CSRF check on mutating requests authenticated solely via cookie
  if (!bearerToken && cookieToken) {
    const method = req.method.toUpperCase();
    if (
      method === 'POST' ||
      method === 'PUT' ||
      method === 'PATCH' ||
      method === 'DELETE'
    ) {
      if (!isValidSameOriginOrAjax(req)) {
        res.status(403).json({
          error: 'Request origin check failed. Please refresh and try again.',
        });
        return;
      }
    }
  }

  const resolved = resolveUserFromToken(token);
  if (!resolved) {
    if (cookieToken) {
      clearSessionCookie(req, res);
    }
    res.status(401).json({
      error: 'Your session is invalid or has expired. Please log in again.',
    });
    return;
  }

  req.user = resolved.user;
  req.authTokenHash = resolved.tokenHash;
  next();
}

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const bearerToken = extractBearerToken(req);
  const cookieToken = bearerToken ? null : extractCookieToken(req);
  const token = bearerToken || cookieToken;

  if (token) {
    const resolved = resolveUserFromToken(token);
    if (resolved) {
      req.user = resolved.user;
      req.authTokenHash = resolved.tokenHash;
    }
  }

  next();
}

export function requireEditor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Authentication required. Please log in to continue.',
    });
    return;
  }
  if (req.user.role !== 'editor') {
    res.status(403).json({
      error: 'Editorial permissions are required for this action.',
    });
    return;
  }
  next();
}
