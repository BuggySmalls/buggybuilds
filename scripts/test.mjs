// Engine tests. Run: node scripts/test.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { UNLOCKS, GROUPS, unlocks, titleLevel, titleMoments } from '../public/js/unlocks.js';
import { HOOKS, TITLE_HOOKS, EMBLEM_HOOKS, pickHook, hookLabel } from '../public/js/nudge-hooks.js';
import { sortAthletes, withPractice } from '../public/js/athletes.js';
import * as E from '../public/js/engine.js';
import { learnNames, matchNames, settleGame } from '../public/js/lane-names.js';
import { insights, rescore } from '../public/js/insights.js';

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

const base = () => ({
  league: { seasons: [{ start: '2026-10-21' }], championship: { points: [10, 8, 6, 4] } },
  players: ['amy', 'ben', 'cal', 'dee'].map(id => ({ id, name: id, active: true })),
  events: [],
});

// --- matching a scoreboard photo to bowlers (real screen names from Dec 16 + 23 2026)
{ const people = JSON.parse(readFileSync(new URL('../public/data/league.json', import.meta.url))).players;
  const yes = new Set(['curran', 'poopbird', 'queue', 'nick', 'n8', 'natehasboobs', 'kayleigh', 'buggy', 'liam', 'james']);
  const m = (names, o = {}) => matchNames(names.map(([name, total]) => ({ name, total })), { people, yes, date: '2026-12-30', lane: 2, ...o }).map(r => r.pid + (r.unsure ? '?' : ''));
  eq(m([['CURRAN', 177], ['POOPBIR', 113], ['Q', 105], ['NICK', 94]]), ['curran', 'poopbird', 'queue', 'nick'], 'every name on Dec 23 lane 2');
  eq(m([['SCOOT', 110], ['J', 98], ['KAY', 72]]), ['n8', 'natehasboobs', 'kayleigh?'], 'every name on Dec 23 lane 4');
  eq(m([['BUG', 111], ['LOTLIZ', 121], ['JAMES', 79]]), ['buggy?', 'liam', 'james'], 'every name on Dec 23 lane 1');
  eq(m([['KATELY', 118], ['SYDNEY', 75], ['FONTES', 103], ['KATELYN', 0]], { yes: new Set(['k8lyn', 'fontes', 'sydney']) }), ['k8lyn', 'sydney', 'fontes'], 'a zero row off the edge of the screen is dropped');
  eq(m([['CURRAM', 140], ['P00PBIRD', 120]]), ['curran?', 'poopbird?'], 'misread letters are a flagged guess');
  eq(m([['BIG DAWG', 140]]), ['null'], 'a name that fits nobody is left for Nick');
  eq(m([['SOPHIE', 90]]), ['sophie?'], 'someone who didn’t check in is flagged');
  const ap = [{ date: '2026-12-30', lane: 2, read: { rows: [{ name: 'BIG DAWG', total: 140, pid: null }, { name: 'CURRAN', total: 150, pid: 'curran' }] }, scores: { n8: 140, curran: 150 } }];
  eq(m([['BIG DAWG', 99]], { learned: learnNames(ap) }), ['n8'], 'a name Nick fixed once is right the next game');
  eq(m([['BIG DAWG', 99]], { learned: learnNames([{ ...ap[0], scores: { n8: 141, curran: 150 } }]) }), ['n8'], 'even when he fixed the score too');
  eq(m([['BIG DAWG', 99]], { learned: learnNames([...ap, { ...ap[0], date: '2026-12-23', scores: { liam: 140, curran: 150 } }]), date: '2027-01-06' }), ['liam?'], 'a name two bowlers have used is flagged');
  const g1 = [{ name: 'CURRAN', total: 166 }, { name: 'Q', total: 75 }], g2 = [{ name: 'CURRAN', total: 162 }, { name: 'Q', total: 109 }], T = 36e5, o = (game, rows, at) => ({ game, rows, at });
  eq([settleGame(1, g2, [o(1, g1, 0)], T), settleGame(1, g1, [o(1, g1, 0)], T), settleGame(2, g1, [o(1, g1, 0)], T), settleGame(1, g2, [o(1, g1, T - 6e4)], T), settleGame(1, g2, [], T), settleGame(1, g2, [o(1, [{ name: 'KATE', total: 90 }], 0)], T)],
    [2, 1, 1, 1, 1, 1], 'a misread header is caught by the other photos'); }

// --- team record on profiles
{ const d = base(); d.events = [
    { date: '2026-10-21', status: 'completed', scores: { amy: [150, 100, 120], ben: [150, 100, null], cal: [100, 150, 120], dee: [100, 150, 120] }, teams: [{ name: 'Red', pids: ['amy', 'ben'] }, { name: 'Blue', pids: ['cal', 'dee'] }] },
    { date: '2026-10-28', status: 'completed', scores: { amy: [150, 100, 120], cal: [100, 150, 120] } }];
  const n = E.buildNights(d), r = p => E.teamRecord(n, p, x => E.teamsFor(d, x.date));
  const res = E.teamResults(n[0], d.events[0].teams), wins = t => res.find(x => x.name === t).wins;
  eq([r('amy').w + r('amy').t / 2, r('cal').w + r('cal').t / 2], [wins('Red'), wins('Blue')], 'team record agrees with the team wins on the results page');
  eq([r('amy').w + r('amy').l + r('amy').t, r('ben').w + r('ben').l + r('ben').t, r('amy').nights], [3, 2, 1], 'only team games you bowled count'); }

// --- Cereal Athletes standings sort
{ const r = { a: 2, b: 1, c: null, d: 3 }, by = id => r[id];
  eq(sortAthletes(['a', 'b', 'c', 'd'], by, 1), ['b', 'a', 'd', 'c'], 'athletes best first, unranked last');
  eq(sortAthletes(['a', 'b', 'c', 'd'], by, -1), ['d', 'a', 'b', 'c'], 'athletes worst first, unranked still last'); }

// --- practice games count in Cereal Athletes only
{ const b = { games: 2, pins: 200, avg: 100, hg: { v: 110 }, strikes: 0, strikeOpp: 20, spares: 0, spareOpp: 20 }, o = withPractice(b, [{ date: '2026-11-25', games: [{ score: 190, frames: 'X X X 27 X X S8- 51 7/ XXX' }, { score: 110 }] }]);
  eq([o.games, o.avg, o.hg.v, o.strikes, b.games], [4, 125, 190, 8, 2], 'practice joins the average without touching league numbers'); }

