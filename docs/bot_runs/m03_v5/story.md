Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 167 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4364 |
| 230 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; JUMPED to -552/-736 (BOT_NEAR); waypoint on the map; to its start: WALKED 53 m in 14 game s; delroy_tate stands 9 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 5175 |
| 329 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 50 s long |  | 4974 |
| 337 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 5024 |
| 413 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 19 m; in the mission car with F [11 game s] |  | 5466 |
| 569 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 666 m in 109 game s; HUD "Beat a rival cab to Herald Square" [115 game s] |  | 5724 |
| 1076 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 12 m; up to 15 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1170 m in 421 game s (drive); the rival got there first, after 263 s; did not finish; then JUMPED to the finish [429 game s] |  | 6175 |
| 1329 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 17 m; DRIVEN up to them with the keys, 20 m; char.luis_navarro 5.5 m;  [19 game s] |  | 5914 |
| 1601 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 1044 m in 187 game s; HUD "Fare: up Eighth to 42nd St" [192 game s] |  | 6406 |
| 1867 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 679 m in 118 game s; HUD "Fare: up Eighth to 42nd St"; rolled up to it with the keys, 34 m [179 game s] |  | 6138 |
| 1945 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 26 m; up to 26 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 149 m in 25 game s, nearest 3.5 m; CAUGHT without a jump;  [28 game s] |  | 6139 |
| 2010 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner not looked for in time;  [5 game s] |  | 6311 |
| 2324 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 146 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1015 m in 180 game s; HUD "Square up with Delroy" [189 game s] |  | 6410 |
| 2501 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 40 m; DRIVEN up to them with the keys, 8 m; char.delroy_tate 6.3 m;  [19 game s] |  | 6218 |
| 2512 | M3 hack ends | PASS | PLAYED WITH 2 SKIPPED STEPS (its start, M3.o4); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 6236 |
