# Perf (frame time and hitches)

- [BUDGETS.md](BUDGETS.md): per-tier frame budgets and the `npm run perf` gate. The gate's numbers are in [budgets.json](budgets.json).
- [baseline.md](baseline.md): the baseline at engine `6dc224ab`, with the top 5 hitch and frame-cost sources and their owners.
- [top5-before-after.md](top5-before-after.md): the top 5 hitch sources before/after (6dc224ab → f0202f49), plus the intro warm-up regression and memory.
- [remeasure-5067736e.md](remeasure-5067736e.md): interiors round 2 (first-draw stall fixed), at engine 5067736e.
- [remeasure-d1510c26.md](remeasure-d1510c26.md): before/after, baseline against engine 3b5f0aa0 / d1510c26, with memory.
- [remeasure-3aff1d9a.md](remeasure-3aff1d9a.md): before/after at engine 3aff1d9a (engine request 5, gameplay, UI, interiors, sim).
- [memory.md](memory.md): the Low-tier heap (iPhone P0), with the top 5 holders and churn sources.
- `runs/<sha>-<tier>/`: `report.md` and `summary.json` of each recorded run.
- Tools, all in `tools/perf/`:
  - `run.ts`: the fixed route, Playwright plus `__T74`.
  - `probe.js`: the in-page frame probe.
  - `analyze.ts`: per-phase stats, plus long-task attribution through source maps.
  - `check.ts`: the gate.
  - `callers.ts`: who calls a hot function.
  - `share.ts`: a function's share of main-thread JS time.
  - `heap.ts`: heap snapshot by owner (dominator tree).
  - `compare.ts`: before/after table of two runs.
  - `alloc.ts`: allocation sampling by `src/` frame (`run.ts --heap` writes both inputs).
