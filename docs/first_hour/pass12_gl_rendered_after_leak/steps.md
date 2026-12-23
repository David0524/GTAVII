| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 16 | 100/100 | 1783 | backend webgl2 |  |
| 2 | intro scene | FAIL | 28 | 100/100 | 2106 | New game clicked | 3D view black (luminance 0, webgl) (engine) |
| 3 | in play | PASS | 38 | 100/100 | 2125 | pointer lock true |  |
| 4 | first minute: not wanted | PASS | 57 | 100/100 | 2363 | phase none, nothing on the air; reports none; visible nothing at 84°F |  |
| 5 | new game: M1 can start | PASS | 60 | 100/100 | 2386 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:17 |  |
| 6 | M1.1.leg1/5 escort: Walk up Broadway with Mayhew | PASS | 74 | 100/100 | 2361 | reached in 6 s |  |
| 7 | M1.1.leg2/5 escort: Walk up Broadway with Mayhew | PASS | 285 | 100/100 | 2765 | reached in 205 s |  |
| 8 | M1.1.leg3/5 escort: Walk up Broadway with Mayhew | PASS | 418 | 100/100 | 2830 | reached in 127 s |  |
| 9 | M1.1.leg4/5 escort: Walk up Broadway with Mayhew | PASS | 563 | 100/100 | 3105 | reached in 138 s |  |
| 10 | M1.1.leg5/5 escort: Walk up Broadway with Mayhew | PASS | 637 | 100/100 | 3085 | reached in 68 s |  |
| 11 | M1.2 dialogue: Hear him out, Broadway & 31st | PASS | 693 | 100/100 | 3033 | dialogue 52 s |  |
| 12 | M1.3 enter_interior: Get to the Corwin, W 31st St | PASS | 808 | 100/100 | 3138 | to door interior.corwin_lobby (reached); context on approach door@0.8m; used door |  |
| 13 | M1.4 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | 840 | 100/100 | 3137 | dialogue 25 s |  |
| 14 | M1.5 wait: Use the desk to wait for 11 p.m. | PASS | 851 | 17/100 | 3067 |  |  |
| 15 | M1.6 combat: Stop the stick-up at the desk | FAIL | 1016 | 100/100 | 3150 | fight timed out; fight {"swings":20,"shots":0,"minDist":1.6,"hostiles0":1,"hpStart":[80],"hpEnd":[80],"myHp":93,"lastDist":1.6,"y":0}; objective did not advance |  |
| 16 | M1.6 combat: Stop the stick-up at the desk | FAIL | 1179 | 100/100 | 3274 | fight timed out; fight {"swings":15,"shots":0,"minDist":1.6,"hostiles0":1,"hpStart":[80],"hpEnd":[80],"myHp":93,"lastDist":1.6,"y":0}; objective did not advance |  |
| 17 | M1.6 skipped by debug | FAIL | 1182 | 100/100 | 3314 | objective failed twice; missions.begin(def, 7) (bot fallback, not a player action): moved on |  |
| 18 | M1.7 chase: Stop Mr. Lefkowitz, or let him call | FAIL | 1193 | 100/100 | 3305 | no target: waited; objective did not advance |  |
| 19 | M1.8 dialogue: Back behind the desk | PASS | 1209 | 100/100 | 3326 | dialogue 10 s |  |
| 20 | sleep to the next window (21:00) | FAIL | 1346 | 17/100 | 3259 | mission.night_desk needs 21:00–23:30 from 1974-06-22; now 1974-06-21 23:35; 1 bed(s) in interior.corwin_lobby; elevator interior.corwin_lobby:elevator: 'Take the elevator' → 9 (y 0.8 → 37.1); walked to the bed (reached); 'Sleep' offered at Teddy's bed (save / sleep) (placed by debug after the ride failed); menu set to 9:00 PM; slept: 1974-06-21 1430 → 1974-06-22 21:01; mission.night_desk active | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 21 | M2.0 dialogue: Read the notice on the mailboxes | FAIL | 1385 | 100/100 | 3273 | dialogue 35 s | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 22 | M2.1 dialogue: Meet the 'new management' | FAIL | 1436 | 100/100 | 3266 | dialogue 47 s | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 23 | M2.3 dialogue: Talk to Mr. Hollis, room 1112 | FAIL | 1466 | 100/100 | 3287 | dialogue 25 s | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 24 | M2.4 combat: Throw Prentiss's 'movers' off eleven | FAIL | 1627 | 100/100 | 3307 | fight timed out; fight {"swings":0,"shots":0,"minDist":6.26,"hostiles0":1,"hpStart":[80],"hpEnd":[80],"myHp":100,"lastDist":6.26,"y":-0.01}; objective did not advance |  |
| 25 | M2.4 combat: Throw Prentiss's 'movers' off eleven | FAIL | 1786 | 100/100 | 3325 | fight timed out; fight {"swings":0,"shots":0,"minDist":6.26,"hostiles0":1,"hpStart":[80],"hpEnd":[80],"myHp":100,"lastDist":6.26,"y":-0.01}; objective did not advance |  |
| 26 | M2.4 skipped by debug | FAIL | 1790 | 100/100 | 3355 | objective failed twice; missions.begin(def, 5) (bot fallback, not a player action): moved on |  |
| 27 | M2.5 dialogue: Check Mr. Hollis is all right | PASS | 1810 | 100/100 | 3336 | dialogue 14 s |  |
| 28 | mission.night_desk door blocked | FAIL | 2182 | 100/100 | 3309 | to door interior.corwin_lobby (4 m short); context on approach -@6.4m -@6.2m -@5.9m -@5.8m -@5.6m -@5.5m -@5.3m -@5.1m; used null; inside volume: null; interiors {"live":17,"refLive":true,"at2m":null,"liveIds":["b3979u0","b3979u1","b3978","b1385u4","b1385u3","interior.corwin_lobby"]}; walked into the doorway and stopped short |  |
| 29 | M2.6 enter_interior: Back to the desk, lobby | FAIL | 2193 | 100/100 | 3317 | to door interior.corwin_lobby (4 m short); context on approach -@6.4m -@6.2m -@5.9m -@5.8m -@5.6m -@5.5m -@5.3m -@5.1m; used null; inside volume: null; interiors {"live":17,"refLive":true,"at2m":null,"liveIds":["b3979u0","b3979u1","b3978","b1385u4","b1385u3","interior.corwin_lobby"]}; still not inside after debug placement; not inside; objective did not advance | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 30 | M2.6 enter_interior: Back to the desk, lobby | FAIL | 2271 | 100/100 | 3407 | to door interior.corwin_lobby (reached); context on approach door@1.2m; used door | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 31 | M2.7 dialogue: Answer the desk phone | FAIL | 2295 | 100/100 | 3374 | dialogue 19 s | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 32 | sleep to the next window (19:00) | FAIL | 2430 | 17/100 | 3280 | mission.hack needs 19:00–23:00 from 1974-06-24; now 1974-06-22 23:03; 1 bed(s) in interior.corwin_lobby; elevator interior.corwin_lobby:elevator: 'Take the elevator' → 9 (y 0.8 → 37.1); walked to the bed (reached); 'Sleep' offered at Teddy's bed (save / sleep) (placed by debug after the ride failed); menu set to 7:00 PM; slept: 1974-06-22 1399 → 1974-06-23 19:01; mission.hack locked | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 33 | next main mission | FAIL | 2432 | 100/100 | 3286 | none available: 1:mission.dusk_on_broadway:done, 3:mission.hack:locked, 2:mission.night_desk:done | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 34 | end | FAIL | 2433 | 100/100 | 3291 | hour capped at 75 min; ran 40.5 min | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |

Diagnostics (each minute, 40 samples, diag.jsonl): JS heap 631 → 803 MB (max 803); browser RSS max 3402 MB; fps min 1.3; longest main-thread task 4081 ms; long-task time max 60654 ms/min; geometries 878, textures 47; unanswered samples 0.
