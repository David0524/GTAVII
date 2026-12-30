Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 112 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2475 |
| 445 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1180 m in 293 game s; delroy_tate stands 9.7 m off; WALKED up to him, 9 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 3338 |
| 506 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 3426 |
| 508 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 3426 |
| 535 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 19 m; in the mission car with F [11 game s] |  | 3277 |
| 660 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 669 m in 113 game s; HUD "Beat a rival cab to Herald Square" [118 game s] |  | 3316 |
| 863 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 12 m; up to 36 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1154 m in 180 game s (arrived); the rival was not there first; finished without a jump;  [186 game s] |  | 3433 |
| 884 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | char.luis_navarro 8.6 m;  [13 game s] |  | 3355 |
| 1316 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 952 m in 404 game s; HUD "Fare: up Eighth to 42nd St" [410 game s] |  | 3390 |
| 1406 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 649 m in 77 game s; HUD "Run down the fare who took the cash box" [78 game s] |  | 3612 |
| 1450 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 28 m; up to 28 m off after 0 game s; RAN after him with W and Shift: 149 m in 25 game s, nearest 0.3 m; CAUGHT without a jump;  [28 game s] |  | 3560 |
| 1466 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner is the one caught;  [11 game s] |  | 3489 |
| 1842 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 146 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1014 m in 328 game s; HUD "Square up with Delroy" [337 game s] |  | 3572 |
| 1867 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 12 m; DRIVEN up to them with the keys, 7 m; char.delroy_tate 10 m;  [19 game s] |  | 3404 |
| 1872 | M3 hack ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3442 |
