Story run: missions 9 to 9, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 77 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2616 |
| 271 | M9 independence_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-04 20:05; waypoint on the map; to its start: WALKED 795 m in 189 game s; available, act 1, 1974-07-04; NOT played before it, closed with their pay, things and flags: 8,5,1,3,2,4,6,7 |  | 3586 |
| 511 | M9.o1 goto: First collection: Earl, 42nd & Seventh | PASS | to loc.poole_shine: WALKED 1056 m in 231 game s; HUD "Collect from Earl Poole" [233 game s] |  | 3544 |
| 540 | M9.o2 dialogue: Collect from Earl Poole | PASS | the scene waited; walked up from 4 m; char.earl_poole 1.9 m, char.dwayne_little 4.2 m;  [22 game s] |  | 3261 |
| 621 | M9.o3 enter_interior: Next: Royal Cafeteria, Eighth & 41st | PASS | to interior.royal_cafeteria: WALKED in 353 m in 74 game s; in by the door ("Go in"); HUD "Collect from the woman in oxblood" [76 game s] |  | 3747 |
| 659 | M9.o4 dialogue: Collect from the woman in oxblood | PASS | HUD "Collect from the woman in oxblood"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 4 m; char.delphine_moore 1.6 m; room shop (interior.royal_cafeteria): 310 m2, 33 places, 0 m above the street;  [30 game s] |  | 3261 |
| 664 | M9.o5 switch_to: Switch to Delphine | PASS | char.teddy_arce → char.delphine_moore by itself in 0 s, at -874,-1464 [1 game s] |  | 3314 |
| 1033 | M9.o6 follow: Follow your money down Eighth | PASS | tail: he is there, 19 m; up to 19 m off after 0 game s; WALKED behind him with W: 470 m in 358 game s, nearest 8.1 m; FOLLOWED to the end without a jump;  [361 game s] |  | 3532 |
| 1070 | M9.o7 dialogue: Watch Teddy and the man in the doorway | PASS | the scene waited; walked up from 37 m; char.teddy_arce is the one caught, char.lonnie_gage 2.7 m;  [33 game s] |  | 3431 |
| 1109 | M9.o8b combat: Shoot back at Lonnie's crew, Eighth Ave | PASS | 4 of them, survive; FOUGHT with fists: 39 blows in 26 game s;  [29 game s]; REPORTED to the police: assault+assault+assault+assault (callbox), assault+assault+assault+assault (callbox) |  | 3459 |
| 1111 | M9 failed at o8b | FAIL | card ""; retried |  | 3455 |
| 1126 | M9 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.independence_day","step":"o8b","at":[-872,-2,-984],"inCar":false,"clock":"1974-07-04 3:58","money":199000,"car":null} |  | 3251 |
| 1146 | M9.o8b combat: Shoot back at Lonnie's crew, Eighth Ave | PASS | 4 of them, survive; FOUGHT with fists: 15 blows in 7 game s;  [10 game s] |  | 3147 |
| 1148 | M9 failed at o8b | FAIL | card ""; retried |  | 3138 |
| 1162 | M9 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.independence_day","step":"o8b","at":[-872,-2,-984],"inCar":false,"clock":"1974-07-04 3:58","money":199000,"car":null} |  | 3230 |
| 1166 | M9.o8b combat: Shoot back at Lonnie's crew, Eighth Ave | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 3210 |
| 1237 | M9.o9 evade: Lose them down Eighth, into Penn Station | PASS | shake: he is there, 18 m; up to 18 m off after 3 game s; RAN to a safe place, 275 m; LOST him without a jump in 56 game s;  [61 game s]; REPORTED to the police: assault+assault+assault (callbox), assault+assault+assault (callbox), assault+assault+assault (payphone) |  | 3599 |
| 1483 | M9.o10 cutscene: m09_concourse | PASS | watched to the end, 7 of 7 shots photographed, 56 s long |  | 3360 |
| 1484 | M9.o10 dialogue: Catch your breath with Delphine | PASS | the police looked for him for 45 game s and gave up; HUD "Go into Penn Station concourse"; WALKED in 14 m in 4 game s; in by the door ("Go in"); (to their floor: no elevator here that goes there) the scene waited; walked up from 52 m; (50 m short after 90 game s) (to their floor: no elevator here that goes there) played as a cutscene |  | 3408 |
| 1489 | M9 independence_day ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M9.o8b); steps with a fault: M9 failed, M9.o8b combat:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3392 |
