# Movement: before and after

- `street_old_new.mp4` (8 s, High, WebGL2, 15:00, no clouds): left the old walks, right the new movement, the same twelve people at the same instant, both drawn from one run at W 23rd. From 55c297812.
- `street_sheet.jpg`: three moments of it.

People, places, speeds, stops, traffic and light are the same on both sides. "Old" switches the captured walks and stands off in today's game; it is not an old build.
References: the walks are captured people (100STYLE, CC BY 4.0, https://zenodo.org/records/8127870; ACCAD, CC BY 3.0; Rocketbox, MIT). What New Yorkers of the time did, wore and carried: `docs/refs/movement-footage.md`. All sources: `docs/refs/movement.md`.

## The side view in the running game (24 December, evening)

- `side_game.mp4` (18 s, 30 frames a second, High, WebGL2): six people one at a time, camera level at 4 m, the captured performer's skeleton beside each at the same moment of the same stride. Teddy, Delphine and passer-by 5 were filmed from 187aef42f; passers-by 29 and 3 and Nick from 0346bbeb8.
- `side_game_steps.jpg`: twelve pictures of one full stride for each. The red mark is one spot of the pavement: a foot that holds stays on it.
- `teddy_back.mp4` (10 s): Teddy from behind at 3.4 m; stands, walks, stops, goes on with a slight turn. From 187aef42f.
- `start_stop_turn.mp4` (10 s): a passer-by walks, stops, turns round and walks back, from the side; filmed again on 25 December after the stops were smoothed. The light changes because clouds pass.
- Foot slide while standing on it, `npx tsx tools/characters/foot-slide.ts`: 0.1 to 0.2 cm a step; passer-by 3 0.8, at worst 2.1.

## Posture (after the fix of 24 December)

- `posture_side.mp4` (6 s) and `posture_side_sheet.jpg`: six people from the side, each beside the captured performer's own skeleton at the same moment of the same stride. Drawn from the game's own bodies and animation code by `tools/characters/side-film.ts` and `.py`, not by the game's renderer: gray, no textures.
- The numbers: `npx tsx tools/characters/posture.ts`; the test: `tests/posture.test.ts`.

## Nick's walk (24 December, night)

- `nick_walk.mp4` (3 s) and `nick_walk_steps.jpg`: Nick from the side in the running game, High, from 02c51a50b with `?heavywalk`. Released by oversight the same night: on for Nick and about a quarter of heavy builds (`?noheavywalk` switches it off).

## Nick in a talk (25 December)

- `nick_talk.mp4` (21 s, 30 frames a second, High, WebGL2, 15:00, no clouds) and `nick_talk_sheet.jpg`: take two, with his own figure (characters). Nick talks, tugs his cuffs while Delphine makes her case, waits a breath before he answers (their lines from "Two bankers"; no sound, the lips are estimated from the text). Filmed from 998f01323. One fault in it, mended since: about 8 s in, his folded forearms sink into his belly.
- In numbers: `npx tsx tools/characters/presence.ts`: 90 seconds, five weight shifts, feet slide under 1 cm, no two seconds alike but quiet standing. His hands move 60% of the time while he talks and 7% while he listens; filmed people 48% and 17% (`docs/refs/movement-footage.md`).
- Sources: standing 100STYLE (CC BY 4.0), talking, listening and nods Rocketbox (MIT); the folded hands are written by hand over a filmed trunk.

## Waiting, and from the front (25 December)

- `teddy_waits.mp4` (18 s): Teddy waits on the corner, for the opening (`wait_corner`): hands in the pockets, his weight from one leg to the other, a look up the avenue, his medal between his fingers. From 998f01323.
- `front.mp4` (8 s): Nick, Teddy, Delphine and passers-by 24 and 3, one after the other, walking toward the camera.

## After a shot, and up a fire escape (25 December)

- `reactions.mp4` (5 s): three people in the second after a shot: one starts and crouches down, one covers her head and then points, one leaps aside and lands. From 998f01323.
- `fire_escape.mp4` (44 s, twice as fast as life): W 23rd No. 669 with the game's own keys and colliders: the jump for the hanging ladder, over the rail, along the platforms and up to the fourth floor. It stops there because the time for filming ran out. From 998f01323 with exteriors 1's fire escapes (9b1403e7b).

## Breakfast at a counter (31 December)

- `breakfast.mp4` (16.8 s, 24 frames a second, WebGL2, no clouds) and `breakfast_sheet.jpg`: a man of 59 at Mercy's counter eats eggs and potatoes and drinks his coffee; three others eat beside him, the counterman stands behind. The plate empties in stages, the index finger goes through the cup's handle, the fork reaches the lips.
- Staged: the guests (seeds 274, 440, 208, 9) were placed and told what to do, and it is cut together from two takes. Shot on movement's 7d45e4dc8 with crowd-74, food-74 (with its steam) and characters-74-hair merged in locally. All 404 frames were looked at, small, and twelve of them large.
- Faults seen in it that belong to the clothes: small white slits in the purple jacket's sleeve, bits of the blue shirt through the mustard jacket's shoulder, ragged cuff edges.
- `Character.eat(place, told)`; drawn without the game by `tools/characters/meal-sheet.ts` and `.py`.

## Weight in the walk, living fingers (31 December)

- `walk_weight.mp4` (8 s, 30 frames a second, High, WebGL2, clear) and `walk_weight_sheet.jpg`: Teddy and two passers-by walk along a sidewalk at 1.35 m/s, then his hand from the side. Staged: they were placed and sent along. Movement 154a22b04. All frames were looked at, small; four large.
- The numbers against measured people: `docs/refs/movement-keyed.md`, section 11.
- Seen in it, not the movement's: dark stains on Teddy's trousers.

## A shot in the street (31 December)

- `shot_in_the_street.mp4` (9 s, 30 frames a second, High, WebGL2, clear) and `shot_in_the_street_sheet.jpg`: the game's own passers-by, not staged; one second in, the film script tells the sim that a gun was fired there (`sim.emit gunfire`; nobody is seen shooting). They duck, put up their hands, crouch under a briefcase; some walk off. Movement 4f87d613b with the car doors.
- An earlier take where nobody reacted had used the wrong call (`sim.street` with a shot counts only for whom it hits). All frames were looked at, small; four large.

## Delphine on the sidewalk (31 December)

- `delphine_talk.mp4` (18 s, same settings) and `delphine_talk_sheet.jpg`: she walks up, stops, listens, answers. Staged: both were placed and told what to do. All frames were looked at, small.

## Onto a stool and off again (31 December)

- `stool.mp4` (14.3 s, 30 frames a second, High, WebGL2) and `stool_sheet.jpg`: a man walks into Mercy's, backs onto a stool beside another guest, turns to the counter, sits, turns out again, gets up and walks on. Movement 4f87d613b with integration 4ce397cad merged; the three people were placed and told what to do, nobody in the game does this by himself yet. All 428 frames were looked at, small.
- Nobody can stand between a fixed stool and its counter: an earlier take had him inside the counter. How it is made: `docs/refs/movement-keyed.md`, "Onto a stool at a counter".
- Seen in it, not the movement's: gray stains on his light trousers.

## Into a car and out again (30 December)

- `car_door.mp4` (9 s, 30 frames a second, High, WebGL2, 15:00, no clouds) and `car_door_sheet.jpg`: Teddy walks up to a parked car, opens the door by its handle, gets in and draws it shut; gets out and lets it swing shut behind him. Then from the sidewalk: in by the other door and across the bench. In the running game with `patches/car-doors.patch` on movement's 8ffdcd094. The driver's side was filmed after the last two repairs (he fell 20 cm onto the road; the lens stood so near that he was hidden), the sidewalk before them; neither shows there.
- Written by hand after the car's own handle, door edge and inside pull; the numbers: `tests/door-hand.test.ts`.
