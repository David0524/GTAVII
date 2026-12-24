Story run: missions 14 to 14, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 122 | Continue from before_M14_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2425 |
| 138 | M14 play as teddy_arce | PASS | as the lead picker does |  | 2599 |
| 421 | M14 cold_room begins | PASS | waypoint on the map; to its start: WALKED 651 m in 169 game s; char.carl_mayhew NOT in the world; JUMPED up to him; context greet; NO TALK offered: {"screen":"play","me":[-297.6,-671.6],"nearest":null,"active":"mission.side_wanted_1971","clock":"1974-07-18 13:13","status":"available","saved":null,"act":2,"lead":"char.teddy_arce","health":null}; begun by missions.talk (bot) ; mission.side_wanted_1971 had begun instead (dropped by the bot); available, act 2, 1974-07-18 |  | 2991 |
| 444 | M14.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | the scene waited; walked up from 9 m; char.carl_mayhew 5.8 m;  [14 game s] |  | 2961 |
| 558 | M14.o1 enter_interior: Collect at Kallis Furs, 29th & 7th | PASS | to interior.kallis_salon: WALKED in 453 m in 96 game s; in by the door ("Go in"); HUD "Collect from Mr. Kallis" [99 game s] |  | 3000 |
| 585 | M14.o2 dialogue: Collect from Mr. Kallis | PASS | HUD "Collect from Mr. Kallis"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.stavros_kallis 1.9 m; room shop (interior.kallis_salon): 87 m2, 3 places, 0 m above the street;  [17 game s] |  | 2983 |
| 666 | M14.o3 enter_interior: Varelas & Co. vaults, W 30th St | PASS | to interior.varelas_vault: WALKED in 239 m in 61 game s; in by the door ("Go in"); HUD "Talk to Yiannis by the coat racks" [71 game s] |  | 3223 |
| 695 | M14.o4 dialogue: Talk to Yiannis by the coat racks | PASS | HUD "Talk to Yiannis by the coat racks"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.yiannis_doukas 2 m; room vco_vault (interior.varelas_vault): 46 m2, 3 places, 0 m above the street;  [23 game s] |  | 2940 |
| 712 | M14.o4b combat: Stop the stick-up crew in the vault | PASS | 3 of them, firefight; FOUGHT with fists: 4 blows in 3 game s;  [6 game s] |  | 3013 |
| 724 | M14.o4c dialogue: See if Yiannis is all right | PASS | char.yiannis_doukas 2.2 m; room vco_vault (interior.varelas_vault): 46 m2, 3 places, 0 m above the street;  [6 game s] |  | 3040 |
| 876 | M14.o5 goto: Meet Mayhew at the kafeneio, 29th & 8th | PASS | to loc.kafeneio: WALKED 502 m in 132 game s; HUD "Talk to Mayhew at the kafeneio door" [142 game s] |  | 3118 |
| 914 | M14.o6 dialogue: Talk to Mayhew at the kafeneio door | PASS | the scene waited; walked up from 15 m; char.carl_mayhew 5.3 m;  [32 game s] |  | 3051 |
| 918 | M14 cold_room ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); before anyone has looked at the pictures; {"status":"done","act":2} |  | 3095 |
