Story run: missions 21 to 21, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 107 | Continue from before_M21_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2536 |
| 123 | M21 play as teddy_arce | PASS | as the lead picker does |  | 2646 |
| 173 | M21 carbon_copy begins | PASS | waypoint on the map; to its start: WALKED 110 m in 21 game s; bernard_ostrow stands 21.7 m off; into corwin_lobby; in by the door ("Go in"); WALKED up to him, 7 m; context talk; available, act 2, 1974-08-06 |  | 3087 |
| 203 | M21.o1 dialogue: Talk to Bernard at the lobby table | PASS | char.bernard_ostrow 1.1 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 10 places, 0 m above the street;  [19 game s] |  | 2933 |
| 433 | M21.o2 goto: Lisle's building, Fifth & 36th | PASS | to loc.lisle_office: WALKED 657 m in 148 game s; HUD "Talk to Marjorie at the street door" [158 game s] |  | 3327 |
| 472 | M21.o3 dialogue: Talk to Marjorie at the street door | PASS | the scene waited; walked up from 19 m; char.marjorie_kell 1.3 m;  [20 game s] |  | 2979 |
| 490 | M21.o3b dialogue: Talk to Delroy by his cab | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3209 |
| 501 | M21.o4 switch_to: Switch to Nick | PASS | char.teddy_arce → char.nick_varelas by itself in 0 s, at -675,-1090 [2 game s] |  | 3132 |
| 525 | M21.o5 dialogue: Keep Lisle at dinner. Order dessert. | PASS | char.howard_lisle 1.5 m; room shop (interior.iron_gate): 88 m2, 8 places, 0 m above the street;  [10 game s] |  | 3153 |
| 548 | M21.o6 switch_to: Switch to Teddy | PASS | char.nick_varelas → char.teddy_arce by itself in 3 s, at -8,-1055 [3 game s] |  | 3090 |
| 571 | M21.o7 enter_interior: Into Lisle's office, 11th floor | PASS | to interior.lisle_office: WALKED in 1 m in 0 game s; in by the door ("Go in"); ; "Copy the ledger. Put it back.": elevator to 11; HUD "Copy the ledger. Put it back." [16 game s] |  | 3273 |
| 597 | M21.o8 dialogue: Copy the ledger. Put it back. | PASS | spoken to on the way there; HUD "Copy the ledger. Put it back."; WALKED in 0 m in 0 game s; already in it; nobody to see; room interior.lisle_records (interior.lisle_office): 32 m2, 0 places, 43.4 m above the street;  [19 game s] |  | 3399 |
| 607 | M21.o8b dialogue: Take the ledger. All of it. | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3472 |
| 612 | M21.o9 combat: Fight Lisle's guards, freight stairs | PASS | NOBODY came;  [3 game s] |  | 3571 |
| 614 | M21 failed at o9 | FAIL | card ""; what he took last: [{"t":297.7,"type":"melee","by":"obj.o9.2959.0.2","dealt":18,"left":78,"at":[3,-1050]},{"t":297.7,"type":"melee","by":"obj.o9.2959.0.2","dealt":24,"left":54,"at":[3,-1050]},{"t":299,"type":"melee","by":"obj.o9.2959.0.2","dealt":14,"left":40,"at":[3,-1050]},{"t":300.7,"type":"melee","by":"obj.o9.2959.0.2","dealt":21,"left":19,"at":[3,-1050]},{"t":300.7,"type":"melee","by":"obj.o9.2959.0.2","dealt":19,"left":60,"at":[136,-21]}]; retried |  | 3547 |
| 644 | M21 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.carbon_copy","step":"o9","at":[3,52,-1050],"inCar":false,"clock":"1974-08-06 21:27","money":1399000,"car":null} |  | 3631 |
| 814 | M21.o9 combat: Fight Lisle's guards, freight stairs | PASS | 3 of them, firefight; SKIPPED the fight (not over after 150 game s, 0 blows and 352 shots); put down by the bot (RIGGED) [156 game s] |  | 3116 |
| 999 | M21.o10 cutscene: m21_page_nine | PASS | watched to the end, 6 of 6 shots photographed, 36 s long |  | 3264 |
| 1004 | M21.o10 dialogue: Show Bernard, the Corwin lobby table | PASS | HUD "Go into Hotel Corwin"; SKIPPED the way there (elevator doors: 8 m short after 90 game s), JUMPED (door); played as a cutscene |  | 3266 |
| 1025 | M21 carbon_copy ends | PASS | PLAYED WITH 2 SKIPPED STEPS (M21.o9, M21.o10); steps with a fault: M21.o3b dialogue:, M21.o8b dialogue:, M21 failed; before anyone has looked at the pictures; {"status":"done","act":3} |  | 3288 |
