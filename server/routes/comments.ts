import { Router } from 'express';
import type { Response } from 'express';
import { optionalAuth, requireAuth } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { getDb } from '../db.ts';
import { validateCommentInput } from '../validation.ts';

const router = Router();

function parsePositiveIntId(rawId: string | string[] | undefined): number | null {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const num = Number(rawId);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

router.get(
  '/posts/:postId/comments',
  optionalAuth,
  (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const postId = parsePositiveIntId(req.params.postId);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const db = getDb();
    const post = db
      .prepare('SELECT id, author_id FROM posts WHERE id = ?')
      .get(postId) as { id: number; author_id: number } | undefined;

    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT c.id, c.post_id, c.author_id, u.name AS author_name, u.avatar_url AS author_avatar_url, c.body, c.created_at
         FROM comments c
         INNER JOIN users u ON u.id = c.author_id
         WHERE c.post_id = ?
         ORDER BY c.created_at ASC, c.id ASC`
      )
      .all(postId) as Array<{
      id: number;
      post_id: number;
      author_id: number;
      author_name: string;
      author_avatar_url: string;
      body: string;
      created_at: string;
    }>;

    res.status(200).json({
      comments: rows.map((c) => ({
        id: c.id,
        postId: c.post_id,
        authorId: c.author_id,
        authorName: c.author_name,
        authorAvatarUrl: c.author_avatar_url || '',
        isPostAuthor: c.author_id === post.author_id,
        body: c.body,
        createdAt: c.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/posts/:postId/comments',
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const postId = parsePositiveIntId(req.params.postId);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post identifier.' });
        return;
      }

      const db = getDb();
      const post = db
        .prepare('SELECT id, author_id FROM posts WHERE id = ?')
        .get(postId) as { id: number; author_id: number } | undefined;

      if (!post) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }

      const validation = validateCommentInput(req.body);
      if (!validation.ok) {
        res.status(400).json({
          error: validation.error,
          fieldErrors: validation.fieldErrors,
        });
        return;
      }

      const now = new Date().toISOString();
      const user = req.user!;
      const result = db
        .prepare(
          'INSERT INTO comments (post_id, author_id, body, created_at) VALUES (?, ?, ?, ?)'
        )
        .run(postId, user.id, validation.data.body, now);

      const commentId = Number(result.lastInsertRowid);

      res.status(201).json({
        comment: {
          id: commentId,
          postId,
          authorId: user.id,
          authorName: user.name,
          authorAvatarUrl: user.avatarUrl || '',
          isPostAuthor: user.id === post.author_id,
          body: validation.data.body,
          createdAt: now,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/comments/:id',
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const commentId = parsePositiveIntId(req.params.id);
      if (!commentId) {
        res.status(400).json({ error: 'Invalid comment identifier.' });
        return;
      }

      const db = getDb();
      const row = db
        .prepare(
          `SELECT c.id, c.author_id AS comment_author_id, p.author_id AS post_author_id
           FROM comments c
           INNER JOIN posts p ON p.id = c.post_id
           WHERE c.id = ?`
        )
        .get(commentId) as
        | {
            id: number;
            comment_author_id: number;
            post_author_id: number;
          }
        | undefined;

      if (!row) {
        res.status(404).json({ error: 'Comment not found.' });
        return;
      }

      const currentUserId = req.user!.id;
      const isCommentAuthor = row.comment_author_id === currentUserId;
      const isPostAuthor = row.post_author_id === currentUserId;
      const isEditor = req.user!.role === 'editor';

      if (!isCommentAuthor && !isPostAuthor && !isEditor) {
        res.status(403).json({
          error:
            'You can only delete your own comments or moderate comments on your own posts.',
        });
        return;
      }

      db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
      res.status(200).json({
        message: 'Comment deleted successfully.',
        id: commentId,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
