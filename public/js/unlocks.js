// One-off unlocks: each challenge gives a title and an emblem to wear (Nick, Dec 17 2026: "25-50 Unlockable Titles and Emblems").
// Worked out from real results, never stored. test(c) returns the night it happened (date string or {date, detail}), or null.
// Only add to the list: bowlers' picks are saved by key, so never rename or reuse a key.
import { BADGES, LEVELS, badgeLevel, teamResults, sum } from './engine.js';

const shameKeys = new Set(BADGES.filter(b => b.tone === 'shame').map(b => b.key));
const first = (c, f) => { for (const x of c.nights) { const r = f(x.r, x.n, x); if (r) return typeof r === 'string' ? { date: x.n.date, detail: r } : { date: x.n.date }; } return null; };
const has = (x, ...keys) => keys.every(k => x.badges.has(k));
const played = r => r.totals.filter(t => t != null);
const fr = (r, k) => sum(r.games.map(g => g?.frames?.[k] || 0));
const spread = r => Math.max(...r.totals) - Math.min(...r.totals);
const after = (c, n, f) => { let t = 0; for (const x of c.nights) { t += f(x.r); if (t >= n) return { date: x.n.date }; } return null; };
const winMargin = (r, n) => r.place === 1 && n.rows.length > 1 && n.rows[1].place !== 1 ? r.series - n.rows[1].series : null;
const inARow = (c, len, f) => { let run = 0; for (const x of c.nights) { run = f(x) ? run + 1 : 0; if (run >= len) return { date: x.n.date }; } return null; };

