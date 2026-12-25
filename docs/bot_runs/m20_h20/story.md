Story run: missions 20 to 20, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 104 | Continue from before_M20_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2504 |
| 117 | M20 play as nick_varelas | PASS | as the lead picker does |  | 2856 |
| 142 | M20 partners_meeting begins | PASS | waypoint on the map; to its start: WALKED 1 m in 1 game s; eleni_varelas stands 4.6 m off; WALKED up to him, 4 m; context talk; available, act 2, 1974-08-01 |  | 3083 |
| 372 | M20.o1 goto: Get to Lisle's, Fifth & 36th | PASS | to loc.lisle_office: WALKED 921 m in 202 game s; HUD "Up to the 11th floor" [203 game s] |  | 3684 |
| 400 | M20.o2 enter_interior: Up to the 11th floor | PASS | to interior.lisle_office: WALKED in 19 m in 6 game s; in by the door ("Go in"); ; "Meet the partners, conference room": elevator to 11; HUD "Meet the partners, conference room" [21 game s] |  | 3290 |
| 1410 | M20.o3 cutscene: m20_the_meeting | PASS | watched to the end, 7 of 7 shots photographed, 48 s long |  | 3215 |
| 1412 | M20.o3 dialogue: Meet the partners, conference room | PASS | spoken to on the way there; HUD "Meet the partners, conference room"; WALKED in 0 m in 0 game s; already in it; played as a cutscene |  | 3221 |
| 1631 | M20.o4 dialogue: Talk to Marjorie at reception | PASS | walked to lisle_reception, 65 m (4 m short after 40 game s); spoken to on the way there; HUD "Talk to Marjorie at reception"; WALKED in 0 m in 0 game s; already in it; char.marjorie_kell 3.5 m; room lisle_reception (interior.lisle_office): 39 m2, 1 places, 43.4 m above the street;  [52 game s] |  | 3320 |
| 1741 | M20.o5 QUIT and Continue | PASS | Continue "ContinueE 36th St & 5th Ave — Thu Aug 1, 12:33 PM"; before {"mission":"mission.partners_meeting","step":"o5","at":[5,-1057],"inCar":false,"indoors":true,"clock":"1974-08-01 12:39","money":2330000}; after {"mission":"mission.partners_meeting","step":"o5","at":[5,-1057],"inCar":false,"indoors":true,"clock":"1974-08-01 12:34","money":2330000} | Failed to load resource: the server responded with a status of 404 (Not Found) | 2699 |
| 1945 | M20.o5 enter_interior: Lunch alone at the Iron Gate | PASS | to interior.iron_gate: WALKED in 678 m in 160 game s; elevator to L; in by the door ("Go in"); HUD "Ask the waiter for the check" [178 game s] |  | 3583 |
| 2058 | M20.o5a dialogue: Ask the waiter for the check | PASS | HUD "Ask the waiter for the check"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 3 m; npc.chop_house_waiter 0.7 m; room shop (interior.iron_gate): 88 m2, 8 places, 0 m above the street;  [15 game s] |  | 3403 |
| 2083 | M20.o5b chase: Lose Wurtz's green sedan | PASS | out to the street; shake: he is there, 4 m; up to 4 m off after 4 game s;  [12 game s] |  | 3353 |
| 2089 | M20 failed at o5b | FAIL | card " Partners' Meeting · Failed Blown take They caught up with you. Time3:29WitnessesNoneHeatClean ENTER RetryBKSP Carry on "; what he took last: []; retried |  | 3368 |
| 2113 | M20 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.partners_meeting","step":"o5b","at":[-670,0,-1082],"inCar":false,"clock":"1974-08-01 14:13","money":2330000,"car":null} |  | 3527 |
| 2176 | M20.o5b chase: Lose Wurtz's green sedan | PASS | out to the street; shake: he is there, 50 m; up to 50 m off after 3 game s; RAN to a safe place, 127 m; LOST him without a jump in 30 game s;  [42 game s] |  | 3905 |
| 2297 | M20.o6 dialogue: Call Eleni: phone booth, 36th & 7th | FAIL | to the marker, 51 m; nobody to see; NOT IN ANY ROOM; NOT THE ROOM IT SHOULD BE;  [29 game s] |  | 3631 |
| 2338 | M20 partners_meeting ends | PASS | PLAYED; steps with a fault: M20 failed, M20.o6 dialogue:; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3662 |
