// Owns: all database operations for the subscribers table
// Does NOT own: email validation logic, business rules around subscriptions

const pool = require('./index');

/**
 * Insert a new subscriber. Fails if email already exists (unique constraint violation).
 * Returns the new row or throws a unique-violation error on duplicate.
 */
async function createSubscriber({ email, source = 'landing_page' }) {
  const result = await pool.query(
    `INSERT INTO subscribers (email, source)
     VALUES ($1, $2)
     RETURNING id, email, source, subscribed_at`,
    [email.toLowerCase().trim(), source]
  );
  return result.rows[0];
}

/**
 * Returns true if an email is already in the subscribers table.
 */
async function emailExists(email) {
  const result = await pool.query(
    `SELECT 1 FROM subscribers WHERE email = $1 LIMIT 1`,
    [email.toLowerCase().trim()]
  );
  return result.rowCount > 0;
}

module.exports = { createSubscriber, emailExists };