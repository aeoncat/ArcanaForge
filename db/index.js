// Owns: database connection pool (single Pool instance for entire app)
// Does NOT own: query logic — that lives in entity-specific files (db/readings.js, etc.)

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false },
});

module.exports = pool;
