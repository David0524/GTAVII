Story run: missions 1 to 2, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 143 | M1.start cutscene: m01_opening | PASS | watched to the end, 7 of 7 shots photographed, 46 s long |  | 5901 |
| 162 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 6277 |
| 316 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 310 m in 97 game s; HUD "Walk up Broadway with Mayhew" [109 game s] |  | 7808 |
| 419 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 150 m in 52 game s; HUD "Walk up Broadway with Mayhew" [67 game s] |  | 4570 |
| 492 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 164 m in 53 game s; HUD "Walk up Broadway with Mayhew" [54 game s] |  | 3389 |
| 530 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 87 m in 26 game s; HUD "Walk up Broadway with Mayhew" [27 game s] |  | 3248 |
| 591 | M1.o3 cutscene: m01_offer | PASS | watched to the end, 7 of 7 shots photographed, 47 s long |  | 3206 |
| 593 | M1.o3 dialogue: Hear him out, Broadway & 31st | PASS | played as a cutscene |  | 3592 |
| 621 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 51 m in 11 game s; in by the door ("Go in"); HUD "Talk to Mrs. Pruitt in the lobby" [14 game s] |  | 6515 |
| 683 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 0.6 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [58 game s] |  | 6679 |
| 693 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 2 m; to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [3 game s] |  | 6398 |
| 710 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 2 blows in 3 game s;  [6 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 6639 |
| 754 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 39 game s, nobody stopped him; HUD "Talk to Mrs. Pruitt by the desk" [40 game s]; REPORTED to the police: assault (callbox) |  | 6557 |
| 865 | M1.o8 dialogue: Talk to Mrs. Pruitt by the desk | PASS | HUD "Talk to Mrs. Pruitt by the desk"; WALKED in 0 m in 0 game s; already in it; waited 55 game s for the police to give up; the scene waited; walked up from 5 m; char.odessa_pruitt 2.3 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [107 game s] |  | 3139 |
| 869 | M1 dusk_on_broadway ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3154 |
| 894 | M2 night_desk begins | PASS | by the card "Nothing doing todayThe next job is on Saturday. The next dayJune 229:00 PM Go straight there, or keep the time for yourself. Go there nowSta", Go there now; waypoint on the map; to its start: WALKED in 0 m in 0 game s; already in it; active, act 1, 1974-06-22 |  | 3192 |
| 920 | M2.o1 dialogue: Read the notice on the mailboxes | PASS | char.bernard_ostrow 1.2 m, char.odessa_pruitt 2.3 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [22 game s] |  | 3227 |
| 980 | M2.o2 cutscene: m02_crullers | PASS | watched to the end, 9 of 9 shots photographed, 39 s long | [stage] char.vic_prentiss failed to build TypeError: Cannot read properties of undefined (reading 'dispose')
    at ta.dispose (http://localhost:4890/assets/Character-DsDKhaHJ.js:1:114841)
    at ta.b | 3190 |
| 982 | M2.o2 dialogue: Talk to the 'new management', lobby | PASS | played as a cutscene |  | 3202 |
| 1012 | M2.o3 enter_interior: Check on Mr. Hollis, 11th floor | PASS | to interior.corwin_floor11: WALKED in 1 m in 0 game s; elevator to 11; HUD "Talk to Mr. Hollis, room 1112" [12 game s] |  | 3220 |
| 1150 | M2.o4 cutscene: m02_shipmate | PASS | watched to the end, 8 of 8 shots photographed, 36 s long |  | 3346 |
| 1152 | M2.o4 dialogue: Talk to Mr. Hollis, room 1112 | PASS | walked to room_1112, 42 m (7 m short after 40 game s); walked to room_1112, 34 m (7 m short after 40 game s); spoken to on the way there; HUD "Talk to Mr. Hollis, room 1112"; WALKED in 0 m in 0 game s; already in it; played as a cutscene |  | 3347 |
| 1181 | M2.o4b combat: Fight the two movers in the corridor | PASS | 2 of them, melee; FOUGHT with fists: 12 blows in 6 game s;  [12 game s] |  | 3316 |
| 1226 | M2.o4c dialogue: Check on Mr. Hollis at his door | PASS | HUD "Check on Mr. Hollis at his door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.walter_hollis 1.9 m; room floor11_corridor (interior.corwin_floor11): 28 m2, 2 places, 45.4 m above the street;  [42 game s] |  | 3237 |
| 1242 | M2.o5 enter_interior: Back to the desk, lobby | PASS | to interior.corwin_lobby: WALKED in 1 m in 0 game s; elevator to L; HUD "Answer the desk phone" [11 game s] |  | 3251 |
| 1270 | M2.o6 dialogue: Answer the desk phone | PASS | spoken to on the way there; HUD "Answer the desk phone"; WALKED in 0 m in 0 game s; already in it; nobody to see; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [25 game s] |  | 3217 |
| 1281 | M2.o7 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 1 m; to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Use the desk to wait for 11 p.m." [4 game s] |  | 3254 |
| 1285 | M2 night_desk ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3243 |
