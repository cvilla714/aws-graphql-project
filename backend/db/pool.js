require('dotenv').config({ quiet: true });
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

pool.on('error', (err) => console.error('PostgreSQL connection error:', err.message));

module.exports = pool;
