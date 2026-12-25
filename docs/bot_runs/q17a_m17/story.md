Story run: missions 17 to 17, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 121 | Continue from before_M17_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2437 |
| 147 | M17 play as delphine_moore | PASS | as the lead picker does |  | 2516 |
| 169 | M17 the_lease begins | PASS | waypoint on the map; to its start: WALKED 1 m in 1 game s; available, act 2, 1974-07-24 |  | 2635 |
| 212 | M17.o0 dialogue: Talk to Tina outside the Arden | PASS | the scene waited; walked up from 52 m; char.tina_mercado 4.7 m;  [26 game s] |  | 2674 |
| 293 | M17.o1 goto: The empty shop, W 37th St | PASS | to loc.beauty_shop: WALKED 190 m in 38 game s; HUD "Talk to the agent at the shop door" [40 game s] |  | 2849 |
| 328 | M17.o2 dialogue: Talk to the agent at the shop door | PASS | the scene waited; walked up from 13 m; npc.rental_agent 4.9 m;  [16 game s] |  | 2646 |
| 356 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 8 blows in 10 game s;  [13 game s] |  | 2803 |
| 358 | M17 failed at o2b | FAIL | card ""; retried |  | 2800 |
| 389 | M17 Retry on the card | PASS | Enter on the fail card; now {"step":"o2b","at":[-847,-2,-1143],"inCar":false,"clock":"1974-07-24 10:45","money":387500,"car":null} |  | 2708 |
| 423 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 9 blows in 8 game s;  [12 game s] |  | 2885 |
| 721 | M17.o3 enter_interior: Go over his head: Varelas, W 30th St | PASS | to interior.varelas_office: WALKED in 942 m in 243 game s; in by the door ("null"); HUD "Go up to Varelas & Co." [258 game s] |  | 3161 |
| 790 | M17.o4 cutscene: m17_two_bankers | PASS | watched to the end, 6 of 6 shots photographed, 31 s long |  | 3579 |
| 797 | M17.o4 dialogue: Talk to Mr. Varelas at his desk | PASS | HUD "Go up to Varelas & Co."; WALKED in 0 m in 0 game s; already in it; elevator to PH; played as a cutscene |  | 3571 |
| 811 | M17.o5 switch_to: Switch to Nick | FAIL | char.nick_varelas → char.nick_varelas by itself in 1 s, at -467,-596 [1 game s] |  | 3224 |
| 841 | M17.o6 dialogue: Talk to Eleni at her office door | PASS | HUD "Go into Varelas & Co."; WALKED in 1 m in 0 game s; in by the door ("Go in"); the scene waited; walked up from 3 m; char.eleni_varelas 0.4 m; room vco_dock (interior.varelas_office): 145 m2, 1 places, 0 m above the street;  [20 game s] |  | 3066 |
| 1197 | M17.o7 goto: Drive Miss Moore to the shop, W 37th | PASS | to loc.beauty_shop: WALKED 917 m in 240 game s; HUD "Go into Closed beauty shop" [246 game s] |  | 3592 |
| 1240 | M17.o8 dialogue: Look the shop over with Miss Moore | PASS | HUD "Go into Closed beauty shop"; WALKED in 14 m in 4 game s; in by the door ("Go in"); the scene waited; walked up from 2 m; char.delphine_moore 0.9 m; room shop (interior.beauty_shop): 54 m2, 7 places, 0 m above the street;  [37 game s] |  | 3402 |
| 1245 | M17 the_lease ends | PASS | PLAYED; steps with a fault: M17 failed, M17.o5 switch_to:; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3431 |
