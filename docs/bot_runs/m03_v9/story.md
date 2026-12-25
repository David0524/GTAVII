Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 164 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: char.teddy_arce took his own head late (0 ms round); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4180 |
| 240 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; JUMPED to -552/-736 (BOT_NEAR); waypoint on the map; to its start: WALKED 53 m in 15 game s; delroy_tate stands 9.3 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 5077 |
| 532 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 50 s long |  | 4842 |
| 544 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 4922 |
| 616 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 17 m; in the mission car with F [11 game s] |  | 5147 |
| 758 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 674 m in 118 game s; HUD "Beat a rival cab to Herald Square" [119 game s] |  | 5353 |
| 1060 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 4 m; up to 24 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1174 m in 185 game s (arrived); the rival was not there first; finished without a jump;  [191 game s] |  | 5691 |
| 1204 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 14 m; DRIVEN up to them with the keys, 9 m; char.luis_navarro 21 m;  [14 game s] |  | 5671 |
| 1305 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 6th Ave: AI-DRIVEN 22 m in 5 game s; HUD "Fare: up Eighth to 42nd St"; rolled up to it with the keys, 65 m [79 game s] |  | 5667 |
| 1604 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 932 m in 232 game s; HUD "Fare: up Eighth to 42nd St" [237 game s] |  | 5948 |
| 1737 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 681 m in 71 game s; HUD "Run down the fare who took the cash box" [72 game s] |  | 5681 |
| 1821 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 29 m; up to 29 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 143 m in 24 game s, nearest 3.2 m; CAUGHT without a jump;  [28 game s] |  | 5998 |
| 1848 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner not looked for in time;  [4 game s] |  | 5848 |
| 2097 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 159 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1023 m in 165 game s; HUD "Square up with Delroy" [174 game s] |  | 6160 |
| 2248 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 39 m; DRIVEN up to them with the keys, 12 m; char.delroy_tate 20.2 m;  [45 game s] |  | 5869 |
| 2263 | M3 hack ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 5742 |
