// Owns: readings_analytics table queries
// Does NOT own: any other tables, business logic, or external services

const pool = require('./index');

/**
 * Log a single analytics event.
 * @param {string} eventType — one of: page_view, reading_started, reading_completed, blueprint_clicked
 * @param {Object} [opts]
 * @param {number} [opts.readingId]
 * @param {string} [opts.userAgent]
 * @param {string} [opts.referrer]
 */
async function logEvent(eventType, { readingId = null, userAgent = null, referrer = null } = {}) {
  await pool.query(
    `INSERT INTO readings_analytics (event_type, reading_id, user_agent, referrer)
     VALUES ($1, $2, $3, $4)`,
    [eventType, readingId, userAgent, referrer]
  );
}

/**
 * Get daily event counts for the last N days, grouped by event_type and date.
 * @param {number} [days=30]
 * @returns {Array<{date: string, event_type: string, count: number}>}
 */
async function getDailySummary(days = 30) {
  const result = await pool.query(
    `SELECT
       DATE(created_at) AS date,
       event_type,
       COUNT(*) AS count
     FROM readings_analytics
     WHERE created_at >= NOW() - INTERVAL '1 day' * $1
     GROUP BY DATE(created_at), event_type
     ORDER BY date DESC, event_type ASC`,
    [days]
  );
  return result.rows;
}

module.exports = { logEvent, getDailySummary };