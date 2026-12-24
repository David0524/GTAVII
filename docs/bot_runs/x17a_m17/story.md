Story run: missions 17 to 17, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 154 | Continue from before_M17_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2260 |
| 193 | M17 play as delphine_moore | PASS | as the lead picker does |  | 2485 |
| 205 | M17 the_lease begins | PASS | waypoint on the map; to its start: WALKED 1 m in 1 game s; available, act 2, 1974-07-24 |  | 2587 |
| 244 | M17.o0 dialogue: Talk to Tina outside the Arden | PASS | the scene waited; walked up from 16 m; char.tina_mercado 0.3 m;  [16 game s] |  | 2607 |
| 371 | M17.o1 goto: The empty shop, W 37th St | PASS | to loc.beauty_shop: WALKED 334 m in 82 game s; HUD "Talk to the agent at the shop door" [84 game s] |  | 3144 |
| 404 | M17.o2 dialogue: Talk to the agent at the shop door | PASS | the scene waited; walked up from 16 m; npc.rental_agent 2.5 m;  [20 game s] |  | 3002 |
| 437 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 10 blows in 15 game s, health 53;  [18 game s] |  | 3074 |
| 784 | M17.o3 enter_interior: Go over his head: Varelas, W 30th St | PASS | to interior.varelas_office: WALKED in 796 m in 192 game s; in by the door ("Go in"); HUD "Lose the police first"; waited 34 game s for the police to give up [277 game s]; REPORTED to the police: homicide (payphone), homicide (payphone), homicide+homicide (payphone) |  | 3305 |
| 862 | M17.o4 cutscene: m17_two_bankers | PASS | watched to the end, 6 of 6 shots photographed, 31 s long |  | 3339 |
| 865 | M17.o4 dialogue: Talk to Mr. Varelas at his desk | PASS | HUD "Go up to Varelas & Co."; WALKED in 0 m in 0 game s; already in it; elevator to PH; played as a cutscene |  | 3369 |
| 915 | M17.o6 dialogue: Talk to Eleni at her office door | PASS | HUD "Switch to Nick"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.eleni_varelas 2.2 m; room vco_cutting_floor (interior.varelas_office): 226 m2, 4 places, 71 m above the street;  [25 game s] |  | 2894 |
| 1216 | M17.o7 goto: Meet Miss Moore at the shop, W 37th | PASS | to loc.beauty_shop: WALKED 790 m in 197 game s; HUD "Go into Closed beauty shop" [219 game s] |  | 3686 |
| 1261 | M17.o8 dialogue: Look the shop over with Miss Moore | FAIL | HUD "Go into Closed beauty shop"; WALKED in 12 m in 4 game s; in by the door ("Go in"); the scene waited; walked up from 2 m; char.delphine_moore 0.7 m; room shop (interior.beauty_shop): 54 m2, 0 places, 0 m above the street; NOT THE ROOM IT SHOULD BE;  [35 game s] |  | 3608 |
| 1266 | M17 the_lease ends | PASS | PLAYED; steps with a fault: M17.o8 dialogue:; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3637 |
