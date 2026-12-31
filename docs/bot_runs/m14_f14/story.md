Story run: missions 14 to 14, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 122 | Continue from before_M14_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2734 |
| 144 | M14 play as teddy_arce | PASS | as the lead picker does |  | 2578 |
| 386 | M14 cold_room begins | PASS | waypoint on the map; to its start: WALKED 652 m in 167 game s; carl_mayhew stands 8.3 m off; WALKED up to him, 7 m; context talk; available, act 2, 1974-07-18 | warn [mission] unresolved place here | 3243 |
| 507 | M14.o1 enter_interior: Collect at Kallis Furs, 29th & 7th | PASS | to interior.kallis_salon: WALKED in 459 m in 97 game s; in by the door ("Go in"); HUD "Collect from Mr. Kallis" [101 game s] |  | 3343 |
| 621 | M14.o2 dialogue: Collect from Mr. Kallis | PASS | HUD "Collect from Mr. Kallis"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.stavros_kallis 1.8 m; room shop (interior.kallis_salon): 87 m2, 3 places, 0 m above the street;  [14 game s] |  | 3084 |
| 730 | M14.o3 enter_interior: Varelas & Co. vaults, W 30th St | PASS | to interior.varelas_vault: WALKED in 240 m in 65 game s; in by the door ("Go in"); HUD "Talk to Yiannis by the coat racks" [76 game s] |  | 3541 |
| 840 | M14.o4 dialogue: Talk to Yiannis by the coat racks | PASS | char.yiannis_doukas 1.8 m; room vco_vault (interior.varelas_vault): 46 m2, 3 places, 0 m above the street;  [4 game s] |  | 3272 |
| 873 | M14.o4b combat: Stop the stick-up crew in the vault | PASS | 3 of them, firefight; FOUGHT with the gun: 4 shots and 0 blows in 6 game s, health 50;  [8 game s] |  | 3335 |
| 880 | M14.o4c dialogue: See if Yiannis is all right | PASS | heard, over by itself |  | 3355 |
| 976 | M14.o5 QUIT and Continue | PASS | Continue "ContinueW 30th St & 6th Ave — Thu Jul 18, 2:17 PM"; before {"mission":"mission.cold_room","step":"o5","at":[-463,-611],"inCar":false,"indoors":true,"clock":"1974-07-18 14:23","money":699000}; after {"mission":"mission.cold_room","step":"o5","at":[-463,-611],"inCar":false,"indoors":true,"clock":"1974-07-18 14:18","money":699000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2804 |
| 1128 | M14.o5 goto: Meet Mayhew at the kafeneio, 29th & 8th | PASS | to loc.kafeneio: WALKED 502 m in 133 game s; HUD "Talk to Mayhew at the kafeneio door" [143 game s] |  | 3274 |
| 1293 | M14.o6 dialogue: Talk to Mayhew at the kafeneio door | PASS | the scene waited; walked up from 16 m; char.carl_mayhew 1.8 m;  [16 game s] |  | 3091 |
| 1298 | M14 cold_room ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3097 |
