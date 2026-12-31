Story run: missions 12 to 12, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 150 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn [characters] character:char.teddy_arce:74: staged build still running after 6000 ms (sliced, 12 stages so far); Failed to load resource: the server responded with a status of 404 (Not Found) | 3585 |
| 263 | M12 lunch_counter begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-15 10:05; JUMPED to -283/-896 (BOT_NEAR); waypoint on the map; to its start: WALKED 270 m in 63 game s; available, act 2, 1974-07-15; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,11,6,7 | warn [mission] unresolved place interior.penn_ind_platform | 4197 |
| 280 | M12.o1 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 4144 |
| 387 | M12.o1 enter_interior: Herald Square store, lunch counter | PASS | to interior.herald_lunch_counter: WALKED in 339 m in 75 game s; in by the door ("Go in"); HUD "Take a stool, Mercy's. Wait for 12:30" [78 game s] |  | 3991 |
| 494 | M12.o1b wait: Take a stool, Mercy's. Wait for 12:30 | PASS | to his stool 8 m; SAT and ate: served true, he has got up; HUD "Take a stool, Mercy's. Wait for 12:30" [50 game s] |  | 3878 |
| 808 | M12.o2 cutscene: m12_lunch_counter | PASS | watched to the end, 7 of 7 shots photographed, 68 s long |  | 3880 |
| 814 | M12.o2 dialogue: Talk to the woman at the counter | PASS | played as a cutscene |  | 3899 |
| 846 | M12.o3b dialogue: Watch Teddy from two stools down | PASS | nobody to see; room shop (interior.herald_lunch_counter): 88 m2, 14 places, 0 m above the street;  [4 game s] |  | 3786 |
| 929 | M12.o4 photo: Photograph who Teddy's talking to | PASS | WALKED in 0 m in 0 game s; already in it; (10 m short after 60 game s) in the picture: [["char.ruth_calloway","x 590 y 488, 4 m"],["char.teddy_arce","x 670 y 499, 4 m"]]; char.ruth_calloway with char.teddy_arce: photographed with E [67 game s] |  | 4012 |
| 1147 | M12.o5 follow: Follow her to her car, Fifth Ave | PASS | out to the street; tail: he is there, 21 m; up to 21 m off after 0 game s; WALKED behind him with W: 168 m in 123 game s, nearest 10.8 m; FOLLOWED to the end without a jump;  [164 game s] |  | 4363 |
| 1172 | M12.o5b combat: Get the two men off Calloway | PASS | 2 of them, melee; FOUGHT with fists: 7 blows, guard up 1 times in 6 game s, health 32;  [7 game s] |  | 4054 |
| 1283 | M12.o6 dialogue: Ask Calloway what she wants with him | PASS | the scene waited; walked up from 22 m; char.ruth_calloway 2.1 m;  [20 game s] |  | 4354 |
| 1291 | M12 lunch_counter ends | PASS | PLAYED WITH 2 SKIPPED STEPS (its start, M12.o1); the clock was set by the bot at its start; 0 of 11 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":2} |  | 4390 |
