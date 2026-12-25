Story run: missions 12 to 12, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 177 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: char.teddy_arce took his own head late (0 ms round); Failed to load resource: the server responded with a status of 404 (Not Found) | 4414 |
| 494 | M12 lunch_counter begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-15 10:05; waypoint on the map; to its start: WALKED 786 m in 190 game s; available, act 2, 1974-07-15; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,11,6,7 | warn [mission] unresolved place here | 6108 |
| 624 | M12.o1 enter_interior: Herald Square store, lunch counter | PASS | to interior.herald_lunch_counter: WALKED in 357 m in 82 game s; in by the door ("Go in"); HUD "Take a stool, Mercy's. Wait for 12:30" [85 game s] |  | 6125 |
| 658 | M12.o1b wait: Take a stool, Mercy's. Wait for 12:30 | PASS | HUD "Talk to the woman at the counter" [1 game s] |  | 5971 |
| 962 | M12.o2 cutscene: m12_lunch_counter | PASS | watched to the end, 7 of 7 shots photographed, 67 s long |  | 6374 |
| 973 | M12.o2 dialogue: Talk to the woman at the counter | PASS | HUD "Talk to the woman at the counter"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 7 m; played as a cutscene |  | 6464 |
| 1047 | M12.o3b dialogue: Watch Teddy from two stools down | PASS | nobody to see; room shop (interior.herald_lunch_counter): 88 m2, 14 places, 0 m above the street;  [3 game s] |  | 6271 |
| 1144 | M12.o4 photo: Photograph who Teddy's talking to | PASS | WALKED in 0 m in 0 game s; already in it; (7 m short after 60 game s) in the picture: [["char.ruth_calloway","x 757 y 339, 5 m"],["char.teddy_arce","x 831 y 344, 5 m"]]; char.ruth_calloway with char.teddy_arce: photographed with E [66 game s] |  | 6177 |
| 1670 | M12.o5 follow: Follow her to her car, Fifth Ave | PASS | out to the street; tail: he is there, 24 m; up to 24 m off after 0 game s; WALKED behind him with W: 460 m in 440 game s, nearest 0.9 m; FOLLOWED to the end without a jump;  [451 game s] |  | 6299 |
| 1716 | M12.o5b combat: Get the two men off Calloway | PASS | 2 of them, melee; FOUGHT with fists: 6 blows, guard up 6 times in 8 game s, health 49;  [9 game s] |  | 6175 |
| 1950 | M12.o6 dialogue: Ask Calloway what she wants with him | PASS | the scene waited; walked up from 5 m; char.ruth_calloway 2 m;  [14 game s] |  | 6409 |
| 1966 | M12 lunch_counter ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 6444 |
