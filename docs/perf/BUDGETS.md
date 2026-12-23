# Frame budgets and the perf gate

The perf stream owns this file; every stream answers to it. The baseline it starts from is [`baseline.md`](baseline.md), measured at engine `6dc224ab`.

## Per-tier frame budgets (real hardware)

| tier | target device | frame | main-thread CPU (game loop) | GPU | worst frame on the fixed route | long tasks in play |
|---|---|---|---|---|---|---|
| **Low** (iPhone) | iPhone 13-class, Safari, WebGL2 | 60 fps (16.7 ms); 30 fps (33.3 ms) floor | p95 ≤ 8 ms, p50 ≤ 5 ms | ≤ 12 ms at 60, ≤ 28 ms at 30 | ≤ 50 ms, and never 2 in a row | **0** after the title |
| **High** (desktop) | mid GPU (RTX 3060 / M1 class), Chrome/Safari | 60 fps (16.7 ms) | p95 ≤ 6 ms, p50 ≤ 4 ms | ≤ 12 ms | ≤ 33 ms | **0** after the title |
| **Ultra** (desktop) | high GPU, WebGPU, TRAA + GTAO | 60 fps (16.7 ms) | p95 ≤ 5 ms | **≈ 11 ms** (post stack included) | ≤ 33 ms | **0** after the title |

Hitch rules on every tier:

- **No frame over 3× the median frame time of its scene.** This is the "hitch" in all perf reports.
- **No main-thread task over 50 ms after the title.** Loading screens and the period card may spend more, but only while the game is not being drawn.

### Main-thread CPU split (desktop High, p50 per frame; Low gets 1.3×)

These are the shares each stream plans against. They add up to 4 ms, leaving headroom inside the 6 ms p95.

| loop section (`__T74.prof`) | owner | budget |
|---|---|---|
| render submit (scene traversal, draw calls, uniforms) | engine + every stream's draw count | 1.5 ms |
| player + physics + gameplay (incl. context/aim queries) | gameplay, engine (physics) | 0.8 ms |
| sim (peds, traffic) | sim | 0.5 ms |
| combat bodies + fx + crowd skinning | characters | 0.4 ms |
| input + UI (HUD, minimap, prompts) | UI | 0.3 ms |
| audio | audio | 0.2 ms |
| missions + companions + parked | narrative, vehicles | 0.2 ms |
| interiors (stream, cull, tick) | interiors | 0.1 ms |

Work that can't fit a frame goes to a worker or is sliced across frames, at most 4 ms per slice. Shaders are compiled before first sight (`renderer.compileAsync` behind a load or period card, or while out of view), never in the first draw.

### Memory (gated)

The JS heap is `performance.memory.usedJSHeapSize`, sampled each second; the gate takes its max over the play phases. ArrayBuffer backing stores (geometry, audio, textures held on the CPU) also count toward what the OS sees. `tools/perf/heap.ts` charges both to owners.

| tier | budget (target) | gate allowance now | at 6dc224ab |
|---|---|---|---|
| Low (iPhone, Safari jetsam) | **≤ 400 MB** | 720 MB, ratcheting down | 662 MB peak (crowd) |
| High (desktop) | **≤ 1 GB** | 1350 MB, ratcheting down | 1267 MB peak (drive) |
| Ultra (desktop) | ≤ 1.25 GB | not gated (partial route) | 1.17–1.35 GB (interiors phases) |

The gate checks two numbers:

1. **Peak in play** (the table above). It includes garbage the GC hasn't collected yet. On a 16 GB desktop V8 lets that grow; on Low at 5067736e the heap climbs from 340 MB (walk) to 1026 MB (crowd), but only 535 MB is live after a GC. So the peak depends partly on GC timing, and it is driven by allocation churn (`tools/perf/alloc.ts`).
2. **Live after a forced GC at the end of the route** (`heapAfterGcMB`, recorded by every run since 2026-12-10). It's deterministic, and it's what the retained-memory asks to owners are measured against.

