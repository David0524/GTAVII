seed=1974 build=eb95f5dc step=real seedHonoured=yes scenario=firstHour

renderer: webgl alive for the whole run
| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 22 | 100/100 | 1831 | backend webgl2; contextLost null |  |
| 2 | intro scene | PASS | 112 | 100/100 | 2339 | menu New game clicked; card held 62 s wall (budget 600); castReady ready; opening yes; screen cutscene; quality low; marks ui:title @1.9s, new-game @30.8s, castReady:factory @30.8s, castReady:cast-heads @30.8s, castReady:crowd @35.4s, castReady:lead-built @53.3s, castReady:lead-drawn @53.3s, warm-arrival start (exteriors, propkits, vehicles, gunplay-fx, characters, interiors) @53.3s, castReady:warm-capped at 12 s (arrival 0/249 classes) @82.8s, castReady:ready @82.8s, cutscene @84.1s, ui:cutscene @84.1s |  |
| 3 | in play | PASS | 131 | 100/100 | 2494 | pointer lock true; load [["main",284.69999999925494],["renderer",302.69999999925494],["physics+terrain",374.5],["manifest",412.30000000074506],["pbr ground",823.8000000007451],["exteriors road dressing: 3974 tris, 2 draws, 149 ms in the worker",941.6000000014901],["streets+lights",1373],["prop kits: 9 types, 20 draws, 1595 tris per set",1416.300000000745],["gameplay-imported",1512.300000000745],["ui:title",1890.800000000745],["first-frame",3456.10000000149],["exteriors hero wu186: LOD2, 726 tris, 12 draws, 8 ms in the worker",9101.5],["exteriors hero f200: LOD2, 5276 tris, 10 draws, 38 ms in the worker",9103.80000000 |  |
| 4 | first minute: not wanted | PASS | 157 | 100/100 | 2882 | phase none, nothing on the air; reports none; visible nothing at 84°F |  |
| 5 | new game: M1 can start | PASS | 168 | 100/100 | 3015 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:17 |  |
| 6 | M1.1.leg2/5 escort: Walk up Broadway with Mayhew | PASS | 654 | 100/100 | 3213 | reached in 470 s |  |
| 7 | M1.1.leg3/5 escort: Walk up Broadway with Mayhew | FAIL | 923 | 100/100 | 3331 | 30 m short after 300 s (stuck 0); skipped by teleport | char.carl_mayhew is 15.2 m away at the escort (engine) |
| 8 | end | FAIL | 932 | 100/100 | 3363 | hour capped at 15 min; ran 15.4 min | char.carl_mayhew is 7.7 m away at the escort (engine) |
| 9 | dialogue capture | PASS | 934 | —/— | — | 14 lines in lines.jsonl, 16 engine endings, over 0 dialogue steps |  |

Dialogue (lines.jsonl): 14 lines, 14 voiced; held over 1 s past the clip's end: 4 (dlg.m01_prow/l2 +1.6 s, dlg.m01_prow/l4 +1.4 s, dlg.m01_walk_a/l1 +2.2 s, dlg.m01_walk_a/l2 +1.8 s); never ended: 1; overlapping a horn: 0; horns sounded: 22 traffic + 0 forced/scripted, of 47 horn() calls; traffic horn onsets while a line is spoken (clip + 0.5 s, audio's hold window): 0 (target 0); while its subtitle is still up after the clip: 0; forced during a line: 0.

Dialogue branches (after each choice, only the chosen branch's lines): PASS (0 checked)

Line endings (engine __T74.lines): 16 lines, cap 1, voice 15

Diagnostics (each minute, 31 samples, diag.jsonl): JS heap 296 → 309 MB (max 450); browser RSS max 3501 MB; fps min 0.1; longest main-thread task 28691 ms; long-task time max 51653 ms/min; geometries 853, textures 137; unanswered samples 0.

NaN bounds caught (computeBoundingBox hook): 0

Context lost (engine a5fd66a9, __T74.contextLost): null

Mission witnesses (request 29): none enlisted

Falls over 2.5 m (250 ms samples): 0
