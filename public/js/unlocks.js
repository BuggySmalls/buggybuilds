// Titles (Nick, Dec 17 2026): one per feat, worked out from real results, never stored. Names by the comedy writer, approved by Nick one by one.
// Titles level up like badges (Silver to Diamond) on how many times the feat happened, or on the running total for career ones.
// test(c) returns every time it happened: [{date, detail?, game?}], or {n, log} for running totals. `steps` = count needed for each level.
// Only add to the list: bowlers' picks are saved by key, so never rename or reuse a key. Retired keys: comboMeal, allYouCanEat, slingshot,
// jekyllHyde, spareChange, podiumRegular, kingslayer, dejaVu, heavyHitter, spareParts, solidGold,
// whoHurtYou (pulled by Nick Dec 22 2026).
import { BADGES, LEVELS, badgeLevel, teamResults, sum, parseFrames, betWinnerFix, betSettled, betPurse, betAmount, months, monthName, standings, seasonOf } from './engine.js';

const shameKeys = new Set(BADGES.filter(b => b.tone === 'shame').map(b => b.key));
const EASY = [1, 3, 5, 10, 25], HARD = [1, 2, 3, 5, 10], COMMON = [5, 10, 25, 50, 100];
// every night where f() is true (a string becomes the detail)
const each = (c, f) => c.nights.flatMap(x => { const r = f(x.r, x.n, x); return r ? [{ date: x.n.date, detail: typeof r === 'string' ? r : null }] : []; });
const has = (x, ...keys) => keys.every(k => x.badges.has(k));
const played = r => r.totals.filter(t => t != null), games = r => r.totals.join(' / ');
const fr = (r, k) => sum(r.games.map(g => g?.frames?.[k] || 0));
// Gutter ball = 0 on the first throw of a frame (Nick, Dec 17 2026), same rule as frameStats. `from` = first frame to look at (0-9)
const frs = g => { const p = g?.str && parseFrames(g.str); return p && !p.error ? p.frames : []; };
const gutters = (g, from = 0) => frs(g).slice(from).filter(f => f.balls[0].pins === 0 && !f.balls[0].foul).length;
const open = f => !f.strike && f.balls[1]?.ch !== '/';
const inGames = (c, f) => c.nights.flatMap(x => x.r.games.flatMap((g, k) => { const v = g && f(g, x); return v ? [{ date: x.n.date, detail: `Game ${k + 1}${typeof v === 'string' ? ` · ${v}` : ''}` }] : []; }));
const betRuns = (c, len, won) => { let run = 0; const out = []; for (const b of c.bets) { run = b.won === won ? run + 1 : 0; if (run === len) { out.push({ date: b.date }); run = 0; } } return out; };
// Golf (Cereal Athletes, Nick Dec 21 2026): holes in one from league.json athletes.golf[pid].aces [{date, course, hole, par}] plus any 1 on a round's card
const golfAces = c => [
  ...(c.golf?.aces || []).map(a => ({ date: a.date, detail: `Hole in one${a.hole ? ` on hole ${a.hole}` : ''}${a.par ? ` (par ${a.par})` : ''}${a.course ? ' at ' + a.course : ''}` })),
  ...(c.golf?.rounds || []).flatMap(r => (r.card || []).filter(h => h[1] === 1).map(() => ({ date: r.date, detail: `Hole in one${r.course ? ' at ' + r.course : ''}` }))),
].sort((a, b) => a.date.localeCompare(b.date));
const spread = r => Math.max(...r.totals) - Math.min(...r.totals);
const winMargin = (r, n) => r.place === 1 && n.rows.length > 1 && n.rows[1].place !== 1 ? r.series - n.rows[1].series : null;
// runs: counts again every `len` in a row
const runs = (nights, len, f) => { let run = 0; const out = []; nights.forEach((x, i) => { run = f(x, i) ? run + 1 : 0; if (run === len) { out.push({ date: (x.n || x).date }); run = 0; } }); return out; };
// running totals: n = the total, log = the night each level was reached
const total = (c, steps, f) => { let t = 0; const log = []; for (const x of c.nights) { const was = t; t += f(x.r, x); for (const s of steps) if (was < s && t >= s) log.push({ date: x.n.date }); } return { n: t, log }; };