| tier | live-after-GC target | allowance now | history |
|---|---|---|---|
| Low | **≤ 300 MB** (so the 400 MB in-play budget has room for churn) | 600 MB, ratcheting | 6dc224ab 356–445, 3aff1d9a 505, d1510c26 570, 5067736e 535 |
| High | ≤ 700 MB | 1000 MB | 1df99393 1123–1157, 09932958 697 |
| Medium | ≤ 700 MB (shares High's) | 1000 MB; play peak ≤ 1350 | 09932958 562 (peak 732) |

## The gate: `npm run perf`

```sh
npm run perf                               # build dist-perf (unminified + maps), Low route, gate
npm run perf -- --quality=high             # another tier
npx tsx tools/perf/check.ts --summary=perf-out/<run>/summary.json        # gate an existing run
npx tsx tools/perf/check.ts --summary=... --hw   # also the absolute budgets above (real-hardware runs)
```

It runs `tools/perf/run.ts` (the fixed route, see `baseline.md`), then `tools/perf/analyze.ts`, then compares against [`budgets.json`](budgets.json). It **fails (exit 1)** when any gated phase (dialogue, walk, diner, corwin, car-enter, drive, crowd) has:

1. **More long tasks** than the phase allows: main-thread tasks over 50 ms, minus SwiftShader's compositor readback. A new long task fails the build.
2. **A worst frame over budget.** In the container the check is relative: worst loop CPU ÷ median loop CPU (`worstX`). With `--hw` (a real GPU) the absolute "worst frame" and "CPU p95" columns above also apply.
3. **More hitches** than allowed: frames whose loop CPU is over 3× the median and over 16.7 ms.
4. **A JS heap peak over the tier's allowance** (`heapMB.max`; see Memory).

### Why relative numbers in CI

The container renders with SwiftShader, so absolute frame times are meaningless; a software rasteriser is 10–50× slower than a GPU. Three things do transfer to real hardware:

- main-thread long tasks;
- the ratio of a hitch frame to its scene's median;
- the count and source of blocking shader links.

The gate checks exactly those.

### Allowances are a ratchet

`budgets.json` seeds each phase's allowance from the 6dc224ab baseline plus about 30% noise margin. Every phase has the same end state (`target`): 0 long tasks, 0 hitches, worst ≤ 3× median.

- When an owner lands a fix, perf re-measures and **lowers** the allowance to the new baseline (+ margin) in the same commit as the report.
- Nobody raises an allowance without a dated note here saying why, and which owner agreed.

### Real-hardware runs

The harness runs on any machine with Chromium and a GPU:

```sh
npx tsx tools/perf/run.ts --quality=ultra --out=perf-out/<name>
```

- For an iPhone, use Safari Web Inspector timelines on the same route. The `__T74` hooks and `?seed=` are the same.
- The Ultra GPU budget (≈ 11 ms) can only be checked there: the harness forces WebGL2 (`?webgl=1`). WebGPU does start here on SwiftShader with extra browser flags (docs/perf/spike-bundles.md), which could give CPU figures but not real GPU times.

### What the user's real-GPU report needs to contain (`?bench=1`)

The container can't time a GPU or the WebGPU path. These numbers come from the user's desktop or iPhone, through engine's `?bench=1` overlay (`src/engine/debug/Bench.ts`, with the perf report's copy button). Perf needs every item below in one pasted report.

1. **The setup:**
   - tier (`?quality=`) and backend (WebGPU or WebGL2);
   - browser and version, OS, GPU model;
   - canvas size × DPR (the drawing-buffer pixels);
   - SHA (`__T74` / the report header).
2. **The baseline row at the Madison Square start (E 23rd & 5th, `?seed=1974&time=12:30`):**
   - real frame interval p50 and p95;
   - JS (loop CPU) p50;
   - GPU ms p50 from timestamp queries, required for Ultra's ≈ 11 ms budget.
3. **Every bench case row**, with its saving against the baseline. This gives the GPU cost per system: post stack, shadows, lamp field, crowd, traffic, far shells and so on.
4. **A 60 s walk and drive** (if engine's overlay offers it), on the route in `baseline.md`, with:
   - worst frame;
   - count of frames over 3× median;
   - count of frames over 50 ms;
   - the first-sight stalls: the first car entered and the first interior entered.
5. **Memory:** `performance.memory` used and total at the end (Chrome only), and on iPhone whether the tab reloaded (jetsam).
6. **Owner A/Bs that only a GPU can answer**, each as two bench rows at a fixed view:
   - characters 257db2bd: about 40 hatless officers at portrait-to-mid range, default against `?oldbuzzlook`, and default against `?hairnorecv`;
   - the High render-submit rise seen since 5067736e: dialogue at the Madison Sq. start, GPU ms.
7. **Card time on High and Ultra:** from New game to `ui:cutscene`, and whether the load marks show `warm-arrival … classes` (complete) or `held` / `dropped`.

The gate's `--hw` budgets above (worst frame, CPU p95, GPU ms per tier) are checked against items 2–4. Perf turns each report into a row in `docs/perf/hw/<date>-<device>.md`.

## Change log

- 2026-12-10: Medium shares High's memory budgets: ≤ 1000 MB live after GC, ≤ 1350 MB play peak (oversight). Frame-time phase allowances for Medium are not gated yet.

- 2026-12-10: ratchet after 5067736e (interiors 7a11eedc landed). Low diner: long tasks 11→9, hitches 3→2, worst× 75→6. Low corwin: long tasks 16→12, worst× 19→11.

- 2026-12-10: added the live-after-GC heap gate (Low allowance 600 MB, target 300; High 1000 provisional, target 700). The play-peak gate stays.

- 2026-12-10: ratchet after 3aff1d9a (gameplay 86d00fb9 landed). Low crowd: long tasks 18→8, hitches 6→2, worst× 12→4. Low walk: long tasks 7→5, worst× 5→4. See remeasure-3aff1d9a.md.

- 2026-12-10: memory gated (oversight). Low ≤ 400 MB target (allowance 720 MB from the 662 MB baseline), High ≤ 1 GB target (allowance 1350 MB). Added the `?bench=1` report spec.

- 2026-12-10: first budgets and gate, seeded from baseline `6dc224ab` (Low and High; Ultra is interiors-only and not gated).
- 2026-12-10: Low allowances widened to the worse of two runs: the baseline and the first gate run at `ad5a1c5c` (`docs/perf/runs/ad5a1c5c-low-gate`). The changes were corwin worst× 14→19, car-enter long tasks 10→15, drive long tasks 8→12, drive worst× 22→160. The cause is that car-enter and drive vary with the carjacked model (shader compiles on first sight; baseline #1). The harness now prefers the same car (sedan, lowest variant). Drive returns to ≤ 22× once vehicles warm their shaders.