// --- leaderboard counts
{ const f = s => E.frameStats(E.parseFrames(s));
  eq(['X X X X X X X X X XXX', 'X X X 9/ X X X 9- 9- 9-', 'X X 9- X X 9- 9- 9- 9- XXX'].map(s => f(s).turkeys), [1, 2, 1], 'one Turkey per run of 3+ strikes');
  const d = base(); d.events = [{ date: '2026-10-21', status: 'completed', scores: { amy: [150, 149, 201], ben: [100, null, null] } }];
  eq(E.aggregate(d, E.buildNights(d)).amy.g150, 2, '150 games count 150 and up'); }

// --- add-your-photo lines
eq(new Set([0, 1, 2, 3, 4, 5].map(i => pickHook(i, { avg: 104, teamNight: true }).key)).size, HOOKS.length, 'every photo line gets a turn');
ok([0, 1, 2, 3, 4, 5].every(i => !['average', 'draw'].includes(pickHook(i, {}).key)), 'photo lines that don’t apply are skipped');
eq([hookLabel('cops'), hookLabel('constructor'), hookLabel(null)], ['hiding from the cops', '', ''], 'photo line labels');

ok([...TITLE_HOOKS, ...EMBLEM_HOOKS].every(h => h.text({ n: 1 }) && !/1 (titles|emblems)/.test(h.text({ n: 1 }))), 'title and emblem lines read right with one unlocked');

// --- frames
eq(E.parseFrames('X X X X X X X X X XXX').score, 300, 'perfect game');
eq(E.parseFrames('X 7/ 81 9- X X 54 6/ X X8/').score, 177, 'mixed game');
eq(E.parseFrames('5/ 5/ 5/ 5/ 5/ 5/ 5/ 5/ 5/ 5/5').score, 150, 'all spares');
ok(E.parseFrames('X X X').error, 'short game is rejected');
ok(E.parseFrames('X 7/ 81 9- X X 54 6/ X 9/').error, '10th frame spare needs a third ball');

// --- adding scores updates standings, and averages are truncated league-style
let d = base();
d.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [150, 160, 171], ben: [200, 140, 130], cal: [100, 100, 100] } });
let n = E.buildNights(d);
let agg = E.aggregate(d, n);
eq(agg.amy.avg, 160, 'amy average 481/3 truncates to 160');
eq(agg.ben.avg, 156, 'ben average 470/3 truncates to 156');
eq(agg.dee.games, 0, 'absent bowler has no games');
eq(n[0].rows.map(r => r.pid), ['amy', 'ben', 'cal'], 'night order by series');

// --- wins vs the field: each game against every other bowler
// game1: ben 200 > amy 150 > cal 100 ; game2: amy 160 > ben 140 > cal 100 ; game3: amy 171 > ben 130 > cal 100
eq([n[0].byPid.amy.w, n[0].byPid.amy.l], [5, 1], 'amy 5-1 vs field');
eq([n[0].byPid.ben.w, n[0].byPid.ben.l], [4, 2], 'ben 4-2 vs field');
eq([n[0].byPid.cal.w, n[0].byPid.cal.l], [0, 6], 'cal 0-6 vs field');

// --- monthly points by weekly finish (scratch)
eq(n[0].rows.map(r => r.points), [10, 8, 6], 'points by finish');
d.events.push({ date: '2026-10-28', status: 'completed', scores: { amy: [100, 100, 100], ben: [210, 220, 230], cal: [150, 150, 150], dee: [150, 150, 150] } });
n = E.buildNights(d);
eq([n[1].byPid.cal.points, n[1].byPid.dee.points], [7, 7], 'a tie for 2nd splits the 8 and 6 points');
const m = E.months(d, n, '2026-10-29T00:00:00')[0];
eq(m.table.map(r => [r.id, r.points]), [['ben', 18], ['amy', 14], ['cal', 13], ['dee', 7]], 'October points table');

// --- head to head is game-by-game on shared nights only
const h = E.headToHead(n, 'amy', 'ben');
eq([h.w, h.l, h.games], [2, 4, 6], 'amy vs ben 2-4 over 6 games');
eq(h.bigLoss.v, 130, 'largest defeat 230-100');
eq(E.headToHead(n, 'amy', 'dee').games, 3, 'dee only shares week 2');

// --- records update when broken
let rec = E.records(d, n, null);
eq(rec.fame.find(r => r.title === 'Highest game').value, '230', 'high game 230');
d.events.push({ date: '2026-11-04', status: 'completed', scores: { cal: [279, 120, 130], amy: [150, 150, 150] } });
n = E.buildNights(d);
rec = E.records(d, n, null);
const hg = rec.fame.find(r => r.title === 'Highest game');
eq([hg.value, hg.holder], ['279', 'cal'], 'new high game replaces old record');

// --- editing a past score recalculates everything derived from it
d.events[0].scores.cal = [300, 100, 100];
n = E.buildNights(d);
agg = E.aggregate(d, n);
eq(agg.cal.hg.v, 300, 'edited score becomes the high game');
eq(n[0].byPid.cal.w, 2, 'edited game 1 now beats both');
eq(E.records(d, n, null).fame.find(r => r.title === 'Highest game').value, '300', 'record follows the edit');

// --- validation catches impossible scores and mismatched frames
const bad = base();
bad.events.push({ date: '2026-10-21', scores: { amy: [301, 150], zed: [100] }, frames: { amy: [null, 'X X X X X X X X X XXX'] } });
const errs = E.validate(bad);
ok(errs.some(e => e.includes('301')), 'rejects 301');
ok(errs.some(e => e.includes('zed')), 'rejects unknown bowler');
ok(errs.some(e => e.includes('frames add up to 300')), 'rejects frames that disagree with the score');

// --- frame stats only count where frames exist
d = base();
d.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [177], ben: [150] }, frames: { amy: ['X 7/ 81 9- X X 54 6/ X X8/'] } });
n = E.buildNights(d); agg = E.aggregate(d, n);
eq([agg.amy.strikes, agg.amy.strikeOpp], [5, 11], 'amy strikes 5 of 11');
eq(agg.ben.strikePct, null, 'no strike % without frames');

// --- next night uses Eastern time
const nn = E.nextNight({ league: { seasons: [{ start: '2026-10-21' }], startTime: '19:15', timezone: 'America/New_York' }, events: [] }, new Date('2026-10-14T19:00:00Z'));
eq(nn.start.toISOString(), '2026-10-21T23:15:00.000Z', '7:15 PM EDT on Oct 21');

