Story run: missions 9 to 9, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 104 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3055 |
| 309 | M9 independence_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-04 20:05; waypoint on the map; to its start: WALKED 775 m in 180 game s; available, act 1, 1974-07-04; NOT played before it, closed with their pay, things and flags: 8,5,1,3,2,4,6,7 |  | 3934 |
| 561 | M9.o1 goto: First collection: Earl, 42nd & Seventh | PASS | to loc.poole_shine: WALKED 1056 m in 220 game s; HUD "Collect from Earl Poole" [222 game s] |  | 3745 |
| 611 | M9.o2 dialogue: Collect from Earl Poole | PASS | the scene waited; walked up from 28 m; char.earl_poole 2.7 m, char.dwayne_little 3.2 m;  [20 game s] |  | 3628 |
| 718 | M9.o3 enter_interior: Next: Royal Cafeteria, Eighth & 41st | PASS | to interior.royal_cafeteria: WALKED in 319 m in 74 game s; in by the door ("null"); HUD "Collect from the woman in oxblood" [88 game s] |  | 3800 |
| 771 | M9.o4 dialogue: Collect from the woman in oxblood | PASS | HUD "Collect from the woman in oxblood"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 4 m; char.delphine_moore 2.6 m; room shop (interior.royal_cafeteria): 310 m2, 33 places, 0 m above the street;  [23 game s] |  | 3592 |
| 783 | M9.o5 switch_to: Switch to Delphine | PASS | char.teddy_arce → char.delphine_moore by itself in 4 s, at -874,-1464 [6 game s] |  | 3653 |
| 1169 | M9.o6 follow: Follow your money down Eighth | PASS | tail: he is there, 18 m; up to 18 m off after 0 game s; WALKED behind him with W: 452 m in 361 game s, nearest 9 m; FOLLOWED to the end without a jump;  [363 game s] |  | 3760 |
| 1186 | M9.o7 dialogue: Watch Teddy and the man in the doorway | PASS | char.teddy_arce 0 m, char.lonnie_gage 14.5 m;  [5 game s] |  | 3681 |
| 1201 | M9.o8b combat: Shoot back at Lonnie's crew, Eighth Ave | PASS | 4 of them, survive; FOUGHT with the gun: 5 shots and 0 blows in 4 game s, health 66;  [5 game s] |  | 3627 |
| 1210 | M9 looks after himself | PASS | BLEEDING at 63 health: gauze put on;  |  | 3638 |
| 1293 | M9.o9 evade: Lose them down Eighth, into Penn Station | PASS | shake: he is there, 32 m; up to 32 m off after 3 game s; RAN to a safe place, 276 m; LOST him without a jump in 55 game s;  [60 game s]; REPORTED to the police: shots_fired+shooting+shooting+shooting+shooting+shooting (callbox), shots_fired+shooting+shooting+shooting+shooting+shooting (callbox) |  | 3877 |
| 1719 | M9.o10 cutscene: m09_concourse | PASS | watched to the end, 7 of 7 shots photographed, 56 s long |  | 3491 |
| 1724 | M9.o10 dialogue: Catch your breath with Delphine | PASS | the police looked for him for 136 game s and gave up; HUD "Go into Penn Station concourse"; WALKED in 13 m in 4 game s; in by the door ("Go in"); to them by the stairs; played as a cutscene |  | 3516 |
| 1732 | M9 independence_day ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3498 |
