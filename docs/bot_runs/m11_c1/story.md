Story run: missions 11 to 11, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 92 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2901 |
| 104 | M11 play as delphine_moore | PASS | as the lead picker does |  | 2956 |
| 580 | M11 tax_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-10 12:05; waypoint on the map; to its start: WALKED 1978 m in 453 game s; rita_haines stands 14 m off; into arden_lobby; in by the door ("Go in"); WALKED up to him, 6 m; context talk; available, act 2, 1974-07-10; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,6,7; HIT by taxi at 2 m/s, its own 0, at -784.1,-1307, he -781.4,-1308, stops held 0; HIT by taxi at 6 m/s, its own 0, at -791.1,-1306.9, he -793.3,-1308.1, stops held 0 | warn [mission] unresolved place here | 4058 |
| 595 | M11.o4b started here | PASS | JUMPED: BOT_AT, not a played mission |  | 4111 |
| 684 | M11.o4b goto: Double back to Bauer's arcade, 42nd St | PASS | to loc.bauer_arcade: WALKED 287 m in 71 game s; HUD "Talk to Bauer at the arcade door" [78 game s] |  | 3726 |
| 747 | M11.o5 dialogue: Talk to Bauer at the arcade door | PASS | the scene waited; walked up from 14 m; char.ray_bauer 1.3 m;  [15 game s] |  | 3675 |
| 753 | M11 tax_day ends | FAIL | FAILED; the clock was set by the bot at its start; 0 of 9 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"stopped after o5 (BOT_TO)"} |  | 3580 |
