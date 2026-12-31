// cerealbowlers.org — static site plus bowler accounts.
// Everything in ./public is served as-is. Only /api/* reaches this code.
// Accounts live in one Durable Object (SQLite). No emails, no phone numbers:
// a username plus a 4-digit code or a swipe pattern.

import { DurableObject } from 'cloudflare:workers';
import { handleMcp } from './mcp.js';
import { parseFrames, nightDone, nightFromRows, liveRows } from '../public/js/engine.js';
import { learnNames, matchNames, norm, settleGame } from '../public/js/lane-names.js';
import { hookLabel } from '../public/js/nudge-hooks.js';
import { cleanRules } from '../public/js/clique-rules.js';
// Nights from this date on turn official by themselves (earlier ones are all in league.json events)
const AUTO_FROM = '2026-12-16';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Read-only league stats for Claude (MCP), keyed: /mcp/<key> (Nick, Oct 29 2026)
    if (url.pathname === '/mcp' || url.pathname.startsWith('/mcp/')) return handleMcp(request, env);
    if (url.pathname.startsWith('/api/')) {
      const stub = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('league'));
      return stub.fetch(request);
    }
    // Shareable Cereal Athletes link (Nick, Dec 21 2026: "when I copy the link it will display a preview ... CEREAL ATHLETES"):
    // /athletes and /athletes/<pid> serve the normal site with Cereal Athletes link-preview tags, then open #/soon or #/athlete/<pid>.
    const am = url.pathname.match(/^\/athletes(?:\/([a-z0-9-]+))?\/?$/i);
    if (am) return athletesPage(request, env, url, am[1]);
    return env.ASSETS.fetch(request);
  },
};

