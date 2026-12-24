Story run: missions 7 to 7, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 69 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2647 |
| 274 | M7 yes begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-01 16:05; waypoint on the map; to its start: WALKED 800 m in 197 game s; available, act 1, 1974-07-01; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4,6 |  | 3525 |
| 343 | M7.o1 dialogue: Talk to Prentiss by the elevator | PASS | HUD "Walk up Broadway with Mayhew"; WALKED in 45 m in 22 game s; in by the door ("Go in"); the scene waited; walked up from 3 m; to the middle of the room; to the middle of the room; to the middle of the room; char.vic_prentiss 8.2 m, char.walter_hollis 8.1 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 8 places, 0 m above the street;  [60 game s] |  | 3333 |
| 608 | M7.o2 goto: Dinner at Ma's, Penn South | PASS | to loc.penn_south: WALKED 963 m in 249 game s; HUD "Go into Carmen's apartment" [256 game s] |  | 3663 |
| 679 | M7.o2b dialogue: Go up to Ma's apartment for dinner | PASS | HUD "Go into Carmen's apartment"; WALKED in 78 m in 19 game s; in by the door ("Go in"); elevator to 5; char.carmen_arce 2.9 m, npc.penn_south_neighbor 2.4 m; room home_dining (interior.carmen_apartment): 16 m2, 3 places, 10.9 m above the street;  [64 game s] |  | 3182 |
| 715 | M7.o3 dialogue: Sit down. Eat. Talk to Ma | PASS | char.carmen_arce 2.9 m; room home_dining (interior.carmen_apartment): 16 m2, 3 places, 10.9 m above the street;  [28 game s] |  | 3202 |
| 871 | M7.o4 enter_interior: Find Mayhew: station house, W 31st | PASS | to interior.station_house_desk: WALKED in 543 m in 132 game s; elevator to L; in by the door ("Go in"); HUD "Ask Kearney at the front desk" [149 game s] |  | 3680 |
| 904 | M7.o5 dialogue: Ask Kearney at the front desk | PASS | HUD "Ask Kearney at the front desk"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.pat_kearney 1.3 m; room precinct_front (interior.station_house_desk): 83 m2, 19 places, 0 m above the street;  [25 game s] |  | 3359 |
| 938 | M7.o6 enter_interior: The Shamrock Rail, 31st & Eighth | PASS | to interior.shamrock_rail: WALKED in 86 m in 20 game s; in by the door ("Go in"); HUD "Tell Mayhew yes" [29 game s] |  | 3168 |
| 997 | M7.o7 cutscene: m07_yes | PASS | watched to the end, 6 of 6 shots photographed, 33 s long |  | 3324 |
| 999 | M7.o7 dialogue: Tell Mayhew yes | PASS | HUD "Tell Mayhew yes"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 7 m; played as a cutscene |  | 3330 |
| 1028 | M7.o8 dialogue: Talk to Mayhew again at the bar | PASS | char.carl_mayhew 2.7 m; room shop (interior.shamrock_rail): 77 m2, 13 places, 0 m above the street;  [4 game s] |  | 3392 |
| 1033 | M7 yes ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3415 |
