Story run: missions 7 to 7, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 131 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of char.teddy_arce before preloadCine resolved: Low detail; warn characters: cine spawn of char.carl_mayhew before preloadCine resolved: Low detail | 2935 |
| 423 | M7 yes begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-01 16:05; JUMPED to -877/-281 (BOT_NEAR); waypoint on the map; to its start: WALKED 929 m in 248 game s; available, act 1, 1974-07-01; NOT played before it, closed with their pay, things and flags: 5,1,3,2,4,6 |  | 3686 |
| 441 | M7.o2b started here | PASS | JUMPED: BOT_AT, not a played mission |  | 3717 |
| 566 | M7.o2b dialogue: Go up to Ma's apartment for dinner | PASS | HUD "Go into Carmen's apartment"; WALKED in 47 m in 10 game s; in by the door ("Go in"); to them by the stairs; char.carmen_arce 2.5 m, npc.penn_south_neighbor 2 m; room home_dining (interior.carmen_apartment): 16 m2, 3 places, 10.9 m above the street;  [50 game s] |  | 3487 |
| 649 | M7.o3 dialogue: Sit down. Eat. Talk to Ma | PASS | HUD "Sit down. Eat. Talk to Ma"; WALKED in 0 m in 0 game s; already in it; char.carmen_arce 0.8 m; room home_dining (interior.carmen_apartment): 16 m2, 3 places, 10.8 m above the street;  [14 game s] |  | 3573 |
| 655 | M7 yes ends | FAIL | FAILED; the clock was set by the bot at its start; 0 of 17 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"stopped after o3 (BOT_TO)"} |  | 3583 |
