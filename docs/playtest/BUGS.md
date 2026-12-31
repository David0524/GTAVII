# Playtest bugs, worst for a player first

Builds played: engine `654e2fa9`, then integration `4667a0b3` with the patches here (now merged with 9.4, `c469a213`), seed 1974, WebGL2 Low, 960x540 unless said. Software rendering: speed is never reported here.
"Seen" = times seen / times tried. Patches are on `claude/playtest-74`.

| # | What a player meets | Seen | Owner | State |
|---|---|---|---|---|
| B25 | **The help cards eat the player's keys.** E at the Corwin's elevator does nothing, so Mission 2 stops in the lobby; crouch is dead, reload and cover by the code | set 7 with integration: elevator 0 rides in 5 presses, crouch 0/1 | UI, gameplay | patched `5a5da97fa`; set 8 has its own fix, seen working: elevator 3/3, crouch 1/1 |
| B00 | **Quit during Mission 1, press Continue, and the story is over.** No objective, no Mayhew, no marker; nothing brings it back | 2/2: engine `654e2fa9` + UI patches, and integration `639c6cc7` | engine + gameplay | patched; the broken save itself was opened in the patched build and the mission came back |
| B17 | **On keyboard, mouse or pad nobody can ever hold a gun**, and no bandage can be used on any device. The wheel shows the gun as "Drawn"; he keeps bare hands | gun 2/2; bandage: Pockets has no button for it | engine, UI, gameplay | patched `e52cb57a`; shots fired in play on keyboard and mouse (WebGL2 and WebGPU) and on a simulated pad (WebGL2); gauze used |
| B21 | **Die far from a hospital and you wake inside the sidewalk, sometimes for good.** The view is from under the street; he is falling on the spot, and W and Space do nothing. Only a reload gets him out | unpatched: sank 4/5 wakes after dying at the Corwin, 860 m away; stuck for good 2/5 | engine | patched `98796cbf`; seen fixed 3/3, he walks off |
| B19 | **Mission 2's fight starts while the screen is black.** The elevator put him upstairs at the start of the ride; the two movers beat a frozen man in the dark. 60 health, 17 left when the picture came back, dead 11 seconds later | 2/2 | engine | patched `7497cce3`; seen fixed 1/1: all 60 health with the picture back, first blow about 2 s later |
| B18 | **Lose a street fight near a hospital and you wake beside the same man, still swinging.** He was knocked out at the hospital door again and again, billed each time; Retry leads back to him | 1 game, 4 deaths in a row there | gameplay | patched `e66db185`; seen fixed 1/1 (gone the moment he goes down), test |
| B09 | **The first scene of the game is broken to look at.** The camera flies down into a park tree and the screen is all leaves; the medal close-up shows Teddy's belt; Mayhew's first line is over a headless back with his face hidden | 5/5 runs for the tree (Low and High), close-ups 4/4; also on 9.4. The torn shirt is Low only | cinematics, vegetation, characters | open |
| B10 | **Die or get arrested and wake in the road, or outside the city.** Both hospitals and the Gramercy station house are bad points; the hospital nearest to the start is 87 m outside the playable area | car hit 3/4 loads at the west hospital; the east one from map data | engine, gameplay | patched `7577a1cb`, test; seen fixed: he woke on the sidewalk after every death since |
| B11 | **Continue indoors puts you inside the floor or through it** | 4/5 loads wrong (1 fell through) | engine | patched `7577a1cb`, right 4/4 |
| B13 | **Get arrested in a mission and there is no Retry.** The mission fails; the way out offers only "Carry on". Mission 1 then starts again only the next evening at 8:15 PM, about 43 real minutes away, and nothing says so | 1/1, and certain from the code | UI | patched `291e5abb`, seen fixed: arrest, bail, Retry, back on the walk with Mayhew |
| B26 | **The police never come.** Wanted at "Searching", described on the radio down to his slacks, standing on the spot: nobody arrests him. The case is dropped after about an hour on the clock | set 8 `1aebe37ae`: 3 places, about 65, 55 and 35 clock minutes; spotted twice for 3 s and "lost" while he stood still; a beat cop 1 m away saw him hit a man and walked on; in the Corwin lobby 0 police cars in the loaded streets and the nearest cop 165 m off. Two arrests on older builds that morning | gameplay, sim | on gameplay `2d5d62c58` the police come, arrest and lose a man on foot as they should: closed as "never come". Two new faults instead, B41 and B42 |
| B14 | **11 of the 21 working shops have their door in the middle of a crossing**, 9 to 10 m from the kerb; 8 have no counter indoors either; no shop serves during a mission | door list and street map; stood at two: Krause Hardware and the Penny Lantern, no prompt at either (a mission or a side job was on) | engine, interiors | reported |
| B15 | On a second visit to a shop, Enter walks you out: the focus stays on Leave from last time while the first item looks chosen. With the mouse buying works | 2/2 repeat visits | UI | patched `2f2ed1fc`, not yet seen fixed (first retest spoiled by the mouse resting on Leave) |
| B16 | **A quick tap of Tab, the weapon wheel, opens the map**, and after a longer hold the mouse no longer turns the view until you click | short taps 2/2, long hold: map 0/1, mouse left free 1/1 | UI, engine (input) | patched `833418cf`, seen fixed: 5 taps from 0.15 to 1.2 s, never the map, the mouse still turns the view |
| B12 | The evening sky gets about 4 times brighter from 8:30 to 9:03 PM, then goes dark | 2 games | weather | reported |
| B27 | **Times Square is not Times Square.** No billboards, marquees, cinemas or neon; brick offices, a wide empty road and a luncheonette. 42nd Street between Seventh and Eighth has no cinema either | walked through at dawn on Low (`dcde3ebf5`), looked at on High at dusk through a held camera (`5b1ace231`, `look=hdr&gi=1`) | exteriors, streets | open |
| B28 | **After a booking the mouse is dead.** Out of the precinct he walks but cannot turn until the player clicks, and nothing says so. The custody card makes way for "The next morning." and forgets it took the mouse | 1/1 measured before (2 chases failed on it), after the patch it turns 1/1 | UI | fixed, seen on `3c1d288b2`: the mouse lives after the night in the cell. The card with four choices keeps its top in a 960x540 window; the last choice runs below the edge (`img/CC_booking_four.jpg`) |
| B29 | **No ordinary shop sells anything.** The keeper asks what it'll be; there is no prompt. The room hands its counters over without their shop | gameplay `fa2ccea6e`: diner by the start 2/2, no prompt | gameplay, interiors | fixed in gameplay `029b60cd3`, seen in a brand-new game: coffee 20¢, plate $1.75 |
| B30 | **The first shops a new player meets refuse him without a word.** It is 8:16 PM: the coffee shops closed at 8 but are lit, with no "Closed"; the open diner does not sell while Mayhew walks with him, though the carts do | 1 game, both shops; the rule read in the code | gameplay | fixed in `029b60cd3`, seen: coffee in hand 15 s of play after the first step, during the walk with Mayhew; Kaplan's offers both too. A shut clothes shop says "Closed. Opens at 9:30 AM"; with $0 "A plate is $1.75. Not enough on you." |
| B31 | **The world vanishes for one frame two seconds after a new player gets control**, HUD over an empty canvas | High, WebGL2, integration `c96fa64fc`: 6 of 6 starts by frame log, 2.5 to 2.6 s of play; with `autoq=0` 0 of 3 | engine, loading  On KIT `ec4861d42` (High, WebGL2): 0 empty frames in 8 of 8 new games, 501 frames of play, the glow switched off in every one (`logs/kit_webgl2`). WebGPU (canvas stand-in, no screenshots): 1 of 1 start that reached play, 54 frames, 0 empty; 2 more starts drew the film only, 225 frames, 0 empty |
| B32 | The waiting card says "The story continues on 1974-06-30": a computer's date, and not the Monday, June 24 the other card names | 2/2 | UI, narrative | reported |
| B33 | **The hot dog man has no cart.** "Buy" at an empty corner, W 23rd and Fifth, 27 m from the first step; nothing there from three sides (`img/U_no_cart.jpg`) | 2 visits, gameplay `fa2ccea6e` and `029b60cd3`, Low | engine, interiors | fixed on engine's `8c61db540`, seen: umbrella, steam, a frank for 35¢ (`img/W_cart_seen.jpg`), 1 visit; not yet in a build with the shops |
| B34 | **Signs name the wrong shop.** "Krause Hardware" hangs over the door of a coffee shop at W 23rd and Fifth (`img/U_krause_over_coffee.jpg`), and the same name over two more fronts within 60 m; the story's Krause Hardware is elsewhere ; four times on the building behind Mayhew in the opening film (`img/X_krause_in_film.jpg`) | 3 fronts and the film, Low | exteriors, interiors | open |
| B35 | At a coffee shop's street door "Phone 10¢", for the telephone inside, wins over "Go in" | 3/3 visits | gameplay | reported |
| B36 | Touch help on a keyboard again: "Drag on the left to walk." in the first minute (B04 come back, or its patch not on that branch) | 1/1 start, engine `8c61db540` | UI, whoever merges | to watch at the merge |
| B37 | **Walking in the road wears him down and nothing says so.** "impact 3.4" about every 2 s while he pushes along cars, no driver named, no word, no message: 100 to 52 on the first walk up Broadway, before anyone has touched him. It stays: his health climbs back to 60 at most, so he meets the first gunman and the two movers with 60 | 18 hits in one walk, one of 7.5; the same loss seen in every earlier walk | gameplay, vehicles | fixed on `3c1d288b2`, seen: 100 the whole way up Broadway in the road |
| B38 | **The mouse is dead at the start of Mission 2**: after "Wait until 9:00 PM" he walks straight ahead and cannot turn until he clicks (my man walked out of the hotel and across the street). The same after "Stay here". The first patch (B28) only helps when another screen follows | seen on gameplay `029b60cd3`; "Stay here" before 0/1, after 1/1 | UI | patched `9ac017e02`, on UI's `fae2b2be7` |
| B39 | **Steam in the very first view of a new game** (KIT, High): a solid white ball over the hot dog cart, and a plume at the right edge that breaks into checkers in front of the trees (`img/Z_kit_first_view.jpg`) | 2/2 looked at | weather | reported |
| B40 | **The hot dog cart stands in the middle of the opening film** (KIT, High): Mayhew speaks from behind it (`img/AA_film_mayhew_behind_cart.jpg`), its umbrella and bottles hang into his shots, its steam covers Teddy's close-up white (`img/AA_film_steam_over_teddy.jpg`). In the same film: the hand hides the medal the shot is for, and Teddy's hair breaks into tufts from behind | film watched to its end, 1 time | cutscenes (UI), sim, weather, characters | reported |
| B41 | **In a stolen car he cannot be arrested.** He sits still in it; a radio car stops 6 m behind, officers stand 4 m off, "Spotted", and then "Suspect not located", case dropped (`img/BB_police_beside_stolen_car.jpg`) | 2/2, gameplay `2d5d62c58`, W 31st between Seventh and Eighth | gameplay, sim | open; the same on `3c1d288b2`, 1/1: an officer came to 3 m, "searching", then "Complainant isn't sure what she saw" |
| B42 | **He is booked through a wall.** Inside the bar, both officers out in the street 13 to 14 m away, and the card "In custody" comes (`img/BB_booked_inside_bar.jpg`, a moment earlier) | 2/2, `2d5d62c58`, bar at W 31st and Ninth | gameplay | open; the same on `3c1d288b2`, 1/1: 13.8 m, in the street, 28 s after he went in |
| B43 | People do not walk round a car standing on the sidewalk: more than twenty pile up against it, an officer among them (`img/BB_crowd_piled_on_car.jpg`) | 1 look | sim | open |
| B44 | **Mayhew stays behind at the coffee shop.** You come out with your coffee and walk on; he never follows and nothing says so. After about 60 s of play "Turn round, east", from 110 s his "Broadway's this way, kid", 350 m away. Go back, and he gives up ("Thirty-First and Broadway. I'll be the one who got there.") and walks off south, the wrong way. The walk is then silent and alone | 1/1 on `3c1d288b2` | gameplay, sim | open |
| B20 | **It never rains.** Every new game starts clear and nothing changes the weather after that: only a new game, a loaded save and the test address `?weather=` set it. The rain, the wet streets and seven street scenes written for rain are never met, and the missions set in rain (Shoebox, The Car) start dry | the code on engine `619a1846` and integration `374d4226`; clear in every game so far | engine, weather | weather `5b12e1c91` plays the real summer of 1974; not yet seen in play |
| B22 | **The camera leaves the room he is in, and stands inside newsstands.** Shop windows and the 77 sidewalk newsstands had no colliders; he could walk through a newsstand too | same spot in an office lobby: outside in 6/6 looks; rays through both Flatiron newsstands hit nothing | engine (camera), interiors | patched, one commit on integration + set 5; lobby 0/6, candy store 0/6, newsstand 0/24 and solid from four sides |
| B23 | **The cigar store by the start cannot be entered.** The door opens, then he stops on the threshold: the building's own wall mesh stands about 0.6 m behind the door | newest integration `ced196e9` + set 5: 3 visits, 0 got in; the other 8 street doors loaded there are clear. The older build let him in | exteriors, interiors | fixed by interiors `df272c33e`, seen: he walks in, the camera with him (1/1) |
| B24 | **Muggers do not fight.** "Break up the mugging": both back away at his walking pace; when he runs and hits one, that man flees and gives up, the other drifts 90 m off still switching between charge and retreat, and the job never ends | 1 encounter, 200 s, no blow thrown at him (health 69 all through); 3 frames a second here, so try it on a real machine | gameplay | open, new with set 5's fights; set 8 says fixed, the mugging not met again yet |
| B08 | **There are no taxis in Manhattan.** 20 cab drivers, all in ordinary cars. The payphone's "Radio cab dispatcher" takes 10¢, says "Cab on its way.", and nothing comes; the next try is refused for an hour | 0 cabs in 4 of 4 checks over 20 min; call failed 1/1 | sim | patched `314a2b2d` ; seen fixed in play: 23 of 63 vehicles are cabs. The phone call is still to be tried again. On `0399aa33` (integration + set 5) hailing works: prompt at the curb, the cab stops beside him, a list of places with fares and a map, he arrives and pays (1/1). On `a296b44a5` (set 7, sim `4917aca63`): the phoned cab comes, called at 2:27, close by at 2:40; it stood 6 m off until he stepped out of the road, then "Your cab is at the curb", 8 m away with no marker (1/1). The subway from 42nd to 34th works (1/1) |
| B01 | Title menu and logo read straight through Settings and Saves; labels sit on top of each other | 4/4 opens, 2 runs; still there after 14 s | UI | patched, seen fixed |
| B02 | An Xbox pad gets PlayStation symbols (✕ ○ OPTIONS, L1/R1) | 1/1 run, and certain from the code | engine (input) | patched, seen fixed |
| B03 | M does not close the map, I does not close Pockets, and neither goes to the other; only Esc gets out | M 3/3, I 2/2 | UI | patched, seen fixed 5/5 presses |
| B04 | Help box gives touch instructions on a keyboard ("Drag on the left to walk."), and names controls nobody can find ("Press Use"). On a keyboard "Press Use by the door to get in" is wrong: Use is E, cars are F | touch text 1 run; the rest from the code and 2 pictures | UI | patched; "Press E to talk." and "Press Q by a wall or a car." seen on screen |
| B05 | At 960x540 the direction box over the minimap covers the start of the subtitle: "ayhew: Walk with me" | 3/3 pictures with both up | UI | open |
| B06 | Settings that do nothing are offered with "Takes effect in a later update" (Sprint, Aim, Hold delay, Tap assist…) | 2/2 | UI | open; hide them until they work |
| B07 | Settings from the title shows $40.00, a street, a clock and "Esc Resume" before any game exists | 4/4 | UI | open, small |

