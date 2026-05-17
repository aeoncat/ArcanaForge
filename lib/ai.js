// Owns: AI client setup and chat helpers
// Does NOT own: prompt construction or business logic

const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/**
 * Single-turn chat via Anthropic.
 * Retries once with exponential backoff on transient API errors.
 */
async function chat(message, options = {}) {
  const maxRetries = 1;
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await anthropic.messages.create({
        model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
        max_tokens: options.maxTokens || 8192,
        messages: [{ role: 'user', content: message }],
        system: options.system,
      });
      return response.content[0].text;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt);
        console.error(`[ai] chat attempt ${attempt + 1} failed, retrying in ${delay}ms:`, err.message);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  console.error('[ai] chat failed after all retries:', lastError);
  throw lastError;
}

module.exports = { chat };
