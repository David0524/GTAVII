Story run: missions 9 to 9, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 187 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4130 |
| 228 | M9 independence_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-04 20:05; JUMPED to -233/-653 (BOT_NEAR); waypoint on the map; to its start: WALKED 35 m in 7 game s; available, act 1, 1974-07-04; NOT played before it, closed with their pay, things and flags: 8,5,1,3,2,4,6,7 |  | 4986 |
| 597 | M9.o1 goto: First collection: Earl, 42nd & Seventh | PASS | to loc.poole_shine: WALKED 1113 m in 269 game s; HUD "Collect from Earl Poole" [272 game s] |  | 5850 |
| 836 | M9.o2 dialogue: Collect from Earl Poole | PASS | the scene waited; walked up from 26 m; char.earl_poole 1 m, char.dwayne_little 1.6 m;  [18 game s] |  | 5548 |
| 962 | M9.o3 enter_interior: Next: Royal Cafeteria, Eighth & 41st | PASS | to interior.royal_cafeteria: WALKED in 320 m in 76 game s; in by the door ("Go in"); HUD "Collect from the woman in oxblood" [78 game s] |  | 5859 |
| 1236 | M9.o4 dialogue: Collect from the woman in oxblood | PASS | HUD "Collect from the woman in oxblood"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 4 m; char.delphine_moore 1.5 m; room shop (interior.royal_cafeteria): 310 m2, 33 places, 0 m above the street;  [21 game s] |  | 4946 |
| 1266 | M9.o5 switch_to: Switch to Delphine | PASS | char.teddy_arce → char.delphine_moore by itself in 5 s, at -874,-1464 [5 game s] |  | 5228 |
| 1744 | M9.o6 follow: Follow your money down Eighth | PASS | tail: he is there, 18 m; up to 18 m off after 0 game s; WALKED behind him with W: 461 m in 398 game s, nearest 9.4 m; FOLLOWED to the end without a jump;  [401 game s] |  | 5414 |
| 1869 | M9.o7 dialogue: Watch Teddy and the man in the doorway | PASS | char.teddy_arce 13.4 m, char.lonnie_gage 14.1 m;  [5 game s] |  | 5555 |
| 1896 | M9.o8b combat: Shoot back at Lonnie's crew, Eighth Ave | PASS | 4 of them, survive; FOUGHT with the gun: 4 shots and 0 blows in 3 game s, health 68;  [4 game s] |  | 5724 |
| 1910 | M9 looks after himself | PASS | BLEEDING at 65 health: gauze put on;  |  | 5513 |
| 2005 | M9.o9 evade: Lose them down Eighth, into Penn Station | PASS | shake: he is there, 19 m; up to 19 m off after 3 game s; RAN to a safe place, 226 m; LOST him without a jump in 45 game s;  [50 game s]; REPORTED to the police: weapon_seen+shots_fired+shooting+shooting+shooting+shooting+shooting (callbox) |  | 5532 |
| 2279 | M9.o10 cutscene: m09_concourse | PASS | watched to the end, 7 of 7 shots photographed, 56 s long; REPORTED to the police: weapon_seen+shots_fired+shooting+shooting+shooting+shooting+shooting (callbox) |  | 5431 |
| 2283 | M9.o10 dialogue: Catch your breath with Delphine | PASS | HUD "Go into Penn Station concourse"; WALKED in 55 m in 12 game s; in by the door ("Go in"); waited 111 game s for the police to give up; to them by the stairs; played as a cutscene |  | 5450 |
| 2297 | M9 independence_day ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 5514 |
