Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 85 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2631 |
| 305 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 811 m in 207 game s; bernard_ostrow stands 8.5 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4 |  | 3552 |
| 322 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 0.4 m;  [10 game s] |  | 3536 |
| 495 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 662 m in 166 game s; HUD "Watch Lisle's door, Fifth & 36th" [167 game s] |  | 3408 |
| 507 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3074 |
| 623 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 131 m in 107 game s, nearest 9.1 m; FOLLOWED to the end without a jump;  [109 game s] |  | 3339 |
| 643 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 17 m in 5 game s; walked round to it, 7 m; in the picture: [["char.howard_lisle","x 611 y 365, 16 m"]]; char.howard_lisle: photographed with E [13 game s] |  | 3400 |
| 660 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [14 game s] |  | 3448 |
| 989 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | FAIL | tail: he is there, 16 m; up to 16 m off after 0 game s; WALKED behind him with W: 477 m in 323 game s, nearest 10.3 m; he GOT AWAY or saw it;  [325 game s] |  | 3252 |
| 993 | M5 failed at o6 | FAIL | card " Contact Sheet · Failed Not tonight You lost them. Time10:45WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3248 |
| 1010 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o6","at":[-173,6,-1064],"inCar":false,"clock":"1974-06-27 13:50","money":99000,"car":null} |  | 3286 |
| 1564 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | PASS | tail: he is there, 19 m; up to 19 m off after 0 game s; WALKED behind him with W: 627 m in 545 game s, nearest 10 m; FOLLOWED to the end without a jump;  [548 game s] |  | 3825 |
| 1646 | M5.o7 photo: Photograph who Lisle meets at the hotel | FAIL | WALKED 13 m in 4 game s; walked round to it, 19 m; walked round to it, 8 m; walked round to it, 7 m; walked round to it, 8 m; walked round to it, 21 m; char.carl_mayhew with char.howard_lisle: NOT taken (context null, picture frame) [79 game s]; the step did not finish |  | 3604 |
| 1723 | M5.o7 photo: Photograph who Lisle meets at the hotel | FAIL | WALKED 4 m in 1 game s; walked round to it, 6 m; walked round to it, 8 m; walked round to it, 6 m; walked round to it, 7 m; walked round to it, 21 m; char.carl_mayhew with char.howard_lisle: NOT taken (context null, picture frame) [72 game s]; the step did not finish |  | 3541 |
| 1727 | M5.o7 photo: Photograph who Lisle meets at the hotel | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 3545 |
| 1739 | M5.o7b dialogue: See who Lisle came to meet | PASS | nobody to see;  [8 game s] |  | 3627 |
| 1753 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 8 m; up to 8 m off after 3 game s; RAN to a safe place, 1 m; LOST him without a jump in 0 game s;  [6 game s] |  | 3584 |
| 1757 | M5 failed at o8 | FAIL | card " Contact Sheet · Failed Cut They caught up with you. Time11:57WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3578 |
| 1773 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o8","at":[-616,0,-834],"inCar":false,"clock":"1974-06-27 19:46","money":99000,"car":null} |  | 3252 |
| 1785 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 1 m; up to 1 m off after 3 game s;  [6 game s] |  | 3391 |
| 1789 | M5 failed at o8 | FAIL | card " Contact Sheet · Failed Not tonight They caught up with you. Time0:06WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3313 |
| 1803 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o8","at":[-616,0,-834],"inCar":false,"clock":"1974-06-27 19:46","money":99000,"car":null} |  | 3333 |
| 1807 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 3332 |
| 1812 | M5 contact_sheet ends | PASS | PLAYED WITH 2 SKIPPED STEPS (M5.o7, M5.o8); steps with a fault: M5.o6 follow:, M5 failed, M5.o7 photo:, M5.o8 evade:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3358 |
