Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 144 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of char.carl_mayhew before preloadCine resolved: Low detail | 2527 |
| 419 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 820 m in 194 game s; bernard_ostrow stands 8.4 m off; WALKED up to him, 7 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4; REPORTED to the police: reckless (unit), reckless+reckless (payphone), reckless+reckless (payphone), reckless+reckless (payphone) |  | 3501 |
| 438 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 1.1 m;  [9 game s] |  | 3390 |
| 619 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 661 m in 163 game s; HUD "Watch Lisle's door, Fifth & 36th" [165 game s] |  | 3298 |
| 636 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3240 |
| 755 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 131 m in 101 game s, nearest 7.6 m; FOLLOWED to the end without a jump;  [104 game s] |  | 3295 |
| 778 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 16 m in 5 game s; walked round to it, 5 m; in the picture: [["char.howard_lisle","x 587 y 366, 15 m"]]; char.howard_lisle: photographed with E [12 game s] |  | 3414 |
| 800 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [18 game s] |  | 3257 |
| 887 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 310 m in 70 game s; HUD "Spot Lisle in the Herald Square crowd" [72 game s] |  | 3614 |
| 897 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | nobody to see;  [5 game s] |  | 3417 |
| 1190 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 20 m; up to 20 m off after 0 game s; WALKED behind him with W: 341 m in 275 game s, nearest 10.8 m; FOLLOWED to the end without a jump;  [277 game s] |  | 3745 |
| 1221 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | WALKED 16 m in 5 game s; walked round to it, 14 m; in the picture: [["char.carl_mayhew","x 322 y 370, 15 m"],["char.howard_lisle","x 1018 y 366, 26 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [15 game s] |  | 3529 |
| 1230 | M5.o7b dialogue: See who Lisle came to meet | PASS | nobody to see;  [2 game s] |  | 3533 |
| 1329 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 19 m; up to 19 m off after 3 game s; RAN to a safe place, 341 m; LOST him without a jump in 81 game s;  [86 game s] |  | 3444 |
| 1335 | M5 contact_sheet ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3483 |
