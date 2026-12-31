Story run: missions 11 to 11, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 90 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3126 |
| 101 | M11 play as delphine_moore | PASS | as the lead picker does |  | 3070 |
| 611 | M11 tax_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-10 12:05; waypoint on the map; to its start: WALKED 1975 m in 461 game s; rita_haines stands 15.1 m off; into arden_lobby; in by the door ("Go in"); WALKED up to him, 6 m; context talk; available, act 2, 1974-07-10; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,6,7 | warn [mission] unresolved place here | 4134 |
| 625 | M11.o4b started here | PASS | JUMPED: BOT_AT, not a played mission |  | 3693 |
| 646 | M11.o4b goto: Double back to Bauer's arcade, 42nd St | PASS | to loc.bauer_arcade: WALKED 51 m in 11 game s; HUD "Talk to Bauer at the arcade door" [13 game s] |  | 3869 |
| 723 | M11.o5 dialogue: Talk to Bauer at the arcade door | PASS | the scene waited; walked up from 11 m; char.ray_bauer 2.2 m;  [15 game s] |  | 3926 |
| 729 | M11 tax_day ends | FAIL | FAILED; the clock was set by the bot at its start; 1 of 9 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"stopped after o5 (BOT_TO)"} |  | 3934 |
