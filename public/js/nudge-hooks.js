// "Add your photo" card lines (Nick, Dec 21 2026). One per visit, in turn. Shared with worker.js, which tells Nick which one worked.
// text(x): x = { avg, teamNight }. Return '' to skip a line that doesn't fit this bowler right now.
export const HOOKS = [
  { key: 'hallway', label: 'picture in the hallway', text: () => 'They can’t hang your picture in the hallway if you don’t have one.' },
  { key: 'cops', label: 'hiding from the cops', text: () => 'No profile picture? What are you, hiding from the cops or something?' },
  { key: 'bag', label: 'paper bag option', text: () => 'We have a paper bag option if you’re camera shy.' },
  { key: 'average', label: 'the silhouette’s average', text: x => x.avg ? `Right now you’re a blank silhouette. The silhouette is averaging ${x.avg}.` : '' },
  { key: 'draw', label: 'team draw', text: x => x.teamNight ? 'The team draw is coming up. You’ll be played by your initials.' : '' },
  { key: 'mom', label: 'your mom checked the site', text: () => 'Your mom checked the site. She couldn’t find you.' },
];
// Same card for a bowler with a photo but no title, then no emblem (Nick, Dec 21 2026). x = { n } = how many they've unlocked.
const s = n => n === 1 ? '' : 's';
export const TITLE_HOOKS = [
  { key: 'tCount', label: 'titles unlocked, wearing none', text: x => `You’ve unlocked ${x.n} title${s(x.n)} and you’re wearing none of them.` },
  { key: 'tBoats', label: 'kings and boats have titles', text: () => 'Kings have titles. Boats have titles. You have a first name.' },
  { key: 'tMailroom', label: 'sitting in the mailroom', text: x => x.n === 1 ? 'You earned a title. It’s been sitting in the mailroom.' : 'You earned some titles. They’ve been sitting in the mailroom.' },
  { key: 'tSomeone', label: 'someone who bowls', text: () => 'Right now your official title is “someone who bowls.”' },
];
export const EMBLEM_HOOKS = [
  { key: 'eSpot', label: 'empty spot by your name', text: () => 'There’s an empty spot next to your name. We all see it.' },
  { key: 'eCount', label: 'emblems unlocked, none showing', text: x => `You’ve got ${x.n} emblem${s(x.n)} unlocked and nothing by your name.` },
  { key: 'eSubaru', label: 'even a Subaru has an emblem', text: () => 'Even a Subaru has an emblem.' },
  { key: 'eHard', label: 'make people look at it', text: () => 'You did the hard part. Now make everyone look at it.' },
];
export const hookLabel = key => [...HOOKS, ...TITLE_HOOKS, ...EMBLEM_HOOKS].find(h => h.key === key)?.label || '';
// The nth visit's line, passing over any that don't apply
export function pickHook(n, x, list = HOOKS) { const fit = list.map(h => ({ key: h.key, text: h.text(x) })).filter(h => h.text); return fit[n % fit.length]; }
