Story run: missions 13 to 13, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 106 | Continue to play | PASS | save "W 33rd St & 5th Ave — Wed Jul 17, 10:00 PM" (before_M13_wire.json); debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} |  | 2264 |
| 338 | M13 contact_prints begins | PASS | waypoint on the map; to its start: WALKED 1149 m in 196 game s; earl_poole stands 8.7 m off; WALKED up to him, 7 m; context talk; available, act 2, 1974-07-17; REPORTED to the police: reckless (callbox), reckless (callbox), reckless (callbox), reckless (callbox), reckless (payphone), reckless (payphone), reckless (payphone), reckless (payphone), reckless+assault (callbox) |  | 2681 |
| 378 | M13.o2 dialogue: Talk to Earl at his stand | PASS | the scene waited; walked up from 17 m; char.earl_poole 4.7 m;  [16 game s] |  | 2709 |
| 397 | M13.o3 photo: Photograph Brannock at Earl's stand | PASS | WALKED 4 m in 1 game s; walked round to it, 1 m; char.jimmy_brannock: photographed with E [8 game s] |  | 2634 |
| 461 | M13.o4 goto: Find Ricky, Bryant Park west terrace | PASS | to loc.bryant_park: WALKED 299 m in 51 game s; HUD "Talk to Ricky by the terrace bench" [52 game s]; REPORTED to the police: reckless+assault+reckless (payphone) |  | 2827 |
| 508 | M13.o5 dialogue: Talk to Ricky by the terrace bench | PASS | the scene waited; walked up from 40 m; char.ricky_vail 5.2 m;  [28 game s] |  | 2695 |
| 527 | M13.o6 photo: Photograph Wurtz with Ricky | PASS | WALKED 1 m in 0 game s; walked round to it, 5 m; char.dennis_wurtz with char.ricky_vail: photographed with E [8 game s] |  | 2693 |
| 556 | M13.o6b combat: Fight Brannock's partner off the camera | PASS | 1 of them, takedown; FOUGHT with fists: 6 blows in 5 game s;  [9 game s] |  | 2847 |
| 768 | M13.o7 enter_interior: Back to Rita's bar, the Arden | PASS | the police looked for him for 6 game s and gave up; to interior.arden_lobby: WALKED in 861 m in 174 game s; in by the door ("Go in"); HUD "Lay the prints out for Rita" [177 game s]; REPORTED to the police: assault+assault+assault+assault+assault (callbox), assault+assault+assault+assault+assault (callbox), assault+assault+assault+assault+assault (callbox) |  | 2876 |
| 831 | M13.o8 dialogue: Lay the prints out for Rita | PASS | HUD "Lay the prints out for Rita"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.rita_haines 2.9 m; room arden_lobby (interior.arden_lobby): 95 m2, 19 places, 0 m above the street;  [47 game s] |  | 2597 |
| 836 | M13 contact_prints ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":2} |  | 2606 |
