Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 103 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2342 |
| 423 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1167 m in 249 game s; delroy_tate stands 8.6 m off; WALKED up to him, 7 m; context talk; available, act 1, 1974-06-24; NOT played before it: 1,2; REPORTED to the police: reckless (callbox) |  | 3219 |
| 524 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 3395 |
| 524 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 3395 |
| 564 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 20 m; in the mission car with F [10 game s] |  | 3523 |
| 780 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 648 m in 165 game s; HUD "Beat a rival cab to Herald Square" [171 game s] |  | 3463 |
| 990 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 55 m; up to 79 m off after 4 game s; AI-DRIVEN by the sim's debug driver: 1089 m in 168 game s (arrived); the rival was not there first; finished without a jump;  [174 game s] |  | 3616 |
| 1030 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 29 m; DRIVEN up to them with the keys, 18 m; char.luis_navarro 2 m;  [22 game s] |  | 3514 |
| 1349 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 1291 m in 275 game s; HUD "Run down the fare who took the cash box" [282 game s] |  | 3480 |
| 1410 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 26 m; up to 26 m off after 0 game s; RAN after him with W and Shift: 161 m in 28 game s, nearest 1 m; CAUGHT without a jump;  [31 game s] |  | 3601 |
| 1423 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner not looked for in time;  [2 game s] |  | 3474 |
| 1453 | M3.o7 goto: Bring the cab back to Penn Station | PASS | JUMPED back to the car, in with F; to loc.penn_hack_stand: AI-DRIVEN 27 m in 5 game s; HUD "Bring the cab back to Penn Station" [7 game s] |  | 3728 |
| 1460 | M3 failed at o7 | FAIL | card " Hack · Failed Not tonight The cab is wrecked. Time11:46Witnesses1HeatClean ENTER RetryBKSP Carry on "; retried; REPORTED to the police: reckless (callbox) |  | 3677 |
| 1479 | M3 Retry on the card | PASS | Enter on the fail card |  | 3673 |
| 1503 | M3.o7 goto: Bring the cab back to Penn Station | PASS | JUMPED back to the car, in with F; to loc.penn_hack_stand: AI-DRIVEN 7 m in 3 game s; HUD "Bring the cab back to Penn Station" [4 game s] |  | 3626 |
| 1513 | M3 failed at o7 | FAIL | card " Hack · Failed Blown take The cab won't run any more. Time0:09WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3573 |
| 1532 | M3 Retry on the card | PASS | Enter on the fail card |  | 3524 |
| 1540 | M3.o7 goto: Bring the cab back to Penn Station | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 3552 |
