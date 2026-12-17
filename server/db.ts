import Database from 'better-sqlite3';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultDbPath = path.resolve(process.cwd(), 'data', 'blog.db');

export function resolveDatabasePath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(process.cwd(), configured);
  }

  // Vercel Serverless Functions mount the project bundle read-only; use /tmp for SQLite
  if (process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV)) {
    return path.join(os.tmpdir(), 'folio-and-ink', 'blog.db');
  }

  return defaultDbPath;
}

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDatabasePath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  dbInstance = db;
  return db;
}

function resolveMigrationsDir(): string | null {
  const localDir = path.resolve(__dirname, 'migrations');
  if (fs.existsSync(localDir)) {
    return localDir;
  }
  const cwdDir = path.resolve(process.cwd(), 'server', 'migrations');
  if (fs.existsSync(cwdDir)) {
    return cwdDir;
  }
  return null;
}

export function runMigrations(db: Database.Database = getDb()): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const migrationsDir = resolveMigrationsDir();
  if (!migrationsDir) {
    return [];
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const checkStmt = db.prepare(
    'SELECT version FROM schema_migrations WHERE version = ?'
  );
  const insertStmt = db.prepare(
    'INSERT INTO schema_migrations (version) VALUES (?)'
  );

  const appliedNow: string[] = [];

  for (const file of files) {
    const existing = checkStmt.get(file) as { version: string } | undefined;
    if (existing) {
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const applyTransaction = db.transaction(() => {
      db.exec(sql);
      insertStmt.run(file);
    });
    applyTransaction();
    appliedNow.push(file);
  }

  return appliedNow;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
