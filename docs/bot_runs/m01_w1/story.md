Story run: missions 1 to 1, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 580 | M1.start cutscene: m01_opening | PASS | watched to the end, 7 of 7 shots photographed, 53 s long | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn [characters] character:char.teddy_arce:74: staged build still running after 6000 ms (sliced, 11 stages so far) | 3175 |
| 611 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 3181 |
| 656 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 24th St: WALKED 88 m in 26 game s; HUD "Walk up Broadway with Mayhew" [28 game s]; HIT by sedan at 3.4 m/s, its own 0, at -11.1,-29.5, he -11.3,-28.2, stops held 0 |  | 3507 |
| 748 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 25th St: WALKED 95 m in 30 game s; HUD "Walk up Broadway with Mayhew" [32 game s] |  | 3812 |
| 822 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 89 m in 28 game s; HUD "Walk up Broadway with Mayhew" [30 game s] |  | 3921 |
| 930 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 168 m in 51 game s; HUD "Walk up Broadway with Mayhew" [53 game s] |  | 4477 |
| 1007 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 29th St: WALKED 89 m in 26 game s; HUD "Walk up Broadway with Mayhew" [28 game s] |  | 4430 |
| 1072 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 87 m in 26 game s; HUD "Walk up Broadway with Mayhew" [28 game s] |  | 3968 |
| 1131 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 87 m in 26 game s; HUD "Walk up Broadway with Mayhew" [26 game s] |  | 4295 |
| 1395 | M1.o3 cutscene: m01_offer | PASS | watched to the end, 7 of 7 shots photographed, 54 s long |  | 4029 |
| 1398 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | played as a cutscene |  | 4033 |
| 1436 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 54 m in 11 game s; in by the door ("Go in"); HUD "Talk to Mrs. Pruitt in the lobby" [16 game s] |  | 4600 |
| 1523 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 1.1 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 10 places, 0 m above the street;  [17 game s] |  | 3763 |
| 1547 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 2 m; to interior.corwin_lobby: nothing to walk to, the step was over; HUD "Stop the stick-up at the desk" [5 game s] |  | 3840 |
| 1572 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 18 blows, guard up 6 times in 15 game s, health 89;  [16 game s] |  | 3954 |
| 1628 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | out after him; he is npc.deuce_crowd, 8 m off; 42 game s, nobody stopped him; HUD "Go into Hotel Corwin" [43 game s]; REPORTED to the police: assault (callbox) |  | 4145 |
| 1753 | M1.o8 dialogue: Check on Mrs. Pruitt in the lobby | PASS | HUD "Go into Hotel Corwin"; WALKED in 8 m in 3 game s; in by the door ("Go in"); the scene waited; walked up from 3 m; char.odessa_pruitt 1.1 m, char.mr_lefkowitz 0.7 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 10 places, 0 m above the street;  [28 game s] |  | 3974 |
| 1759 | M1 dusk_on_broadway ends | PASS | PLAYED; 1 of 19 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":1} |  | 4027 |
