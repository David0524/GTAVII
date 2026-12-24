Story run: missions 13 to 13, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 83 | Continue from before_M13_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2655 |
| 346 | M13 contact_prints begins | PASS | waypoint on the map; to its start: WALKED 1228 m in 248 game s; earl_poole stands 9.2 m off; WALKED up to him, 8 m; context talk; available, act 2, 1974-07-17 |  | 3305 |
| 376 | M13.o2 dialogue: Talk to Earl at his stand | PASS | the scene waited; walked up from 17 m; char.earl_poole 4.8 m;  [23 game s] |  | 2995 |
| 392 | M13.o3 photo: Photograph Brannock at Earl's stand | PASS | WALKED 2 m in 1 game s; walked round to it, 3 m; char.jimmy_brannock: photographed with E [7 game s] |  | 2989 |
| 461 | M13.o4 goto: Find Ricky, Bryant Park west terrace | PASS | to loc.bryant_park: WALKED 300 m in 64 game s; HUD "Talk to Ricky by the terrace bench" [65 game s] |  | 3181 |
| 508 | M13.o5 dialogue: Talk to Ricky by the terrace bench | PASS | the scene waited; walked up from 55 m; char.ricky_vail 6.1 m;  [37 game s] |  | 3037 |
| 530 | M13.o6 photo: Photograph Wurtz with Ricky | PASS | WALKED 20 m in 5 game s; walked round to it, 16 m; char.dennis_wurtz with char.ricky_vail: photographed with E [15 game s] |  | 2853 |
| 550 | M13.o6b combat: Fight Brannock's partner off the camera | PASS | 1 of them, takedown; FOUGHT with fists: 9 blows in 6 game s;  [10 game s] |  | 2701 |
| 1501 | M13.o7 enter_interior: Back to Rita's bar, the Arden | PASS | to interior.arden_lobby: SKIPPED the way there (to the door: 385 m short after 933 game s, after 2280 m), JUMPED (door); HUD "Lay the prints out for Rita" [936 game s]; REPORTED to the police: assault+assault+assault+assault+assault+assault (callbox), assault+assault+assault+assault+assault+assault (callbox), assault+assault+assault+assault+assault+assault (callbox), assault+assault+assault+assault+assault+assault (payphone) |  | 3584 |
| 1529 | M13.o8 dialogue: Lay the prints out for Rita | PASS | HUD "Lay the prints out for Rita"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.rita_haines 2.8 m; room arden_lobby (interior.arden_lobby): 95 m2, 19 places, 0 m above the street;  [20 game s] |  | 3337 |
| 1533 | M13 contact_prints ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M13.o7); before anyone has looked at the pictures; {"status":"done","act":2} |  | 3372 |
