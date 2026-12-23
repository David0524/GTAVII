Story run: missions 1 to 1, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 116 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2475 |
| 131 | M1.o1 dialogue: Meet Mayhew at the Flatiron | PASS | char.carl_mayhew 1.6 m;  [10 game s] |  | 2741 |
| 237 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 331 m in 56 game s; HUD "Walk up Broadway with Mayhew" [59 game s] |  | 2910 |
| 275 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 161 m in 28 game s; HUD "Walk up Broadway with Mayhew" [28 game s] |  | 3003 |
| 319 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 168 m in 28 game s; HUD "Walk up Broadway with Mayhew" [29 game s] |  | 3062 |
| 342 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 81 m in 14 game s; HUD "Hear him out, Broadway & 31st" [17 game s] |  | 3087 |
| 387 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | the scene waited; walked up from 15 m; char.carl_mayhew 4.9 m;  [38 game s] |  | 3002 |
| 402 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 39 m in 9 game s; in by the door ("Go in"); HUD "Talk to Mrs. Pruitt in the lobby" [11 game s] |  | 3021 |
| 463 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 0.7 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [57 game s] |  | 2842 |
| 470 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [3 game s] |  | 2860 |
| 481 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 2 blows in 1 game s;  [3 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 2879 |
| 510 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 24 game s, nobody stopped him; HUD "Back behind the desk" [24 game s] |  | 2809 |
| 527 | M1.o8 dialogue: Back behind the desk | PASS | char.odessa_pruitt 0.4 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [14 game s] |  | 2858 |
| 531 | M1 dusk_on_broadway ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":1} |  | 2867 |
