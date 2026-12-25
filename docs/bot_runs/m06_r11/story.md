Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 99 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2983 |
| 112 | M6 play as delphine_moore | PASS | as the lead picker does |  | 3122 |
| 601 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; waypoint on the map; to its start: WALKED 1924 m in 454 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 | warn [mission] unresolved place here | 3976 |
| 839 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 3734 |
| 844 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Break up the mugging"; WALKED in 71 m in 15 game s; in by the door ("Go in"); the scene waited; walked up from 5 m; played as a cutscene |  | 3741 |
| 1048 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.penn_staff_door: WALKED 799 m in 171 game s; HUD "Hand Claudette her turn" [178 game s] |  | 4087 |
| 1091 | M6.o3 dialogue: Hand Claudette her turn | PASS | the scene waited; walked up from 20 m; char.claudette_bijou 1.6 m;  [20 game s] |  | 4075 |
| 1262 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 690 m in 153 game s; HUD "Brannock waves you over, Eighth & 38th" [154 game s] |  | 3947 |
| 1298 | M6.o5 dialogue: Brannock waves you over, Eighth & 38th | PASS | char.jimmy_brannock 4 m, char.lonnie_gage 4.8 m;  [15 game s] |  | 4066 |
| 1310 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 2 blows, guard up 1 times in 2 game s, health 85;  [3 game s] |  | 4099 |
| 1339 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 6 m; char.tina_mercado 1.6 m;  [12 game s] |  | 3861 |
| 1377 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 131 m in 27 game s; in by the door ("Go in"); HUD "Talk to Marcus at the service door" [31 game s] |  | 3917 |
| 1415 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.marcus_teague 1.4 m; room arden_lobby (interior.arden_lobby): 95 m2, 21 places, 0 m above the street;  [17 game s] |  | 3861 |
| 1421 | M6 the_club ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3870 |
