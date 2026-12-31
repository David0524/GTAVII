Story run: missions 9 to 9, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 188 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4342 |
| 234 | M9 independence_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-04 20:05; JUMPED to -233/-653 (BOT_NEAR); waypoint on the map; to its start: WALKED 32 m in 7 game s; available, act 1, 1974-07-04; NOT played before it, closed with their pay, things and flags: 8,5,1,3,2,4,6,7 |  | 5213 |
| 277 | M9.o5 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 4996 |
| 710 | M9.o6 follow: Follow your money down Eighth | PASS | tail: he is there, 18 m; up to 18 m off after 0 game s; WALKED behind him with W: 450 m in 385 game s, nearest 8.9 m; FOLLOWED to the end without a jump;  [387 game s] |  | 5680 |
| 847 | M9.o7 dialogue: Watch Teddy and the man in the doorway | FAIL | char.teddy_arce 15 m, char.lonnie_gage MISSING;  [8 game s] |  | 5678 |
| 847 | M9 independence_day ends | FAIL | FAILED; steps with a fault: M9.o7 dialogue:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"stopped after o7 (BOT_TO)"} |  | 5678 |
