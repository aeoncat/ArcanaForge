// Owns: the 78-archetype deck definition and random draw logic
// Does NOT own: AI interpretation — that lives in routes/readings.js

// Major Arcana (22 archetypes) — the heavy hitters, inflection-point cards
const MAJOR_ARCANA = [
  { numeral: 'I', name: 'The Founder', symbol: '⭐', role: 'Major Arcana', theme: 'Raw vision, first principles, building from nothing. The original bet.' },
  { numeral: 'II', name: 'The Architect', symbol: '⚙', role: 'Major Arcana', theme: 'Systems over heroics. Design the structure before scaling the chaos.' },
  { numeral: 'III', name: 'The CEO', symbol: '👁', role: 'Major Arcana', theme: 'Decision under incomplete information. The call no one else will make.' },
  { numeral: 'IV', name: 'The Investor', symbol: '♜', role: 'Major Arcana', theme: 'Patience as strategy. Capital allocation, long time horizons, asymmetric bets.' },
  { numeral: 'V', name: 'The Mentor', symbol: '◈', role: 'Major Arcana', theme: 'Compounded experience. Wisdom that shortcuts ten years of wrong turns.' },
  { numeral: 'VI', name: 'The Disruptor', symbol: '⚡', role: 'Major Arcana', theme: 'Creative destruction. The comfortable path is the wrong one. Break it to rebuild it.' },
  { numeral: 'VII', name: 'The Operator', symbol: '⚙', role: 'Major Arcana', theme: 'Execution over vision. The person who ships. Speed, systems, relentless delivery.' },
  { numeral: 'VIII', name: 'The Hacker', symbol: '⚒', role: 'Major Arcana', theme: 'Elegant shortcuts. Not brute force — finding the seam in the system and slipping through.' },
  { numeral: 'IX', name: 'The Researcher', symbol: '🔍', role: 'Major Arcana', theme: 'Truth before tactics. Deep work that surfaces what everyone else glosses over.' },
  { numeral: 'X', name: 'The Pivot', symbol: '⟳', role: 'Major Arcana', theme: 'The wheel turns. Cycles of reinvention. What you built yesterday funds what you build tomorrow.' },
  { numeral: 'XI', name: 'The Strategist', symbol: '♟', role: 'Major Arcana', theme: 'Seventeen moves ahead. Sees the board others think is chaos.' },
  { numeral: 'XII', name: 'The Burnout', symbol: '☽', role: 'Major Arcana', theme: 'Necessary pause. The machine needs maintenance. Rest is not retreat — it is recalibration.' },
  { numeral: 'XIII', name: 'The Exit', symbol: '∞', role: 'Major Arcana', theme: 'Endings that contain beginnings. Nothing is wasted. What dies feeds what grows.' },
  { numeral: 'XIV', name: 'The Integrator', symbol: '◉', role: 'Major Arcana', theme: 'Balance in motion. The synthesis of opposites — speed and quality, vision and execution.' },
  { numeral: 'XV', name: 'The Bureaucrat', symbol: '⛓', role: 'Major Arcana', theme: 'The cage you built yourself. Process that calcified. Rules that outlived their purpose.' },
  { numeral: 'XVI', name: 'The Crash', symbol: '✦', role: 'Major Arcana', theme: 'Collapse of false foundations. Painful but honest. What falls was already gone.' },
  { numeral: 'XVII', name: 'The Vision', symbol: '✧', role: 'Major Arcana', theme: 'Clarity after the dark. Renewed signal. The path reappears when you stop forcing it.' },
  { numeral: 'XVIII', name: 'The Fog', symbol: '◌', role: 'Major Arcana', theme: 'Operating without data. Some journeys are navigated by feel. Trust the compass, not the map.' },
  { numeral: 'XIX', name: 'The Launch', symbol: '☀', role: 'Major Arcana', theme: "Full momentum. Everything aligned. This is the moment — don't hold back." },
  { numeral: 'XX', name: 'The Reckoning', symbol: '♦', role: 'Major Arcana', theme: 'Honest accounting. Face what was avoided. The judgment is fair if the ledger is true.' },
  { numeral: 'XXI', name: 'The Market', symbol: '◈', role: 'Major Arcana', theme: 'The ultimate arbiter. Neither good nor bad — just signal. What does the market actually want?' },
  { numeral: '0', name: 'The Intern', symbol: '◎', role: 'Major Arcana', theme: "Beginner's mind. The most dangerous card for experts. Stay curious, stay humble, stay wrong." },
];

// Minor Arcana — 4 suits × 14 cards each = 56 cards