export const GROUPS = [['combo', 'Two or more in one night'], ['night', 'Big nights'], ['win', 'Winning'], ['odd', 'Weird scores'], ['career', 'The long haul'], ['level', 'Badge levels'], ['shame', 'Nothing to be proud of']];
export const UNLOCKS = [
  // two or more in one night
  { key: 'comboMeal', name: 'Combo Meal', icon: '🍔', g: 'combo', desc: 'Earn 3 different badges in one night (Strike! doesn’t count)', test: c => first(c, (r, n, x) => x.good.length >= 3 && x.good.join(', ')) },
  { key: 'allYouCanEat', name: 'All You Can Eat', icon: '🍽️', g: 'combo', desc: 'Earn 5 different badges in one night (Strike! doesn’t count)', test: c => first(c, (r, n, x) => x.good.length >= 5 && x.good.join(', ')) },
  { key: 'turkeyDinner', name: 'Turkey Dinner', icon: '🍗', g: 'combo', desc: 'Two Turkeys in one night', test: c => first(c, (r, n, x) => (x.badges.get('turkey') || 0) >= 2) },
  { key: 'clubSandwich', name: 'Club Sandwich', icon: '🥪', g: 'combo', desc: 'A Turkey and a 150 game in the same night', test: c => first(c, (r, n, x) => has(x, 'turkey', 'club150')) },
  { key: 'birdWatcher', name: 'Bird Watcher', icon: '🦉', g: 'combo', desc: 'A Turkey and a Turkey Buzzard in the same night', test: c => first(c, (r, n, x) => has(x, 'turkey', 'turkeyBuzzard')) },
  { key: 'slingshot', name: 'Slingshot', icon: '🪨', g: 'combo', desc: 'Giant Killer and Hat Trick in the same night', test: c => first(c, (r, n, x) => has(x, 'giantKiller', 'hatTrick')) },
  { key: 'hotHand', name: 'Hot Hand', icon: '🌶️', g: 'combo', desc: 'Hat Trick and Most Improved in the same night', test: c => first(c, (r, n, x) => has(x, 'hatTrick', 'improved')) },
  { key: 'backFromTheDead', name: 'Back From the Dead', icon: '🧟', g: 'combo', desc: 'Soggy Cereal and Comeback King in the same night', test: c => first(c, (r, n, x) => has(x, 'soggy', 'comeback')) },
  { key: 'jekyllHyde', name: 'Jekyll & Hyde', icon: '🎭', g: 'combo', desc: 'A 150 game and a game under 100 in the same night', test: c => first(c, (r, n, x) => has(x, 'club150', 'soggy') && r.totals.filter(t => t != null).join(' / ')) },
  // big nights
  { key: 'fullCarton', name: 'Full Carton', icon: '🥛', g: 'night', desc: '10 strikes in one night', test: c => first(c, r => fr(r, 'strikes') >= 10 && `${fr(r, 'strikes')} strikes`) },
  { key: 'spareChange', name: 'Spare Change', icon: '🪙', g: 'night', desc: '12 spares in one night', test: c => first(c, r => fr(r, 'spares') >= 12 && `${fr(r, 'spares')} spares`) },
  { key: 'splitPersonality', name: 'Split Personality', icon: '🍌', g: 'night', desc: 'Pick up 2 splits in one night', test: c => first(c, r => fr(r, 'splitsMade') >= 2) },
  { key: 'tripleThreat', name: 'Triple Threat', icon: '🔱', g: 'night', desc: 'All three games 150 or better', test: c => first(c, r => r.n === 3 && r.totals.every(t => t >= 150) && r.totals.join(' / ')) },
  { key: 'levelUp', name: 'Level Up', icon: '🚀', g: 'night', desc: 'Beat your own high game by 30 pins', test: c => { let hg = null; for (const { r, n } of c.nights) for (const t of played(r)) { if (hg != null && t >= hg + 30) return { date: n.date, detail: `${hg} to ${t}` }; hg = Math.max(hg ?? 0, t); } return null; } },
  { key: 'theClimb', name: 'The Climb', icon: '🧗', g: 'night', desc: 'Each game at least 10 pins better than the last', test: c => first(c, r => r.n === 3 && r.totals[1] - r.totals[0] >= 10 && r.totals[2] - r.totals[1] >= 10 && r.totals.join(' / ')) },
  { key: 'teamCarry', name: 'Team Carry', icon: '🏋️', g: 'night', desc: 'Highest series on the winning team on team night', test: c => first(c, (r, n) => {
    const t = teamResults(n, n.raw.teams); if (!t) return false;
    const best = Math.max(...t.map(x => x.wins)), won = t.filter(x => x.wins === best); if (won.length !== 1 || !won[0].pids.includes(r.pid)) return false;
    return won[0].pids.every(p => (n.byPid[p]?.series ?? 0) <= r.series) && `${r.series} series for ${won[0].name}`; }) },
  // winning
  { key: 'topOfTheBox', name: 'Top of the Box', icon: '🥇', g: 'win', desc: 'Win a night', test: c => first(c, (r, n) => r.place === 1 && n.rows.length > 1 && `${r.series} series`) },
  { key: 'secondHelping', name: 'Second Helping', icon: '🥣', g: 'win', desc: 'Win two of your nights in a row', test: c => inARow(c, 2, x => x.r.place === 1) },
  { key: 'photoFinish', name: 'Photo Finish', icon: '📸', g: 'win', desc: 'Win a night by 5 pins or fewer', test: c => first(c, (r, n) => { const m = winMargin(r, n); return m != null && m <= 5 && `by ${m}`; }) },
  { key: 'mercyRule', name: 'Mercy Rule', icon: '🚨', g: 'win', desc: 'Win a night by 50 pins or more', test: c => first(c, (r, n) => { const m = winMargin(r, n); return m != null && m >= 50 && `by ${m}`; }) },
  { key: 'underdog', name: 'Underdog', icon: '🐶', g: 'win', desc: 'Win a night with one of the bottom-half averages coming in', test: c => first(c, (r, n) => { const a = n.rows.map(x => x.avgIn).filter(v => v != null).sort((p, q) => p - q); return r.place === 1 && r.avgIn != null && a.length >= 4 && a.filter(v => v < r.avgIn).length < Math.floor(a.length / 2) && `${r.avgIn} average coming in`; }) },
  { key: 'worstToFirst', name: 'Worst to First', icon: '🪜', g: 'win', desc: 'Finish last, then win your very next night', test: c => { for (let i = 1; i < c.nights.length; i++) { const a = c.nights[i - 1], b = c.nights[i]; if (a.last && b.r.place === 1) return { date: b.n.date }; } return null; } },
  { key: 'podiumRegular', name: 'Podium Regular', icon: '🏆', g: 'win', desc: 'Finish in the top three 5 times', test: c => after(c, 5, r => r.place <= 3 ? 1 : 0) },
  { key: 'kingslayer', name: 'Kingslayer', icon: '🗡️', g: 'win', desc: 'Outscore the league leader on 3 nights', test: c => after2(c, 3, 'giantKiller') },
  // weird scores
  { key: 'centuryMark', name: 'Century Mark', icon: '💯', g: 'odd', desc: 'Bowl exactly 100', test: c => first(c, r => r.totals.includes(100)) },
  { key: 'jackpot', name: 'Jackpot', icon: '🎰', g: 'odd', desc: 'Bowl a 77, 111, 177 or 222', test: c => first(c, r => { const t = played(r).find(v => [77, 111, 177, 222].includes(v)); return t && `scored ${t}`; }) },
  { key: 'nice', name: 'Nice', icon: '😏', g: 'odd', desc: 'Bowl a game ending in 69', test: c => first(c, r => { const t = played(r).find(v => v % 100 === 69); return t && `scored ${t}`; }) },
  { key: 'dejaVu', name: 'Déjà Vu', icon: '👯', g: 'odd', desc: 'The same score twice in one night', test: c => first(c, r => new Set(played(r)).size < r.n && played(r).join(' / ')) },
  { key: 'twinning', name: 'Twinning', icon: '🪞', g: 'odd', desc: 'Tie another bowler’s exact score in two games on one night', test: c => first(c, (r, n) => r.totals.filter((t, k) => t != null && n.rows.some(o => o !== r && o.totals[k] === t)).length >= 2) },
  { key: 'cruiseControl', name: 'Cruise Control', icon: '🚗', g: 'odd', desc: 'All three games within 10 pins of each other', test: c => first(c, r => r.n === 3 && spread(r) <= 10 && r.totals.join(' / ')) },
  { key: 'rollerCoaster', name: 'Roller Coaster', icon: '🎢', g: 'odd', desc: '60 pins or more between your best and worst game of a night', test: c => first(c, r => r.n === 3 && spread(r) >= 60 && r.totals.join(' / ')) },
  // the long haul
  { key: 'seasonTicket', name: 'Season Ticket', icon: '🎟️', g: 'career', desc: 'Bowl 5 league nights in a row', test: c => { let run = 0; for (const n of c.all) { run = n.byPid[c.pid] ? run + 1 : 0; if (run >= 5) return { date: n.date }; } return null; } },
  { key: 'houseRegular', name: 'House Regular', icon: '🪑', g: 'career', desc: 'Bowl 10 league nights', test: c => after(c, 10, () => 1) },
  { key: 'laneVeteran', name: 'Lane Veteran', icon: '🎖️', g: 'career', desc: 'Bowl 25 league nights', test: c => after(c, 25, () => 1) },
  { key: 'pinCollector', name: 'Pin Collector', icon: '🎳', g: 'career', desc: 'Score 5,000 in total', test: c => after(c, 5000, r => r.series) },
  { key: 'heavyHitter', name: 'Heavy Hitter', icon: '🔨', g: 'career', desc: 'Score 10,000 in total', test: c => after(c, 10000, r => r.series) },
  { key: 'spareParts', name: 'Spare Parts', icon: '🔧', g: 'career', desc: 'Pick up 100 spares', test: c => after(c, 100, r => fr(r, 'spares')) },
  // badge levels
  { key: 'varietyPack', name: 'Variety Pack', icon: '📦', g: 'level', desc: 'Earn 10 different badges (not counting Hall of Shame)', test: c => c.keys.filter(k => !shameKeys.has(k)).length >= 10 && {} },
  { key: 'solidGold', name: 'Solid Gold', icon: '👑', g: 'level', desc: 'Three badges at Gold or higher (not counting Hall of Shame)', test: c => c.keys.filter(k => !shameKeys.has(k) && c.lv(k) >= 2).length >= 3 && {} },
  { key: 'royalFlush', name: 'Royal Flush', icon: '🃏', g: 'level', desc: 'Hold a Silver, Gold, Emerald, Platinum and Diamond badge at once', test: c => { const on = new Set(c.keys.map(c.lv)); return LEVELS.every((_, i) => on.has(i + 1)) && {}; } },
  { key: 'diamondHands', name: 'Diamond Hands', icon: '💎', g: 'level', desc: 'Get any badge to Diamond (not counting Hall of Shame)', test: c => c.keys.some(k => !shameKeys.has(k) && c.lv(k) === LEVELS.length) && {} },
  // nothing to be proud of
  { key: 'drownedInMilk', name: 'Drowned in Milk', icon: '🌊', g: 'shame', desc: 'All three games under 100', test: c => first(c, r => r.n === 3 && r.totals.every(t => t < 100) && r.totals.join(' / ')) },
  { key: 'wastedTurkey', name: 'Wasted Turkey', icon: '🍂', g: 'shame', desc: 'Bowl a Turkey and still finish that game under 125', test: c => { const e = c.ach.turkey?.log.find(x => { const r = c.nights.find(y => y.n.date === x.date)?.r; return r && r.totals[x.game - 1] < 125; }); return e ? { date: e.date, detail: `Game ${e.game}` } : null; } },
  { key: 'badBreakup', name: 'Bad Breakup', icon: '💔', g: 'shame', desc: 'Lose two games by 1 pin in the same night', test: c => first(c, (r, n, x) => (x.badges.get('heartbreaker') || 0) >= 2) },
  { key: 'walkOfShame', name: 'Walk of Shame', icon: '🚶', g: 'shame', desc: 'Earn 4 different Hall of Shame badges', test: c => c.keys.filter(k => shameKeys.has(k)).length >= 4 && {} },
  { key: 'gutterMayor', name: 'Gutter Mayor', icon: '🎩', g: 'shame', desc: 'Throw 25 gutter balls', test: c => after(c, 25, r => fr(r, 'gutters')) },
  { key: 'basementDweller', name: 'Basement Dweller', icon: '🕸️', g: 'shame', desc: 'Finish last on 3 nights', test: c => { let k = 0; for (const x of c.nights) if (x.last && ++k === 3) return { date: x.n.date }; return null; } },
];
function after2(c, n, key) { let t = 0; for (const e of c.ach[key]?.log || []) { t += e.times; if (t >= n) return { date: e.date }; } return null; }

// → { pid: { key: { date, detail } } }
export function unlocks(data, nights, achievements) {
  const name = Object.fromEntries(BADGES.map(b => [b.key, b.name])), out = {};
  for (const p of data.players) {
    const ach = achievements[p.id] || {}, byNight = {};
    for (const [k, e] of Object.entries(ach)) for (const x of e.log) if (x.date) { const m = byNight[x.date] ||= new Map(); m.set(k, (m.get(k) || 0) + x.times); }
    const mine = nights.filter(n => n.byPid[p.id]).map(n => {
      const r = n.byPid[p.id], badges = byNight[n.date] || new Map();
      return { n, r, badges, good: [...badges.keys()].filter(k => !shameKeys.has(k) && k !== 'firstStrike').map(k => name[k]), last: n.rows.length >= 4 && r.place === Math.max(...n.rows.map(q => q.place)) };
    });
    const c = { pid: p.id, nights: mine, all: nights, ach, keys: Object.keys(ach), lv: k => badgeLevel(k, ach[k]).level };
    out[p.id] = {};
    if (mine.length) for (const u of UNLOCKS) { const hit = u.test(c); if (hit) out[p.id][u.key] = { date: hit.date || null, detail: hit.detail || null }; }
  }
  return out;
}