// --- every month is a season (Nick, Dec 31 2026)
{
  const L = { monthlySeasons: true, championship: { combine: [['2026-10', '2026-11']] }, seasons: [{ name: 'October–November 2026', start: '2026-10-21', end: '2026-11-30' }, { name: 'December 2026', start: '2026-12-02', end: null }] };
  const z = { league: L, events: [{ date: '2026-12-30' }] }, list = E.seasonList(z);
  eq(list.map(s => [s.name, s.start, s.end]), [['October–November 2026', '2026-10-21', '2026-11-30'], ['December 2026', '2026-12-02', '2026-12-31'], ['January 2027', '2027-01-06', '2027-01-31'], ['February 2027', '2027-02-03', '2027-02-28'], ['March 2027', '2027-03-03', '2027-03-31']], 'months roll into seasons');
  eq(['2026-12-31', '2027-01-05', '2027-01-06', '2027-02-01', '2027-02-03'].map(t => E.currentSeason(z, t).name), ['December 2026', 'December 2026', 'January 2027', 'January 2027', 'February 2027'], 'a season lasts until the next one’s first night');
  eq(E.scheduleDates(z).filter(d => d > '2026-12-30').slice(0, 5), ['2027-01-06', '2027-01-13', '2027-01-20', '2027-01-27', '2027-02-03'], 'schedule keeps stepping by week');
  eq(E.seasonList({ league: { ...L, monthlySeasons: false } }).length, 2, 'off unless the league turns it on');
  eq(E.seasonList({ league: L, events: [{ date: '2027-12-29' }] }).at(-1).name, 'March 2028', 'never runs out');
}

// --- handicap months rank weekly finish on handicap series
d = base();
d.league.handicap = { basis: 220, percent: 90 };
d.league.championship.handicapFrom = '2026-11';
d.events.push({ date: '2026-10-28', status: 'completed', scores: { amy: [200, 200, 200], ben: [120, 120, 120] } });
d.events.push({ date: '2026-11-04', status: 'completed', scores: { amy: [190, 190, 190], ben: [140, 140, 140] } });
n = E.buildNights(d);
eq([n[0].handicap, n[1].handicap], [false, true], 'October scratch, November handicap');
eq([n[1].byPid.amy.hdcp, n[1].byPid.ben.hdcp], [18, 90], 'handicap = 90% of (220 - average going in)');
eq([n[1].byPid.amy.hdcpSeries, n[1].byPid.ben.hdcpSeries], [624, 690], 'handicap series');
eq([n[1].byPid.ben.points, n[1].byPid.amy.points], [10, 8], 'handicap winner takes the points');
eq([n[1].byPid.amy.place, n[1].byPid.ben.place], [1, 2], 'scratch places unchanged');
eq(n[0].byPid.ben.hdcp, 90, 'first night handicap comes from that night');

// --- pins knocked down vs score
eq(E.frameStats(E.parseFrames('X X X X X X X X X XXX')).pinsDown, 120, 'a 300 knocks down 120 pins');
eq(E.frameStats(E.parseFrames('9- 9- 9- 9- 9- 9- 9- 9- 9- 9-')).pinsDown, 90, 'no marks: pins down equals score');

// --- purse: buy-ins paid out by rule, ties split
d = base();
d.league.purse = { buyIn: 5, payouts: [{ key: 'highGame', label: 'High game', share: .5 }, { key: 'highSeries', label: 'High series', share: .5 }] };
d.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [210, 100, 100], ben: [150, 150, 160], cal: [210, 90, 90], dee: [100, 100, 100] } });
n = E.buildNights(d);
const pu = E.purse(d, n);
eq(pu.nights[0].pot, 20, 'pot is 4 x $5');
eq([pu.totals.amy.won, pu.totals.cal.won, pu.totals.ben.won], [5, 5, 10], 'tied high game splits $10; high series takes $10');
eq(pu.totals.dee.net, -5, 'net = won minus buy-ins');

// --- betchas: winner gets the dollar amount read from the stakes; loser isn't charged; open, tied and no-show bets pay nothing
const bets = [
  { id: 1, date: '2026-10-21', from: 'dee', to: 'ben', stakes: 'loser buys a round', amount: 10, status: 'accepted', paidAt: 1, gotAt: 2 },
  { id: 2, date: '2026-10-21', from: 'amy', to: 'cal', stakes: 'loser pays $7', amount: 0, status: 'accepted', paidAt: 1, gotAt: 2 },
  { id: 3, date: '2026-10-21', from: 'ben', to: 'amy', stakes: '$20', amount: 0, status: 'open' },
  { id: 4, date: '2026-10-21', from: 'ben', to: 'zed', stakes: '$20', amount: 0, status: 'accepted' },
];
const pb = E.purse(d, n, bets);
eq([pb.totals.ben.won, pb.totals.dee.paidIn], [20, 5], 'ben wins the $10 betcha; dee is not charged');
eq([pb.totals.amy.won, pb.totals.cal.paidIn], [12, 5], 'amount read from the stakes text');
eq([pb.totals.ben.betWon, pb.nights[0].pot], [10, 20], 'open and no-show bets pay nothing; pot unchanged');
// settling up (Nick, Oct 25 2026): nothing hits the purse until the loser says paid AND the winner confirms
const half = bets.map(b => b.id === 1 ? { ...b, gotAt: null } : b);
const ph = E.purse(d, n, half);
eq([ph.totals.ben.betWon, ph.pendingBets.length, ph.pendingBets[0]?.loser], [0, 1, 'dee'], 'unconfirmed betcha waits; listed as pending');
eq(E.purse({ ...d, betcha: { settled: [1] } }, n, half).totals.ben.betWon, 10, 'Nick can mark a betcha settled');
d.events[0].scores.cal = [210, 100, 100];
eq(E.purse(d, E.buildNights(d), bets).totals.amy.betWon, 0, 'tied series pays nothing');
for (const [txt, v] of [['loser pays $5', 5], ['5 bucks', 5], ['ten dollars', 10], ['twenty-five bucks', 25], ['a fiver', 5], ['a tenner says I win', 10], ['loser owes a dollar', 1], ['10$', 10], ['loser buys a round', 0], ['wear the cereal box hat', 0], ['$500', 100], ['200 game or bust', 0], ['$2.50 says I win', 2.5], ['loser pays 3.75 bucks', 3.75], ['75 cents', 0.75], ['$1.5', 1.5]])
  eq(E.stakesDollars(txt), v, `stakes "${txt}" reads as $${v}`);
