// Owns: /api/blueprints endpoints — Stripe checkout flow + deep reading generation
// Does NOT own: Stripe account setup, AI client config, readings CRUD

const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const { getReadingById } = require('../db/readings');
const { createBlueprintPurchase, getBlueprintByStripeSession, getBlueprintByReadingId } = require('../db/blueprints');
const { chat } = require('../lib/ai');

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

function getBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  }

  const protocol = req.get('x-forwarded-proto') || req.protocol || 'http';
  return `${protocol}://${req.get('host')}`;
}

/**
 * GET /api/blueprints/checkout-url?reading_id=N
 * Creates a Stripe Checkout Session and returns its hosted checkout URL.
 */
router.get('/checkout-url', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe is not configured' });
  }

  const readingId = parseInt(req.query.reading_id, 10);
  if (isNaN(readingId)) {
    return res.status(400).json({ error: 'reading_id is required' });
  }

  try {
    const reading = await getReadingById(readingId);
    if (!reading) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    const baseUrl = getBaseUrl(req);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: `reading_${readingId}`,
      metadata: {
        reading_id: String(readingId),
      },
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Deep Archetype Blueprint',
              description: 'A personalized deep analysis for one ArcanaForge reading.',
            },
            unit_amount: 4900,
          },
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/reading.html?session_id={CHECKOUT_SESSION_ID}&reading_id=${readingId}`,
      cancel_url: `${baseUrl}/r/${readingId}`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('[blueprints] checkout-url failed:', err.message);
    res.status(503).json({ error: 'Failed to prepare checkout, please try again' });
  }
});

/**
 * POST /api/blueprints/verify
 * Called client-side after Stripe redirects to success page.
 * Verifies payment, generates deep blueprint, persists and returns it.
 * Body: { stripe_session_id, reading_id, session_id }
 */
router.post('/verify', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe is not configured' });
  }

  const { stripe_session_id, reading_id, session_id } = req.body;

  if (!stripe_session_id || !reading_id) {
    return res.status(400).json({ error: 'stripe_session_id and reading_id are required' });
  }

  // Check if we already generated this blueprint (idempotent)
  const existing = await getBlueprintByStripeSession(stripe_session_id);
  if (existing) {
    return res.json({ blueprint: existing });
  }

  // Verify payment directly with Stripe
  let checkoutSession;
  try {
    checkoutSession = await stripe.checkout.sessions.retrieve(stripe_session_id);
    if (checkoutSession.payment_status !== 'paid') {
      return res.status(402).json({ error: 'Payment not verified' });
    }

    const paidReadingId = checkoutSession.metadata?.reading_id
      || checkoutSession.client_reference_id?.replace(/^reading_/, '');
    if (paidReadingId && String(paidReadingId) !== String(reading_id)) {
      return res.status(400).json({ error: 'Payment does not match this reading' });
    }
  } catch (err) {
    console.error('[blueprints] Stripe verification failed:', err.message);
    return res.status(502).json({ error: 'Payment verification failed' });
  }

  // Fetch the reading to generate blueprint content
  const readingId = parseInt(reading_id, 10);
  const reading = await getReadingById(readingId);
  if (!reading) {
    return res.status(404).json({ error: 'Reading not found' });
  }

  // Generate deep blueprint content
  let blueprintContent;
  try {
    blueprintContent = await generateBlueprint(reading);
  } catch (err) {
    console.error('[blueprints] AI generation failed:', err.message, err.status || '');
    return res.status(503).json({
      error: 'Your reading is being prepared, please try again in a moment',
    });
  }

  try {
    const blueprint = await createBlueprintPurchase({
      readingId,
      sessionId: session_id || reading.session_id,
      stripeSessionId: stripe_session_id,
      customerEmail: checkoutSession.customer_details?.email || checkoutSession.customer_email || null,
      blueprintContent,
    });
    res.json({ blueprint });
  } catch (err) {
    console.error('[blueprints] DB write failed:', err.message);
    return res.status(503).json({
      error: 'Your reading is being prepared, please try again in a moment',
    });
  }
});

/**
 * GET /api/blueprints/reading/:readingId
 * Fetch an existing blueprint for a reading (for page reload).
 * Only returns if purchase exists — no free access.
 */
router.get('/reading/:readingId', async (req, res) => {
  const readingId = parseInt(req.params.readingId, 10);
  if (isNaN(readingId)) {
    return res.status(400).json({ error: 'Invalid reading ID' });
  }

  try {
    const blueprint = await getBlueprintByReadingId(readingId);
    if (!blueprint) {
      return res.status(404).json({ error: 'No blueprint found for this reading' });
    }
    res.json({ blueprint });
  } catch (err) {
    console.error('[blueprints] getBlueprintByReadingId failed:', err.message);
    res.status(503).json({ error: 'Failed to retrieve blueprint, please try again' });
  }
});

// --- Blueprint generation ---

async function generateBlueprint(reading) {
  const cards = reading.cards;
  const context = [
    reading.context_stage && `Business stage: ${reading.context_stage}`,
    reading.context_challenge && `Current challenge: ${reading.context_challenge}`,
  ].filter(Boolean).join('. ') || 'General reading — no specific context provided.';

  const cardSummary = cards.map((c, i) =>
    `${i + 1}. ${c.name} (${c.position}) — ${c.theme}`
  ).join('\n');

  const system = `You are ArcanaForge's Deep Blueprint engine — a senior advisor who has seen hundreds of founders in every stage, every market, every pattern of self-sabotage and breakthrough.
