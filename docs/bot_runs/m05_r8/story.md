Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 89 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2491 |
| 303 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 821 m in 197 game s; bernard_ostrow stands 8.9 m off; WALKED up to him, 7 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4; REPORTED to the police: reckless (unit), reckless+reckless (payphone), reckless+reckless (payphone), reckless+reckless (payphone) |  | 3804 |
| 320 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 1.2 m;  [9 game s] |  | 3348 |
| 493 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 661 m in 160 game s; HUD "Watch Lisle's door, Fifth & 36th" [162 game s] |  | 3518 |
| 508 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3449 |
| 624 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 128 m in 104 game s, nearest 9.2 m; FOLLOWED to the end without a jump;  [106 game s] |  | 3375 |
| 648 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 18 m in 5 game s; walked round to it, 6 m; in the picture: [["char.howard_lisle","x 692 y 368, 15 m"]]; char.howard_lisle: photographed with E [12 game s] |  | 3378 |
| 670 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [18 game s] |  | 3283 |
| 747 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 311 m in 70 game s; HUD "Spot Lisle in the Herald Square crowd" [71 game s] |  | 3555 |
| 755 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | nobody to see;  [5 game s] |  | 3425 |
| 836 | M5.o6 QUIT and Continue | PASS | Continue "ContinueW 36th St & 6th Ave — Thu Jun 27, 1:59 PM"; before {"mission":"mission.contact_sheet","step":"o6","at":[-322,-925],"inCar":false,"indoors":false,"clock":"1974-06-27 14:31","money":99000}; after {"mission":"mission.contact_sheet","step":"o5c","at":[-270,-1079],"inCar":false,"indoors":false,"clock":"1974-06-27 13:59","money":99000} |  | 3313 |
| 900 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 207 m in 55 game s; HUD "Spot Lisle in the Herald Square crowd" [57 game s] | Failed to load resource: the server responded with a status of 404 (Not Found) | 3528 |
| 908 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | nobody to see;  [5 game s] |  | 3473 |
| 1176 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 22 m; up to 22 m off after 0 game s; WALKED behind him with W: 341 m in 258 game s, nearest 10.5 m; FOLLOWED to the end without a jump;  [260 game s] |  | 2998 |
| 1257 | M5.o7 photo: Photograph who Lisle meets at the hotel | FAIL | WALKED 15 m in 3 game s; walked round to it, 13 m; walked round to it, 2 m; walked round to it, 7 m; walked round to it, 8 m; walked round to it, 21 m; char.carl_mayhew with char.howard_lisle: NOT taken (context hailCab, picture far) [77 game s]; the step did not finish |  | 3178 |
