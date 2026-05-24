import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const migrationPath = join(__dirname, '../src/db/migrations/001_initial.sql');
const sql = readFileSync(migrationPath, 'utf8');

console.log('Running migration: 001_initial.sql');

try {
  await pool.query(sql);
  console.log('Migration complete');
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exit(1);
} finally {
  await pool.end();
}
