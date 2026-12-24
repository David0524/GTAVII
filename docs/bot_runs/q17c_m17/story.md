Story run: missions 17 to 17, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 125 | Continue from before_M17_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2287 |
| 146 | M17 play as delphine_moore | PASS | as the lead picker does |  | 2708 |
| 159 | M17 the_lease begins | PASS | waypoint on the map; to its start: WALKED 2 m in 1 game s; available, act 2, 1974-07-24 |  | 2505 |
| 199 | M17.o0 dialogue: Talk to Tina outside the Arden | PASS | the scene waited; walked up from 52 m; char.tina_mercado 5.5 m;  [25 game s] |  | 2815 |
| 309 | M17.o1 goto: The empty shop, W 37th St | PASS | to loc.beauty_shop: WALKED 320 m in 71 game s; HUD "Talk to the agent at the shop door" [73 game s] |  | 3127 |
| 337 | M17.o2 dialogue: Talk to the agent at the shop door | PASS | the scene waited; walked up from 16 m; npc.rental_agent 6.1 m;  [21 game s] |  | 3027 |
| 367 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 12 blows in 8 game s;  [11 game s] |  | 3037 |
| 4122 | M17.o3 enter_interior: Go over his head: Varelas, W 30th St | PASS | to interior.varelas_office: SKIPPED the way there (to the door: 684 m short after 915 game s, after 769 m), JUMPED (false); HUD "Go over his head: Varelas, W 30th St" [199 game s] |  | 2958 |
| 4124 | M17 failed at o3 | FAIL | card ""; retried |  | 2947 |
| 4144 | M17 Retry on the card | PASS | Enter on the fail card; now {"step":"o2b","at":[-713,0,-1158],"inCar":false,"clock":"1974-07-24 11:03","money":387500,"car":null} |  | 2877 |
| 4158 | M17.o2b combat: Stop Lonnie's boys smashing the shop | PASS | 2 of them, melee; FOUGHT with fists: 0 blows in 1 game s;  [4 game s] |  | 2731 |
| 4160 | M17 failed at o2b | FAIL | card ""; retried |  | 2738 |
| 4177 | M17 Retry on the card | PASS | Enter on the fail card; now {"step":"o2b","at":[-713,0,-1158],"inCar":false,"clock":"1974-07-24 11:03","money":387500,"car":null} |  | 2783 |
| 4182 | M17.o2b combat: Stop Lonnie's boys smashing the shop | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 2758 |
| 5116 | M17.o3 enter_interior: Go over his head: Varelas, W 30th St | PASS | to interior.varelas_office: SKIPPED the way there (to the door: 55 m short after 920 game s, after 3760 m), JUMPED (door); HUD "Go up to Varelas & Co." [924 game s] |  | 3239 |
| 5185 | M17.o4 cutscene: m17_two_bankers | PASS | watched to the end, 6 of 6 shots photographed, 31 s long |  | 3666 |
| 5189 | M17.o4 dialogue: Talk to Mr. Varelas at his desk | PASS | HUD "Go up to Varelas & Co."; WALKED in 0 m in 0 game s; already in it; elevator to PH; played as a cutscene |  | 3707 |
| 5200 | M17.o5 switch_to: Switch to Nick | FAIL | char.nick_varelas → char.nick_varelas by itself in 1 s, at -463,-622 [1 game s] |  | 3182 |
| 5234 | M17.o6 dialogue: Talk to Eleni at her office door | PASS | HUD "Talk to Eleni at her office door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.eleni_varelas 2.8 m; room vco_cutting_floor (interior.varelas_office): 226 m2, 3 places, 71 m above the street;  [28 game s] |  | 3167 |
| 5466 | M17.o7 goto: Drive Miss Moore to the shop, W 37th | PASS | to loc.beauty_shop: WALKED 787 m in 203 game s; HUD "Go into Closed beauty shop" [224 game s] |  | 3414 |
| 5472 | M17 the_lease ends | FAIL | FAILED; steps with a fault: M17 failed, M17.o2b combat:, M17.o5 switch_to:; before anyone has looked at the pictures; null |  | 3403 |