// cents on the bet, purse rounds up (Nick, Oct 28 2026)
eq([E.betPurse({ stakes: '$2.50' }), E.betPurse({ stakes: '$5' }), E.betPurse({ amount: 0.25, stakes: 'x' }), E.betPurse({ stakes: 'a round' })], [3, 5, 1, 0], 'purse rounds betcha cents up to whole dollars');

// adjust any betcha (Nick, Nov 4 2026): set amount beats the stakes, -1 = set to $0 on purpose
eq([E.betAmount({ amount: 8, stakes: '$5' }), E.betAmount({ amount: -1, stakes: '$5' }), E.betPurse({ amount: -1, stakes: '$5' }), E.betAmount({ amount: 0, stakes: '$5' })], [8, 0, 0, 5], 'adjusted betcha amounts override the stakes text');
// --- matches to watch picks three distinct pairings with reasons
d = base();
d.players.push({ id: 'eve', name: 'eve' }, { id: 'fay', name: 'fay' });
for (const [date, s] of [['2026-10-21', [150, 152, 180, 181, 120, 200]], ['2026-10-28', [151, 150, 182, 179, 125, 198]], ['2026-11-04', [149, 153, 178, 183, 118, 202]]])
  d.events.push({ date, status: 'completed', scores: Object.fromEntries(['amy', 'ben', 'cal', 'dee', 'eve', 'fay'].map((id, i) => [id, [s[i], s[i], s[i]]])) });
n = E.buildNights(d);
const mw = E.matchesToWatch(d, n, n, '2026-11-05', '2026-11-11');
eq(mw.length, 3, 'three matches');
eq(mw.filter(m => m.motw).length, 1, 'one match of the week');
ok(mw.every(m => m.reasons.length), 'each match has a reason');
ok(new Set(mw.flatMap(m => [m.a, m.b])).size === 6, 'nobody appears twice');

// --- badges can be earned more than once
d = base();
d.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [201, 99, 150], ben: [150, 150, 150], cal: [202, 151, 151], dee: [90, 90, 90] } });
d.events.push({ date: '2026-10-28', status: 'completed', scores: { amy: [210, 205, 95], ben: [180, 160, 120], cal: [100, 100, 100], dee: [100, 100, 100] },
  frames: { amy: ['X 9/ X 9/ X 9/ X 9/ X 9/X', null, null] } });
n = E.buildNights(d);
let ach = E.achievements(d, n, null);
eq(ach.amy.club200.count, 3, 'three 200 games counted');
eq(ach.amy.soggy.count, 2, 'two sub-100 games counted');
eq(ach.dee.triplicate.count, 2, 'triplicate both weeks');
eq(ach.cal.cleanSweep.count, 1, 'clean sweep on week 1');
eq(ach.amy.heartbreaker.count, 2, 'lost by one pin twice in week 1');
eq(ach.ben.fade.count, 1, 'the fade');
eq(ach.amy.dutch200, undefined, 'Dutch 200 needs a 200 score');
eq(E.parseFrames('X 9/ X 9/ X 9/ X 9/ X 9/X').score, 200, 'a Dutch 200 scores 200');
d.events[1].scores.amy[0] = 200;
ach = E.achievements(d, E.buildNights(d), null);
eq(ach.amy.dutch200.count, 1, 'Dutch 200 detected');

