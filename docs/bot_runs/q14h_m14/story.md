Story run: missions 14 to 14, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 142 | Continue from before_M14_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2500 |
| 160 | M14 play as teddy_arce | PASS | as the lead picker does |  | 2555 |
| 449 | M14 cold_room begins | PASS | waypoint on the map; to its start: WALKED 650 m in 176 game s; char.carl_mayhew NOT in the world; JUMPED up to him; context greet; NO TALK offered: {"screen":"play","me":[-297.3,-671.6],"nearest":null,"active":"mission.side_wanted_1971"}; begun by missions.talk (bot) ; mission.side_wanted_1971 had begun instead (dropped by the bot); available, act 2, 1974-07-18 |  | 3159 |
| 475 | M14.o0 dialogue: Talk to Mayhew outside the Corwin | PASS | the scene waited; walked up from 8 m; char.carl_mayhew 5.2 m;  [12 game s] |  | 2943 |
| 595 | M14.o1 enter_interior: Collect at Kallis Furs, 29th & 7th | PASS | to interior.kallis_salon: WALKED in 452 m in 98 game s; in by the door ("Say hello"); HUD "Collect from Mr. Kallis" [113 game s] |  | 3162 |
| 622 | M14.o2 dialogue: Collect from Mr. Kallis | PASS | HUD "Collect from Mr. Kallis"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.stavros_kallis 2.6 m; room shop (interior.kallis_salon): 87 m2, 3 places, 0 m above the street;  [16 game s] |  | 3083 |
| 791 | M14.o3 enter_interior: Varelas & Co. vaults, W 30th St | PASS | to interior.varelas_vault: SKIPPED the way there (inside, but not in the room (7 m short after 90 game s), after 422 m), JUMPED (cell); HUD "Talk to Yiannis by the coat racks" [163 game s] |  | 3007 |
| 821 | M14.o4 dialogue: Talk to Yiannis by the coat racks | PASS | HUD "Talk to Yiannis by the coat racks"; WALKED in 0 m in 0 game s; already in it; char.yiannis_doukas 2.1 m; room vco_vault (interior.varelas_vault): 46 m2, 3 places, 0.3 m above the street;  [22 game s] |  | 3012 |
| 840 | M14.o4b combat: Stop the stick-up crew in the vault | PASS | 3 of them, firefight; FOUGHT with fists: 7 blows in 4 game s;  [7 game s] |  | 2926 |
| 853 | M14.o4c dialogue: See if Yiannis is all right | PASS | char.yiannis_doukas 2 m; room vco_vault (interior.varelas_vault): 46 m2, 3 places, 0.3 m above the street;  [6 game s] |  | 2935 |
| 955 | M14.o5 goto: Meet Mayhew at the kafeneio, 29th & 8th | PASS | to loc.kafeneio: SKIPPED the way there (the way out: 13 m short after 90 game s), JUMPED; HUD "Lose the police first" [93 game s]; REPORTED to the police: homicide (payphone) |  | 3392 |
| 1187 | M14.o6 dialogue: Talk to Mayhew at the kafeneio door | PASS | the police looked for him for 169 game s and gave up; the scene waited; walked up from 8 m; char.carl_mayhew 4.7 m;  [28 game s] |  | 3128 |
| 1193 | M14 cold_room ends | PASS | PLAYED WITH 3 SKIPPED STEPS (its start, M14.o3, M14.o5); before anyone has looked at the pictures; {"status":"done","act":2} |  | 3116 |
