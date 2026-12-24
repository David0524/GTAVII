Story run: missions 17 to 17, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 89 | Continue from before_M17_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2410 |
| 111 | M17 play as delphine_moore | PASS | as the lead picker does |  | 2568 |
| 131 | M17 the_lease begins | PASS | waypoint on the map; to its start: WALKED 1 m in 1 game s; available, act 2, 1974-07-24 |  | 2539 |
| 176 | M17.o0 dialogue: Talk to Tina outside the Arden | PASS | the scene waited; walked up from 15 m; char.tina_mercado 0.3 m;  [16 game s] |  | 2761 |
| 284 | M17.o1 goto: The empty shop, W 37th St | PASS | to loc.beauty_shop: WALKED 336 m in 78 game s; HUD "Talk to the agent at the shop door" [80 game s] |  | 2977 |
| 314 | M17.o2 dialogue: Talk to the agent at the shop door | PASS | the scene waited; walked up from 15 m; npc.rental_agent 1.6 m;  [18 game s] |  | 2987 |
| 349 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 17 blows in 13 game s, health 3;  [16 game s] |  | 3199 |
| 658 | M17.o3 enter_interior: Go over his head: Varelas, W 30th St | PASS | to interior.varelas_office: WALKED in 817 m in 201 game s; in by the door ("Go in"); HUD "Go up to Varelas & Co." [205 game s] |  | 3114 |
| 731 | M17.o4 cutscene: m17_two_bankers | PASS | watched to the end, 6 of 6 shots photographed, 31 s long |  | 3304 |
| 733 | M17.o4 dialogue: Talk to Mr. Varelas at his desk | PASS | HUD "Go up to Varelas & Co."; WALKED in 0 m in 0 game s; already in it; elevator to PH; played as a cutscene |  | 3320 |
| 780 | M17.o6 dialogue: Talk to Eleni at her office door | PASS | HUD "Switch to Nick"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.eleni_varelas 1.2 m; room vco_cutting_floor (interior.varelas_office): 226 m2, 3 places, 71 m above the street;  [24 game s] |  | 3010 |
| 1125 | M17.o7 goto: Meet Miss Moore at the shop, W 37th | PASS | to loc.beauty_shop: WALKED 794 m in 202 game s; HUD "Go into Closed beauty shop" [227 game s] |  | 3585 |
| 1171 | M17.o8 dialogue: Look the shop over with Miss Moore | FAIL | HUD "Go into Closed beauty shop"; WALKED in 11 m in 3 game s; in by the door ("Go in"); the scene waited; walked up from 2 m; char.delphine_moore 1.2 m; room shop (interior.beauty_shop): 54 m2, 0 places, 0 m above the street; NOT THE ROOM IT SHOULD BE;  [33 game s] |  | 3656 |
| 1178 | M17 the_lease ends | PASS | PLAYED; steps with a fault: M17.o8 dialogue:; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3684 |