// --- badge levels and one-off unlocks (Nick, Dec 17 2026)
eq(E.badgeLevel('turkey', { count: 1 }).name, 'Silver', 'one Turkey is Silver');
eq(E.badgeLevel('turkey', { count: 4 }).name, 'Gold', 'four is Gold');
eq(E.badgeLevel('turkey', { count: 5 }).name, 'Emerald', 'five is Emerald');
eq(E.badgeLevel('turkey', { count: 24 }).name, 'Platinum', '24 is Platinum');
eq(E.badgeLevel('turkey', { count: 25 }).name, 'Diamond', '25 is Diamond');
eq(E.badgeLevel('firstStrike', { n: 9 }).level, 0, 'Strike! starts at 10 strikes');
eq(E.badgeLevel('firstStrike', { n: 250 }).name, 'Diamond', 'Strike! Diamond at 250');
eq(ach.amy.firstStrike.n, 6, 'Strike! counts every strike, not every game');
eq(ach.amy.club200.log.find(x => x.up === 'Gold')?.game, 1, 'a rare badge flips to Gold on the second one');
eq([E.badgeLevel('hambone', { count: 10 }).name, E.badgeLevel('perfect', { count: 1 }).name, E.badgeLevel('perfect', undefined).level], ['Diamond', 'Diamond', 0], 'rare is Diamond at 10, legendary at 1');
eq([E.frameStats(E.parseFrames('-9 5- -/ 1- F3 X 11 11 11 X-1')).gutters, E.frameStats(E.parseFrames('1- 1- 1- 1- 1- 1- 1- 1- 1- 1-')).gutters], [2, 0], 'a gutter ball is a 0 on the first throw only');
{
  const keys = UNLOCKS.map(u => u.key);
  eq(new Set([...keys, ...E.BADGES.map(b => b.key)]).size, keys.length + E.BADGES.length, 'unlock keys are unique and differ from badge keys');
  ok(keys.every(k => /^[A-Za-z0-9]{1,24}$/.test(k) && k !== 'none') && UNLOCKS.every(u => GROUPS.some(([g]) => g === u.g)), 'unlock keys are saveable and grouped');
  const u = unlocks(d, E.buildNights(d), ach);
  ok(u.ben.topOfTheBox === undefined && u.dee.drownedInMilk && u.cal.topOfTheBox && !u.dee.topOfTheBox, 'titles land on the right bowlers');
  ok(UNLOCKS.every(x => x.once || (x.steps.length === 5 && x.steps.every((s, i) => !i || s > x.steps[i - 1]))), 'every title has five rising levels, or is once-only');
  const ds = UNLOCKS.find(x => x.key === 'drownedInMilk'), cc = UNLOCKS.find(x => x.key === 'mercyRule');
  eq(titleLevel(ds, { n: 3 }).name, 'Gold', 'three times is Gold'); eq(titleLevel(cc, { n: 10 }).name, 'Diamond', 'a rare feat is Diamond at 10'); eq(titleLevel(cc, undefined).level, 0, 'locked');
  { // gutter balls read from dashes, and betcha titles
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [0, 10, 20], ben: [100, 100, 100] }, frames: { amy: ['-- -- -- -- -- -- -- -- -- --', '1- 1- 1- 1- 1- 1- 1- 1- 1- 1-', null] } });
    const nz = E.buildNights(z), bet = i => ({ id: i, from: 'amy', to: 'ben', date: '2026-10-21', status: 'accepted', stakes: '$5', gotAt: 1 }), uz = unlocks(z, nz, E.achievements(z, nz, null), [bet(1), bet(2), bet(3), bet(4), { ...bet(5), status: 'declined' }]);
    ok(uz.amy.safeWord?.n === 1 && uz.amy.priest?.detail === '10 gutter balls' && uz.amy.godSaw?.n === 1, 'a dash on a full rack is a gutter ball; a missed second ball is not');
    ok(uz.ben.birthdayCard?.n === 20 && uz.ben.taxExempt?.n === 1 && uz.amy.fourStates?.n === 4 && uz.amy.paidMyDues?.n === 1 && !uz.amy.birthdayCard, 'betcha titles');
  }
  { // Dec 21 2026: Wild Turkey, Neat needs the win; one gutter night counts once; 200 games count each
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [200, 230, 199], ben: [30, 100, 100], cal: [0, 10, 20] }, frames: { ben: ['-- -- -- -- -- -- -- -- -- XXX', null, null] } });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.haircut?.n === 2 && !uz.ben.wildNeat && uz.ben.gutterLane?.n === 1 && !uz.amy.gutterLane, 'haircut, gutter lane, and no neat pour without the win');
    z.events[0].scores.amy = [20, 20, 20]; const n2 = E.buildNights(z); ok(unlocks(z, n2, E.achievements(z, n2, null)).ben.wildNeat?.n === 1, 'neat pour with the win');
  }
  { // #49 Dec 26 2026: Foreign Exchange Student = a Charlotte bowler tops the Both leagues board (6+ games, approved CLT nights only)
    const z = base(); z.players.push({ id: 'zed', name: 'zed', active: true }); z.leagues = { clt: { members: ['zed'] } };
    z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [150, 150, 150], ben: [100, 100, 100] } }, { date: '2026-10-28', status: 'completed', scores: { amy: [150, 150, 150] } });
    const lg = [{ lg: 'clt', date: '2026-10-22', mix: true, rows: [{ pid: 'zed', scores: [180, 180, 180] }, { name: 'Walk In', scores: [250, 250, 250] }] },
      { lg: 'clt', date: '2026-10-29', mix: true, rows: [{ pid: 'zed', scores: [170, 170, 170] }] }, { lg: 'clt', date: '2026-11-05', mix: false, rows: [{ pid: 'zed', scores: [300, 300, 300] }] }];
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null), [], {}, lg);
    ok(uz.zed.foreignExchange?.date === '2026-10-29' && uz.zed.foreignExchange.n === 1 && !uz.amy.foreignExchange, 'foreign exchange: CLT bowler #1 once they have 6 games; unapproved nights and typed names skipped');
    ok(!unlocks(z, nz, E.achievements(z, nz, null)).zed.foreignExchange, 'foreign exchange: no Charlotte nights, no title');
  }
  { // #106-#109 Dec 29 2026: Rock Bottom (new low, then lower the same night), Mid-Life Crisis (career best after night 20), Ten Rounds (clean game), Licked the Bowl (hat trick)
    const z = base(); z.events.push({ date: '2026-09-02', status: 'completed', scores: { amy: [120, 130, 140], ben: [150, 150, 150] }, frames: { ben: ['X X X X X X X X X 9/X', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', null] } },
      { date: '2026-09-09', status: 'completed', scores: { amy: [110, 100, 150], ben: [100, 150, 150] } });
    for (let k = 0; k < 20; k++) z.events.push({ date: `2027-0${1 + Math.floor(k / 4)}-${String(1 + (k % 4) * 7).padStart(2, '0')}`, status: 'completed', scores: { amy: [140, 140, 140] } });
    z.events.push({ date: '2027-06-02', status: 'completed', scores: { amy: [155, 120, 120] } });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.rockBottom?.n === 1 && uz.amy.rockBottom.date === '2026-09-09' && !uz.ben.rockBottom, 'rock bottom: a new low, then lower again that night (ben only tied his low)');
    ok(uz.amy.midlifeCrisis?.n === 1 && uz.amy.midlifeCrisis.date === '2027-06-02', 'mid-life crisis: a career best after the 20th night');
    ok(uz.ben.tenRounds?.n === 1 && !uz.amy.tenRounds, 'ten rounds: a mark in every frame');
  }
  { // #110 Dec 30 2026: Two in the Pink, One in the Stink = XX then a gutter (not a foul) the next frame
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [74, 64, 100], ben: [60, 100, 100] }, frames: { amy: ['X X -1 -- -- -- -- -- -- --', 'X X F- -- -- -- -- -- -- --', null], ben: ['X -- X -- -- -- -- -- -- --', null, null] } });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.pinkStink?.n === 1 && !uz.ben.pinkStink, 'pink/stink: two strikes then a gutter; a foul or a split strike pair does not count');
  }
  { // Dec 22 2026: Nine Lives = five 9s on the first ball in one game
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [100, 100, 100], ben: [46, 36, 90], cal: [80, 80, 80] }, frames: { ben: ['9- 9- 9- 9- 9/ -- -- -- -- --', '9- 9- 9- 9- -- -- -- -- -- --', null] } },
      { date: '2026-10-28', status: 'completed', scores: { amy: [100, 160, 149], ben: [90, 90, 90], cal: [80, 80, 80] } });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.ben.nineLives?.n === 1 && !uz.amy.nineLives, 'nine lives: five first-ball 9s in one game');
  }
  { // Dec 23 2026: Last Place Has a Pool (last in a finished month, made half its nights) and Sleeping on the Couch (beat your partner)
    const z = base(); z.teamPairs = [['amy', 'ben', 3]];
    z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [150, 150, 150], ben: [100, 100, 100], cal: [120, 120, 120], dee: [90, 90, 90] } },
      { date: '2026-10-28', status: 'completed', scores: { amy: [150, 150, 150], ben: [100, 100, 100], cal: [120, 120, 120], dee: [130, 130, 130] } },
      { date: '2026-11-04', status: 'completed', scores: { amy: [100, 100, 100], ben: [150, 150, 150], cal: [120, 120, 120], dee: [90, 90, 90] } });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.ben.poolParty?.n === 1 && uz.ben.poolParty.date === '2026-10-28' && uz.dee.poolParty?.date === '2026-11-04' && !uz.amy.poolParty, 'pool: last in each finished month');
    ok(uz.amy.couchNight?.n === 2 && uz.ben.couchNight?.n === 1 && !uz.cal.couchNight, 'couch: beat your partner\'s series');
  }
  { // Dec 23 2026: Identical Triplets = three bowlers on the same series
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [100, 100, 100], ben: [150, 50, 100], cal: [90, 110, 100], dee: [100, 100, 101] } });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.triplets?.n === 1 && uz.ben.triplets && uz.cal.triplets && !uz.dee.triplets, 'triplets: three on the same series, not the near miss');
  }
  { // Dec 23 2026 run 2: honest work, nowhere else, late x3, $20 betcha loss, golden parachute
    const z = base(); z.league.seasons = [{ start: '2026-10-01', end: '2026-10-31' }, { start: '2026-11-01', end: null }];
    const nights = ['2026-10-07', '2026-10-14', '2026-10-21', '2026-10-28'];
    nights.forEach((d, i) => z.events.push({ date: d, status: 'completed', scores: { amy: [100, 100, 100], ben: i === 1 ? [10, 10, 10] : [200, 200, 200], cal: [150, 150, 150], ...(i ? { dee: [120, 120, 120] } : {}) },
      frames: i ? {} : { amy: ['9/ 9/ 9/ 9/ 9/ 9/ 9- 9- 9- 9-', null, null] } }));
    const att = { '2026-10-07': { yes: [{ pid: 'cal', late: true }] }, '2026-10-14': { yes: [{ pid: 'cal', late: true }, { pid: 'amy', late: true }] }, '2026-10-21': { yes: [{ pid: 'cal', late: true }] } };
    const bet = { id: 1, from: 'amy', to: 'ben', date: '2026-10-07', status: 'accepted', stakes: '$20' };
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null), [bet], att);
    ok(uz.amy.honestWork?.n === 1 && !uz.cal.honestWork, 'honest work: 6 spares, no strikes');
    ok(uz.amy.nowhereElse?.n === 1 && !uz.dee.nowhereElse, 'nowhere else: every night of a finished season');
    ok(uz.cal.feloniousLate?.n === 3 && !uz.amy.feloniousLate, 'felonious: three late check-ins');
    ok(uz.amy.betFarm?.n === 1 && !uz.ben.betFarm, 'bet the farm: lost a $20 betcha');
    // golden parachute: ben is 3rd after week 1, last after week 2
    const g = base(); g.league.championship.points = [10, 8, 6, 4, 2, 1]; g.players.push({ id: 'eve', name: 'eve', active: true }, { id: 'fay', name: 'fay', active: true });
    g.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [200, 200, 200], cal: [190, 190, 190], ben: [180, 180, 180], dee: [170, 170, 170], eve: [160, 160, 160], fay: [150, 150, 150] } },
      { date: '2026-10-28', status: 'completed', scores: { eve: [200, 200, 200], fay: [190, 190, 190], dee: [180, 180, 180], cal: [170, 170, 170], amy: [160, 160, 160], ben: [10, 10, 10] } });
    const ng = E.buildNights(g), ug = unlocks(g, ng, E.achievements(g, ng, null));
    ok(ug.ben.goldenChute?.date === '2026-10-28' && !ug.amy.goldenChute, 'golden parachute: 3rd to 6th in a week');
  }
  { // #59: open 10th in all three games
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [90, 90, 99], ben: [90, 90, 100] }, frames: { amy: ['9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9/9'], ben: ['9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9/-'] } });
    z.events[0].scores = { amy: [90, 90, 90], ben: [90, 90, 91] }; z.events[0].frames.amy[2] = '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-'; z.events[0].frames.ben[2] = '9- 9- 9- 9- 9- 9- 9- 9- 9- 9/-'; z.events[0].scores.ben[2] = 91;
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.happensToAll?.n === 1 && !uz.ben.happensToAll, 'it happens to everyone: open 10th in all three');
  }
  { // #61: three betchas lost in one month
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [100, 100, 100], ben: [150, 150, 150] } }, { date: '2026-11-04', status: 'completed', scores: { amy: [100, 100, 100], ben: [150, 150, 150] } });
    const bet = (i, d) => ({ id: i, from: 'amy', to: 'ben', date: d, status: 'accepted', stakes: 'a round' });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null), [bet(1, '2026-10-21'), bet(2, '2026-10-21'), bet(3, '2026-11-04'), bet(4, '2026-10-21')]);
    ok(uz.amy.ballsDeep?.n === 1 && uz.amy.ballsDeep.date === '2026-10-21' && !uz.ben.ballsDeep, 'balls deep: three losses in October');
  }
  { // #73 #75 #76
    const z = base(); const ev = (d, sc, fr) => z.events.push({ date: d, status: 'completed', scores: sc, ...(fr ? { frames: fr } : {}) });
    ev('2026-10-07', { amy: [150, 100, 100], ben: [200, 100, 100] }, { amy: ['1- 1- 1- 9- 9- 9- 9- 9- 9- 9-', null, null] });
    z.events[0].scores.amy = [66, 100, 100];
    for (let i = 1; i <= 8; i++) ev(`2026-${String(10 + Math.floor((7 + i * 7) / 31)).padStart(2, '0')}-${String(((7 + i * 7 - 1) % 31) + 1).padStart(2, '0')}`, { amy: [120, 120, 120], ben: [150, 150, 150] });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.justTheTip?.n === 1 && !uz.ben.justTheTip, 'just the tip: three 1-pin first balls');
    ok(uz.ben.morningWood?.n === 1 && !uz.amy.morningWood, 'morning wood: game 1 by 40+');
    ok(uz.ben.gloryDays?.n === 8 && !uz.amy.gloryDays, 'glory days: still holding the first-night high game 8 nights later');
  }
  { // #79 #81 #82 #83 #84
    const z = base(); const ev = (d, sc, fr) => z.events.push({ date: d, status: 'completed', scores: sc, ...(fr ? { frames: fr } : {}) });
    ev('2026-10-07', { amy: [90, 90, 90], ben: [100, 100, 100], cal: [80, 80, 160], dee: [200, 30, 30] }, { amy: ['9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-'] });
    ev('2026-10-14', { amy: [100, 100, 100], ben: [150, 150, 150], cal: [120, 120, 120], dee: [90, 90, 90] });
    ev('2026-10-21', { amy: [100, 100, 100], ben: [150, 150, 150], cal: [120, 120, 120], dee: [90, 90, 90] });
    ev('2026-10-28', { amy: [100, 100, 100], ben: [150, 150, 150], cal: [120, 120, 120], dee: [90, 90, 90] });
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.amy.blueBalls?.n === 3 && !uz.ben.blueBalls, 'blue balls: 9 then a miss, 3 times a game');
    ok(uz.amy.rawDog?.n === 1, 'raw dog: no strikes or spares all night');
    ok(uz.cal.happyEnding?.n === 1 && !uz.ben.happyEnding, 'happy ending: last after two, won the night');
    ok(uz.cal.secondBase?.n === 1, 'second base: 2nd three nights running');
    ok(uz.dee.powerBottom?.n === 1 && !uz.amy.powerBottom, 'power bottom: high game, last place');
  }
  { // Diddy Party! comes with Lubed Up
    const z = base(); z.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [100, 100, 100], ben: [90, 90, 90] } }); z.badges = [{ pid: 'ben', key: 'lubedUp', date: '2026-10-21' }];
    const nz = E.buildNights(z), uz = unlocks(z, nz, E.achievements(z, nz, null));
    ok(uz.ben.diddyParty?.n === 1 && !uz.amy.diddyParty, 'diddy party: comes with Lubed Up');
  }
  eq(titleMoments(cc, { log: [{ date: 'a' }, { date: 'b' }, { date: 'c' }, { date: 'd' }] }).map(x => x.date + x.level), ['a1', 'b2', 'c3'], 'feed: unlock, then level-ups only');
}

