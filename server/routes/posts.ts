import { Router } from 'express';
import type { Response } from 'express';
import { optionalAuth, requireAuth, requireEditor } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { getDb } from '../db.ts';
import {
  ALLOWED_CATEGORIES,
  sanitizeSingleLine,
  validatePostInput,
} from '../validation.ts';

const router = Router();

interface PostRow {
  id: number;
  author_id: number;
  author_name: string;
  author_bio: string;
  author_avatar_url: string;
  title: string;
  subtitle: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string;
  cover_image: string;
  cover_alt: string;
  cover_caption: string;
  cover_credit: string;
  is_featured: number;
  created_at: string;
  updated_at: string;
  comment_count: number;
}

interface CommentRow {
  id: number;
  post_id: number;
  author_id: number;
  author_name: string;
  author_avatar_url: string;
  body: string;
  created_at: string;
}

function parseTagsJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function estimateReadMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function serializePost(row: PostRow) {
  return {
    id: row.id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorBio: row.author_bio,
    authorAvatarUrl: row.author_avatar_url || '',
    title: row.title,
    subtitle: row.subtitle || '',
    excerpt: row.excerpt,
    body: row.body,
    category: row.category,
    tags: parseTagsJson(row.tags),
    coverImage: row.cover_image,
    coverAlt: row.cover_alt || '',
    coverCaption: row.cover_caption || '',
    coverCredit: row.cover_credit || '',
    isFeatured: Boolean(row.is_featured),
    commentCount: Number(row.comment_count || 0),
    readMinutes: estimateReadMinutes(row.body),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const POST_SELECT_COLUMNS = `
  p.id,
  p.author_id,
  u.name AS author_name,
  u.bio AS author_bio,
  u.avatar_url AS author_avatar_url,
  p.title,
  p.subtitle,
  p.excerpt,
  p.body,
  p.category,
  p.tags,
  p.cover_image,
  p.cover_alt,
  p.cover_caption,
  p.cover_credit,
  p.is_featured,
  p.created_at,
  p.updated_at,
  (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
`;

function parsePositiveIntId(rawId: string | string[] | undefined): number | null {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const num = Number(rawId);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function parseBoundedInt(
  raw: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) {
    return fallback;
  }
  const parsed = Number(raw.trim());
  if (!Number.isSafeInteger(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

router.get('/', optionalAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const db = getDb();
    const search = sanitizeSingleLine(req.query.search);
    const category = sanitizeSingleLine(req.query.category);
    const tag = sanitizeSingleLine(req.query.tag).toLowerCase();
    const authorFilter = sanitizeSingleLine(req.query.author);
    const sort = sanitizeSingleLine(req.query.sort).toLowerCase();
    const featuredOnly = sanitizeSingleLine(req.query.featured).toLowerCase() === 'true';
    const limit = parseBoundedInt(req.query.limit, 18, 1, 100);
    const offset = parseBoundedInt(req.query.offset, 0, 0, 10000);

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (authorFilter === 'me') {
      if (!req.user) {
        res.status(401).json({
          error: 'Sign in required to view your own posts.',
        });
        return;
      }
      conditions.push('p.author_id = ?');
      params.push(req.user.id);
    }

    if (category && category.toLowerCase() !== 'all') {
      conditions.push('LOWER(p.category) = LOWER(?)');
      params.push(category);
    }

    if (featuredOnly) {
      conditions.push('p.is_featured = 1');
    }

    if (search) {
      const escapedSearch = search.replace(/[\\%_]/g, (ch) => `\\${ch}`);
      const pattern = `%${escapedSearch}%`;
      conditions.push(
        "(p.title LIKE ? ESCAPE '\\' OR p.subtitle LIKE ? ESCAPE '\\' OR p.excerpt LIKE ? ESCAPE '\\' OR p.body LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR p.tags LIKE ? ESCAPE '\\')"
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    if (tag) {
      const escapedTag = tag.replace(/[\\%_"]/g, (ch) => `\\${ch}`);
      conditions.push("LOWER(p.tags) LIKE ? ESCAPE '\\'");
      params.push(`%"${escapedTag}"%`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const orderClause =
      sort === 'featured'
        ? 'ORDER BY p.is_featured DESC, p.created_at DESC, p.id DESC'
        : 'ORDER BY p.created_at DESC, p.id DESC';

    const countRow = db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         ${whereClause}`
      )
      .get(...params) as { total: number };

    const total = Number(countRow?.total || 0);

    const rows = db
      .prepare(
        `SELECT ${POST_SELECT_COLUMNS}
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         ${whereClause}
         ${orderClause}
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset) as PostRow[];

    const posts = rows.map(serializePost);

    const categoryRows = db
      .prepare(
        'SELECT category, COUNT(*) AS count FROM posts GROUP BY category ORDER BY count DESC'
      )
      .all() as Array<{ category: string; count: number }>;

    const featuredRows = db
      .prepare(
        `SELECT ${POST_SELECT_COLUMNS}
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         WHERE p.is_featured = 1
         ORDER BY p.created_at DESC, p.id DESC
         LIMIT 6`
      )
      .all() as PostRow[];

    res.status(200).json({
      posts,
      total,
      hasMore: offset + posts.length < total,
      limit,
      offset,
      categories: ALLOWED_CATEGORIES,
      categoryCounts: categoryRows,
      featuredPosts: featuredRows.map(serializePost),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const postId = parsePositiveIntId(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT ${POST_SELECT_COLUMNS}
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         WHERE p.id = ?`
      )
      .get(postId) as PostRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const commentRows = db
      .prepare(
        `SELECT
           c.id,
           c.post_id,
           c.author_id,
           u.name AS author_name,
           u.avatar_url AS author_avatar_url,
           c.body,
           c.created_at
         FROM comments c
         INNER JOIN users u ON u.id = c.author_id
         WHERE c.post_id = ?
         ORDER BY c.created_at ASC, c.id ASC`
      )
      .all(postId) as CommentRow[];

    const comments = commentRows.map((c) => ({
      id: c.id,
      postId: c.post_id,
      authorId: c.author_id,
      authorName: c.author_name,
      authorAvatarUrl: c.author_avatar_url || '',
      isPostAuthor: c.author_id === row.author_id,
      body: c.body,
      createdAt: c.created_at,
    }));

    const currentPost = serializePost(row);
    const candidateRows = db
      .prepare(
        `SELECT ${POST_SELECT_COLUMNS}
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         WHERE p.id != ?
         ORDER BY
           CASE WHEN LOWER(p.category) = LOWER(?) THEN 0 ELSE 1 END ASC,
           p.is_featured DESC,
           p.created_at DESC
         LIMIT 24`
      )
      .all(postId, row.category) as PostRow[];

    const currentTagSet = new Set(currentPost.tags.map((t) => t.toLowerCase()));
    const relatedPosts = candidateRows
      .map(serializePost)
      .map((candidate) => {
        const sharedTags = candidate.tags.filter((t) =>
          currentTagSet.has(t.toLowerCase())
        ).length;
        const sameCategory =
          candidate.category.toLowerCase() === currentPost.category.toLowerCase()
            ? 2
            : 0;
        return {
          candidate,
          score: sameCategory + sharedTags * 2 + (candidate.isFeatured ? 0.5 : 0),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry) => entry.candidate);

    res.status(200).json({
      post: currentPost,
      comments,
      relatedPosts,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const validation = validatePostInput(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const {
      title,
      subtitle,
      excerpt,
      body,
      category,
      tags,
      coverImage,
      coverAlt,
      coverCaption,
      coverCredit,
      isFeatured,
    } = validation.data;
    const now = new Date().toISOString();
    const db = getDb();
    const userId = req.user!.id;
    const canFeature = req.user!.role === 'editor' && isFeatured ? 1 : 0;

    const result = db
      .prepare(
        `INSERT INTO posts (
           author_id, title, subtitle, excerpt, body, category, tags,
           cover_image, cover_alt, cover_caption, cover_credit, is_featured,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        title,
        subtitle,
        excerpt,
        body,
        category,
        JSON.stringify(tags),
        coverImage,
        coverAlt,
        coverCaption,
        coverCredit,
        canFeature,
        now,
        now
      );

    const insertedId = Number(result.lastInsertRowid);
    const createdRow = db
      .prepare(
        `SELECT ${POST_SELECT_COLUMNS}
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         WHERE p.id = ?`
      )
      .get(insertedId) as PostRow;

    res.status(201).json({ post: serializePost(createdRow) });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const postId = parsePositiveIntId(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post identifier.' });
      return;
    }

    const db = getDb();
    const existing = db
      .prepare('SELECT id, author_id, is_featured FROM posts WHERE id = ?')
      .get(postId) as { id: number; author_id: number; is_featured: number } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const isEditor = req.user!.role === 'editor';
    if (existing.author_id !== req.user!.id && !isEditor) {
      res.status(403).json({
        error: 'You do not have permission to edit an article authored by another user.',
      });
      return;
    }

    const validation = validatePostInput(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const {
      title,
      subtitle,
      excerpt,
      body,
      category,
      tags,
      coverImage,
      coverAlt,
      coverCaption,
      coverCredit,
      isFeatured,
    } = validation.data;
    const now = new Date().toISOString();
    const nextFeatured = isEditor ? (isFeatured ? 1 : 0) : existing.is_featured;

    db.prepare(
      `UPDATE posts
       SET title = ?, subtitle = ?, excerpt = ?, body = ?, category = ?, tags = ?,
           cover_image = ?, cover_alt = ?, cover_caption = ?, cover_credit = ?,
           is_featured = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      subtitle,
      excerpt,
      body,
      category,
      JSON.stringify(tags),
      coverImage,
      coverAlt,
      coverCaption,
      coverCredit,
      nextFeatured,
      now,
      postId
    );

    const updatedRow = db
      .prepare(
        `SELECT ${POST_SELECT_COLUMNS}
         FROM posts p
         INNER JOIN users u ON u.id = p.author_id
         WHERE p.id = ?`
      )
      .get(postId) as PostRow;

    res.status(200).json({ post: serializePost(updatedRow) });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/featured',
  requireAuth,
  requireEditor,
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const postId = parsePositiveIntId(req.params.id);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post identifier.' });
        return;
      }

      const rawBody = (req.body && typeof req.body === 'object'
        ? req.body
        : {}) as Record<string, unknown>;
      if (typeof rawBody.isFeatured !== 'boolean') {
        res.status(400).json({ error: 'Please provide isFeatured as a boolean.' });
        return;
      }

      const db = getDb();
      const existing = db
        .prepare('SELECT id FROM posts WHERE id = ?')
        .get(postId) as { id: number } | undefined;

      if (!existing) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }

      db.prepare('UPDATE posts SET is_featured = ?, updated_at = ? WHERE id = ?').run(
        rawBody.isFeatured ? 1 : 0,
        new Date().toISOString(),
        postId
      );

      const updatedRow = db
        .prepare(
          `SELECT ${POST_SELECT_COLUMNS}
           FROM posts p
           INNER JOIN users u ON u.id = p.author_id
           WHERE p.id = ?`
        )
        .get(postId) as PostRow;

      res.status(200).json({ post: serializePost(updatedRow) });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const postId = parsePositiveIntId(req.params.id);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post identifier.' });
        return;
      }

      const db = getDb();
      const existing = db
        .prepare('SELECT id, author_id FROM posts WHERE id = ?')
        .get(postId) as { id: number; author_id: number } | undefined;

      if (!existing) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }

      if (existing.author_id !== req.user!.id && req.user!.role !== 'editor') {
        res.status(403).json({
          error:
            'You do not have permission to delete an article authored by another user.',
        });
        return;
      }

      db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
      res.status(200).json({ message: 'Post deleted successfully.', id: postId });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
