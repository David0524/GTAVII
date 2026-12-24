Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 70 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2620 |
| 268 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; waypoint on the map; to its start: WALKED 832 m in 186 game s; carl_mayhew stands 8.8 m off; WALKED up to him, 8 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3284 |
| 282 | M10.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | char.carl_mayhew 0.5 m;  [6 game s] |  | 3173 |
| 386 | M10.o1 goto: Flower District, W 28th St at dawn | PASS | to loc.moretti_flowers: WALKED 399 m in 98 game s; HUD "Collect from Anna Moretti" [99 game s] |  | 3461 |
| 469 | M10.o2 cutscene: m10_five_am | PASS | watched to the end, 8 of 8 shots photographed, 54 s long | [frame] missions threw (1×, the frame carries on): undefined is not iterable (cannot read property Symbol(Symbol.iterator)) TypeError: undefined is not iterable (cannot read property Symbol(Symbol.ite | 3210 |
| 471 | M10.o2 dialogue: Collect from Anna Moretti | PASS | the scene waited; walked up from 20 m; played as a cutscene |  | 3212 |
| 492 | M10.o2c chase: Beat the Carriers to Sixth Avenue | PASS | NO PICTURE of him; 1 game s, nobody stopped him; HUD "Beat the Carriers to Sixth Avenue" [2 game s] | warn [mission] mission.five_am o2c: npc.flower_truck_driver could not be placed | 3274 |
| 496 | M10 failed at o2c | FAIL | card " Five A.M. · Failed Back to one They never showed. Try again. Time1:57WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3281 |
| 511 | M10 Retry on the card | FAIL | Enter on the fail card; now {"job":null,"step":null,"at":[-466,-1,-422],"inCar":false,"clock":"1974-07-08 7:08","money":399000,"car":null} | [frame] missions threw (8×, the frame carries on): undefined is not iterable (cannot read property Symbol(Symbol.iterator)) TypeError: undefined is not iterable (cannot read property Symbol(Symbol.ite; warn [mission] mission.five_am o2c: npc.flower_truck_driver could not be placed | 3366 |
| 515 | M10 five_am ends | FAIL | FAILED; steps with a fault: M10 failed; the clock was set by the bot at its start; before anyone has looked at the pictures; null |  | 3375 |
