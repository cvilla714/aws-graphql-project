import fs from 'node:fs';
import pool from './pool.js';

async function migrate() {
  await pool.query(fs.readFileSync(new URL('schema.sql', import.meta.url), 'utf8'));
  await pool.end();
  console.log('Database tables are ready.');
}

migrate().catch((err) => {
  console.error('Could not prepare the database:', err.message);
  process.exit(1);
});
