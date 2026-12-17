# Interiors x15: baseline (PERF plan, docs/perf/x15-plans/interiors.md)

Measured with `tools/interiors/perfab.ts` (gallery views, SwiftShader, 1280x720, 22:40, 5 consecutive frames after a 5 s
settle; 2 runs each). These are frame times of the whole gallery frame (interior plus post), not GPU ms. A/B quality proofs use
`tools/interiors/deltae.py` (CIEDE2000 mean / p95 / max).

| view | tier | frame ms min / med / max | draws | tris |
|---|---|---|---|---|
| diner (door) | Low | 250 / 267–283 / 300 | 26 | 12.4k |
| diner (door) | High | 467 / 500–517 / 550 | 27 | 26.1k |
| Corwin lobby (back cam) | Low | 350 / 367 / 383 | 59 | 20.0k |
| Corwin lobby (back cam) | High | 667 / 683–717 / 717 | 59 | 50.2k |
| Penn concourse (door) | Low | 183 / 200 / 217 | 280 | 250k |
| Penn concourse (door) | High | 350 / 367–383 / 383 | 299 | 378k |

Sensitivity (Corwin High):
- at 640x360 (a quarter of the pixels): 200 ms (from 683) → **fragment-bound**;
- with bloom off: 617 ms (−67);
- draw calls don't predict cost: Penn draws 5× Corwin's calls at half its frame time.

Findings:
1. **The cost is per-pixel shading of the interior uber material** (High is ~2× Low at the same geometry). Cutting draws or
   cells (lever 2) helps little in the SwiftShader proxy unless it removes covered pixels (overdraw).
2. The gallery does not run the runtime's portal culling (`visibleCells` 0). Lever 2 has to be measured in-game (streamed
   interiors via `cam=`), not in the gallery.
3. Proposed extra lever: **fragment cost of the interior material per tier**. Profile which branches cost (pattern detail
   noise, the light loop, the Ultra/High extras), then gate the expensive ones by tier or distance; prove with ΔE00 < 1.

## Lever 2', branch 1: wear / stain / scuff noise behind real branches (kill switch `?intLite=0`)
Grime (2 fbm), ceiling stains (1 fbm), fallen plaster (1 fbm) and the floor-polish scuff (1 fbm) were evaluated on every pixel
and multiplied by zero on most. Each now runs only where it can show (wear > 0; worn ceilings; derelict ceilings; polished
floors). High, interleaved pairs (off → on), frame ms median:

| view | off | on | ΔE00 mean / p95 / max |
|---|---|---|---|
| diner | 517, 533 | 467, 500 | 0 / 0 / 0 |
| Corwin lobby | 717, 717 | 683, 667 | 0 / 0 / 0 |
| Penn concourse | 367, 383 | 367, 350 | 0 / 0 / 0 |

About 5–10% of the SwiftShader frame, pixel-identical. Needs the hardware `?bench` check before it counts toward the 4%.
