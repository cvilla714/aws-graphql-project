import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

pool.on('error', (err) => console.error('PostgreSQL connection error:', err.message));

export default pool;