export const GROUPS = [['combo', 'Two or more in one night'], ['night', 'Big nights'], ['win', 'Winning'], ['odd', 'Weird scores'], ['career', 'The long haul'], ['bet', 'Betchas'], ['golf', 'On the course'], ['shame', 'Hall of Shame']];
const NIGHTS = [10, 15, 20, 25, 50], VET = [25, 35, 50, 75, 100], PINS = [5000, 10000, 15000, 25000, 50000], GUT = [25, 50, 75, 125, 250];
export const UNLOCKS = [
  // two or more in one night
  { key: 'turkeyDinner', name: 'Sir, they\'ve hit the Second Turkey', g: 'combo', steps: HARD, desc: 'Two Turkeys in one night', test: c => each(c, (r, n, x) => (x.badges.get('turkey') || 0) >= 2) },
  { key: 'clubSandwich', name: 'The Neighbors Said I Was Quiet', g: 'combo', steps: EASY, desc: 'A Turkey and a 150 game in the same night', test: c => each(c, (r, n, x) => has(x, 'turkey', 'club150')) },
  { key: 'birdWatcher', name: 'Both Wives Were at the Funeral', g: 'combo', steps: HARD, desc: 'A Turkey and a Turkey Buzzard (three spares in a row) in the same night', test: c => each(c, (r, n, x) => has(x, 'turkey', 'turkeyBuzzard')) },
  { key: 'hotHand', name: 'Whatever the Vet Gave Me', g: 'combo', steps: EASY, desc: 'Hat Trick and Most Improved in the same night', test: c => each(c, (r, n, x) => has(x, 'hatTrick', 'improved')) },
  { key: 'backFromTheDead', name: 'Sorry, I Was in the Wrong Pants', g: 'combo', steps: EASY, desc: 'Bowl under 100, then come back: Soggy Cereal and Comeback King in the same night', test: c => each(c, (r, n, x) => has(x, 'soggy', 'comeback') && games(r)) },
  // big nights
  { key: 'splitPersonality', name: 'Marriage Counselor, Unlicensed', g: 'night', steps: HARD, desc: 'Pick up 2 splits in one night', test: c => each(c, r => fr(r, 'splitsMade') >= 2) },
  { key: 'fullCarton', name: 'Hasn\'t Worked Since the Strike', g: 'night', steps: EASY, desc: '10 strikes in one night', test: c => each(c, r => fr(r, 'strikes') >= 10 && `${fr(r, 'strikes')} strikes`) },
  { key: 'tripleThreat', name: 'Dentist With a Boat', g: 'night', steps: EASY, desc: 'All three games 150 or better', test: c => each(c, r => r.n === 3 && r.totals.every(t => t >= 150) && games(r)) },
  { key: 'levelUp', name: 'Wearing a Dead Man\'s Shoes', g: 'night', steps: HARD, desc: 'Beat your own high game by 30 pins', test: c => { let hg = null; const out = []; for (const { r, n } of c.nights) for (const t of played(r)) { if (hg != null && t >= hg + 30) out.push({ date: n.date, detail: `${hg} to ${t}` }); hg = Math.max(hg ?? 0, t); } return out; } },
  { key: 'theClimb', name: 'The Stairs Were Fine Going Up', g: 'night', steps: EASY, desc: 'Each game at least 10 pins better than the last', test: c => each(c, r => r.n === 3 && r.totals[1] - r.totals[0] >= 10 && r.totals[2] - r.totals[1] >= 10 && games(r)) },
  { key: 'teamCarry', name: 'We Don\'t Discuss the Lifeboat', g: 'night', steps: EASY, desc: 'Highest series on the winning team on team night', test: c => each(c, (r, n) => {
    const t = teamResults(n, n.raw.teams); if (!t) return false;
    const best = Math.max(...t.map(x => x.wins)), won = t.filter(x => x.wins === best); if (won.length !== 1 || !won[0].pids.includes(r.pid)) return false;
    return won[0].pids.every(p => (n.byPid[p]?.series ?? 0) <= r.series) && `${r.series} series for ${won[0].name}`; }) },
  // winning
  { key: 'topOfTheBox', name: 'First Offense', g: 'win', steps: EASY, desc: 'Win a night', test: c => each(c, (r, n) => r.place === 1 && n.rows.length > 1 && `${r.series} series`) },
  { key: 'secondHelping', name: 'Twice Is a Pattern, Detective', g: 'win', steps: HARD, desc: 'Win two of your nights in a row', test: c => runs(c.nights, 2, x => x.r.place === 1) },
  { key: 'photoFinish', name: 'Won on a Technicality, Slept Fine', g: 'win', steps: HARD, desc: 'Win a night by 5 pins or fewer', test: c => each(c, (r, n) => { const m = winMargin(r, n); return m != null && m <= 5 && `by ${m}`; }) },
  { key: 'byOnePin', name: 'Who Do You Think You Are I Am', g: 'win', steps: HARD, desc: 'Win a night by exactly 1 pin', test: c => each(c, (r, n) => winMargin(r, n) === 1 && `${r.series} to ${r.series - 1}`) },
  { key: 'mercyRule', name: 'Closed Casket', g: 'win', steps: HARD, desc: 'Win a night by 50 pins or more', test: c => each(c, (r, n) => { const m = winMargin(r, n); return m != null && m >= 50 && `by ${m}`; }) },
  { key: 'underdog', name: 'That Horse Was Supposed to Lose', g: 'win', steps: HARD, desc: 'Win a night with one of the bottom-half averages coming in', test: c => each(c, (r, n) => { const a = n.rows.map(x => x.avgIn).filter(v => v != null); return r.place === 1 && r.avgIn != null && a.length >= 4 && a.filter(v => v < r.avgIn).length < Math.floor(a.length / 2) && `${r.avgIn} average coming in`; }) },
  { key: 'worstToFirst', name: 'Faked My Own Death, Went Fine', g: 'win', steps: HARD, desc: 'Finish last, then win your very next night', test: c => c.nights.flatMap((x, i) => i && c.nights[i - 1].last && x.r.place === 1 ? [{ date: x.n.date }] : []) },
  { key: 'partyCrasher', name: 'The Marshals Said to Blend In', g: 'win', once: 3, desc: 'Finish in the top three on your first night ever. One shot, so it’s always Emerald', test: c => { const x = c.nights[0]; return x.n.idx > 0 && x.n.rows.length >= 4 && x.r.place <= 3 ? [{ date: x.n.date, detail: `${x.r.series} series` }] : []; } },
  // weird scores
  { key: 'nice', name: 'Grandma Asked What\'s So Funny', g: 'odd', steps: HARD, desc: 'Bowl a game ending in 69', test: c => each(c, r => { const t = played(r).find(v => v % 100 === 69); return t && `scored ${t}`; }) },
  { key: 'centuryMark', name: 'Died at 100, Still Owed Me Twenty', g: 'odd', steps: HARD, desc: 'Bowl exactly 100', test: c => each(c, r => r.totals.includes(100)) },
  { key: 'jackpot', name: 'Three Cherries, Then Security', g: 'odd', steps: HARD, desc: 'Bowl a 77, 111 or 222', test: c => each(c, r => { const t = played(r).find(v => [77, 111, 222].includes(v)); return t && `scored ${t}`; }) },
  { key: 'twinning', name: 'Separated at Birth, for a Reason', g: 'odd', steps: HARD, desc: 'Tie another bowler’s exact score in two games on one night', test: c => each(c, (r, n) => r.totals.filter((t, k) => t != null && n.rows.some(o => o !== r && o.totals[k] === t)).length >= 2) },
  { key: 'cruiseControl', name: 'Same Sandwich for Eleven Years', g: 'odd', steps: HARD, desc: 'All three games within 5 pins of each other', test: c => each(c, r => r.n === 3 && spread(r) <= 5 && games(r)) },
  { key: 'rollerCoaster', name: 'The Brakes Were Fine This Morning', g: 'odd', steps: EASY, desc: '60 pins or more between your best and worst game of a night', test: c => each(c, r => r.n === 3 && spread(r) >= 60 && games(r)) },
  { key: 'sameChair', name: 'Found in the Same Chair', g: 'odd', steps: HARD, desc: 'Finish in the same place three of your nights in a row', test: c => { let run = 1; const out = []; for (let i = 1; i < c.nights.length; i++) { run = c.nights[i].r.place === c.nights[i - 1].r.place ? run + 1 : 1; if (run === 3) { out.push({ date: c.nights[i].n.date }); run = 1; } } return out; } },
  { key: 'sealedDna', name: 'My DNA Results Were Sealed', g: 'odd', steps: HARD, desc: 'Tie someone’s exact series', test: c => each(c, (r, n) => { const o = r.n === 3 && n.rows.find(o => o !== r && o.n === 3 && o.series === r.series); return o && `${r.series} series`; }) },
  { key: 'threeHoles', name: 'Three Holes, No Questions', g: 'night', steps: HARD, desc: 'Start a game with three strikes', test: c => inGames(c, g => { const f = frs(g); return f.length && f[0].strike && f[1].strike && f[2].strike && `scored ${g.total}`; }) },
  { key: 'grandpa', name: 'Grandpa Said It at Thanksgiving', g: 'night', steps: HARD, desc: 'Bowl a Turkey in November', test: c => (c.ach.turkey?.log || []).filter(x => x.date?.slice(5, 7) === '11').map(x => ({ date: x.date, detail: `Game ${x.game}` })) },
  // betchas (only accepted ones with a winner count)
  { key: 'taxExempt', name: 'Technically, It\'s a Church', g: 'bet', steps: HARD, desc: 'Win 3 betchas in a row', test: c => betRuns(c, 3, true) },
  { key: 'birthdayCard', name: 'The IRS Sends a Birthday Card', g: 'bet', steps: [1, 25, 50, 100, 250], unit: 'dollars won', desc: 'Have the most betcha winnings in the league. Lose the lead and you lose the title', test: c => ({ n: c.topEarner ? c.betWon : 0, log: [] }) },
  { key: 'fourStates', name: 'Bankrupt in Four States', g: 'bet', steps: [4, 8, 12, 20, 40], unit: 'betchas lost', desc: 'Lose 4 betchas', test: c => ({ n: c.bets.filter(b => !b.won).length, log: [] }) },
  { key: 'paidMyDues', name: 'My Wife\'s Boyfriend Paid My Dues', g: 'bet', steps: HARD, desc: 'Lose 3 betchas in a row', test: c => betRuns(c, 3, false) },
  // the long haul
  { key: 'readMeter', name: 'Just Here to Read the Meter', g: 'career', once: 1, desc: 'Bowl your first league night', test: c => [{ date: c.nights[0].n.date }] },
  { key: 'seasonTicket', name: 'Nobody\'s Waiting Up', g: 'career', steps: HARD, desc: 'Bowl 5 league nights in a row', test: c => runs(c.all, 5, n => !!n.byPid[c.pid]) },
  { key: 'houseRegular', name: 'My Mail Comes Here Now', g: 'career', steps: NIGHTS, unit: 'nights', desc: 'Bowl 10 league nights', test: c => total(c, NIGHTS, () => 1) },
  { key: 'laneVeteran', name: 'Bury Me Near the Ball Return', g: 'career', steps: VET, unit: 'nights', desc: 'Bowl 25 league nights', test: c => total(c, VET, () => 1) },
  { key: 'pinCollector', name: 'They Had Families', g: 'career', steps: PINS, unit: 'pins', desc: 'Score 5,000 in total', test: c => total(c, PINS, r => r.series) },
  { key: 'varietyPack', name: 'General of a Very Small Country', g: 'career', steps: [10, 13, 16, 19, 22], unit: 'badges', desc: 'Earn 10 different badges (not counting Hall of Shame)', test: c => ({ n: c.keys.filter(k => !shameKeys.has(k)).length, log: [] }) },
  { key: 'diamondHands', name: 'Nowhere to Go but Florida', g: 'career', steps: [1, 2, 3, 4, 5], unit: 'Diamond badges', desc: 'Get a badge to Diamond (not counting Hall of Shame)', test: c => ({ n: c.keys.filter(k => !shameKeys.has(k) && c.lv(k) === LEVELS.length).length, log: [] }) },
  { key: 'royalFlush', name: 'Had It All, Kept It in a Shed', g: 'career', once: 5, desc: 'Hold a Silver, Gold, Emerald, Platinum and Diamond badge at once. That takes a Diamond, so it always is one', test: c => { const on = new Set(c.keys.map(c.lv)); return LEVELS.every((_, i) => on.has(i + 1)) ? [{ date: null }] : []; } },
  // hall of shame
  { key: 'drownedInMilk', name: 'The Pins Declined to Press Charges', g: 'shame', steps: EASY, desc: 'All three games under 100', test: c => each(c, r => r.n === 3 && r.totals.every(t => t < 100) && games(r)) },
  { key: 'wastedTurkey', name: 'Nice Eulogy, Wrong Funeral', g: 'shame', steps: HARD, desc: 'Bowl a Turkey and still finish that game under 125', test: c => (c.ach.turkey?.log || []).filter(x => c.nights.find(y => y.n.date === x.date)?.r.totals[x.game - 1] < 125).map(x => ({ date: x.date, detail: `Game ${x.game}` })) },
  { key: 'badBreakup', name: 'Even the Backup Parachute!?', g: 'shame', steps: HARD, desc: 'Lose two games by 1 pin in the same night', test: c => each(c, (r, n, x) => (x.badges.get('heartbreaker') || 0) >= 2) },
  { key: 'holyOne', name: 'Holy One', g: 'golf', steps: HARD, desc: 'Hit a hole in one (golf, from 18Birdies)', test: golfAces },
  { key: 'golfScore', name: 'It\'s a Good Score in Golf', g: 'shame', steps: HARD, desc: 'Bowl a game under 72', test: c => c.nights.flatMap(x => x.r.totals.flatMap((t, i) => t != null && t < 72 ? [{ date: x.n.date, game: i + 1, detail: `Game ${i + 1}: ${t}` }] : [])) },
  { key: 'godSaw', name: 'God Saw That', g: 'shame', steps: EASY, desc: 'Throw a gutter ball in the 10th frame', test: c => inGames(c, g => gutters(g, 9) > 0) },
  { key: 'priest', name: 'The Priest Needed a Minute', g: 'shame', steps: HARD, desc: 'Throw 5 gutter balls in one night', test: c => each(c, r => { const k = sum(r.games.map(g => gutters(g))); return k >= 5 && `${k} gutter balls`; }) },
  { key: 'safeWord', name: 'My Safe Word Is "Gutter"', g: 'shame', steps: EASY, desc: 'Throw 3 gutter balls in one game', test: c => inGames(c, g => gutters(g) >= 3 && `${gutters(g)} gutter balls`) },
  { key: 'fakedIt', name: 'I Faked the Last Three', g: 'shame', steps: COMMON, desc: 'End a game with three open frames', test: c => inGames(c, g => { const f = frs(g); return f.length && f.slice(7).every(open) && `scored ${g.total}`; }) },
  { key: 'twoMinutes', name: 'Finished in Under Two Minutes', g: 'shame', steps: EASY, desc: 'Have your best game first, then get worse each game', test: c => each(c, r => r.n === 3 && r.totals[0] > r.totals[1] && r.totals[1] > r.totals[2] && games(r)) },
  { key: 'walkOfShame', name: 'The Family Asks for Privacy', g: 'shame', steps: [4, 15, 30, 60, 100], unit: 'shame badges', desc: 'Earn 4 different Hall of Shame badges. After that, every shame badge counts', test: c => { const k = c.keys.filter(k => shameKeys.has(k)); return { n: k.length >= 4 ? sum(k.map(x => c.ach[x].count)) : 0, log: [] }; } },
  { key: 'gutterMayor', name: 'Last Seen Near the Storm Drain', g: 'shame', steps: GUT, unit: 'gutter balls', desc: 'Throw 25 gutter balls', test: c => total(c, GUT, r => sum(r.games.map(g => gutters(g)))) },
  { key: 'basementDweller', name: 'In Lieu of Flowers, Send Pins', g: 'shame', steps: [3, 5, 8, 12, 20], unit: 'last-place nights', desc: 'Finish last on 3 nights', test: c => total(c, [3, 5, 8, 12, 20], (r, x) => x.last ? 1 : 0) },
  // Dec 17 2026, Nick's evening notes + the comedian's five (approved by Nick)
  { key: 'splitFan', name: 'When Split Hits the Fan', g: 'shame', steps: HARD, desc: 'Leave 4 splits in one night', test: c => each(c, r => fr(r, 'splits') >= 4 && `${fr(r, 'splits')} splits`) },
  { key: 'tenthTurkey', name: 'Tenth Frame Turkey', g: 'night', steps: HARD, desc: 'Three strikes in the 10th frame', test: c => each(c, (r, n, x) => x.badges.has('wildTurkey')) },
  // Nick, Dec 17 2026: only for bowlers who have NEVER bowled a Soggy Cereal (a game under 100). One soggy game and it's gone for good.
  // Levels count full 3-game nights. Key kept from its first name (Factory Sealed Fresh); never rename keys.
  { key: 'factorySealed', name: 'The Milk Makes Me Fart', g: 'night', steps: [1, 5, 10, 25, 50], desc: 'Never bowled a Soggy Cereal (a game under 100). Bowl one and you lose it', test: c => c.ach.soggy?.count || c.nights.some(x => x.r.totals.some(t => t != null && t < 100)) ? [] : each(c, r => played(r).length === 3) },
  { key: 'monthChamp', name: 'Breakfast of Champions', g: 'win', steps: HARD, desc: 'Win a monthly championship', test: c => (c.ach.firstChamp?.log || []).map(x => ({ date: x.date || null, detail: x.detail || null })),
    // Nick, Dec 23 2026: each title race is a season, tagged SZN 1, SZN 2… on the banner and the emblem (every season they won)
    tag: c => { const z = c.months.filter(m => m.champion?.id === c.pid).map(m => m.szn).filter(Boolean); return z.length ? 'SZN ' + z.join(' · ') : null; } },
  { key: 'raccoons', name: 'Raised by Raccoons', g: 'shame', steps: HARD, desc: 'A whole game without a strike or a spare', test: c => inGames(c, g => { const f = frs(g); return f.length === 10 && f.every(open); }) },
  { key: 'outForMilk', name: 'Went Out for Milk', g: 'shame', steps: HARD, desc: 'Bowl game 1, then miss game 3', test: c => each(c, r => r.totals[0] != null && r.totals[2] == null) },
  { key: 'duckMoney', name: 'Owes Money to a Duck', g: 'bet', steps: HARD, desc: 'Lose a betcha by 10 pins or fewer', test: c => c.bets.filter(b => !b.won && b.m != null && b.m <= 10).map(b => ({ date: b.date, detail: `by ${b.m}` })) },
  { key: 'cowLetIn', name: 'The Cow Let Herself In', g: 'odd', steps: HARD, desc: 'Come back after missing 2 or more league nights in a row', test: c => c.nights.flatMap((x, i) => { if (!i) return []; const gap = c.all.filter(n => n.date > c.nights[i - 1].n.date && n.date < x.n.date).length; return gap >= 2 ? [{ date: x.n.date, detail: `Missed ${gap}` }] : []; }) },
  { key: 'ownWedding', name: 'Runner-Up at My Own Wedding', g: 'win', steps: HARD, desc: 'Finish 2nd by 5 pins or fewer', test: c => each(c, (r, n) => { const w = n.rows.find(q => q.place === 1); return r.place === 2 && w && w.series - r.series <= 5 && `${w.series - r.series} pins short`; }) },
  // Dec 19 2026 (Nick greenlit #7 and #9 from the list of 50)
  { key: 'firstResponder', name: 'First Responder', g: 'night', steps: HARD, desc: 'A strike in the first frame of all three games in one night', test: c => each(c, r => r.games.length === 3 && r.games.every(g => frs(g)[0]?.strike)) },
  // Screens don't show which pin is left, so any single pin left on the first ball and picked up counts (a 9 then a spare)
  { key: 'aisleTen', name: 'Cleanup on Aisle 10', g: 'career', steps: [10, 25, 50, 100, 200], unit: 'single pins picked up', desc: 'Leave one pin standing and pick it up, 10 times', test: c => total(c, [10, 25, 50, 100, 200], r => sum(r.games.map(g => frs(g).filter(f => !f.strike && f.balls[0]?.pins === 9 && f.balls[1]?.ch === '/').length))) },
  // Dec 21 2026 (greenlit #5, #15, #22). #5 is a harder Tenth Frame Turkey (same strikes, but you also have to win the night)
  { key: 'wildNeat', name: 'Wild Turkey, Neat', g: 'win', steps: HARD, desc: 'Three strikes in the 10th frame on a night you win', test: c => each(c, (r, n, x) => has(x, 'wildTurkey') && r.place === 1 && n.rows.length > 1 && `${r.series} series`) },
  { key: 'gutterLane', name: 'The Gutter Is Also a Lane', g: 'shame', steps: EASY, desc: 'Throw a gutter ball. Counts once a night', test: c => each(c, r => { const k = sum(r.games.map(g => gutters(g))); return k > 0 && `${k} gutter ball${k > 1 ? 's' : ''}`; }) },
  { key: 'haircut', name: 'Two Hundred Dollar Haircut', g: 'night', steps: HARD, desc: 'Bowl a 200 game', test: c => c.nights.flatMap(x => x.r.totals.flatMap((t, i) => t >= 200 ? [{ date: x.n.date, game: i + 1, detail: `Game ${i + 1}: ${t}` }] : [])) },
  // Dec 22 2026 (greenlit #30; #25 Who Hurt You was pulled the same day)
  // Dec 23 2026 (greenlit #34, #35)
  // Last place in a finished title race, among bowlers who made at least half its nights (so a one-night drop-in isn't automatically last)
  { key: 'poolParty', name: 'Last Place Has a Pool', g: 'shame', steps: HARD, desc: 'Finish last in a monthly title race (bowling at least half its nights)', test: c => c.months.flatMap(m => m.lastId === c.pid ? [{ date: m.nights.at(-1).date, detail: `Last in ${monthName(m.key)}` }] : []) },
  // league.json teamPairs = the couples; a higher series than your partner on a night you both bowled all three games
  { key: 'couchNight', name: 'Sleeping on the Couch', g: 'win', steps: EASY, desc: 'Beat your partner’s series on a night you both bowl', test: c => each(c, (r, n) => { const o = c.partners.map(p => n.byPid[p]).find(o => o && o.n === 3 && r.n === 3 && r.series > o.series); return o && `${r.series} to ${o.series}`; }) },
  // Nick's idea, Dec 23 2026: the pointing meme with three pins. Three or more bowlers with the exact same 3-game series on one night
  { key: 'triplets', name: 'Identical Triplets, Separate Lawyers', g: 'odd', steps: HARD, desc: 'Three bowlers roll the exact same series on one night', test: c => each(c, (r, n) => r.n === 3 && n.rows.filter(o => o.n === 3 && o.series === r.series).length >= 3 && `${r.series} series, three ways`) },
  // Dec 23 2026 run 2 (greenlit #36, #38, #43, #45, #46, #53)
  { key: 'goldenChute', name: 'Golden Parachute', g: 'shame', steps: HARD, desc: 'Drop 3 or more places in the season standings in one week', test: c => c.falls },
  { key: 'luggage', name: 'Carried Like Luggage', g: 'shame', steps: EASY, desc: 'Lowest series on the winning team on team night', test: c => each(c, (r, n) => {
    const t = teamResults(n, n.raw.teams); if (!t || r.n !== 3) return false;
    const best = Math.max(...t.map(x => x.wins)), won = t.filter(x => x.wins === best); if (won.length !== 1 || !won[0].pids.includes(r.pid)) return false;
    const mates = won[0].pids.map(p => n.byPid[p]).filter(x => x && x.n === 3); return mates.length >= 2 && mates.every(x => x.series >= r.series) && `${r.series} series for ${won[0].name}`; }) },
  { key: 'honestWork', name: 'Honest Day\'s Work', g: 'odd', steps: HARD, desc: 'A game with no strikes and 6 or more spares', test: c => inGames(c, g => { const f = frs(g); const sp = f.filter(x => !x.strike && x.balls[1]?.ch === '/').length; return f.length === 10 && !f.some(x => x.strike || x.balls.some(b => b.ch === 'X')) && sp >= 6 && `${sp} spares, no strikes`; }) },
  // Nick greenlit #59 (Dec 23 2026, "S+ tier"): couldn't finish, three times in one night
  { key: 'happensToAll', name: 'She Said It Happens to Everyone', g: 'shame', steps: EASY, desc: 'An open 10th frame in all three games of a night', test: c => each(c, r => r.games.length === 3 && r.games.every(g => { const f = frs(g); return f.length === 10 && open(f[9]); })) },
  // #61 (Nick: "DEFINITELY", Dec 23 2026): every 3 betchas lost inside one calendar month
  { key: 'ballsDeep', name: 'Balls Deep in Debt', g: 'bet', steps: HARD, desc: 'Lose 3 betchas in one month', test: c => { const by = {}, out = []; for (const b of c.bets) if (!b.won) { const m = b.date.slice(0, 7); by[m] = (by[m] || 0) + 1; if (by[m] % 3 === 0) out.push({ date: b.date, detail: `${by[m]} lost in ${monthName(m)}` }); } return out; } },
  { key: 'betFarm', name: 'Bet the Farm, Lost the Cow', g: 'bet', steps: HARD, desc: 'Lose a betcha worth $20 or more', test: c => c.bets.filter(b => !b.won && b.amt >= 20).map(b => ({ date: b.date, detail: `$${b.amt}` })) },
  // late check-ins come from the public games feed (attendance[date].yes[].late)
  { key: 'feloniousLate', name: 'Fashionably Felonious', g: 'shame', steps: [3, 6, 10, 15, 25], unit: 'late check-ins', desc: 'Tap "Shit, I\'m late" 3 times', test: c => { const log = c.lates.map(date => ({ date })); return { n: log.length, log: log.filter((_, i) => [3, 6, 10, 15, 25].includes(i + 1)) }; } },
  { key: 'nowhereElse', name: 'Nowhere Else to Be', g: 'career', steps: HARD, desc: 'Bowl every night of a season (4 nights or more)', test: c => c.seasons.filter(z => z.nights.every(n => n.byPid[c.pid])).map(z => ({ date: z.nights.at(-1).date, detail: `All ${z.nights.length} nights of ${z.name}` })) },
  // Nick greenlit #73, #75, #76 (Dec 23 2026)
  { key: 'justTheTip', name: 'Just the Tip', g: 'shame', steps: HARD, desc: 'Knock down exactly 1 pin with your first ball, 3 times in one game', test: c => inGames(c, g => { const k = frs(g).filter(f => f.balls[0]?.pins === 1).length; return k >= 3 && `${k} times`; }) },
  { key: 'morningWood', name: 'Morning Wood', g: 'odd', steps: HARD, desc: 'Game 1 beats both of your later games by 40 pins or more', test: c => each(c, r => r.n === 3 && r.totals[0] - Math.max(r.totals[1], r.totals[2]) >= 40 && games(r)) },
  // Running title like the IRS one: you hold it while your best game is still from your first night. Beat it (or tie it) and it's gone.
  { key: 'gloryDays', name: 'Hasn\'t Scored Since High School', g: 'shame', steps: [8, 12, 16, 24, 36], unit: 'nights since', desc: 'Your high game is still from your first league night, 8 nights later. Beat it and you lose this', test: c => { const [f, ...rest] = c.nights; if (!f) return { n: 0, log: [] }; const hg = Math.max(...played(f.r)); return { n: rest.length && rest.every(x => played(x.r).every(t => t < hg)) ? rest.length : 0, log: [] }; } },
  // Nick greenlit #79 #81 #82 #83 #84 (Dec 23 2026)
  { key: 'blueBalls', name: 'Blue Balls', g: 'shame', steps: EASY, desc: 'Nine on the first ball, then miss the spare, 3 times in one game', test: c => inGames(c, g => { const k = frs(g).filter(f => !f.strike && f.balls[0]?.pins === 9 && f.balls[1] && f.balls[1].ch !== '/').length; return k >= 3 && `${k} times`; }) },
  { key: 'rawDog', name: 'Raw Dogged It', g: 'shame', steps: HARD, desc: 'A whole 3-game night without one strike or spare', test: c => each(c, r => r.n === 3 && r.games.length === 3 && r.games.every(g => { const f = frs(g); return f.length === 10 && f.every(open); }) && games(r)) },
  { key: 'happyEnding', name: 'Happy Ending', g: 'win', steps: HARD, desc: 'In last place after two games, then win the night', test: c => each(c, (r, n) => { const two = x => x.totals[0] != null && x.totals[1] != null ? x.totals[0] + x.totals[1] : null; const t = n.rows.map(two).filter(v => v != null);
    return r.place === 1 && n.rows.length >= 3 && two(r) != null && two(r) === Math.min(...t) && `${two(r)} after two, won with ${r.series}`; }) },
  { key: 'secondBase', name: 'Never Made It Past Second Base', g: 'shame', steps: HARD, desc: 'Finish 2nd three of your nights in a row', test: c => runs(c.nights, 3, x => x.r.place === 2) },
  { key: 'powerBottom', name: 'Power Bottom', g: 'odd', steps: HARD, desc: 'Finish last on a night you rolled its highest single game', test: c => each(c, (r, n, x) => { const hi = Math.max(...n.rows.flatMap(o => played(o))); return x.last && played(r).includes(hi) && `${hi} game, last place`; }) },
  // Nick, Dec 23 2026: comes with the hand-given Lubed Up badge (a slip on the lane), one level per slip
  { key: 'diddyParty', name: 'Diddy Party!', g: 'shame', steps: HARD, desc: 'Slip on the lane (comes with the Lubed Up badge)', test: c => (c.ach.lubedUp?.log || []).map(x => ({ date: x.date || null, detail: x.detail || null })) },
  // #49 (Dec 26 2026): a Charlotte bowler is #1 on the Both leagues board (#/both: all-time average, 6+ games, RI events + the
  // Charlotte nights Nick approved). One per league night they're on top after it. Charlotte nights come from /api/lg (c.lgTops).
  { key: 'foreignExchange', name: 'Foreign Exchange Student', g: 'win', steps: EASY, lg: true, desc: 'Charlotte bowler on top of the Both leagues standings', test: c => c.lgTops },
  { key: 'nineLives', name: 'Nine Lives, Zero Strikes', g: 'odd', steps: HARD, desc: 'Knock down 9 on the first ball 5 times in one game', test: c => inGames(c, g => { const k = frs(g).filter(f => f.balls[0]?.pins === 9).length; return k >= 5 && `${k} nines`; }) },
  // Nick greenlit #106-#109 (Dec 29 2026)
  { key: 'rockBottom', name: 'Hit Rock Bottom, Started Digging', g: 'shame', steps: HARD, desc: 'Bowl a new career-low game, then go lower later the same night', test: c => { let low = null; const out = [];
    for (const { r, n } of c.nights) { let hit = null; r.totals.forEach(t => { if (t == null) return; if (low != null && t < low) { if (hit != null && t < hit) out.push({ date: n.date, detail: `${hit}, then ${t}` }); hit = t; } }); for (const t of played(r)) low = Math.min(low ?? t, t); }
    return out.filter((x, i, a) => !i || a[i - 1].date !== x.date); } },
  { key: 'midlifeCrisis', name: 'Mid-Life Crisis', g: 'career', steps: HARD, desc: 'A career-best game after your 20th league night', test: c => { let hg = null; const out = [];
    c.nights.forEach(({ r, n }, i) => { const best = Math.max(...played(r)); if (i >= 20 && hg != null && best > hg) out.push({ date: n.date, detail: `${best}, night ${i + 1}` }); hg = Math.max(hg ?? best, best); }); return out; } },
  { key: 'pinkStink', name: 'Two in the Pink, One in the Stink', g: 'shame', steps: HARD, desc: 'Two strikes in a row, then a gutter ball on the very next frame', test: c => inGames(c, g => { const f = frs(g); const k = f.findIndex((x, i) => i >= 2 && f[i - 2].strike && f[i - 1].strike && x.balls[0].pins === 0 && !x.balls[0].foul); return k >= 0 && `XX then a gutter in frame ${k + 1}`; }) },
  { key: 'tenRounds', name: 'Went All Ten Rounds', g: 'night', steps: HARD, desc: 'A strike or spare in every frame of a game (comes with the Clean Game badge)', test: c => inGames(c, g => { const f = frs(g); return f.length === 10 && !f.some(open) && `scored ${g.total}`; }) },
  { key: 'lickedBowl', name: 'Licked the Bowl', g: 'night', steps: EASY, desc: 'All three games over your average coming in (comes with the Hat Trick badge)', test: c => each(c, (r, n, x) => x.badges.has('hatTrick') && games(r)) },
  // Nick, Dec 30 2026: his own title, S.S.D.L. = Same Shit Different Lane. Any game score that matches one of yours from an earlier night; the same number twice in one night counts once
  { key: 'ssdl', name: 'S.S.D.L.', g: 'odd', steps: EASY, desc: 'Same Shit Different Lane. Bowl the same score on different nights', test: c => { const seen = new Map(), out = []; for (const x of c.nights) { const ts = [...new Set(played(x.r))]; for (const t of ts) if (seen.has(t)) out.push({ date: x.n.date, detail: `${t}, same as ${+seen.get(t).slice(5, 7)}/${+seen.get(t).slice(8)}` }); for (const t of ts) seen.set(t, x.n.date); } return out; } },
];
const ordinalish = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
// → { n, level: 0-5, name, next: {name, at} | null } for one unlock entry from unlocks()
export function titleLevel(u, got) {
  if (!got) return { n: 0, level: 0, name: '', next: u.once ? null : { name: LEVELS[0], at: u.steps[0] } };
  if (u.once) return { n: 1, level: u.once, name: LEVELS[u.once - 1], next: null };
  const level = u.steps.filter(s => got.n >= s).length;
  return { n: got.n, level, name: LEVELS[level - 1] || '', next: level < 5 ? { name: LEVELS[level], at: u.steps[level] } : null };
}

