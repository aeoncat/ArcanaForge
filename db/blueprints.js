// Owns: all database operations for blueprint_purchases table
// Does NOT own: Stripe verification, AI generation logic

const pool = require('./index');

/**
 * Record a verified blueprint purchase with generated content.
 */
async function createBlueprintPurchase({ readingId, sessionId, stripeSessionId, customerEmail, blueprintContent }) {
  const result = await pool.query(
    `INSERT INTO blueprint_purchases (reading_id, session_id, stripe_session_id, customer_email, blueprint_content)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (stripe_session_id) DO UPDATE SET blueprint_content = EXCLUDED.blueprint_content
     RETURNING id, reading_id, session_id, stripe_session_id, customer_email, blueprint_content, created_at`,
    [readingId, sessionId, stripeSessionId, customerEmail || null, JSON.stringify(blueprintContent)]
  );
  return result.rows[0];
}

/**
 * Fetch a blueprint purchase by Stripe session ID.
 */
async function getBlueprintByStripeSession(stripeSessionId) {
  const result = await pool.query(
    `SELECT id, reading_id, session_id, stripe_session_id, customer_email, blueprint_content, created_at
     FROM blueprint_purchases WHERE stripe_session_id = $1`,
    [stripeSessionId]
  );
  return result.rows[0] || null;
}

/**
 * Fetch a blueprint purchase by reading ID (latest one).
 */
async function getBlueprintByReadingId(readingId) {
  const result = await pool.query(
    `SELECT id, reading_id, session_id, stripe_session_id, customer_email, blueprint_content, created_at
     FROM blueprint_purchases WHERE reading_id = $1
     ORDER BY created_at DESC LIMIT 1`,
    [readingId]
  );
  return result.rows[0] || null;
}

module.exports = { createBlueprintPurchase, getBlueprintByStripeSession, getBlueprintByReadingId };
