// Triggers written Dec 23 2026 for #43; waiting on their art. Paste back into UNLOCKS in public/js/unlocks.js
// (the helpers they use, c.lates / c.seasons / b.amt, are already in unlocks()). Tests are in scripts/test.mjs as comments.
  { key: 'betFarm', name: 'Bet the Farm, Lost the Cow', g: 'bet', steps: HARD, desc: 'Lose a betcha worth $20 or more', test: c => c.bets.filter(b => !b.won && b.amt >= 20).map(b => ({ date: b.date, detail: `$${b.amt}` })) },
