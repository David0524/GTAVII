Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 179 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time; warn characters: npc.park_sleeper:1 built before its head loaded (ensureCastHeads first): our generated head this time | 4251 |
| 204 | M6 play as delphine_moore | PASS | as the lead picker does |  | 4450 |
| 270 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; JUMPED to -773/-1300 (BOT_NEAR); waypoint on the map; to its start: WALKED 78 m in 14 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 |  | 5368 |
| 529 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 42 s long |  | 5408 |
| 538 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Walk up Broadway with Mayhew"; WALKED in 70 m in 15 game s; in by the door ("Go in"); the scene waited; walked up from 5 m; played as a cutscene |  | 5374 |
| 882 | M6.o2 deliver: Pay Claudette, Hotel Pennsylvania | PASS | to loc.penn_staff_door: WALKED 800 m in 201 game s; HUD "Hand Claudette her turn" [208 game s] |  | 5991 |
| 1113 | M6.o3 dialogue: Hand Claudette her turn | PASS | the scene waited; walked up from 18 m; char.claudette_bijou 1.3 m;  [17 game s] |  | 5685 |
| 1413 | M6.o4 goto: Back up Eighth to 38th St | PASS | to 8th Ave & W 38th St: WALKED 694 m in 196 game s; HUD "Brannock waves you over, Eighth & 38th" [198 game s] |  | 6138 |
| 1615 | M6.o5 dialogue: Brannock waves you over, Eighth & 38th | PASS | char.jimmy_brannock 4.2 m, char.lonnie_gage 4.9 m;  [15 game s] |  | 6182 |
| 1652 | M6.o5b combat: Fight off Lonnie's boys | PASS | 2 of them, melee; FOUGHT with fists: 3 blows, guard up 1 times in 3 game s, health 61;  [5 game s] |  | 6264 |
| 1667 | M6 looks after himself | PASS | BLEEDING at 58 health: gauze put on;  |  | 6304 |
| 1799 | M6.o5c dialogue: Count the money with Tina | PASS | the scene waited; walked up from 5 m; char.tina_mercado 2.6 m;  [9 game s] |  | 6491 |
| 1867 | M6.o6 enter_interior: Get back to the Arden, W 39th St | PASS | to interior.arden_lobby: WALKED in 129 m in 33 game s; in by the door ("Go in"); HUD "Talk to Marcus at the service door" [37 game s] |  | 6174 |
| 2030 | M6.o7 dialogue: Talk to Marcus at the service door | PASS | HUD "Talk to Marcus at the service door"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.marcus_teague 3.8 m; room arden_lobby (interior.arden_lobby): 95 m2, 22 places, 0.3 m above the street;  [53 game s] | warn [mission] unresolved place here | 6234 |
| 2030 | M6 the_club ends | PASS | PLAYED WITH 1 SKIPPED STEPS (its start); the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 6122 |
