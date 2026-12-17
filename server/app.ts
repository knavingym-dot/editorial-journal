import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getDb, runMigrations } from './db.ts';
import authRoutes, { getAvatarsDir } from './routes/auth.ts';
import commentRoutes from './routes/comments.ts';
import postRoutes from './routes/posts.ts';
import { seedDatabaseIfEmpty } from './seed.ts';

export async function createApiApp() {
  getDb();
  runMigrations();
  await seedDatabaseIfEmpty();

  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/api/avatars/:filename', (req, res) => {
    const rawName = req.params.filename;
    if (!/^[0-9]+-[a-f0-9]+\.(png|jpg|webp)$/.test(rawName)) {
      res.status(404).json({ error: 'Avatar not found.' });
      return;
    }

    const avatarsDir = getAvatarsDir();
    const targetPath = path.resolve(avatarsDir, rawName);
    if (
      !targetPath.startsWith(avatarsDir + path.sep) ||
      !fs.existsSync(targetPath)
    ) {
      res.status(404).json({ error: 'Avatar not found.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(targetPath);
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api', commentRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    (err: unknown, req: Request, res: Response, next: NextFunction) => {
      if (
        err instanceof SyntaxError &&
        'status' in err &&
        (err as { status?: number }).status === 400
      ) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }

      if (req.path.startsWith('/api')) {
        console.error('API Error:', err);
        res.status(500).json({
          error: 'An unexpected server error occurred. Please try again.',
        });
        return;
      }

      next(err);
    }
  );

  return app;
}
