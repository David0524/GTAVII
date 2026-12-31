Story run: missions 10 to 10, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 114 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2885 |
| 241 | M10 five_am begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-08 4:35; JUMPED to -467/-423 (BOT_NEAR); waypoint on the map; to its start: WALKED 414 m in 93 game s; carl_mayhew stands 9.5 m off; WALKED up to him, 9 m; context talk; available, act 2, 1974-07-08; NOT played before it, closed with their pay, things and flags: 8,5,1,3,9,2,4,6,7 |  | 3826 |
| 263 | M10.o3 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 3753 |
| 488 | M10.o3 goto: The Baeks' shop, W 29th St | PASS | to loc.baek_wholesale: WALKED 823 m in 207 game s; HUD "Collect from Mr. Baek. Again." [208 game s] |  | 3936 |
| 554 | M10.o4 dialogue: Collect from Mr. Baek. Again. | PASS | the scene waited; walked up from 14 m; char.jung_ho_baek 1.9 m, char.mi_sook_baek 1.9 m;  [15 game s] |  | 3483 |
| 559 | M10 five_am ends | FAIL | FAILED; the clock was set by the bot at its start; 0 of 9 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"stopped after o4 (BOT_TO)"} |  | 3482 |
