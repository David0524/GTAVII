Story run: missions 8 to 8, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 250 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4501 |
| 275 | M8 play as delphine_moore | PASS | as the lead picker does |  | 4479 |
| 1101 | M8 back_stairs begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-02 21:05; waypoint on the map; to its start: WALKED 1947 m in 447 game s; mission.side_permit_fight had begun instead (dropped by the bot); available, act 1, 1974-07-02; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4,6,7; REPORTED to the police: reckless (callbox), reckless (callbox) |  | 6227 |
| 1137 | M8.o5 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 6167 |
| 1207 | M8.o5 enter_interior: Sit at Rita's bar like nothing happened | PASS | to interior.arden_lobby: WALKED in 117 m in 25 game s; in by the door ("null"); HUD "Talk to Rita at her bar" [40 game s] |  | 6438 |
| 1484 | M8.o6 dialogue: Talk to Rita at her bar | PASS | HUD "Talk to Rita at her bar"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 4 m; char.rita_haines 1.8 m, char.jimmy_brannock 2.3 m; room arden_lobby (interior.arden_lobby): 95 m2, 22 places, 0.3 m above the street;  [19 game s] |  | 6200 |
| 1484 | M8 back_stairs ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M8.o5); the clock was set by the bot at its start; 4 of 12 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":1} | warn [mission] unresolved place here | 6199 |
