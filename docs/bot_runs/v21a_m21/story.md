Story run: missions 21 to 21, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 139 | Continue from before_M21_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2346 |
| 158 | M21 play as teddy_arce | PASS | as the lead picker does | Failed to load resource: the server responded with a status of 404 (Not Found) | 2406 |
| 231 | M21 carbon_copy begins | PASS | waypoint on the map; to its start: WALKED 111 m in 22 game s; bernard_ostrow stands 22.1 m off; into corwin_lobby; in by the door ("null"); WALKED up to him, 9 m; context talk; available, act 2, 1974-08-06 |  | 3022 |
| 263 | M21.o1 dialogue: Talk to Bernard at the lobby table | PASS | char.bernard_ostrow 0.8 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 8 places, 0 m above the street;  [19 game s] |  | 2844 |
| 509 | M21.o2 goto: Lisle's building, Fifth & 36th | PASS | to loc.lisle_office: WALKED 660 m in 151 game s; HUD "Talk to Marjorie at the street door" [161 game s] |  | 3249 |
| 542 | M21.o3 dialogue: Talk to Marjorie at the street door | PASS | the scene waited; walked up from 18 m; char.marjorie_kell 1.8 m;  [16 game s] |  | 3025 |
| 561 | M21.o3b dialogue: Talk to Delroy by his cab | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3292 |
| 573 | M21.o4 switch_to: Switch to Nick | PASS | char.teddy_arce → char.nick_varelas by itself in 0 s, at -675,-1090 [1 game s] |  | 3035 |
| 598 | M21.o5 dialogue: Keep Lisle at dinner. Order dessert. | PASS | char.howard_lisle 1.5 m; room shop (interior.iron_gate): 88 m2, 8 places, 0 m above the street;  [13 game s] |  | 3055 |
| 622 | M21.o6 switch_to: Switch to Teddy | PASS | char.nick_varelas → char.teddy_arce by itself in 4 s, at -8,-1055 [3 game s] |  | 2970 |
| 646 | M21.o7 enter_interior: Into Lisle's office, 11th floor | PASS | to interior.lisle_office: WALKED in 1 m in 1 game s; in by the door ("Go in"); ; "Copy the ledger. Put it back.": elevator to 11; HUD "Copy the ledger. Put it back." [16 game s] |  | 3028 |
| 751 | M21.o8 dialogue: Copy the ledger. Put it back. | FAIL | walked to interior.lisle_records, 70 m (6 m short after 40 game s); walked to interior.lisle_records, 73 m (6 m short after 40 game s); spoken to on the way there; HUD "Copy the ledger. Put it back."; WALKED in 0 m in 0 game s; already in it; nobody to see; room lisle_corridor (interior.lisle_office): 25 m2, 0 places, 43.4 m above the street; NOT THE ROOM IT SHOULD BE;  [101 game s] |  | 3009 |
| 757 | M21.o8b dialogue: Take the ledger. All of it. | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3092 |
| 762 | M21.o9 combat: Fight Lisle's guards, freight stairs | PASS | 1 of them, firefight; NO PICTURE face to face; FOUGHT with fists: 0 blows in 0 game s, health 8;  [3 game s] |  | 3078 |
| 764 | M21 failed at o9 | FAIL | card ""; retried |  | 3063 |
| 787 | M21 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.carbon_copy","step":"o9","at":[6,52,-1050],"inCar":false,"clock":"1974-08-06 22:17","money":1399000,"car":null} |  | 3157 |
| 815 | M21.o9 combat: Fight Lisle's guards, freight stairs | PASS | 3 of them, firefight; FOUGHT with fists: 21 blows in 12 game s, health 97;  [15 game s] |  | 3182 |
| 1170 | M21.o10 cutscene: m21_page_nine | PASS | watched to the end, 6 of 6 shots photographed, 36 s long |  | 3594 |
| 1172 | M21.o10 dialogue: Show Bernard, the Corwin lobby table | PASS | HUD "Go into Hotel Corwin"; WALKED in 680 m in 166 game s; elevator to L; in by the door ("null"); the scene waited; walked up from 3 m; played as a cutscene |  | 3599 |
| 1186 | M21 carbon_copy ends | PASS | PLAYED; steps with a fault: M21.o3b dialogue:, M21.o8 dialogue:, M21.o8b dialogue:, M21 failed; before anyone has looked at the pictures; {"status":"done","act":3} |  | 3597 |