// --- handicap uses the most recent N games when set
d = base();
d.league.handicap = { basis: 200, percent: 80, games: 3 };
d.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [90, 90, 90] } });
d.events.push({ date: '2026-10-28', status: 'completed', scores: { amy: [150, 150, 150] } });
d.events.push({ date: '2026-11-04', status: 'completed', scores: { amy: [150, 150, 150] } });
n = E.buildNights(d);
eq(n[2].byPid.amy.avgIn, 150, 'last 3 games only');
eq(n[2].byPid.amy.hdcp, 40, '80% of (200 - 150)');
eq(E.currentHandicap(d, n, 'amy').hdcp, 40, 'current handicap matches');
d.league.handicap.games = 0;
eq(E.buildNights(d)[2].byPid.amy.avgIn, 120, 'all games when no window');

// --- team nights: handicap games summed, blind for a short team, N..1 points per game, series double
d = base();
d.league.handicap = { basis: 200, percent: 80, games: 9 };
d.players.push({ id: 'eve', name: 'eve', active: true });
d.events.push({ date: '2026-10-21', status: 'completed', scores: { amy: [150, 150, 150], ben: [100, 100, 100], cal: [200, 200, 200], dee: [150, 150, 150], eve: [150, 150, 150] } });
d.events.push({ date: '2026-10-28', status: 'completed', scores: { amy: [160, 140, 150], ben: [110, 100, null], cal: [190, 210, 200], dee: [150, 150, 150], eve: [150, 150, 150] } });
n = E.buildNights(d);
// hdcp: amy/dee/eve 40, ben 80, cal 0
const T = [{ name: 'A', pids: ['amy', 'ben'] }, { name: 'B', pids: ['cal', 'dee', 'eve'] }];
let tr = E.teamResults(n[1], T);
const A = tr.find(r => r.name === 'A'), B = tr.find(r => r.name === 'B');
// game 1: A = (200 + 190) + blind 195 = 585 ; B = 190 + 190 + 190 = 570
eq(A.games[0], 585, 'short team gets a blind worth its own average');
eq(B.games[0], 570, 'team handicap game');
// game 3: ben missing too → A has 1 bowler (190) + 2 blinds = 570; B 200+190+190 = 580
eq([A.games[2], A.blinds[2]], [570, 2], 'two blinds when two spots are empty');
eq(A.gamePts, [2, 1, 1], 'A points per game');
eq(B.gamePts, [1, 2, 2], 'B points per game');
// series: A 585+560+570 = 1715 ; B 570+590+580 = 1740 → B double (4), A 2
eq([A.seriesPts, B.seriesPts], [2, 4], 'series counts double');
eq(tr[0].name, 'B', 'most points wins');
eq(E.teamsFor({ events: [{ date: 'x', teams: T }] }, 'x', null), T, 'logged teams win over the live draw');
eq(E.teamsFor({ events: [] }, 'x', { teams: { x: { teams: T } } }), T, 'live draw used before logging');
ok(E.validate({ players: d.players, events: [{ date: '2026-10-28', teams: [{ name: 'A', pids: ['amy'] }, { name: 'B', pids: ['amy'] }] }] }).length, 'bowler on two teams is rejected');


