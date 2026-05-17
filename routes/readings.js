// Owns: /api/readings endpoints — generate a new reading, retrieve past readings
// Does NOT own: AI client setup, archetype deck, DB connection pool

const express = require('express');
const router = express.Router();
const { drawCards } = require('../lib/archetypes');
const { chat } = require('../lib/ai');
const { createReading, getReadingById, getReadingsBySession } = require('../db/readings');

/**
 * POST /api/readings
 * Draw 3 cards and generate AI interpretations personalized to user context.
 * Body: { sessionId, contextStage?, contextChallenge? }
 */
router.post('/', async (req, res) => {
  const { sessionId, contextStage, contextChallenge } = req.body;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }

  const drawnCards = drawCards(3);

  // Build context string for AI interpretation
  const contextDescription = buildContextDescription(contextStage, contextChallenge);

  let cardsWithInterpretations;
  try {
    // Generate interpretations for each card via Anthropic
    cardsWithInterpretations = await Promise.all(
      drawnCards.map((card, index) =>
        interpretCard(card, index, drawnCards, contextDescription)
      )
    );
  } catch (err) {
    console.error('[readings] AI interpretation failed:', err.message, err.status || '');
    return res.status(503).json({
      error: 'Your reading is being prepared, please try again in a moment',
    });
  }

  try {
    const reading = await createReading({
      sessionId,
      contextStage: contextStage || null,
      contextChallenge: contextChallenge || null,
      cards: cardsWithInterpretations,
    });
    res.json({ reading });
  } catch (err) {
    console.error('[readings] DB write failed:', err.message);
    return res.status(503).json({
      error: 'Your reading is being prepared, please try again in a moment',
    });
  }
});

/**
 * GET /api/readings/:id
 * Retrieve a saved reading by ID.
 */
router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid reading ID' });
  }

  try {
    const reading = await getReadingById(id);
    if (!reading) {
      return res.status(404).json({ error: 'Reading not found' });
    }
    res.json({ reading });
  } catch (err) {
    console.error('[readings] getReadingById failed:', err.message);
    res.status(503).json({ error: 'Failed to retrieve reading, please try again' });
  }
});

/**
 * GET /api/readings/session/:sessionId
 * Retrieve past readings for a session (reading history).
 */
router.get('/session/:sessionId', async (req, res) => {
  const { sessionId } = req.params;
  try {
    const readings = await getReadingsBySession(sessionId, 10);
    res.json({ readings });
  } catch (err) {
    console.error('[readings] getReadingsBySession failed:', err.message);
    res.status(503).json({ error: 'Failed to retrieve readings, please try again' });
  }
});

// --- Helpers ---

function buildContextDescription(stage, challenge) {
  const parts = [];
  if (stage) parts.push(`Business stage: ${stage}`);
  if (challenge) parts.push(`Current challenge: ${challenge}`);
  return parts.length > 0 ? parts.join('. ') : 'No specific context provided — give a general reading.';
}

const POSITION_NAMES = ['Past Influence', 'Present Force', 'Emerging Path'];

async function interpretCard(card, index, allCards, contextDescription) {
  const otherCards = allCards
    .filter((_, i) => i !== index)
    .map((c) => c.name)
    .join(' and ');

  const system = `You are ArcanaForge — an AI reading engine that uses modern startup archetypes instead of traditional tarot symbolism.
Your language is direct, insightful, and speaks the language of builders.
No mystical vagueness. No fortune cookie platitudes.
Each interpretation should feel like a sharp, honest observation from someone who has built companies —
the kind of thing a great mentor would say that makes you pause and think "damn, that's true."
Keep interpretations to 3-4 sentences. Be specific to the archetype's theme and the user's context.`;

  const prompt = `Reading context: ${contextDescription}

The full 3-card spread:
- Position 1 (Past Influence): ${allCards[0].name}
- Position 2 (Present Force): ${allCards[1].name}
- Position 3 (Emerging Path): ${allCards[2].name}

You are interpreting: ${card.name} (${POSITION_NAMES[index]})
Archetype theme: ${card.theme}

Write the interpretation for ${card.name} in the ${POSITION_NAMES[index]} position.
Consider how it relates to the other cards in the spread and the user's context.
Write in second person ("You are..." / "This card signals..."). 3-4 sentences.`;

  const interpretation = await chat(prompt, { system, maxTokens: 300 });

  return {
    position: POSITION_NAMES[index],
    numeral: card.numeral,
    name: card.name,
    symbol: card.symbol,
    role: card.role,
    theme: card.theme,
    interpretation: interpretation.trim(),
  };
}

module.exports = router;
