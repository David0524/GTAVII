Story run: missions 11 to 11, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 89 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2889 |
| 100 | M11 play as delphine_moore | PASS | as the lead picker does |  | 2956 |
| 692 | M11 tax_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-10 12:05; waypoint on the map; to its start: WALKED 1933 m in 455 game s; char.rita_haines NOT in the world; into arden_lobby; in by the door ("Go in"); WALKED up to him, 6 m; context talk; available, act 2, 1974-07-10; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,6,7 | warn [mission] unresolved place here | 3999 |
| 714 | M11.o1 dialogue: Talk to Rita at her bar | PASS | char.rita_haines 0.8 m; room arden_lobby (interior.arden_lobby): 95 m2, 21 places, 0 m above the street;  [7 game s] |  | 4244 |
| 800 | M11.o2 enter_interior: Dues at the Royal Cafeteria | PASS | to interior.royal_cafeteria: WALKED in 240 m in 64 game s; in by the door ("Go in"); HUD "Talk to Tina at her cafeteria table" [73 game s] |  | 3688 |
| 844 | M11.o3 dialogue: Talk to Tina at her cafeteria table | PASS | HUD "Talk to Tina at her cafeteria table"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; char.tina_mercado 3.5 m, char.lonnie_gage 2 m; room shop (interior.royal_cafeteria): 310 m2, 33 places, 0 m above the street;  [34 game s] |  | 3684 |
| 878 | M11.o4 evade: Lose Lonnie: the crowd, 42nd & Seventh | PASS | out to the street; shake: he is there, 45 m; up to 45 m off after 3 game s; RAN to a safe place, 66 m; LOST him without a jump in 13 game s;  [23 game s] |  | 3950 |
| 886 | M11.o4b goto: Double back to Bauer's arcade, 42nd St | FAIL | OVER BEFORE HE COULD PLAY IT |  | 4026 |
| 918 | M11.o5 dialogue: Talk to Bauer at the arcade door | PASS | the scene waited; walked up from 8 m; char.ray_bauer 1.9 m;  [18 game s] |  | 3890 |
| 1021 | M11.o6 deliver: Lose any tail. Money to the Arden | PASS | to interior.arden_back_stairs: WALKED in 321 m in 85 game s; in by the door ("Go in"); HUD "Hide it with Marcus" [88 game s] |  | 3859 |
| 1054 | M11.o7 dialogue: Hide it with Marcus | PASS | spoken to on the way there; HUD "Hide it with Marcus"; WALKED in 0 m in 0 game s; already in it; char.marcus_teague 0.7 m; room arden_trunk_room (interior.arden_back_stairs): 14 m2, 3 places, 0 m above the street;  [12 game s] |  | 3626 |
| 1059 | M11 tax_day ends | PASS | PLAYED; steps with a fault: M11.o4b goto:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3669 |