// Suit of Code (Execution / Technical)
const SUIT_OF_CODE = [
  { numeral: 'A', name: 'The Ace of Code', symbol: '⌨', role: 'Code', theme: 'A single clean function. The smallest unit of value. Ship it.' },
  { numeral: '2', name: 'The Debug Loop', symbol: '⟲', role: 'Code', theme: 'Stuck in iteration. Step back. The bug is never where you think it is.' },
  { numeral: '3', name: 'The PR Review', symbol: '◱', role: 'Code', theme: 'Collaboration creates better code than any one person alone.' },
  { numeral: '4', name: 'The Tech Debt', symbol: '⚖', role: 'Code', theme: 'The bill is due. Borrowed velocity must be repaid. Schedule the refactor now.' },
  { numeral: '5', name: 'The Deployment', symbol: '▲', role: 'Code', theme: 'Ship it. Imperfect in production beats perfect in staging.' },
  { numeral: '6', name: 'The On-Call', symbol: '⏰', role: 'Code', theme: 'Crisis tests character. The system broke. Own it and fix it.' },
  { numeral: '7', name: 'The Refactor', symbol: '♻', role: 'Code', theme: 'Structural improvement without feature changes. Boring work with outsized returns.' },
  { numeral: '8', name: 'The Scale Wall', symbol: '⧖', role: 'Code', theme: 'What worked at 1x breaks at 10x. The architecture needs to change.' },
  { numeral: '9', name: 'The Solo Build', symbol: '☰', role: 'Code', theme: 'Moving fast alone. No committee, no compromise. Own the velocity.' },
  { numeral: '10', name: 'The Legacy System', symbol: '⬡', role: 'Code', theme: "Someone else's decisions haunt you. Understand before you replace." },
  { numeral: 'J', name: 'The Junior Dev', symbol: '◁', role: 'Code', theme: "Fresh patterns. Asks 'why' without embarrassment. Invaluable for institutions that stopped asking." },
  { numeral: 'Q', name: 'The Staff Engineer', symbol: '◈', role: 'Code', theme: 'Multiplier, not maker. Makes ten engineers more effective instead of adding one deliverable.' },
  { numeral: 'K', name: 'The CTO', symbol: '⎈', role: 'Code', theme: 'Technical vision meets business reality. Translate between builders and boardrooms.' },
  { numeral: '♠', name: 'The Open Source', symbol: '⊕', role: 'Code', theme: 'Give to receive. Contribution builds credibility faster than any press release.' },
];

// Suit of Capital (Finance / Resources)
const SUIT_OF_CAPITAL = [
  { numeral: 'A', name: 'The First Dollar', symbol: '₿', role: 'Capital', theme: 'Revenue before investors. The first paying customer changes everything.' },
  { numeral: '2', name: 'The Runway', symbol: '⟷', role: 'Capital', theme: 'Months of life remaining. Every decision is a function of this number.' },
  { numeral: '3', name: 'The Seed Round', symbol: '◯', role: 'Capital', theme: 'Early believers. Capital is the easy part — alignment is what matters.' },
  { numeral: '4', name: 'The Tight Budget', symbol: '⬡', role: 'Capital', theme: 'Constraint is creativity. The best products came from teams with nothing to waste.' },
  { numeral: '5', name: 'The Churn', symbol: '⇌', role: 'Capital', theme: "Revenue leaving faster than it arrives. Fix the hole before adding water." },
  { numeral: '6', name: 'The ARR Milestone', symbol: '◆', role: 'Capital', theme: 'A number that unlocks the next stage. Know what the milestone means before chasing it.' },
  { numeral: '7', name: 'The Cap Table', symbol: '⊞', role: 'Capital', theme: 'Who owns what. Early decisions compound. A messy cap table is a slow poison.' },
  { numeral: '8', name: 'The Overinvestment', symbol: '⚡', role: 'Capital', theme: 'Too much capital makes you slow. Speed comes from scarcity, not abundance.' },
  { numeral: '9', name: 'The Profitability', symbol: '✓', role: 'Capital', theme: 'Default alive. The option to say no to every future round.' },
  { numeral: '10', name: 'The Valuation', symbol: '◉', role: 'Capital', theme: "A number on paper. Don't confuse it with real value. The market will tell you eventually." },
  { numeral: 'J', name: 'The Analyst', symbol: '◁', role: 'Capital', theme: 'Data before intuition. Patterns in numbers that emotion would miss.' },
  { numeral: 'Q', name: 'The CFO', symbol: '▣', role: 'Capital', theme: "Financial clarity as competitive advantage. You can't optimize what you can't see." },
  { numeral: 'K', name: 'The Lead Investor', symbol: '♜', role: 'Capital', theme: 'The bet that signals. Who invests tells a market more than what you say about yourself.' },
  { numeral: '♦', name: 'The Bootstrap', symbol: '⬆', role: 'Capital', theme: 'Self-funded is self-directed. The most underrated advantage in startup mythology.' },
];

