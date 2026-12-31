Story run: missions 18 to 18, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 131 | Continue from before_M18_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2548 |
| 414 | M18 cold_storage begins | PASS | waypoint on the map; to its start: WALKED 886 m in 191 game s; available, act 2, 1974-07-26 |  | 3407 |
| 493 | M18.o1 dialogue: Go over the plan with Eleni, the office | PASS | HUD "Go into Varelas & Co."; WALKED in 37 m in 9 game s; in by the door ("Go in"); elevator to PH; char.eleni_varelas 1.7 m, char.yiannis_doukas 2.6 m; room vco_cutting_floor (interior.varelas_office): 226 m2, 5 places, 71 m above the street;  [40 game s]; HIT by hardtop at 4.4 m/s, its own 0, at -481.9,-586.6, he -482.1,-585.2, stops held 0 |  | 3359 |
| 565 | M18.o2 enter_vehicle: Bring the truck around, W 30th St | PASS | WALKED to it, 6 m; in the mission car with F [36 game s] |  | 3174 |
| 972 | M18.o3 deliver: Lose any tail. Furs to 39th & Ninth | PASS | to W 39th St & 9th Ave: AI-DRIVEN 1613 m in 373 game s; HUD "Switch to Teddy" [374 game s] |  | 3632 |
| 985 | M18.o4 switch_to: Switch to Teddy | PASS | char.teddy_arce → char.teddy_arce by itself in 4 s, at -467,-596 [5 game s] |  | 3522 |
| 1024 | M18.o5 dialogue: Talk to Brannock on the loading dock | PASS | the scene waited; walked up from 4 m; char.jimmy_brannock 2.4 m;  [11 game s] |  | 3648 |
| 1140 | M18.o6 QUIT and Continue | PASS | Continue "ContinueW 30th St & 7th Ave — Sat Jul 27, 3:33 AM"; before {"at":[-1144,-560],"inCar":false,"indoors":false,"clock":"1974-07-25 9:36","money":721583}; after {"mission":"mission.cold_storage","step":"o6","at":[-467,-594],"inCar":false,"indoors":false,"clock":"1974-07-27 3:33","money":899000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2896 |
| 1193 | M18.o6 combat: Fight Villalba's men off the truck | PASS | 4 of them, firefight; FOUGHT with the gun: 4 shots and 0 blows in 6 game s, health 26;  [7 game s] |  | 2706 |
| 1208 | M18.o6b dialogue: Talk to Yiannis on the dock | PASS | char.yiannis_doukas 1.5 m;  [4 game s] |  | 2819 |
| 1230 | M18.o7b dialogue: Watch who comes to the green sedan | PASS | char.nick_varelas 8.5 m, char.dennis_wurtz 8.8 m;  [8 game s] |  | 2746 |
| 1362 | M18.o8 photo: Photograph Wurtz taking Nick's cut | PASS | WALKED 1 m in 0 game s; (2 m short after 60 game s) in the picture: [["char.dennis_wurtz","x 595 y 312, 11 m"],["char.nick_varelas","x 553 y 313, 11 m"]]; char.dennis_wurtz with char.nick_varelas: photographed with E [67 game s] |  | 2983 |
| 1529 | M18.o10 cutscene: m18_the_count | PASS | watched to the end, 4 of 4 shots photographed, 30 s long |  | 2888 |
| 1532 | M18.o10 dialogue: Talk to Yiannis in the vault | PASS | HUD "Talk to Yiannis in the vault"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 1 m; to the middle of the room; played as a cutscene |  | 2875 |
| 1562 | M18.o10a goto: Down to the dock. Someone's at the door | PASS | to loc.varelas_loft: WALKED 1 m in 0 game s; HUD "Hear Miss Moore out at the dock door" [12 game s] |  | 2888 |
| 1576 | M18.o10b dialogue: Hear Miss Moore out at the dock door | PASS | char.delphine_moore 1.4 m;  [5 game s] |  | 2942 |
| 1581 | M18 cold_storage ends | PASS | PLAYED; 0 of 20 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":2} |  | 2878 |
