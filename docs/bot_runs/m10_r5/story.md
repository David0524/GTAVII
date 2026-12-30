Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 92 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2866 |
| 284 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; waypoint on the map; to its start: WALKED 824 m in 175 game s; carl_mayhew stands 9.5 m off; WALKED up to him, 8 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3645 |
| 298 | M10.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | char.carl_mayhew 0.9 m;  [6 game s] |  | 3698 |
| 398 | M10.o1 goto: Flower District, W 28th St at dawn | PASS | to loc.moretti_flowers: WALKED 400 m in 93 game s; HUD "Collect from Anna Moretti" [94 game s] |  | 3793 |
| 483 | M10.o2 cutscene: m10_five_am | PASS | watched to the end, 8 of 8 shots photographed, 55 s long |  | 3799 |
| 485 | M10.o2 dialogue: Collect from Anna Moretti | PASS | the scene waited; walked up from 21 m; played as a cutscene |  | 3751 |
| 512 | M10.o2b enter_vehicle: Take Moretti's van, W 28th St | PASS | WALKED to it, 3 m; in the mission car with F [7 game s] |  | 3624 |
| 741 | M10.o2c chase: Beat the Carriers to Sixth & 38th | PASS | race: he is there, 6 m; up to 11 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 912 m in 217 game s (arrived); the rival got there first, after 151 s; finished without a jump;  [223 game s] |  | 3828 |
| 778 | M10.o2d combat: Take Moretti's cash box back | PASS | 2 of them, melee; FOUGHT with fists: 6 blows in 16 game s, health 63;  [17 game s] |  | 3771 |
| 780 | M10 failed at o2d | FAIL | card ""; what he took last: [{"t":331.887,"type":"impact","by":null,"amount":20.9,"region":null,"killed":false,"dealt":21,"left":79,"at":[-337,-435]},{"t":526.596,"type":"melee","by":"obj.o2d.5249.0.1","amount":16,"region":"torso","killed":false,"dealt":16,"left":63,"at":[-336,-1210]},{"t":542.928,"type":"impact","by":null,"amount":101.2,"region":null,"killed":true,"dealt":63,"left":60,"at":[-1144,-560]}]; retried |  | 3783 |
| 795 | M10 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.five_am","step":"o2d","at":[-336,6,-1208],"inCar":false,"clock":"1974-07-08 8:56","money":399000,"car":null} |  | 3888 |
| 826 | M10.o2d combat: Take Moretti's cash box back | PASS | 2 of them, melee; FOUGHT with fists: 13 blows in 10 game s, health 73;  [11 game s] |  | 3552 |
| 1069 | M10.o3 goto: The Baeks' shop, W 29th St | PASS | to loc.baek_wholesale: WALKED 785 m in 211 game s; HUD "Collect from Mr. Baek. Again." [213 game s] |  | 4022 |
| 1101 | M10.o4 dialogue: Collect from Mr. Baek. Again. | PASS | the scene waited; walked up from 14 m; char.jung_ho_baek 1.6 m, char.mi_sook_baek 1.6 m;  [23 game s] |  | 4022 |
| 1326 | M10.o5 enter_interior: Bring it to Mayhew, the Shamrock Rail | PASS | to interior.shamrock_rail: WALKED in 801 m in 207 game s; in by the door ("Go in"); HUD "Watch Mayhew count" [209 game s] |  | 3877 |
| 1349 | M10.o6 dialogue: Watch Mayhew count | PASS | HUD "Watch Mayhew count"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 8 m; char.carl_mayhew 2.2 m; room shop (interior.shamrock_rail): 77 m2, 13 places, 0 m above the street;  [15 game s] |  | 3743 |
| 1353 | M10 five_am ends | PASS | PLAYED; steps with a fault: M10 failed; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3766 |