// Suit of Users (Product / Market)
const SUIT_OF_USERS = [
  { numeral: 'A', name: 'The First User', symbol: '◎', role: 'Users', theme: 'The one who took the risk before there was anything to trust. Protect them.' },
  { numeral: '2', name: 'The Churn Signal', symbol: '⤳', role: 'Users', theme: 'They left. Find out why. The honest answer is inside what they stopped doing.' },
  { numeral: '3', name: 'The NPS Score', symbol: '◷', role: 'Users', theme: 'Net Promoter is a lagging indicator. The real signal is what happens before it.' },
  { numeral: '4', name: 'The Power User', symbol: '★', role: 'Users', theme: 'The edge of your product. What they need today is what everyone will need in 18 months.' },
  { numeral: '5', name: 'The Support Ticket', symbol: '✉', role: 'Users', theme: 'A user took time to tell you something. This is gold. Read every one.' },
  { numeral: '6', name: 'The Activation', symbol: '▸', role: 'Users', theme: 'The moment value clicks. Everything before this is marketing. Everything after is product.' },
  { numeral: '7', name: 'The Feature Request', symbol: '◭', role: 'Users', theme: "What they're asking for and what they need are different. Find the real problem." },
  { numeral: '8', name: 'The Cohort Analysis', symbol: '≡', role: 'Users', theme: 'Retention tells you whether you built a product or a science experiment.' },
  { numeral: '9', name: 'The Viral Loop', symbol: '⟳', role: 'Users', theme: 'Growth from within. Users who recruit users. The only sustainable acquisition.' },
  { numeral: '10', name: 'The Enterprise Deal', symbol: '⛿', role: 'Users', theme: 'Single source of 40% revenue. Know the risk before you sign.' },
  { numeral: 'J', name: 'The Growth PM', symbol: '◁', role: 'Users', theme: 'Funnel obsession. Every drop-off is a question that has an answer.' },
  { numeral: 'Q', name: 'The Head of Product', symbol: '◈', role: 'Users', theme: 'Makes hard tradeoffs visible. What we build is a statement about what we believe.' },
  { numeral: 'K', name: 'The Customer', symbol: '◈', role: 'Users', theme: "The final judge. Not the one who pays — the one whose problem you actually solve." },
  { numeral: '♥', name: 'The Product-Market Fit', symbol: '⧖', role: 'Users', theme: "You'll know it when you feel it. The pull. The impossible-to-fake retention." },
];

// Suit of Vision (Strategy / Culture)
const SUIT_OF_VISION = [
  { numeral: 'A', name: 'The Insight', symbol: '✦', role: 'Vision', theme: 'One true thing others missed. The non-consensus bet that turns out to be right.' },
  { numeral: '2', name: 'The Roadmap', symbol: '⟹', role: 'Vision', theme: 'A plan is not a promise. It is a hypothesis with milestones. Hold it loosely.' },
  { numeral: '3', name: 'The OKR', symbol: '◇', role: 'Vision', theme: 'Objectives and key results. Only useful when they force painful conversations.' },
  { numeral: '4', name: 'The Brand', symbol: '◉', role: 'Vision', theme: 'What people say about you when you leave the room. You curate it; the market sets it.' },
  { numeral: '5', name: 'The Competitor', symbol: '⤿', role: 'Vision', theme: 'Validation, not threat. They prove the market exists. Build different, not better.' },
  { numeral: '6', name: 'The Culture Deck', symbol: '◪', role: 'Vision', theme: 'What you reward is what you get. Culture is not the slide deck — it is the behavior.' },
  { numeral: '7', name: 'The Hiring Mistake', symbol: '✗', role: 'Vision', theme: 'The wrong person in the wrong role compounds. Fix it early, kindly, and honestly.' },
  { numeral: '8', name: 'The Strategic Partnership', symbol: '⇄', role: 'Vision', theme: 'Good deals are good for both sides. Desperation partnerships destroy the desperate party.' },
  { numeral: '9', name: 'The Remote Team', symbol: '⊙', role: 'Vision', theme: 'Async by default. Documentation as respect. Trust as architecture.' },
  { numeral: '10', name: 'The Acqui-hire', symbol: '⬛', role: 'Vision', theme: "Someone wants the team, not the product. Know what you're worth and why." },
  { numeral: 'J', name: 'The First Hire', symbol: '◁', role: 'Vision', theme: 'The person who bets on you before the outcome is known. Return that loyalty.' },
  { numeral: 'Q', name: 'The Chief of Staff', symbol: '◈', role: 'Vision', theme: 'Organizational leverage. The CEO multiplier who translates intent into motion.' },
  { numeral: 'K', name: 'The Board', symbol: '♙', role: 'Vision', theme: 'Useful when challenged, dangerous when compliant. The board that agrees with everything protects nothing.' },
  { numeral: '♣', name: 'The Category Creation', symbol: '◬', role: 'Vision', theme: 'The hardest move and the highest return. Define the category or compete inside someone else\'s.' },
];

const ALL_ARCHETYPES = [
  ...MAJOR_ARCANA,
  ...SUIT_OF_CODE,
  ...SUIT_OF_CAPITAL,
  ...SUIT_OF_USERS,
  ...SUIT_OF_VISION,
];

/**
 * Draw n unique cards from the full deck using Fisher-Yates shuffle.
 */
function drawCards(n = 3) {
  const deck = [...ALL_ARCHETYPES];
  // Fisher-Yates partial shuffle to pick n cards
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (deck.length - i));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, n);
}

module.exports = { drawCards, ALL_ARCHETYPES };
