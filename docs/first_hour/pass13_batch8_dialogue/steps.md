| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 24 | 100/100 | 1744 | backend webgl2 |  |
| 2 | intro scene | PASS | 36 | 100/100 | 1906 | New game clicked |  |
| 3 | in play | PASS | 47 | 100/100 | 2231 | pointer lock true |  |
| 4 | first minute: not wanted | PASS | 70 | 100/100 | 2018 | phase none, nothing on the air; reports none; visible nothing at 84°F |  |
| 5 | new game: M1 can start | PASS | 75 | 100/100 | 2014 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:18 |  |
| 6 | M1.1.leg2/5 escort: Walk up Broadway with Mayhew | PASS | 283 | 100/100 | 2411 | reached in 200 s |  |
| 7 | M1.1.leg3/5 escort: Walk up Broadway with Mayhew | PASS | 411 | 100/100 | 2451 | reached in 120 s |  |
| 8 | M1.1.leg4/5 escort: Walk up Broadway with Mayhew | PASS | 540 | 100/100 | 2537 | reached in 121 s |  |
| 9 | M1.1.leg5/5 escort: Walk up Broadway with Mayhew | PASS | 613 | 100/100 | 2565 | reached in 65 s |  |
| 10 | M1.2 dialogue: Hear him out, Broadway & 31st | PASS | 664 | 100/100 | 2536 | dialogue 46 s |  |
| 11 | M1.3 enter_interior: Get to the Corwin, W 31st St | FAIL | 786 | 100/100 | 2594 | to door interior.corwin_lobby (reached); context on approach door@0.5m; used door | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 12 | M1.4 dialogue: Talk to Mrs. Pruitt in the lobby | FAIL | 818 | 100/100 | 2574 | dialogue 25 s | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 13 | M1.5 wait: Use the desk to wait for 11 p.m. | FAIL | 825 | 100/100 | 2518 |  | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 14 | M1.6 combat: Stop the stick-up at the desk | FAIL | 840 | 100/100 | 2560 | hostiles down; fight {"swings":1,"shots":0,"minDist":1.6,"hostiles0":1,"hpStart":[80],"hpEnd":[],"myHp":97,"lastDist":1.6,"y":null} | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 15 | M1.7 chase: Stop Mr. Lefkowitz, or let him call | FAIL | 850 | 100/100 | 2554 | no target: waited | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 16 | sleep to the next window (21:00) | FAIL | 974 | 17/100 | 2544 | mission.night_desk needs 21:00–23:30 from 1974-06-22; now 1974-06-21 23:05; 1 bed(s) in interior.corwin_lobby; elevator interior.corwin_lobby:elevator: 'Take the elevator' → 9 (y 0.8 → 37.1); at the bed: 0.8m:-(not home) 0.3m:-(not home) 0.2m:-(not home) 0.2m:-(not home) 0.2m:-(not home) 0.2m:-(not home) 0.2m:-(not home) 0.2m:-(not home) 0.2m:-(not home) 0.2m:-(not home); walked to the bed (reached); 'Sleep' offered at Teddy's bed (save / sleep) (placed by debug after the ride failed); menu set to 9:00 PM; night 1: → 1974-06-22 21:01, mission.night_desk available | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 17 | M2 start: Night Desk | FAIL | 1229 | 100/100 | 2764 | walked to start (12 m short); skipped by teleport; did not begin at its marker: {"status":"available","hostPlayer":[-290,-675],"body":[-290,-675],"at":[-290,-675]} | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 18 | M2 begun by debug | FAIL | 1235 | 100/100 | 2774 | missions.begin (bot fallback, not a player action) | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 19 | M2.0 dialogue: Read the notice on the mailboxes | FAIL | 1272 | 100/100 | 2789 | dialogue 31 s | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 20 | M2.1 dialogue: Meet the 'new management' | FAIL | 1316 | 100/100 | 2677 | dialogue 40 s | the lead isn't fully in frame (head false, feet false; camera pitch -23°) (engine) |
| 21 | mission.night_desk door blocked | FAIL | 1676 | 100/100 | 2727 | to door b1385u7 (6 m short); context on approach -@6.0m -@5.9m -@5.9m -@5.9m -@5.9m -@5.9m -@5.9m -@5.9m; used null; inside volume: null; interiors {"live":21,"refLive":false,"at2m":null,"liveIds":["b3979u0","b3979u1","b3978","b1385u4","b1385u3","b3978u1"]}; walked into the doorway and stopped short |  |
| 22 | M2.2 enter_interior: Check on Mr. Hollis, 11th floor | FAIL | 1686 | 100/100 | 2724 | to door b1385u7 (6 m short); context on approach -@6.0m -@5.9m -@5.9m -@5.9m -@5.9m -@5.9m -@5.9m -@5.9m; used null; inside volume: null; interiors {"live":21,"refLive":false,"at2m":null,"liveIds":["b3979u0","b3979u1","b3978","b1385u4","b1385u3","b3978u1"]}; still not inside after debug placement; not inside; objective did not advance | the lead isn't fully in frame (head true, feet false; camera pitch -23°) (engine) |
| 23 | mission.night_desk door blocked | FAIL | 1761 | 100/100 | 2747 | to door b1385u7 (reached); context on approach door@1.6m; used door; inside volume: null; interiors {"live":21,"refLive":false,"at2m":"b2295u1","liveIds":["b3979u1","b3978","b1385u4","b1385u3","b3978u1","interior.corwin_lobby"]}; walked into the doorway and stopped short |  |
| 24 | M2.2 enter_interior: Check on Mr. Hollis, 11th floor | FAIL | 1772 | 100/100 | 2750 | to door b1385u7 (reached); context on approach door@1.6m; used door; inside volume: null; interiors {"live":21,"refLive":false,"at2m":"b2295u1","liveIds":["b3979u1","b3978","b1385u4","b1385u3","b3978u1","interior.corwin_lobby"]}; still not inside after debug placement; not inside; objective did not advance | the lead isn't fully in frame (head false, feet false; camera pitch -29°) (engine) |
| 25 | M2.2 skipped by debug | FAIL | 1774 | 100/100 | 2768 | objective failed twice; missions.begin(def, 3) (bot fallback, not a player action): moved on | the lead isn't fully in frame (head false, feet false; camera pitch -29°) (engine) |
| 26 | M2.3 dialogue: Talk to Mr. Hollis, room 1112 | FAIL | 1808 | 100/100 | 2744 | dialogue 28 s | the lead isn't fully in frame (head false, feet false; camera pitch -29°) (engine) |
| 27 | M2.4 combat: Throw Prentiss's 'movers' off eleven | FAIL | 1831 | 17/100 | 2731 | hostiles down; fight {"swings":1,"shots":0,"minDist":1.14,"hostiles0":2,"hpStart":[110,110],"hpEnd":[],"myHp":60,"lastDist":1.14,"y":null} | the lead has no rendered body near the player (characters) |
| 28 | next main mission | FAIL | 1831 | 17/17 | 2731 | none available: 1:mission.dusk_on_broadway:done, 3:mission.hack:locked, 2:mission.night_desk:locked | the lead has no rendered body near the player (characters) |
| 29 | end | FAIL | 1831 | 17/17 | 2730 | hour capped at 70 min; ran 30.5 min | the lead has no rendered body near the player (characters) |
| 30 | dialogue capture | PASS | 1831 | —/— | — | 62 lines in lines.jsonl, 62 engine endings, over 5 dialogue steps |  |

Dialogue (lines.jsonl): 62 lines, 62 voiced; held over 1 s past the clip's end: 2 (dlg.m01_prow/l2 +1.2 s, dlg.m01_walk_b/l5 +1.1 s); never ended: 0; overlapping a horn: 11 (dlg.m01_walk_c/l5, dlg.m01_offer/l4, dlg.m01_offer/l5, dlg.m01_offer/l_hard, dlg.m01_offer/l_hard2); horns heard: 107.

Line endings (engine __T74.lines): 62 lines, cap 30, voice 32

Diagnostics (each minute, 30 samples, diag.jsonl): JS heap 300 → 464 MB (max 464); browser RSS max 2776 MB; fps min 1.7; longest main-thread task 4512 ms; long-task time max 59904 ms/min; geometries 896, textures 47; unanswered samples 0.
