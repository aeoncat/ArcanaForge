# ArcanaForge

AI-powered archetype readings for builders, with shareable readings and a paid Deep Archetype Blueprint powered by Stripe Checkout.

## Requirements

- Node.js 18+
- PostgreSQL database (Neon recommended)

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string (required)
- `ANTHROPIC_API_KEY` - Anthropic API key for reading and blueprint generation
- `ANTHROPIC_MODEL` - Optional Anthropic model override
- `STRIPE_SECRET_KEY` - Stripe secret key for Checkout Sessions
- `PUBLIC_BASE_URL` - Public site URL used for Stripe redirects
- `PORT` - Server port (default: 3000)

## Endpoints

- `GET /` - Landing page
- `GET /health` - Health check
- `POST /api/readings` - Create a reading
- `GET /api/blueprints/checkout-url` - Create a Stripe Checkout Session
- `POST /api/blueprints/verify` - Verify a paid Checkout Session and generate a blueprint

## Local Development

```bash
npm install
DATABASE_URL="postgresql://..." ANTHROPIC_API_KEY="sk-ant-..." STRIPE_SECRET_KEY="sk_test_..." npm run dev
```

## Deployment

This template is configured for Render deployment via `render.yaml`.
