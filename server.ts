import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, runMigrations } from './server/db.ts';
import authRoutes, { getAvatarsDir } from './server/routes/auth.ts';
import commentRoutes from './server/routes/comments.ts';
import postRoutes from './server/routes/posts.ts';
import { seedDatabaseIfEmpty } from './server/seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createApp() {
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
    if (!targetPath.startsWith(avatarsDir + path.sep) || !fs.existsSync(targetPath)) {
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

  // Handle JSON parse errors and unexpected server exceptions cleanly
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

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const port = Number(process.env.PORT || 3000);

createApp()
  .then((app) => {
    app.listen(port, '0.0.0.0', () => {
      console.log(`Folio & Ink server listening on http://0.0.0.0:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