## The first hour as a new player, 30 December (gameplay `029b60cd3`, Low, seed 1974; times are of play)

Part one, from New game to Mayhew's offer. Film watched, not skipped.
- 0:00 control. The film before it is worth watching: the clock card, the crane down over the square, the medal, "I kept quiet and lost a badge. You talked and kept yours."
- 0:12 a coffee in hand, 0:19 back on the street.
- 1:45 Mayhew's first word on the walk, at 26th Street. **Dull until then**: a minute and a half beside a man who says nothing, right after a film that made me want to hear him. (I went for coffee and walked in the road for part of it.)
- 2:35 the flower men and "Who owns the map now". Good, and it belongs to the street he is in.
- about 4:30 the offer at 31st. Three answers; the game waits as long as you like.
- Lost: never. The arrow and the street names are enough.
- Cost: 48 points of health, without a fight and without a word (B37).
- Reads well: dusk turning to neon, Max's Deli, the diner, cabs with their lights on (`img/X_broadway_28th.jpg`).

Part two, from the offer to "Clean take", about four minutes of play. (Continue in between: he stands at 30th Street with Mayhew again, the clock right.)
- The offer is the best scene so far: "A courier. Bagman's an ugly word, Teddy." Three answers, all in character.
- **Lost for the first time** in the Corwin's lobby: "Talk to Mrs. Pruitt in the lobby", then about 30 s of play with nothing on the screen but the room. No mark on her, no prompt where I stood 3 m away; she spoke in the end.
- Her talk is lovely ("Eleven-oh-four is still mine. Write that in your book.") and **she is never in the picture**: Teddy and a bare wall (`img/Y_pruitt_not_seen.jpg`, 1 look). Nor was the stick-up man in either picture I took of the hold-up.
- **The first fight is over before it starts**: she says good night, the man is there 3 m away, one blow, he runs. The same as on set 5 and set 8. The help card is still explaining the heavy blow.
- Mr. Lefkowitz running for the police in his own lobby, and what they say about it after, is the joke of the hour.
- The end: "Clean take, 4:09, Witnesses None", and within a second a dark card covers it: "Not yet. Night Desk. Wait until 9:00 PM, about 20 hours to kill." (`img/Y_not_yet_card.jpg`). He knows what is next, but nobody says what a man could do with those hours, and Mission 1 paid nothing: $39.80 before and after.

