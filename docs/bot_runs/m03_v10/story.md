Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 177 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: char.teddy_arce took his own head late (0 ms round); Failed to load resource: the server responded with a status of 404 (Not Found) | 4417 |
| 264 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; JUMPED to -552/-736 (BOT_NEAR); waypoint on the map; to its start: WALKED 53 m in 14 game s; delroy_tate stands 9.1 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 5339 |
| 552 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 50 s long |  | 5111 |
| 564 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 5172 |
| 647 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 16 m; in the mission car with F [10 game s] |  | 5036 |
| 825 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 671 m in 122 game s; HUD "Beat a rival cab to Herald Square" [123 game s] |  | 5554 |
| 1308 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 16 m; up to 37 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1084 m in 371 game s (arrived); the rival got there first, after 353 s; finished without a jump;  [377 game s] |  | 6100 |
| 1506 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 18 m; DRIVEN up to them with the keys, 10 m; char.luis_navarro 8.5 m;  [16 game s] |  | 5864 |
| 1814 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 1020 m in 202 game s; HUD "Fare: up Eighth to 42nd St" [209 game s] |  | 6067 |
| 1994 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 679 m in 83 game s; HUD "Run down the fare who took the cash box" [84 game s] |  | 5956 |
| 2095 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 28 m; up to 28 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 144 m in 25 game s, nearest 1.4 m; CAUGHT without a jump;  [28 game s] |  | 6227 |
| 2142 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner not looked for in time;  [5 game s] |  | 5906 |
| 2398 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 159 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1022 m in 141 game s; HUD "Square up with Delroy" [150 game s] | warn [characters] character:npc.beat_cop:77189: staged build still running after 6000 ms (sliced, 34 stages so far) | 6267 |
| 2750 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 38 m; (296 m short after 121 game s) DRIVEN up to them with the keys, 12 m; char.delroy_tate 8.3 m;  [212 game s] |  | 6025 |
| 2763 | M3 hack ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 6078 |
