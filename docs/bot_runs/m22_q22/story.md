Story run: missions 22 to 22, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 87 | Continue from before_M22_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2559 |
| 109 | M22 the_address begins | PASS | waypoint on the map; to its start: WALKED 81 m in 14 game s; available, act 3, 1974-08-08 |  | 3080 |
| 324 | M22.o1 cutscene: m22_the_address | PASS | watched to the end, 5 of 5 shots photographed, 34 s long | warn characters: char.teddy_arce never got his own head | 3189 |
| 329 | M22.o1 dialogue: Listen to the radio at the lobby desk | PASS | HUD ""; WALKED in 43 m in 12 game s; in by the door ("Go in"); the scene waited; walked up from 2 m; played as a cutscene |  | 3197 |
| 509 | M22.o2 enter_interior: Mayhew's at the Shamrock Rail | PASS | to interior.shamrock_rail: WALKED in 579 m in 139 game s; in by the door ("Go in"); HUD "Talk to Mayhew at the bar" [148 game s] |  | 3229 |
| 553 | M22.o3 dialogue: Talk to Mayhew at the bar | FAIL | HUD "Talk to Mayhew at the bar"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 7 m; char.carl_mayhew 1.5 m; NOT IN ANY ROOM; NOT THE ROOM IT SHOULD BE;  [16 game s] |  | 3314 |
| 572 | M22.o4 switch_to: Switch to Delphine | PASS | char.delphine_moore → char.delphine_moore by itself in 4 s, at -600,-1393 [6 game s] |  | 3220 |
| 619 | M22.o5 goto: The radio crowd, 42nd & Seventh | PASS | to W 42nd St & 7th Ave: WALKED 129 m in 30 game s; HUD "Listen to the cab radio with Rita" [31 game s] |  | 3340 |
| 653 | M22.o6 dialogue: Listen to the cab radio with Rita | PASS | the scene waited; walked up from 8 m; char.rita_haines 2.6 m, char.tina_mercado 8.7 m;  [13 game s] |  | 3321 |
| 828 | M22.o6b escort: Lose any tail. Tina to 39th & Eighth | PASS | to W 39th St & 8th Ave: WALKED 469 m in 138 game s; HUD "Switch to Nick" [140 game s]; HIT by taxi at 3.4 m/s, its own 0, at -607.1,-1336, he -605.9,-1339, stops held 0; HIT by taxi at 3.4 m/s, its own 0, at -607,-1329.2, he -606.2,-1332.2, stops held 0; HIT by taxi at 3.4 m/s, its own 0, at -607,-1322.4, he -606.5,-1325.4, stops held 0 |  | 3570 |
| 859 | M22.o7 switch_to: Switch to Nick | PASS | char.nick_varelas → char.nick_varelas by itself in 8 s, at -463,-622 [9 game s] |  | 3387 |
| 866 | M22.o8 dialogue: Take Lisle's call in the office | PASS | heard, over by itself |  | 3388 |
| 969 | M22.o9 QUIT and Continue | PASS | Continue "ContinueW 30th St & 6th Ave — Thu Aug 8, 11:56 PM"; before {"mission":"mission.the_address","step":"o9","at":[-463,-622],"inCar":false,"indoors":true,"clock":"1974-08-09 0:01","money":3080000}; after {"mission":"mission.the_address","step":"o9","at":[-463,-622],"inCar":false,"indoors":true,"clock":"1974-08-08 23:57","money":3080000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2672 |
| 1080 | M22.o9 goto: Get to the Pennsylvania, 33rd & 7th | PASS | to loc.hotel_pennsylvania: WALKED 354 m in 77 game s; HUD "Talk to Augie under the hotel marquee" [99 game s] |  | 3075 |
| 1119 | M22.o10 dialogue: Talk to Augie under the hotel marquee | PASS | the scene waited; walked up from 29 m; char.augie_lomax 3 m, char.ray_bauer 2.6 m, char.nora_finch 2 m;  [22 game s] |  | 3163 |
| 1124 | M22 the_address ends | PASS | PLAYED; steps with a fault: M22.o3 dialogue:; 7 of 17 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":3} |  | 3219 |
