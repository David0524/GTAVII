Story run: missions 18 to 18, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 128 | Continue from before_M18_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2382 |
| 378 | M18 cold_storage begins | PASS | waypoint on the map; to its start: WALKED 913 m in 187 game s; mission.side_three_am_phone had begun instead (dropped by the bot); available, act 2, 1974-07-26 |  | 3097 |
| 427 | M18.o1 dialogue: Go over the plan with Eleni, the office | PASS | HUD "Go back and stay close"; WALKED in 1 m in 0 game s; in by the door ("Go in"); elevator to PH; char.eleni_varelas 2.5 m, char.yiannis_doukas 3.5 m; room vco_cutting_floor (interior.varelas_office): 226 m2, 3 places, 71 m above the street;  [41 game s] |  | 2981 |
| 563 | M18.o2 enter_vehicle: Bring the truck around, W 30th St | PASS | (28 m short after 120 game s) JUMPED to the car; in the mission car with F [129 game s] |  | 2903 |
| 943 | M18.o3 deliver: Lose any tail. Furs to 39th & Ninth | PASS | to W 39th St & 9th Ave: AI-DRIVEN 1611 m in 365 game s; HUD "Switch to Teddy" [370 game s] |  | 3366 |
| 949 | M18.o4 switch_to: Switch to Teddy | FAIL | char.teddy_arce → char.teddy_arce by itself in 0 s, at -467,-596 [1 game s] |  | 3322 |
| 966 | M18.o5 dialogue: Talk to Brannock on the loading dock | PASS | char.jimmy_brannock 3.7 m;  [9 game s] |  | 2996 |
| 984 | M18.o6 combat: Fight Villalba's men off the truck | PASS | 4 of them, firefight; FOUGHT with fists: 9 blows in 4 game s;  [8 game s] |  | 3043 |
| 985 | M18 failed at o6 | FAIL | card ""; retried |  | 3051 |
| 1003 | M18 Retry on the card | PASS | Enter on the fail card; now {"step":"o6","at":[-467,-1,-596],"inCar":false,"clock":"1974-07-27 4:13","money":899000,"car":null} |  | 2761 |
| 1018 | M18.o6 combat: Fight Villalba's men off the truck | PASS | 4 of them, firefight; FOUGHT with fists: 5 blows in 3 game s;  [6 game s] |  | 2781 |
| 1020 | M18 failed at o6 | FAIL | card ""; retried |  | 2782 |
| 1038 | M18 Retry on the card | PASS | Enter on the fail card; now {"step":"o6","at":[-467,-1,-596],"inCar":false,"clock":"1974-07-27 4:12","money":899000,"car":null} |  | 2789 |
| 1042 | M18.o6 combat: Fight Villalba's men off the truck | FAIL | twice without getting on; moved past it by the bot (missions.next) |  | 2791 |
| 1060 | M18.o6b dialogue: Talk to Yiannis on the dock | PASS | char.yiannis_doukas 3.7 m;  [12 game s] |  | 2819 |
| 1065 | M18.o7 switch_to: Switch to Delphine | PASS | char.teddy_arce → char.delphine_moore by itself in 0 s, at -467,-596 [1 game s] |  | 2813 |
| 1077 | M18.o7b dialogue: Watch who comes to the green sedan | PASS | nobody to see;  [8 game s] |  | 2817 |
| 1129 | M18.o8 photo: Photograph Wurtz taking Nick's cut | PASS | WALKED 1 m in 0 game s; walked round to it, 6 m; walked round to it, 5 m; walked round to it, 17 m; char.dennis_wurtz with char.nick_varelas: photographed with E [35 game s] |  | 2971 |
| 1167 | M18.o10 cutscene: m18_the_count | PASS | watched to the end, 4 of 4 shots photographed, 30 s long |  | 2922 |
| 1168 | M18.o10 dialogue: Talk to Yiannis in the vault | PASS | played as a cutscene |  | 2912 |
| 1190 | M18.o10a goto: Down to the loading dock | PASS | to loc.varelas_loft: WALKED 1 m in 0 game s; HUD "Talk to Miss Moore by the dock door" [11 game s] |  | 3083 |
| 1203 | M18.o10b dialogue: Talk to Miss Moore by the dock door | PASS | char.delphine_moore 4.8 m;  [6 game s] |  | 2985 |
| 1208 | M18 cold_storage ends | PASS | PLAYED WITH 2 SKIPPED STEPS (M18.o2, M18.o6); steps with a fault: M18.o4 switch_to:, M18 failed, M18.o6 combat:; before anyone has looked at the pictures; {"status":"done","act":2} |  | 2993 |
