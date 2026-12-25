Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 87 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2289 |
| 482 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1162 m in 254 game s; delroy_tate stands 8 m off; WALKED up to him, 7 m; context talk; available, act 1, 1974-06-24; NOT played before it: 1,2; REPORTED to the police: reckless (callbox), reckless+resisting+reckless (callbox), reckless+resisting+reckless (callbox), reckless+resisting+reckless (callbox), reckless+resisting+reckless (callbox), reckless+resisting+reckless+reckless (callbox) |  | 3286 |
| 583 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 3223 |
| 583 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 3223 |
| 613 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 19 m; in the mission car with F [11 game s] |  | 3388 |
| 702 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 648 m in 64 game s; HUD "Beat a rival cab to Herald Square" [64 game s] |  | 3339 |
| 960 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 5 m; up to 15 m off after 1 game s; AI-DRIVEN by the sim's debug driver: 1083 m in 192 game s (arrived); the rival got there first, after 174 s; finished without a jump;  [196 game s] |  | 3341 |
| 1040 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 34 m; DRIVEN up to them with the keys, 10 m; char.luis_navarro 10.3 m;  [54 game s] |  | 3136 |
| 1263 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 1139 m in 203 game s; HUD "Run down the fare who took the cash box" [210 game s] |  | 3252 |
| 1321 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 22 m; up to 22 m off after 0 game s; RAN after him with W and Shift: 146 m in 25 game s, nearest 1 m; CAUGHT without a jump;  [28 game s] |  | 3411 |
| 1332 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner is the one caught;  [6 game s] |  | 3316 |
| 1518 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 144 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 998 m in 123 game s; HUD "Square up with Delroy" [131 game s] |  | 3853 |
| 1564 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 20 m; DRIVEN up to them with the keys, 9 m; char.delroy_tate 8.3 m;  [14 game s] |  | 3567 |
| 1568 | M3 hack ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3560 |
