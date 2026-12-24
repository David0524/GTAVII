Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 89 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2493 |
| 94 | M6 play as delphine_moore | PASS | as the lead picker does |  | 2545 |
| 576 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; waypoint on the map; to its start: WALKED 1945 m in 462 game s; mission.side_ev_mugging had begun instead (dropped by the bot); available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 | warn [mission] unresolved place here | 3391 |
| 648 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 3674 |
| 650 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "The shout from the doorway"; WALKED in 33 m in 8 game s; in by the door ("Go in"); the scene waited; walked up from 5 m; played as a cutscene |  | 3682 |
| 840 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.hotel_pennsylvania: WALKED 765 m in 171 game s; HUD "Hand Claudette her turn" [178 game s] |  | 3608 |
| 871 | M6.o3 dialogue: Hand Claudette her turn | PASS | the scene waited; walked up from 17 m; char.claudette_bijou 1.5 m;  [25 game s] |  | 3568 |
| 1007 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 667 m in 131 game s; HUD "Talk to Brannock at his car, 38th St" [132 game s] |  | 3989 |
| 1039 | M6.o5 dialogue: Talk to Brannock at his car, 38th St | PASS | the scene waited; walked up from 5 m; char.jimmy_brannock 2 m, char.lonnie_gage 3.9 m;  [22 game s] |  | 3672 |
| 1061 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 11 blows in 8 game s;  [12 game s] |  | 3731 |
| 1079 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 5 m; char.tina_mercado 2.6 m;  [12 game s]; REPORTED to the police: assault+assault (callbox) |  | 3921 |
| 1173 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 125 m in 28 game s; in by the door ("Go in"); HUD "Lose the police first"; then JUMPED on the spot [91 game s] |  | 3617 |
| 1209 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 12 m; char.marcus_teague 2 m; room arden_lobby (interior.arden_lobby): 95 m2, 19 places, 0 m above the street;  [27 game s] |  | 3519 |
| 1213 | M6 the_club ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M6.o6); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3563 |
