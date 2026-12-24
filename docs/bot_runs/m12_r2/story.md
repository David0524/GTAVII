Story run: missions 12 to 12, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 153 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 2571 |
| 365 | M12 lunch_counter begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-15 10:05; waypoint on the map; to its start: WALKED 792 m in 186 game s; available, act 2, 1974-07-15; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,11,6,7 | warn [mission] unresolved place here | 3559 |
| 457 | M12.o1 enter_interior: Herald Square store, lunch counter | PASS | to interior.herald_lunch_counter: WALKED in 357 m in 79 game s; in by the door ("Go in"); HUD "Take a stool, Mercy's. Wait for 12:30" [82 game s] |  | 3416 |
| 469 | M12.o1b wait: Take a stool, Mercy's. Wait for 12:30 | PASS | HUD "Talk to the woman at the counter" [1 game s] |  | 3469 |
| 557 | M12.o2 cutscene: m12_lunch_counter | PASS | watched to the end, 7 of 7 shots photographed, 57 s long |  | 3543 |
| 559 | M12.o2 dialogue: Talk to the woman at the counter | PASS | HUD "Talk to the woman at the counter"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 8 m; played as a cutscene |  | 3547 |
| 576 | M12.o3 switch_to: Switch to Delphine | PASS | char.delphine_moore → char.delphine_moore by itself in 2 s, at -284,-890 [1 game s] |  | 3537 |
| 580 | M12.o3b dialogue: Watch Teddy from two stools down | FAIL | OVER BEFORE HE COULD PLAY IT |  | 3568 |
| 663 | M12.o4 photo: Photograph who Teddy's talking to | PASS | WALKED in 0 m in 0 game s; already in it; (6 m short after 60 game s) in the picture: [["char.ruth_calloway","x 300 y 334, 5 m"],["char.teddy_arce","x 376 y 330, 6 m"]]; in the picture: [["char.ruth_calloway","x 400 y 328, 5 m"],["char.teddy_arce","x 467 y 326, 6 m"]]; char.ruth_calloway with char.teddy_arce: photographed with E [70 game s] |  | 3451 |
| 861 | M12.o5 follow: Follow her to her car, Fifth Ave | FAIL | out to the street; tail: he is there, 21 m; up to 21 m off after 0 game s; WALKED behind him with W: 237 m in 184 game s, nearest 10.9 m; he GOT AWAY or saw it;  [194 game s] |  | 3176 |
| 863 | M12 failed at o5 | FAIL | card ""; retried |  | 3175 |
| 880 | M12 Retry on the card | PASS | Enter on the fail card; now {"job":"mission.lunch_counter","step":"o5","at":[-280,2,-883],"inCar":false,"clock":"1974-07-15 13:11","money":267500,"car":null} |  | 3281 |
| 1262 | M12.o5 follow: Follow her to her car, Fifth Ave | PASS | out to the street; tail: he is there, 29 m; up to 29 m off after 0 game s; WALKED behind him with W: 452 m in 361 game s, nearest 2.4 m; FOLLOWED to the end without a jump;  [371 game s] |  | 3539 |
| 1278 | M12.o5b combat: Get the two men off Calloway | PASS | 2 of them, melee; FOUGHT with fists: 8 blows in 4 game s, health 37;  [7 game s] |  | 3530 |
| 1308 | M12.o6 dialogue: Ask Calloway what she wants with him | PASS | char.ruth_calloway 2.3 m;  [20 game s] |  | 3298 |
| 1312 | M12 lunch_counter ends | PASS | PLAYED; steps with a fault: M12.o3b dialogue:, M12.o5 follow:, M12 failed; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3338 |
