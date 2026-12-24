seed=1974 build=01247ab1 step=real seedHonoured=yes scenario=drive

renderer: webgl alive for the whole run
| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 46 | 100/100 | 1933 | backend webgl2; contextLost null |  |
| 2 | intro scene | PASS | 133 | 100/100 | 2045 | menu New game clicked; card held 32 s wall (budget 600); castReady ready; opening yes; screen cutscene; quality low; marks ui:title @2.5s, new-game @60.7s, castReady:factory @60.7s, castReady:cast-heads @60.7s, castReady:crowd @60.7s, castReady:lead-built @62.7s, castReady:lead-drawn @62.7s, warm-arrival start (exteriors, propkits, gunplay-fx, vehicles, characters, interiors) @62.7s, castReady:cast-prebuilt @62.7s, castReady:warm-capped at 12 s (arrival 18/263 classes) @78.3s, castReady:ready @78.3s, cutscene @78.7s, ui:cutscene @78.7s |  |
| 3 | in play | PASS | 158 | 100/100 | 2690 | pointer lock true; load [["main",401.80000000074506],["renderer",434.70000000018626],["physics+terrain",511.1000000005588],["manifest",566.6000000005588],["pbr ground",1083.300000000745],["exteriors road dressing: 3974 tris, 2 draws, 181 ms in the worker",1230.800000000745],["streets+lights",1809.2000000001863],["prop kits: 9 types, 24 draws, 1937 tris per set",1891.4000000003725],["gameplay-imported",2072.800000000745],["ui:title",2462.800000000745],["first-frame",3249.2000000001863],["exteriors hero wu186: LOD2, 746 tris, 13 draws, 27 ms in the worker",4266.4000000003725],["exteriors hero f200: LOD2, 5354 tris, 11  |  |
| 4 | drive scenario: date and hour rigged for M3 | PASS | 181 | 100/100 | 3164 | {"ok":true,"ref":"loc.penn_hack_stand","at":[-605,-743],"date":"1974-06-24","status":"available"} (bot rig: clock only) |  |
| 5 | drive scenario: M3 begun by talking to Delroy | PASS | 315 | 100/100 | 3278 | Delroy placed at -605,-744; walked up (0.8 m); talk: talk; active mission.hack |  |
| 6 | first minute: not wanted | PASS | 334 | 100/100 | 3299 | phase none, nothing on the air; reports none; visible nothing at 84°F |  |
| 7 | M3.0 dialogue: Talk to Delroy, Penn Station cab line | PASS | 365 | 100/100 | 6541 | dialogue 1 s |  |
| 8 | M3.1 enter_vehicle: Get in Delroy's cab | PASS | 659 | 100/100 | 3545 | to the car (reached); wants vehicle_role.cab (bound car found) (role vehicle_role.cab); context car own 'Get in', gameplay cover: Take cover; in the car (F) |  |
| 9 | M3.2 BOT RIG: cab moved onto the avenue past the rank | PASS | 707 | 100/100 | 3489 | bot rig, not a player action: {"ok":true,"from":[-613.4,-722.2],"to":[-605,-665],"y":-1.28} |  |
| 10 | M3.2 clean run: Fare: down Seventh to 23rd St | PASS | 1002 | 100/100 | 3655 | drove 287 m of 631 m in 29 game s; impacts and trace in the drive file |  |
| 11 | M3.2 BOT RIG: cab moved 30 m short of the target | PASS | 1045 | 100/100 | 3696 | bot rig, not a player action: {"ok":true,"from":[-601.2,-346.4],"to":[-602.3,-61.7],"toTarget":30,"heading":[0.01,1]} |  |
| 12 | M3.2 goto: Fare: down Seventh to 23rd St | PASS | 1145 | 100/100 | 3650 | reached in 458 s |  |
| 13 | M3.3 clean run: Beat a rival cab to Herald Square | FAIL | 1477 | 100/100 | 6990 | drove 0 m of 932 m in 16 game s; impacts and trace in the drive file |  |
| 14 | M3.3 BOT RIG: cab moved 30 m short of the target | PASS | 1634 | 100/100 | 3800 | bot rig, not a player action: {"ok":true,"from":[-328.8,-751.8],"to":[-328.4,-879.4],"toTarget":30,"heading":[0,-1]} |  |
| 15 | M3.3 chase: Beat a rival cab to Herald Square | PASS | 1727 | 100/100 | 3690 | reached in 559 s |  |
| 16 | M3.5 clean run: Fare: up Eighth to 42nd St | PASS | 2077 | 100/100 | 7265 | drove 125 m of 839 m in 20 game s; impacts and trace in the drive file |  |
| 17 | M3.5 BOT RIG: cab moved 30 m short of the target | PASS | 2237 | 100/100 | 7150 | bot rig, not a player action: {"ok":true,"from":[-759.7,-1548.4],"to":[-852.2,-1548.3],"toTarget":30,"heading":[-1,0]} |  |
| 18 | M3.5 goto: Fare: up Eighth to 42nd St | PASS | 2421 | 100/100 | 3769 | reached in 663 s |  |
| 19 | M3.8 clean run: Bring the cab back to Penn Station | FAIL | 2740 | 100/100 | 4360 | drove 0 m of 853 m in 26 game s; impacts and trace in the drive file |  |
| 20 | M3.8 BOT RIG: cab repaired before the arrival | PASS | 2768 | 100/100 | 4155 | bot rig, not a player action: {"before":{"run":true,"dmg":0.44,"stage":"battered","temp":93,"battery":1},"fixed":true,"run":true} |  |
| 21 | M3.8 BOT RIG: cab moved 30 m short of the target | PASS | 2957 | 100/100 | 7387 | bot rig, not a player action: {"ok":true,"from":[-606.3,-1043.4],"to":[-605.1,-773.5],"toTarget":30,"heading":[0,1]} |  |
| 22 | M3.8 goto: Bring the cab back to Penn Station | PASS | 3126 | 100/100 | 3872 | reached in 686 s |  |
| 23 | end | PASS | 3140 | 100/100 | 3865 | hour capped at 110 min; ran 52.1 min |  |
| 24 | dialogue capture | PASS | 3142 | —/— | — | 24 lines in lines.jsonl, 24 engine endings, over 1 dialogue steps |  |

Dialogue (lines.jsonl): 24 lines, 24 voiced; held over 1 s past the clip's end: 12 (dlg.m01_prow/l2 +1.9 s, dlg.m01_prow/l4 +2.6 s, dlg.m03_delroy/l3 +2.1 s, dlg.m03_delroy/l4 +2.5 s, dlg.m03_delroy/l7 +1.1 s); never ended: 0; overlapping a horn: 0; horns sounded: 42 traffic + 0 forced/scripted, of 77 horn() calls; traffic horn onsets while a line is spoken (clip + 0.5 s, audio's hold window): 0 (target 0); while its subtitle is still up after the clip: 0; forced during a line: 0.

Dialogue branches (after each choice, only the chosen branch's lines): PASS (0 checked)

Line endings (engine __T74.lines): 24 lines, cap 4, voice 20

Diagnostics (each minute, 104 samples, diag.jsonl): JS heap 180 → 378 MB (max 449); browser RSS max 7426 MB; fps min 0.1; longest main-thread task 8190 ms; long-task time max 39631 ms/min; geometries 846, textures 171; unanswered samples 0.

NaN bounds caught (computeBoundingBox hook): 0

Context lost (engine a5fd66a9, __T74.contextLost): null

Mission witnesses (request 29): none enlisted

Falls over 2.5 m (250 ms samples): 0
