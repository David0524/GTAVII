Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 136 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3033 |
| 270 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; JUMPED to -467/-423 (BOT_NEAR); waypoint on the map; to its start: WALKED 414 m in 95 game s; carl_mayhew stands 9.2 m off; WALKED up to him, 8 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3444 |
| 293 | M10.o2b started here | PASS | JUMPED: BOT_AT, not a played mission |  | 3396 |
| 318 | M10.o2b enter_vehicle: Take Moretti's van, W 28th St | PASS | WALKED to it, 2 m; in the mission car with F [7 game s] |  | 3369 |
| 696 | M10.o2c chase: Beat the Carriers to Sixth & 38th | PASS | race: he is there, 53 m; up to 74 m off after 3 game s; let the rival win, 259 s; AI-DRIVEN by the sim's debug driver: 765 m in 97 game s (arrived); the rival got there first, after 0 s; finished without a jump;  [361 game s] |  | 3717 |
| 725 | M10.o2d combat: Take Moretti's cash box back | PASS | 2 of them, melee; FOUGHT with fists: 7 blows, guard up 4 times in 8 game s, health 88;  [10 game s] |  | 3653 |
| 730 | M10 five_am ends | FAIL | FAILED; the clock was set by the bot at its start; 0 of 3 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"stopped after o2d (BOT_TO)"} |  | 3662 |
