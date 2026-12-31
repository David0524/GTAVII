Story run: missions 3 to 3, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 145 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail; warn characters: cine spawn of npc.park_sleeper:1 before preloadCine resolved: Low detail | 3297 |
| 448 | M3 hack begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-24 19:05; waypoint on the map; to its start: WALKED 1119 m in 258 game s; delroy_tate stands 9 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-24; NOT played before it, closed with their pay, things and flags: 1,2 |  | 4184 |
| 731 | M3.o1 cutscene: m03_the_rules | PASS | watched to the end, 8 of 8 shots photographed, 46 s long; HIT by taxi at 0 m/s, its own 0, at -605.2,-740.9, he -604.5,-743.1, stops held 51 |  | 4211 |
| 736 | M3.o1 dialogue: Talk to Delroy, Penn Station cab line | PASS | played as a cutscene |  | 4004 |
| 773 | M3.o2 enter_vehicle: Get in Delroy's cab | PASS | WALKED to it, 24 m; in the mission car with F [12 game s]; HIT by taxi at 0 m/s, its own 0, at -605.2,-740.9, he -604.5,-743.1, stops held 17 |  | 4188 |
| 976 | M3.o3 goto: Fare: down Seventh to 23rd St | PASS | to W 23rd St & 7th Ave: AI-DRIVEN 666 m in 124 game s; HUD "Fare: down Seventh to 23rd St"; rolled up to it with the keys, 43 m [190 game s] |  | 4258 |
| 1141 | M3.o4 chase: Beat a rival cab to Herald Square | PASS | race: he is there, 15 m; up to 21 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 1080 m in 141 game s (arrived); the rival was not there first; finished without a jump;  [147 game s] |  | 4556 |
| 1216 | M3.o5 dialogue: Pull over for the cop, 34th & Sixth | PASS | the scene waited; walked up from 17 m; DRIVEN up to them with the keys, 11 m; char.luis_navarro 8.5 m;  [17 game s] |  | 4105 |
| 1384 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 34th St & 8th Ave: AI-DRIVEN 712 m in 145 game s; HUD "Fare: up Eighth to 42nd St" [151 game s] |  | 4086 |
| 1472 | M3.o6 goto: Fare: up Eighth to 42nd St | PASS | to W 42nd St & 8th Ave: AI-DRIVEN 648 m in 58 game s; HUD "Run down the fare who took the cash box" [59 game s] |  | 3899 |
| 1529 | M3.o6b chase: Run down the fare who took the cash box | PASS | catch: he is there, 32 m; up to 32 m off after 0 game s; 0 times E at "Tackle"; RAN after him with W and Shift: 175 m in 30 game s, nearest 3 m; CAUGHT without a jump;  [33 game s] |  | 4138 |
| 1556 | M3.o6c dialogue: Get Delroy's cash box back | PASS | npc.fare_runner not looked for in time;  [5 game s] |  | 3917 |
| 1765 | M3.o7 goto: Bring the cab back to Penn Station | PASS | WALKED back to the car, 171 m, in with F; to loc.penn_hack_stand: AI-DRIVEN 1022 m in 137 game s; HUD "Square up with Delroy" [147 game s]; HIT by taxi at 3.4 m/s, its own 0, at -876,-1529.8, he -874.6,-1527.5, stops held 0 |  | 4070 |
| 1851 | M3.o8 dialogue: Square up with Delroy | PASS | the scene waited; walked up from 39 m; DRIVEN up to them with the keys, 10 m; char.delroy_tate 8.2 m;  [24 game s] |  | 4011 |
| 1859 | M3 hack ends | PASS | PLAYED; the clock was set by the bot at its start; 1 of 3 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":1} |  | 4019 |
