Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 108 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of char.carl_mayhew before preloadCine resolved: Low detail | 2529 |
| 317 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 807 m in 193 game s; bernard_ostrow stands 9.4 m off; WALKED up to him, 10 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4 |  | 3384 |
| 335 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 0.7 m;  [9 game s] |  | 3424 |
| 502 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 663 m in 157 game s; HUD "Watch Lisle's door, Fifth & 36th" [158 game s] |  | 3431 |
| 517 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3349 |
| 631 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 15 m; up to 15 m off after 0 game s; WALKED behind him with W: 127 m in 100 game s, nearest 7.9 m; FOLLOWED to the end without a jump;  [103 game s] |  | 3616 |
| 652 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 18 m in 5 game s; walked round to it, 6 m; in the picture: [["char.howard_lisle","x 696 y 365, 16 m"]]; char.howard_lisle: photographed with E [13 game s] |  | 3387 |
| 674 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [18 game s] |  | 3482 |
| 756 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 309 m in 76 game s; HUD "Spot Lisle in the Herald Square crowd" [77 game s] |  | 3564 |
| 765 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | nobody to see;  [5 game s] |  | 3570 |
| 1052 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 22 m; up to 22 m off after 0 game s; WALKED behind him with W: 344 m in 275 game s, nearest 10 m; FOLLOWED to the end without a jump;  [278 game s] |  | 3629 |
| 1075 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | WALKED 15 m in 5 game s; walked round to it, 10 m; in the picture: [["char.carl_mayhew","x 667 y 367, 16 m"],["char.howard_lisle","x 722 y 367, 16 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [14 game s] |  | 3837 |
| 1084 | M5.o7b dialogue: See who Lisle came to meet | PASS | nobody to see;  [5 game s] |  | 3428 |
| 1114 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 21 m; up to 21 m off after 3 game s; RAN to a safe place, 52 m; LOST him without a jump in 14 game s;  [20 game s] |  | 3451 |
| 1119 | M5 failed at o8 | FAIL | card " Contact Sheet · Failed Back to one They caught up with you. Time11:50WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; what he took last: [{"t":814.502,"type":"impact","by":null,"amount":1.9,"region":null,"killed":false,"dealt":2,"left":98,"at":[-589,-916]},{"t":876.783,"type":"impact","by":null,"amount":3.4,"region":null,"killed":false,"dealt":3,"left":95,"at":[-598,-836]},{"t":879.316,"type":"impact","by":null,"amount":3.4,"region":null,"killed":false,"dealt":3,"left":91,"at":[-602,-835]},{"t":897.732,"type":"impact","by":null,"amount":3.4,"region":null,"killed":false,"dealt":3,"left":88,"at":[-603,-843]}]; retried |  | 3451 |
| 1135 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o8","at":[-604,0,-843],"inCar":false,"clock":"1974-06-27 16:59","money":99000,"car":null} |  | 3514 |
| 1185 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 23 m; up to 24 m off after 3 game s; RAN to a safe place, 133 m; LOST him without a jump in 31 game s;  [37 game s] |  | 3457 |
| 1189 | M5.o9 dialogue: Catch your breath, Herald Square | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3476 |
| 1194 | M5 contact_sheet ends | PASS | PLAYED; steps with a fault: M5 failed, M5.o9 dialogue:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3474 |
