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
  pinkStink: { full: 'pinkstink.jpg', bg: ['#EEE9DB', '#D8DEE4'], font: '"Saira Condensed"', cls: 'drill' },  // Dec 30 2026: a pro-shop drilling spec sheet, navy ink on vellum, the grip drawn to scale at the right, DO NOT CLEAN stamp
  lickedBowl: { full: 'lickedbowl.jpg', bg: ['#140C06', '#3A2614'], font: 'Gloock', cls: 'oil' },  // Dec 29 2026: a Dutch still life, dark ledge, the empty Delft bowl lit at the right
  // Dec 30 2026: every blank nameplate redone (art-src/dec30, written by wire.py)
  topOfTheBox: { full: 'topofthebox.webp', bg: ['#EFE6CF', '#C9B98F'], font: '"Special Elite"', cls: 'w topofthebox' },  // a booking card: prints of the three fingers that go in the ball
  secondHelping: { full: 'secondhelping.webp', bg: ['#B07C48', '#6B4322'], font: '"Special Elite"', cls: 'w secondhelping' },  // a detective's cork board, red yarn, the same crime scene twice
  photoFinish: { full: 'photofinish.webp', bg: ['#A3232A', '#B98A55'], font: '"Playfair Display SC"', cls: 'w photofinish' },  // the spine of a law book, gilt on red
  sealedDna: { full: 'sealeddna.webp', bg: ['#DCE8EC', '#12202E'], font: '"Chakra Petch"', cls: 'w sealeddna' },  // a DNA gel, red evidence tape
  taxExempt: { full: 'taxexempt.webp', bg: ['#FFFDF4', '#3A3128'], font: 'Oswald', cls: 'w taxexempt' },  // a roadside church letter board
  birthdayCard: { full: 'birthdaycard.webp', bg: ['#DDE8D4', '#23402E'], font: '"Alfa Slab One"', cls: 'w birthdaycard' },  // a tax form with confetti on it, stamped MANY HAPPY RETURNS
  fourStates: { full: 'fourstates.webp', bg: ['#FBE7C0', '#16335F'], font: '"Barlow Condensed"', cls: 'w fourstates' },  // a license plate with four voided registrations
  paidMyDues: { full: 'paidmydues.webp', bg: ['#F3B9C4', '#8E3A55'], font: '"Courier Prime"', cls: 'w paidmydues' },  // the pink carbon copy, received from Todd
  gutterMayor: { full: 'guttermayor.webp', bg: ['#33383D', '#14161A'], font: '"Big Shoulders Display"', cls: 'w guttermayor' },  // a wet cast-iron drain, somebody's ball stuck under the grate
  drownedInMilk: { full: 'drownedinmilk.webp', bg: ['#F7C815', '#2B2D33'], font: 'Anton', cls: 'w drownedinmilk' },  // crime scene tape, a chalk outline of a pin
  godSaw: { full: 'godsaw.webp', bg: ['#122438', '#E2B653'], font: 'Cinzel', cls: 'w godsaw' },  // an engraved all-seeing eye
  priest: { full: 'priest.webp', bg: ['#3E1F0F', '#FFB648'], font: '"IM Fell English SC"', cls: 'w priest' },  // the confessional, the priest with his head in his hand
  safeWord: { full: 'safeword.webp', bg: ['#17151A', '#D3132B'], font: 'Staatliches', cls: 'w safeword' },  // black leather, red stitching, one buckle
  fakedIt: { full: 'fakedit.webp', bg: ['#8E0B1A', '#E3B24A'], font: 'Limelight', cls: 'w fakedit' },  // a velvet curtain, the pin taking its bow
  twoMinutes: { full: 'twominutes.webp', bg: ['#A8B8C2', '#0E1A30'], font: '"Lilita One"', cls: 'w twominutes' },  // a fogged-up car window, one handprint
  worstToFirst: { full: 'worsttofirst.webp', bg: ['#5FB0AE', '#E5604A'], font: 'Bevan', cls: 'w worsttofirst' },  // a linen postcard, the pin rowing off into the sunset
  partyCrasher: { full: 'partycrasher.webp', bg: ['#0E5A6B', '#FF6B57'], font: '"Alfa Slab One"', cls: 'w partycrasher' },  // an aloha shirt with a marshal's badge on it
  nice: { full: 'nice.webp', bg: ['#F0E7D3', '#A81E34'], font: '"Playfair Display SC"', cls: 'w nice' },  // Grandma's cross-stitch sampler, dated 1969
  centuryMark: { full: 'centurymark.webp', bg: ['#8D9298', '#3E4248'], font: '"Old Standard TT"', cls: 'w centurymark' },  // a headstone with a sticky note on it
  twinning: { full: 'twinning.webp', bg: ['#F1E9D6', '#0A0A0D'], font: '"DM Serif Display"', cls: 'w twinning' },  // an inkblot test, mirrored
  sameChair: { full: 'samechair.webp', bg: ['#57230F', '#8A4A26'], font: '"Abril Fatface"', cls: 'w samechair' },  // tufted leather with a toe tag hanging off a button
  fullCarton: { full: 'fullcarton.webp', bg: ['#C4281E', '#17130F'], font: 'Anton', cls: 'w fullcarton' },  // a labor poster: silkscreen, picket signs, cold smokestacks
  tripleThreat: { full: 'triplethreat.webp', bg: ['#F3F6F8', '#13294B'], font: '"Bodoni Moda"', cls: 'w triplethreat' },  // the name in gold leaf on the back of his boat
  seasonTicket: { full: 'seasonticket.webp', bg: ['#8E5A2C', '#100C0E'], font: 'Michroma', cls: 'w seasonticket' },  // a woodgrain clock radio, 2:47 AM
  houseRegular: { full: 'houseregular.webp', bg: ['#F3EAD4', '#C8242F'], font: '"Special Elite"', cls: 'w houseregular' },  // an airmail envelope, postmarked Kingstown Bowl
  laneVeteran: { full: 'laneveteran.webp', bg: ['#EBC184', '#5A2412'], font: 'Cinzel', cls: 'w laneveteran' },  // a brass memorial plaque screwed to the lane, one ball in a ribbon
  varietyPack: { full: 'varietypack.webp', bg: ['#3E4A2A', '#C9952F'], font: '"Bevan"', cls: 'w varietypack' },  // a dress uniform with far too many medals
  royalFlush: { full: 'royalflush.webp', bg: ['#4E4438', '#FFE79A'], font: '"Stardos Stencil"', cls: 'w royalflush' },  // gold light coming through the shed boards
  wastedTurkey: { full: 'wastedturkey.webp', bg: ['#1B2A7A', '#F2B63A'], font: '"Pirata One"', cls: 'w wastedturkey' },  // a stained glass window, the turkey sainted
  basementDweller: { full: 'basementdweller.webp', bg: ['#DDD6C5', '#1C1B1A'], font: '"Old Standard TT"', cls: 'w basementdweller' },  // the obituary page, halftone portrait
  tenthTurkey: { full: 'tenthturkey.webp', bg: ['#3A2212', '#F3E2BC'], font: '"Alfa Slab One"', cls: 'w tenthturkey' },  // a tom's tail feathers, the 10th frame card with three red Xs
  factorySealed: { full: 'factorysealed.webp', bg: ['#F3EEDD', '#17408E'], font: '"Alfa Slab One"', cls: 'w factorysealed' },  // a chipped porcelain dairy sign
  raccoons: { full: 'raccoons.webp', bg: ['#8C8274', '#0E0C0D'], font: '"Holtwood One SC"', cls: 'w raccoons' },  // the ringed tail up close, three pairs of eyes in the dark
  outForMilk: { full: 'outformilk.webp', bg: ['#F8F6EF', '#1F62B8'], font: '"Bevan"', cls: 'w outformilk' },  // the side of a milk carton, HAVE YOU SEEN ME?
  ownWedding: { full: 'ownwedding.webp', bg: ['#F9F5EC', '#D6AE54'], font: '"Playfair Display SC"', cls: 'w ownwedding' },  // an embossed wedding invitation, a silver medal on it
  aisleTen: { full: 'aisleten.webp', bg: ['#0A6438', '#F2C230'], font: 'Oswald', cls: 'w aisleten' },  // the hanging aisle sign
  clubSandwich: { full: 'clubsandwich.webp', bg: ['#6E6A68', '#0A1030'], font: '"DM Serif Display"', cls: 'w clubsandwich' },  // peeking through the blinds at the police lights
  birdWatcher: { full: 'birdwatcher.webp', bg: ['#2A0614', '#E8C267'], font: '"Playfair Display SC"', cls: 'w birdwatcher' },  // black lace on wine satin, two gold rings
  hotHand: { full: 'hothand.webp', bg: ['#FBFAF4', '#0F6E78'], font: '"Courier Prime"', cls: 'w hothand' },  // a large-animal prescription label and two horse pills
  backFromTheDead: { full: 'backfromthedead.webp', bg: ['#B0703A', '#1E3A66'], font: 'Graduate', cls: 'w backfromthedead' },  // the leather patch on somebody else's jeans
  jackpot: { full: 'jackpot.webp', bg: ['#B3141E', '#D9A53A'], font: '"Bowlby One SC"', cls: 'w jackpot' },  // a slot machine sitting on three cherries
  cruiseControl: { full: 'cruisecontrol.webp', bg: ['#C99C68', '#6E4A28'], font: '"Stardos Stencil"', cls: 'w cruisecontrol' },  // a brown paper lunch bag and the sandwich
  grandpa: { full: 'grandpa.webp', bg: ['#7A2E14', '#C9772A'], font: '"Abril Fatface"', cls: 'w grandpa' },  // the Thanksgiving table, his place card crossed out, wine everywhere
  splitFan: { full: 'splitfan.webp', bg: ['#CFE0D6', '#4E2A10'], font: '"Bevan"', cls: 'w splitfan' },  // a brass desk fan, and it hit it
  duckMoney: { full: 'duckmoney.webp', bg: ['#DCE3C6', '#4A2C16'], font: '"Special Elite"', cls: 'w duckmoney' },  // the ledger, wet duck tracks, the duck on a stack of cash
  theClimb: { full: 'theclimb.webp', bg: ['#5A0A12', '#C98A3A'], font: 'Limelight', cls: 'w theclimb' },  // carpeted stairs, brass rods, pins on the way down
  threeHoles: { full: 'threeholes.webp', bg: ['#3A2414', '#0A0C18'], font: '"Black Ops One"', cls: 'w threeholes' },  // the desert at night, headlights, a shovel
  pinCollector: { full: 'pincollector.webp', bg: ['#7A828E', '#2A3A1E'], font: '"Cormorant SC"', cls: 'w pincollector' },  // rows of white pins in the fog
  // end Dec 30 2026

  ssdl: { full: 'ssdl.jpg', bg: ['#46564A', '#262F2C'], font: '"Barlow Condensed"', cls: 'w ssdl' },  // Nick, Dec 30 2026: a dark woodland-camo rank bar, four of the pale blotches are pins
  levelUp: { img: 'ghostsocks', bg: ['#26203A', '#6E6890'], font: 'Rye' },
};
