// Picture emblems (Nick approved them all Dec 17 2026). Each one unlocks with a feat (a badge or a title key) and takes that feat's level.
// Picks are saved by key (letters and digits only), so never rename or reuse a key. Art lives in public/img/emblems/<img>.png.
// Turkey goes with "Sir, they've hit the Second Turkey" and Parachute with "Even the Backup Parachute!?" (Nick: those two must match their titles).
// Retired emblem keys (never reuse): emCerealPunch (pulled by Nick Dec 22 2026).
// The 1-pin-win photo goes with "Who Do You Think You Are I Am" the same way (Nick, Dec 18 2026).
export const EMBLEMS = [
  { key: 'emTurkey', img: 'turkey', name: 'Secret Service Turkey', feat: 'turkeyDinner' },
  { key: 'emParachute', img: 'parachute', name: 'Ripped Parachute', feat: 'badBreakup' },
  { key: 'emBanana', img: 'banana', name: 'Banana Peel', feat: 'lubedUp' },
  { key: 'emDisco', img: 'disco', name: 'Disco Ball', feat: 'diamondHands' },
  { key: 'emDivorced', img: 'divorced', name: 'Recently Divorced', feat: 'splitPersonality' },
  { key: 'emLifeboat', img: 'lifeboat', name: 'The Lifeboat', feat: 'teamCarry' },
  { key: 'emMeh', img: 'meh', name: 'Meh', feat: 'underdog' },
  { key: 'emMilkDad', img: 'milkdad', name: 'Milk Dad', feat: 'milkRun' },
  { key: 'emPaperBag', img: 'paperbag', name: 'Paper Bag', feat: 'walkOfShame' },
  { key: 'emReaper', img: 'reaper', name: 'The Reaper', feat: 'mercyRule' },
  { key: 'emGoblin', img: 'goblin', name: 'Points Goblin', feat: 'mostPoints' },
  { key: 'emMeter', img: 'meter', name: 'Meter Reader', feat: 'readMeter' },
  { key: 'emNeckBrace', img: 'neckbrace', name: 'Neck Brace', feat: 'rollerCoaster' },
  { key: 'emGhostSocks', img: 'ghostsocks', name: 'Dead Man’s Shoes', feat: 'levelUp' },
  { key: 'emCake', img: 'cake', name: 'Wedding Cake', feat: 'bridesmaid' },
  { key: 'emWhoAmI', img: 'whoami', name: 'Who Do You Think You Are I Am', feat: 'byOnePin' },
  { key: 'emCow', img: 'cow', name: 'The Cow', feat: 'cowLetIn' },
  // Dec 19 2026: 3D renders, unlocked with their titles at the same level
  { key: 'emAmbulance', img: 'ambulance', name: 'Toe Tag', feat: 'firstResponder' },
  { key: 'emMopBucket', img: 'mop', name: 'Wet Floor', feat: 'aisleTen' },
  { key: 'emHolyOne', img: 'holyone', name: 'Stairway to the Cup', feat: 'holyOne' },  // Nick's picture, Dec 21 2026
  { key: 'emBust', img: 'bust', name: 'Fallen Philosopher', feat: 'gutterLane' },  // Dec 21 2026
  { key: 'emBarberPole', img: 'barberpole', name: 'Just a Trim', feat: 'haircut' },
  { key: 'emNineLives', img: 'ninelives', name: 'Nine Lives', feat: 'nineLives' },  // Dec 22 2026: woodblock print
  { key: 'emKiddiePool', img: 'pool', name: 'Shallow End', feat: 'poolParty' },  // Dec 23 2026: watercolor
  { key: 'emTriplets', img: 'triplets', name: 'Who Did It', feat: 'triplets' },  // Nick's idea, Dec 23 2026: the pointing meme, three pins (3D)
  { key: 'emGoldChute', img: 'goldchute', name: 'Golden Parachute', feat: 'goldenChute' },  // Dec 23 2026: the artist's Ripped Parachute, gilded
  { key: 'emLuggage', img: 'luggage', name: 'Carry-On', feat: 'luggage' },  // Dec 23 2026: a pin that's a rolling suitcase (3D)
  { key: 'emLunchPail', img: 'lunchpail', name: 'Lunch Pail', feat: 'honestWork' },  // Dec 23 2026: dented lunch pail + pin thermos (3D)
  { key: 'emLimp', img: 'limp', name: 'Limp', feat: 'happensToAll' },  // Nick's idea, Dec 23 2026: a pin standing on satin sheets, neck wilted over (3D)
  { key: 'emIOUBall', img: 'iouball', name: 'IOU', feat: 'ballsDeep' },  // Dec 23 2026: marbled ball with a toe-tag IOU (3D)
  { key: 'emMeltClock', img: 'meltclock', name: 'Persistence of Lateness', feat: 'feloniousLate' },  // Dec 23 2026: a soft clock melted over a fallen pin (3D, Dali)
  { key: 'emCalendar', img: 'calendar', name: 'Every Wednesday', feat: 'nowhereElse' },  // Dec 23 2026: Swiss-style month, a red dot every Wednesday, the pin on the last
  { key: 'emTip', img: 'tip', name: 'Barely Touched', feat: 'justTheTip' },  // Dec 23 2026: a full rack, the head pin tipped a few degrees (3D)
  { key: 'emRooster', img: 'rooster', name: 'Cock-a-Doodle', feat: 'morningWood' },  // Dec 23 2026: woodcut, a rooster crowing at the sun rising behind the rack
  { key: 'emLetterman', img: 'letterman', name: 'Varsity', feat: 'gloryDays' },  // Dec 23 2026: a pin in a letterman jacket with a tarnished trophy (3D)
  { key: 'emChampion', img: 'champion', name: 'Breakfast of Champions', feat: 'monthChamp', tag: true },  // Nick, Dec 23 2026: gold cereal-bowl trophy, SZN tag on top
  { key: 'emBlueBalls', img: 'blueballs', name: 'Frostbite', feat: 'blueBalls' },  // Dec 23 2026: a cobalt ball frosted over (3D)
  { key: 'emRawDog', img: 'rawdog', name: 'Plain', feat: 'rawDog' },  // Dec 23 2026: a raw pink frank in a plain bun, nothing on it (3D)
  { key: 'emMassage', img: 'massage', name: 'Hot Stones', feat: 'happyEnding' },  // Dec 23 2026: pin face-down on a massage table (3D)
  { key: 'emSecondBase', img: 'secondbase', name: 'Second Base', feat: 'secondBase' },  // Dec 23 2026: a pin standing on second base (3D)
  { key: 'emBattery', img: 'battery', name: 'Fully Charged', feat: 'powerBottom' },  // Dec 23 2026: a battery shaped like a pin, needle on FULL (3D)
  { key: 'emBabyOil', img: 'babyoil', name: 'Baby Oil', feat: 'diddyParty' },  // Nick, Dec 23 2026: a generic, unbranded bottle (no real brand or its lettering)
  { key: 'emCouch', img: 'couch', name: 'Den, 2 a.m.', feat: 'couchNight' },  // Dec 23 2026: 3D render
  { key: 'emMovingOut', img: 'movingout', name: 'Moving Out', feat: 'betFarm' },  // Dec 24 2026: the artist's cow, packed, a suitcase with a $20 tag in her fist
  { key: 'emPassport', img: 'passport', name: 'Admitted', feat: 'foreignExchange' },  // Dec 26 2026: a passport visa page, the blue CLT exit stamp under a fresh violet-red ADMITTED R.I. entry stamp, real rubber-stamp ink
  { key: 'emRockBottom', img: 'rockbottom', name: 'Fig. 9', feat: 'rockBottom' },  // Dec 29 2026: hand-tinted survey engraving, the shaft keeps going under ROCK BOTTOM, pin + shovel at the bottom, the ladder stops at the bedrock
  { key: 'emMidlife', img: 'midlife', name: 'Top Down', feat: 'midlifeCrisis' },  // Dec 29 2026: Blender, a cherry-red wedge convertible, tan leather, the pin behind the wheel
  { key: 'emTenRounds', img: 'tenrounds', name: 'Between Rounds', feat: 'tenRounds' },  // Dec 29 2026: a 1950s press photo, the pin in its corner in a satin robe, gloves hung on the ropes
  { key: 'emPinkStink', img: 'pinkstink', name: 'Custom Drilled', feat: 'pinkStink' },  // Dec 30 2026: Blender macro, a ball-ad studio shot of the grip: glossy pink finger inserts, a crusted brown thumb slug
  { key: 'emLickedBowl', img: 'lickedbowl', name: 'Still Life With Empty Bowl', feat: 'lickedBowl' },  // Dec 29 2026: old-master oil, an empty Delft bowl, the spoon's handle a pin, gilt frame
  // Lettered emblems (Nick's notes, Dec 17 2026): white bubble-letter 3/5, and live ones that show your running count
  { key: 'emThreeFifteen', text: '3/5', name: '3/5', feat: 'threeFifteen' },
  { key: 'emLiveStrikes', live: 'firstStrike', sub: 'STRIKES', name: 'Strike Counter', feat: 'firstStrike' },
  { key: 'emLiveTurkeys', live: 'turkey', sub: 'TURKEYS', name: 'Turkey Counter', feat: 'turkey' },
];
export const emblem = k => EMBLEMS.find(e => e.key === k);
