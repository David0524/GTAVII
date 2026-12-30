Story run: missions 1 to 1, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 116 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2231 |
| 134 | M1.o1 dialogue: Meet Mayhew at the Flatiron | PASS | char.carl_mayhew 1.6 m;  [11 game s] |  | 2448 |
| 211 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 306 m in 52 game s; HUD "Walk up Broadway with Mayhew" [53 game s] |  | 2808 |
| 275 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 166 m in 28 game s; HUD "Walk up Broadway with Mayhew" [33 game s] |  | 3068 |
| 567 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 166 m in 30 game s; HUD "Walk up Broadway with Mayhew" [32 game s] |  | 6755 |
| 619 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 85 m in 15 game s; HUD "Hear him out, Broadway & 31st" [17 game s] |  | 6412 |
| 656 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | char.carl_mayhew 1.6 m;  [20 game s] |  | 6419 |
| 884 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: SKIPPED the way there (to the door: stuck 10.8 m short, after 299 m), JUMPED (door); HUD "Talk to Mrs. Pruitt in the lobby" [224 game s] |  | 3169 |
| 946 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 1.1 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [59 game s] |  | 3064 |
| 954 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [2 game s] |  | 3063 |
| 965 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 2 blows in 1 game s;  [3 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 3035 |
| 997 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 27 game s, nobody stopped him; HUD "Back behind the desk" [27 game s] |  | 3030 |
| 1014 | M1.o8 dialogue: Back behind the desk | PASS | char.odessa_pruitt 1.1 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [14 game s] |  | 3094 |
| 1019 | M1 dusk_on_broadway ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M1.o4); before anyone has looked at the pictures; {"status":"done","act":1} |  | 3102 |
