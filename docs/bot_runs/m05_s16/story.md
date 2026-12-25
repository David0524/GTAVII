Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 134 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of char.carl_mayhew before preloadCine resolved: Low detail | 2909 |
| 360 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 818 m in 200 game s; bernard_ostrow stands 8.4 m off; WALKED up to him, 7 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4 |  | 3868 |
| 373 | M5.o7 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 4050 |
| 400 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | WALKED 1 m in 0 game s; walked round to it, 10 m; in the picture: [["char.carl_mayhew","x 602 y 366, 16 m"],["char.howard_lisle","x 546 y 367, 16 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [9 game s] |  | 3598 |
| 406 | M5.o7b dialogue: See who Lisle came to meet | PASS | heard, over by itself |  | 3626 |
| 514 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 40 m; up to 40 m off after 0 game s; CLUMSY on purpose: stood 3 s, ran 5 s, stopped dead 1.2 s, ran 2.5 s the wrong way (he was 27, 30, 26, 20 m off after each); RAN to a safe place, 335 m; LOST him without a jump in 92 game s;  [94 game s] |  | 3765 |
| 524 | M5 contact_sheet ends | FAIL | FAILED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"stopped after o8 (BOT_TO)"} |  | 3656 |