// → { pid: { key: { n, date (first time), detail, log } } }, only titles that are at least Silver
// Both leagues board after each league night (same rule as #/both in leagues.js) → [{date, pid, avg}] for nights a Charlotte bowler led it
export function bothTops(data, lgNights = []) {
  const clt = data.leagues?.clt, isClt = pid => !!pid && ((clt?.members || []).includes(pid) || data.players.find(p => p.id === pid)?.league === 'clt');
  const entries = [
    ...(data.events || []).filter(e => e.scores).flatMap(e => Object.entries(e.scores).map(([pid, scores]) => ({ key: pid, pid, scores, date: e.date }))),
    ...(lgNights || []).filter(n => n.lg === 'clt' && n.mix).flatMap(n => (n.rows || []).map(r => ({ key: r.pid || 'n:' + String(r.name).toLowerCase(), pid: r.pid, scores: r.scores || [], date: n.date }))),
  ];
  const by = {}, out = [];
  for (const date of [...new Set(entries.map(e => e.date))].sort()) {
    for (const e of entries.filter(x => x.date === date)) { const g = e.scores.filter(v => v != null); if (!g.length) continue; const b = by[e.key] ||= { pid: e.pid, pins: 0, games: 0 }; b.pins += sum(g); b.games += g.length; }
    const top = Object.values(by).filter(b => b.games >= 6).map(b => ({ ...b, avg: Math.floor(b.pins / b.games) })).sort((a, b) => b.avg - a.avg || b.games - a.games)[0];
    if (top && isClt(top.pid)) out.push({ date, pid: top.pid, avg: top.avg });
  }
  return out;
}
export function unlocks(data, nights, achievements, bets = [], attendance = {}, lgNights = []) {
  const tops = bothTops(data, lgNights);
  const out = {}, byDate = Object.fromEntries(nights.map(n => [n.date, n])), won = {};
  // who won each betcha: Nick's fix, else the higher series that night; ties and no-shows don't count
  const settled = bets.filter(b => b.status === 'accepted').sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).flatMap(b => {
    const x = byDate[b.date]?.byPid[b.from], y = byDate[b.date]?.byPid[b.to], fix = betWinnerFix(b, data); if (!x || !y || (!fix && x.series === y.series)) return [];
    const w = fix || (x.series > y.series ? b.from : b.to); if (betSettled(b, data)) won[w] = (won[w] || 0) + betPurse(b);
    return [{ date: b.date, w, l: w === b.from ? b.to : b.from, m: fix ? null : Math.abs(x.series - y.series), amt: betAmount(b) }]; });
  const most = Math.max(0, ...Object.values(won));
  // finished title races: who was last (Last Place Has a Pool)
  const today = new Date().toISOString().slice(0, 10), races = nights.length ? months(data, nights, today).filter(m => m.done).map(m => {
    const need = Math.ceil(m.nights.length / 2), q = m.table.filter(r => r.nights >= need);
    const end = m.nights.at(-1).date, szn = (data.league?.seasons || []).findIndex(z => end >= z.start && (!z.end || end <= z.end)) + 1;
    return { ...m, szn: szn || null, lastId: q.length >= 4 ? q.at(-1).id : null }; }) : [];
  // Golden Parachute: place in the season standings (points) after each night vs the night before
  const falls = {};
  { const bySeason = {}; for (const n of nights) { const z = seasonOf(data, n.date); if (z) (bySeason[z.start] ||= []).push(n); }
    for (const ns of Object.values(bySeason)) { let prev = null;
      ns.forEach((n, i) => { const rank = Object.fromEntries(standings(data, ns.slice(0, i + 1)).filter(r => r.nights).map((r, k) => [r.id, k + 1]));
        if (prev) for (const [pid, was] of Object.entries(prev)) if (rank[pid] && rank[pid] - was >= 3) (falls[pid] ||= []).push({ date: n.date, detail: `${ordinalish(was)} to ${ordinalish(rank[pid])}` });
        prev = rank; }); } }
  // finished seasons for Nowhere Else to Be
  const doneSeasons = (data.league?.seasons || []).filter(z => z.end && z.end < today).map(z => ({ name: z.name, nights: nights.filter(n => n.date >= z.start && n.date <= z.end) })).filter(z => z.nights.length >= 4);
  const pairs = (data.teamPairs || []).filter(x => Array.isArray(x) && x[0] !== x[1]);
  for (const p of data.players) {
    const ach = achievements[p.id] || {}, byNight = {};
    for (const [k, e] of Object.entries(ach)) for (const x of e.log) if (x.date) { const m = byNight[x.date] ||= new Map(); m.set(k, (m.get(k) || 0) + x.times); }
    const mine = nights.filter(n => n.byPid[p.id]).map(n => {
      const r = n.byPid[p.id];
      return { n, r, badges: byNight[n.date] || new Map(), last: n.rows.length >= 4 && r.place === Math.max(...n.rows.map(q => q.place)) };
    });
    const c = { bets: settled.filter(b => b.w === p.id || b.l === p.id).map(b => ({ date: b.date, won: b.w === p.id, m: b.m, amt: b.amt })), betWon: won[p.id] || 0, topEarner: most > 0 && won[p.id] === most, pid: p.id, months: races, falls: falls[p.id] || [], seasons: doneSeasons, lates: Object.keys(attendance || {}).sort().filter(d => attendance[d]?.yes?.some(y => y.pid === p.id && y.late)), partners: pairs.flatMap(x => x[0] === p.id ? [x[1]] : x[1] === p.id ? [x[0]] : []), golf: data.athletes?.golf?.[p.id], lgTops: tops.filter(t => t.pid === p.id).map(t => ({ date: t.date, detail: `#1 in Both leagues · ${t.avg} average` })), nights: mine, all: nights, ach, keys: Object.keys(ach), lv: k => badgeLevel(k, ach[k]).level };
    out[p.id] = {};
    // golfers with no bowling nights yet only get the golf titles (the rest assume at least one night); Charlotte bowlers also get `lg` ones
    if (mine.length || c.golf || c.lgTops.length) for (const u of UNLOCKS) {
      if (!mine.length && u.g !== 'golf' && !u.lg) continue;
      const hit = u.test(c), log = hit.log || hit, n = hit.n ?? log.length;
      if (n && titleLevel(u, { n }).level) out[p.id][u.key] = { n, date: log[0]?.date || null, detail: log[0]?.detail || null, log, ...(u.tag && { tag: u.tag(c) }) };
    }
  }
  return out;
}
// Each time a title was unlocked or went up a level: [{date, detail, level}], oldest first (Chit Chat feed)
export function titleMoments(u, got) {
  let was = 0; const out = [];
  got.log.forEach((x, i) => { const level = u.once || (u.unit || u.key === 'basementDweller' ? i + 1 : u.steps.filter(s => i + 1 >= s).length); if (level > was && x.date) out.push({ date: x.date, detail: x.detail, level }); was = Math.max(was, level); });
  return out;
}