Part three, Mission 2, "Night Desk", about ten minutes of play, perhaps four of them mine for standing about.
- "It means we've been bought, Mrs. Pruitt. Like a sofa. Nobody asks the sofa." Vic Prentiss with his crullers is the villain you like at once; two answers, both good.
- **The mouse is dead** as it begins (B38). A new player would think the game had hung.
- Room 1112: with the scene over, "Fight the two movers in the corridor" and an empty room; they come when you step out. One hit on me (14), two blows and it was over; I fought one man, not two.
- **Wrong telephone**: "Answer the desk phone" and the first one you see, by the elevator, is a payphone that asks for a dime. The desk is at the other end of the lobby.
- His mother: "Lonely men don't buy cigars for the whole counter." The best last line a mission could have.
- Pay: $39.80 to $159.80, "The city owes you".
- Standing 2.6 m from Mr. Hollis's marker I waited more than a minute of play until his scene began by itself: no prompt, no hint to step closer. The same as with Mrs. Pruitt. He was outside my pictures; not a missing person.

What the hour comes to: about 19 minutes of play for two missions and a coffee, on three starts of the game (two by Continue), not one unbroken hour. I was never bored after 26th Street, lost three times (Mrs. Pruitt, Mr. Hollis, the telephone), and stopped once by a fault (the mouse).

