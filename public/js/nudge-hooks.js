// "Add your photo" card lines (Nick, Dec 21 2026). One per visit, in turn. Shared with worker.js, which tells Nick which one worked.
// text(x): x = { avg, teamNight }. Return '' to skip a line that doesn't fit this bowler right now.
export const HOOKS = [
  { key: 'hallway', label: 'picture in the hallway', text: () => 'They can’t hang your picture in the hallway if you don’t have one.' },
  { key: 'cops', label: 'hiding from the cops', text: () => 'No profile picture? What are you, hiding from the cops or something?' },
  { key: 'bag', label: 'paper bag option', text: () => 'We have a paper bag option if you’re camera shy.' },
  { key: 'average', label: 'the paper bag’s average', text: x => x.avg ? `Right now you’re a paper bag. The paper bag is averaging ${x.avg}.` : '' },
  { key: 'draw', label: 'team draw', text: x => x.teamNight ? 'The team draw is coming up. You’ll be played by a paper bag.' : '' },
  { key: 'mom', label: 'your mom checked the site', text: () => 'Your mom checked the site. She couldn’t find you.' },
];
export const hookLabel = key => HOOKS.find(h => h.key === key)?.label || '';
// The nth visit's line, passing over any that don't apply
export function pickHook(n, x) { const fit = HOOKS.map(h => ({ key: h.key, text: h.text(x) })).filter(h => h.text); return fit[n % fit.length]; }
