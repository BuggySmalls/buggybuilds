# Titles & emblems art queue

The daily art run (a scheduled task) works top to bottom: **at least 2 new titles and 2 new emblems every day**, built, checked and live on cerealbowlers.org. Nick greenlights every idea before it goes on this list (Dec 19 2026 list of 50); never build something that isn't here.

When an item ships, move it to **Done** with the date and keys. Every run also pitches **1–3 new title/emblem ideas** (Nick, Dec 21 2026), numbered on from the last one (next is #73), and logs them under **Pitched** so they're never repeated. Nick tells Claude in any chat which ones he greenlights, and they move to Up next.

## Artist notes (Nick, Dec 19 2026 — follow every one)
- Title jokes in the voice of Norm Macdonald, Shane Gillis, Dave Chappelle or Mitch Hedberg: dry, edgy, a little sideways. Names below are approved; don't rename.
- Each title banner is built fully in its joke's world, like First Responder's ambulance livery (`full:` art in title-banners.js). Not a small picture cropped onto a gradient, and not the emblem pasted on.
- Bold, simple concepts that read at a glance (Closed Casket, Ripped Parachute, The Cow, Secret Service Turkey are the bar).
- Emblems: 3D renders (Blender, `pip install bpy --break-system-packages`) or bold ink-style drawings. No pixel art, no goofy cartoon faces, no quick AI-clipart look. Each emblem a clearly different style from its neighbors, but the set should feel cohesive.
- No long titles on small cropped art. Display fonts only, never handwriting or italics.
- Levels (Silver → Diamond) are shown by the metal border only; art never says its level.
- Nick ranked low: pixel art, goofy faces, long titles on small art (Meter Reader, Banana Peel, The Brakes Were Fine This Morning, Just Here to Read the Meter, That Horse Was Supposed to Lose = F tier).
- Keys never get renamed or reused. Emblem keys start with `em`. Emblem PNGs 256px in `public/img/emblems/`, banner art in `public/img/titles/`. Keep Blender/drawing scripts in `art-src/<key>/` so later runs can match the look.
- If a trigger can't be computed from results on the site, pick the closest one that can, and say so in the message to Nick.

## The ranking system — the bar every piece has to clear (Nick's tier list, Dec 19 2026)
Nick ranks every title and emblem. Aim for S/A only. If a piece looks like it belongs in C or F, it doesn't ship: redo it.
- **S:** "Sir, they've hit the Second Turkey" (title); "Who Do You Think You Are I Am" (title + emblem); Nine Lives (woodblock cat emblem, Dec 22 2026).
- **A:** Closed Casket (title); Last Place Has a Pool (watercolor kiddie-pool banner + emblem, Dec 23 2026: A-); Nine Lives, Zero Strikes (woodblock banner, Dec 22 2026); Ripped Parachute, The Cow, Secret Service Turkey (emblems); First Responder (full-art ambulance-livery banner).
- **B:** the ambulance emblem "Toe Tag"; "Den, 2 a.m." couch emblem (B-, Dec 23 2026: Blender pin under a plaid blanket on a corduroy couch). **C:** Sleeping on the Couch title banner (TV color bars after sign-off, Limelight, Dec 23 2026; Claude had graded it A-); the mop-bucket emblem "Wet Floor" (fine, but not the bar); "Part of a Balanced Breakfast" comic fist emblem (C+/B-, Dec 22 2026).
- **D:** Who Hurt You comic cereal-box banner (Dec 22 2026). Claude had graded it B+ and the emblem A-: comic-book cartoon art (flat cartoon fist, halftone, Titan One) reads as clip art to Nick. The woodblock print, restrained and printmaker-real, is what he loved.
- **F (never make anything like these):** Meter Reader, Banana Peel, The Brakes Were Fine This Morning, Just Here to Read the Meter, That Horse Was Supposed to Lose — pixel art, goofy cartoon faces, long titles crammed on small cropped art.
- What the S/A pieces share: one bold idea you get in a glance, a real sense of craft (rendered or inked, not clip art), deadpan joke, and the title banner living in its own world.
- Before shipping, grade each piece against this list honestly in your message to Nick ("I'd put this at A because…"). Anything below A gets reworked first.

## Up next (greenlit, in order)
1. **#43 Bet the Farm, Lost the Cow** — lose a $20+ betcha. (Trigger written and tested, waiting in art-src/_pending/triggers.js.) Emblem: the existing cow walking off with a suitcase.
2. **#49 Foreign Exchange Student** — a Charlotte bowler on top of the mixed (Both leagues) standings. BLOCKED: Charlotte nights live only on the account server (`/api/lg`), not in what unlocks() sees; needs `/api/lg` passed in first. Emblem: a passport stamp in rubber-stamp ink.

## Pitched (waiting on Nick)
- **#51 Morning Person** — title + emblem, the day half of a day/night pair. Trigger: the league's highest game 1 of the night, and it's your own best game that night. Emblem: a blazing gold sun rising behind a lane, stained glass. Banner: sunburst gold, theater-poster lettering.
- **#52 Nothing Good Happens After Nine** — title + emblem, the night half. Trigger: the league's highest game 3 of the night, and it's your own best game that night. Emblem: a black moon with a crescent edge over a lane, midnight-blue linocut. Banner: moonlit blue and black, stage-curtain shadows.
  (Nick asked Dec 21 2026 for a Dayman/Nightman pair from It's Always Sunny. These are original stand-ins with the same day-vs-night idea: don't use the show's names, characters, stills or lyrics.)
- **#54 Splitting the Check** — title + emblem. Trigger: you and another bowler roll the exact same score in the same game of a night. Emblem: a diner guest check torn clean in half, bold ink. Banner: green diner check pad, ruled lines, carbon-copy blue stamp lettering.
- **#55 Same Time Next Week** — title + emblem. Trigger: bowl the exact same series on two of your nights in a row. Emblem: a pin lying face-down on the glass of an office photocopier, the lid up, green scan light under it, Blender render. Banner: a grey photocopy with toner streaks and a crooked second copy laid over it, typewriter-office lettering.
- **#56 The Witness Moved to Ohio** — title + emblem. Trigger: a strike in the 1st frame, then not one more strike or spare all game. Emblem: a motel room key on a big plastic diamond fob stamped OHIO, bold ink with one flat color. Banner: a wood-paneled motel hallway, door numbers, one door slightly open.
- **#57 Bought the Extended Warranty** — title + emblem. Trigger: win a betcha by 5 pins or fewer. Emblem: a thick warranty booklet with a gold foil seal and a pin on the cover, Blender render. Banner: fine-print legal paper, guilloche border like a stock certificate, engraved serif lettering.

- **#58 Nice Rack** — pick up a spare after 3 or fewer on the first ball. Emblem: a full 10-pin rack in a velvet jewelry case, 3D.
- **#60 Pulled Out Early** — leading after two games, then skip game 3. Emblem: an EXIT sign with a pin running out the door. (Nick: "has potential")
- **#62 Third Marriage, Same Result** — the same score in game 1 and game 3. Emblem: three wedding rings stacked on a pin's neck, bold ink.
- Nick, Dec 23 2026: wants more racy/edgy titles like #59 ("S+ tier"). Pitch filthier, Gillis/Norm register.

- **#63 Premature Celebration** — strike in the 1st frame of a game, then that game is your lowest of the night. Emblem: a champagne bottle that popped its cork early, foam all over a pin, 3D.
- **#64 Safe Word Was "Spare"** — 4 spares in a row in one game. Emblem: a padlock with a bowling-ball keyhole on red velvet, 3D.
- **#65 Walk of Shame, Rented Shoes** — bowl under 100 on a night you checked in late. Emblem: a pair of two-tone rental shoes dangling from two fingers at dawn, ink.
- **#66 Hit It and Quit It** — a strike in the 10th frame of game 1, then miss games 2 and 3. Emblem: a pin leaving on a motel key fob, 3D.
- **#67 Stepdad Energy** — beat the night's highest average coming in by 50+ series pins. Emblem: a pin in a dad polo with a grill spatula, 3D (no face).
- **#68 He Was Like That When I Got Here** — finish last on a night you started with a strike in frame 1 of game 1. Emblem: a cracked pin under a crime-scene evidence tent, 3D.
- **#69 Nice** — two bowlers' series add up to exactly 669 or 690 on the same night (the league's 69). Emblem: two pins back to back, Art Deco gold. (Separate from Grandma Asked What's So Funny, which is one game ending in 69.)
- **#70 Missionary Position** — all three games within 10 pins of your average coming in. Emblem: a pin in a pith helmet reading a pamphlet, woodcut.
- **#71 Lights Off, Socks On** — bowl a game with zero gutter balls and zero strikes, under 120. Emblem: a pin wearing black dress socks pulled up, on a dark bed, 3D.
- **#72 Ruined the Bit** — win the betcha you lost the week before against the same bowler. Emblem: a broken comedy-mask with a ball through it, marble, 3D.

## Done
- 2026-12-23 (run 3) · #61 Balls Deep in Debt (`ballsDeep`, every 3 betchas lost in one calendar month; emblem `emIOUBall` "IOU" = marbled purple ball with a manila IOU tag tied through a finger hole, Blender; banner = pawn shop at night, neon PAWN / BUY·SELL·LOAN left, the tagged ball on the glass counter right, `cls: 'pawn'`, Passion One). Scripts: art-src/ballsDeep/
- 2026-12-23 (run 3) · #45 Fashionably Felonious (`feloniousLate`, every "Shit, I'm late" tap from /api/games attendance; emblem `emMeltClock` "Persistence of Lateness" = a soft clock melted over a fallen pin, hands at 7:47, Blender; banner = Dali dusk plain, dead branch + mesa left, the clock-pin right, `cls: 'dali'`, Cormorant SC). Scripts: art-src/feloniousLate/
- 2026-12-23 (run 3) · #46 Nowhere Else to Be (`nowhereElse`, every night of a finished season with 4+ nights; emblem `emCalendar` "Every Wednesday" = Swiss-style DEC 26 month, red dot every Wednesday, red pin on the 30th; banner = stock with black rules, one week S-S with the pin on Wednesday, `cls: 'swiss'`, Archivo Black). Scripts: art-src/nowhereElse/
- 2026-12-23 (run 2) · Nick's own idea: Identical Triplets, Separate Lawyers (`triplets`, three or more bowlers on the exact same 3-game series in one night; emblem `emTriplets` "Who Did It" = the pointing meme as three plain pins on a round of lane wood, Blender; banner = a police lineup wall with the height chart in inches, pins 1 2 3 pointing, `cls: 'lineup'`, Oswald). Name is Claude's; offered Nick "Three Dads, One Paternity Test". Scripts: art-src/triplets/
- 2026-12-23 (run 2) · #36 Golden Parachute (`goldenChute`, drop 3+ places in the season standings in one week; emblem `emGoldChute` = the artist's Ripped Parachute with the canopy gilded, gold.py; banner = dusk skyline, gold canopy with a pin drifting down, Blender layer, `cls: 'chute'`, Bodoni Moda). Scripts: art-src/goldenChute/
- 2026-12-23 (run 2) · #38 Carried Like Luggage (`luggage`, lowest series on the winning team, 3 games, 2+ teammates; emblem `emLuggage` "Carry-On" = a pin that's a rolling suitcase: wheels, telescoping handle, bag tag; banner = it riding a baggage-claim carousel, `cls: 'carousel'`, Barlow Condensed in airport yellow). Scripts: art-src/luggage/
- 2026-12-23 (run 2) · #53 Honest Day's Work (`honestWork`, a game with no strikes and 6+ spares; emblem `emLunchPail` = dented green lunch pail + a pin thermos with a red cup, Blender; banner = a manila factory time card, the week's purple punches + red OT stamp, `cls: 'timecard'`, Stardos Stencil). Scripts: art-src/honestWork/
- 2026-12-23 (run 2) · #59 She Said It Happens to Everyone (`happensToAll`, an open 10th frame in all three games of a night, EASY steps since it's common; emblem `emLimp` "Limp" = Nick's idea: a pin standing on wine satin sheets, its neck wilted over, velvet headboard, Blender; banner = wine satin sheets, the nightstand with one blue pill, `cls: 'satin'`, Yeseva One). Scripts: art-src/happensToAll/
- 2026-12-23 · #34 Last Place Has a Pool (`poolParty`, last in a finished monthly title race among bowlers who made at least half its nights; emblem `emKiddiePool` "Shallow End", watercolor kiddie pool on the lawn with one pin floating; banner = looking straight down into a long kiddie pool, ring top and bottom, rounded ends + floating pin as layers, `cls: 'pool'`, DM Serif Display). Scripts: art-src/poolParty/ (`wc.py` = watercolor kit)
- 2026-12-23 · #35 Sleeping on the Couch (`couchNight`, a higher series than your partner from `teamPairs` on a night you both bowl all three; emblem `emCouch` "Den, 2 a.m.", Blender: pin asleep under a plaid blanket on a corduroy couch, head on a pillow, blue TV glow; banner = the color bars on an old CRT after sign-off, tag 3:12 AM, `cls: 'couch'`, Limelight). Scripts: art-src/couchNight/ (couch.py also has unused banner/top room views)
- 2026-12-22 · #25 Who Hurt You — PULLED the same day (Nick: "kinda weak, we don't need that title and emblem"); keys `whoHurtYou` and `emCerealPunch` are retired, never reuse. Was: (`whoHurtYou`, a game 50+ over your average coming in; emblem `emCerealPunch` "Part of a Balanced Breakfast", comic-ink fist through a cereal box; banner = red comic-print cereal box with the hole already punched, `cls: 'comic'`, Titan One). Scripts: art-src/whoHurtYou/
  - Redone the same day after Nick's grades (emblem C+/B-, banner D): Blender 3D (`render.py`, prints from `box_print.py`). Emblem img `cerealpunch2`: a real cardboard box, fist punched out the front, torn flaps with raw cardboard backs, oat rings spilling. Banner `whohurtyou2.jpg` + `whohurtyou2-r.png` (`cls: 'cereal'`, Ultra): the box's red stock with cream bands is the whole banner, the 3D fist bursts out the right end (`BANNER=1 python render.py …` then `banner3d.py`). The comic versions are kept as `*_comic_old.py`.
- 2026-12-22 · #30 Nine Lives, Zero Strikes (`nineLives`, five first-ball 9s in one game; emblem `emNineLives` "Nine Lives", woodblock print of a black cat holding the 10 pin; banner = woodblock paper with indigo bokashi, 猫に九生 cartouche left, the cat's tail curling past a red sun right, `cls: 'ukiyo'`, Zen Antique). Scripts: art-src/nineLives/
- 2026-12-21 · #5 Wild Turkey, Neat (`wildNeat`, title only, whiskey-label banner; three strikes in the 10th on a night you win, since Tenth Frame Turkey already covers the strikes alone)
- 2026-12-21 · #15 The Gutter Is Also a Lane (`gutterLane`, emblem `emBust` "Fallen Philosopher": the bust is a marble pin with a laurel; Greek-pottery banner)
- 2026-12-21 · #22 Two Hundred Dollar Haircut (`haircut`, emblem `emBarberPole` "Just a Trim"; barbershop-window banner)
- 2026-12-21 · Nick's own idea: It's a Good Score in Golf (`golfScore`, any game under 72, Hall of Shame, rare steps). Full-art banner in 3 layers (golfer pinned left, ball pinned right, fairway + underline stretch) so it fits any banner height; cream Abril Fatface, title case (`cls: 'golf'`). Nick + Claude graded it A-. No emblem yet. Scripts: art-src/golfScore/
- 2026-12-18 · Who Do You Think You Are I Am (`byOnePin`, `emWhoAmI`)
- 2026-12-19 · #7 First Responder (`firstResponder`, emblem `emAmbulance` "Toe Tag", full-art banner)
- 2026-12-19 · #9 Cleanup on Aisle 10 (`aisleTen`, emblem `emMopBucket` "Wet Floor")
