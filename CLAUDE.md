# ArcanaForge

## What this app does
ArcanaForge is an AI-powered archetype reading engine for builders. Users describe their business stage and current challenge; the app draws 3 cards from 78 modern startup archetypes and generates personalized AI interpretations. Readings are stored and shareable via URL. A paid "Deep Archetype Blueprint" tier ($49) unlocks deeper analysis after the free reading.

## Stack
Express.js + Neon PostgreSQL + Anthropic API + Stripe Checkout, deployed on Render.

## Directory map
- `server.js` — entry point: middleware, route mounts, app.listen (wiring only)
- `routes/` — Express routers: readings.js (reading CRUD), blueprints.js (Stripe checkout + blueprint generation), subscribers.js (email capture for newsletter/waitlist), analytics.js (event logging + daily summary)
- `db/` — database access: db/index.js (Pool), db/readings.js (readings queries), db/blueprints.js (blueprint_purchases queries), db/subscribers.js (subscriber queries), db/analytics.js (event log queries)
- `lib/` — shared utilities: lib/ai.js (AI client), lib/archetypes.js (78-card deck + draw logic)
- `migrations/` — timestamped .js migration files, run on deploy
- `public/` — static HTML: index.html (landing), reading.html (reading + blueprint experience), admin/stats.html (analytics dashboard), js/analytics.js (client-side tracking)

## Database
- `users` — app user/subscription records (core template table)
- `_migrations` — migration tracking (auto-created by migrate.js)
- `readings` — stores every reading: session_id, context_stage, context_challenge, cards (JSONB), created_at
- `blueprint_purchases` — paid blueprint records: reading_id, session_id, stripe_session_id, customer_email, blueprint_content (JSONB), created_at
- `subscribers` — newsletter/waitlist emails: email (unique), source, subscribed_at
- `readings_analytics` — event tracking: event_type, reading_id, user_agent, referrer, created_at

## External integrations
- **Anthropic API** — `@anthropic-ai/sdk` with `ANTHROPIC_API_KEY` for card interpretations and blueprint generation
- **Stripe Checkout** — direct Stripe Checkout Sessions with `STRIPE_SECRET_KEY`
- **Neon PostgreSQL** — `DATABASE_URL`

## Recent changes
- 2026-05-17: Moved AI to direct Anthropic and blueprint checkout to direct Stripe Checkout Sessions.
- 2026-05-15: Added server-side analytics tracking — `readings_analytics` table (id, event_type, reading_id, user_agent, referrer, created_at); POST /api/analytics logs events; GET /api/analytics/summary returns 30-day daily breakdown; /admin/stats.html shows KPIs (visitors, readings completed, blueprint CTR) and daily breakdown table; client-side tracking on landing page load, reading start, reading complete, and blueprint CTA click
- 2026-05-15: Added shareable reading URLs with Open Graph meta tags — GET /r/:id serves reading.html with server-side OG tags (og:title, og:description, og:image, og:url) and Twitter Card meta tags; reading.html updated with a "Share Your Reading" section showing the shareable URL; copy buttons now use /r/:id format instead of reading.html?id=N
- 2026-05-14: Added email capture form to landing page — POST /api/subscribe stores emails in new subscribers table with duplicate detection; form with gold CTA styled to match existing design
- 2026-05-13: Added graceful AI error handling — try/catch around all Anthropic API calls in readings.js and blueprints.js, 1-retry exponential backoff in lib/ai.js, user-friendly 503 response on failure
