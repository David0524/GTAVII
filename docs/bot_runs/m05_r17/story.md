Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 146 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of char.teddy_arce before preloadCine resolved: Low detail; warn characters: cine spawn of char.carl_mayhew before preloadCine resolved: Low detail | 3043 |
| 385 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 792 m in 188 game s; bernard_ostrow stands 9.4 m off; WALKED up to him, 9 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4 |  | 3878 |
| 465 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 0.7 m;  [28 game s] |  | 3933 |
| 687 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 666 m in 178 game s; HUD "Watch Lisle's door, Fifth & 36th" [179 game s] |  | 3822 |
| 711 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3642 |
| 852 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 126 m in 100 game s, nearest 9.1 m; FOLLOWED to the end without a jump;  [103 game s] |  | 3626 |
| 897 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 20 m in 6 game s; walked round to it, 5 m; in the picture: [["char.howard_lisle","x 695 y 365, 16 m"]]; char.howard_lisle: photographed with E [13 game s] |  | 3562 |
| 922 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [7 game s] |  | 3652 |
| 1017 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 309 m in 71 game s; HUD "Spot Lisle in the Herald Square crowd" [73 game s] |  | 3923 |
| 1024 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | heard, over by itself |  | 3945 |
| 1333 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 20 m; up to 20 m off after 0 game s; WALKED behind him with W: 339 m in 261 game s, nearest 9.6 m; FOLLOWED to the end without a jump;  [264 game s] |  | 3801 |
| 1370 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | WALKED 16 m in 3 game s; walked round to it, 9 m; in the picture: [["char.carl_mayhew","x 667 y 306, 16 m"],["char.howard_lisle","x 724 y 306, 16 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [12 game s] |  | 3916 |
| 1378 | M5.o7b dialogue: See who Lisle came to meet | PASS | heard, over by itself |  | 3925 |
| 1487 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 41 m; up to 41 m off after 0 game s; CLUMSY on purpose: stood 3 s, ran 5 s, stopped dead 1.2 s, ran 2.5 s the wrong way (he was 29, 49, 45, 28 m off after each); RAN to a safe place, 317 m; LOST him without a jump in 89 game s;  [91 game s] |  | 3965 |
| 1499 | M5.o9 dialogue: Catch your breath, Herald Square | PASS | heard, over by itself |  | 3789 |
| 1510 | M5 contact_sheet ends | PASS | PLAYED; the clock was set by the bot at its start; 0 of 16 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3837 |