## The first hour again, 31 December (gameplay `3c1d288b2`, Low), broken off at 29th Street by a usage limit, not by the game

- 0:00 Mayhew speaks at once now ("that badge was so clean I could see me in it"), and at the coffee: "You still take it light? Some things they can't take off a man." Warm and right. This cures the dull start, as long as he is with you.
- 0:13 a coffee. 0:24 back on the street. From here he is gone (B44). **Confusing** at about 1:20: "Turn round, east", without a reason.
- Health stays at 100. The mouse lives.

## Police, 31 December (gameplay `2d5d62c58`, Low, seed 1974; seconds of play)

| Case | What happened |
|---|---|
| Wanted at one star, ran when spotted | pursuit, two officers left behind, lost him after about 32 s and 60 m, search called off. Good; perhaps a little easy: both were still 40 to 50 m away |
| One blow with officers just driven off, stood still | reported at once, car after 9 s, two officers walk up, "Pay off" offered, booked 39 s after the blow, $53.80 |
| One blow, passers-by only | two tries at two places: seen, but not reported in 64 and about 190 s. Not a fault in itself |
| Stole a car, sat in it | never arrested, 2 of 2 (B41) |
| Hid in a bar when spotted | booked through the wall, 2 of 2 (B42) |
| A fistfight right in front of an officer | not met: he had always just left |
| Booking card with four choices, UI's scrolling version | not in this build |

