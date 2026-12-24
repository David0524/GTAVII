Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 73 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2707 |
| 381 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1189 m in 294 game s; delroy_tate stands 8.6 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 3444 |
| 439 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 45 s long |  | 3337 |
| 440 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 3346 |
| 464 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 18 m; in the mission car with F [11 game s] |  | 3574 |
| 575 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 672 m in 103 game s; HUD "Beat a rival cab to Herald Square" [104 game s] |  | 3346 |
| 633 | M3.o4 QUIT and Continue | PASS | Continue "ContinueW 30th St & 7th Ave — Mon Jun 24, 10:04 PM"; before {"mission":"mission.hack","step":"o4","at":[-605,-44],"inCar":true,"indoors":false,"clock":"1974-06-24 22:36","money":16000}; after {"mission":"mission.hack","step":"o3","at":[-607,-556],"inCar":false,"indoors":false,"clock":"1974-06-24 22:05","money":16000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2997 |
| 751 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | WALKED back to the car, 3 m, in with F; to W 23rd St & 7th Ave: AI-DRIVEN 506 m in 99 game s; HUD "Beat a rival cab to Herald Square" [101 game s] |  | 2767 |
| 943 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 3 m; up to 24 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1144 m in 178 game s (arrived); the rival got there first, after 168 s; finished without a jump;  [183 game s] |  | 3263 |
| 1018 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 33 m; DRIVEN up to them with the keys, 9 m; char.luis_navarro 9.7 m;  [68 game s] |  | 2889 |
| 1243 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 1138 m in 211 game s; HUD "Run down the fare who took the cash box" [218 game s] |  | 3198 |
| 1284 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 30 m; up to 30 m off after 0 game s; RAN after him with W and Shift: 160 m in 27 game s, nearest 2.6 m; CAUGHT without a jump;  [30 game s] |  | 3175 |
| 1299 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner is the one caught;  [9 game s] |  | 3098 |
| 1542 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 160 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1011 m in 189 game s; HUD "Square up with Delroy" [197 game s] |  | 3312 |
| 1566 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 18 m; DRIVEN up to them with the keys, 7 m; char.delroy_tate 8.1 m;  [18 game s] |  | 3399 |
| 1570 | M3 hack ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3449 |
