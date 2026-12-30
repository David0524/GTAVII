Story run: missions 8 to 8, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 117 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3115 |
| 130 | M8 play as delphine_moore | PASS | as the lead picker does |  | 2900 |
| 617 | M8 back_stairs begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-02 21:05; waypoint on the map; to its start: WALKED 1902 m in 424 game s; available, act 1, 1974-07-02; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4,6,7 | warn [mission] unresolved place here | 4138 |
| 626 | M8 looks after himself | PASS | BLEEDING at 48 health: gauze put on;  |  | 4012 |
| 676 | M8.o0 dialogue: Talk to Tina outside the Arden | PASS | the scene waited; walked up from 47 m; char.tina_mercado 2.3 m;  [25 game s] |  | 3723 |
| 692 | M8.o1 goto: Find Brannock's car, Eighth & 38th | PASS | to 8th Ave & W 38th St: WALKED 50 m in 9 game s; HUD "Photograph the handoff" [10 game s] |  | 3655 |
| 717 | M8.o2 photo: Photograph the handoff | PASS | WALKED 25 m in 5 game s; walked round to it, 3 m; in the picture: [["char.jimmy_brannock","x 607 y 368, 17 m"],["char.lonnie_gage","x 553 y 368, 17 m"]]; char.jimmy_brannock with char.lonnie_gage: photographed with E [12 game s] |  | 3731 |
| 758 | M8.o3 dialogue: Talk your way past Brannock | PASS | the scene waited; walked up from 16 m; char.jimmy_brannock 2.3 m, char.lonnie_gage 2.9 m;  [13 game s] |  | 3831 |
| 758 | M8.o3a dialogue: Face Lonnie, Eighth & 38th | PASS | heard, over by itself |  | 3829 |
| 771 | M8.o3b combat: Fight past Lonnie, Eighth & 38th | PASS | 1 of them, melee; FOUGHT with fists: 4 blows in 2 game s, health 23;  [3 game s] |  | 3897 |
| 813 | M8.o4 evade: Up the Arden fire escape, over the roofs | PASS | shake: he is there, 23 m; up to 23 m off after 4 game s; RAN to a safe place, 115 m; LOST him without a jump in 23 game s;  [29 game s] |  | 3787 |
| 828 | M8.o5 enter_interior: Sit at Rita's bar like nothing happened | PASS | to interior.arden_lobby: WALKED in 13 m in 4 game s; in by the door ("Go in"); HUD "Talk to Rita at her bar" [7 game s] |  | 3757 |
| 887 | M8.o6 dialogue: Talk to Rita at her bar | PASS | HUD "Talk to Rita at her bar"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 4 m; char.rita_haines 2.9 m, char.jimmy_brannock 1.7 m; room arden_lobby (interior.arden_lobby): 95 m2, 21 places, 0 m above the street;  [17 game s] |  | 3608 |
| 894 | M8 back_stairs ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3628 |