- Radio: "Central, we lost him at the station. Too many exits." with no station near (2 runs).
- After a night in the cell the mouse is dead again here (B28; UI's fix is not in this build).
- The stolen car creeps on by itself, 43 m with no key pressed, until it touches something (2 tries). An automatic does that; is it meant?
- The bar's stools are posts without seats on Low (1 look).

## Police, 25 December (gameplay `4a7e1f99a`, seed 1974, Low; seconds are seconds of play)

| Case | What happened |
|---|---|
| Killed a man by the hospital, W 30th and Ninth, then stood still | radio description after 12 s, a car after about 55 s, two officers get out 38 m off, walk over, booked 72 s after the killing |
| Stood there already wanted (2 tries) | a beat cop passing within about 10 m knows him, "Spotted", booked about 13 s later, both times |
| One blow, only passers-by about, beat cop 47 m off | called in after 42 s, a beat cop spots him, "Hands up", booked 86 s after the blow; a car had stopped 77 m away |
| One blow 7 m from a beat cop, then ran | reported the same second, "Pursuit", lost behind the block, a second cop finds him, a roadblock, lost again in the plaza by Penn Station, search called off by radio. A good chase |
| Pulled a driver out of a car and stayed in it | reported, two cars stop and two officers get out, "Spotted", a beat cop at 10 m when the run was cut off: no result |
| One blow on E 25th Street after midnight | seen by somebody; the run was cut off 10 s later: no result |
| Did nothing for 7.5 minutes (most of it in a doorway) | nobody bothered him, police 6 to 100 m away |

Not right yet:
- The radio says "over the fence" and "he's up on the roofs" while he runs along a flat street (1 chase, both lines).
- The bill for killing a man is $120 or a night in the tank; "Priors: None". One blow is $25 to $55.
- "Hands up" was offered in 1 of 4 arrests; in the others the prompt was "Pay off" until the card came.
- With four choices the booking card is taller than a 540-line window and its top is cut off.
- An innocent walker's health went 100, 97, 93 with no blow and no message (once in each of 2 walks); cause not found.
- The stolen car seems to have rolled from 33rd to 32nd Street with no key pressed (1 try, to be repeated).

## The world goes missing for one frame on High (integration `c96fa64fc`, WebGL2)

Every frame's clears and draws on the canvas were logged (`tools/playtest/empty-frame.js`, logs in `docs/playtest/logs`).
With automatic quality on, 6 of 6 starts have exactly one frame that clears and draws nothing, 2.5 to 2.6 s of play after control. In the two that also logged the quality level it steps 0 to 4 in those seconds; step 4 turns bloom and halation off, and the next frame is the empty one, with 4 links waiting: wet reflections, street steam, a helper, and the pass that puts the picture on the canvas. With `autoq=0`: 0 of 3.
So it comes with any step that rebuilds the post chain in play. This machine is slow enough to take four steps at once; a fast one may never take them. Not tried on WebGPU or on a real card. Not a resize. The earlier "2 of 9" by screenshots missed most of them (`img/T_empty_canvas.jpg`).

## Shops, 25 December (gameplay `fa2ccea6e` + `f1dfcf0f6`, seed 1974, Low)

Works: coffee 20¢, doughnut 15¢, a bialy in the Garment District, a plate at the stool $1.75 (health up 3), a frank 35¢ from the cart 27 m from the start during Mission 1, coffee cart, receipts, leaving, no money. Money falls to the cent each time.
Confusing: "Sit down and eat" covers "Shop" near the counter and names no price; with $0 he sits and nothing comes; no word when he drinks; "Use it" for a coffee; a wrench for a doughnut; no cart to be seen at the hot dog man (`img/R_hotdog_no_cart.jpg`, 1 look); he can walk behind Kaplan's counter and stand in the counterman; a phone inside the closed shop is offered outside.
On High (`look=hdr&gi=1`) the same shop is the best room seen so far: after paying `img/R_high_paid.jpg` (a coffee came; no plate in view, 1 look). The board says coffee 25¢, to go it is 20¢.
Reported to oversight: a seated customer at Kaplan's could be taken for a child from behind (picture held back, 1 look; seated guests are known to be drawn too small).

## Fights in numbers (oversight's rule: a passive player against two men lasts 10 to 12 s, one attacker at a time, a clear wind-up)
| Fight | Build | First hit | Passive player lasts | Clean hits a man takes |
|---|---|---|---|---|
| Mission 2, two movers, 11th floor | `a296b44a5` | about 2.5 s after the picture is back; wind-up 0.5 to 0.9 s | 4.4 s after the first hit, three hits (20, 14, 26), but he began with 60 health; not yet measured with 100 | 3 each (19 to 26 a hit); one gave up, one ran; won with 60 of 100 left. One attacker at a time: yes |
| Mission 2 again, full health | set 8 `1aebe37ae` | 2.5 s after the picture is back; wind-up 0.6 to 0.9 s | **8.6 s after the first hit, 11.1 s after the picture is back**: 20, 20, 14, 20, 27. Within the rule. From 60 health: 7.3 s after the first hit, four hits | not measured; one attacker at a time: yes |
| Mission 1, the stick-up man | set 8 `1aebe37ae` | never in 16 s of play | no limit | 1 (19) |
| Mission 1, the stick-up man | `0399aa33` | never in 2.5 minutes | no limit | 1 |
| "Break up the mugging", two men | `0399aa33` | never in 200 s | no limit | 1 hit, then he fled |

## What made me smile (do not break these)
- Teddy after losing to the movers: "Eleven floors down. One of us is taking the long way."
- Walter Hollis: "My furniture is a chair and a radio. I'm keeping both."
- His mother on the desk phone at two in the morning: "Short lady, worries a lot, fed you for thirty years?" and "Lonely men don't buy cigars for the whole counter."
- Mr. Lefkowitz to the police: "Yes, the Corwin. The night man hit him. Hit him good." And Mrs. Pruitt after: "In his slippers. He's proud of himself."
- The radio car "stuck behind a bus on Broadway".
- The elevator card: "It gets there. Don't rush it." The map card: "The street signs are honest. Mostly." The cab: "It won't wait all night."
- A bar on 22nd Street: "I asked for rye. This is a rumor of rye."
- The next train at four in the morning is 19 minutes off, and the arrival is a white station sign in the dark.
- "Car three, responding. If the car starts." and, dropping the case, "Complainant isn't sure what she saw."
- Two people cower and a third runs for the payphone when he hits someone.

- The coffee cart man, the fourth time: "The usual?"
- Eggs, potatoes and a cup of coffee set down on the counter in front of him.
- "Today: Chicken à la king. It was chicken on Sunday."
- The card before the film: "Turning the steam up on Thirty-Fourth", "Rolling the racks down Seventh".
- The hot dog cart at dusk: a striped umbrella, RED HOT, steam over it.
- The opening flight comes down out of the sunset over Madison Square (`img/W_opening_flight.jpg`).
- A closed beauty parlor at ten at night: wigs on stands, a price list, a wall clock, "Closed. Opens 9 a.m."
- He walked through the open door of the hat shop, and Teddy came in after him.

## Free roam, 25 December: a visitor with nothing to do
Two walks after Mission 2, WebGL2 Low, Sunday June 23 1974. First 4:42 to 8:37 AM on `dcde3ebf5`: Eighth Avenue from 35th to 42nd, Times Square, Broadway to 35th, 1.8 km. Then 8:24 to about 10:05 AM on `5b1ace231` with `look=hdr&gi=1`: Herald Square, 34th, Fifth Avenue to 31st, 0.7 km. Together 45 minutes at the machine, which was about 11 minutes of play.

| Question | Answer |
|---|---|
| First thing that happens unasked | after about 35 s of play a runaway clothes rack at 37th; on the second walk a payphone rings at once |
| How often | six offers in 11 minutes: the rack, monte at 42nd, the brothers at Herald Square, a tip about Penn Station, two ringing payphones |
| First food | a coffee cart after about 200 m, the Royal Cafeteria after 450 m, open at 5:45 AM |
| Is a wrong turn rewarded | at Herald Square, yes: two brothers at war over their dead father's hot-dog corner. At Times Square, no |

Stops you: dawn over Eighth Avenue; the brothers ("He's my brother. Pop's corner. Pop's permit. Pop's dead."); trucks with real names on them; shops that say when they open.
Breaks it: Times Square (B27); on Low the new light turns the morning to pale fog, `img/P_low_new_light.jpg` (top: before, bottom: new); "Say hello / Mouth off" jumps up at nearly every passer-by; the monte game holds on for more than a kilometre ("Go back and stay close" and a yellow line all the way to Herald Square); walking past the Empire State Building nothing tells you so.

## Seen working in play on `0399aa33` (integration `ced196e9` + set 5 + camera patch)
Mission 1 from the film to the end card (with one Continue in the middle, which brought back place, health, goal and Mayhew); Mayhew's talk on the way; the offer scene at 31st St with its choice; the hold-up; Lefkowitz's call and the radio; "Lose the police first"; the last talk with its own camera; the card for the next day; a hailed cab to 42nd St. `img/P_second_hour_good.jpg`

## Seen once, 31 December
- After Continue the map stood open and the game was paused, with no key pressed that I know of (`3c1d288b2`); 6 further starts did not do it.

## Seen once, 25 December evening
- A coffee shop he waited in past closing: its door tells him "Closed. Opens 6 a.m." from the inside (he can walk out), and he walked back in at 11 PM.

## Seen once: not reported until a second try confirms them
- Taking a car from its driver bare-handed goes out on the police radio as "a car stolen at gunpoint" (heard once; `police.ts:767` has one phrase for every carjacking). Gameplay.
- "Press E to talk." and "E Take cover" show while driving. UI, gameplay.
- Mayhew follows the stolen car on foot during Mission 1 and does not get in. `img/P_drive_companion_on_foot.jpg`. Gameplay.
- A woman punched in the street runs, then is strolling again within seconds about 5 m away; the woman next to her does not react. Sim, gameplay.
- Running into people on foot goes out on the radio as "a reckless driver", with the player's description. Gameplay.
- The cigar store in the Flatiron has a clerk and a counter but nothing to buy; the nearest of the 21 working shops is about 730 m from the start. Interiors, gameplay.
- A save made at the wheel comes back on foot in the middle of the road, the car gone (2 tries on 2 builds, the last on `a296b44a5`; money, health, place and time right). Engine, gameplay.
- "Go in" at a street-point shop is a menu read while standing in the traffic; there is no room to walk into. Interiors.
- Buying a second meal at full health for the moment takes the money and heals nothing. Gameplay.
- F9 is quick load (UI) and also the developer overlay (engine). From the code, not pressed yet.

- Gridlock at Fifth Ave and 23rd St: a bus, a wagon and a van stand in the crossing from about 8:56 to at least 9:12 PM on the clock (checked by vehicle id from 9:08), the player standing still at the curb. `img/P_gridlock_910.jpg`. Sim.
- Continue while inside a shop: for the first seconds the view is from the street, the front is shut and Mayhew's arm sticks through the door; the room comes later. The same for any save made indoors is likely but not seen. `img/P_continue_indoors_outside_view.jpg`. Engine, interiors.
- No way to ride a taxi (once it has come) or the subway: gameplay has `boardCab`, `enterSubway` and `rideSubwayTo`, and nothing in the UI or engine calls them (from the code; being tried in play). Gameplay, UI, engine.
- The simulation lists a 23rd St subway entrance at (-4, 5) where the street has none; people may walk into a wall there. Sim, exteriors.
- On the payphone list, picking "Radio cab dispatcher" opens "Send a cab" but the highlight jumps back to the first row. UI.

- He can walk about while the opening cutscene plays: with W held he moved 3.6 m and began play in the road. Engine.
- A phoned cab stops 56 m away round the corner and nothing says where it is. Gameplay, UI, sim.

- The mover on the eleventh floor finishes his line ("Stairs are that way, pal") outside the hospital. Audio, missions.
- With the gun up there is no crosshair or dot on any device. UI.
- Three shots in the Corwin lobby and nobody there reacts; two of the guests stand on the sofa. Sim, interiors. `img/B17_pad_and_webgpu.jpg`
- Another tab in front pauses the game and the clock stops; the paused map lays itself out again at 520x900, 1600x500 and 640x360 (1 run). Good, nothing to fix. Resizing during play is right too, at 520x900, 1600x500 and back (`img/P_resize_in_play.jpg`).
- Rain, looked at with a save changed by hand to rain (integration `374d4226`, a build for pictures only, WebGL2 Medium, 9:11 PM): rain at 0.65 and 12,000 drops drawn, yet none can be seen in a 960x540 picture; the sky stays clear and purple; nobody has an umbrella or hurries. 1 run. Weather, sim.
- Sound: street and footsteps have signal while playing, and pausing suspends the sound. Nothing can be heard on this machine: the output has a guard that mutes it when frames come too slowly. Mute and the volume sliders are not tested.
- One hour without a reload (`98796cbf`, WebGL2 Low, about 2 km on foot, 8:30 PM to 2:26 AM): no crash, no card, no error that repeats. Memory (JS heap) averaged 394 MB in the first ten minutes and 468 in the last; the lowest value of each stretch went from 369 to 441. It rose with new streets and did not run away; whether it goes on rising after the hour is not known. The longest frames stayed about 1.5 to 1.9 times the usual one all the way through. PERF.
- After midnight in Mission 1 the clock says "2:26 AM FRI JUN 21" again: the story holds the date until the mission is done. Mayhew follows him 2 km through the night and never says a word about it. Narrative, gameplay.
- "Phone 10¢" shows through the wall while he stands in the candy store. UI, gameplay.
- The stick-up man in Mission 1 aims at the desk for 2.5 minutes while Teddy boxes the air in front of him, never fires, and gives up after one punch. The guests sit through it. 1 try, `0399aa33`. Gameplay, sim.
- Mr. Lefkowitz reports the Corwin lobby to the police; radio cars search for about 45 clock minutes and nobody comes into the lobby, where Teddy stands the whole time. 1 try. Gameplay, sim.
- Cab list: "Hotel Pennsylvania (ballroom, lobby)" and "Mercy's, Herald Square (department store: lunch counter, fur salon)" still carry the writers' notes. UI, narrative.
- Opening film on `0399aa33`: no longer in the tree, faces are in the picture, the newsstand shot is good; in the medal close-up his hand hovers beside the medal. 1 run. UI, characters.
- Walking 110 m the wrong way in Mission 1, and hitting two strangers beside him: Mayhew says nothing. The route hint also disappears down there. 1 try. Gameplay, narrative.
- The candy store and the cigar store by the start are open and staffed and sell nothing; the nearest shop that sells is 725 m away. Gameplay, interiors.
- At 960x540 "Hang up" slides off the bottom of the phone list once a call is open. The dispatcher reads "Late" and comes anyway. UI.
- The health note reads "ARM_R · WOUND". UI.
- At 42nd and Eighth the "Subway, 35¢" prompt is in front of a grocer's window; no stairs to be seen there. Exteriors, gameplay.
- The mover's last line plays on outside the hospital after a defeat (3 of 3 defeats looked at, three lines). Gameplay, audio.
- Knocked out while crouching, he wakes at the hospital still crouching. 1 try. Gameplay.
- Quit while wanted in Mission 1's last step and Continue: place, health, money and goal right, clock back 29 minutes to the start of the step; the last talk then starts although he is still wanted, where before it said "Lose the police first". 1 try. Gameplay.
- High, first half minute after the opening: 2 of 15 pictures all black with the HUD up, 0 of 16 later (`5b1ace231` + the pillar fix). Integration, loading.
- Running down a coffee cart on foot goes out on the radio as "a reckless driver" (again). Gameplay.
- "Whose Corner Is It?" ends with "Your cut $0.00" while the money on screen climbs to $50 more. 1 try. Gameplay, UI.
- 42nd Street on High: a row of men in the same blue shirt and tie along the sidewalk. 1 picture, soon after loading. Characters, sim.
- Gauze used at full health is gone for nothing. Gameplay.

## Says it, does it
Every item he carries in Mission 1, every button pressed with the mouse (build: `0e6d662a`, WebGL2 Low). The wheel with keys, mouse and pad.

| Where | Item | It says | It does |
|---|---|---|---|
| Wheel | Hands, Boone .22 | puts it in his hand | yes, keyboard and mouse, and pad (patched) |
| Wheel | arrow keys, number keys | nothing promised | nothing (2 tried once) |
| Pockets | Gauze and tape | Use it | yes (patched): 93 to 100 health, one gone |
| Pockets | Boone .22 | Take in hand / Put away | yes (patched); Put away pressed, Take in hand only through the wheel |
| Pockets | Gauze, .22, cartridges | **Drop it** | **no: "Not in the game yet"**, 3/3 |
| Pockets | .22 cartridges | "(box of 50) x6" | it is 6 rounds, not 6 boxes |
| Pockets | Corwin pass key, master key ring | no button | right |
| Pockets | the line at the bottom | "Tap an item for details" | touch wording on a keyboard |

From the data, not tried in play: cruller, ham on a roll, candy bar, chewing gum, cigar, wine and rye are sold but are plain objects that cannot be eaten or drunk. Aspirin ("steadies aim"), cigarettes, ice and the newspaper are used up for no effect by gameplay's `use()`; the patch gives them no "Use it" button.

## Steps
- **B22** Office lobby 40 m up the block from the Flatiron: go in, stand by the window left of the door, look into the room. `img/P_camera_lobby_before_after.jpg`. Tests in `tests/cameraGlass.test.ts`.
- **B23** From the start go to the prow of the Flatiron (door at x -3.5, z -12.6) and walk in.
- **B21** Continue in Mission 2, ride to 11, lose the fight, Carry on, hold W. `respawnAt` in `main.ts` moved him before the street there had its colliders; a load already waits for them, now this does too. The mid-mission retry (`retryCheckpoint` in `main.ts`) has the same gap in the code; not seen in play.
- **B19** Continue in Mission 2 at "Go into Hotel Corwin, 11th floor", stand at the elevator, E, 11, touch nothing. `Elevators.ts` moved him when the ride began; now 0.4 s before it ends. Test in `tests/elevators.test.ts`.
- **B18** Outside Tenth Avenue Hospital hold E at one man until he swings, do not fight back, Carry on. A brawl ends at 25 m, and the hospital was nearer. `img/B18_hospital_again.jpg`.
- **B17** `main.ts` host `act` had no `equip` and answered "Not in the game yet"; `use` did not exist. Gameplay's `equip()` and `use()` were ready.
- **B16** The wheel lets go of the mouse itself; the browser reports it a moment later, and if the wheel is closed by then `src/ui/index.ts` takes it for the player's Esc and pauses to the map. Nothing took the mouse back. Fix: `Modal.ts`, `ui/index.ts`, `Input.capture()`.
- **B13** `Outcomes.ts`: the hospital card gets a Retry, the release card was passed `null`. `img/B13_custody_no_retry.jpg`, `img/B13_after_arrest_map.jpg`.
- **B14** In the road: royal_cafeteria, penny_lantern, baxter_lowe_menswear, eighth_ave_outlet, eighth_ave_loan, krause_hardware, newsstand_herald, drugstore_34, liquor_9th, gun_shop_38, pennsylvania_cigar. The address resolves to the intersection (`doorsOfShops` in `main.ts`, `ShopDoors.ts`).
- **B09** New game, touch nothing. Shot numbers are from `content/cutscenes/m01_opening.json`. s1 at 6.5 to 8.5 s: in the tree. s4 (scripted: his hand on the medal through the shirt): his belt, with the shirt cutting through the trousers. s5 (scripted: over his shoulder, Mayhew's grin): Teddy's back from belt to neck, Mayhew hidden from the chest up. `img/B09_opening_low.jpg`.
- **B10** `src/gameplay/outcomes.ts` HOSPITALS, `src/gameplay/data/defaults.ts` stations. Fix in `src/main.ts` respawnAt and `sidewalkSpot` in `src/sim/index.ts`; test `tests/respawnSpots.test.ts`.
- **B11** `main.ts` gave control back once the street's colliders were ready; the room's floor comes later. Repeat with `tools/playtest/continueTrace.cjs`.
- **B12** Sky patch, clear, June 21: 83/86/96 at 8:15, 36/33/43 at 8:30, 112/102/130 at 8:40, 144/125/153 at 9:03. `img/P_sky_815_903.jpg`.
- **B08** Payphone outside the Flatiron on Fifth (-4, -1) → Radio cab dispatcher → Send a cab. `content/npc_archetypes/cab_driver.json` gives the prop `"cab (vehicle_role.cab)"`; `src/sim/archetypes.ts` accepted only an exact `"cab"` and fell back to `car`. Test: `tests/cabDrivers.test.ts`. Also wrong: gameplay ignores `hailCab()` returning false for this call (`src/gameplay/index.ts:723`), so with no free cab nearby the caller is still told one is coming. `img/B08_cab_on_its_way.jpg`.
- **B00** New game, skip the scene, Esc → System → Saves → Slot 1 → Save, reload the page, Continue. The save says M1 is `active`; `MissionRuntime` only begins `available` missions and nothing resumes an active one. By the code autosaves carry the same state (every 90 s and on leaving), but only a manual save was tried. Fix: `src/mission/MissionRuntime.ts` (`capture`, `loaded`, `resumeSaved`) and a `mission` save section in `src/main.ts`; test `tests/missionSaved.test.ts`. A main mission resumes at its saved objective, or from the top for an older save. The walk also goes on at the corner it had reached (`0f0af53a`). Sweep (`tools/playtest/saveHook.cjs`, `saveSweep.cjs`): 31 saves over M1 and M2 up to the eleventh-floor fight, mid-fight included; all come back right except B10 and B11. Not covered: saves in a car, M2's last steps. Pictures: `img/B00_*`.
- **B01** Title → Settings (or Profiles & saves). The hub is a 34–62% dark sheet and nothing hides the title below it. Fix: `src/ui/theme.css`. Pictures: `img/B01_settings_before.jpg`, `img/B01_settings_after.jpg`.
- **B02** Connect a pad whose id is "Xbox Wireless Controller (… Vendor: 045e …)" (simulated here, no real pad tried). `padFamily` matched "wireless controller" as PlayStation before it looked for Xbox. Fix: `src/input/Gamepad.ts`. Picture: `img/B02_xbox_pad_shows_playstation.jpg`.
- **B03** In play press M, then M again. Fix: `src/ui/screens/PauseHub.ts`.
- **B04** New game on keyboard, skip the scene, wait for the help box. `move` and `look` had no key or pad wording, so the touch line was used. Fix: `src/ui/hud/Onboarding.ts`. Picture: `img/B04_touch_text_on_keyboard.jpg`.
- **B05** Window 960x540, New game, wait for the route box while Mayhew talks. Picture: `img/B05_subtitle_under_map_960.jpg`.
