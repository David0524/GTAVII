Story run: missions 11 to 11, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 170 | New Game to play | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found); warn characters: cine spawn of npc.park_sleeper:0 before preloadCine resolved: Low detail | 3854 |
| 184 | M11 play as delphine_moore | PASS | as the lead picker does |  | 3655 |
| 700 | M11 tax_day begins | PASS | CLOCK set by the bot, 1974-06-21 20:16 to 1974-07-10 12:05; waypoint on the map; to its start: WALKED 1913 m in 435 game s; rita_haines stands 14.5 m off; into arden_lobby; in by the door ("Go in"); WALKED up to him, 6 m; context talk; available, act 2, 1974-07-10; NOT played before it, closed with their pay, things and flags: 8,5,1,10,3,9,2,4,6,7 | warn [mission] unresolved place here; warn [mission] unresolved place interior.penn_ind_platform | 4499 |
| 725 | M11.o5 started here | PASS | JUMPED: BOT_AT, not a played mission |  | 4105 |
| 777 | M11.o5 dialogue: Talk to Bauer at the arcade door | PASS | char.ray_bauer 1.2 m;  [9 game s] |  | 4516 |
| 879 | M11.o6 deliver: Carry the club's money to the Arden | PASS | to interior.arden_back_stairs: WALKED in 319 m in 77 game s; in by the door ("Go in"); HUD "Hide it with Marcus" [81 game s]; HIT by taxi at 3.2 m/s, its own 0, at -905.4,-1306.9, he -902.5,-1306.5, stops held 0 |  | 4338 |
| 946 | M11.o7 dialogue: Hide it with Marcus | PASS | spoken to on the way there; HUD "Hide it with Marcus"; WALKED in 0 m in 0 game s; already in it; char.marcus_teague 0.7 m; room arden_trunk_room (interior.arden_back_stairs): 14 m2, 3 places, 0 m above the street;  [15 game s] |  | 4480 |
| 952 | M11 tax_day ends | PASS | PLAYED WITH 1 SKIPPED STEPS (M11.o5); the clock was set by the bot at its start; 0 of 15 lines with somebody in the wrong place; before anyone has looked at the pictures; {"status":"done","act":2} |  | 4567 |
