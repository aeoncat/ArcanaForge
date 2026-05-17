// Owns: /api/subscribe endpoint — email capture for newsletter/waitlist
// Does NOT own: AI client, archetype logic, blueprint purchase flow

const express = require('express');
const router = express.Router();
const { createSubscriber, emailExists } = require('../db/subscribers');

/**
 * Simple email format validation.
 */
function isValidEmail(email) {
  return typeof email === 'string' &&
    email.length >= 5 &&
    email.length <= 254 &&
    /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
}

/**
 * POST /api/subscribe
 * Body: { email, source? }
 * Returns 200 on success, 409 if already subscribed, 400 on invalid input,
 * 503 on DB failure.
 */
router.post('/', async (req, res) => {
  const { email, source } = req.body || {};

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({
      error: 'Please provide a valid email address.',
    });
  }

  const trimmed = email.toLowerCase().trim();

  try {
    if (await emailExists(trimmed)) {
      return res.status(409).json({
        error: "You're already on the list! Check your inbox tomorrow.",
      });
    }

    await createSubscriber({ email: trimmed, source: source || 'landing_page' });

    return res.status(200).json({
      message: "You're in! Watch for your first reading tomorrow.",
    });
  } catch (err) {
    // Unique violation means they signed up between the check and insert — treat as success
    if (err.code === '23505') {
      return res.status(409).json({
        error: "You're already on the list! Check your inbox tomorrow.",
      });
    }
    console.error('[subscribe] DB write failed:', err.message);
    return res.status(503).json({
      error: 'Something went wrong. Please try again in a moment.',
    });
  }
});

module.exports = router;