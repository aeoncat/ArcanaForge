// Owns: client-side analytics event tracking
// Does NOT own: server-side analytics endpoints, admin UI, or database

/**
 * Fire-and-forget analytics event — failures are silently ignored.
 * @param {string} eventType — page_view | reading_started | reading_completed | blueprint_clicked
 * @param {Object} [opts]
 * @param {number} [opts.readingId]
 */
function trackEvent(eventType, opts) {
  if (!eventType) return;

  const payload = { eventType };
  if (opts && opts.readingId) payload.readingId = opts.readingId;

  fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(function() {
    // Silently ignore — analytics must never break the user experience
  });
}