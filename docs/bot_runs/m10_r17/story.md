Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 128 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of char.teddy_arce before preloadCine resolved: Low detail | 3036 |
| 334 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; waypoint on the map; to its start: WALKED 821 m in 177 game s; carl_mayhew stands 8.9 m off; WALKED up to him, 8 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3686 |
| 342 | M10.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | char.carl_mayhew 1.2 m;  [2 game s] |  | 3663 |
| 451 | M10.o1 goto: Flower District, W 28th St at dawn | PASS | to loc.moretti_flowers: WALKED 401 m in 98 game s; HUD "Collect from Anna Moretti" [99 game s] |  | 4025 |
| 747 | M10.o2 cutscene: m10_five_am | PASS | watched to the end, 8 of 8 shots photographed, 55 s long |  | 3709 |
| 752 | M10.o2 dialogue: Collect from Anna Moretti | PASS | the scene waited; walked up from 21 m; played as a cutscene |  | 3725 |
| 787 | M10.o2b enter_vehicle: Take Moretti's van, W 28th St | PASS | WALKED to it, 6 m; in the mission car with F [7 game s] |  | 3570 |
| 951 | M10.o2c chase: Beat the Carriers to Sixth & 38th | PASS | race: he is there, 49 m; up to 73 m off after 3 game s; AI-DRIVEN by the sim's debug driver: 908 m in 133 game s (arrived); the rival was not there first; finished without a jump;  [139 game s] |  | 3882 |
| 1222 | M10.o3 goto: The Baeks' shop, W 29th St | PASS | to loc.baek_wholesale: AI-DRIVEN 1251 m in 245 game s; HUD "Collect from Mr. Baek. Again." [260 game s] |  | 4007 |
| 1262 | M10.o4 dialogue: Collect from Mr. Baek. Again. | PASS | the scene waited; walked up from 14 m; DRIVEN up to them with the keys, 8 m; char.jung_ho_baek 8.4 m, char.mi_sook_baek 9.7 m;  [15 game s] |  | 4191 |
| 1473 | M10.o5 enter_interior: Bring it to Mayhew, the Shamrock Rail | PASS | to interior.shamrock_rail: WALKED in 801 m in 190 game s; in by the door ("Go in"); HUD "Watch Mayhew count" [192 game s] |  | 3808 |
| 1504 | M10.o6 dialogue: Watch Mayhew count | PASS | HUD "Watch Mayhew count"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 8 m; char.carl_mayhew 2.3 m; room shop (interior.shamrock_rail): 77 m2, 13 places, 0 m above the street;  [13 game s] |  | 3782 |
| 1510 | M10 five_am ends | PASS | PLAYED; the clock was set by the bot at its start; 0 of 6 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3788 |
