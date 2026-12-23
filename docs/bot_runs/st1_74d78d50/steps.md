seed=1974 build=74d78d50 step=real seedHonoured=yes scenario=drive

renderer: webgl alive for the whole run
| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 56 | 100/100 | 1472 | backend webgl2; contextLost null |  |
| 2 | intro scene | PASS | 155 | 100/100 | 2077 | menu New game clicked; card held 48 s wall (budget 600); castReady ready; opening yes; screen cutscene; quality low; marks ui:title @4.0s, new-game @66.9s, castReady:factory @66.9s, castReady:cast-heads @66.9s, castReady:crowd @66.9s, castReady:cast-prebuilt @69.2s, castReady:lead-built @77.9s, castReady:lead-drawn @79.8s, warm-arrival start (exteriors, propkits, gunplay-fx, vehicles, characters, interiors) @79.8s, castReady:warm-capped at 12 s (arrival 22/279 classes) @92.1s, castReady:ready @92.1s, cutscene @102.9s, ui:cutscene @102.9s |  |
| 3 | in play | PASS | 180 | 100/100 | 2709 | pointer lock true; load [["main",593.7000000011176],["renderer",667.6000000014901],["physics+terrain",858.4000000003725],["manifest",1096.6000000014901],["pbr ground",2144.800000000745],["exteriors road dressing: 3974 tris, 2 draws, 257 ms in the worker",2336.4000000003725],["streets+lights",3119.5],["prop kits: 9 types, 24 draws, 1937 tris per set",3206.9000000003725],["gameplay-imported",3511.300000000745],["ui:title",3976.7000000011176],["first-frame",4964.10000000149],["exteriors hero wu186: LOD2, 746 tris, 15 draws, 15 ms in the worker",6520.200000001118],["exteriors hero f200: LOD2, 5354 tris, 13 draws, 33 ms i |  |
| 4 | drive scenario: date and hour rigged for M3 | PASS | 225 | 100/100 | 3026 | {"ok":true,"ref":"loc.penn_hack_stand","at":[-605,-743],"date":"1974-06-24","status":"available"} (bot rig: clock only) |  |
| 5 | drive scenario: M3 begun by talking to Delroy | PASS | 377 | 100/100 | 3225 | Delroy placed at -605,-744; walked up (0.8 m); talk: talk; active mission.hack |  |
| 6 | first minute: not wanted | PASS | 396 | 100/100 | 3248 | phase none, nothing on the air; reports none; visible nothing at 84°F |  |
| 7 | M3.1 enter_vehicle: Get in Delroy's cab | PASS | 997 | 100/100 | 4074 | to the car (2.2 m short); wants vehicle_role.cab (bound car found) (role vehicle_role.cab); context car own 'Get in', gameplay cover: Take cover; in the car (F) |  |
| 8 | M3.2 BOT RIG: cab moved onto the avenue past the rank | PASS | 1043 | 100/100 | 4107 | bot rig, not a player action: {"ok":true,"from":[-613.1,-722.2],"to":[-605,-665],"y":-1.28} |  |
| 9 | M3.2 clean run: Fare: down Seventh to 23rd St | PASS | 1333 | 100/100 | 4203 | drove 251 m of 632 m in 26 game s; impacts and trace in the drive file |  |
| 10 | M3.2 BOT RIG: cab moved 30 m short of the target | PASS | 1379 | 100/100 | 4377 | bot rig, not a player action: {"ok":true,"from":[-606,-381.4],"to":[-602.3,-61.7],"toTarget":30,"heading":[0.01,1]} |  |
| 11 | M3.2 goto: Fare: down Seventh to 23rd St | PASS | 1489 | 100/100 | 4517 | reached in 475 s |  |
| 12 | M3.3 clean run: Beat a rival cab to Herald Square | FAIL | 1867 | 100/100 | 7838 | drove 0 m of 927 m in 23 game s; impacts and trace in the drive file |  |
| 13 | M3.3 BOT RIG: cab moved 30 m short of the target | PASS | 2044 | 100/100 | 4703 | bot rig, not a player action: {"ok":true,"from":[-328.8,-751.4],"to":[-328.4,-879.4],"toTarget":30,"heading":[0,-1]} |  |
| 14 | M3.3 chase: Beat a rival cab to Herald Square | PASS | 2156 | 100/100 | 4673 | reached in 630 s |  |
| 15 | M3.5 clean run: Fare: up Eighth to 42nd St | FAIL | 2493 | 100/100 | 4603 | drove 39 m of 837 m in 13 game s; impacts and trace in the drive file |  |
| 16 | M3.5 BOT RIG: cab moved 30 m short of the target | PASS | 2621 | 100/100 | 4748 | bot rig, not a player action: {"ok":true,"from":[-620,-1548.5],"to":[-852.2,-1548.3],"toTarget":30,"heading":[-1,0]} |  |
| 17 | M3.5 goto: Fare: up Eighth to 42nd St | PASS | 2704 | 100/100 | 4669 | reached in 527 s |  |
| 18 | M3.8 clean run: Bring the cab back to Penn Station | FAIL | 2997 | 100/100 | 4599 | drove 0 m of 852 m in 30 game s; impacts and trace in the drive file |  |
| 19 | M3.8 BOT RIG: cab repaired before the arrival | PASS | 3010 | 100/100 | 4588 | bot rig, not a player action: {"before":{"run":true,"dmg":0.57,"stage":"battered","temp":102,"battery":1},"fixed":true,"run":true} |  |
| 20 | M3.8 BOT RIG: cab moved 30 m short of the target | PASS | 3155 | 100/100 | 4872 | bot rig, not a player action: {"ok":true,"from":[-605.5,-944.7],"to":[-605.1,-773.5],"toTarget":30,"heading":[0,1]} |  |
| 21 | M3.8 goto: Bring the cab back to Penn Station | PASS | 3237 | 100/100 | 4722 | reached in 515 s |  |
| 22 | end | PASS | 3248 | 100/100 | 4749 | hour capped at 100 min; ran 53.9 min |  |
| 23 | dialogue capture | PASS | 3250 | —/— | — | 24 lines in lines.jsonl, 24 engine endings, over 0 dialogue steps |  |

Dialogue (lines.jsonl): 24 lines, 24 voiced; held over 1 s past the clip's end: 6 (dlg.m01_prow/l4 +2.3 s, dlg.m03_delroy/l4 +3.4 s, dlg.m03_delroy/l7 +1.2 s, dlg.m03_navarro/l1 +1.4 s, dlg.m03_navarro/l5 +1.2 s); never ended: 0; overlapping a horn: 0; horns sounded: 55 traffic + 0 forced/scripted, of 93 horn() calls; traffic horn onsets while a line is spoken (clip + 0.5 s, audio's hold window): 0 (target 0); while its subtitle is still up after the clip: 0; forced during a line: 0.

Dialogue branches (after each choice, only the chosen branch's lines): PASS (0 checked)

Line endings (engine __T74.lines): 24 lines, cap 4, voice 20

Diagnostics (each minute, 108 samples, diag.jsonl): JS heap 188 → 365 MB (max 521); browser RSS max 8117 MB; fps min 0.1; longest main-thread task 10068 ms; long-task time max 43368 ms/min; geometries 804, textures 163; unanswered samples 0.

NaN bounds caught (computeBoundingBox hook): 0

Context lost (engine a5fd66a9, __T74.contextLost): null

Mission witnesses (request 29): none enlisted

Falls over 2.5 m (250 ms samples): 1 — t2591.1 y 3.53→0.56 at (-620.03, -1548.47) in outside
