| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | FAIL | 7 | 100/100 | 2681 | backend webgpu | 31 console/page errors: console: THREE.THREE.WebGPURenderer: WebGPU Device Lost:

Message: A valid external Instance reference no longer exists.
Reason: unknown (engine) |
| 2 | intro scene | FAIL | 15 | 17/100 | 2937 | New game clicked | 3D view black (luminance 0, webgpu) (engine) |
| 3 | in play | FAIL | 20 | 33/100 | 3086 | pointer lock true | 3D view black (luminance 10.6, webgpu) (engine) |
| 4 | first minute: not wanted | FAIL | 43 | 100/100 | 3540 | phase none, nothing on the air; reports none; visible nothing at 84°F | char.carl_mayhew is 5.1 m away but out of frame (engine); 3D view black (luminance 11.3, webgpu) (engine) |
| 5 | new game: M1 can start | FAIL | 45 | 100/100 | 3614 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:19 | char.carl_mayhew is 4.2 m away at the escort (engine); 3D view black (luminance 11.3, webgpu) (engine) |
| 6 | M1.1.leg2/5 escort: Walk up Broadway with Mayhew | FAIL | 180 | 100/100 | 4253 | reached in 131 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 7 | M1.1.leg3/5 escort: Walk up Broadway with Mayhew | FAIL | 282 | 100/100 | 3910 | reached in 97 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 8 | M1.1.leg4/5 escort: Walk up Broadway with Mayhew | FAIL | 376 | 100/100 | 3644 | reached in 90 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 9 | M1.1.leg5/5 escort: Walk up Broadway with Mayhew | FAIL | 424 | 100/100 | 3113 | reached in 43 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 10 | M1.2 dialogue: Hear him out, Broadway & 31st | FAIL | 476 | 100/100 | 3149 | dialogue 48 s | 3D view black (luminance 10.6, webgpu) (engine) |
| 11 | M1.3 enter_interior: Get to the Corwin, W 31st St | FAIL | 698 | 17/67 | 3236 | to door interior.corwin_lobby (reached); context on approach door@0.5m; used door | the lead isn't fully in frame (head true, feet false; camera pitch -3°) (engine); 3D view black (luminance 10.6, webgpu) (engine) |
| 12 | M1.4 dialogue: Talk to Mrs. Pruitt in the lobby | FAIL | 730 | 17/50 | 3096 | dialogue 30 s | the lead isn't fully in frame (head true, feet false; camera pitch -3°) (engine); 3D view black (luminance 10.6, webgpu) (engine) |
| 13 | M1.5 wait: Use the desk to wait for 11 p.m. | FAIL | 733 | 17/17 | 3126 |  | the lead isn't fully in frame (head true, feet false; camera pitch -3°) (engine); 3D view black (luminance 10.8, webgpu) (engine) |
| 14 | M1.6 combat: Stop the stick-up at the desk | FAIL | 751 | 100/100 | 3161 | hostiles down; fight {"swings":2,"shots":0,"minDist":0.52,"hostiles0":1,"hpStart":[80],"hpEnd":[],"myHp":14,"lastDist":0.52,"y":null} | 3D view black (luminance 11.7, webgpu) (engine) |
| 15 | M1.8 dialogue: Back behind the desk | FAIL | 762 | 100/100 | 3209 | dialogue 7 s | 3D view black (luminance 10.4, webgpu) (engine) |
| 16 | next main mission | FAIL | 764 | 100/100 | 3221 | none available: 1:mission.dusk_on_broadway:done, 3:mission.hack:locked, 2:mission.night_desk:locked | 3D view black (luminance 10.4, webgpu) (engine) |
| 17 | end | FAIL | 765 | 100/100 | 3182 | hour capped at 40 min; ran 12.7 min | 3D view black (luminance 10.4, webgpu) (engine) |
