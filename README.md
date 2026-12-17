# Folio & Ink — Independent Editorial Magazine Platform

**Folio & Ink** is a full-stack independent magazine and editorial publishing platform built with React, TypeScript, Tailwind CSS, Express, and SQLite. Visitors can freely browse the homepage, explore six dedicated editorial sections (**Essays**, **Architecture**, **Design & Print**, **Field Notes**, **Technology**, and **Culture**), search by title or topic, sort by newest or featured, paginate through **126 original seeded articles**, read full articles with related stories, register and log in to publish or comment, and curate featured stories from a role-based Editorial Desk.

---

## Prerequisites

- **Node.js** `22.x` or newer
- **npm** for dependency installation

---

## Project Structure

```
.
├── server.ts                    # Express server + Vite dev middleware / static prod serving
├── server/
│   ├── db.ts                    # SQLite connection manager (WAL + FK enforcement) & migration runner
│   ├── auth.ts                  # scrypt password hashing, session tokens, requireAuth / optionalAuth / requireEditor
│   ├── validation.ts            # Server-side input validation & sanitization
│   ├── seed.ts                  # Idempotent seed runner for 10 contributors & 126 original articles
│   ├── seed-data/               # Modular original articles (21 per section across 6 sections)
│   ├── migrate.ts               # Standalone migration CLI (`npm run db:migrate`)
│   ├── seed-cli.ts              # Standalone seed CLI (`npm run db:seed`)
│   ├── migrations/
│   │   ├── 001_initial.sql      # Relational schema (users, sessions, posts, comments)
│   │   ├── 002_user_avatars.sql # Profile avatar column on users
│   │   └── 003_editorial_magazine.sql # Roles, subtitles, featured flag, image alt/caption/credit
│   └── routes/
│       ├── auth.ts              # /api/auth/*
│       ├── posts.ts             # /api/posts/* (public read, protected author/editor write & curation)
│       └── comments.ts          # /api/posts/:postId/comments & /api/comments/:id
├── src/
│   ├── api/client.ts            # Typed REST API client with cookie + in-memory Bearer session handling
│   ├── assets/images/           # Local licensed editorial photography & contributor portraits
│   ├── components/              # Header, ArticleCard, SectionPage, PostDetail, PostEditor, MyPostsView, EditorialDeskView, AuthPage
│   ├── types.ts                 # Shared TypeScript interfaces & section metadata
│   ├── App.tsx                  # Magazine homepage, section routing, reader & editorial workflows
│   └── index.css                # Tailwind CSS v4 + editorial typography tokens
├── .env.example                 # Example environment variables (no real credentials)
└── package.json
```

---

