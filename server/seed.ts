import { hashPassword } from './auth.ts';
import { getDb, runMigrations } from './db.ts';
import { ARCHITECTURE_ARTICLES } from './seed-data/architecture.ts';
import { SEED_CONTRIBUTORS } from './seed-data/contributors.ts';
import type { SeedArticle } from './seed-data/contributors.ts';
import { CULTURE_ARTICLES } from './seed-data/culture.ts';
import { DESIGN_PRINT_ARTICLES } from './seed-data/design-print.ts';
import { ESSAYS_ARTICLES } from './seed-data/essays.ts';
import { FIELD_NOTES_ARTICLES } from './seed-data/field-notes.ts';
import { TECHNOLOGY_ARTICLES } from './seed-data/technology.ts';

const ALL_SEED_ARTICLES: SeedArticle[] = [
  ...ESSAYS_ARTICLES,
  ...ARCHITECTURE_ARTICLES,
  ...DESIGN_PRINT_ARTICLES,
  ...FIELD_NOTES_ARTICLES,
  ...TECHNOLOGY_ARTICLES,
  ...CULTURE_ARTICLES,
];

function deriveSeedExcerpt(article: SeedArticle): string {
  const source = article.subtitle.trim();
  if (source) {
    return source.length <= 280 ? source : `${source.slice(0, 277).trimEnd()}...`;
  }
  const plain = article.body
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length <= 200 ? plain : `${plain.slice(0, 197).trimEnd()}...`;
}

