// Owns: all database operations for the readings table
// Does NOT own: AI generation logic, business rules for card selection

const pool = require('./index');

/**
 * Persist a completed reading to the database.
 * cards: array of { archetype, symbol, numeral, role, interpretation }
 */
async function createReading({ sessionId, contextStage, contextChallenge, cards }) {
  const result = await pool.query(
    `INSERT INTO readings (session_id, context_stage, context_challenge, cards)
     VALUES ($1, $2, $3, $4)
     RETURNING id, session_id, context_stage, context_challenge, cards, created_at`,
    [sessionId, contextStage || null, contextChallenge || null, JSON.stringify(cards)]
  );
  return result.rows[0];
}

/**
 * Fetch a single reading by ID (for revisiting past draws).
 */
async function getReadingById(id) {
  const result = await pool.query(
    `SELECT id, session_id, context_stage, context_challenge, cards, created_at
     FROM readings WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Fetch recent readings for a session (user's history).
 */
async function getReadingsBySession(sessionId, limit = 10) {
  const result = await pool.query(
    `SELECT id, session_id, context_stage, context_challenge, cards, created_at
     FROM readings WHERE session_id = $1
     ORDER BY created_at DESC LIMIT $2`,
    [sessionId, limit]
  );
  return result.rows;
}

module.exports = { createReading, getReadingById, getReadingsBySession };
