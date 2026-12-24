| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | FAIL | 7 | 100/100 | 2645 | backend webgpu | 31 console/page errors: console: THREE.THREE.WebGPURenderer: WebGPU Device Lost:

Message: A valid external Instance reference no longer exists.
Reason: unknown (engine) |
| 2 | intro scene | FAIL | 14 | 17/100 | 2869 | New game clicked | 3D view black (luminance 5.9, webgpu) (engine) |
| 3 | in play | FAIL | 18 | 33/100 | 3144 | pointer lock true | 3D view black (luminance 10.6, webgpu) (engine) |
| 4 | first minute: not wanted | FAIL | 41 | 100/100 | 3441 | phase none, nothing on the air; reports none; visible nothing at 84°F | char.carl_mayhew is 4.9 m away but out of frame (engine); 3D view black (luminance 10.6, webgpu) (engine) |
| 5 | new game: M1 can start | FAIL | 43 | 100/100 | 3418 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:19 | 3D view black (luminance 10.6, webgpu) (engine) |
| 6 | M1.0 dialogue: Meet Mayhew at the Flatiron | FAIL | 50 | 100/100 | 3519 | dialogue 3 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 7 | M1.1.leg2/5 escort: Walk up Broadway with Mayhew | FAIL | 166 | 100/100 | 4297 | reached in 112 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 8 | M1.1.leg3/5 escort: Walk up Broadway with Mayhew | FAIL | 258 | 100/100 | 3989 | reached in 88 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 9 | M1.1.leg4/5 escort: Walk up Broadway with Mayhew | FAIL | 352 | 100/100 | 3564 | reached in 91 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 10 | M1.1.leg5/5 escort: Walk up Broadway with Mayhew | FAIL | 418 | 100/100 | 3297 | reached in 62 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 11 | M1.2 dialogue: Hear him out, Broadway & 31st | FAIL | 466 | 100/100 | 3166 | dialogue 45 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 12 | mission.dusk_on_broadway door blocked | FAIL | 610 | 17/100 | 3198 | to door interior.corwin_lobby (reached); context on approach door@1.3m; used door; inside volume: null; walked into the doorway and stopped short | 3D view black (luminance 10.6, webgpu) (engine) |
| 13 | M1.3 enter_interior: Get to the Corwin, W 31st St | FAIL | 617 | 17/50 | 3125 | to door interior.corwin_lobby (reached); context on approach door@1.3m; used door; inside volume: null; still not inside after debug placement; not inside; objective did not advance | the lead isn't fully in frame (head false, feet false; camera pitch -9°) (engine); 3D view black (luminance 10.6, webgpu) (engine) |
| 14 | mission.dusk_on_broadway door blocked | FAIL | 634 | 17/50 | 3205 | to door interior.corwin_lobby (reached); context on approach door@1.0m; used door; inside volume: null; walked into the doorway and stopped short | the lead isn't fully in frame (head false, feet false; camera pitch -9°) (engine); 3D view black (luminance 10.6, webgpu) (engine) |
| 15 | M1.3 enter_interior: Get to the Corwin, W 31st St | FAIL | 641 | 17/100 | 3217 | to door interior.corwin_lobby (reached); context on approach door@1.0m; used door; inside volume: null; still not inside after debug placement; not inside; objective did not advance | 3D view black (luminance 10.9, webgpu) (engine) |
| 16 | M1.3 skipped by debug | FAIL | 641 | 17/33 | 3211 | objective failed twice; missions.begin(def, 4) (bot fallback, not a player action): moved on | 3D view black (luminance 10.9, webgpu) (engine) |
| 17 | M1.4 dialogue: Talk to Mrs. Pruitt in the lobby | PASS | 676 | 17/50 | 3129 | dialogue 32 s |  |
| 18 | M1.5 wait: Use the desk to wait for 11 p.m. | FAIL | 679 | 17/17 | 3148 |  | 3D view black (luminance 11, webgpu) (engine) |
| 19 | M1.6 combat: Stop the stick-up at the desk | FAIL | 836 | 100/100 | 3331 | fight timed out; objective did not advance | 3D view black (luminance 10.6, webgpu) (engine) |
| 20 | M1.6 combat: Stop the stick-up at the desk | FAIL | 992 | 100/100 | 3258 | fight timed out; objective did not advance | 3D view black (luminance 11.3, webgpu) (engine) |
| 21 | M1.6 skipped by debug | FAIL | 993 | 100/100 | 3260 | objective failed twice; missions.begin(def, 7) (bot fallback, not a player action): moved on | 3D view black (luminance 11.2, webgpu) (engine) |
| 22 | M1.7 chase: Stop Mr. Lefkowitz, or let him call | FAIL | 1001 | 100/100 | 3286 | no target: waited | 3D view black (luminance 10.6, webgpu) (engine) |
| 23 | M1.8 dialogue: Back behind the desk | FAIL | 1012 | 100/100 | 3335 | dialogue 7 s | 3D view black (luminance 9.9, webgpu) (engine) |
| 24 | next main mission | FAIL | 1014 | 100/100 | 3285 | none available: 1:mission.dusk_on_broadway:done, 3:mission.hack:locked, 2:mission.night_desk:locked | 3D view black (luminance 9.9, webgpu) (engine) |
| 25 | end | FAIL | 1015 | 100/100 | 3287 | hour capped at 60 min; ran 16.9 min | 3D view black (luminance 9.9, webgpu) (engine) |
