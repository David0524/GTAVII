Story run: missions 21 to 21, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 81 | Continue from before_M21_burned.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2572 |
| 102 | M21 play as teddy_arce | PASS | as the lead picker does |  | 2603 |
| 162 | M21 carbon_copy begins | PASS | waypoint on the map; to its start: WALKED 115 m in 22 game s; bernard_ostrow stands 15.3 m off; into corwin_lobby; in by the door ("Go in"); WALKED up to him, 9 m; context talk; available, act 2, 1974-08-06 |  | 2865 |
| 190 | M21.o1 dialogue: Talk to Bernard at the lobby table | PASS | char.bernard_ostrow 0.7 m; room corwin_lobby (interior.corwin_lobby): 96 m2, 10 places, 0 m above the street;  [6 game s] |  | 2876 |
| 378 | M21.o2 goto: Lisle's building, Fifth & 36th | PASS | to loc.lisle_office: WALKED 662 m in 147 game s; HUD "Talk to Delroy by his cab" [175 game s]; HIT by ice_cream at 4.1 m/s, its own 0, at -278.2,-669.7, he -281.5,-670, stops held 0 |  | 3242 |
| 424 | M21.o3b dialogue: Talk to Delroy by his cab | PASS | the scene waited; walked up from 17 m; char.delroy_tate 1.9 m;  [13 game s] |  | 3136 |
| 457 | M21.o5 dialogue: Keep Lisle at dinner. Order dessert. | PASS | char.howard_lisle 1.5 m; room shop (interior.iron_gate): 88 m2, 8 places, 0 m above the street;  [11 game s] |  | 3133 |
| 474 | M21.o6 switch_to: Switch to Teddy | PASS | char.teddy_arce → char.teddy_arce by itself in 4 s, at -8,-1055 [5 game s] |  | 3012 |
| 566 | M21.o7 QUIT and Continue | PASS | Continue "ContinueE 36th St & 5th Ave — Tue Aug 6, 9:11 PM"; before {"mission":"mission.carbon_copy","step":"o7","at":[-8,-1055],"inCar":false,"indoors":false,"clock":"1974-08-06 21:17","money":1249000}; after {"mission":"mission.carbon_copy","step":"o7","at":[-8,-1055],"inCar":false,"indoors":false,"clock":"1974-08-06 21:12","money":1249000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2948 |
| 587 | M21.o7 enter_interior: Into Lisle's office, 11th floor | PASS | to interior.lisle_office: WALKED in 1 m in 0 game s; in by the door ("Go in"); ; "Take the ledger. All of it.": elevator to 11; HUD "Take the ledger. All of it." [15 game s] |  | 2677 |
| 611 | M21.o8b dialogue: Take the ledger. All of it. | PASS | spoken to on the way there; HUD "Take the ledger. All of it."; WALKED in 0 m in 0 game s; already in it; nobody to see; room lisle_private_office (interior.lisle_office): 48 m2, 1 places, 43.4 m above the street;  [12 game s] |  | 2774 |
| 623 | M21.o9 combat: Fight Lisle's guards, freight stairs | PASS | 3 of them, firefight; FOUGHT with the gun: 5 shots and 0 blows in 4 game s, health 54;  [5 game s] |  | 2837 |
| 630 | M21 looks after himself | PASS | BLEEDING at 51 health: gauze put on;  |  | 2847 |
| 1017 | M21.o10 cutscene: m21_page_nine | PASS | watched to the end, 6 of 6 shots photographed, 41 s long; HIT by taxi at 3.4 m/s, its own 0, at -258.7,-681.4, he -257.1,-681, stops held 0 | warn [characters] char.teddy_arce: head lead_teddy was released before this build: our generated head; warn characters: char.teddy_arce never got his own head | 3390 |
| 1021 | M21.o10 dialogue: Show Bernard, the Corwin lobby table | PASS | HUD "Go into Hotel Corwin"; WALKED in 659 m in 143 game s; elevator to L; in by the door ("Go in"); the scene waited; walked up from 3 m; played as a cutscene |  | 3437 |
| 1036 | M21 carbon_copy ends | PASS | PLAYED; 0 of 21 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":3} |  | 3469 |
