Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 119 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2950 |
| 339 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 793 m in 190 game s; bernard_ostrow stands 9.1 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4 |  | 3712 |
| 384 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 0.7 m;  [17 game s] |  | 3602 |
| 567 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 663 m in 162 game s; HUD "Watch Lisle's door, Fifth & 36th" [164 game s] |  | 3687 |
| 585 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3402 |
| 710 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 128 m in 99 game s, nearest 7.8 m; FOLLOWED to the end without a jump;  [102 game s] |  | 3374 |
| 737 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 17 m in 5 game s; walked round to it, 7 m; in the picture: [["char.howard_lisle","x 410 y 365, 16 m, something 10 m off before him"]]; char.howard_lisle: photographed with E [12 game s] |  | 3458 |
| 758 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [8 game s] |  | 3488 |
| 849 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 307 m in 75 game s; HUD "Spot Lisle in the Herald Square crowd" [77 game s] |  | 3633 |
| 856 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | heard, over by itself |  | 3465 |
| 1161 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 22 m; up to 22 m off after 0 game s; WALKED behind him with W: 344 m in 277 game s, nearest 8.8 m; FOLLOWED to the end without a jump;  [280 game s] |  | 3762 |
| 1196 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | WALKED 14 m in 4 game s; walked round to it, 7 m; in the picture: [["char.carl_mayhew","x 680 y 367, 13 m"],["char.howard_lisle","x 750 y 368, 13 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [12 game s] |  | 3832 |
| 1204 | M5.o7b dialogue: See who Lisle came to meet | PASS | heard, over by itself |  | 3846 |
| 1320 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 42 m; up to 42 m off after 3 game s; RAN to a safe place, 348 m; LOST him without a jump in 83 game s;  [89 game s] | warn [mission] unresolved place interior.penn_ind_platform | 3735 |
| 1326 | M5.o9 dialogue: Catch your breath, Herald Square | PASS | heard, over by itself |  | 3784 |
| 1332 | M5 contact_sheet ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3800 |
