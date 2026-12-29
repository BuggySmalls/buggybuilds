// Illustrated title banners (Nick, Dec 17 2026: MW2 calling-card style, the cartoon artist's art, a font that matches each joke).
// Only titles with real art from the artist get one; the rest keep the engraved metal nameplate. The border is the level's metal.
// Banner art is a close-up crop (public/img/titles/) so it isn't the same picture as the emblem (Nick, Dec 17 2026).
// tag = small word in the bottom right corner (Nick, Dec 18 2026: WINNER on Who Do You Think You Are I Am).
// full = the art is the whole banner (Nick, Dec 19 2026: build the title in the joke's world, not a picture on a gradient).
// ink = cream paper banner with dark lettering (for the ink-drawn art). No handwriting fonts, no italics (Nick, Oct 21 2026).
export default {
  turkeyDinner: { img: 'turkey', bg: ['#151827', '#3A4170'], font: '"Black Ops One"' },
  badBreakup: { img: 'parachute', bg: ['#4FC3F7', '#D8F4FF'], font: '"Luckiest Guy"' },
  cowLetIn: { img: 'cow', bg: ['#FF7FB0', '#FFE2EE'], font: '"Lilita One"' },
  diamondHands: { img: 'disco', bg: ['#2B0F4F', '#FF2E93'], font: 'Monoton', glow: '#FFE347' },
  splitPersonality: { img: 'divorced', bg: ['#0E4A55', '#3FA7A0'], font: '"Abril Fatface"' },
  teamCarry: { img: 'lifeboat', bg: ['#F6EEDB', '#D7C49B'], font: '"Alfa Slab One"', ink: true },
  underdog: { img: 'meh', bg: ['#6E5E40', '#C9B98F'], font: '"Bungee Shade"' },
  walkOfShame: { img: 'paperbag', bg: ['#F3EBDA', '#CDBB94'], font: '"Special Elite"', ink: true },
  mercyRule: { img: 'reaper', bg: ['#0D0717', '#40215F'], font: '"Pirata One"', glow: '#B8FF6A' },
  readMeter: { img: 'meter', bg: ['#FF7A1A', '#FFD23F'], font: '"Press Start 2P"', small: true },
  rollerCoaster: { img: 'neckbrace', bg: ['#1F4FD6', '#8FD3FF'], font: '"Press Start 2P"', small: true },
  byOnePin: { img: 'whoami', bg: ['#0B0D0C', '#0E6B45'], font: '"Bowlby One SC"', tag: 'WINNER' },
  golfScore: { full: 'golfscore-bg.jpg', bg: ['#0B4D28', '#06301A'], font: '"Abril Fatface"', cls: 'golf' },
  firstResponder: { full: 'firstresponder.jpg', bg: ['#C8101A', '#8E0008'], font: 'Anton' },
  holyOne: { full: 'holyone.jpg', bg: ['#FFF4D6', '#E9C46A'], font: 'Cinzel', cls: 'holy' },  // Nick, Dec 21 2026: heavenly, white/gold, clouds
  wildNeat: { full: 'wildneat.jpg', bg: ['#EBD8AC', '#C9A45C'], font: 'Rye', cls: 'whiskey' },
  gutterLane: { full: 'gutterlane.jpg', bg: ['#E07C38', '#9C4216'], font: 'Cinzel', cls: 'greek' },
  haircut: { full: 'haircut.jpg', bg: ['#234F96', '#081A40'], font: '"Alfa Slab One"', cls: 'barber' },
  nineLives: { full: 'ninelives.jpg', bg: ['#F1E6CC', '#1F3A68'], font: '"Zen Antique"', cls: 'ukiyo' },  // Dec 22 2026: woodblock print, the cat already left
  poolParty: { full: 'poolparty.jpg', bg: ['#4FC0D8', '#2F6FC4'], font: '"DM Serif Display"', cls: 'pool' },  // Dec 23 2026: watercolor, looking down into the kiddie pool
  couchNight: { full: 'couchnight.jpg', bg: ['#101010', '#3A3A3A'], font: 'Limelight', cls: 'couch', tag: '3:12 AM' },  // Dec 23 2026: color bars, what's on the TV after the station signs off
  triplets: { full: 'triplets.jpg', bg: ['#B7BCAE', '#8E9386'], font: 'Oswald', cls: 'lineup' },  // Dec 23 2026: police lineup, height chart in inches, pins 1 2 3 pointing
  goldenChute: { full: 'goldenchute.jpg', bg: ['#0E1433', '#B3546A'], font: '"Bodoni Moda"', cls: 'chute' },  // Dec 23 2026: dusk skyline, a gold canopy drifting down (Blender)
  luggage: { full: 'luggage.jpg', bg: ['#2A2C31', '#6B6E74'], font: '"Barlow Condensed"', cls: 'carousel' },  // Dec 23 2026: baggage claim carousel, the pin-suitcase riding the belt
  honestWork: { full: 'honestwork.jpg', bg: ['#E9D6A8', '#C9AE78'], font: '"Stardos Stencil"', cls: 'timecard' },  // Dec 23 2026: a factory time card, the week's punches + OT stamp
  happensToAll: { full: 'happens.jpg', bg: ['#2A0008', '#5A0F22'], font: '"Yeseva One"', cls: 'satin' },  // Dec 23 2026: wine satin sheets, the nightstand with one blue pill
  ballsDeep: { full: 'ballsdeep.jpg', bg: ['#3A1518', '#5A4A40'], font: '"Passion One"', cls: 'pawn' },  // Dec 23 2026: pawn shop at night, neon PAWN left, the tagged ball right
  feloniousLate: { full: 'felonious.jpg', bg: ['#1B2A5C', '#A8743F'], font: '"Cormorant SC"', cls: 'dali' },  // Dec 23 2026: Dali dusk plain, dead branch left, the melted-clock pin right
  nowhereElse: { full: 'nowhere.jpg', bg: ['#F1EEE6', '#111111'], font: '"Archivo Black"', cls: 'swiss' },  // Dec 23 2026: Swiss poster, one week with the red pin on Wednesday
  justTheTip: { full: 'justthetip.jpg', bg: ['#0A0A0C', '#6A4A2A'], font: '"Big Shoulders Display"', cls: 'deck' },  // Dec 23 2026: the pin decks at the end of the lanes, one rack lit, its head pin tipped
  morningWood: { full: 'morningwood.jpg', bg: ['#141110', '#EFE4CC'], font: '"Holtwood One SC"', cls: 'woodcut' },  // Dec 23 2026: woodcut night sky over the lane, the sun + rooster at the right end
  gloryDays: { full: 'glorydays.jpg', bg: ['#0E2416', '#55503F'], font: 'Graduate', cls: 'hallway' },  // Dec 23 2026: school hallway lockers, the trophy case at the right end
  monthChamp: { full: 'champion.jpg', bg: ['#101C3E', '#D9A93A'], font: 'Bevan', cls: 'champ' },  // Nick, Dec 23 2026: rafter championship banner, the cereal-bowl trophy, live SZN tag
  blueBalls: { full: 'blueballs.jpg', bg: ['#0B1F4A', '#123873'], font: '"Russo One"', cls: 'frost' },  // Dec 23 2026: frosted freezer glass, the frozen ball right
  rawDog: { full: 'rawdog.jpg', bg: ['#B5141A', '#F1EBE0'], font: '"Rammetto One"', cls: 'deli' },  // Dec 23 2026: checkered deli paper, the plain dog right
  happyEnding: { full: 'massage.jpg', bg: ['#1C1512', '#6A3A1A'], font: '"Marcellus SC"', cls: 'spa' },  // Dec 23 2026: candle-lit spa slate, the table right
  secondBase: { full: 'secondbase.jpg', bg: ['#6A3618', '#51290F'], font: '"Squada One"', cls: 'infield' },  // Dec 23 2026: raked infield dirt, the bag + pin right
  powerBottom: { full: 'battery.jpg', bg: ['#F2B705', '#111111'], font: '"Chakra Petch"', cls: 'volt' },  // Dec 23 2026: the battery's own yellow label, the battery-pin right
  diddyParty: { full: 'diddyparty.jpg', bg: ['#1A0610', '#4A1030'], font: '"Rubik Mono One"', cls: 'party' },  // Dec 23 2026: dim velvet lounge, a table of generic baby oil bottles right (Blender)
  betFarm: { full: 'betfarm.jpg', bg: ['#1B1838', '#D2583A'], font: 'Ultra', cls: 'farm' },  // Dec 24 2026: screenprint dusk, the cow walking off up the road into the sun with her suitcase
  foreignExchange: { full: 'foreignexchange.jpg', bg: ['#E3EEE2', '#1D2B4F'], font: '"Playfair Display SC"', cls: 'visa' },  // Dec 26 2026: a passport visa page, security print, faded old stamps, the fresh ADMITTED R.I. stamp at the right
  rockBottom: { full: 'rockbottom.jpg', bg: ['#E9DCC0', '#4A3A2C'], font: '"IM Fell English SC"', cls: 'strata' },  // Dec 29 2026: a survey plate's cross-section, the title on a cleared label like ROCK BOTTOM's, the shaft at the right
  midlifeCrisis: { full: 'midlife.jpg', bg: ['#0A0B12', '#3A2422'], font: 'Michroma', cls: 'lot' },  // Dec 29 2026: a used-car lot at night, pennants, wet asphalt, the red convertible at the right (Blender)
  tenRounds: { full: 'tenrounds.jpg', bg: ['#E4CDA4', '#B21E22'], font: 'Staatliches', cls: 'fight' },  // Dec 29 2026: a letterpress fight poster, MAIN EVENT 10 ROUNDS + the corner photo in halftone
  lickedBowl: { full: 'lickedbowl.jpg', bg: ['#140C06', '#3A2614'], font: 'Gloock', cls: 'oil' },  // Dec 29 2026: a Dutch still life, dark ledge, the empty Delft bowl lit at the right
  levelUp: { img: 'ghostsocks', bg: ['#26203A', '#6E6890'], font: 'Rye' },
};
