// Owns: /api/analytics endpoints — log client events and retrieve daily summaries
// Does NOT own: business logic, reading data, billing, or user data

const express = require('express');
const router = express.Router();
const { logEvent, getDailySummary } = require('../db/analytics');

const VALID_EVENTS = ['page_view', 'reading_started', 'reading_completed', 'blueprint_clicked'];

/**
 * POST /api/analytics
 * Log a client-side analytics event.
 * Body: { eventType, readingId?, sessionId? }
 */
router.post('/', async (req, res) => {
  const { eventType, readingId } = req.body;

  if (!eventType || !VALID_EVENTS.includes(eventType)) {
    return res.status(400).json({
      error: `Invalid eventType. Must be one of: ${VALID_EVENTS.join(', ')}`,
    });
  }

  const userAgent = req.get('user-agent') || null;
  const referrer = req.get('referer') || null;

  try {
    await logEvent(eventType, { readingId: readingId || null, userAgent, referrer });
    res.json({ ok: true });
  } catch (err) {
    console.error('[analytics] logEvent failed:', err.message);
    res.status(503).json({ error: 'Failed to log event' });
  }
});

/**
 * GET /api/analytics/summary
 * Returns daily event counts for the last 30 days, grouped by event_type and date.
 */
router.get('/summary', async (req, res) => {
  try {
    const rows = await getDailySummary(30);

    // Pivot: { date: { event_type: count } }
    const byDate = {};
    for (const row of rows) {
      const dateStr = row.date instanceof Date
        ? row.date.toISOString().slice(0, 10)
        : String(row.date).slice(0, 10);
      if (!byDate[dateStr]) byDate[dateStr] = {};
      byDate[dateStr][row.event_type] = parseInt(row.count, 10);
    }

    // Totals
    const totals = {};
    for (const row of rows) {
      totals[row.event_type] = (totals[row.event_type] || 0) + parseInt(row.count, 10);
    }

    res.json({
      daily: Object.entries(byDate)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([date, events]) => ({ date, ...events })),
      totals,
    });
  } catch (err) {
    console.error('[analytics] getDailySummary failed:', err.message);
    res.status(503).json({ error: 'Failed to retrieve analytics summary' });
  }
});

module.exports = router;