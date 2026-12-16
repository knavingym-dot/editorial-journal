import 'dotenv/config';
import { closeDb } from './db.ts';
import { seedDatabaseIfEmpty } from './seed.ts';

async function main() {
  const seeded = await seedDatabaseIfEmpty();
  if (seeded) {
    console.log('Seeded initial authors, essays, and comments.');
  } else {
    console.log('Database already contains data; skipped seeding.');
  }
  closeDb();
}

main().catch((err) => {
  console.error('Failed to seed database:', err);
  closeDb();
  process.exit(1);
});
