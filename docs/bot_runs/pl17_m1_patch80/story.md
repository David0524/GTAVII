Story run: missions 1 to 1, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 140 | M1.start cutscene: m01_opening | PASS | watched to the end, 7 of 7 shots photographed, 46 s long |  | 2328 |
| 152 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2605 |
| 273 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 303 m in 90 game s; HUD "Walk up Broadway with Mayhew" [92 game s] |  | 2778 |
| 374 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 168 m in 50 game s; HUD "Walk up Broadway with Mayhew" [57 game s] |  | 6879 |
| 561 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 161 m in 50 game s; HUD "Walk up Broadway with Mayhew" [52 game s] |  | 6997 |
| 692 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 84 m in 26 game s; HUD "Walk up Broadway with Mayhew" [26 game s] |  | 3629 |
| 790 | M1.o3 cutscene: m01_offer | PASS | watched to the end, 7 of 7 shots photographed, 47 s long |  | 3161 |
| 792 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | played as a cutscene |  | 3151 |
| 835 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 53 m in 11 game s; in by the door ("Say hello"); HUD "Talk to Mrs. Pruitt in the lobby" [26 game s] |  | 3166 |
| 897 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 0.6 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [58 game s] |  | 3103 |
| 923 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 4 m; to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [5 game s] |  | 3179 |
| 940 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 3 blows in 3 game s;  [7 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 3123 |
| 985 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 39 game s, nobody stopped him; HUD "Talk to Mrs. Pruitt by the desk" [40 game s]; REPORTED to the police: assault (callbox) |  | 3123 |
| 1097 | M1.o8 dialogue: Talk to Mrs. Pruitt by the desk | PASS | HUD "Talk to Mrs. Pruitt by the desk"; WALKED in 0 m in 0 game s; already in it; waited 55 game s for the police to give up; the scene waited; walked up from 6 m; char.odessa_pruitt 2.6 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [107 game s] |  | 6342 |
| 1102 | M1 dusk_on_broadway ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":1} |  | 6403 |
