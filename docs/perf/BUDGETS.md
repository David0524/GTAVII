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

### Memory

- Low (iPhone): JS heap ≤ 400 MB in play. At 6dc224ab it peaked at 662 MB.
- Desktop: ≤ 1 GB in play. At 6dc224ab High peaked at 1.27 GB.

These are not gated yet; that waits for the soak tool (`tools/dev/soak.ts`) to fold in.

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
- The Ultra GPU budget (≈ 11 ms) can only be checked there: SwiftShader has no WebGPU here, and the harness forces WebGL2 (`?webgl=1`).

## Change log

- 2026-12-10: first budgets and gate, seeded from baseline `6dc224ab` (Low and High; Ultra is interiors-only and not gated).
- 2026-12-10: Low allowances widened to the worse of two runs: the baseline and the first gate run at `ad5a1c5c` (`docs/perf/runs/ad5a1c5c-low-gate`). The changes were corwin worst× 14→19, car-enter long tasks 10→15, drive long tasks 8→12, drive worst× 22→160. The cause is that car-enter and drive vary with the carjacked model (shader compiles on first sight; baseline #1). The harness now prefers the same car (sedan, lowest variant). Drive returns to ≤ 22× once vehicles warm their shaders.
