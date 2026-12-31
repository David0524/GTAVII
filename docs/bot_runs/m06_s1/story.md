Story run: missions 6 to 6, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 199 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4333 |
| 223 | M6 play as delphine_moore | PASS | as the lead picker does |  | 4334 |
| 300 | M6 the_club begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-30 18:05; JUMPED to -773/-1300 (BOT_NEAR); waypoint on the map; to its start: WALKED 76 m in 14 game s; available, act 1, 1974-06-30; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4 |  | 4980 |
| 579 | M6.o1 cutscene: m06_payout_table | PASS | watched to the end, 6 of 6 shots photographed, 41 s long |  | 5406 |
| 590 | M6.o1 dialogue: Run the club meeting, Rita's bar | PASS | HUD "Walk up Broadway with Mayhew"; WALKED in 75 m in 16 game s; in by the door ("null"); the scene waited; walked up from 5 m; played as a cutscene |  | 5435 |
| 616 | M6 the_club ends | FAIL | FAILED; the clock was set by the bot at its start; 0 of 0 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"stopped after o1 (BOT_TO)"} |  | 5480 |
