| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 17 | 100/100 | 1778 | backend webgl2 |  |
| 2 | intro scene | FAIL | 32 | 100/100 | 2048 | New game clicked | 3D view black (luminance 0, webgl) (engine) |
| 3 | in play | PASS | 47 | 100/100 | 2287 | pointer lock true |  |
| 4 | first minute: not wanted | PASS | 70 | 100/100 | 2489 | phase none, nothing on the air; reports none; visible nothing at 84°F |  |
| 5 | new game: M1 can start | PASS | 76 | 100/100 | 2490 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:17 |  |
| 6 | M1.1.leg2/5 escort: Walk up Broadway with Mayhew | PASS | 311 | 100/100 | 3391 | reached in 228 s |  |
| 7 | M1.1.leg3/5 escort: Walk up Broadway with Mayhew | PASS | 449 | 100/100 | 3462 | reached in 132 s |  |
| 8 | M1.1.leg4/5 escort: Walk up Broadway with Mayhew | PASS | 601 | 100/100 | 3515 | reached in 145 s |  |
| 9 | M1.1.leg5/5 escort: Walk up Broadway with Mayhew | PASS | 686 | 100/100 | 3525 | reached in 79 s |  |
| 10 | M1.2 dialogue: Hear him out, Broadway & 31st | PASS | 742 | 100/100 | 3547 | dialogue 50 s |  |
| 11 | mission.dusk_on_broadway door blocked | FAIL | 886 | 100/100 | 3526 | to door interior.corwin_lobby (reached); context on approach door@0.5m; used door; inside volume: null; interiors {"live":16,"refLive":true,"at2m":"interior.corwin_lobby","liveIds":["b3979u0","b3979u1","b3978","b1385u4","b1385u3","b3978u1"]}; walked into the doorway and stopped short | the lead isn't fully in frame (head true, feet false; camera pitch -3°) (engine) |
| 12 | M1.3 enter_interior: Get to the Corwin, W 31st St | FAIL | 893 | 100/100 | 3555 | to door interior.corwin_lobby (reached); context on approach door@0.5m; used door; inside volume: null; interiors {"live":16,"refLive":true,"at2m":"interior.corwin_lobby","liveIds":["b3979u0","b3979u1","b3978","b1385u4","b1385u3","b3978u1"]}; placed 1 m inside by debug (bot fallback) | the lead isn't fully in frame (head false, feet false; camera pitch -3°) (engine) |
| 13 | M1.4 dialogue: Talk to Mrs. Pruitt in the lobby | FAIL | 931 | 100/100 | 3638 | dialogue 29 s | the lead isn't fully in frame (head false, feet false; camera pitch -3°) (engine) |
| 14 | M1.5 wait: Use the desk to wait for 11 p.m. | FAIL | 949 | 100/100 | 3499 |  | the lead isn't fully in frame (head false, feet false; camera pitch -3°) (engine) |
| 15 | M1.6 combat: Stop the stick-up at the desk | FAIL | 1106 | 100/100 | 3695 | fight timed out; fight {"swings":0,"shots":0,"minDist":2.99,"hostiles0":1,"hpStart":[80],"hpEnd":[80],"myHp":93,"lastDist":32,"y":0.04}; objective did not advance |  |
| 16 | M1.6 combat: Stop the stick-up at the desk | FAIL | 1266 | 100/100 | 3586 | fight timed out; fight {"swings":0,"shots":0,"minDist":38.94,"hostiles0":1,"hpStart":[80],"hpEnd":[80],"myHp":93,"lastDist":64.98,"y":-0.01}; objective did not advance |  |
| 17 | M1.6 skipped by debug | FAIL | 1269 | 100/100 | 3616 | objective failed twice; missions.begin(def, 7) (bot fallback, not a player action): moved on |  |
| 18 | M1.7 chase: Stop Mr. Lefkowitz, or let him call | FAIL | 1278 | 100/100 | 3622 | no target: waited; objective did not advance |  |
| 19 | M1.8 dialogue: Back behind the desk | PASS | 1303 | 100/100 | 3583 | dialogue 8 s |  |
| 20 | sleep to the next window (?) | FAIL | 1307 | 100/100 | 3709 | mission.night_desk needs 21:00–23:30 from 1974-06-22; now 1974-06-21 23:37; not inside an interior (no bed to find) |  |
| 21 | next main mission | FAIL | 1309 | 100/100 | 3739 | none available: 1:mission.dusk_on_broadway:done, 3:mission.hack:locked, 2:mission.night_desk:locked |  |
| 22 | end | PASS | 1311 | 100/100 | 3751 | hour capped at 75 min; ran 21.8 min |  |

Diagnostics (each minute, 21 samples, diag.jsonl): JS heap 631 → 853 MB (max 853); browser RSS max 3628 MB; fps min 0.9; longest main-thread task 5375 ms; long-task time max 60401 ms/min; geometries 810, textures 48; unanswered samples 0.
