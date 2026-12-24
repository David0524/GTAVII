Story run: missions 1 to 2, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 151 | M1.start cutscene: m01_opening | PASS | watched to the end, 7 of 7 shots photographed, 46 s long |  | 1991 |
| 164 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2320 |
| 270 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 26th St: WALKED 303 m in 90 game s; HUD "Walk up Broadway with Mayhew" [91 game s] |  | 2713 |
| 333 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 28th St: WALKED 168 m in 50 game s; HUD "Walk up Broadway with Mayhew" [52 game s] |  | 2761 |
| 395 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 30th St: WALKED 173 m in 51 game s; HUD "Walk up Broadway with Mayhew" [54 game s] |  | 2791 |
| 429 | M1.o2 escort: Walk up Broadway with Mayhew | PASS | to Broadway & W 31st St: WALKED 85 m in 25 game s; HUD "Walk up Broadway with Mayhew" [27 game s] |  | 2719 |
| 500 | M1.o3 cutscene: m01_offer | PASS | watched to the end, 2 of 7 shots photographed, 47 s long |  | 2644 |
| 503 | M1.o3 dialogue: Hear him out, Broadway & 31st | FAIL | char.carl_mayhew MISSING;  [0 game s] |  | 2606 |
| 532 | M1.o4 enter_interior: Get to the Corwin, W 31st St | PASS | to interior.corwin_lobby: WALKED in 54 m in 12 game s; in by the door ("Go in"); HUD "Talk to Mrs. Pruitt in the lobby" [15 game s] |  | 2831 |
| 593 | M1.o5 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | HUD "Talk to Mrs. Pruitt in the lobby"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.odessa_pruitt 0.8 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [59 game s] |  | 2706 |
| 607 | M1.o6 wait: Use the desk to wait for 11 p.m. | PASS | walked to the desk, 2 m; to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Stop the stick-up at the desk" [5 game s] |  | 2740 |
| 620 | M1.o7 combat: Stop the stick-up at the desk | PASS | 1 of them, takedown; FOUGHT with fists: 3 blows in 2 game s;  [6 game s] | warn [mission] unresolved place the red police call box, Broadway & W 31st St | 2724 |
| 652 | M1.o7b chase: Stop Mr. Lefkowitz, or let him call | PASS | 27 game s, nobody stopped him; HUD "Back behind the desk" [28 game s]; REPORTED to the police: assault (callbox) |  | 2748 |
| 762 | M1.o8 dialogue: Back behind the desk | PASS | HUD "Back behind the desk"; WALKED in 0 m in 0 game s; already in it; waited 55 game s for the police to give up; the scene waited; walked up from 5 m; char.odessa_pruitt 2 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [107 game s] |  | 2754 |
| 767 | M1 dusk_on_broadway ends | PASS | PLAYED; steps with a fault: M1.o3 dialogue:; before anyone has looked at the pictures; {"status":"done","act":1} |  | 2768 |
| 781 | M2 night_desk begins | PASS | available, act 1, 1974-06-22 |  | 2860 |
| 847 | M2.o1 dialogue: Read the notice on the mailboxes | PASS | HUD "Back behind the desk"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.bernard_ostrow 1.3 m, char.odessa_pruitt 1.2 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [61 game s] |  | 2721 |
| 906 | M2.o2 cutscene: m02_crullers | PASS | watched to the end, 6 of 9 shots photographed, 39 s long | [stage] char.vic_prentiss failed to build TypeError: Cannot read properties of undefined (reading 'dispose')
    at s$.dispose (http://localhost:4839/assets/main-CXL5EqIy.js:7:764195)
    at s$.buildA | 6139 |
| 910 | M2.o2 dialogue: Meet the 'new management' | PASS | char.vic_prentiss 3 m, char.odessa_pruitt 1.7 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [1 game s] |  | 6151 |
| 941 | M2.o3 enter_interior: Check on Mr. Hollis, 11th floor | PASS | to interior.corwin_floor11: WALKED in 1 m in 0 game s; elevator to 11; HUD "Talk to Mr. Hollis, room 1112" [12 game s] |  | 6469 |
| 990 | M2.o4 dialogue: Talk to Mr. Hollis, room 1112 | PASS | walked to room_1112, 16 m; HUD "Talk to Mr. Hollis, room 1112"; WALKED in 0 m in 0 game s; already in it; char.walter_hollis 1.4 m; room room_1112 (interior.corwin_floor11): 11 m2, 2 places, 45.4 m above the street;  [7 game s] |  | 5714 |
| 999 | M2.o4b combat: Throw Prentiss's 'movers' off eleven | PASS | NOBODY came;  [6 game s] |  | 5725 |
| 1000 | M2 failed at o4b | FAIL | card " That's a wrap Dusk on Broadway Time7:32WitnessesNoneHeatClean "; retried |  | 5716 |
| 1009 | M2 Retry on the card | PASS | Enter on the fail card |  | 5839 |
| 1021 | M2.o4b combat: Throw Prentiss's 'movers' off eleven | PASS | 2 of them, melee; FOUGHT with fists: 4 blows in 3 game s;  [7 game s] |  | 5742 |
| 1023 | M2 failed at o4b | FAIL | card " That's a wrap Dusk on Broadway Time7:32WitnessesNoneHeatClean "; retried |  | 2999 |
| 1031 | M2 Retry on the card | PASS | Enter on the fail card |  | 5678 |
| 1034 | M2.o4b combat: Throw Prentiss's 'movers' off eleven | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 5779 |
| 1257 | M2.o4c dialogue: Check Mr. Hollis is all right | FAIL | HUD "Go into Hotel Corwin, 11th floor"; WALKED in 975 m in 165 game s; in by the door ("Go in"); elevator to 11; the scene waited; walked up from 3 m; char.walter_hollis 1.9 m; room floor11_corridor (interior.corwin_floor11): 28 m2, 0 places, 45.4 m above the street; NOT THE ROOM IT SHOULD BE;  [218 game s]; REPORTED to the police: assault+assault (callbox), assault+assault (callbox), assault+assault (callbox), assault+assault+resisting+assault (unit), assault+assault+resisting+assault+assault (callbox), assault+assault+resisting+assault+assault (callbox), assault+assault+resisting+assault+assault (callbox) |  | 2601 |
| 1270 | M2.o5 enter_interior: Back to the desk, lobby | PASS | to interior.corwin_lobby: WALKED in 1 m in 0 game s; elevator to L; HUD "Answer the desk phone" [10 game s] |  | 2530 |
| 1299 | M2.o6 dialogue: Answer the desk phone | PASS | walked to the desk, 6 m; HUD "Answer the desk phone"; WALKED in 0 m in 0 game s; already in it; nobody to see; room corwin_lobby (interior.corwin_lobby): 96 m2, 7 places, 0 m above the street;  [26 game s] |  | 2501 |
| 1310 | M2.o7 wait: Use the desk to wait for 11 p.m. | PASS | to interior.corwin_lobby: WALKED in 0 m in 0 game s; already in it; HUD "Use the desk to wait for 11 p.m." [3 game s] |  | 2539 |
| 1314 | M2 night_desk ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M2.o4b); steps with a fault: M2 failed, M2.o4b combat:, M2.o4c dialogue:; before anyone has looked at the pictures; {"status":"done","act":1} |  | 2538 |
