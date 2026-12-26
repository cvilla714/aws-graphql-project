const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function migrate() {
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  await pool.end();
  console.log('Database tables are ready.');
}

migrate().catch((err) => {
  console.error('Could not prepare the database:', err.message);
  process.exit(1);
});