// Win probability (Nick, Nov 4 2026)
{
  const wd = { events: [
    { date: '2026-01-01', status: 'completed', scores: { a: [150, 100, 120], b: [130, 110, 90] }, frames: { a: ['X 9- 8/ 7- X 9- 8- 72 9- 9/8', null, null] } },
    { date: '2026-01-08', status: 'completed', scores: { a: [120, 150, null], b: [130, 110, 100] }, frames: { a: ['9- 8- 7/ X 9- 8- 72 9- 9/ 8-', null, null], b: [null, null, null] } },
  ] };
  const w = E.winProbability(wd, '2026-01-08', 'a', 'b');
  eq(w.p.length, 61, 'win prob: 60 frame turns + start');
  eq([w.aSeries, w.bSeries], [270, 340], 'win prob: series, missed game counts nothing');
  eq(w.p.at(-1), 0, 'win prob ends at 0 for the loser');
  ok(w.p.every(v => v >= 0 && v <= 100), 'win prob stays 0-100');
  eq(E.winProbability(wd, '2026-01-08', 'a', 'b').p, w.p, 'win prob is the same every load');
  eq(E.winProbability(wd, '2026-01-08', 'a', 'zed'), null, 'no chart if one bowler did not bowl');
  const lv = structuredClone(wd); lv.events[1].scores = { a: [120, null, null], b: [130, null, null] };
  const wl = E.winProbability(lv, '2026-01-08', 'a', 'b', { live: true });
  eq([wl.nGames, wl.p.length], [1, 21], 'live: line stops after the last game in');
}
// Arcade minigame (Nick, Nov 4 2026): scoring matches the site's frame reader, and the lane plays fair
{
  const A = await import('../public/js/arcade.js');
  eq(A.totalScore(Array(12).fill(10)), 300, 'arcade: perfect game is 300');
  eq(A.framesString(Array(12).fill(10)), 'X X X X X X X X X XXX', 'arcade: perfect game frames');
  eq(A.totalScore(Array(21).fill(5)), 150, 'arcade: all 5/ spares is 150');
  eq(E.parseFrames(A.framesString([9, 0, 7, 3, 10, 0, 0, 10, 10, 10, 10, 10, 10, 10, 2, 8, 10])).score, A.totalScore([9, 0, 7, 3, 10, 0, 0, 10, 10, 10, 10, 10, 10, 10, 2, 8, 10]), 'arcade: frames string reads back to the same score');
  eq(A.simulate(A.rackPins(), { x: 162, angle: 0, speed: 600, spin: 0 }).knocked, 10, 'arcade: pocket shot strikes');
  eq(A.simulate(A.rackPins(), { x: 70, angle: 0, speed: 600, spin: -1 }).knocked, 0, 'arcade: hooking from the edge finds the gutter');
}
// Nights turn official by themselves (Nick, Dec 16 2026)
{
  const at = s => new Date(s + '-05:00'), D = '2026-12-16', three = [100, 110, 120];
  const nd = o => E.nightDone({ date: D, at: at('2026-12-16T21:00:00'), lineup: ['a', 'b'], ...o });
  eq(nd({ scores: { a: three, b: three } }), true, 'official: everyone has game 3');
  eq(nd({ scores: { a: three, b: [100, 110, null] } }), false, 'official: waits for the last game 3');
  eq(nd({ scores: { a: three } }), false, 'official: waits for a bowler on the lineup with no scores');
  eq(nd({ scores: { a: three }, at: at('2026-12-16T22:31:00') }), true, 'official: no-shows stop counting at 10:30');
  eq(nd({ scores: { a: three }, lineup: [] }), false, 'official: no lineup waits for 10:30');
  eq(nd({ scores: { a: three, b: three }, ok: { b: [true, true, false] } }), false, 'official: an unconfirmed score holds it');
  eq(nd({ scores: { a: three, b: [100, 110, null] }, at: at('2026-12-17T08:00:00') }), true, 'official: early leaver counts the next day');
  eq(nd({ scores: { a: [100, null, null] }, at: at('2026-12-17T08:00:00') }), false, 'official: never with no game 3 at all');
  eq(nd({ scores: { a: three, b: three }, force: false }), false, 'official: liveFinal false holds it');
  eq(E.nightFromRows([{ date: D, pid: 'a', game: 1, score: 99 }, { date: D, pid: 'a', game: 1, score: 100, frames: 'bad' }], D).scores, { a: [100, null, null] }, 'official: later row wins');
}
// --- clique rules
{
  const { cleanRules, rulesText, passes } = await import('../public/js/clique-rules.js');
  const st = { hg: { v: 150 }, hs: { v: 400 }, avg: 120, nights: 4, nightWins: 1, strikes: 9, spares: 9, gutters: 3 };
  const r = (list, match) => cleanRules({ list, match });
  ok(passes(r([{ k: 'hg', n: 150 }]), st, {}, {}), 'clique: high game meets the rule exactly');
  ok(!passes(r([{ k: 'hg', n: 150 }, { k: 'badge', b: 'turkey', n: 2 }]), st, { turkey: { count: 1 } }, {}), 'clique: all rules needed');
  ok(passes(r([{ k: 'hg', n: 200 }, { k: 'hand', v: 'Left' }], 'any'), st, {}, { hand: 'Left' }), 'clique: any rule is enough');
  ok(!passes(r([{ k: 'avgMax', n: 100 }]), { ...st, avg: null }, {}, {}), 'clique: no games means no average');
  for (const bad of [[], [{ k: 'hg', n: '' }], [{ k: 'hg', n: 301 }], [{ k: 'toString', n: 1 }], [{ k: 'badge', b: 'nope' }], [null], Array(6).fill({ k: 'hg', n: 1 })]) eq(cleanRules({ list: bad }), null, 'clique: bad rules rejected');
  eq(rulesText(cleanRules({ match: 'any', period: 'season', list: [{ k: 'hg', n: 150 }, { k: 'badge', b: 'turkey', n: 2 }] })), 'a 150+ game or the Turkey badge 2+ times this season', 'clique: rules in words');
}

