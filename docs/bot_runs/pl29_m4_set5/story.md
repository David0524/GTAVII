Story run: missions 4 to 4, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 227 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 5418 |
| 379 | M4 surcharge begins | PASS | CLOCK set by the bot, 1974-06-21 20:15 to 1974-06-25 8:05; JUMPED to -775,-1144 (BOT_NEAR); waypoint on the map; to its start: WALKED 7 m in 2 game s; char.sam_feld NOT in the world; into feld_loft; in by the door ("Go in"); elevator to 9; WALKED up to him, 12 m; context talk; available, act 1, 1974-06-25; NOT played before it, closed with their pay, things and flags: 1,3,2 |  | 6639 |
| 427 | M4.o1 dialogue: See Mr. Feld, W 37th St loft | PASS | char.sam_feld 1.3 m, char.carmen_arce 3.8 m, char.dwayne_little 4.7 m; room feld_loft (interior.feld_loft): 234 m2, 28 places, 30.2 m above the street;  [8 game s] |  | 6118 |
| 1006 | M4.o2 follow: Follow Dwayne and the racks | PASS | out to the street; elevator to L; tail: he is there, 23 m; up to 23 m off after 0 game s; WALKED behind him with W: 192 m in 146 game s, nearest 11.5 m; FOLLOWED to the end without a jump;  [165 game s] |  | 6464 |
| 1190 | M4.o3 deliver: Racks to the store dock, W 35th St | PASS | to W 35th St & 7th Ave: WALKED 84 m in 19 game s; HUD "Sample bags to W 29th St" [21 game s] |  | 6505 |
| 1531 | M4.o4 deliver: Sample bags to W 29th St | PASS | to loc.baek_wholesale: WALKED 865 m in 200 game s; HUD "See what's wrong at Mr. Baek's door" [201 game s] | warn [characters] character:npc.beat_cop:77189: staged build still running after 6000 ms (sliced, 17 stages so far) | 7111 |
| 1622 | M4.o5 dialogue: See what's wrong at Mr. Baek's door | PASS | the scene waited; walked up from 18 m; char.jung_ho_baek 2.2 m, char.hector_villalba 2.4 m, char.dwayne_little 1.4 m;  [30 game s] |  | 6948 |
| 1666 | M4.o5b combat: Fight off the Carriers' men | PASS | 2 of them, melee; FOUGHT with fists: 8 blows in 5 game s, health 61;  [8 game s] |  | 6992 |
| 1689 | M4.o5c dialogue: Help Mr. Baek up | PASS | char.jung_ho_baek 2.3 m, char.dwayne_little 1.6 m;  [4 game s] |  | 6939 |
| 1991 | M4.o6 goto: Back to 37th & Seventh | PASS | to W 37th St & 7th Ave: WALKED 953 m in 231 game s; HUD "Talk to Augie Lomax, 37th & Seventh" [232 game s] |  | 7286 |
| 2031 | M4.o7 dialogue: Talk to Augie Lomax, 37th & Seventh | PASS | char.augie_lomax 2.5 m;  [9 game s] |  | 7285 |
| 2042 | M4 surcharge ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 7296 |
