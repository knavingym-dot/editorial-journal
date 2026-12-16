import 'dotenv/config';
import { closeDb, getDb, runMigrations } from './db.ts';

const db = getDb();
const applied = runMigrations(db);

if (applied.length === 0) {
  console.log('Database schema is already up to date.');
} else {
  console.log('Applied migrations:', applied.join(', '));
}

closeDb();