// --- every script on the site parses as a browser module (Dec 17 2026: one bad comment took the whole site down; `node --check x.js` doesn't catch it)
for (const f of readdirSync(new URL('../public/js/', import.meta.url)).filter(f => f.endsWith('.js'))) {
  const r = spawnSync(process.execPath, ['--input-type=module', '--check', '-'], { input: readFileSync(new URL('../public/js/' + f, import.meta.url)) });
  ok(r.status === 0, `${f} has a syntax error: ${r.stderr}`);
}

// --- Your game on the recap (Nick, Dec 31 2026)
{
  const open9 = '9- 9- 9- 9- 9- 9- 9- 9- 9- 9-', spares = '7/ 7/ 7/ 7/ 7/ 7/ 7/ 7/ 7/ 7/7', gut = '-- -3 -- 9/ 81 81 81 81 81 81';
  eq([rescore(open9, 3), rescore('X S7- 9- 9- 9- 9- 9- 9- 9- 9-', 1)], [100, 111], 'rescore: the spare, the ball after it and the strike before it all count');
  const z = base(), T = s => E.parseFrames(s).score;
  for (const d of ['2026-10-21', '2026-10-28']) z.events.push({ date: d, status: 'completed', scores: { amy: [T(open9), T(open9), T(open9)], ben: [T(spares), T(spares), T(spares)], cal: [T(gut), T(gut), T(gut)], dee: [100, 100, 100] }, frames: { amy: [open9, open9, open9], ben: [spares, spares, spares], cal: [gut, gut, gut] } });
  const nz = E.buildNights(z), of = (id, i = 1) => insights(z, nz, id, i);
  const has = (id, k) => of(id).levers.some(l => l.key === k);
  ok(has('amy', 'single') && of('amy').levers.every(l => l.fam !== 'first') && !has('cal', 'single') && of('cal').levers.some(l => l.fam === 'first'), 'each bowler gets the tips for their own game');
  ok(!of('ben').levers.some(l => l.fam === 'spare') && !of('ben').away, 'nothing about spares for someone who never misses one');
  eq([of('amy').away.from, of('amy').away.to, of('amy', 0).games, of('amy').games], [90, 100, 3, 6], 'the one that got away; an old recap only sees games up to that night');
  eq(of('dee'), null, 'no frames, no tips');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

