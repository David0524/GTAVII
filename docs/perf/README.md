# Perf (frame time and hitches)

- [BUDGETS.md](BUDGETS.md): per-tier frame budgets and the `npm run perf` gate. The gate's numbers are in [budgets.json](budgets.json).
- [baseline.md](baseline.md): the baseline at engine `6dc224ab`, with the top 5 hitch and frame-cost sources and their owners.
- `runs/<sha>-<tier>/`: `report.md` and `summary.json` of each recorded run.
- Tools, all in `tools/perf/`:
  - `run.ts`: the fixed route, Playwright plus `__T74`.
  - `probe.js`: the in-page frame probe.
  - `analyze.ts`: per-phase stats, plus long-task attribution through source maps.
  - `check.ts`: the gate.
  - `callers.ts`: who calls a hot function.
  - `share.ts`: a function's share of main-thread JS time.
