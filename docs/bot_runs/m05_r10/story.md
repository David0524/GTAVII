Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 88 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2851 |
| 314 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 836 m in 202 game s; bernard_ostrow stands 8.6 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4; REPORTED to the police: reckless (unit), reckless+reckless (payphone), reckless+reckless (payphone), reckless+reckless (payphone), reckless+reckless (payphone) |  | 3955 |
| 332 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 0.5 m;  [9 game s] |  | 3497 |
| 516 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 661 m in 167 game s; HUD "Watch Lisle's door, Fifth & 36th" [168 game s] |  | 3689 |
| 531 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3358 |
| 654 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 128 m in 101 game s, nearest 7.8 m; FOLLOWED to the end without a jump;  [103 game s] |  | 3778 |
| 680 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 17 m in 5 game s; walked round to it, 16 m; in the picture: [["char.howard_lisle","x 579 y 381, 16 m"]]; char.howard_lisle: photographed with E [16 game s] |  | 3605 |
| 702 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [17 game s] |  | 3792 |
| 785 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 330 m in 75 game s; HUD "Spot Lisle in the Herald Square crowd" [76 game s] |  | 3897 |
| 792 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | nobody to see;  [4 game s] |  | 3517 |
| 1069 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 22 m; up to 22 m off after 0 game s; WALKED behind him with W: 343 m in 259 game s, nearest 9 m; FOLLOWED to the end without a jump;  [261 game s] |  | 4224 |
| 1105 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | WALKED 15 m in 4 game s; walked round to it, 10 m; walked round to it, 8 m; in the picture: [["char.carl_mayhew","x 563 y 366, 16 m"],["char.howard_lisle","x 612 y 367, 15 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [25 game s] |  | 4060 |
| 1114 | M5.o7b dialogue: See who Lisle came to meet | PASS | nobody to see;  [4 game s] |  | 4084 |
| 1225 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 21 m; up to 21 m off after 3 game s; RAN to a safe place, 354 m; LOST him without a jump in 84 game s;  [89 game s] |  | 3870 |
| 1232 | M5.o9 dialogue: Catch your breath, Herald Square | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3999 |
| 1237 | M5 contact_sheet ends | PASS | PLAYED; steps with a fault: M5.o9 dialogue:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 4002 |
