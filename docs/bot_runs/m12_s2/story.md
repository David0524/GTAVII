Story run: missions 12 to 12, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 194 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: npc.park_sleeper:0 built before its head loaded (ensureCastHeads first): our generated head this time | 4281 |
| 530 | M12 lunch_counter begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-15 10:05; waypoint on the map; to its start: WALKED 790 m in 187 game s; available, act 2, 1974-07-15; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,11,6,7 | warn [mission] unresolved place here | 6121 |
| 570 | M12.o3 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 6222 |
| 630 | M12.o3b dialogue: Watch Teddy from two stools down | PASS | nobody to see; room shop (interior.herald_lunch_counter): 88 m2, 14 places, 0 m above the street;  [3 game s] |  | 6139 |
| 734 | M12.o4 photo: Photograph who Teddy's talking to | PASS | WALKED in 0 m in 0 game s; already in it; (7 m short after 60 game s) in the picture: [["char.ruth_calloway","x 802 y 350, 6 m"],["char.teddy_arce","x 861 y 357, 6 m"]]; char.ruth_calloway with char.teddy_arce: photographed with E [66 game s] |  | 6044 |
| 747 | M12 lunch_counter ends | FAIL | FAILED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"stopped after o4 (BOT_TO)"} |  | 6070 |
