Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 223 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4142 |
| 682 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1157 m in 295 game s; delroy_tate stands 9.4 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 5684 |
| 777 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 5587 |
| 785 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 5606 |
| 852 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 20 m; in the mission car with F [11 game s] |  | 5450 |
| 1006 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 674 m in 106 game s; HUD "Beat a rival cab to Herald Square" [108 game s] |  | 5715 |
| 1526 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 3 m; up to 26 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1145 m in 421 game s (drive); the rival got there first, after 193 s; did not finish; then JUMPED to the finish [429 game s] |  | 6006 |
| 1637 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 21 m; DRIVEN up to them with the keys, 24 m; char.luis_navarro 8.8 m;  [19 game s] |  | 5704 |
| 2033 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 956 m in 339 game s; HUD "Fare: up Eighth to 42nd St" [340 game s] |  | 5972 |
| 2229 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 677 m in 66 game s; HUD "Fare: up Eighth to 42nd St"; rolled up to it with the keys, 42 m [132 game s] |  | 6005 |
| 2333 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 31 m; up to 31 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 164 m in 28 game s, nearest 3.3 m; CAUGHT without a jump;  [31 game s] |  | 6297 |
| 2345 | M3.o6c dialogue: Get Delroy's cash box back | PASS | heard, over by itself |  | 6247 |
| 2916 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 166 m, in with F; to loc.penn_hack_stand: SKIPPED the way there (800 m short after 421 game s, after 991 m), JUMPED; HUD "Square up with Delroy" [424 game s] |  | 6086 |
| 2980 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 22 m; DRIVEN up to them with the keys, 25 m; char.delroy_tate 12 m;  [20 game s] |  | 5829 |
| 2993 | M3 hack ends | PASS | PLAYED WITH 2 SKIPPED STEPS (M3.o4, M3.o7); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 5855 |