export async function seedDatabaseIfEmpty(): Promise<boolean> {
  const db = getDb();
  runMigrations(db);

  const selectUserStmt = db.prepare(
    'SELECT id, role FROM users WHERE LOWER(email) = LOWER(?)'
  );
  const existingMissingContributors = SEED_CONTRIBUTORS.filter(
    (c) => !selectUserStmt.get(c.email)
  );

  let hashedDemoPassword = '';
  if (existingMissingContributors.length > 0) {
    const demoPassword =
      process.env.SEED_AUTHOR_PASSWORD || 'FolioReader2026!';
    hashedDemoPassword = await hashPassword(demoPassword);
  }

  const insertUserStmt = db.prepare(
    `INSERT INTO users (name, email, password_hash, bio, avatar_url, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const promoteEditorStmt = db.prepare(
    "UPDATE users SET role = 'editor' WHERE id = ? AND role != 'editor'"
  );

  const contributorIdByEmail = new Map<string, number>();

  for (const contributor of SEED_CONTRIBUTORS) {
    const existing = selectUserStmt.get(contributor.email) as
      | { id: number; role: string }
      | undefined;

    if (existing) {
      if (contributor.role === 'editor' && existing.role !== 'editor') {
        promoteEditorStmt.run(existing.id);
      }
      contributorIdByEmail.set(contributor.email.toLowerCase(), existing.id);
    } else {
      const inserted = insertUserStmt.run(
        contributor.name,
        contributor.email.toLowerCase(),
        hashedDemoPassword,
        contributor.bio,
        contributor.avatarUrl,
        contributor.role,
        contributor.createdAt
      );
      contributorIdByEmail.set(
        contributor.email.toLowerCase(),
        Number(inserted.lastInsertRowid)
      );
    }
  }

  const existingTitleRows = db
    .prepare('SELECT id, LOWER(title) AS title_lower FROM posts')
    .all() as Array<{ id: number; title_lower: string }>;
  const existingPostIdByTitle = new Map<string, number>(
    existingTitleRows.map((row) => [row.title_lower, row.id])
  );

  const insertPostStmt = db.prepare(
    `INSERT INTO posts (
       author_id, title, subtitle, excerpt, body, category, tags,
       cover_image, cover_alt, cover_caption, cover_credit, is_featured,
       created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  let insertedPostsCount = 0;
  const fallbackAuthorId =
    contributorIdByEmail.get('clara@folioandink.org') ||
    Array.from(contributorIdByEmail.values())[0];

  const insertArticlesTx = db.transaction(() => {
    for (const article of ALL_SEED_ARTICLES) {
      const normalizedTitle = article.title.trim().toLowerCase();
      if (existingPostIdByTitle.has(normalizedTitle)) {
        continue;
      }
      const authorId =
        contributorIdByEmail.get(article.authorEmail.toLowerCase()) ||
        fallbackAuthorId;

      const result = insertPostStmt.run(
        authorId,
        article.title.trim(),
        article.subtitle.trim(),
        deriveSeedExcerpt(article),
        article.body.trim(),
        article.category,
        JSON.stringify(article.tags),
        article.coverImage,
        article.coverAlt.trim(),
        article.coverCaption.trim(),
        article.coverCredit.trim(),
        article.isFeatured ? 1 : 0,
        article.createdAt,
        article.createdAt
      );
      existingPostIdByTitle.set(
        normalizedTitle,
        Number(result.lastInsertRowid)
      );
      insertedPostsCount += 1;
    }
  });

  insertArticlesTx();

  const commentCountRow = db
    .prepare('SELECT COUNT(*) AS count FROM comments')
    .get() as { count: number };

  if (commentCountRow.count === 0) {
    const insertCommentStmt = db.prepare(
      'INSERT INTO comments (post_id, author_id, body, created_at) VALUES (?, ?, ?, ?)'
    );

    const claraId = contributorIdByEmail.get('clara@folioandink.org');
    const julianId = contributorIdByEmail.get('julian@folioandink.org');
    const soraId = contributorIdByEmail.get('sora@folioandink.org');
    const mateoId = contributorIdByEmail.get('mateo@folioandink.org');
    const nadineId = contributorIdByEmail.get('nadine@folioandink.org');

    const post1Id = existingPostIdByTitle.get(
      'rooms built for morning light: why civic libraries still matter'
    );
    const post2Id = existingPostIdByTitle.get(
      'what metal type still teaches us about digital measure and rhythm'
    );
    const post3Id = existingPostIdByTitle.get(
      'notes from the north headland: maintaining instruments at the edge of the sea'
    );
    const techPostId = existingPostIdByTitle.get(
      'why plain-text files still outlast a decade of software churn'
    );
    const culturePostId = existingPostIdByTitle.get(
      'repertory houses and the architecture of shared attention'
    );

    const commentTx = db.transaction(() => {
      if (post1Id && julianId && soraId) {
        insertCommentStmt.run(
          post1Id,
          julianId,
          'The point about oak tables aging gracefully resonates deeply. Our local municipal reading room still uses the 1964 ash desks, and the worn edges give the whole space warmth.',
          '2026-12-10T12:15:00.000Z'
        );
        insertCommentStmt.run(
          post1Id,
          soraId,
          'Clerestory light is unmatched for winter reading—zero glare on paper, and you still feel the shifting weather outside.',
          '2026-12-11T09:40:00.000Z'
        );
      }
      if (post2Id && claraId) {
        insertCommentStmt.run(
          post2Id,
          claraId,
          'Keeping digital measure around 65–70 characters makes such an immediate difference in long-form readability.',
          '2026-12-09T10:05:00.000Z'
        );
      }
      if (post3Id && claraId) {
        insertCommentStmt.run(
          post3Id,
          claraId,
          'That dry-stone windbreak detail is wonderful—building with the landscape instead of fighting it.',
          '2026-12-06T14:22:00.000Z'
        );
      }
      if (techPostId && mateoId) {
        insertCommentStmt.run(
          techPostId,
          mateoId,
          'Plain text and SQLite remain the two quiet foundations I still trust for notes meant to survive twenty years.',
          '2026-12-07T15:30:00.000Z'
        );
      }
      if (culturePostId && nadineId) {
        insertCommentStmt.run(
          culturePostId,
          nadineId,
          'Saturday afternoon repertory screenings always leave the lobby humming with real conversation afterward.',
          '2026-12-04T19:10:00.000Z'
        );
      }
    });
    commentTx();
  }

  return existingMissingContributors.length > 0 || insertedPostsCount > 0;
}
