Story run: missions 9 to 9, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 102 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2506 |
| 296 | M9 independence_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-04 20:05; waypoint on the map; to its start: WALKED 784 m in 183 game s; available, act 1, 1974-07-04; NOT played before it, closed with their pay, things and flags: 8,5,1,3,2,4,6,7 |  | 3638 |
| 534 | M9.o1 goto: First collection: Earl, 42nd & Seventh | PASS | to loc.poole_shine: WALKED 1058 m in 225 game s; HUD "Collect from Earl Poole" [226 game s] |  | 3470 |
| 566 | M9.o2 dialogue: Collect from Earl Poole | PASS | the scene waited; walked up from 12 m; char.earl_poole 2 m, char.dwayne_little 2.8 m;  [21 game s] |  | 3188 |
| 648 | M9.o3 enter_interior: Next: Royal Cafeteria, Eighth & 41st | PASS | to interior.royal_cafeteria: WALKED in 344 m in 73 game s; in by the door ("Go in"); HUD "Collect from the woman in oxblood" [76 game s] |  | 3370 |
| 687 | M9.o4 dialogue: Collect from the woman in oxblood | PASS | HUD "Collect from the woman in oxblood"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 4 m; char.delphine_moore 1.7 m; room shop (interior.royal_cafeteria): 310 m2, 33 places, 0 m above the street;  [28 game s] |  | 3443 |
| 692 | M9.o5 switch_to: Switch to Delphine | PASS | char.teddy_arce → char.delphine_moore by itself in 0 s, at -874,-1464 [1 game s] |  | 3468 |
| 1076 | M9.o6 follow: Follow your money down Eighth | PASS | tail: he is there, 19 m; up to 19 m off after 0 game s; WALKED behind him with W: 463 m in 370 game s, nearest 9.3 m; FOLLOWED to the end without a jump;  [373 game s] |  | 3349 |
| 1100 | M9.o7 dialogue: Watch Teddy and the man in the doorway | PASS | the scene waited; walked up from 3 m; char.teddy_arce 13.5 m, char.lonnie_gage 1.7 m;  [14 game s] |  | 3613 |
| 1118 | M9.o8b combat: Shoot back at Lonnie's crew, Eighth Ave | PASS | 4 of them, survive; FOUGHT with the gun: 6 shots and 0 blows in 3 game s, health 100;  [6 game s] |  | 3250 |
| 1198 | M9.o9 evade: Lose them down Eighth, into Penn Station | PASS | shake: he is there, 18 m; up to 18 m off after 3 game s; RAN to a safe place, 276 m; LOST him without a jump in 52 game s;  [57 game s]; REPORTED to the police: weapon_seen (callbox) |  | 3654 |
| 1312 | M9.o10 cutscene: m09_concourse | PASS | watched to the end, 7 of 7 shots photographed, 56 s long |  | 3502 |
| 1313 | M9.o10 dialogue: Catch your breath with Delphine | PASS | HUD "Go into Penn Station concourse"; WALKED in 12 m in 4 game s; in by the door ("Go in"); (to their floor: no elevator here that goes there) the scene waited; walked up from 52 m; played as a cutscene |  | 3502 |
| 1324 | M9 independence_day ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3516 |
