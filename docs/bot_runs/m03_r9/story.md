Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 99 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2854 |
| 415 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1183 m in 286 game s; delroy_tate stands 9.2 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2; REPORTED to the police: reckless (callbox) |  | 3707 |
| 477 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 3755 |
| 479 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 3610 |
| 508 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 20 m; in the mission car with F [11 game s] |  | 3588 |
| 640 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 676 m in 120 game s; HUD "Beat a rival cab to Herald Square" [124 game s] |  | 3628 |
| 843 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 27 m; up to 27 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1145 m in 176 game s (arrived); the rival got there first, after 155 s; finished without a jump;  [181 game s] |  | 4054 |
| 863 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | char.luis_navarro 5.5 m;  [13 game s] |  | 3853 |
| 1114 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 1257 m in 235 game s; HUD "Fare: up Eighth to 42nd St" [236 game s] |  | 3543 |
| 1252 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 644 m in 82 game s; HUD "Fare: up Eighth to 42nd St"; then JUMPED on the spot [130 game s] |  | 3652 |
| 1301 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 35 m; up to 35 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 194 m in 33 game s, nearest 3.4 m; CAUGHT without a jump;  [37 game s] |  | 4055 |
| 1317 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner is the one caught;  [7 game s] |  | 3810 |
| 1535 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 203 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1068 m in 153 game s; HUD "Square up with Delroy" [162 game s] |  | 3862 |
| 1552 | M3.o8 dialogue: Square up with Delroy | PASS | char.delroy_tate 12.2 m;  [9 game s] |  | 3781 |
| 1557 | M3 hack ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M3.o6); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3744 |
