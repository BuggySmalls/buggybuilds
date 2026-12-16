// "Who gets in" rules for cliques (Nick, Dec 16 2026: more customizable). Shared by the site and the account server.
// rules = { match: 'all' | 'any', period: 'all' | 'season', list: [{ k, n }, { k: 'badge', b, n }, { k: 'hand', v }] }
import { BADGES } from './engine.js';
export const MAX_RULES = 5;
export const HANDS = ['Right', 'Left', 'Two-handed'];
// key: [label, unit text, min, max, starting value, test(stats, n)]
export const KINDS = {
  hg: ['High game at least', n => `a ${n}+ game`, 1, 300, 150, (s, n) => s.hg != null && s.hg.v >= n],
  hs: ['High series at least', n => `a ${n}+ series`, 1, 900, 400, (s, n) => s.hs != null && s.hs.v >= n],
  avgMin: ['Average at least', n => `an average of ${n} or better`, 1, 300, 120, (s, n) => s.avg != null && s.avg >= n],
  avgMax: ['Average at most', n => `an average of ${n} or worse`, 1, 300, 100, (s, n) => s.avg != null && s.avg <= n],
  nights: ['Nights bowled at least', n => `${n}+ night${n === 1 ? '' : 's'} bowled`, 1, 200, 5, (s, n) => s.nights >= n],
  wins: ['Winning nights at least', n => `${n}+ winning night${n === 1 ? '' : 's'}`, 1, 200, 3, (s, n) => s.nightWins >= n],
  strikes: ['Total strikes at least', n => `${n}+ strike${n === 1 ? '' : 's'}`, 1, 5000, 25, (s, n) => s.strikes >= n],
  spares: ['Total spares at least', n => `${n}+ spare${n === 1 ? '' : 's'}`, 1, 5000, 25, (s, n) => s.spares >= n],
  gutters: ['Gutter balls at least', n => `${n}+ gutter ball${n === 1 ? '' : 's'}`, 1, 5000, 10, (s, n) => s.gutters >= n],
};
const badge = b => BADGES.find(x => x.key === b);
const int = (v, lo, hi) => Number.isInteger(+v) && +v >= lo && +v <= hi ? +v : null;

// Returns clean rules, or null if anything in there isn't allowed
export function cleanRules(r) {
  if (!r || !Array.isArray(r.list) || !r.list.length || r.list.length > MAX_RULES) return null;
  const list = r.list.map(x => {
    if (!x || typeof x !== 'object') return null;
    if (x.k === 'badge') { const n = int(x.n ?? 1, 1, 500); return badge(x.b) && n ? { k: 'badge', b: x.b, n } : null; }
    if (x.k === 'hand') return HANDS.includes(x.v) ? { k: 'hand', v: x.v } : null;
    if (!Object.hasOwn(KINDS, x.k)) return null;
    const n = int(x.n, KINDS[x.k][2], KINDS[x.k][3]); return n ? { k: x.k, n } : null;
  });
  return list.every(Boolean) ? { match: r.match === 'any' ? 'any' : 'all', period: r.period === 'season' ? 'season' : 'all', list } : null;
}
export const ruleText = x => x.k === 'badge' ? `the ${badge(x.b)?.name || x.b} badge${x.n > 1 ? ` ${x.n}+ times` : ''}` : x.k === 'hand' ? (x.v === 'Two-handed' ? 'a two-handed throw' : `a ${x.v.toLowerCase()}-handed throw`) : KINDS[x.k][1](x.n);
export function rulesText(r) {
  const t = r.list.map(ruleText), last = t.pop();
  const timed = r.period === 'season' && r.list.some(x => x.k in KINDS);
  return (t.length ? `${t.join(', ')} ${r.match === 'any' ? 'or' : 'and'} ${last}` : last) + (timed ? ' this season' : '');
}
// stats = one bowler from E.aggregate, earned = their badges, p = their player entry
export function passes(r, stats, earned, p) {
  const one = x => x.k === 'badge' ? (earned?.[x.b]?.count || 0) >= x.n : x.k === 'hand' ? p?.hand === x.v : !!stats && KINDS[x.k][5](stats, x.n);
  return r.match === 'any' ? r.list.some(one) : r.list.every(one);
}
