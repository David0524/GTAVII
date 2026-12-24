Story run: missions 5 to 5, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 79 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2596 |
| 302 | M5 contact_sheet begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-06-27 8:05; waypoint on the map; to its start: WALKED 851 m in 211 game s; bernard_ostrow stands 9.5 m off; WALKED up to him, 8 m; context talk; available, act 1, 1974-06-27; NOT played before it, closed with their pay, things and flags: 1,3,2,4 |  | 3408 |
| 319 | M5.o0 dialogue: Talk to Bernard outside the Corwin | PASS | char.bernard_ostrow 1.2 m;  [9 game s] |  | 3435 |
| 484 | M5.o1 goto: Get to Fifth Ave & 36th St | PASS | to 5th Ave & W 36th St: WALKED 660 m in 160 game s; HUD "Watch Lisle's door, Fifth & 36th" [161 game s] |  | 3508 |
| 496 | M5.o2 wait: Watch Lisle's door, Fifth & 36th | PASS | HUD "Tail Lisle to lunch" [2 game s] |  | 3389 |
| 607 | M5.o3 follow: Tail Lisle to lunch | PASS | tail: he is there, 15 m; up to 15 m off after 0 game s; WALKED behind him with W: 127 m in 100 game s, nearest 6.5 m; FOLLOWED to the end without a jump;  [103 game s] |  | 3352 |
| 626 | M5.o4 photo: Photograph Lisle at lunch | PASS | WALKED 17 m in 5 game s; walked round to it, 7 m; in the picture: [["char.howard_lisle","x 600 y 301, 13 m"]]; char.howard_lisle: photographed with E [12 game s] |  | 3202 |
| 649 | M5.o5 dialogue: Remember where you've seen him | PASS | nobody to see;  [20 game s] |  | 3134 |
| 727 | M5.o5c goto: Get ahead of Lisle: 34th & Sixth | PASS | to W 34th St & 6th Ave: WALKED 308 m in 73 game s; HUD "Spot Lisle in the Herald Square crowd" [74 game s] |  | 3577 |
| 736 | M5.o5d dialogue: Spot Lisle in the Herald Square crowd | PASS | nobody to see;  [5 game s] |  | 3458 |
| 848 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | FAIL | tail: he is there, 22 m; up to 22 m off after 0 game s; WALKED behind him with W: 51 m in 104 game s, nearest 12.8 m; he GOT AWAY or saw it;  [107 game s] |  | 3305 |
| 852 | M5 failed at o6 | FAIL | card " Contact Sheet · Failed The reel snapped You lost them. Time8:20WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3293 |
| 868 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o6","at":[-321,2,-927],"inCar":false,"clock":"1974-06-27 14:28","money":99000,"car":null} |  | 3184 |
| 981 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | FAIL | tail: he is there, 21 m; up to 21 m off after 0 game s; WALKED behind him with W: 51 m in 103 game s, nearest 10.9 m; he GOT AWAY or saw it;  [106 game s] |  | 3221 |
| 986 | M5 failed at o6 | FAIL | card " Contact Sheet · Failed Cut You lost them. Time1:48WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; retried |  | 3229 |
| 1000 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o6","at":[-321,2,-927],"inCar":false,"clock":"1974-06-27 14:28","money":99000,"car":null} |  | 3267 |
| 1004 | M5.o6 follow: Tail Lisle to the Pennsylvania, 33rd | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 3297 |
| 1095 | M5.o7 photo: Photograph who Lisle meets at the hotel | FAIL | WALKED 371 m in 76 game s; walked round to it, 1 m; char.carl_mayhew with char.howard_lisle: NOT taken (context hailCab, picture gone) [87 game s] | warn [mission] mission.contact_sheet o7: char.carl_mayhew could not be placed | 3998 |
| 1099 | M5 failed at o7 | FAIL | card " Contact Sheet · Failed Back to one They never showed. Try again. Time1:29WitnessesNoneHeatClean ENTER RetryBKSP Carry o"; retried |  | 4038 |
| 1114 | M5 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.contact_sheet","step":"o7","at":[-321,2,-927],"inCar":false,"clock":"1974-06-27 14:30","money":99000,"car":null} |  | 3417 |
| 1587 | M5.o7 photo: Photograph who Lisle meets at the hotel | PASS | SKIPPED the way there (112 m short after 454 game s, after 1486 m), JUMPED; walked round to it, 16 m; in the picture: [["char.carl_mayhew","x 716 y 366, 16 m"],["char.howard_lisle","x 748 y 366, 16 m"]]; char.carl_mayhew with char.howard_lisle: photographed with E [465 game s] |  | 3848 |
| 1597 | M5.o7b dialogue: See who Lisle came to meet | PASS | nobody to see;  [6 game s] |  | 3654 |
| 1691 | M5.o8 evade: Lisle's driver saw the camera. Lose him. | PASS | shake: he is there, 21 m; up to 21 m off after 3 game s; RAN to a safe place, 348 m; LOST him without a jump in 81 game s;  [87 game s] |  | 3817 |
| 1694 | M5 contact_sheet ends | PASS | PLAYED WITH 2 SKIPPED STEPS (M5.o6, M5.o7); steps with a fault: M5.o6 follow:, M5 failed, M5.o7 photo:; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":1} |  | 3803 |
