Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 96 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3161 |
| 106 | M6 play as delphine_moore | PASS | as the lead picker does |  | 3070 |
| 604 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; waypoint on the map; to its start: WALKED 1907 m in 454 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 | warn [mission] unresolved place here | 4270 |
| 612 | M6 looks after himself | PASS | BLEEDING at 42 health: gauze put on;  |  | 3956 |
| 697 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 3772 |
| 699 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Break up the mugging"; WALKED in 72 m in 15 game s; in by the door ("Go in"); the scene waited; walked up from 5 m; played as a cutscene |  | 3775 |
| 928 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.hotel_pennsylvania: WALKED 768 m in 162 game s; HUD "Hand Claudette her turn" [170 game s] |  | 3933 |
| 956 | M6.o3 dialogue: Hand Claudette her turn | PASS | char.claudette_bijou 5.1 m;  [7 game s] |  | 3842 |
| 1065 | M6.o4 QUIT and Continue | PASS | Continue "ContinueW 33rd St & 7th Ave — Sun Jun 30, 11:37 PM"; before {"mission":"mission.the_club","step":"o4","at":[-612,-839],"inCar":false,"indoors":false,"clock":"1974-06-30 23:43","money":7500}; after {"mission":"mission.the_club","step":"o4","at":[-612,-839],"inCar":false,"indoors":false,"clock":"1974-06-30 23:37","money":7500} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2998 |
| 1227 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 670 m in 143 game s; HUD "Brannock waves you over, Eighth & 38th" [144 game s] |  | 3472 |
| 1259 | M6.o5 dialogue: Brannock waves you over, Eighth & 38th | PASS | char.jimmy_brannock 5.8 m, char.lonnie_gage 6.5 m;  [21 game s] |  | 3540 |
| 1273 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 8 blows in 5 game s, health 9;  [6 game s] |  | 3149 |
| 1281 | M6 looks after himself | PASS | BLEEDING at 9 health: gauze put on;  |  | 3151 |
| 1308 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 9 m; char.tina_mercado 1.1 m;  [14 game s] |  | 3186 |
| 1350 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 132 m in 31 game s; in by the door ("Go in"); HUD "Talk to Marcus at the service door" [34 game s] |  | 3174 |
| 1419 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 11 m; char.marcus_teague 1.9 m; room arden_lobby (interior.arden_lobby): 95 m2, 21 places, 0 m above the street;  [59 game s] |  | 3071 |
| 1423 | M6 the_club ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3105 |
