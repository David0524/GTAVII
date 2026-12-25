Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 145 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4228 |
| 171 | M6 play as delphine_moore | PASS | as the lead picker does |  | 4372 |
| 220 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; JUMPED to -773/-1300 (BOT_NEAR); waypoint on the map; to its start: WALKED 77 m in 14 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 |  | 5206 |
| 335 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 5639 |
| 340 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Walk up Broadway with Mayhew"; WALKED in 71 m in 15 game s; in by the door ("Go in"); the scene waited; walked up from 5 m; played as a cutscene |  | 5649 |
| 635 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.penn_staff_door: WALKED 798 m in 208 game s; HUD "Hand Claudette her turn" [215 game s] |  | 5915 |
| 827 | M6.o3 dialogue: Hand Claudette her turn | PASS | the scene waited; walked up from 21 m; char.claudette_bijou 1.7 m;  [14 game s] |  | 6071 |
| 1087 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 689 m in 182 game s; HUD "Brannock waves you over, Eighth & 38th" [184 game s] |  | 6264 |
| 1277 | M6.o5 dialogue: Brannock waves you over, Eighth & 38th | PASS | char.jimmy_brannock 3.7 m, char.lonnie_gage 4.4 m;  [13 game s] |  | 6292 |
| 1312 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 11 blows in 6 game s, health 52;  [7 game s] |  | 6549 |
| 1324 | M6 looks after himself | PASS | BLEEDING at 49 health: gauze put on;  |  | 6536 |
| 1452 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 8 m; char.tina_mercado 1.1 m;  [8 game s] |  | 6419 |
| 1524 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 132 m in 33 game s; in by the door ("null"); HUD "Talk to Marcus at the service door" [47 game s] |  | 6590 |
| 1691 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 11 m; char.marcus_teague 1.8 m; room arden_lobby (interior.arden_lobby): 95 m2, 19 places, 0 m above the street;  [51 game s] |  | 6304 |
| 1698 | M6 the_club ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} | warn [mission] unresolved place here | 6356 |