You write with the precision of a seasoned operator and the pattern-recognition of a world-class advisor.
No mystical vagueness. No generic advice. Every insight must be specific to THIS spread, THIS context, THIS founder.
You speak directly to founders and builders who have heard every platitude and can spot empty coaching from a mile away.
When you reference the user's specific challenge and stage, do it explicitly and concretely — name the situation, not just the archetype.
Your role is to say what their best advisor would say if they had studied these archetypes for 20 years.`;

  // Generate four sections in parallel for speed
  const [archetypeRelationships, deepInterpretations, actionPlan, archetypeProfile] = await Promise.all([
    chat(buildArchetypeRelationshipsPrompt(cards, context, cardSummary), { system, maxTokens: 900 }),
    chat(buildDeepInterpretationsPrompt(cards, context), { system, maxTokens: 1200 }),
    chat(buildActionPlanPrompt(cards, context, cardSummary), { system, maxTokens: 900 }),
    chat(buildArchetypeProfilePrompt(cards, context, cardSummary), { system, maxTokens: 400 }),
  ]);

  return {
    archetypeRelationships: archetypeRelationships.trim(),
    deepInterpretations: deepInterpretations.trim(),
    actionPlan: actionPlan.trim(),
    archetypeProfile: archetypeProfile.trim(),
    generatedAt: new Date().toISOString(),
  };
}

function buildArchetypeRelationshipsPrompt(cards, context, cardSummary) {
  return `Founder context: ${context}

The 3-card spread:
${cardSummary}

Full card details:
${cards.map((c, i) => `Card ${i + 1} — ${c.name} (${c.position}): ${c.theme}. ${c.interpretation}`).join('\n\n')}

Analyze the SYSTEM formed by these three archetypes together. This is the highest-value section of the Blueprint — the meta-reading no free tool can give.

Address specifically:
1. The core tension between the archetypes: what are they pulling against each other? Be precise about which two (or all three) create the tension, and what it means for someone at this stage facing this challenge.
2. The hidden synergy: what can this founder unlock by leaning into how these archetypes work together? What does the combination enable that neither card alone could?
3. The narrative arc: what story is the spread telling about where this founder is, and where they're headed if they follow (or ignore) the pattern?
4. The pattern name: give this spread combination a one-line name (e.g., "The Overbuilder's Trap" or "The Pivot Moment") — something this founder could use to recognize when they're in this pattern again.

Write 3-4 sharp paragraphs. Reference the founder's specific stage and challenge explicitly — not as an afterthought, but woven throughout. This is not a generic archetype analysis.`;
}

function buildDeepInterpretationsPrompt(cards, context) {
  const cardDetails = cards.map((c, i) => `
Card ${i + 1}: ${c.name} (${c.position})
Theme: ${c.theme}
Initial interpretation: ${c.interpretation}`).join('\n');

  return `Founder context: ${context}

Card spread:
${cardDetails}

For each of the 3 cards, write a DEEP expanded interpretation — significantly beyond the surface reading above. Each card gets a full, substantive analysis.

For each card, cover:
- What this archetype is specifically about for a founder at THIS stage facing THIS challenge — not a generic interpretation
- The most important thing this archetype is telling them that they probably don't want to hear
- The specific opportunity this archetype reveals that most founders in this position miss
- What "getting this archetype right" looks like in concrete terms (what behavior, what decision, what change)
- One diagnostic question: if the founder asks themselves this question honestly, they'll know exactly where they stand with this archetype

Format each card as:
**[Card Name]** (Position)
[5-6 sentences of deep, specific analysis]
*Diagnostic: [the one question]*

Do not repeat what was in the initial interpretation. Go deeper. Be the advisor who doesn't give comfortable answers.`;
}

function buildActionPlanPrompt(cards, context, cardSummary) {
  return `Founder context: ${context}

The 3-card spread:
${cardSummary}

Full card interpretations:
${cards.map((c) => `${c.name}: ${c.interpretation}`).join('\n')}

Generate a concrete, opinionated 30-day action plan tied directly to this spread. Every item must map to a specific archetype or the relationship between archetypes — no generic advice.

Use exactly this structure:

**This Week (Days 1-7):**
The one move this spread is demanding RIGHT NOW. Make it specific: what exactly should the founder do, why does this spread point to it, and what will they know by day 7? (3-4 sentences)

**The Next Three Moves (Days 8-30):**
Three specific actions, each named and tied to one of the archetypes drawn. For each: what it is, how to execute it, and what success looks like. Not "talk to customers" — name the exact type of conversation, the specific question to ask, the decision to make. (3 bullets, each 2-3 sentences)

**The Trap:**
The single most likely mistake a founder with this spread makes at this stage. Name it clearly. Describe what it looks like in practice — what they'll tell themselves, what it will actually be. (2-3 sentences)

**The Question to Carry:**
One question the founder should ask themselves each morning until this situation resolves. Make it uncomfortable enough to be useful. (1 sentence, stated as the question itself)

**Success Marker:**
What does it look like in 30 days if the founder followed this spread's guidance? Name a concrete, observable outcome — not a feeling, but something they could point to. (1-2 sentences)`;
}

function buildArchetypeProfilePrompt(cards, context, cardSummary) {
  return `Founder context: ${context}

The 3-card spread:
${cardSummary}

Write a "Your Archetype Profile" — a single, polished paragraph (4-6 sentences) that captures the essence of this reading in a way the founder could share with a collaborator, investor, or advisor to quickly communicate where they are and what forces are at play.

This paragraph should:
- Name all three archetypes and their positions naturally (not as a list)
- Capture the central tension or opportunity the spread reveals
- Reference the founder's specific stage and challenge
- Be quotable and specific — something they'd want to screenshot and share
- Sound like a wise advisor summarizing what they see, not a fortune cookie

Write ONLY the paragraph. No header, no label, no explanation. Just the profile itself.`;
}

module.exports = router;
