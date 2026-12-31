Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 95 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2953 |
| 411 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1186 m in 294 game s; delroy_tate stands 9.1 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2; REPORTED to the police: reckless (callbox) |  | 3865 |
| 476 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 3698 |
| 478 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 3642 |
| 510 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 19 m; in the mission car with F [11 game s] |  | 3630 |
| 624 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 652 m in 98 game s; HUD "Beat a rival cab to Herald Square" [102 game s] |  | 3766 |
| 807 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 12 m; up to 37 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1146 m in 163 game s (arrived); the rival was not there first; finished without a jump;  [168 game s] |  | 3892 |
| 827 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | char.luis_navarro 8.6 m;  [10 game s] |  | 3814 |
| 1189 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 965 m in 345 game s; HUD "Fare: up Eighth to 42nd St" [351 game s] |  | 3911 |
| 1261 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 662 m in 63 game s; HUD "Fare: up Eighth to 42nd St" [64 game s] |  | 3867 |
| 1310 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 24 m; up to 24 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 91 m in 16 game s, nearest 3.2 m; CAUGHT without a jump;  [19 game s] |  | 3870 |
| 1323 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner is the one caught;  [7 game s] |  | 3880 |
| 1549 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 90 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1069 m in 179 game s; HUD "Square up with Delroy" [186 game s] |  | 4045 |
| 1575 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 12 m; DRIVEN up to them with the keys, 11 m; char.delroy_tate 8.3 m;  [16 game s] |  | 3907 |
| 1580 | M3 hack ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3947 |
