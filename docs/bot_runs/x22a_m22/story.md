Story run: missions 22 to 22, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 114 | Continue from before_M22_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2582 |
| 147 | M22 the_address begins | PASS | waypoint on the map; to its start: WALKED 82 m in 15 game s; available, act 3, 1974-08-08 |  | 2743 |
| 235 | M22.o1 cutscene: m22_the_address | PASS | watched to the end, 5 of 5 shots photographed, 34 s long |  | 3049 |
| 239 | M22.o1 dialogue: Listen to the radio at the lobby desk | PASS | HUD ""; WALKED in 46 m in 12 game s; in by the door ("Go in"); the scene waited; walked up from 2 m; played as a cutscene |  | 3076 |
| 442 | M22.o2 enter_interior: Mayhew's at the Shamrock Rail | PASS | to interior.shamrock_rail: WALKED in 579 m in 147 game s; in by the door ("Go in"); HUD "Talk to Mayhew at the bar" [155 game s] |  | 2919 |
| 480 | M22.o3 dialogue: Talk to Mayhew at the bar | PASS | HUD "Talk to Mayhew at the bar"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 8 m; char.carl_mayhew 1.7 m; room shop (interior.shamrock_rail): 77 m2, 13 places, 0 m above the street;  [18 game s] |  | 2726 |
| 497 | M22.o4 switch_to: Switch to Delphine | PASS | char.teddy_arce → char.delphine_moore by itself in 3 s, at -600,-1393 [3 game s] |  | 2881 |
| 554 | M22.o5 goto: The radio crowd, 42nd & Seventh | PASS | to W 42nd St & 7th Ave: WALKED 129 m in 26 game s; HUD "Listen to the cab radio with Rita" [28 game s] |  | 3013 |
| 583 | M22.o6 dialogue: Listen to the cab radio with Rita | PASS | the scene waited; walked up from 7 m; char.rita_haines 2.4 m, char.tina_mercado 1.7 m;  [14 game s] |  | 3040 |
| 783 | M22.o6b escort: Lose any tail. Tina to 39th & Eighth | PASS | to W 39th St & 8th Ave: WALKED 469 m in 139 game s; HUD "Switch to Nick" [140 game s] |  | 3365 |
| 790 | M22.o7 switch_to: Switch to Nick | PASS | char.nick_varelas → char.nick_varelas by itself in 0 s, at -463,-622 [1 game s] |  | 3195 |
| 802 | M22.o8 dialogue: Take Lisle's call in the office | PASS | nobody to see; room vco_cutting_floor (interior.varelas_office): 226 m2, 4 places, 71.3 m above the street;  [8 game s] |  | 3125 |
| 926 | M22.o9 goto: Get to the Pennsylvania, 33rd & 7th | PASS | to loc.hotel_pennsylvania: WALKED 352 m in 73 game s; HUD "Talk to Augie under the hotel marquee" [96 game s] |  | 3101 |
| 951 | M22.o10 dialogue: Talk to Augie under the hotel marquee | PASS | char.augie_lomax 5.4 m, char.ray_bauer 4 m, char.nora_finch 5.4 m;  [9 game s] |  | 3163 |
| 956 | M22 the_address ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":3} |  | 3146 |
