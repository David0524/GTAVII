Story run: missions 21 to 21, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 89 | Continue from before_M21_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2928 |
| 108 | M21 play as teddy_arce | PASS | as the lead picker does |  | 2709 |
| 163 | M21 carbon_copy begins | PASS | waypoint on the map; to its start: WALKED 118 m in 24 game s; bernard_ostrow stands 14.3 m off; into corwin_lobby; in by the door ("Go in"); WALKED up to him, 8 m; context talk; available, act 2, 1974-08-06 |  | 3265 |
| 191 | M21.o1 dialogue: Talk to Bernard at the lobby table | PASS | char.bernard_ostrow 1.6 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 10 places, 0 m above the street;  [9 game s] |  | 2904 |
| 356 | M21.o2 goto: Lisle's building, Fifth & 36th | PASS | to loc.lisle_office: WALKED 662 m in 145 game s; HUD "Talk to Marjorie at the street door" [154 game s]; HIT by ice_cream at 2.5 m/s, its own 0, at -281.6,-669.6, he -282.1,-671, stops held 0 |  | 3132 |
| 398 | M21.o3 dialogue: Talk to Marjorie at the street door | PASS | the scene waited; walked up from 15 m; char.marjorie_kell 2.5 m;  [14 game s] |  | 2858 |
| 413 | M21.o4 switch_to: Switch to Nick | PASS | char.nick_varelas → char.nick_varelas by itself in 8 s, at -675,-1090 [9 game s] |  | 2951 |
| 442 | M21.o5 dialogue: Keep Lisle at dinner. Order dessert. | PASS | char.howard_lisle 1.5 m; room shop (interior.iron_gate): 88 m2, 8 places, 0 m above the street;  [10 game s] |  | 2997 |
| 460 | M21.o6 switch_to: Switch to Teddy | PASS | char.teddy_arce → char.teddy_arce by itself in 5 s, at -8,-1055 [6 game s] |  | 2858 |
| 546 | M21.o7 QUIT and Continue | PASS | Continue "ContinueE 36th St & 5th Ave — Tue Aug 6, 9:07 PM"; before {"mission":"mission.carbon_copy","step":"o7","at":[-8,-1055],"inCar":false,"indoors":false,"clock":"1974-08-06 21:13","money":1399000}; after {"mission":"mission.carbon_copy","step":"o7","at":[-8,-1055],"inCar":false,"indoors":false,"clock":"1974-08-06 21:09","money":1399000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 3066 |
| 566 | M21.o7 enter_interior: Into Lisle's office, 11th floor | PASS | to interior.lisle_office: WALKED in 1 m in 0 game s; in by the door ("Go in"); ; "Copy the ledger. Put it back.": elevator to 11; HUD "Copy the ledger. Put it back." [15 game s] |  | 2745 |
| 590 | M21.o8 dialogue: Copy the ledger. Put it back. | PASS | spoken to on the way there; HUD "Copy the ledger. Put it back."; WALKED in 0 m in 0 game s; already in it; nobody to see; room interior.lisle_records (interior.lisle_office): 32 m2, 1 places, 43.4 m above the street;  [15 game s] |  | 2568 |
| 603 | M21.o9 combat: Fight Lisle's guards, freight stairs | PASS | 3 of them, firefight; FOUGHT with the gun: 5 shots and 0 blows in 4 game s, health 45;  [5 game s] |  | 2713 |
| 611 | M21 looks after himself | PASS | BLEEDING at 42 health: gauze put on;  |  | 2725 |
| 1068 | M21.o10 cutscene: m21_page_nine | PASS | watched to the end, 6 of 6 shots photographed, 41 s long; REPORTED to the police: shots_fired+shots_fired (callbox), shots_fired+shots_fired+shots_fired+shots_fired+shots_fired (callbox) | warn characters: char.teddy_arce never got his own head | 3335 |
| 1071 | M21.o10 dialogue: Show Bernard, the Corwin lobby table | PASS | HUD "Go into Hotel Corwin"; WALKED in 608 m in 221 game s; elevator to L; in by the door ("Go in"); the scene waited; walked up from 3 m; played as a cutscene |  | 3374 |
| 1082 | M21 carbon_copy ends | PASS | PLAYED; 0 of 23 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":3} |  | 3247 |