## Setup & Configuration

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` if customizing defaults:
   ```bash
   cp .env.example .env
   ```
   Variables:
   - `PORT` — Server listening port (defaults to `3000`).
   - `DATABASE_PATH` — Path to the SQLite database file (defaults to `./data/blog.db`).
   - `SEED_AUTHOR_PASSWORD` *(optional)* — Password assigned to seeded contributor accounts during seeding (defaults to `FolioReader2026!`).

3. **Initialize database schema & seed 126 articles**
   The server automatically applies pending SQL migrations and idempotently inserts any missing contributors and seed articles on startup. You can also run these commands manually:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   **Seeded Accounts** *(default password `FolioReader2026!` unless overridden by `SEED_AUTHOR_PASSWORD`)*:
   - **Managing Editor** (`role: 'editor'`): `clara@folioandink.org` — full access to curate featured stories and edit or delete any article or comment across the magazine.
   - **Contributing Authors** (`role: 'author'`): `julian@folioandink.org`, `sora@folioandink.org`, `mateo@folioandink.org`, `nadine@folioandink.org`, and 5 additional contributors.

4. **Run the application**
   - **Development** (Express API + Vite middleware on port 3000):
     ```bash
     npm run dev
     ```
   - **Production build & start**:
     ```bash
     npm run build
     NODE_ENV=production npm start
     ```
   - **Vercel deployment**:
     `vercel.json` and `api/index.ts` configure Vercel to build the Vite frontend into `dist/`, route `/api/*` requests to the Express serverless handler (`/api/index.ts`), and rewrite client SPA routes (`/section/*`, `/posts/*`, etc.) to `/index.html`. On Vercel, SQLite automatically uses `/tmp/folio-and-ink/blog.db` because the deployment bundle directory is read-only.

---

## Database Schema (`server/migrations/`)

- **`users`**: `id`, `name`, `email` (unique, case-insensitive), `password_hash`, `bio`, `avatar_url`, `role` (`'author' | 'editor'`), `created_at`
- **`sessions`**: `id`, `user_id` (FK -> `users.id`), `token_hash` (SHA-256 of opaque session token), `expires_at`, `created_at`
- **`posts`**: `id`, `author_id` (FK -> `users.id`), `title`, `subtitle`, `excerpt`, `body`, `category`, `tags` (JSON array), `cover_image`, `cover_alt`, `cover_caption`, `cover_credit`, `is_featured`, `created_at`, `updated_at`
- **`comments`**: `id`, `post_id` (FK -> `posts.id` ON DELETE CASCADE), `author_id` (FK -> `users.id` ON DELETE CASCADE), `body`, `created_at`

---

## API Reference

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `'author'` account (`name`, `email`, `password`, `confirmPassword`, optional `bio`, `avatarUrl` or `avatarImageData`). Returns `201` (or `409` on duplicate email). |
| `POST` | `/api/auth/login` | Public | Verify credentials, create a server-side session, set an `HttpOnly` session cookie, and return `200` (`401` on invalid credentials). |
| `PUT` | `/api/auth/avatar` | Required | Upload a PNG/JPEG/WebP avatar image (<= 1 MB), set an `https://` avatar URL, or clear to revert to the generated monogram fallback (`200`). |
| `GET` | `/api/avatars/:filename` | Public | Serve validated uploaded user avatar files stored under `data/avatars/` with `X-Content-Type-Options: nosniff`. |
| `POST` | `/api/auth/logout` | Required | Revoke the active session token in SQLite and clear the session cookie (`200`). |
| `GET` | `/api/auth/me` | Required | Restore and return the authenticated user's profile including `role` (`200`), or `401` when signed out. |

### Articles, Sections, Curation & Comments
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Public (`author=me` requires auth) | Paginated library listing (`limit`, `offset`, `total`, `hasMore`, `categoryCounts`, `featuredPosts`); supports `?category=`, `?search=`, `?tag=`, `?featured=true`, and `?sort=newest\|featured`. |
| `GET` | `/api/posts/:id` | Public | Fetch full article details, author metadata, ordered comments, and up to 3 `relatedPosts` matched by category and shared tags. |
| `POST` | `/api/posts` | Required | Publish a new article owned by the signed-in user (`201`). Only `editor` accounts can set `isFeatured: true`. |
| `PUT` | `/api/posts/:id` | Owner or Editor | Update an article (`403` if authored by another user and not an editor). |
| `PATCH` | `/api/posts/:id/featured` | Editor only | Curate or unfeature an article for the homepage showcase (`403` for non-editors). |
| `DELETE` | `/api/posts/:id` | Owner or Editor | Delete an article and cascade-remove its comments (`403` otherwise). |
| `GET` | `/api/posts/:postId/comments` | Public | Fetch all comments for an article (`404` if missing). |
| `POST` | `/api/posts/:postId/comments` | Required | Add a validated comment (`2`–`2000` chars) to an article (`201`). |
| `DELETE` | `/api/comments/:id` | Comment author, Article author, or Editor | Remove a comment (`403` otherwise). |

---

## Known Limitations

- **Vercel Serverless Persistence**: On Vercel Serverless Functions (`VERCEL=1`), SQLite runs in `/tmp/folio-and-ink/blog.db` and seeds the 10 contributors and 126 articles automatically on cold start; however, `/tmp` is ephemeral across cold starts and separate serverless instances, so new user registrations or posts on Vercel are temporary unless connected to an external database. Running `npm start` on a persistent Node host keeps `./data/blog.db` permanently on disk.
- **Image hosting**: Bundled editorial photography is stored locally under `src/assets/images/`; authors supplying external `https://` cover URLs rely on third-party image hosts remaining reachable (the UI gracefully renders a typographic fallback if an external URL fails to load).
- **Pagination offset stability**: `Load more` uses offset pagination, so if an editor publishes or deletes an article mid-scroll, reloading the feed refreshes page boundaries cleanly.
