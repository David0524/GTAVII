seed=1974 build=eb95f5dc step=real seedHonoured=yes scenario=firstHour

renderer: webgl alive for the whole run
| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |
|---|---|---|---|---|---|---|---|
| 1 | title | PASS | 50 | 100/100 | 3257 | backend webgl2; contextLost null |  |
| 2 | New game (player start: no quality/dpr override) | FAIL frame-check (logic pass) | 529 | 100/100 | 6127 | menu New game clicked; card held 290 s wall (budget 330); castReady ready; opening yes; screen cutscene; quality high; marks (busy) | 3D view black (luminance 0, webgl) (engine) |
| 3 | in play | FAIL | 609 | 100/100 | 8159 | pointer lock true; load [["main",371.19999999925494],["renderer",398.19999999925494],["physics+terrain",489.0999999977648],["manifest",547],["pbr ground",1426.199999999255],["pbr facades",1588.800000000745],["exteriors road dressing: 17956 tris, 3 draws, 193 ms in the worker",1844.5],["streets+lights",2576.699999999255],["prop kits: 9 types, 45 draws, 4371 tris per set",2664.800000000745],["gameplay-imported",2970.5],["ui:title",3264.800000000745],["first-frame",10603.099999997765],["exteriors hero wu186: LOD1, 6974 tris, 18 draws, 54 ms in the worker",18586.199999999255],["exteriors hero f200: LOD1, 50688 tris, 16 d | char.carl_mayhew is not in the world (escort "Walk up Broadway with Mayhew") (engine) |
| 4 | first minute: not wanted | FAIL | 679 | 100/100 | 8519 | phase none, nothing on the air; reports none; visible nothing at 84°F | char.carl_mayhew is not in the world (escort "Walk up Broadway with Mayhew") (engine) |
| 5 | new game: M1 can start | FAIL | 726 | 100/100 | 8580 | mission.dusk_on_broadway active; window 20:15–21:45 vs new-game clock 20:16 | char.carl_mayhew is not in the world (escort "Walk up Broadway with Mayhew") (engine) |
| 6 | MEMORY CAP | FAIL | 1775 | —/— | — | MEMORY: browser at 11034 MB resident (cap 11000) | MEMORY: browser at 11034 MB resident (cap 11000) (engine) |
| 7 | dialogue capture | PASS | 1783 | —/— | — | 5 lines in lines.jsonl, 5 engine endings, over 0 dialogue steps |  |

Dialogue (lines.jsonl): 5 lines, 5 voiced; held over 1 s past the clip's end: 4 (dlg.m01_prow/l2 +3.5 s, dlg.m01_prow/l3 +9.5 s, dlg.m01_prow/l4 +8.2 s, dlg.m01_prow/l5 +3.3 s); never ended: 0; overlapping a horn: 0; horns sounded: 7 traffic + 0 forced/scripted, of 9 horn() calls; traffic horn onsets while a line is spoken (clip + 0.5 s, audio's hold window): 0 (target 0); while its subtitle is still up after the clip: 0; forced during a line: 0.

Dialogue branches (after each choice, only the chosen branch's lines): PASS (0 checked)

Line endings (engine __T74.lines): 5 lines, cap 1, voice 4

Diagnostics (each minute, 59 samples, diag.jsonl): JS heap 346 → 946 MB (max 987); browser RSS max 11117 MB; fps min 0; longest main-thread task 52052 ms; long-task time max 134105 ms/min; geometries 1188, textures 327; unanswered samples 2.

NaN bounds caught (computeBoundingBox hook): 0

Context lost (engine a5fd66a9, __T74.contextLost): null

Mission witnesses (request 29): none enlisted

Falls over 2.5 m (250 ms samples): 0
