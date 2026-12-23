Story run: missions 1 to 2, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 159 | M1.start cutscene: m01_opening | PASS | watched to the end, 7 of 7 shots photographed, 46 s long |  | 2038 |
| 177 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2361 |
| 342 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 303 m in 90 game s; HUD "Walk up Broadway with Mayhew" [94 game s] |  | 2662 |
| 424 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 163 m in 49 game s; HUD "Walk up Broadway with Mayhew" [51 game s] |  | 3134 |
| 553 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 172 m in 51 game s; HUD "Walk up Broadway with Mayhew" [57 game s] |  | 6643 |
| 636 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 78 m in 24 game s; HUD "Walk up Broadway with Mayhew" [26 game s] |  | 6515 |
| 703 | M1.o3 cutscene: m01_offer | PASS | watched to the end, 7 of 7 shots photographed, 47 s long |  | 6584 |
| 705 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | played as a cutscene |  | 6540 |
| 733 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 56 m in 12 game s; in by the door ("Go in"); HUD "Talk to Mrs. Pruitt in the lobby" [15 game s] |  | 6622 |
| 794 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 0.7 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [58 game s] |  | 3199 |
| 807 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 2 m; to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [6 game s] |  | 3169 |
| 971 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; SKIPPED the fight (not over after 150 game s and 362 blows); put down by the bot (RIGGED) [157 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 3109 |
| 1016 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 39 game s, nobody stopped him; HUD "Back behind the desk" [40 game s]; REPORTED to the police: assault (callbox) |  | 3113 |
| 1128 | M1.o8 dialogue: Back behind the desk | PASS | HUD "Back behind the desk"; WALKED in 0 m in 0 game s; already in it; waited 58 game s for the police to give up; the scene waited; walked up from 3 m; char.odessa_pruitt 1.7 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [109 game s] |  | 6503 |
| 1132 | M1 dusk_on_broadway ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M1.o7); before anyone has looked at the pictures; {"status":"done","act":1} |  | 6551 |
| 1146 | M2 night_desk begins | PASS | available, act 1, 1974-06-22 |  | 6619 |
| 1213 | M2.o1 dialogue: Read the notice on the mailboxes | PASS | HUD "Read the notice on the mailboxes"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.bernard_ostrow 1.3 m, char.odessa_pruitt 1.3 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [61 game s] |  | 3294 |
| 1272 | M2.o2 cutscene: m02_crullers | PASS | watched to the end, 9 of 9 shots photographed, 39 s long | [stage] char.vic_prentiss failed to build TypeError: Cannot read properties of undefined (reading 'dispose')
    at $i.dispose (http://localhost:4746/assets/Character-2xGzEfRk.js:1:114704)
    at $i.b | 3421 |
| 1274 | M2.o2 dialogue: Meet the 'new management' | PASS | played as a cutscene |  | 3430 |
| 1304 | M2.o3 enter_interior: Check on Mr. Hollis, 11th floor | PASS | to interior.corwin_floor11: WALKED in 1 m in 0 game s; elevator to 11; HUD "Talk to Mr. Hollis, room 1112" [13 game s] |  | 3489 |
| 1353 | M2.o4 dialogue: Talk to Mr. Hollis, room 1112 | PASS | walked to room_1112, 16 m; HUD "Talk to Mr. Hollis, room 1112"; WALKED in 0 m in 0 game s; already in it; char.walter_hollis 8.7 m; room room_1112 (interior.corwin_floor11): 11 m2, 2 places, 45.4 m above the street;  [7 game s] |  | 2207 |
| 1373 | M2.o4b combat: Throw Prentiss's 'movers' off eleven | PASS | 2 of them, melee; FOUGHT with fists: 16 blows in 7 game s;  [14 game s] |  | 2275 |
| 1419 | M2.o4c dialogue: Check Mr. Hollis is all right | PASS | HUD "Check Mr. Hollis is all right"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 6 m; char.walter_hollis 2.1 m; room floor11_corridor (interior.corwin_floor11): 28 m2, 0 places, 45.4 m above the street;  [43 game s] |  | 2293 |
| 1434 | M2.o5 enter_interior: Back to the desk, lobby | PASS | to interior.corwin_lobby: WALKED in 1 m in 0 game s; elevator to L; HUD "Answer the desk phone" [12 game s] |  | 5678 |
| 1463 | M2.o6 dialogue: Answer the desk phone | PASS | walked to the desk, 6 m; HUD "Answer the desk phone"; WALKED in 0 m in 0 game s; already in it; nobody to see; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [25 game s] |  | 5730 |
| 1475 | M2.o7 wait: Use the desk to wait for 11 p.m. | PASS | to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Use the desk to wait for 11 p.m." [4 game s] |  | 4057 |
| 1479 | M2 night_desk ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":1} |  | 5645 |
