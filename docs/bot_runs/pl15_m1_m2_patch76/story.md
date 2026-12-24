Story run: missions 1 to 2, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 163 | M1.start cutscene: m01_opening | PASS | watched to the end, 7 of 7 shots photographed, 46 s long |  | 2274 |
| 177 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2596 |
| 349 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 310 m in 97 game s; HUD "Walk up Broadway with Mayhew" [102 game s] |  | 6307 |
| 438 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 160 m in 48 game s; HUD "Walk up Broadway with Mayhew" [52 game s] |  | 6505 |
| 526 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 169 m in 50 game s; HUD "Walk up Broadway with Mayhew" [56 game s] |  | 6950 |
| 572 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 76 m in 23 game s; HUD "Walk up Broadway with Mayhew" [24 game s] |  | 4044 |
| 635 | M1.o3 cutscene: m01_offer | PASS | watched to the end, 7 of 7 shots photographed, 47 s long |  | 3037 |
| 637 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | played as a cutscene |  | 3040 |
| 666 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 56 m in 12 game s; in by the door ("Go in"); HUD "Talk to Mrs. Pruitt in the lobby" [15 game s] |  | 3104 |
| 727 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 0.8 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [58 game s] |  | 2921 |
| 741 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 2 m; to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [5 game s] |  | 2982 |
| 757 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 2 blows in 2 game s;  [6 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 3010 |
| 801 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 39 game s, nobody stopped him; HUD "Talk to Mrs. Pruitt by the desk" [40 game s]; REPORTED to the police: assault (callbox) |  | 2934 |
| 912 | M1.o8 dialogue: Talk to Mrs. Pruitt by the desk | PASS | HUD "Talk to Mrs. Pruitt by the desk"; WALKED in 0 m in 0 game s; already in it; waited 55 game s for the police to give up; the scene waited; walked up from 5 m; char.odessa_pruitt 1.9 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [107 game s] |  | 2955 |
| 916 | M1 dusk_on_broadway ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":1} |  | 2967 |
| 940 | M2 night_desk begins | PASS | by the card "Nothing doing todayThe next job is on Saturday. The next dayJune 229:00 PM Go straight there, or keep the time for yourself. Go there nowSta", Go there now; to its start: WALKED in 0 m in 0 game s; already in it; active, act 1, 1974-06-22 |  | 2960 |
| 966 | M2.o1 dialogue: Read the notice on the mailboxes | PASS | char.bernard_ostrow 0.7 m, char.odessa_pruitt 1.9 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [22 game s] |  | 3031 |
| 1024 | M2.o2 cutscene: m02_crullers | PASS | watched to the end, 9 of 9 shots photographed, 39 s long |  | 3018 |
| 1026 | M2.o2 dialogue: Talk to the 'new management', lobby | PASS | played as a cutscene | [stage] char.vic_prentiss failed to build TypeError: Cannot read properties of undefined (reading 'dispose')
    at ea.dispose (http://localhost:4887/assets/Character-Bx8sDYyd.js:1:114831)
    at ea.b | 3031 |
| 1055 | M2.o3 enter_interior: Check on Mr. Hollis, 11th floor | PASS | to interior.corwin_floor11: WALKED in 1 m in 0 game s; elevator to 11; HUD "Talk to Mr. Hollis, room 1112" [12 game s] |  | 3049 |
| 1116 | M2.o4 cutscene: m02_shipmate | PASS | watched to the end, 8 of 8 shots photographed, 36 s long |  | 3896 |
| 1117 | M2.o4 dialogue: Talk to Mr. Hollis, room 1112 | PASS | spoken to on the way there; HUD "Talk to Mr. Hollis, room 1112"; WALKED in 0 m in 0 game s; already in it; played as a cutscene |  | 5748 |
| 1144 | M2.o4b combat: Fight the two movers in the corridor | PASS | 2 of them, melee; FOUGHT with fists: 8 blows in 4 game s;  [11 game s] |  | 6577 |
| 1146 | M2 failed at o4b | FAIL | card " Done and done Dusk on Broadway Time7:56Witnesses1HeatClean "; retried |  | 6607 |
| 1156 | M2 Retry on the card | PASS | Enter on the fail card |  | 6410 |
| 1179 | M2.o4b combat: Fight the two movers in the corridor | PASS | 2 of them, melee; FOUGHT with fists: 12 blows in 6 game s;  [13 game s] |  | 6663 |
| 1183 | M2 failed at o4b | FAIL | card " Night Desk · Failed Cut Walter is dead. Time0:14WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3781 |
| 1193 | M2 Retry on the card | PASS | Enter on the fail card |  | 5691 |
| 1196 | M2.o4b combat: Fight the two movers in the corridor | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 5658 |
| 1213 | M2.o4c dialogue: Check on Mr. Hollis at his door | PASS | spoken to on the way there; HUD "Fight the two movers in the corridor"; WALKED in 0 m in 0 game s; already in it; char.walter_hollis 2 m; room floor11_corridor (interior.corwin_floor11): 28 m2, 2 places, 45.4 m above the street;  [14 game s] |  | 2929 |
| 1228 | M2.o5 enter_interior: Back to the desk, lobby | PASS | to interior.corwin_lobby: WALKED in 1 m in 0 game s; elevator to L; HUD "Answer the desk phone" [11 game s] |  | 5978 |
| 1257 | M2.o6 dialogue: Answer the desk phone | PASS | spoken to on the way there; HUD "Answer the desk phone"; WALKED in 0 m in 0 game s; already in it; nobody to see; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [25 game s] |  | 2446 |
| 1268 | M2.o7 wait: Use the desk to wait for 11 p.m. | PASS | to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Use the desk to wait for 11 p.m." [3 game s] |  | 2423 |
| 1272 | M2 night_desk ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M2.o4b); steps with a fault: M2 failed, M2.o4b combat:; before anyone has looked at the pictures; {"status":"done","act":1} |  | 2387 |
