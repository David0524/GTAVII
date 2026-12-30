Story run: missions 12 to 12, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 79 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3010 |
| 274 | M12 lunch_counter begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-15 10:05; waypoint on the map; to its start: WALKED 763 m in 175 game s; available, act 2, 1974-07-15; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,11,6,7 | warn [mission] unresolved place here | 3810 |
| 381 | M12.o1 enter_interior: Herald Square store, lunch counter | PASS | to interior.herald_lunch_counter: WALKED in 356 m in 85 game s; in by the door ("Go in"); HUD "Take a stool, Mercy's. Wait for 12:30" [89 game s] |  | 3804 |
| 397 | M12.o1b wait: Take a stool, Mercy's. Wait for 12:30 | PASS | HUD "Talk to the woman at the counter" [1 game s] |  | 3836 |
| 499 | M12.o2 cutscene: m12_lunch_counter | PASS | watched to the end, 7 of 7 shots photographed, 67 s long |  | 3893 |
| 501 | M12.o2 dialogue: Talk to the woman at the counter | PASS | HUD "Talk to the woman at the counter"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 8 m; played as a cutscene |  | 3906 |
| 518 | M12.o3 switch_to: Switch to Delphine | PASS | char.delphine_moore → char.delphine_moore by itself in 2 s, at -284,-890 [1 game s] |  | 4009 |
| 523 | M12.o3b dialogue: Watch Teddy from two stools down | PASS | heard, over by itself |  | 3665 |
| 607 | M12.o4 photo: Photograph who Teddy's talking to | PASS | WALKED in 0 m in 0 game s; already in it; (6 m short after 60 game s) in the picture: [["char.ruth_calloway","x 338 y 331, 5 m"],["char.teddy_arce","x 411 y 328, 6 m"]]; char.ruth_calloway with char.teddy_arce: photographed with E [66 game s] |  | 3648 |
| 701 | M12.o5 QUIT and Continue | PASS | Continue "ContinueW 34th St & 6th Ave — Mon Jul 15, 1:09 PM"; before {"mission":"mission.lunch_counter","step":"o5","at":[-280,-883],"inCar":false,"indoors":true,"clock":"1974-07-15 13:15","money":267500}; after {"mission":"mission.lunch_counter","step":"o5","at":[-280,-883],"inCar":false,"indoors":true,"clock":"1974-07-15 13:10","money":267500} | Failed to load resource: the server responded with a status of 404 (Not Found) | 3087 |
| 1125 | M12.o5 follow: Follow her to her car, Fifth Ave | PASS | out to the street; tail: he is there, 21 m; up to 21 m off after 0 game s; WALKED behind him with W: 448 m in 408 game s, nearest 1.2 m; FOLLOWED to the end without a jump;  [419 game s] |  | 3215 |
| 1144 | M12.o5b combat: Get the two men off Calloway | PASS | 2 of them, melee; FOUGHT with fists: 15 blows in 6 game s, health 68;  [7 game s] |  | 3134 |
| 1182 | M12.o6 dialogue: Ask Calloway what she wants with him | PASS | the scene waited; walked up from 4 m; char.ruth_calloway 2.8 m;  [24 game s] |  | 2864 |
| 1187 | M12 lunch_counter ends | PASS | PLAYED; the clock was set by the bot at its start; before anyone has looked at the pictures; {"status":"done","act":2} |  | 2940 |
