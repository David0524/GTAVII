Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 118 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2618 |
| 308 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; waypoint on the map; to its start: WALKED 814 m in 172 game s; carl_mayhew stands 8.8 m off; WALKED up to him, 9 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3287 |
| 321 | M10.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | char.carl_mayhew 0.4 m;  [6 game s] |  | 3342 |
| 423 | M10.o1 goto: Flower District, W 28th St at dawn | PASS | to loc.moretti_flowers: WALKED 399 m in 95 game s; HUD "Collect from Anna Moretti" [97 game s] |  | 3477 |
| 508 | M10.o2 cutscene: m10_five_am | PASS | watched to the end, 8 of 8 shots photographed, 55 s long |  | 3108 |
| 511 | M10.o2 dialogue: Collect from Anna Moretti | PASS | the scene waited; walked up from 21 m; played as a cutscene |  | 3156 |
| 659 | M10.o2b enter_vehicle: Take Moretti's van, W 28th St | PASS | (208 m short after 120 game s) JUMPED to the car; in the mission car with F [127 game s] |  | 3404 |
| 913 | M10.o2c chase: Beat the Carriers to Sixth & 38th | PASS | race: he is there, 19 m; up to 26 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 571 m in 238 game s (arrived); the rival got there first, after 110 s; finished without a jump;  [243 game s] |  | 3241 |
| 972 | M10.o2d combat: Take Moretti's cash box back | PASS | 2 of them, melee; FOUGHT with fists: 95 blows in 48 game s, health 60;  [51 game s] |  | 3146 |
| 976 | M10 failed at o2d | FAIL | card " Five A.M. · Failed Back to one The van won't run any more. Time8:57WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3176 |
| 992 | M10 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.five_am","step":"o2d","at":[-339,5,-1209],"inCar":false,"clock":"1974-07-08 10:06","money":399000,"car":{"state":"ok","off":26,"stage":"intact","engine":1}} |  | 3235 |
| 1009 | M10.o2d combat: Take Moretti's cash box back | PASS | 2 of them, melee; FOUGHT with fists: 7 blows in 5 game s, health 1;  [8 game s] |  | 3093 |
| 1381 | M10.o3 goto: The Baeks' shop, W 29th St | PASS | WALKED back to the car, 26 m, in with F; to loc.baek_wholesale: AI-DRIVEN 1190 m in 341 game s; HUD "Collect from Mr. Baek. Again." [356 game s] |  | 3463 |
| 1413 | M10.o4 dialogue: Collect from Mr. Baek. Again. | PASS | the scene waited; walked up from 14 m; DRIVEN up to them with the keys, 6 m; char.jung_ho_baek 12.4 m, char.mi_sook_baek 13.8 m;  [21 game s] |  | 3401 |
| 1632 | M10.o5 enter_interior: Bring it to Mayhew, the Shamrock Rail | PASS | to interior.shamrock_rail: WALKED in 810 m in 200 game s; in by the door ("Go in"); HUD "Watch Mayhew count" [204 game s] |  | 3627 |
| 1656 | M10.o6 dialogue: Watch Mayhew count | PASS | HUD "Watch Mayhew count"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 8 m; char.carl_mayhew 2.1 m; room shop (interior.shamrock_rail): 77 m2, 13 places, 0 m above the street;  [15 game s] |  | 3463 |
| 1661 | M10 five_am ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M10.o2b); steps with a fault: M10 failed; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3487 |
