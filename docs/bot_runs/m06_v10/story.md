Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 177 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4381 |
| 198 | M6 play as delphine_moore | PASS | as the lead picker does |  | 4568 |
| 256 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; JUMPED to -773/-1300 (BOT_NEAR); waypoint on the map; to its start: WALKED 77 m in 13 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 |  | 5240 |
| 510 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 5953 |
| 518 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Go into Hotel Arden"; WALKED in 71 m in 16 game s; in by the door ("Go in"); the scene waited; walked up from 5 m; played as a cutscene |  | 6027 |
| 843 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.penn_staff_door: WALKED 799 m in 200 game s; HUD "Hand Claudette her turn" [208 game s] |  | 5958 |
| 1083 | M6.o3 dialogue: Hand Claudette her turn | PASS | the scene waited; walked up from 20 m; char.claudette_bijou 2.1 m;  [18 game s] |  | 6088 |
| 1368 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 691 m in 190 game s; HUD "Brannock waves you over, Eighth & 38th" [192 game s] |  | 6258 |
| 1576 | M6.o5 dialogue: Brannock waves you over, Eighth & 38th | PASS | char.jimmy_brannock 5.2 m, char.lonnie_gage 6 m;  [15 game s] |  | 6185 |
| 1612 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 2 blows in 1 game s, health 48;  [3 game s] |  | 6339 |
| 1630 | M6 looks after himself | PASS | BLEEDING at 45 health: gauze put on;  |  | 6288 |
| 1759 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 7 m; char.tina_mercado 1.4 m;  [10 game s] |  | 6299 |
| 1815 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 131 m in 29 game s; in by the door ("Go in"); HUD "Talk to Marcus at the service door" [33 game s] |  | 6603 |
| 1967 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.marcus_teague 2.3 m; room arden_lobby (interior.arden_lobby): 95 m2, 22 places, 0 m above the street;  [15 game s] |  | 6342 |
| 1977 | M6 the_club ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 6394 |
