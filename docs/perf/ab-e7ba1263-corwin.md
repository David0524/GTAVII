# A/B: vehicles e7ba1263 + da019982 on a5b2c0c8 (Corwin hitch, Low)

Method: tools/perf/run.ts, Low, seed 1974, `--walkup=door --carpref=sedan --no-trace`, full route; runs interleaved
on one container (e7-1, a5-1, e7-2, a5-2), 2026-12-17. B = a5b2c0c8 + e7ba1263d + da0199826 (local merge 44c80fb4),
A = a5b2c0c8. Hitch = loop-CPU frame > 3x the phase median. Memory = CDP Runtime.getHeapUsage total (V8 + backing +
embedder) after two forced GCs at route end. SwiftShader: relative numbers only.

| run | corwin loop CPU p50 / worst ms | worst x | frames > 3x | max LoAF ms | rAF worst ms | CDP live after GC MB |
|---|---|---|---|---|---|---|
| e7-low-1 | 24.1 / 158.1 | 6.6 | 3 | 163 | 433 | 483.8 |
| e7-low-2 | 17.0 / 137.5 | 8.1 | 4 | 148 | 367 | 374.0 |
| a5-low-1 | 20.7 / 338.2 | 16.3 | 6 | 340 | 583 | 441.4 |
| a5-low-2 | 19.3 / 253.8 | 13.2 | 3 | 258 | 483 | 367.9 |

- Corwin: worst frame 338/254 -> 158/138 ms (about -50%), worst x 16.3/13.2 -> 6.6/8.1. Improved; still above the 3x
  hitch line (other phases: drive and crowd unchanged within noise).
- Memory: paired deltas +42.4 and +6.1 MB (mean +24). The same metric spread 67 MB between two a5b2c0c8 runs
  (357.9 / 425.1, heapdiff doc), so two pairs cannot resolve a 10 MB rule. Resolving it needs a heap-snapshot diff
  by owner (vehicles classes only), which is far less noisy than the total.
Per-run tables: runs/ab-e7/.
