Story run: missions 17 to 17, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 143 | Continue from before_M17_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2652 |
| 171 | M17 play as delphine_moore | PASS | as the lead picker does |  | 2988 |
| 184 | M17 the_lease begins | PASS | waypoint on the map; to its start: WALKED 1 m in 0 game s; available, act 2, 1974-07-24 |  | 3139 |
| 274 | M17.o0 dialogue: Talk to Tina outside the Arden | PASS | the scene waited; walked up from 15 m; char.tina_mercado 1.6 m;  [12 game s] |  | 2778 |
| 384 | M17.o1 goto: The empty shop, W 37th St | PASS | to loc.beauty_shop: WALKED 336 m in 76 game s; HUD "Talk to the agent at the shop door" [77 game s] |  | 3393 |
| 536 | M17.o2 dialogue: Talk to the agent at the shop door | PASS | the scene waited; walked up from 16 m; npc.rental_agent 2.5 m;  [12 game s] |  | 3138 |
| 561 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 3 blows in 4 game s, health 40;  [5 game s] |  | 3149 |
| 574 | M17 looks after himself | PASS | BLEEDING at 35 health: gauze put on;  |  | 3198 |
| 823 | M17.o3 enter_interior: Go over his head: Varelas, W 30th St | PASS | to interior.varelas_office: WALKED in 805 m in 202 game s; in by the door ("Go in"); HUD "Go up to Varelas & Co." [206 game s] |  | 3530 |
| 1424 | M17.o4 cutscene: m17_two_bankers | PASS | watched to the end, 6 of 6 shots photographed, 31 s long |  | 3179 |
| 1429 | M17.o4 dialogue: Talk to Mr. Varelas at his desk | PASS | HUD "Go up to Varelas & Co."; WALKED in 0 m in 0 game s; already in it; elevator to PH; played as a cutscene |  | 3192 |
| 1451 | M17.o5 switch_to: Switch to Nick | PASS | char.nick_varelas → char.nick_varelas by itself in 2 s, at -463,-622 [1 game s] |  | 3178 |
| 1594 | M17.o6 dialogue: Talk to Eleni at her office door | PASS | HUD "Talk to Eleni at her office door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.eleni_varelas 2.4 m; room vco_cutting_floor (interior.varelas_office): 226 m2, 4 places, 71 m above the street;  [12 game s] |  | 3154 |
| 1692 | M17.o7 QUIT and Continue | PASS | Continue "ContinueW 30th St & 6th Ave — Wed Jul 24, 1:04 PM"; before {"mission":"mission.the_lease","step":"o7","at":[-466,-620],"inCar":false,"indoors":true,"clock":"1974-07-24 13:10","money":430000}; after {"mission":"mission.the_lease","step":"o7","at":[-466,-620],"inCar":false,"indoors":true,"clock":"1974-07-24 13:05","money":430000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2424 |
| 1937 | M17.o7 goto: Meet Miss Moore at the shop, W 37th | PASS | to loc.beauty_shop: WALKED 789 m in 203 game s; HUD "Go into Closed beauty shop" [224 game s] |  | 3352 |
| 2119 | M17.o8 dialogue: Look the shop over with Miss Moore | PASS | HUD "Go into Closed beauty shop"; WALKED in 14 m in 4 game s; in by the door ("Go in"); the scene waited; walked up from 2 m; char.delphine_moore 1.3 m; room shop (interior.beauty_shop): 54 m2, 0 places, 0 m above the street;  [22 game s] |  | 3139 |
| 2123 | M17 the_lease ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3137 |
