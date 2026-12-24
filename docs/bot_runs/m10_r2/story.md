Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 139 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2504 |
| 390 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; waypoint on the map; to its start: WALKED 825 m in 174 game s; carl_mayhew stands 7.8 m off; WALKED up to him, 7 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3230 |
| 405 | M10.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | char.carl_mayhew 0.7 m;  [6 game s] |  | 3258 |
| 520 | M10.o1 goto: Flower District, W 28th St at dawn | PASS | to loc.moretti_flowers: WALKED 400 m in 97 game s; HUD "Collect from Anna Moretti" [99 game s] |  | 3458 |
| 606 | M10.o2 cutscene: m10_five_am | PASS | watched to the end, 8 of 8 shots photographed, 54 s long |  | 3306 |
| 608 | M10.o2 dialogue: Collect from Anna Moretti | PASS | the scene waited; walked up from 20 m; played as a cutscene |  | 3309 |
| 638 | M10.o2c chase: Beat the Carriers to Sixth Avenue | PASS | race: he is there, 8 m; up to 15 m off after 4 game s; no debug driver (no car, no finish or no debug driver); then JUMPED to the finish [7 game s] |  | 3024 |
| 642 | M10.o2d combat: Take Moretti's cash box back | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3032 |
| 747 | M10.o3 goto: The Baeks' shop, W 29th St | PASS | to loc.baek_wholesale: WALKED 331 m in 84 game s; HUD "Collect from Mr. Baek. Again." [85 game s] |  | 3374 |
| 780 | M10.o4 dialogue: Collect from Mr. Baek. Again. | PASS | the scene waited; walked up from 14 m; char.jung_ho_baek 1.5 m, char.mi_sook_baek 1.2 m;  [25 game s] |  | 3268 |
| 1034 | M10.o5 enter_interior: Bring it to Mayhew, the Shamrock Rail | PASS | to interior.shamrock_rail: WALKED in 867 m in 226 game s; in by the door ("Go in"); HUD "Watch Mayhew count" [229 game s] |  | 3341 |
| 1061 | M10.o6 dialogue: Watch Mayhew count | PASS | HUD "Watch Mayhew count"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 7 m; char.carl_mayhew 2.1 m; room shop (interior.shamrock_rail): 77 m2, 13 places, 0 m above the street;  [15 game s] |  | 3324 |
| 1067 | M10 five_am ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M10.o2c); steps with a fault: M10.o2d combat:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3361 |