const ATH_DESC = 'Every sport the crew plays, one ranking. Golf, bowling, ping pong, pickleball and more.';
async function athletesPage(request, env, url, pid) {
  const res = await env.ASSETS.fetch(new Request(new URL('/', url), request));
  const route = pid ? `#/athlete/${pid}` : '#/soon';
  const shareUrl = `${url.origin}/athletes${pid ? '/' + pid : ''}`;
  const tags = [
    '<base href="/">',
    `<meta property="og:title" content="CEREAL ATHLETES">`, `<meta property="og:description" content="${ATH_DESC}">`,
    `<meta property="og:image" content="${url.origin}/img/og-athletes.jpg">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    `<meta property="og:url" content="${shareUrl}">`, '<meta property="og:type" content="website">', '<meta property="og:site_name" content="Cereal Bowlers">',
    '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:title" content="CEREAL ATHLETES">', `<meta name="twitter:image" content="${url.origin}/img/og-athletes.jpg">`,
    `<script>if(!location.hash||location.hash==='#'||location.hash==='#/')history.replaceState(null,'',location.pathname+'${route}')</script>`,
  ].join('');
  const drop = { element(e) { e.remove(); } }; // the league's own preview tags (index.html) give way to these
  return new HTMLRewriter()
    .on('meta[property^="og:"]', drop).on('meta[name^="twitter:"]', drop)
    .on('head', { element(e) { e.prepend(tags, { html: true }); } })
    .on('title', { element(e) { e.setInnerContent('CEREAL ATHLETES'); } })
    .on('meta[name="description"]', { element(e) { e.setAttribute('content', ATH_DESC); } })
    .transform(new Response(res.body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } }));
}

/* ------------------------------------------------------------------ */
const COOKIE = 'cb_session';
const SESSION_DAYS = 365;
const MAX_FAILS = 10;           // wrong codes before a lockout (was 5; loosened by Nick, Oct 28 2026)
const LOCK_MINUTES = 5;         // doubles with each further lockout, capped at LOCK_MAX_MINUTES (was 15, no cap)
const LOCK_MAX_MINUTES = 60;
const SIGNUPS_PER_IP_HOUR = 8;
const PHOTO_MAX = 200 * 1024;
const SHEET_MAX = 1500 * 1024; // scoresheet photos are resized in the browser first
// Chit Chat pictures + GIFs (Nick, Oct 31 2026). Photos are shrunk to JPEG in the browser; GIFs go up as-is.
// A Durable Object SQLite value tops out at 2 MB, so that's the ceiling.
const MEDIA_MAX = 1900 * 1024;
// Songs under the full-screen scenes (Nick, Dec 30 2026). Nick uploads his own clip; it's kept here, never in the public repo or public/,
// and only signed-in bowlers can load it.
const SONG_KEYS = ['move'];
const songType = b => b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 ? 'audio/mp4' : (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ? 'audio/mpeg' : null;
// Other leagues (Nick, Dec 17 2026: Charlotte, run by its own commissioner). RI stays league.json's events.
const LEAGUE_IDS = ['clt'];
const mediaType = b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
  : b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 ? 'image/gif'
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png'
  : b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? 'image/webp' : null;
// GIF links: only straight-to-the-image links from GIF sites. A Giphy page link is turned into its GIF.
const GIF_HOSTS = /^(media\d?\.giphy\.com|i\.giphy\.com|media\d?\.tenor\.com|c\.tenor\.com|i\.imgur\.com)$/i;
function gifUrl(raw) {
  let u; try { u = new URL(String(raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  if (/^(www\.)?giphy\.com$/i.test(u.hostname)) {
    const id = u.pathname.match(/^\/(?:gifs|stickers)\/(?:[\w-]*-)?([A-Za-z0-9]+)\/?$/)?.[1];
    return id ? `https://i.giphy.com/${id}.gif` : null;
  }
  if (!GIF_HOSTS.test(u.hostname) || !/\.(gif|webp|mp4|png|jpe?g)$/i.test(u.pathname)) return null;
  if (/\.mp4$/i.test(u.pathname)) u.pathname = u.pathname.replace(/\.mp4$/i, '.gif');
  return u.href.slice(0, 400);
}
const GIF_IN_TEXT = /https:\/\/[^\s]+/g;
// Tenor share links (what phones copy) are pages, not GIFs: read the page's preview image to get the GIF.
async function resolveGif(raw) {
  const direct = gifUrl(raw); if (direct) return direct;
  let u; try { u = new URL(String(raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' || !/^(www\.)?tenor\.com$/i.test(u.hostname) || !/^\/(?:[a-z-]+\/)?view\//.test(u.pathname)) return null;
  try {
    const r = await fetch(u.href, { headers: { 'user-agent': 'Mozilla/5.0 (cerealbowlers.org link preview)' }, cf: { cacheTtl: 86400 } });
    const html = (await r.text()).slice(0, 300000);
    const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || html.match(/content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];
    return og ? gifUrl(og.replace(/&amp;/g, '&')) : null;
  } catch { return null; }
}
const COLORS = ['#B83A3A', '#3C6FB8', '#2E8A64', '#8A55B8', '#B87A2E', '#2E8A8A', '#B8476F', '#5B6BB8', '#6F8A2E', '#A0522D', '#FF3D9A', '#3BE8FF', '#FFC857', '#7B2FF7'];
const HANDS = ['Right', 'Left', 'Two-handed'];
// Cliques (N8's ask via Nick, Dec 16 2026); same icon list as public/js/cliques.js
const CLIQUE_ICONS = ['🎳', '🦃', '🔟', '👑', '🔥', '💎', '💀', '🐍', '🥣', '🥛', '🍺', '🤫'];
const CLIQUES_EACH = 3;
const FEAT_PREFIX = 'Cereal Athletes feat: ';
const IDEA_STATUS = ['Got it', 'On the list', 'Working on it', 'Live on the site', 'Not right now'];
const READ_V = 2; // bump to have tonight's unread photos read again
// Stored lane draw: {rev, lanes} (older rows are a bare array)
const laneRow = txt => { const v = JSON.parse(txt); return Array.isArray(v) ? { rev: 0, lanes: v } : v; };
const TEAM_NAMES = ['Team Marshmallow', 'Team Soggy', 'Team Frosted', 'Team Crunch', 'Team Sugar Rush', 'Team Spoon'];

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const fail = (status, error) => json({ error }, status);
const now = () => Date.now();
const keyOf = u => String(u).trim().toLowerCase();
const slug = s => keyOf(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
// Epoch ms for a wall-clock time in a time zone (handles daylight saving).
function zonedMs(date, hm, tz = 'America/New_York') {
  const guess = Date.parse(`${date}T${hm}:00Z`);
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  return guess - (Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - guess);
}
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PICK_KEY = /^(top|low|h200|m:[a-z0-9-]{1,30}~[a-z0-9-]{1,30})$/;
const nyDate = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(t));

async function hashSecret(secret, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// "pin": exactly 4 digits. "pattern": 4-9 distinct dots on a 3x3 grid, numbered 1-9, joined by '-'.
function checkSecret(method, secret) {
  if (method === 'pin') return /^\d{4}$/.test(secret) ? null : 'Your code has to be exactly 4 digits.';
  if (method === 'pattern') {
    if (!/^[1-9](-[1-9]){3,8}$/.test(secret)) return 'Connect at least 4 dots.';
    const dots = secret.split('-');
    return new Set(dots).size === dots.length ? null : 'Each dot can only be used once.';
  }
  return 'Pick a code or a pattern.';
}
function checkUsername(u) {
  if (typeof u !== 'string') return 'Pick a username.';
  const t = u.trim();
  if (t.length < 1 || t.length > 20) return 'Usernames are 1 to 20 characters.';
  if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(t)) return 'Use letters, numbers, spaces, dots, dashes or underscores.';
  if (!slug(t)) return 'Use at least one letter or number.';
  return null;
}
const clean = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

// The profile form doesn't send the emblem and title, so saving it keeps the ones already picked
const worn = a => { const { emblem, titleBadge } = JSON.parse(a.profile); return { emblem, titleBadge }; };
function cleanProfile(p = {}) {
  const out = {
    name: clean(p.name, 24),
    nickname: clean(p.nickname, 28),
    hand: HANDS.includes(p.hand) ? p.hand : '',
    color: COLORS.includes(p.color) ? p.color : '',
    bio: clean(p.bio, 160),
    cereal: clean(p.cereal, 40),
    ball: Number.isInteger(+p.ball) && +p.ball >= 6 && +p.ball <= 16 ? +p.ball : null,
    song: clean(p.song, 60),
    showcase: Array.isArray(p.showcase) ? [...new Set(p.showcase.filter(k => typeof k === 'string' && /^[A-Za-z0-9]{1,24}$/.test(k)))].slice(0, 2) : [],
  };
  // Emblem + title worn next to the name (Nick, Dec 17 2026): a badge key (BADGES) or unlock key (unlocks.js), or 'none'
  for (const k of ['emblem', 'titleBadge']) if (typeof p[k] === 'string' && /^[A-Za-z0-9]{1,24}$/.test(p[k])) out[k] = p[k];
  // Home league (Nick, Dec 17 2026): '' = Rhode Island, 'clt' = Charlotte
  if (LEAGUE_IDS.includes(p.league)) out.league = p.league;
  return out;
}

/* ------------------------------------------------------------------ */
export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS accounts (
        ukey TEXT PRIMARY KEY, username TEXT NOT NULL, player_id TEXT NOT NULL UNIQUE,
        method TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, cred_set_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL, fails INTEGER NOT NULL DEFAULT 0, lockouts INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER NOT NULL DEFAULT 0, profile TEXT NOT NULL DEFAULT '{}',
        photo BLOB, photo_v INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS lg_nights (id INTEGER PRIMARY KEY AUTOINCREMENT, lg TEXT NOT NULL, date TEXT NOT NULL, rows TEXT NOT NULL, photo BLOB, ukey TEXT NOT NULL, mix INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, ukey TEXT NOT NULL, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS signups (ip TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS picks (date TEXT NOT NULL, ukey TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (date, ukey, k));
      CREATE TABLE IF NOT EXISTS callouts (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, from_ukey TEXT NOT NULL, to_pid TEXT NOT NULL, msg TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, ukey TEXT NOT NULL, to_pid TEXT, msg TEXT NOT NULL, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS seen (ukey TEXT PRIMARY KEY, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS attendance (date TEXT NOT NULL, ukey TEXT NOT NULL, going INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (date, ukey));
      CREATE TABLE IF NOT EXISTS teamdraws (date TEXT PRIMARY KEY, teams TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS lanedraws (date TEXT PRIMARY KEY, lanes TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sheets (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, lane INTEGER NOT NULL, game INTEGER NOT NULL, pids TEXT NOT NULL DEFAULT '[]', ukey TEXT NOT NULL, img BLOB NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL, decided_at INTEGER);
      CREATE TABLE IF NOT EXISTS poll_votes (poll TEXT NOT NULL, ukey TEXT NOT NULL, qid TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (poll, ukey, qid, v));
      CREATE TABLE IF NOT EXISTS likes (kind TEXT NOT NULL, item INTEGER NOT NULL, ukey TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (kind, item, ukey));
      CREATE TABLE IF NOT EXISTS dislikes (kind TEXT NOT NULL, item INTEGER NOT NULL, ukey TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (kind, item, ukey));
      CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, item INTEGER NOT NULL, ukey TEXT NOT NULL, msg TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS arcade (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, score INTEGER NOT NULL, frames TEXT NOT NULL, ukey TEXT, ip TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, ukey TEXT, name TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL, msg TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS cliques (id INTEGER PRIMARY KEY AUTOINCREMENT, ukey TEXT NOT NULL, name TEXT NOT NULL, icon TEXT NOT NULL, motto TEXT NOT NULL DEFAULT '', badge TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS clique_members (clique INTEGER NOT NULL, ukey TEXT NOT NULL, status TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (clique, ukey));
      CREATE TABLE IF NOT EXISTS scene_songs (k TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS media (id INTEGER PRIMARY KEY AUTOINCREMENT, ukey TEXT NOT NULL, mime TEXT NOT NULL, data BLOB NOT NULL, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS bets (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, from_ukey TEXT NOT NULL, to_pid TEXT NOT NULL, stakes TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, answered_at INTEGER);
    `);
    // Betcha dollar amount (Nick, Oct 24 2026): dollars, cents OK since Oct 28 2026 (stored as REAL in this column), 0 = nothing
    if (!this.sql.exec('PRAGMA table_info(bets)').toArray().some(c => c.name === 'amount')) this.sql.exec('ALTER TABLE bets ADD COLUMN amount INTEGER NOT NULL DEFAULT 0');
    if (!this.sql.exec('PRAGMA table_info(sheets)').toArray().some(c => c.name === 'test')) this.sql.exec('ALTER TABLE sheets ADD COLUMN test INTEGER NOT NULL DEFAULT 0');
    // Live scoreboard (Nick, Oct 28 2026): the uploader types each tagged bowler's score for that game.
    if (!this.sql.exec('PRAGMA table_info(sheets)').toArray().some(c => c.name === 'scores')) this.sql.exec("ALTER TABLE sheets ADD COLUMN scores TEXT NOT NULL DEFAULT '{}'");
    // Photo-only uploads (Nick, Nov 4 2026): what the AI read off the screen, for Nick to confirm ({game, rows:[{name,total,pid}]})
    if (!this.sql.exec('PRAGMA table_info(sheets)').toArray().some(c => c.name === 'read')) this.sql.exec('ALTER TABLE sheets ADD COLUMN read TEXT');
    // Chit Chat pictures (Nick, Oct 31 2026): a post can carry one picture or GIF — 'm<id>' (uploaded, media table) or an https GIF link
    if (!this.sql.exec('PRAGMA table_info(posts)').toArray().some(c => c.name === 'media')) this.sql.exec('ALTER TABLE posts ADD COLUMN media TEXT');
    // Idea updates (Nick, Nov 4 2026): Nick sets a status + optional reply; upd_at is set only when he picks "notify them".
    if (!this.sql.exec('PRAGMA table_info(ideas)').toArray().some(c => c.name === 'status')) {
      this.sql.exec("ALTER TABLE ideas ADD COLUMN status TEXT NOT NULL DEFAULT ''");
      this.sql.exec("ALTER TABLE ideas ADD COLUMN reply TEXT NOT NULL DEFAULT ''");
      this.sql.exec('ALTER TABLE ideas ADD COLUMN upd_at INTEGER');
    }
    // "Who gets in" rules (Nick, Dec 16 2026): JSON from clique-rules.js, '' = invite only. The old one-badge column becomes a rule.
    if (!this.sql.exec('PRAGMA table_info(cliques)').toArray().some(c => c.name === 'rules')) {
      this.sql.exec("ALTER TABLE cliques ADD COLUMN rules TEXT NOT NULL DEFAULT ''");
      for (const c of this.sql.exec("SELECT id, badge FROM cliques WHERE badge != ''").toArray()) {
        const r = cleanRules({ list: [{ k: 'badge', b: c.badge }] });
        if (r) this.sql.exec('UPDATE cliques SET rules = ? WHERE id = ?', JSON.stringify(r), c.id);
      }
    }
    // Test run over (Nick, Oct 27 2026): wipe any test uploads left behind.
    this.sql.exec('DELETE FROM sheets WHERE test = 1');
    // Settling up (Nick, Oct 25 2026): the loser confirms they paid, the winner confirms they got it.
    // Dollars only reach the purse once both have confirmed.
    const cols = this.sql.exec('PRAGMA table_info(bets)').toArray().map(c => c.name);
    if (!cols.includes('paid_at')) this.sql.exec('ALTER TABLE bets ADD COLUMN paid_at INTEGER');
    // "Shit, I'm late" check-ins (Nick, Dec 16 2026)
    if (!this.sql.exec('PRAGMA table_info(attendance)').toArray().some(c => c.name === 'late')) this.sql.exec('ALTER TABLE attendance ADD COLUMN late INTEGER NOT NULL DEFAULT 0');
    if (!cols.includes('got_at')) this.sql.exec('ALTER TABLE bets ADD COLUMN got_at INTEGER');
  }

  /* ---------- helpers ---------- */
  async league(origin) {
    const r = await this.env.ASSETS.fetch(new Request(origin + '/data/league.json'));
    if (!r.ok) throw new Error('league.json missing');
    const L = await r.json();
    this.remapIds(L); this.dropBowlers(L);
    this.rejectSheets(L);
    try { this.promote(L); } catch (e) { console.error('promote failed', e); }
    return L;
  }
  // Official as soon as game 3 is in for everyone (Nick, Dec 16 2026): a night that isn't in league.json `events`
  // yet is added here from the live scores once E.nightDone says so. Worked out on every read and never stored, so a
  // corrected or late score fixes the results by itself, and a logged night in `events` always wins.
  promote(L) {
    const logged = new Set((L.events || []).map(e => e.date));
    const rows = liveRows(L.liveAdd, this.liveScores(L, AUTO_FROM));
    const { hidden } = this.admin(L);
    const accts = this.all().filter(a => !hidden.has(a.ukey)), pidOf = Object.fromEntries(accts.map(a => [a.ukey, a.player_id]));
    for (const date of [...new Set(rows.map(x => x.date))].sort()) {
      if (date < AUTO_FROM || logged.has(date)) continue;
      const { scores, ok, frames } = nightFromRows(rows, date);
      const ov = L.laneDraw?.override?.[date], row = this.sql.exec('SELECT lanes FROM lanedraws WHERE date = ?', date).toArray()[0];
      const drawn = (L.laneDraw?.hide || []).includes(date) ? null : Array.isArray(ov) ? ov : row && laneRow(row.lanes).lanes;
      const lineup = drawn?.length ? drawn.flatMap(l => l.pids)
        : this.withGuests(L, date, this.sql.exec('SELECT ukey FROM attendance WHERE date = ? AND going = 1', date).toArray().map(r => pidOf[r.ukey]).filter(Boolean));
      if (!nightDone({ date, scores, ok, lineup, force: L.liveFinal?.[date], at: new Date(now()), tz: L.league?.timezone })) continue;
      const td = this.sql.exec('SELECT teams FROM teamdraws WHERE date = ?', date).toArray()[0];
      const teams = L.teamNights?.[date]?.override || (td && this.swapTeams(L, date, JSON.parse(td.teams)));
      (L.events ??= []).push({ date, status: 'completed', auto: true, scores, frames, ...(teams && { teams }) });
      // first-timers who only have an account still count for betchas
      for (const a of accts) if (scores[a.player_id] && !(L.players ??= []).some(p => p.id === a.player_id))
        L.players.push({ id: a.player_id, name: a.username, joined: nyDate(a.created_at), active: true });
    }
    // Open pages reload the standings when this changes (talk.js poll)
    const s = JSON.stringify([L.events, L.liveAdd || []]); let h = 0;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    L.scoresRev = (h >>> 0).toString(36);
  }
  // Live scoreboard: only scores Nick approved (Nick, Dec 16 2026). One per bowler per game, newest approval wins.
  liveScores(L, since) {
    const { hidden } = this.admin(L), who = new Set(this.all().map(a => a.ukey)), best = {};
    for (const x of this.sql.exec("SELECT id, date, lane, game, ukey, scores, created_at, decided_at FROM sheets WHERE test = 0 AND status = 'approved' AND date >= ? ORDER BY COALESCE(decided_at, created_at), id", since).toArray()) {
      if (hidden.has(x.ukey) || !who.has(x.ukey)) continue;
      let sc = {}; try { sc = JSON.parse(x.scores || '{}'); } catch { sc = {}; }
      for (const [pid, score] of Object.entries(sc)) {
        best[`${x.date}|${pid}|${x.game}`] = { date: x.date, pid, game: x.game, lane: x.lane, score, ok: true, at: x.created_at, sheet: x.id };
      }
    }
    return Object.values(best);
  }
  // Nick's test photos (Oct 28 2026): ids in league.json scoresheets.reject get marked rejected, which
  // pulls them (and their typed live scores) off the public site. They stay in Nick's queue, restorable.
  rejectSheets(L) {
    // scoresheets.remove: gone for good — the row, photo and typed scores are deleted (Nick, Oct 28 2026)
    for (const id of L.scoresheets?.remove || []) this.sql.exec('DELETE FROM sheets WHERE id = ?', +id);
    // scoresheets.fix: {"<id>": {game, lane}} moves a photo filed under the wrong game or lane (Dec 16 2026)
    for (const [id, f] of Object.entries(L.scoresheets?.fix || {})) this.sql.exec('UPDATE sheets SET game = ?, lane = ? WHERE id = ? AND (game != ? OR lane != ?)', +f.game, +f.lane, +id, +f.game, +f.lane);
    for (const id of L.scoresheets?.reject || []) {
      if ((this.rejected ??= new Set()).has(+id)) continue;
      this.sql.exec("UPDATE sheets SET status = 'rejected', decided_at = ? WHERE id = ? AND status != 'rejected'", now(), +id);
      this.rejected.add(+id);
    }
  }
  // Old bowler ids (Nick, Oct 28 2026): a placeholder renamed in league.json (players[].formerIds,
  // e.g. scooter -> n8) takes its call-outs, betchas, posts, picks, scoresheet tags and teams with it.
  remapIds(L) {
    for (const p of L.players || []) for (const old of p.formerIds || []) {
      const key = old + '>' + p.id;
      if ((this.remapped ??= new Set()).has(key)) continue;
      for (const t of ['callouts', 'bets', 'posts']) this.sql.exec(`UPDATE ${t} SET to_pid = ? WHERE to_pid = ?`, p.id, old);
      this.sql.exec('UPDATE picks SET v = ? WHERE v = ?', p.id, old);
      this.sql.exec('UPDATE accounts SET player_id = ? WHERE player_id = ? AND NOT EXISTS (SELECT 1 FROM accounts WHERE player_id = ?)', p.id, old, p.id);
      const q = JSON.stringify(old), n = JSON.stringify(p.id);
      this.sql.exec('UPDATE sheets SET pids = REPLACE(pids, ?, ?) WHERE pids LIKE ?', q, n, `%${q}%`);
      this.sql.exec('UPDATE teamdraws SET teams = REPLACE(teams, ?, ?) WHERE teams LIKE ?', q, n, `%${q}%`);
      this.sql.exec('UPDATE lanedraws SET lanes = REPLACE(lanes, ?, ?) WHERE lanes LIKE ?', q, n, `%${q}%`);
      this.remapped.add(key);
    }
  }
  // Taken off after the draw (Nick, Dec 30 2026): teamNights[date].remove = ["<pid>"] pulls that bowler out of the saved teams
  // and lanes without redrawing anyone else. If they check in late afterwards, they go back in and stay.
  dropBowlers(L) {
    for (const [date, n] of Object.entries(L.teamNights || {})) for (const pid of Array.isArray(n?.remove) ? n.remove : []) {
      const key = date + '>' + pid;
      if ((this.dropped ??= new Set()).has(key)) continue;
      this.dropped.add(key);
      if (this.sql.exec('SELECT 1 FROM attendance t JOIN accounts a ON a.ukey = t.ukey WHERE t.date = ? AND a.player_id = ? AND t.going = 1 AND t.late = 1', date, pid).toArray().length) continue;
      const cut = g => ({ ...g, pids: g.pids.filter(x => x !== pid) });
      const td = this.sql.exec('SELECT teams FROM teamdraws WHERE date = ?', date).toArray()[0];
      if (td) this.sql.exec('UPDATE teamdraws SET teams = ? WHERE date = ?', JSON.stringify(JSON.parse(td.teams).map(cut)), date);
      const ld = this.sql.exec('SELECT lanes FROM lanedraws WHERE date = ?', date).toArray()[0];
      if (ld) { const row = laneRow(ld.lanes); this.sql.exec('UPDATE lanedraws SET lanes = ? WHERE date = ?', JSON.stringify({ ...row, lanes: row.lanes.map(cut) }), date); }
    }
  }
  admin(L) { const a = L.accounts || {}; return { hidden: new Set((a.hidden || []).map(keyOf)), resets: Object.fromEntries(Object.entries(a.resets || {}).map(([k, v]) => [keyOf(k), v])) }; }
  account(ukey) { return this.sql.exec('SELECT * FROM accounts WHERE ukey = ?', ukey).toArray()[0] || null; }
  // Charlotte bowlers (Nick, Dec 17 2026): league.json leagues.clt.members, plus anyone whose profile picks Charlotte.
  // They never check in for, or get drawn into, a Rhode Island night; their league is Charlotte (+ Both leagues).
  outOfRI(L) { const s = new Set(); for (const [lg, v] of Object.entries(L.leagues || {})) for (const pid of v.members || []) s.add(pid);
    for (const a of this.all()) { try { if (LEAGUE_IDS.includes(JSON.parse(a.profile).league)) s.add(a.player_id); } catch {} } return s; }
  all() { return this.sql.exec('SELECT ukey, username, player_id, created_at, profile, photo_v FROM accounts ORDER BY created_at').toArray(); }
  hasScores(L, pid) { return (L.events || []).some(e => e.scores && Object.prototype.hasOwnProperty.call(e.scores, pid)); }

  async me(request) {
    const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
    if (!m) return null;
    const s = this.sql.exec('SELECT ukey FROM sessions WHERE token_hash = ?', await sha256(m[1])).toArray()[0];
    return s ? this.account(s.ukey) : null;
  }
  async startSession(ukey, secure) {
    const token = randHex(32);
    this.sql.exec('INSERT INTO sessions (token_hash, ukey, created_at) VALUES (?, ?, ?)', await sha256(token), ukey, now());
    return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`;
  }
  ideaList() {
    return this.sql.exec('SELECT id, name, msg, at, status, reply, upd_at, ukey FROM ideas ORDER BY at DESC LIMIT 200').toArray()
      .map(({ ukey, ...r }) => ({ ...r, canNotify: !!ukey }));
  }
  // Top 10 board (Nick, Nov 4 2026): each name's best score once (case-insensitive), hidden ids skipped.
  arcadeBoard(L) {
    const hidden = (L.arcade?.hidden || []).map(Number), seen = new Set(), out = [];
    const rows = this.sql.exec('SELECT id, name, score, at FROM arcade ORDER BY score DESC, at ASC LIMIT 500').toArray();
    for (const r of rows) {
      const k = r.name.trim().toLowerCase();
      if (hidden.includes(r.id) || seen.has(k)) continue;
      seen.add(k); out.push(r); if (out.length === 10) break;
    }
    return out;
  }
  arcadeTop(L) { return this.arcadeBoard(L)[0] || null; }
  // Chit Chat posts, newest first (also served alone by GET /api/chat?after=<ms> for the live chat)
  postList(L, after = 0, pidOf, live, hiddenPosts) {
    if (!pidOf) { const { hidden } = this.admin(L); pidOf = Object.fromEntries(this.all().map(a => [a.ukey, a.player_id])); live = ukey => !hidden.has(ukey) && pidOf[ukey]; hiddenPosts = new Set((L.talk?.hidden || []).map(Number)); }
    return this.sql.exec('SELECT id, ukey, to_pid, msg, created_at, media FROM posts WHERE created_at > ? ORDER BY created_at DESC LIMIT 200', after).toArray()
      .filter(x => live(x.ukey) && !hiddenPosts.has(x.id)).map(x => ({ id: x.id, from: pidOf[x.ukey], to: x.to_pid || null, msg: x.msg, at: x.created_at,
        ...(x.media && { img: x.media.startsWith('m') ? `/api/media/${x.media.slice(1)}` : x.media, gif: !x.media.startsWith('m') || undefined }) }));
  }
  publicMe(a) {
    if (!a) return { user: null };
    return { user: { username: a.username, playerId: a.player_id, method: a.method, profile: JSON.parse(a.profile), photo: a.photo_v ? `/api/photo/${a.player_id}?v=${a.photo_v}` : null } };
  }

  // The roster the site uses: league.json bowlers, with each account's profile laid over its bowler.
  merged(L) {
    const { hidden } = this.admin(L);
    // sheetName keeps the scoresheet (lane-screen) name so profiles can list it as a known alias.
    const players = (L.players || []).map(p => ({ ...p, sheetName: p.name }));
    const byId = Object.fromEntries(players.map(p => [p.id, p]));
    for (const a of this.all()) {
      if (hidden.has(a.ukey)) continue;
      const pr = JSON.parse(a.profile);
      const fields = {
        name: pr.name || a.username, nickname: pr.nickname || '', hand: pr.hand || '',
        account: a.username, claimed: true,
        ...(pr.color && { color: pr.color }), ...(pr.bio && { bio: pr.bio }), ...(pr.cereal && { cereal: pr.cereal }),
        ...(pr.ball && { ball: pr.ball }), ...(pr.song && { song: pr.song }), ...(pr.showcase?.length && { showcase: pr.showcase }),
        ...(pr.emblem && { emblem: pr.emblem }), ...(pr.titleBadge && { titleBadge: pr.titleBadge }), ...((L.leagues?.clt?.members || []).includes(a.player_id) ? { league: 'clt' } : pr.league && { league: pr.league }),
        ...(a.photo_v && { photo: `/api/photo/${a.player_id}?v=${a.photo_v}` }),
      };
      const base = byId[a.player_id];
      if (base) Object.assign(base, fields);
      else players.push({ id: a.player_id, joined: nyDate(a.created_at), active: true, ...fields });
    }
    return players;
  }

  /* ---------- routes ---------- */
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api/, '');
    const method = request.method;
    try {
      if (method === 'POST' || method === 'DELETE') {
        const origin = request.headers.get('origin');
        if (origin && origin !== url.origin) return fail(403, 'Wrong site.');
      }
      if (method === 'GET' && path === '/league.json') {
        const L = await this.league(url.origin);
        return json({ ...L, players: this.merged(L) });
      }
      if (method === 'GET' && path === '/roster') {
        const L = await this.league(url.origin); const { hidden } = this.admin(L);
        return json(this.all().filter(a => !hidden.has(a.ukey)).map(a => ({ username: a.username, playerId: a.player_id, name: JSON.parse(a.profile).name || a.username, joined: nyDate(a.created_at) })));
      }
      if (method === 'GET' && path.startsWith('/photo/')) return this.photo(decodeURIComponent(path.slice(7)));
      // Chit Chat pictures: public unless the post was hidden (talk.hidden) or deleted
      if (method === 'GET' && /^\/media\/\d+$/.test(path)) {
        const id = +path.slice(7);
        const r = this.sql.exec('SELECT m.mime, m.data, p.id AS post FROM media m JOIN posts p ON p.media = ? WHERE m.id = ?', 'm' + id, id).toArray()[0];
        const L = r && await this.league(url.origin);
        if (!r || (L.talk?.hidden || []).map(Number).includes(r.post)) return new Response('Not found', { status: 404 });
        return new Response(r.data, { headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      // Scoresheet photos: approved ones (and test uploads, so the fetch workflow can read them) are public;
      // pending/duplicate/rejected only for the uploader and the commissioner.
      if (method === 'GET' && /^\/sheet\/\d+\.jpg$/.test(path)) {
        const r = this.sql.exec('SELECT img, status, ukey, test FROM sheets WHERE id = ?', +path.match(/\d+/)[0]).toArray()[0];
        if (!r) return new Response('Not found', { status: 404 });
        if (r.status !== 'approved' && !r.test) {
          const viewer = await this.me(request), L = await this.league(url.origin);
          if (!viewer || (viewer.ukey !== r.ukey && viewer.player_id !== L.league?.commissioner)) return new Response('Not found', { status: 404 });
          return new Response(r.img, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' } });
        }
        return new Response(r.img, { headers: { 'content-type': 'image/jpeg', 'cache-control': r.test ? 'no-store' : 'public, max-age=86400' } });
      }
      // For the Fetch scoresheets workflow: approved sheets for a night, or every test upload (?date=test)
      if (method === 'GET' && path === '/sheets') {
        const d = url.searchParams.get('date') || '';
        const rows = d === 'test'
          ? this.sql.exec('SELECT id, date, lane, game, pids, status FROM sheets WHERE test = 1 ORDER BY lane, game, id').toArray()
          : this.sql.exec("SELECT id, date, lane, game, pids, status, read FROM sheets WHERE test = 0 AND status = 'approved' AND date = ? ORDER BY lane, game", d).toArray();
        // Tonight's photos the reader missed get one more go with the current reader (READ_V), so a fix can be checked from the sandbox
        if (d === nyDate(now())) { const L = await this.league(url.origin); for (const x of this.sql.exec("SELECT id, img, read FROM sheets WHERE date = ? AND test = 0 AND status IN ('pending','approved')", d).toArray()) { const rd = x.read ? JSON.parse(x.read) : null; if (rd?.v === READ_V || (rd?.rows?.length && !rd.error)) continue; this.sql.exec('UPDATE sheets SET read = ? WHERE id = ?', JSON.stringify({ v: READ_V, rows: [], error: 'retrying' }), x.id); this.ctx.waitUntil(this.readSheet(x.id, new Uint8Array(x.img), L, d).catch(e => console.error('read failed', e))); } }
        return json(rows.map(r => ({ ...r, pids: JSON.parse(r.pids), read: r.read ? JSON.parse(r.read) : null })));
      }
      // Suggestion box (Nick, Oct 29 2026): "Got ideas for the site?" Anyone can send one, signed in or not.
      // Nick gets the whole idea as an ntfy push; only the commissioner can list them (GET /api/ideas).
      if (method === 'POST' && path === '/idea') {
        const { msg, name } = await request.json();
        const m = clean(msg, 500); if (!m) return fail(400, 'Type your idea first.');
        const ip = request.headers.get('cf-connecting-ip') || 'local', t = now();
        const recent = this.sql.exec('SELECT COUNT(*) AS n, MAX(at) AS last FROM ideas WHERE ip = ? AND at > ?', ip, t - 3600e3).one();
        if (recent.n >= 8) return fail(429, 'That’s a lot of ideas. Try again in an hour.');
        if (recent.last && t - recent.last < 15e3) return fail(429, 'Give it a few seconds between ideas.');
        const me = await this.me(request), L = await this.league(url.origin);
        const who = me ? (this.merged(L).find(p => p.id === me.player_id)?.name || me.username) : clean(name, 40);
        this.sql.exec('INSERT INTO ideas (ukey, name, ip, msg, at) VALUES (?,?,?,?,?)', me?.ukey || null, who || '', ip, m, t);
        this.ctx.waitUntil(this.push(L, `Site idea from ${who || 'someone'}`, m, 'bulb'));
        return json({ ok: true }, 201);
      }
      if (method === 'GET' && path === '/ideas') {
        const me = await this.me(request), L = await this.league(url.origin);
        if (!me || me.player_id !== L.league?.commissioner) return fail(403, 'Only the commissioner can see these.');
        return json(this.ideaList());
      }
      // Nick updates an idea: {status, reply, notify}. notify only works if it was sent signed in; it lights the
      // sender's bell (their /api/games myIdeas) and nobody else's.
      if (method === 'POST' && /^\/idea\/\d+$/.test(path)) {
        const me = await this.me(request), L = await this.league(url.origin);
        if (!me || me.player_id !== L.league?.commissioner) return fail(403, 'Only the commissioner can update ideas.');
        const row = this.sql.exec('SELECT id, ukey FROM ideas WHERE id = ?', +path.split('/')[2]).toArray()[0];
        if (!row) return fail(404, 'Can’t find that idea.');
        const { status, reply, notify } = await request.json();
        const st = IDEA_STATUS.includes(status) ? status : '', rp = clean(reply, 300);
        this.sql.exec('UPDATE ideas SET status = ?, reply = ? WHERE id = ?', st, rp, row.id);
        if (notify && row.ukey) this.sql.exec('UPDATE ideas SET upd_at = ? WHERE id = ?', now(), row.id);
        return json(this.ideaList());
      }
      // Cereal Athletes feat pitches (Nick, Dec 21 2026: "display each pitched idea on site before I review, I can clear them").
      // Public list of ideas sent from #/soon's "Pitch a feat" box (prefix FEAT_PREFIX), minus ones Nick cleared
      // (status 'Cleared', via the ✕ on the page) or listed in league.json athletes.hiddenFeats.
      if (method === 'GET' && path === '/feats') {
        const L = await this.league(url.origin), hidden = new Set((L.athletes?.hiddenFeats || []).map(Number));
        const rows = this.sql.exec("SELECT id, name, msg, at, status, reply FROM ideas WHERE msg LIKE ? AND status != 'Cleared' ORDER BY at DESC LIMIT 200", FEAT_PREFIX + '%').toArray();
        return json(rows.filter(r => !hidden.has(r.id)).map(r => ({ ...r, msg: r.msg.slice(FEAT_PREFIX.length) })));
      }
      if (method === 'POST' && /^\/feat\/\d+\/clear$/.test(path)) {
        const me = await this.me(request), L = await this.league(url.origin);
        if (!me || me.player_id !== L.league?.commissioner) return fail(403, 'Only the commissioner can clear feats.');
        this.sql.exec("UPDATE ideas SET status = 'Cleared' WHERE id = ? AND msg LIKE ?", +path.split('/')[2], FEAT_PREFIX + '%');
        return json({ ok: true });
      }
      // Arcade high score (Nick, Nov 4 2026): one all-time top score + name for the bowling minigame (#/arcade).
      // Anyone can post (no account needed). The frames have to add up to the score. Hide a bad one with
      // league.json arcade.hidden: [id] (the id is in GET /api/arcade).
      if (method === 'GET' && path === '/arcade') { const b = this.arcadeBoard(await this.league(url.origin)); return json({ top: b[0] || null, board: b }); }
      if (method === 'POST' && path === '/arcade') {
        const { name, score, frames } = await request.json();
        const nm = clean(name, 20); if (!nm) return fail(400, 'Type your name first.');
        const sc = Number(score), fr = clean(frames, 80);
        if (!Number.isInteger(sc) || sc < 0 || sc > 300) return fail(400, 'That score doesn’t look right.');
        const p = parseFrames(fr);
        if (p.error || p.score !== sc || p.frames?.length !== 10) return fail(400, 'That score doesn’t look right.');
        const ip = request.headers.get('cf-connecting-ip') || 'local', t = now();
        const recent = this.sql.exec('SELECT COUNT(*) AS n, MAX(at) AS last FROM arcade WHERE ip = ? AND at > ?', ip, t - 3600e3).one();
        if (recent.n >= 20) return fail(429, 'Easy, champ. Try again in a bit.');
        if (recent.last && t - recent.last < 20e3) return fail(429, 'Bowl a full game first.');
        const L = await this.league(url.origin), was = this.arcadeTop(L), me = await this.me(request);
        const id = this.sql.exec('INSERT INTO arcade (name, score, frames, ukey, ip, at) VALUES (?,?,?,?,?,?) RETURNING id', nm, sc, fr, me?.ukey || null, ip, t).one().id;
        const board = this.arcadeBoard(L), top = board[0] || null;
        if (top && (!was || top.score > was.score)) this.ctx.waitUntil(this.push(L, `New arcade high score: ${top.score}`, `${top.name} took the top spot${was ? ` from ${was.name} (${was.score})` : ''}.`, 'trophy'));
        return json({ top, board, id }, 201);
      }
      if (method === 'GET' && path === '/me') return json(this.publicMe(await this.me(request)));
      if (method === 'GET' && path === '/method') {
        const a = this.account(keyOf(url.searchParams.get('u') || ''));
        if (!a) return fail(404, 'No account with that username.');
        const r = this.admin(await this.league(url.origin)).resets[a.ukey];
        return json({ method: a.method, username: a.username, reset: !!(r && Date.parse(r + 'T00:00:00-05:00') > a.cred_set_at) });
      }
      if (method === 'GET' && path === '/claimable') {
        const L = await this.league(url.origin);
        const taken = new Set(this.all().map(a => a.player_id));
        return json((L.players || []).filter(p => !taken.has(p.id) && p.active !== false).map(p => ({ id: p.id, name: p.name })));
      }

      if (method === 'POST' && path === '/signup') return this.signup(request, url);
      if (method === 'POST' && path === '/login') return this.login(request, url);
      if (method === 'POST' && path === '/logout') {
        const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
        if (m) this.sql.exec('DELETE FROM sessions WHERE token_hash = ?', await sha256(m[1]));
        return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` });
      }

      // Other leagues' nights (Charlotte): public. Posted by that league's commissioner (league.json leagues[lg].commissioner);
      // `mix` = Nick let it count in the Both-leagues view.
      // Live chat (Nick, Dec 17 2026): the chat page asks every few seconds for anything newer, plus the ids still up (deletes/hides)
      if (method === 'GET' && path === '/chat') {
        const L = await this.league(url.origin), after = +url.searchParams.get('after') || 0;
        const hiddenPosts = new Set((L.talk?.hidden || []).map(Number));
        return json({ posts: this.postList(L, after), ids: this.sql.exec('SELECT id FROM posts ORDER BY created_at DESC LIMIT 200').toArray().map(x => x.id).filter(id => !hiddenPosts.has(id)) });
      }
      if (method === 'GET' && path === '/lg') {
        const rows = this.sql.exec('SELECT id, lg, date, rows, mix, at, photo IS NOT NULL AS ph FROM lg_nights ORDER BY date, id').toArray();
        return json({ nights: rows.map(n => ({ id: n.id, lg: n.lg, date: n.date, rows: JSON.parse(n.rows), mix: !!n.mix, photo: n.ph ? `/api/lgphoto/${n.id}` : null })) });
      }
      { const m = method === 'GET' && path.match(/^\/lgphoto\/(\d+)$/);
        if (m) { const n = this.sql.exec('SELECT photo FROM lg_nights WHERE id = ?', +m[1]).toArray()[0]; if (!n?.photo) return new Response('Not found', { status: 404 });
          return new Response(n.photo, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } }); } }
      if (method === 'GET' && path === '/games') {
        const L = await this.league(url.origin);
        await this.drawDue(L);
        await this.ctx.storage.put('origin', url.origin);
        await this.armAlarm(L);
        return json(this.games(L, await this.me(request)));
      }

      const me = await this.me(request);
      if (!me) return fail(401, 'Sign in first.');
      if (path === '/scene-song') {
        const k = url.searchParams.get('k') || ''; if (!SONG_KEYS.includes(k)) return fail(404, 'No such song.');
        if (method === 'GET') {
          const x = this.sql.exec('SELECT mime, data FROM scene_songs WHERE k = ?', k).toArray()[0]; if (!x) return fail(404, 'No song yet.');
          return new Response(x.data, { headers: { 'content-type': x.mime, 'cache-control': 'private, no-store' } });
        }
        const L = await this.league(url.origin); if (me.player_id !== L.league?.commissioner) return fail(403, 'Only the commissioner can do that.');
        if (method === 'DELETE') { this.sql.exec('DELETE FROM scene_songs WHERE k = ?', k); return json({ ok: true }); }
        if (method === 'POST') {
          const buf = new Uint8Array(await request.arrayBuffer()); if (!buf.length) return fail(400, 'Pick the clip first.');
          if (buf.length > MEDIA_MAX) return fail(413, 'That one’s too big. Use the short clip, not the full song.');
          const mime = songType(buf); if (!mime) return fail(415, 'That has to be an m4a or mp3.');
          this.sql.exec('INSERT OR REPLACE INTO scene_songs (k, mime, data, at) VALUES (?,?,?,?)', k, mime, buf, now()); return json({ ok: true, bytes: buf.length }, 201);
        }
      }
      // Post a night for another league: scoreboard photo (raw JPEG body) + ?lg=&date=&rows=[{pid, name, scores:[g1,g2,g3]}]
      // Only that league's commissioner or Nick. Posting is the approval; it shows on that league's page right away.
      if (method === 'POST' && path === '/lg/night') {
        const L = await this.league(url.origin), lg = url.searchParams.get('lg'), date = url.searchParams.get('date') || '';
        const boss = me.player_id === L.league?.commissioner, lgBoss = LEAGUE_IDS.includes(lg) && me.player_id && me.player_id === L.leagues?.[lg]?.commissioner;
        if (!boss && !lgBoss) return fail(403, 'Only that league’s commissioner can post scores.');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, 'Pick the date.');
        let rows; try { rows = JSON.parse(url.searchParams.get('rows') || '[]'); } catch { return fail(400, 'Scores didn’t make sense.'); }
        const ids = new Set(this.merged(L).map(p => p.id));
        rows = (Array.isArray(rows) ? rows : []).slice(0, 40).map(x => ({ pid: ids.has(x?.pid) ? x.pid : '', name: clean(x?.name, 24), scores: [0, 1, 2].map(i => { const v = x?.scores?.[i]; return Number.isInteger(+v) && v !== '' && v !== null && +v >= 0 && +v <= 300 ? +v : null; }) }))
          .filter(x => (x.pid || x.name) && x.scores.some(v => v != null));
        if (!rows.length) return fail(400, 'Add at least one bowler with a score.');
        const keys = rows.map(x => x.pid || x.name.toLowerCase()); if (new Set(keys).size !== keys.length) return fail(400, 'Someone is listed twice.');
        const buf = new Uint8Array(await request.arrayBuffer());
        if (buf.length > MEDIA_MAX) return fail(413, 'That photo is too big.');
        if (buf.length && !(buf[0] === 0xff && buf[1] === 0xd8)) return fail(415, 'Photos have to be JPEGs.');
        const id = +url.searchParams.get('id') || 0;
        if (id) {
          const old = this.sql.exec('SELECT lg FROM lg_nights WHERE id = ?', id).toArray()[0]; if (!old || old.lg !== lg) return fail(404, 'That night is gone.');
          this.sql.exec(`UPDATE lg_nights SET date = ?, rows = ?, mix = 0, at = ?${buf.length ? ', photo = ?' : ''} WHERE id = ?`, date, JSON.stringify(rows), now(), ...(buf.length ? [buf] : []), id);
        } else this.sql.exec('INSERT INTO lg_nights (lg, date, rows, photo, ukey, at) VALUES (?, ?, ?, ?, ?, ?)', lg, date, JSON.stringify(rows), buf.length ? buf : null, me.ukey, now());
        if (!boss) await this.push(L, `${L.leagues[lg].name || lg} scores posted`, `${me.username} posted ${date} (${rows.length} bowlers). Check it before it counts in Both leagues.`, 'bowling').catch(() => {});
        return json({ ok: true });
      }
      { const m = path.match(/^\/lg\/night\/(\d+)(\/mix)?$/);
        if (m && (method === 'DELETE' || (method === 'POST' && m[2]))) {
          const L = await this.league(url.origin), n = this.sql.exec('SELECT lg FROM lg_nights WHERE id = ?', +m[1]).toArray()[0]; if (!n) return fail(404, 'That night is gone.');
          const boss = me.player_id === L.league?.commissioner, lgBoss = me.player_id && me.player_id === L.leagues?.[n.lg]?.commissioner;
          // only Nick decides what counts in the Both-leagues view (edits by the league's commissioner send it back to him)
          if (m[2]) { if (!boss) return fail(403, 'Only Nick can add nights to Both leagues.'); const { on } = await request.json(); this.sql.exec('UPDATE lg_nights SET mix = ? WHERE id = ?', on ? 1 : 0, +m[1]); return json({ ok: true }); }
          if (!boss && !lgBoss) return fail(403, 'Only that league’s commissioner can delete it.');
          this.sql.exec('DELETE FROM lg_nights WHERE id = ?', +m[1]); return json({ ok: true });
        } }
      if (method === 'POST' && path === '/pick') {
        const { date, key, value } = await request.json();
        const L = await this.league(url.origin);
        const bad = this.openNight(L, date); if (bad) return fail(400, bad);
        if (!PICK_KEY.test(key || '')) return fail(400, 'That’s not a pick.');
        if (value == null || value === '') this.sql.exec('DELETE FROM picks WHERE date = ? AND ukey = ? AND k = ?', date, me.ukey, key);
        else {
          const v = String(value);
          if (key === 'h200' ? !['yes', 'no'].includes(v) : !this.merged(L).some(p => p.id === v)) return fail(400, 'That’s not one of the choices.');
          if (key.startsWith('m:') && !key.slice(2).split('~').includes(v)) return fail(400, 'Pick one of the two bowlers.');
          this.sql.exec('INSERT INTO picks (date, ukey, k, v, at) VALUES (?,?,?,?,?) ON CONFLICT(date, ukey, k) DO UPDATE SET v = excluded.v, at = excluded.at', date, me.ukey, key, v, now());
        }
        return json(this.games(L, me));
      }
      if (method === 'POST' && path === '/callout') {
        const { date, to, msg } = await request.json();
        const L = await this.league(url.origin);
        const bad = this.openNight(L, date); if (bad) return fail(400, bad);
        if (to === me.player_id) return fail(400, 'You can’t call yourself out.');
        if (!this.merged(L).some(p => p.id === to && p.active !== false)) return fail(404, 'No bowler by that name.');
        if (this.sql.exec('SELECT 1 FROM callouts WHERE date = ? AND from_ukey = ? AND to_pid = ?', date, me.ukey, to).toArray().length) return fail(409, 'You already called them out for that night.');
        if (this.sql.exec('SELECT COUNT(*) AS n FROM callouts WHERE date = ? AND from_ukey = ?', date, me.ukey).one().n >= 3) return fail(429, 'Three call-outs a night. Pick your battles.');
        this.sql.exec('INSERT INTO callouts (date, from_ukey, to_pid, msg, created_at) VALUES (?,?,?,?,?)', date, me.ukey, to, clean(msg, 100), now());
        return json(this.games(L, me), 201);
      }
      if (method === 'DELETE' && path.startsWith('/callout/')) {
        const c = this.sql.exec('SELECT * FROM callouts WHERE id = ?', +path.slice(9)).toArray()[0];
        if (!c || c.from_ukey !== me.ukey) return fail(404, 'Not your call-out.');
        const L = await this.league(url.origin);
        if (now() >= this.lockAt(L, c.date)) return fail(400, 'Too late to back down now.');
        this.sql.exec('DELETE FROM callouts WHERE id = ?', c.id);
        return json(this.games(L, me));
      }
      if (method === 'POST' && path === '/bet') {
        const { date, to, stakes, amount } = await request.json();
        const L = await this.league(url.origin);
        const bad = this.openNight(L, date); if (bad) return fail(400, bad.replace('Picks', 'Betchas'));
        if (to === me.player_id) return fail(400, 'You can’t bet yourself.');
        if (!this.merged(L).some(p => p.id === to && p.active !== false)) return fail(404, 'No bowler by that name.');
        const s = clean(stakes, 80);
        if (s.length < 2) return fail(400, 'Say what’s on the line.');
        const amt = amount == null || amount === '' ? 0 : Number(amount);
        if (!Number.isFinite(amt) || amt < 0 || amt > 100 || Math.round(amt * 100) !== Math.round(amt * 1e6) / 1e4) return fail(400, 'Use a dollar amount from $0 to $100 (cents OK, like 2.50).');
        if (this.sql.exec("SELECT 1 FROM bets WHERE date = ? AND from_ukey = ? AND to_pid = ? AND status != 'declined'", date, me.ukey, to).toArray().length) return fail(409, 'You already have a betcha with them that night.');
        if (this.sql.exec("SELECT COUNT(*) AS n FROM bets WHERE date = ? AND from_ukey = ? AND status != 'declined'", date, me.ukey).one().n >= 3) return fail(429, 'Three betchas a night. Don’t go broke.');
        this.sql.exec('INSERT INTO bets (date, from_ukey, to_pid, stakes, amount, created_at) VALUES (?,?,?,?,?,?)', date, me.ukey, to, s, amt, now());
        return json(this.games(L, me), 201);
      }
      if (method === 'POST' && /^\/bet\/\d+\/(accept|decline)$/.test(path)) {
        const [, , id, act] = path.split('/');
        const b = this.sql.exec('SELECT * FROM bets WHERE id = ?', +id).toArray()[0];
        if (!b || b.to_pid !== me.player_id) return fail(404, 'That betcha isn’t yours to answer.');
        if (b.status !== 'open') return fail(409, 'You already answered that one.');
        const L = await this.league(url.origin);
        if (now() >= this.lockAt(L, b.date)) return fail(400, 'Too late. Betchas lock at first ball.');
        this.sql.exec('UPDATE bets SET status = ?, answered_at = ? WHERE id = ?', act === 'accept' ? 'accepted' : 'declined', now(), b.id);
        return json(this.games(L, me));
      }
      if (method === 'POST' && /^\/bet\/\d+\/(paid|got)$/.test(path)) {
        const [, , id, act] = path.split('/');
        const b = this.sql.exec('SELECT * FROM bets WHERE id = ?', +id).toArray()[0];
        if (!b || b.status !== 'accepted') return fail(404, 'No bet to settle.');
        const L = await this.league(url.origin);
        const pidOf = Object.fromEntries(this.all().map(a => [a.ukey, a.player_id]));
        const res = this.betWinner(L, { id: b.id, from: pidOf[b.from_ukey], to: b.to_pid, date: b.date });
        if (!res) return fail(400, 'Nobody’s won this one yet.');
        if (act === 'paid') {
          if (me.player_id !== res.loser) return fail(403, 'Only the loser can say they paid.');
          if (!b.paid_at) this.sql.exec('UPDATE bets SET paid_at = ? WHERE id = ?', now(), b.id);
        } else {
          if (me.player_id !== res.winner) return fail(403, 'Only the winner can confirm they got paid.');
          if (!b.got_at) this.sql.exec('UPDATE bets SET got_at = ? WHERE id = ?', now(), b.id);
        }
        return json(this.games(L, me));
      }
      // Add or adjust a betcha's dollar amount after the fact (Nick, Oct 28 2026; any betcha, Nov 4 2026).
      // Either bowler in the bet can set it until the winner confirms; Nick any time. 0 clears it.
      if (method === 'POST' && /^\/bet\/\d+\/amount$/.test(path)) {
        const b = this.sql.exec('SELECT * FROM bets WHERE id = ?', +path.split('/')[2]).toArray()[0];
        if (!b || b.status !== 'accepted') return fail(404, 'No bet to put money on.');
        const L = await this.league(url.origin);
        const boss = me.player_id === L.league?.commissioner;
        const from = (this.all().find(a => a.ukey === b.from_ukey) || {}).player_id;
        if (!boss && me.player_id !== from && me.player_id !== b.to_pid) return fail(403, 'Only the two bowlers in this betcha can do that.');
        if (!boss && b.got_at) return fail(400, 'This one’s already settled.');
        const { amount, explicit } = await request.json();
        const amt = amount == null || amount === '' ? 0 : Number(amount);
        if (!Number.isFinite(amt) || amt < 0 || amt > 100 || Math.round(amt * 100) !== Math.round(amt * 1e6) / 1e4) return fail(400, 'Use a dollar amount from $0 to $100 (cents OK, like 2.50).');
        // $0 set on purpose is stored as -1 so it also overrides a dollar amount typed in the stakes (E.betAmount)
        this.sql.exec('UPDATE bets SET amount = ? WHERE id = ?', amt === 0 && explicit ? -1 : amt, b.id);
        return json(this.games(L, me));
      }
      if (method === 'DELETE' && path.startsWith('/bet/')) {
        const b = this.sql.exec('SELECT * FROM bets WHERE id = ?', +path.slice(5)).toArray()[0];
        if (!b || b.from_ukey !== me.ukey) return fail(404, 'Not your betcha.');
        if (b.status === 'accepted') return fail(400, 'They took the bet. No backing out now.');
        const L = await this.league(url.origin);
        if (now() >= this.lockAt(L, b.date)) return fail(400, 'Too late to back down now.');
        this.sql.exec('DELETE FROM bets WHERE id = ?', b.id);
        return json(this.games(L, me));
      }
      // Attendance (Nick, Oct 25 2026): Yes puts you on that Wednesday's lineup (and the team queue on a
      // team night); Nick gets a notification either way. Changeable until first ball.
      if (method === 'POST' && path === '/attend') {
        const { date, going } = await request.json();
        const L = await this.league(url.origin);
        const bad = this.openNight(L, date); if (bad) return fail(400, bad.replace('Picks lock', 'Attendance locks').replace('Picks open', 'Attendance opens'));
        if (L.teamNights?.[date] && now() >= this.drawAt(L, date)) return fail(400, 'Too late. Teams are already drawn.');
        if (typeof going !== 'boolean') return fail(400, 'Yes or no?');
        if (going && this.outOfRI(L).has(me.player_id)) return fail(403, 'You bowl in Charlotte, so you don’t check in for Rhode Island nights. Your scores go to Charlotte and Both leagues.');
        const prev = this.sql.exec('SELECT going FROM attendance WHERE date = ? AND ukey = ?', date, me.ukey).toArray()[0];
        this.sql.exec('INSERT INTO attendance (date, ukey, going, at) VALUES (?,?,?,?) ON CONFLICT(date, ukey) DO UPDATE SET going = excluded.going, at = excluded.at', date, me.ukey, going ? 1 : 0, now());
        await this.ctx.storage.put('origin', url.origin);
        if (L.teamNights?.[date]) await this.armAlarm(L);
        if (!prev || !!prev.going !== going) {
          const name = this.merged(L).find(p => p.id === me.player_id)?.name || me.username;
          const day = new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
          const yes = this.sql.exec('SELECT COUNT(*) AS n FROM attendance WHERE date = ? AND going = 1', date).one().n;
          this.ctx.waitUntil(this.push(L, going ? `${name} is IN for ${day}` : `${name} is OUT for ${day}`,
            `${prev ? 'Changed their answer. ' : ''}${yes} confirmed so far${L.teamNights?.[date] ? ' (team night queue)' : ''}.`, going ? 'white_check_mark' : 'x'));
        }
        return json(this.games(L, me));
      }
      // "Shit, I'm late" (Nick, Dec 16 2026): league night, lateCheckIn.from to .to, for anyone not checked in. If teams and lanes are
      // already drawn, they join the shorter team (tie: whichever keeps the averages closest) and the shortest lane.
      if (method === 'POST' && path === '/late') {
        const L = await this.league(url.origin), date = nyDate(now()), w = this.lateWindow(L, date);
        if (!w || now() < w.from || now() >= w.to) return fail(400, 'Late check-in isn’t open right now.');
        if ((L.events || []).some(e => e.date === date && e.status === 'completed')) return fail(400, 'Tonight’s already in the books.');
        if (this.outOfRI(L).has(me.player_id)) return fail(403, 'You bowl in Charlotte, so you don’t check in for Rhode Island nights.');
        if (this.sql.exec('SELECT going FROM attendance WHERE date = ? AND ukey = ?', date, me.ukey).toArray()[0]?.going) return fail(409, 'You’re already checked in.');
        await this.drawDue(L);
        this.sql.exec('INSERT INTO attendance (date, ukey, going, at, late) VALUES (?,?,1,?,1) ON CONFLICT(date, ukey) DO UPDATE SET going = 1, at = excluded.at, late = 1', date, me.ukey, now());
        const pid = me.player_id; let team = null, lane = null;
        const td = this.sql.exec('SELECT teams FROM teamdraws WHERE date = ?', date).toArray()[0];
        if (td) {
          const teams = JSON.parse(td.teams); team = teams.find(t => t.pids.includes(pid));
          if (!team) {
            const avg = this.recentAvgs(L, date), mean = a => a.reduce((x, p) => x + avg(p), 0) / a.length, now2 = this.swapTeams(L, date, teams), size = t => now2[teams.indexOf(t)].pids.length, least = Math.min(...teams.map(size)); // counts walk-ins Nick added
            const spread = t => { const m = teams.map((x, i) => mean(x === t ? [...now2[i].pids, pid] : now2[i].pids)); return Math.max(...m) - Math.min(...m); };
            team = teams.filter(t => size(t) === least).sort((a, b) => spread(a) - spread(b))[0]; team.pids.push(pid);
            this.sql.exec('UPDATE teamdraws SET teams = ? WHERE date = ?', JSON.stringify(teams), date);
          }
        }
        const ld = this.sql.exec('SELECT lanes FROM lanedraws WHERE date = ?', date).toArray()[0];
        if (ld) {
          const row = laneRow(ld.lanes); lane = row.lanes.find(l => l.pids.includes(pid));
          if (!lane) { lane = [...row.lanes].sort((a, b) => a.pids.length - b.pids.length)[0]; lane.pids.push(pid); this.sql.exec('UPDATE lanedraws SET lanes = ? WHERE date = ?', JSON.stringify(row), date); }
        }
        const name = this.merged(L).find(p => p.id === pid)?.name || me.username;
        this.ctx.waitUntil(this.push(L, `${name} is running late`, `They’re coming.${team ? ` Added to ${team.name}.` : ''}${lane && !(L.laneDraw?.hide || []).includes(date) ? ` Lane ${lane.lane}.` : ''}`, 'runner'));
        return json(this.games(L, me));
      }
      if (method === 'POST' && (path === '/post' || path === '/post-media')) {
        const raw = path === '/post-media';
        const body = raw ? { msg: url.searchParams.get('msg') || '', to: url.searchParams.get('to') || '' } : await request.json();
        const { to } = body;
        let m = clean(body.msg, 1000), media = null, buf = null, mime = null;
        if (raw) {
          buf = new Uint8Array(await request.arrayBuffer());
          if (!buf.length) return fail(400, 'Pick a picture first.');
          if (buf.length > MEDIA_MAX) return fail(413, 'That one’s too big. Pictures and GIFs can be up to about 2 MB.');
          mime = mediaType(buf); if (!mime) return fail(415, 'That has to be a picture or a GIF.');
        } else if (body.gif) {
          media = await resolveGif(body.gif); if (!media) return fail(400, 'That GIF link didn’t work. Use a Giphy, Tenor or Imgur GIF link.');
        } else {
          // a GIF link pasted into the message itself becomes the post's GIF
          for (const link of m.match(GIF_IN_TEXT) || []) { const g = await resolveGif(link); if (g) { media = g; m = clean(m.replace(link, ''), 200); break; } }
        }
        if (!m && !media && !buf) return fail(400, 'Say something.');
        const L = await this.league(url.origin);
        let target = null;
        if (to) {
          if (to === me.player_id) return fail(400, 'Talking to yourself?');
          if (!this.merged(L).some(p => p.id === to && p.active !== false)) return fail(404, 'No bowler by that name.');
          target = to;
        }
        const last = this.sql.exec('SELECT created_at FROM posts WHERE ukey = ? ORDER BY created_at DESC LIMIT 1', me.ukey).toArray()[0];
        if (last && now() - last.created_at < 2e3) return fail(429, 'Easy. Wait a second between messages.');
        if (buf) { this.sql.exec('INSERT INTO media (ukey, mime, data, created_at) VALUES (?,?,?,?)', me.ukey, mime, buf, now()); media = 'm' + this.sql.exec('SELECT last_insert_rowid() AS id').one().id; }
        this.sql.exec('INSERT INTO posts (ukey, to_pid, msg, created_at, media) VALUES (?,?,?,?,?)', me.ukey, target, m, now(), media);
        return json(this.games(L, me), 201);
      }
      // Likes + comments on shit talk, betchas and call-outs (Nick, Oct 28 2026)
      // Dislikes (Nick, Oct 28 2026): 👎 on posts, betchas, call-outs and on each comment. Like and dislike cancel each other.
      if (method === 'POST' && (path === '/like' || path === '/dislike' || path === '/comment')) {
        const { kind, id, msg } = await request.json().catch(() => ({}));
        const table = { post: 'posts', bet: 'bets', callout: 'callouts', ...(path === '/comment' ? {} : { comment: 'comments' }) }[kind];
        if (!table || !this.sql.exec(`SELECT 1 FROM ${table} WHERE id = ?`, +id).toArray().length) return fail(404, 'That’s gone.');
        if (path === '/like' || path === '/dislike') {
          const t = path.slice(1) + 's', other = t === 'likes' ? 'dislikes' : 'likes';
          const had = this.sql.exec(`SELECT 1 FROM ${t} WHERE kind = ? AND item = ? AND ukey = ?`, kind, +id, me.ukey).toArray().length;
          if (had) this.sql.exec(`DELETE FROM ${t} WHERE kind = ? AND item = ? AND ukey = ?`, kind, +id, me.ukey);
          else {
            this.sql.exec(`INSERT INTO ${t} (kind, item, ukey, at) VALUES (?,?,?,?)`, kind, +id, me.ukey, now());
            this.sql.exec(`DELETE FROM ${other} WHERE kind = ? AND item = ? AND ukey = ?`, kind, +id, me.ukey);
          }
        } else {
          const m = clean(msg, 200);
          if (!m) return fail(400, 'Say something first.');
          const last = this.sql.exec('SELECT at FROM comments WHERE ukey = ? ORDER BY at DESC LIMIT 1', me.ukey).toArray()[0];
          if (last && now() - last.at < 5e3) return fail(429, 'Easy. Wait a few seconds.');
          this.sql.exec('INSERT INTO comments (kind, item, ukey, msg, at) VALUES (?,?,?,?,?)', kind, +id, me.ukey, m, now());
        }
        return json(this.games(await this.league(url.origin), me));
      }
      if (method === 'DELETE' && path.startsWith('/comment/')) {
        const L = await this.league(url.origin);
        const cm = this.sql.exec('SELECT id, ukey FROM comments WHERE id = ?', +path.slice(9)).toArray()[0];
        if (!cm || (cm.ukey !== me.ukey && me.player_id !== L.league?.commissioner)) return fail(404, 'Not your comment.');
        this.sql.exec('DELETE FROM comments WHERE id = ?', cm.id);
        return json(this.games(L, me));
      }
      if (method === 'DELETE' && path.startsWith('/post/')) {
        const pst = this.sql.exec('SELECT * FROM posts WHERE id = ?', +path.slice(6)).toArray()[0];
        if (!pst || pst.ukey !== me.ukey) return fail(404, 'Not your post.');
        this.sql.exec('DELETE FROM posts WHERE id = ?', pst.id);
        if (/^m\d+$/.test(pst.media || '')) this.sql.exec('DELETE FROM media WHERE id = ?', +pst.media.slice(1));
        return json(this.games(await this.league(url.origin), me));
      }
      // Scoresheet photos (Nick, Oct 27 2026): a bowler snaps the lane screen, tags night + lane (typed) + game
      // (+ optionally who's on the lane). Nick approves or rejects. Nothing is ever replaced automatically:
      // two photos for the same night/lane/game land in Nick's duplicate queue so he can compare them.
      // `test` uploads (commissioner only) never show publicly and can be cleared in one go.
      if (method === 'POST' && path === '/sheet') {
        const L = await this.league(url.origin);
        const lanes = L.scoresheets?.lanes || 24, q = url.searchParams;
        const boss = me.player_id === L.league?.commissioner, test = false; // test area retired Oct 27 2026
        // Photo only (Nick, Nov 4 2026): bowlers just snap the screen. Night, lane and game fill in by themselves
        // (lane = the uploader's drawn lane, game = next one for that lane, then the AI's read of the header color);
        // Nick fixes anything wrong when he confirms. lane 0 = not known yet.
        const today = nyDate(now()), oldest = nyDate(now() - 14 * 864e5);
        const date = q.get('date') || today;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (!test && (date > today || date < oldest))) return fail(400, 'Pick tonight or a recent league night.');
        let lane = q.get('lane') ? +q.get('lane') : null, game = q.get('game') ? +q.get('game') : null;
        if (lane == null) lane = this.myLane(L, date, me.player_id);
        if (game == null) game = this.nextGame(date, lane, me.ukey);
        if (!Number.isInteger(lane) || lane < 0 || lane > Math.max(lanes, 99)) return fail(400, `Type a lane number from 1 to ${lanes}.`);
        if (![1, 2, 3].includes(game)) return fail(400, 'Pick game 1, 2 or 3.');
        const roster = new Set(this.merged(L).map(p => p.id));
        const pids = [...new Set((q.get('pids') || '').split(',').filter(Boolean))].filter(id => roster.has(id)).slice(0, 8);
        let typed = {}; try { typed = JSON.parse(q.get('scores') || '{}') || {}; } catch { typed = {}; }
        const scores = Object.fromEntries(pids.filter(id => Number.isInteger(+typed[id]) && typed[id] !== '' && +typed[id] >= 0 && +typed[id] <= 300).map(id => [id, +typed[id]]));
        const buf = new Uint8Array(await request.arrayBuffer());
        if (!buf.length || buf.length > SHEET_MAX) return fail(413, 'That photo is too big.');
        if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return fail(415, 'Photos have to be JPEGs.');
        const recent = this.sql.exec('SELECT COUNT(*) AS n FROM sheets WHERE ukey = ? AND created_at > ?', me.ukey, now() - 36e5).one().n;
        if (recent >= 30) return fail(429, 'Easy there. Try again in a bit.');
        this.sql.exec('INSERT INTO sheets (date, lane, game, pids, ukey, img, status, created_at, test, scores) VALUES (?,?,?,?,?,?,?,?,?,?)',
          date, lane, game, JSON.stringify(pids), me.ukey, buf, 'pending', now(), test ? 1 : 0, JSON.stringify(scores));
        const newId = this.sql.exec('SELECT last_insert_rowid() AS id').one().id;
                const name = this.merged(L).find(p => p.id === me.player_id)?.name || me.username;
        const gs = this.guessLane(L, date, lane, pids, me.player_id), P = Object.fromEntries(this.merged(L).map(p => [p.id, p.name]));
        // Read it with Workers AI in the background, then tell Nick (so the push can carry the scores)
        this.ctx.waitUntil((async () => {
          const rd = await this.readSheet(newId, buf, L, date, gs).catch(e => (console.error('read failed', e), null));
          const at = this.sql.exec('SELECT lane, game FROM sheets WHERE id = ?', newId).toArray()[0] || { lane, game }; // where the reader filed it
          const dup = !!at.lane && this.sql.exec("SELECT COUNT(*) AS n FROM sheets WHERE date = ? AND lane = ? AND game = ? AND test = 0 AND status IN ('pending','approved')", date, at.lane, at.game).one().n > 1;
          const got = rd?.rows?.length ? `\n${rd.rows.map(r => `${r.pid ? (P[r.pid] || r.pid) + (r.unsure ? '?' : '') : r.name + ' (who?)'} - ${r.total ?? '?'}`).join('\n')}` : '';
          if (!boss) await this.push(L, `Scoresheet to ${dup ? 'check (possible duplicate)' : 'confirm'}: ${rd?.lane || lane ? `lane ${rd?.lane || lane}, ` : ''}game ${at.game}`, `${name} sent a photo. Open the site to ${dup ? 'compare them' : 'approve it'}.${got}`, 'camera');
        })());
        return json(this.games(L, me), 201);
      }
      if (method === 'POST' && /^\/sheet\/\d+\/(approve|reject|duplicate|restore|move|scores)$/.test(path)) {
        const L = await this.league(url.origin);
        if (me.player_id !== L.league?.commissioner) return fail(403, 'Only the commissioner can do that.');
        const [, id, act] = path.match(/^\/sheet\/(\d+)\/(\w+)$/);
        const sh = this.sql.exec('SELECT id, date, lane, game, test FROM sheets WHERE id = ?', +id).toArray()[0];
        if (!sh) return fail(404, 'That photo is gone.');
        const set = st => this.sql.exec('UPDATE sheets SET status = ?, decided_at = ? WHERE id = ?', st, st === 'pending' ? null : now(), sh.id);
        if (act === 'approve') {
          // Confirm & post (Nick, Nov 4 2026): approving can carry the scores, so they go live the moment he confirms
          const body = await request.json().catch(() => ({}));
          const wg = body.scores && [1, 2, 3].includes(+body.game) && this.wrongGame(L, sh.date, +body.game, Object.fromEntries(Object.entries(body.scores).filter(([, v]) => v !== '' && v != null)), sh.id);
          if (wg) { const nm = Object.fromEntries(this.merged(L).map(p => [p.id, p.name])); return fail(409, `${wg.map(x => `${nm[x.pid] || x.pid} (${x.score})`).join(', ')} already ${wg.length > 1 ? 'have' : 'has'} a game ${body.game}. Is this game ${Math.min(3, +body.game + 1)}? Change the Game box, then approve again.`); }
          if (!body.scores || !Object.values(body.scores).some(v => v !== '' && v != null)) return fail(400, 'Pick the bowlers and scores first, then approve. Refresh the page if you don’t see them.');
          {
            const roster = new Set(this.merged(L).map(p => p.id));
            const sc = Object.fromEntries(Object.entries(body.scores).filter(([pid, v]) => roster.has(pid) && v !== '' && v != null && Number.isInteger(+v) && +v >= 0 && +v <= 300).map(([pid, v]) => [pid, +v]));
            this.sql.exec('UPDATE sheets SET scores = ?, pids = ? WHERE id = ?', JSON.stringify(sc), JSON.stringify(Object.keys(sc).slice(0, 8)), sh.id);
          }
          // The Game box counts even when the lane is blank (Dec 30 2026: it used to be ignored then)
          if (Number.isInteger(+body.lane) && +body.lane >= 1) sh.lane = +body.lane;
          if ([1, 2, 3].includes(+body.game)) sh.game = +body.game;
          this.sql.exec('UPDATE sheets SET lane = ?, game = ? WHERE id = ?', sh.lane, sh.game, sh.id);
          // the slot keeps one approved photo; any other approved one there becomes a duplicate (kept, not deleted)
          // Only when they share a bowler: two photos with different people on them are different lanes, whatever number they were filed under
          const mine = new Set(Object.keys(body.scores).filter(p => body.scores[p] !== '' && body.scores[p] != null));
          for (const o of this.sql.exec("SELECT id, scores FROM sheets WHERE date = ? AND lane = ? AND game = ? AND test = ? AND id != ? AND status = 'approved'", sh.date, sh.lane, sh.game, sh.test, sh.id).toArray()) {
            const pids = Object.keys(JSON.parse(o.scores || '{}'));
            if (!pids.length || pids.some(p => mine.has(p))) this.sql.exec("UPDATE sheets SET status = 'duplicate', decided_at = ? WHERE id = ?", now(), o.id);
          }
          set('approved');
        } else if (act === 'reject') set('rejected');
        else if (act === 'duplicate') set('duplicate');
        else if (act === 'restore') set('pending');
        else if (act === 'scores') {
          // Nick fixes a typed score, or adds who's on the lane + their scores (Oct 28 2026)
          const body = await request.json().catch(() => ({}));
          const roster = new Set(this.merged(L).map(p => p.id));
          const sc = Object.fromEntries(Object.entries(body.scores || {}).filter(([pid, v]) => roster.has(pid) && v !== '' && v != null && Number.isInteger(+v) && +v >= 0 && +v <= 300).map(([pid, v]) => [pid, +v]));
          const pids = Object.keys(sc).slice(0, 8);
          this.sql.exec('UPDATE sheets SET scores = ?, pids = ? WHERE id = ?', JSON.stringify(sc), JSON.stringify(pids), sh.id);
        }
        else {
          // Not a duplicate after all: fix the lane/game the uploader typed
          const { lane, game } = await request.json().catch(() => ({}));
          const lanes = L.scoresheets?.lanes || 24;
          if (!Number.isInteger(+lane) || +lane < 1 || +lane > lanes || ![1, 2, 3].includes(+game)) return fail(400, `Lane 1-${lanes}, game 1-3.`);
          this.sql.exec("UPDATE sheets SET lane = ?, game = ?, status = 'pending', decided_at = NULL WHERE id = ?", +lane, +game, sh.id);
        }
        return json(this.games(L, me));
      }
      if (method === 'DELETE' && path === '/sheets/test') {
        const L = await this.league(url.origin);
        if (me.player_id !== L.league?.commissioner) return fail(403, 'Only the commissioner can do that.');
        this.sql.exec('DELETE FROM sheets WHERE test = 1');
        return json(this.games(L, me));
      }
      if (method === 'DELETE' && path.startsWith('/sheet/')) {
        const L = await this.league(url.origin);
        const sh = this.sql.exec('SELECT id, ukey, status, test FROM sheets WHERE id = ?', +path.slice(7)).toArray()[0];
        const bossDel = me.player_id === L.league?.commissioner && (sh?.test || ['rejected', 'duplicate'].includes(sh?.status));
        if (!sh || !((sh.ukey === me.ukey && sh.status === 'pending') || bossDel)) return fail(404, 'Not yours to delete.');
        this.sql.exec('DELETE FROM sheets WHERE id = ?', sh.id);
        return json(this.games(L, me));
      }
      // League poll (Nick, Oct 27 2026): questions live in league.json `poll`; one set of answers per
      // account, changeable while the poll is open. Results are live for everyone.
      if (method === 'POST' && path === '/poll') {
        const L = await this.league(url.origin);
        const P = L.poll;
        const { poll, answers } = await request.json();
        if (!P || P.id !== poll) return fail(404, 'That poll is gone.');
        if (P.open === false) return fail(400, 'This poll is closed.');
        if (!answers || typeof answers !== 'object') return fail(400, 'Answer at least one question.');
        const rows = [];
        for (const q of P.questions || []) {
          const a = answers[q.id];
          if (a == null || a === '' || (Array.isArray(a) && !a.length)) continue;
          const ok = new Set((q.options || []).map(o => o.v));
          if (q.type === 'text') { const t = clean(a, 300); if (t) rows.push([q.id, t]); }
          else if (q.type === 'many') {
            if (!Array.isArray(a) || a.some(v => !ok.has(v))) return fail(400, `“${q.q}” has an answer that isn’t a choice.`);
            [...new Set(a)].forEach(v => rows.push([q.id, v]));
          } else {
            if (!ok.has(a)) return fail(400, `“${q.q}” has an answer that isn’t a choice.`);
            rows.push([q.id, a]);
          }
        }
        if (!rows.length) return fail(400, 'Answer at least one question.');
        const first = !this.sql.exec('SELECT 1 FROM poll_votes WHERE poll = ? AND ukey = ? LIMIT 1', P.id, me.ukey).toArray().length;
        this.sql.exec('DELETE FROM poll_votes WHERE poll = ? AND ukey = ?', P.id, me.ukey);
        const t = now();
        for (const [qid, v] of rows) this.sql.exec('INSERT OR IGNORE INTO poll_votes (poll, ukey, qid, v, at) VALUES (?,?,?,?,?)', P.id, me.ukey, qid, v, t);
        if (first) {
          const name = this.merged(L).find(p => p.id === me.player_id)?.name || me.username;
          const n = this.sql.exec('SELECT COUNT(DISTINCT ukey) AS n FROM poll_votes WHERE poll = ?', P.id).one().n;
          this.ctx.waitUntil(this.push(L, `${name} took the league poll`, `${n} ${n === 1 ? 'bowler has' : 'bowlers have'} voted so far.`, 'ballot_box'));
        }
        return json(this.games(L, me));
      }
      // Cliques (N8's ask via Nick, Dec 16 2026). With rules, who qualifies is worked out in the browser from the scores and never
      // stored. clique_members.status: in (said yes) | invited | no (passed or left) | out (kept out by the founder).
      const editing = method === 'POST' && path.match(/^\/clique\/(\d+)\/edit$/);
      if (method === 'POST' && (path === '/clique' || editing)) {
        const b = await request.json().catch(() => ({})), L = await this.league(url.origin), id = editing ? +editing[1] : 0;
        if (id && this.sql.exec('SELECT ukey FROM cliques WHERE id = ?', id).toArray()[0]?.ukey !== me.ukey) return fail(404, 'Not your clique.');
        const name = clean(b.name, 28), rules = b.rules ? cleanRules(b.rules) : null;
        if (name.length < 2) return fail(400, 'Give it a name.');
        if (!CLIQUE_ICONS.includes(b.icon)) return fail(400, 'Pick an icon.');
        if (b.rules && !rules) return fail(400, 'Check the numbers in your rules.');
        if ([...(L.cliques?.house || []), ...this.sql.exec('SELECT name FROM cliques WHERE id != ?', id).toArray()].some(c => keyOf(c.name) === keyOf(name))) return fail(409, 'That name’s taken.');
        const r = rules ? JSON.stringify(rules) : '';
        if (id) this.sql.exec('UPDATE cliques SET name = ?, icon = ?, motto = ?, rules = ? WHERE id = ?', name, b.icon, clean(b.motto, 80), r, id);
        else {
          if (this.sql.exec('SELECT COUNT(*) AS n FROM cliques WHERE ukey = ?', me.ukey).one().n >= CLIQUES_EACH) return fail(429, `You can run ${CLIQUES_EACH} cliques at a time. Shut one down first.`);
          this.sql.exec('INSERT INTO cliques (ukey, name, icon, motto, rules, at) VALUES (?,?,?,?,?,?)', me.ukey, name, b.icon, clean(b.motto, 80), r, now());
          // Freeform cliques (Dec 21 2026): invite people right when it's made
          if (!rules && Array.isArray(b.invites)) {
            const cid = this.sql.exec('SELECT last_insert_rowid() AS id').one().id, hidden = this.admin(L).hidden;
            for (const pid of [...new Set(b.invites)].slice(0, 40)) {
              const them = this.all().find(a => a.player_id === pid && !hidden.has(a.ukey));
              if (them && them.ukey !== me.ukey) this.sql.exec('INSERT OR IGNORE INTO clique_members (clique, ukey, status, at) VALUES (?,?,?,?)', cid, them.ukey, 'invited', now());
            }
          }
        }
        return json(this.games(L, me), id ? 200 : 201);
      }
      if (method === 'DELETE' && /^\/clique\/\d+$/.test(path)) {
        const L = await this.league(url.origin), id = +path.slice(8);
        const c = this.sql.exec('SELECT ukey FROM cliques WHERE id = ?', id).toArray()[0];
        if (!c || (c.ukey !== me.ukey && me.player_id !== L.league?.commissioner)) return fail(404, 'Not your clique.');
        this.sql.exec('DELETE FROM clique_members WHERE clique = ?', id);
        this.sql.exec('DELETE FROM cliques WHERE id = ?', id);
        return json(this.games(L, me));
      }
      if (method === 'POST' && /^\/clique\/\d+\/(invite|join|decline|leave|kick|unkick)$/.test(path)) {
        const [, , cid, act] = path.split('/'), id = +cid;
        const c = this.sql.exec('SELECT * FROM cliques WHERE id = ?', id).toArray()[0];
        if (!c) return fail(404, 'That clique’s gone.');
        const st = u => this.sql.exec('SELECT status FROM clique_members WHERE clique = ? AND ukey = ?', id, u).toArray()[0]?.status;
        const { pid } = await request.json().catch(() => ({}));
        const L = await this.league(url.origin);
        const put = (u, status) => this.sql.exec('INSERT INTO clique_members (clique, ukey, status, at) VALUES (?,?,?,?) ON CONFLICT(clique, ukey) DO UPDATE SET status = excluded.status, at = excluded.at', id, u, status, now());
        const drop = u => this.sql.exec('DELETE FROM clique_members WHERE clique = ? AND ukey = ?', id, u);
        if (['invite', 'kick', 'unkick'].includes(act)) {
          if (c.ukey !== me.ukey) return fail(403, 'Only the founder can do that.');
          const them = this.all().find(a => a.player_id === pid && !this.admin(L).hidden.has(a.ukey));
          if (!them) return fail(404, 'They need an account on the site first.');
          if (them.ukey === me.ukey) return fail(400, 'That’s you.');
          const s = st(them.ukey);
          if (act === 'kick') put(them.ukey, 'out');
          else if (act === 'unkick') { if (s === 'out') drop(them.ukey); }
          else if (s && s !== 'out') return fail(409, s === 'in' ? 'They’re already in.' : s === 'no' ? 'They already passed on this one.' : 'Already invited.');
          else put(them.ukey, 'invited');
        } else if (act === 'leave') {
          if (c.ukey === me.ukey) return fail(400, 'You started it. Shut it down instead.');
          if (c.rules && st(me.ukey) !== 'out') put(me.ukey, 'no'); // they may qualify by the rules, so remember they left
          else if (st(me.ukey) === 'in') drop(me.ukey);
        } else {
          const s = st(me.ukey);
          if (act === 'join' && c.rules && s === 'no') drop(me.ukey); // back to whatever the rules say
          else if (s !== 'invited') return fail(403, 'You’re not on the list.');
          else if (act === 'decline' && c.rules) drop(me.ukey); // passing on a favor doesn't bar them from earning it
          else put(me.ukey, act === 'join' ? 'in' : 'no');
        }
        return json(this.games(L, me));
      }
      if (method === 'POST' && path === '/seen') {
        this.sql.exec('INSERT INTO seen (ukey, at) VALUES (?, ?) ON CONFLICT(ukey) DO UPDATE SET at = excluded.at', me.ukey, now());
        return json({ ok: true, seenAt: now() });
      }
      if (method === 'POST' && path === '/profile') {
        const body = await request.json();
        this.sql.exec('UPDATE accounts SET profile = ? WHERE ukey = ?', JSON.stringify(cleanProfile({ ...worn(me), ...body })), me.ukey);
        return json(this.publicMe(this.account(me.ukey)));
      }
      // Change just the emblem and/or title; everything else on the profile stays
      if (method === 'POST' && path === '/wear') {
        const body = await request.json(), set = {};
        for (const k of ['emblem', 'titleBadge']) if (typeof body?.[k] === 'string') set[k] = body[k];
        this.sql.exec('UPDATE accounts SET profile = ? WHERE ukey = ?', JSON.stringify(cleanProfile({ ...JSON.parse(me.profile), ...set })), me.ukey);
        // Which home page card line got them to put on a title or emblem (Nick, Dec 21 2026)
        const hook = hookLabel(body?.hook), slot = Object.keys(set)[0];
        if (hook && slot && set[slot] !== 'none') this.ctx.waitUntil(this.league(url.origin).then(L => this.push(L, `${JSON.parse(me.profile).name || me.username} put on ${slot === 'emblem' ? 'an emblem' : 'a title'}`, `The line that worked: ${hook}.`, 'label')).catch(() => { }));
        return json(this.publicMe(this.account(me.ukey)));
      }
      if (method === 'POST' && path === '/photo') {
        const buf = new Uint8Array(await request.arrayBuffer());
        if (!buf.length || buf.length > PHOTO_MAX) return fail(413, 'That photo is too big.');
        if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return fail(415, 'Photos have to be JPEGs.');
        const first = !me.photo_v, hook = hookLabel(url.searchParams.get('hook'));
        this.sql.exec('UPDATE accounts SET photo = ?, photo_v = ? WHERE ukey = ?', buf, now(), me.ukey);
        // Which "Hey <name>!" line got them to add a photo (Nick, Dec 21 2026)
        if (first && hook) this.ctx.waitUntil(this.league(url.origin).then(L => this.push(L, `${JSON.parse(me.profile || '{}').name || me.username} added a photo`, `The line that worked: ${hook}.`, 'camera')).catch(() => { }));
        return json(this.publicMe(this.account(me.ukey)));
      }
      if (method === 'DELETE' && path === '/photo') {
        this.sql.exec('UPDATE accounts SET photo = NULL, photo_v = 0 WHERE ukey = ?', me.ukey);
        return json(this.publicMe(this.account(me.ukey)));
      }
      if (method === 'POST' && path === '/claim') {
        const { playerId } = await request.json();
        const L = await this.league(url.origin);
        const target = (L.players || []).find(p => p.id === playerId);
        if (!target) return fail(404, 'That bowler isn’t on the scoresheet.');
        if (this.sql.exec('SELECT 1 FROM accounts WHERE player_id = ?', playerId).toArray().length) return fail(409, 'Someone already claimed that bowler. Tell Nick if it’s you.');
        if (this.hasScores(L, me.player_id) && me.player_id !== playerId) return fail(409, 'Your account already has scores. Ask Nick to merge them.');
        this.sql.exec('UPDATE accounts SET player_id = ? WHERE ukey = ?', playerId, me.ukey);
        return json(this.publicMe(this.account(me.ukey)));
      }
      if (method === 'POST' && path === '/code') {
        const { current, method: m, secret } = await request.json();
        if (!(await this.verify(me, String(current || '')))) return fail(403, 'Your current code or pattern doesn’t match.');
        const err = checkSecret(m, String(secret || '')); if (err) return fail(400, err);
        const salt = randHex(16);
        this.sql.exec('UPDATE accounts SET method = ?, salt = ?, hash = ?, cred_set_at = ? WHERE ukey = ?', m, salt, await hashSecret(String(secret), salt), now(), me.ukey);
        return json(this.publicMe(this.account(me.ukey)));
      }
      return fail(404, 'Not found.');
    } catch (e) {
      console.error(e);
      return fail(500, 'Something broke. Try again.');
    }
  }

  // A league night that is still open for picks and call-outs. Returns an error string or null.
  openNight(L, date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return 'Pick a league night.';
    const lg = L.league || {};
    if (WEEKDAYS[new Date(date + 'T12:00:00Z').getUTCDay()] !== (lg.weekday || 'Wednesday')) return 'That isn’t a league night.';
    if ((lg.skipDates || []).includes(date)) return 'No bowling that night.';
    if ((L.events || []).some(e => e.date === date && e.status === 'completed')) return 'That night is already scored.';
    const lock = zonedMs(date, lg.startTime || '19:15', lg.timezone);
    if (now() >= lock) return 'Too late. Picks lock at first ball.';
    if (lock - now() > 8 * 86400e3) return 'Too early. Picks open the week of.';
    return null;
  }
  // Late check-in window for a league night, or null when that date isn't one
  lateWindow(L, date) {
    const lg = L.league || {}, c = L.lateCheckIn; if (!c?.from || !c?.to) return null;
    if (WEEKDAYS[new Date(date + 'T12:00:00Z').getUTCDay()] !== (lg.weekday || 'Wednesday') || (lg.skipDates || []).includes(date)) return null;
    const from = zonedMs(date, c.from, lg.timezone); // on team nights check-in closes at the draw, so late check-in opens right then (Nick, Dec 30 2026: no gap for last-minute people)
    return { from: L.teamNights?.[date] ? Math.min(from, this.drawAt(L, date)) : from, to: zonedMs(date, c.to, lg.timezone) };
  }
  // Same averages the team draw uses: last `handicap.games` games before that night, else the league average
  recentAvgs(L, date) {
    const games = {}, win = L.league?.handicap?.games || 0;
    for (const e of [...(L.events || [])].filter(e => e.status === 'completed' && e.date < date && e.scores).sort((a, b) => a.date.localeCompare(b.date)))
      for (const [pid, arr] of Object.entries(e.scores)) (games[pid] ??= []).push(...arr.filter(Number.isFinite));
    const m = a => a.reduce((x, y) => x + y, 0) / a.length, every = Object.values(games).flat(), fill = every.length ? m(every) : 115;
    return pid => games[pid]?.length ? m(win ? games[pid].slice(-win) : games[pid]) : fill;
  }
  // Who won a settled betcha: higher series that night (same rule as the site). Null if not scored, tie or no-show.
  betWinner(L, b) {
    const e = (L.events || []).find(x => x.date === b.date && x.status === 'completed' && x.scores);
    if (!e) return null;
    const ids = new Set((L.players || []).map(p => p.id));
    const series = pid => {
      if (!ids.has(pid)) return null;
      const got = [0, 1, 2].map(k => e.scores[pid]?.[k]).filter(Number.isFinite);
      return got.length ? got.reduce((a, v) => a + v, 0) : null;
    };
    const a = series(b.from), c = series(b.to);
    if (a == null || c == null) return null;
    const fx = L.betcha?.winners?.[b.id];   // winner fixed by hand (Nick, Nov 11 2026)
    if (fx === b.from || fx === b.to) return fx === b.from ? { winner: b.from, loser: b.to } : { winner: b.to, loser: b.from };
    if (a === c) return null;
    return a > c ? { winner: b.from, loser: b.to } : { winner: b.to, loser: b.from };
  }
  /* ---------- attendance + team nights ---------- */
  // Phone push to Nick through ntfy (free app, no account). Topic: env NTFY_TOPIC, else league.notify.ntfy.
  async push(L, title, body, tag) {
    const topic = this.env.NTFY_TOPIC || L.notify?.ntfy;
    if (!topic) return;
    try {
      await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: 'POST', body,
        headers: { Title: title.replace(/[^\x20-\x7e]/g, ''), Tags: tag || 'bowling', Click: `https://cerealbowlers.org/${tag === 'camera' ? '#/scores' : ''}` } });
    } catch (e) { console.error('push failed', e); }
  }
  // Wake up at the next team night's first ball to draw the teams even if nobody has the site open.
  async armAlarm(L) {
    const dates = new Set([...Object.keys(L.teamNights || {}), ...this.sql.exec('SELECT DISTINCT date FROM attendance WHERE going = 1').toArray().map(r => r.date)]);
    const due = [...dates].map(d => this.drawAt(L, d)).filter(t => t > now()).sort((a, b) => a - b)[0];
    if (!due) return;
    const cur = await this.ctx.storage.getAlarm();
    if (!cur || cur > due || cur < now()) await this.ctx.storage.setAlarm(due + 5e3);
  }
  async alarm() {
    const origin = (await this.ctx.storage.get('origin')) || 'https://cerealbowlers.org';
    const L = await this.league(origin);
    await this.drawDue(L, true);
    await this.armAlarm(L);
  }
  // Draw any team night whose first ball has passed and isn't drawn yet. The draw is stored, so it never changes.
  async drawDue(L, announce = true) {
    const drawn = new Set(this.sql.exec('SELECT date FROM teamdraws').toArray().map(r => r.date));
    for (const date of Object.keys(L.teamNights || {})) {
      if (drawn.has(date) || now() < this.drawAt(L, date)) continue;
      if (now() - this.drawAt(L, date) > 2 * 86400e3) continue;     // don't redraw old nights
      const teams = this.drawTeams(L, date);
      if (!teams) continue;
      this.sql.exec('INSERT OR IGNORE INTO teamdraws (date, teams, at) VALUES (?,?,?)', date, JSON.stringify(teams), now());
      if (announce) {
        const P = Object.fromEntries(this.merged(L).map(p => [p.id, p.name]));
        await this.push(L, 'Teams are set', teams.map(t => `${t.name}: ${t.pids.map(id => P[id] || id).join(', ')}`).join('\n'), 'bowling');
      }
    }
    // Random lanes every week (Nick, Oct 28 2026), drawn at the same time as teams from everyone who said Yes.
    // A redraw happens only when Nick bumps laneDraw.nights[date].rev (e.g. fewer lanes than planned).
    const laned = Object.fromEntries(this.sql.exec('SELECT date, lanes FROM lanedraws').toArray().map(r => [r.date, laneRow(r.lanes).rev]));
    for (const { date } of this.sql.exec('SELECT DISTINCT date FROM attendance WHERE going = 1').toArray()) {
      const rev = L.laneDraw?.nights?.[date]?.rev || 0;
      if ((date in laned && laned[date] === rev) || now() < this.drawAt(L, date) || now() - this.drawAt(L, date) > 2 * 86400e3) continue;
      const lanes = this.drawLanes(L, date);
      if (!lanes) continue;
      this.sql.exec('INSERT INTO lanedraws (date, lanes, at) VALUES (?,?,?) ON CONFLICT(date) DO UPDATE SET lanes = excluded.lanes, at = excluded.at', date, JSON.stringify({ rev, lanes }), now());
      if (announce) {
        const P = Object.fromEntries(this.merged(L).map(p => [p.id, p.name]));
        await this.push(L, 'Lanes are set', lanes.map(l => `Lane ${l.lane}: ${l.pids.map(id => P[id] || id).join(', ')}`).join('\n'), 'bowling');
      }
    }
  }
  // Spread the Yes list evenly over the night's lanes (league.laneDraw.count, default 4), random order = bowling order.
  // On team nights each lane gets a mix of every team. Real lane numbers: laneDraw.numbers["<date>"] = [17, 18, …].
  drawLanes(L, date) {
    const { hidden } = this.admin(L);
    const pidOf = Object.fromEntries(this.all().filter(a => !hidden.has(a.ukey)).map(a => [a.ukey, a.player_id]));
    const pool = this.withGuests(L, date, this.sql.exec('SELECT ukey FROM attendance WHERE date = ? AND going = 1 ORDER BY at', date).toArray().map(r => pidOf[r.ukey]).filter(Boolean));
    if (!pool.length) return null;
    const cfg = L.laneDraw || {}, nums = cfg.numbers?.[date], per = cfg.nights?.[date] || {};
    const k = Math.max(1, Math.min(Array.isArray(nums) && nums.length ? nums.length : (per.count || cfg.count || 4), Math.ceil(pool.length / 2)));
    const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const drawn = this.sql.exec('SELECT teams FROM teamdraws WHERE date = ?', date).toArray()[0];
    const teams = drawn ? this.swapTeams(L, date, JSON.parse(drawn.teams)) : null;
    let order;
    if (teams) {   // deal each team round the lanes so every lane has both colors
      const inTeam = new Set(teams.flatMap(t => t.pids));
      order = shuffle(teams.map(t => shuffle([...t.pids]))).flat().concat(shuffle(pool.filter(p => !inTeam.has(p))));
    } else order = shuffle([...pool]);
    const lanes = Array.from({ length: k }, () => []);
    order.forEach((p, i) => lanes[i % k].push(p));
    const labels = Array.isArray(nums) && nums.length ? nums : Array.from({ length: k }, (_, i) => i + 1);
    return shuffle(lanes).map((pids, i) => ({ lane: labels[i], pids: shuffle(pids) })).sort((a, b) => a.lane - b.lane);
  }
  // Guests with no account (teamNights[date].guests = [pid, …], each a players[] entry in league.json) join that
  // night's queue, team draw and lane draw as if they'd said Yes (Nick, Nov 25 2026).
  // Any night, team night or not: nightGuests["<date>"] = [pid, …] (Nick, Dec 2 2026).
  nightGuests(L, date) { const g = [...(L.teamNights?.[date]?.guests || []), ...(L.nightGuests?.[date] || [])]; return [...new Set(g.filter(x => typeof x === 'string'))]; }
  withGuests(L, date, pool) { const out = this.outOfRI(L); return [...new Set([...pool, ...this.nightGuests(L, date)])].filter(pid => !out.has(pid)); }
  // teamNights[date].avgs keys can be a pid, an account username, a display/scoresheet name, an alias or a first name.
  drawAvgs(L, date, pool) {
    const want = L.teamNights?.[date]?.avgs || {}, out = {};
    if (!Object.keys(want).length) return out;
    const low = x => String(x || '').trim().toLowerCase();
    const roster = Object.fromEntries(this.merged(L).map(p => [p.id, p]));
    for (const pid of pool) {
      const p = roster[pid] || {};
      const names = [pid, p.account, p.name, p.sheetName, ...(p.aliases || [])].map(low).filter(Boolean);
      const firsts = names.map(n => n.split(/\s+/)[0]);
      for (const [k, v] of Object.entries(want)) {
        const key = low(k);   // "Liam Curran" matches by full name or first name ("liam"); "Adam" by first name
        if (Number.isFinite(+v) && (names.includes(key) || firsts.includes(key.split(/\s+/)[0]))) { out[pid] = +v; break; }
      }
    }
    return out;
  }

  // Even teams from the queue: thousands of random splits, keep the most even ones (team average of
  // each bowler's average), then pick one of those at random. New bowlers count as the league average.
  drawTeams(L, date) {
    const { hidden } = this.admin(L);
    const pidOf = Object.fromEntries(this.all().filter(a => !hidden.has(a.ukey)).map(a => [a.ukey, a.player_id]));
    const pool = this.withGuests(L, date, this.sql.exec('SELECT ukey FROM attendance WHERE date = ? AND going = 1 ORDER BY at', date).toArray().map(r => pidOf[r.ukey]).filter(Boolean));
    const n = pool.length; if (n < 2) return null;
    const cfg = L.teamNights[date] || {};
    let k = Number.isInteger(cfg.teams) ? cfg.teams : n >= 12 ? 4 : n >= 6 ? 3 : 2;
    k = Math.max(2, Math.min(k, Math.floor(n / 2)));
    const games = {}, win = L.league?.handicap?.games || 0;
    for (const e of [...(L.events || [])].filter(e => e.status === 'completed' && e.date < date && e.scores).sort((a, b) => a.date.localeCompare(b.date)))
      for (const [pid, arr] of Object.entries(e.scores)) (games[pid] ??= []).push(...arr.filter(Number.isFinite));
    const avgOf = pid => { const g = games[pid]; if (!g?.length) return null; const r = win ? g.slice(-win) : g; return r.reduce((a, b) => a + b, 0) / r.length; };
    // Bowlers with no league games go at the league average (every scratch game so far) (Nick, Nov 25 2026).
    const every = Object.values(games).flat();
    const fill = every.length ? every.reduce((a, b) => a + b, 0) / every.length : 115;
    // Self-reported averages for the draw: teamNights[date].avgs = { "<pid, username, name or first name>": avg } (Nick, Nov 25 2026)
    const given = this.drawAvgs(L, date, pool);
    const avg = Object.fromEntries(pool.map(p => [p, given[p] ?? avgOf(p) ?? fill]));
    const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // Couples together when possible (Nick, Nov 25 2026): league.teamPairs = [[a, b, weight?], …]. Not required —
    // a split only wins on couples if its teams are still within PAIR_SLACK pins of the most even split.
    const PAIR_SLACK = 5, inPool = new Set(pool);
    const pairs = (Array.isArray(L.teamPairs) ? L.teamPairs : []).filter(x => Array.isArray(x) && inPool.has(x[0]) && inPool.has(x[1]) && x[0] !== x[1]);
    const taken = new Set(), units = [];
    for (const [a, b] of pairs) if (!taken.has(a) && !taken.has(b)) { taken.add(a); taken.add(b); units.push([a, b]); }
    pool.filter(p => !taken.has(p)).forEach(p => units.push([p]));
    const sizes = Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
    const together = split => pairs.reduce((a, [x, y, w]) => a + (split.some(t => t.includes(x) && t.includes(y)) ? (+w || 1) : 0), 0);
    const tries = [];
    const add = split => { const means = split.map(s => s.reduce((a, p) => a + avg[p], 0) / s.length); tries.push({ split, spread: Math.max(...means) - Math.min(...means), pairs: together(split) }); };
    for (let t = 0; t < 4000; t++) {
      const order = shuffle([...pool]), split = Array.from({ length: k }, () => []);
      order.forEach((p, i) => split[i % k].push(p));
      add(split);
    }
    // plus splits built couple-first, so keeping couples together actually gets tried
    if (pairs.length) for (let t = 0; t < 4000; t++) {
      const split = Array.from({ length: k }, () => []), room = [...sizes];
      let ok = true;
      for (const u of shuffle(units.map(u => [...u])).sort((a, b) => b.length - a.length)) {
        const fits = room.map((r, i) => r >= u.length ? i : -1).filter(i => i >= 0);
        if (!fits.length) { ok = false; break; }
        const i = fits[rnd(fits.length)]; split[i].push(...u); room[i] -= u.length;
      }
      if (ok) add(split);
    }
    const best = Math.min(...tries.map(t => t.spread));
    const fair = tries.filter(t => t.spread <= best + PAIR_SLACK);
    const most = Math.max(...fair.map(t => t.pairs));
    const keep = fair.filter(t => t.pairs === most), keepBest = Math.min(...keep.map(t => t.spread));
    const close = keep.filter(t => t.spread <= keepBest + 2);
    const pick = close[rnd(close.length)].split;
    // Fixed team names for the night (Nick, Oct 28 2026: Team Red vs Team Blue), else random cereal names
    const names = Array.isArray(cfg.names) && cfg.names.length >= k ? cfg.names : shuffle([...TEAM_NAMES]);
    return pick.map((pids, i) => ({ name: names[i % names.length], pids }));
  }

  // Photo-only uploads (Nick, Nov 4 2026): the uploader's drawn lane that night (0 = no draw / not on one)
  myLane(L, date, pid) {
    const row = this.sql.exec('SELECT lanes FROM lanedraws WHERE date = ?', date).toArray()[0]; if (!row) return 0;
    const g = (laneRow(row.lanes).lanes || []).find(g => g.pids.includes(pid));
    return g && Number.isInteger(+g.lane) ? +g.lane : 0;
  }
  // Game for a new photo: a photo of the same lane (or, with no lane, from the same person) in the last 6 minutes is
  // probably the same game; otherwise the next game after the last one sent. The AI's header-color read can fix it.
  nextGame(date, lane, ukey) {
    const rows = lane
      ? this.sql.exec("SELECT game, created_at FROM sheets WHERE date = ? AND lane = ? AND status IN ('pending','approved','duplicate') ORDER BY created_at DESC", date, lane).toArray()
      : this.sql.exec("SELECT game, created_at FROM sheets WHERE date = ? AND ukey = ? AND status IN ('pending','approved','duplicate') ORDER BY created_at DESC", date, ukey).toArray();
    if (!rows.length) return 1;
    if (rows[0].created_at > now() - 6 * 6e4) return rows[0].game;
    return Math.min(3, Math.max(...rows.map(r => r.game)) + 1);
  }
  // Which of these bowlers already have a different live score for that game: the sign a photo is filed under the wrong game
  // (Dec 16 2026: Curran's yellow game 2 was read as green and replaced game 1). Most of the lane differing = wrong game.
  wrongGame(L, date, game, sc, skip) {
    const live = liveRows(L.liveAdd, this.liveScores(L, date)).filter(x => x.date === date && +x.game === +game && x.sheet !== skip);
    const ids = Object.keys(sc), off = ids.filter(p => live.some(x => x.pid === p && +x.score !== +sc[p]));
    return off.length && off.length * 2 > ids.length ? off.map(p => ({ pid: p, score: live.find(x => x.pid === p).score })) : null;
  }
  // Workers AI reads the screen (Nick, Nov 4 2026): names, totals and the header color (green 1, yellow 2, red 3).
  // Only a suggestion: it fills Nick's score boxes, and nothing goes live until he confirms.
  async readSheet(id, buf, L, date, guess) {
    if (!this.env.AI) return null;
    let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
    const image = 'data:image/jpeg;base64,' + btoa(bin);
    const ask = 'This is a photo of one bowling scoring screen. Each row is one bowler: their name on the left, 10 frames with running totals, and their final score in big digits on the far right under "Total". The top bar is green, yellow or red (lime or yellow-green counts as yellow; green is a pure grass green). The bottom of the screen says "Team" and a number. Ignore any other screen cut off at the edge of the photo. Copy names exactly as shown. Reply with JSON only, exactly this shape: {"header":"green|yellow|red","team":12,"bowlers":[{"name":"NAME AS SHOWN","total":123}]}';
    // Several readers, best first; the next one gets a turn when one is down or answers nonsense. Some answer with text, some with an object.
    const LLAMA = '@cf/meta/llama-3.2-11b-vision-instruct', parts = [{ type: 'text', text: ask }, { type: 'image_url', image_url: { url: image } }];
    const parse = out => { let v = out?.response ?? out?.result ?? out?.choices?.[0]?.message?.content ?? out; if (v && typeof v === 'object' && Array.isArray(v.bowlers)) return v; v = typeof v === 'string' ? v : JSON.stringify(v ?? ''); try { const o = JSON.parse(v.slice(v.indexOf('{'), v.lastIndexOf('}') + 1)); return Array.isArray(o.bowlers) ? o : null; } catch { return null; } };
    let j = null, by = null; const tried = [];
    for (const M of ['@cf/meta/llama-4-scout-17b-16e-instruct', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/google/gemma-3-12b-it', LLAMA]) {
      const run = () => Promise.race([this.env.AI.run(M, { messages: [{ role: 'user', content: M === LLAMA ? ask : parts }], ...(M === LLAMA && { image }), max_tokens: 500, temperature: 0 }), new Promise((_, no) => setTimeout(() => no(new Error('took too long')), 25e3))]);
      try {
        let out; try { out = await run(); } catch (e) { if (M !== LLAMA || !/agree|license/i.test(String(e?.message || e))) throw e; await this.env.AI.run(M, { prompt: 'agree' }).catch(() => {}); out = await run(); }
        const o = parse(out); if (o?.bowlers.some(b => b?.name && Number.isInteger(+b.total) && +b.total <= 300)) { j = o; by = M; break; }
        tried.push(`${M}: ${JSON.stringify(out?.response ?? out ?? null).slice(0, 160)}`);
      } catch (e) { tried.push(`${M}: ${String(e?.message || e).slice(0, 160)}`); }
    }
    // Match on the name on the screen only, never on who was drawn on the lane (Nick, Dec 16 2026): lane-names.js.
    // It also remembers how Nick posted each screen name before, so a name he fixes once is right from then on.
    const lane = Number.isInteger(+j?.team) && +j.team >= 1 && +j.team <= (L.scoresheets?.lanes || 24) ? +j.team : null; // "Team 21" at the bottom is the lane
    const row0 = this.sql.exec('SELECT lane, game, created_at FROM sheets WHERE id = ?', id).toArray()[0] || {};
    const seen = (Array.isArray(j?.bowlers) ? j.bowlers : []).slice(0, 8).map(b => ({ name: String(b.name || '').slice(0, 24), total: b.total != null && b.total !== '' && Number.isInteger(+b.total) && +b.total >= 0 && +b.total <= 300 ? +b.total : null }));
    const rows = this.matchScreen(L, date, lane || row0.lane, seen);
    let game = { green: 1, yellow: 2, red: 3 }[String(j?.header || '').toLowerCase().trim()] || null;
    const sc = Object.fromEntries(rows.filter(x => x.pid && x.total != null).map(x => [x.pid, x.total]));
    if (rows.length) {
      // Check it against tonight's other photos, including ones Nick hasn't approved yet
      const others = this.sql.exec("SELECT game, created_at, read FROM sheets WHERE date = ? AND id != ? AND test = 0 AND status IN ('pending','approved') AND read IS NOT NULL", date, id).toArray().map(o => ({ game: o.game, at: o.created_at, rows: JSON.parse(o.read).rows || [] }));
      game = settleGame(game || row0.game || 1, rows, others, row0.created_at || now());
    }
    while (game && game < 3 && this.wrongGame(L, date, game, sc, id)) game++; // these bowlers already have that game, so it's a later one
    const rd = { game, lane, rows, at: now(), v: READ_V, by, ...(tried.length && { tried }), ...(j ? {} : { error: 'unreadable' }) };
    this.sql.exec('UPDATE sheets SET read = ? WHERE id = ?', JSON.stringify(rd), id);
    if (game) this.sql.exec("UPDATE sheets SET game = ? WHERE id = ? AND status = 'pending'", game, id);
    if (lane) this.sql.exec("UPDATE sheets SET lane = ? WHERE id = ? AND status = 'pending'", lane, id);
    return rd;
  }
  // Names on a screen -> bowlers, with everything known right now: who's checked in and what Nick approved before
  matchScreen(L, date, lane, seen) {
    const learned = learnNames(this.sql.exec("SELECT date, lane, read, scores FROM sheets WHERE test = 0 AND status = 'approved' AND read IS NOT NULL ORDER BY COALESCE(decided_at, created_at), id").toArray().map(r => ({ date: r.date, lane: r.lane, read: JSON.parse(r.read), scores: JSON.parse(r.scores || '{}') })));
    const yes = new Set(this.withGuests(L, date, this.sql.exec('SELECT a.player_id AS pid FROM attendance t JOIN accounts a ON a.ukey = t.ukey WHERE t.date = ? AND t.going = 1', date).toArray().map(r => r.pid)));
    // Names Nick settled in chat: liveAdd rows carry what the screen said in `as` (Dec 30 2026: ZACK on lane 1 = Bob Ross, not ZB)
    for (const r of L.liveAdd || []) if (r.as) learned.push({ name: norm(r.as), pid: r.pid, date: r.date, lane: r.lane });
    return matchNames(seen, { people: this.merged(L).filter(p => p.active !== false), yes, learned, date, lane });
  }
  // A photo still waiting gets its names matched again, so fixing a name in game 1 also fixes the game 2 photo behind it
  freshRead(L, x) {
    const rd = JSON.parse(x.read);
    if (x.status === 'pending' && rd.rows?.length) try { rd.rows = this.matchScreen(L, x.date, x.lane, rd.rows.map(r => ({ name: r.name, total: r.total }))); } catch (e) { console.error('rematch failed', e); }
    return rd;
  }
  // Who's probably on this lane (Nick, Oct 28 2026), from the night's lane draw: the drawn group that has
  // most of the tagged bowlers; else the real lane number (laneDraw.numbers); else the uploader's group;
  // else the lane's rank among the lane numbers uploaded that night (lowest = first drawn lane).
  guessLane(L, date, lane, pids = [], uploader = null) {
    const row = this.sql.exec('SELECT lanes FROM lanedraws WHERE date = ?', date).toArray()[0]; if (!row) return null;
    const groups = laneRow(row.lanes).lanes; if (!groups?.length) return null;
    const pick = (g, how) => g ? { lane: g.lane, pids: g.pids, how } : null;
    if (pids.length) {
      const best = groups.map(g => ({ g, n: g.pids.filter(p => pids.includes(p)).length })).sort((a, b) => b.n - a.n)[0];
      if (best.n) return pick(best.g, 'tagged bowlers');
    }
    const nums = L.laneDraw?.numbers?.[date];
    if (Array.isArray(nums) && nums.includes(lane)) return pick(groups.find(g => g.lane === lane), 'lane number');
    if (uploader) { const g = groups.find(g => g.pids.includes(uploader)); if (g) return pick(g, 'who sent it'); }
    const seen = [...new Set(this.sql.exec("SELECT DISTINCT lane FROM sheets WHERE date = ? AND status IN ('pending','approved')", date).toArray().map(r => r.lane).concat(lane))].sort((a, b) => a - b);
    return pick(groups[seen.indexOf(lane)], 'lane order');
  }
  // Trades after the draw (Nick, Oct 28 2026): teamNights[date].swap = [["fontes", "liam"]] swaps two bowlers' teams.
  swapTeams(L, date, teams) {
    const sw = L.teamNights?.[date]?.swap || [], add = Object.entries(L.teamNights?.[date]?.add || {}); if (!teams || (!sw.length && !add.length)) return teams;
    const out = teams.map(t => ({ ...t, pids: [...t.pids] }));
    // Walk-ins Nick adds after the draw (Dec 16 2026): teamNights[date].add = {"<pid>": "Team Blue"}
    for (const [pid, name] of add) { const t = out.find(x => x.name === name); if (t && !out.some(x => x.pids.includes(pid))) t.pids.push(pid); }
    for (const [a, b] of sw) {
      const ta = out.find(t => t.pids.includes(a)), tb = out.find(t => t.pids.includes(b));
      if (!ta || !tb || ta === tb) continue;
      ta.pids[ta.pids.indexOf(a)] = b; tb.pids[tb.pids.indexOf(b)] = a;
    }
    return out;
  }
  lockAt(L, date) { const lg = L.league || {}; return zonedMs(date, lg.startTime || '19:15', lg.timezone); }
  // Teams get drawn before first ball so everyone's set up by then (Nick, Oct 28 2026: draw 7:05, bowl 7:15).
  // The team queue (attendance) closes at the draw on team nights.
  drawAt(L, date) { const lg = L.league || {}; return zonedMs(date, L.teamNights?.[date]?.drawTime || lg.teamDrawTime || lg.startTime || '19:15', lg.timezone); }

  games(L, me) {
    const { hidden } = this.admin(L);
    const pidOf = Object.fromEntries(this.all().map(a => [a.ukey, a.player_id]));
    const live = ukey => !hidden.has(ukey) && pidOf[ukey];
    const nights = {};
    for (const r of this.sql.exec('SELECT date, ukey, k, v FROM picks ORDER BY date').toArray()) {
      if (!live(r.ukey)) continue;
      const n = nights[r.date] ??= { lockAt: this.lockAt(L, r.date), counts: {}, byPlayer: {}, mine: {} };
      ((n.counts[r.k] ??= {})[r.v] = ((n.counts[r.k] ?? {})[r.v] || 0) + 1);
      if (now() >= n.lockAt) (n.byPlayer[pidOf[r.ukey]] ??= {})[r.k] = r.v;
      if (me && r.ukey === me.ukey) n.mine[r.k] = r.v;
    }
    for (const n of Object.values(nights)) if (now() < n.lockAt) delete n.byPlayer;
    const callouts = this.sql.exec('SELECT id, date, from_ukey, to_pid, msg, created_at FROM callouts ORDER BY created_at').toArray()
      .filter(c => live(c.from_ukey)).map(c => ({ id: c.id, date: c.date, from: pidOf[c.from_ukey], to: c.to_pid, msg: c.msg, at: c.created_at }));
    const bets = this.sql.exec('SELECT id, date, from_ukey, to_pid, stakes, amount, status, created_at, answered_at, paid_at, got_at FROM bets ORDER BY created_at').toArray()
      .filter(b => live(b.from_ukey)).map(b => ({ id: b.id, date: b.date, from: pidOf[b.from_ukey], to: b.to_pid, stakes: b.stakes, amount: L.betcha?.amounts?.[b.id] ?? (b.amount || 0), status: b.status, at: b.created_at, answeredAt: b.answered_at || null, paidAt: b.paid_at || null, gotAt: b.got_at || null }));
    const hiddenPosts = new Set((L.talk?.hidden || []).map(Number));
    const posts = this.postList(L, 0, pidOf, live, hiddenPosts);
    const seenAt = me ? (this.sql.exec('SELECT at FROM seen WHERE ukey = ?', me.ukey).toArray()[0]?.at || 0) : 0;
    const attendance = {}, outRI = this.outOfRI(L);
    for (const r of this.sql.exec('SELECT date, ukey, going, at, late FROM attendance ORDER BY at').toArray()) {
      if (!live(r.ukey) || outRI.has(pidOf[r.ukey])) continue;
      const a = attendance[r.date] ??= { lockAt: L.teamNights?.[r.date] ? this.drawAt(L, r.date) : this.lockAt(L, r.date), drawAt: L.teamNights?.[r.date] ? this.drawAt(L, r.date) : null, yes: [], no: [], mine: null };
      a[r.going ? 'yes' : 'no'].push({ pid: pidOf[r.ukey], at: r.at, ...(r.going && r.late && { late: true }) });
      if (me && r.ukey === me.ukey) a.mine = !!r.going;
    }
    for (const date of new Set([...Object.keys(L.teamNights || {}), ...Object.keys(L.nightGuests || {})])) for (const pid of this.nightGuests(L, date)) {
      const tn = !!L.teamNights?.[date];
      const a = attendance[date] ??= { lockAt: tn ? this.drawAt(L, date) : this.lockAt(L, date), drawAt: tn ? this.drawAt(L, date) : null, yes: [], no: [], mine: null };
      if (!a.yes.some(y => y.pid === pid)) a.yes.push({ pid, at: 0, guest: true });
    }
    const teams = Object.fromEntries(this.sql.exec('SELECT date, teams, at FROM teamdraws').toArray().map(r => [r.date, { teams: this.swapTeams(L, r.date, JSON.parse(r.teams)), at: r.at }]));
    const lanes = Object.fromEntries(this.sql.exec('SELECT date, lanes, at FROM lanedraws').toArray().map(r => [r.date, { lanes: laneRow(r.lanes).lanes, at: r.at }]));
    let poll = null;
    if (L.poll?.id) {
      const types = Object.fromEntries((L.poll.questions || []).map(q => [q.id, q.type]));
      poll = { id: L.poll.id, voters: 0, counts: {}, texts: {}, mine: null };
      const who = new Set();
      for (const r of this.sql.exec('SELECT ukey, qid, v, at FROM poll_votes WHERE poll = ? ORDER BY at DESC', L.poll.id).toArray()) {
        if (!live(r.ukey) || !types[r.qid]) continue;
        who.add(r.ukey);
        if (types[r.qid] === 'text') (poll.texts[r.qid] ??= []).push({ msg: r.v, at: r.at });
        else (poll.counts[r.qid] ??= {})[r.v] = ((poll.counts[r.qid] || {})[r.v] || 0) + 1;
        if (me && r.ukey === me.ukey) {
          const m = poll.mine ??= {};
          if (types[r.qid] === 'many') (m[r.qid] ??= []).push(r.v); else m[r.qid] = r.v;
        }
      }
      poll.voters = who.size;
    }
    const boss = me && me.player_id === L.league?.commissioner;
    const liveScores = this.liveScores(L, nyDate(now() - 14 * 864e5));
    const sheets = this.sql.exec('SELECT id, date, lane, game, pids, scores, ukey, status, test, created_at, decided_at, read FROM sheets ORDER BY date DESC, lane, game, created_at DESC LIMIT 400').toArray()
      .filter(x => x.test ? boss : (x.status === 'approved' || (me && (boss || x.ukey === me.ukey))))
      .filter(x => boss || x.status !== 'rejected' || (x.decided_at > now() - 7 * 864e5))
      .map(x => ({ id: x.id, date: x.date, lane: x.lane, game: x.game, pids: JSON.parse(x.pids), scores: JSON.parse(x.scores || '{}'), from: pidOf[x.ukey] || null, status: x.status, test: !!x.test, at: x.created_at, decidedAt: x.decided_at || null, mine: !!me && x.ukey === me.ukey, read: boss && x.read ? this.freshRead(L, x) : null, guess: boss && (x.status === 'pending' || x.status === 'approved') ? this.guessLane(L, x.date, x.lane, JSON.parse(x.pids), pidOf[x.ukey]) : null }));
    const likes = {}, comments = {};
    for (const r of this.sql.exec('SELECT kind, item, ukey FROM likes ORDER BY at').toArray()) {
      if (!live(r.ukey)) continue;
      const l = likes[`${r.kind}:${r.item}`] ??= { n: 0, who: [], mine: false };
      l.n++; l.who.push(pidOf[r.ukey]); if (me && r.ukey === me.ukey) l.mine = true;
    }
    const dislikes = {};
    for (const r of this.sql.exec('SELECT kind, item, ukey FROM dislikes ORDER BY at').toArray()) {
      if (!live(r.ukey)) continue;
      const l = dislikes[`${r.kind}:${r.item}`] ??= { n: 0, who: [], mine: false };
      l.n++; l.who.push(pidOf[r.ukey]); if (me && r.ukey === me.ukey) l.mine = true;
    }
    const hiddenComments = new Set((L.talk?.hiddenComments || []).map(Number));
    for (const r of this.sql.exec('SELECT id, kind, item, ukey, msg, at FROM comments ORDER BY at').toArray())
      if (live(r.ukey) && !hiddenComments.has(r.id)) (comments[`${r.kind}:${r.item}`] ??= []).push({ id: r.id, from: pidOf[r.ukey], msg: r.msg, at: r.at });
    const myIdeas = me ? this.sql.exec('SELECT id, msg, at, status, reply, upd_at FROM ideas WHERE ukey = ? ORDER BY at DESC LIMIT 50', me.ukey).toArray() : [];
    // Who's in is public; open invites show only to the founder and the bowler who was asked
    const hiddenCliques = new Set((L.cliques?.hidden || []).map(Number));
    const crew = this.sql.exec('SELECT clique, ukey, status, at FROM clique_members ORDER BY at').toArray().filter(r => live(r.ukey));
    const cliques = this.sql.exec('SELECT id, ukey, name, icon, motto, rules, at FROM cliques ORDER BY at').toArray()
      .filter(c => live(c.ukey) && !hiddenCliques.has(c.id)).map(c => {
        const rows = crew.filter(r => r.clique === c.id), of = s => rows.filter(r => r.status === s).map(r => pidOf[r.ukey]);
        const ask = me && rows.find(r => r.ukey === me.ukey && r.status === 'invited');
        return { id: c.id, founder: pidOf[c.ukey], name: c.name, icon: c.icon, motto: c.motto, rules: c.rules ? JSON.parse(c.rules) : null, at: c.at, members: of('in'), out: [...of('out'), ...(c.rules ? of('no') : [])],
          ...(me && c.ukey === me.ukey && { invited: of('invited'), kicked: of('out') }), ...(me && rows.some(r => r.ukey === me.ukey && r.status === 'no') && { passed: true }), ...(ask && { invitedAt: ask.at }) };
      });
    return { now: now(), scoresRev: L.scoresRev, cliques, myIdeas, picks: nights, callouts, bets, posts, seenAt, attendance, teams, lanes, poll, sheets, live: liveScores, likes, dislikes, comments };
  }

  async verify(a, secret) { return timingSafeEqual(await hashSecret(secret, a.salt), a.hash); }

  photo(pid) {
    const r = this.sql.exec('SELECT photo FROM accounts WHERE player_id = ? AND photo IS NOT NULL', pid).toArray()[0];
    if (!r) return new Response('Not found', { status: 404 });
    return new Response(r.photo, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
  }

  async signup(request, url) {
    const body = await request.json().catch(() => ({}));
    const { username, method, secret, claim, league } = body;
    let err = checkUsername(username) || checkSecret(method, String(secret || ''));
    if (err) return fail(400, err);
    const ukey = keyOf(username);
    if (this.account(ukey)) return fail(409, 'That username is taken.');
    const L = await this.league(url.origin);
    if (this.admin(L).hidden.has(ukey)) return fail(409, 'That username is taken.');

    const ip = request.headers.get('cf-connecting-ip') || 'local';
    this.sql.exec('DELETE FROM signups WHERE at < ?', now() - 3600e3);
    if (this.sql.exec('SELECT COUNT(*) AS n FROM signups WHERE ip = ?', ip).one().n >= SIGNUPS_PER_IP_HOUR) return fail(429, 'Too many new accounts from here. Try again in an hour.');

    const taken = new Set(this.all().map(a => a.player_id));
    let pid;
    if (claim) {
      if (!(L.players || []).some(p => p.id === claim)) return fail(404, 'That bowler isn’t on the scoresheet.');
      if (taken.has(claim)) return fail(409, 'Someone already claimed that bowler.');
      pid = claim;
    } else {
      const used = new Set([...taken, ...(L.players || []).map(p => p.id)]);
      const base = slug(username); pid = base;
      for (let i = 2; used.has(pid); i++) pid = `${base}-${i}`;
    }
    const salt = randHex(16), t = now();
    const profile = cleanProfile({ name: claim ? (L.players.find(p => p.id === claim).name) : username.trim(), league }); // league: 'clt' = North Carolina, anything else = Rhode Island
    this.sql.exec('INSERT INTO accounts (ukey, username, player_id, method, salt, hash, cred_set_at, created_at, profile) VALUES (?,?,?,?,?,?,?,?,?)',
      ukey, username.trim(), pid, method, salt, await hashSecret(String(secret), salt), t, t, JSON.stringify(profile));
    this.sql.exec('INSERT INTO signups (ip, at) VALUES (?, ?)', ip, t);
    const cookie = await this.startSession(ukey, url.protocol === 'https:');
    return json(this.publicMe(this.account(ukey)), 201, { 'set-cookie': cookie });
  }

  async login(request, url) {
    const { username, secret, method: newMethod } = await request.json().catch(() => ({}));
    const a = this.account(keyOf(username || ''));
    if (!a) return fail(404, 'No account with that username.');
    const L = await this.league(url.origin);
    const { hidden, resets } = this.admin(L);
    if (hidden.has(a.ukey)) return fail(403, 'This account was removed. Talk to Nick.');

    // Nick reset this login: whatever they enter now becomes the new code or pattern.
    const reset = resets[a.ukey];
    if (reset && Date.parse(reset + 'T00:00:00-05:00') > a.cred_set_at) {
      const m = newMethod || a.method;
      const err = checkSecret(m, String(secret || '')); if (err) return fail(400, err);
      const salt = randHex(16);
      this.sql.exec('UPDATE accounts SET method = ?, salt = ?, hash = ?, cred_set_at = ?, fails = 0, lockouts = 0, locked_until = 0 WHERE ukey = ?', m, salt, await hashSecret(String(secret), salt), now(), a.ukey);
      const cookie = await this.startSession(a.ukey, url.protocol === 'https:');
      return json({ ...this.publicMe(this.account(a.ukey)), reset: true }, 200, { 'set-cookie': cookie });
    }

    if (a.locked_until > now()) return fail(429, `Too many wrong tries. Try again in ${Math.ceil((a.locked_until - now()) / 60000)} min, or ask Nick to reset it.`);
    if (!(await this.verify(a, String(secret || '')))) {
      const fails = a.fails + 1;
      if (fails >= MAX_FAILS) {
        const until = now() + Math.min(LOCK_MINUTES * 2 ** a.lockouts, LOCK_MAX_MINUTES) * 60e3;
        this.sql.exec('UPDATE accounts SET fails = 0, lockouts = lockouts + 1, locked_until = ? WHERE ukey = ?', until, a.ukey);
        return fail(429, `Too many wrong tries. Locked for ${Math.round((until - now()) / 60000)} min.`);
      }
      this.sql.exec('UPDATE accounts SET fails = ? WHERE ukey = ?', fails, a.ukey);
      return fail(403, `That’s not it. ${MAX_FAILS - fails} ${MAX_FAILS - fails === 1 ? 'try' : 'tries'} left.`);
    }
    this.sql.exec('UPDATE accounts SET fails = 0, lockouts = 0, locked_until = 0 WHERE ukey = ?', a.ukey);
    const cookie = await this.startSession(a.ukey, url.protocol === 'https:');
    return json(this.publicMe(this.account(a.ukey)), 200, { 'set-cookie': cookie });
  }
}
