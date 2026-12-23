// Triggers written Dec 23 2026 for #43, #45, #46; waiting on their art. Paste back into UNLOCKS in public/js/unlocks.js
// (the helpers they use, c.lates / c.seasons / b.amt, are already in unlocks()). Tests are in scripts/test.mjs as comments.
  { key: 'betFarm', name: 'Bet the Farm, Lost the Cow', g: 'bet', steps: HARD, desc: 'Lose a betcha worth $20 or more', test: c => c.bets.filter(b => !b.won && b.amt >= 20).map(b => ({ date: b.date, detail: `$${b.amt}` })) },
  // late check-ins come from the public games feed (attendance[date].yes[].late)
  { key: 'feloniousLate', name: 'Fashionably Felonious', g: 'shame', steps: [3, 6, 10, 15, 25], unit: 'late check-ins', desc: 'Tap "Shit, I\'m late" 3 times', test: c => { const log = c.lates.map(date => ({ date })); return { n: log.length, log: log.filter((_, i) => [3, 6, 10, 15, 25].includes(i + 1)) }; } },
  { key: 'nowhereElse', name: 'Nowhere Else to Be', g: 'career', steps: HARD, desc: 'Bowl every night of a season (4 nights or more)', test: c => c.seasons.filter(z => z.nights.every(n => n.byPid[c.pid])).map(z => ({ date: z.nights.at(-1).date, detail: `All ${z.nights.length} nights of ${z.name}` })) },
