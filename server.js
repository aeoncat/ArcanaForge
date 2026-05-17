const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is required');
  process.exit(1);
}

app.use(express.json());

// Health check (required for Render — must be /health, not /api/health)
app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/readings', require('./routes/readings'));
app.use('/api/blueprints', require('./routes/blueprints'));
app.use('/api/subscribe', require('./routes/subscribers'));
app.use('/api/analytics', require('./routes/analytics'));

app.get('/', (req, res) => {
  const htmlPath = path.join(__dirname, 'public', 'index.html');

  if (fs.existsSync(htmlPath)) {
    res.sendFile(htmlPath);
  } else {
    res.json({ message: 'ArcanaForge' });
  }
});

// Shareable reading URL — serves reading.html with dynamic OG/Twitter Card meta tags.
// Social crawlers don't execute JS, so OG tags must be present in the initial HTTP response.
app.get('/r/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.redirect('/reading.html');

  try {
    const reading = await require('./db/readings').getReadingById(id);
    if (!reading) return res.redirect('/reading.html');

    const readingPath = path.join(__dirname, 'public', 'reading.html');
    let html = fs.readFileSync(readingPath, 'utf8');

    const primaryCard = reading.cards?.[1] || reading.cards?.[0];
    const primaryArchetype = primaryCard?.name || 'Startup Archetype';
    const ogDescription = primaryCard?.interpretation
      ? stripMarkdown(primaryCard.interpretation).slice(0, 150) + '…'
      : 'Discover your startup archetype with ArcanaForge — the AI reading engine for builders.';

    const ogImage = `https://${req.get('host')}/og-share-card.png`;
    const ogUrl = `https://${req.get('host')}/r/${id}`;

    // Inject meta tags right after the existing title tag in <head>
    const ogTags = [
      `<meta property="og:title" content="My ArcanaForge Reading: ${escapeHtml(primaryArchetype)}">`,
      `<meta property="og:description" content="${escapeHtml(ogDescription)}">`,
      `<meta property="og:image" content="${ogImage}">`,
      `<meta property="og:url" content="${ogUrl}">`,
      `<meta property="og:type" content="article">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="My ArcanaForge Reading: ${escapeHtml(primaryArchetype)}">`,
      `<meta name="twitter:description" content="${escapeHtml(ogDescription)}">`,
      `<meta name="twitter:image" content="${ogImage}">`,
    ].join('\n    ');

    html = html.replace('<title>Your Reading — ArcanaForge</title>', `<title>${escapeHtml(primaryArchetype)} — ArcanaForge Reading</title>\n    ${ogTags}`);

    res.type('html').send(html);
  } catch (err) {
    console.error('[share] failed to render reading:', err.message);
    res.redirect('/reading.html');
  }
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripMarkdown(text) {
  const headingPattern = new RegExp('#{1,6} ', 'g');
  return String(text)
    .replace(headingPattern, '')    // Remove markdown headings (##, ###, etc.)
    .replace(/\n+/g, ' ')           // Collapse newlines to spaces
    .trim();
}

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
