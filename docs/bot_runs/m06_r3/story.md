Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 92 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2837 |
| 102 | M6 play as delphine_moore | PASS | as the lead picker does |  | 2903 |
| 573 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; waypoint on the map; to its start: WALKED 1894 m in 449 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4; REPORTED to the police: reckless (unit) | warn [mission] unresolved place here | 4000 |
| 669 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 3771 |
| 671 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Break up the mugging"; WALKED in 72 m in 14 game s; in by the door ("null"); the scene waited; walked up from 4 m; played as a cutscene |  | 3778 |
| 876 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.hotel_pennsylvania: WALKED 766 m in 164 game s; HUD "Hand Claudette her turn" [170 game s] |  | 4016 |
| 893 | M6.o3 dialogue: Hand Claudette her turn | PASS | char.claudette_bijou 3 m;  [9 game s] |  | 3994 |
| 1036 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 656 m in 135 game s; HUD "Brannock waves you over, Eighth & 38th" [136 game s] |  | 4106 |
| 1080 | M6.o5 dialogue: Brannock waves you over, Eighth & 38th | PASS | char.jimmy_brannock 4.9 m, char.lonnie_gage 5.6 m;  [31 game s] |  | 4165 |
| 1097 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 6 blows in 5 game s, health 48; gun: put away;  [7 game s] |  | 3829 |
| 1105 | M6 looks after himself | PASS | BLEEDING at 42 health: gauze put on;  |  | 3837 |
| 1124 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 5 m; char.tina_mercado 2.1 m;  [11 game s] |  | 4081 |
| 1174 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 129 m in 29 game s; in by the door ("Go in"); HUD "Talk to Marcus at the service door" [40 game s] |  | 4271 |
| 1248 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 11 m; char.marcus_teague 2 m; room arden_lobby (interior.arden_lobby): 95 m2, 20 places, 0 m above the street;  [64 game s]; REPORTED to the police: homicide (payphone) |  | 4357 |
| 1252 | M6 the_club ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 4396 |
