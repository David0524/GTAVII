Story run: missions 4 to 4, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 88 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2521 |
| 226 | M4 surcharge begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-25 8:05; JUMPED to -775,-1144 (BOT_NEAR); waypoint on the map; to its start: WALKED 6 m in 2 game s; char.sam_feld NOT in the world; into feld_loft; in by the door ("Go in"); elevator to 9; WALKED up to him, 12 m; context talk; available, act 1, 1974-06-25; NOT played before it, closed with their pay, things and flags: 1,3,2 |  | 2779 |
| 254 | M4.o1 dialogue: See Mr. Feld, W 37th St loft | PASS | char.sam_feld 1.2 m, char.carmen_arce 5.1 m, char.dwayne_little 6.4 m; room feld_loft (interior.feld_loft): 234 m2, 28 places, 30.2 m above the street;  [14 game s] |  | 2815 |
| 486 | M4.o2 follow: Follow Dwayne and the racks | PASS | out to the street; elevator to L; tail: he is there, 22 m; up to 22 m off after 0 game s; WALKED behind him with W: 189 m in 136 game s, nearest 11 m; FOLLOWED to the end without a jump;  [154 game s] |  | 3417 |
| 535 | M4.o3 deliver: Racks to the store dock, W 35th St | PASS | to W 35th St & 7th Ave: WALKED 94 m in 25 game s; HUD "Sample bags to W 29th St" [26 game s] |  | 2938 |
| 790 | M4.o4 deliver: Sample bags to W 29th St | PASS | to loc.baek_wholesale: WALKED 923 m in 223 game s; HUD "See what's wrong at Mr. Baek's door" [224 game s] |  | 3367 |
| 838 | M4.o5 dialogue: See what's wrong at Mr. Baek's door | PASS | the scene waited; walked up from 19 m; char.jung_ho_baek 2.9 m, char.hector_villalba 4.3 m, char.dwayne_little 4.2 m;  [30 game s] |  | 3326 |
| 947 | M4.o5b combat: Fight off the Carriers' men | PASS | 2 of them, melee; FOUGHT with fists: 70 blows in 51 game s;  [54 game s] |  | 3112 |
| 973 | M4.o5c dialogue: Help Mr. Baek up | PASS | the scene waited; walked up from 7 m; char.jung_ho_baek 4.9 m, char.dwayne_little 2 m;  [12 game s]; REPORTED to the police: homicide (callbox) |  | 3014 |
| 1224 | M4.o6 goto: Back to 37th & Seventh | PASS | to W 37th St & 7th Ave: WALKED 1012 m in 237 game s; HUD "Talk to Augie Lomax, 37th & Seventh" [239 game s] |  | 3460 |
| 1261 | M4.o7 dialogue: Talk to Augie Lomax, 37th & Seventh | PASS | the scene waited; walked up from 6 m; char.augie_lomax 1.9 m;  [18 game s] |  | 3430 |
| 1268 | M4 surcharge ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3461 |
