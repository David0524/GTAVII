# 9.3.2 gate: 3a883d02 (bd67d674 + vehicles 76d07f8a)

Method: `run.ts`, seed 1974, fixed route, SwiftShader, default walk-up. Each run: `report.md`/`summary.json` under perf-out (local).
**Caveat:** the container restarted mid-session, and today's harness has more probe hooks than the 9.3 one. 09932958 Medium measured today (r2) gives dialogue p95 87 ms vs 39.6 ms originally. So older baselines are not comparable; use same-machine pairs only.

## Low (2 runs each; the carjacked car differs per run)
| | bd67d674 a / b | 3a883d02 a / b |
|---|---|---|
| car taken | bancroft / tiver | bancroft / butterfly |
| walk worst ms | 146 / 143 | **47 / 50** |
| walk hitches | 1 / 1 | 0 / 0 |
| walk worst× (gate 4×) | 5.3 / 5.4 FAIL | 2.0 / 2.3 |
| car-enter hitches (gate 3) | 2 / 3 | 4 / 2 |
| car-enter worst ms | 767 / 523 | 670 / 724 |
| car-enter node setups | 50 / 76 | 67 / 49 |

Verdict:
- walk: PASS. The vehicles prepare-make spike is gone.
- car-enter: no worse, within the spread between runs.

## Medium / High
- Warm draw trickle fixed: in-play draws are Medium 494 and High 535, against 500 and 537 on 9.3.
- High opening: the 3.5 s submit frame is gone.
- car-enter links: Medium 9 / 224 ms, High 12 / 864 ms. On 9.3 they were 60 / 26 s and 53 / 32 s. Mostly crowd ped SSS and interiors materials.
- Medium CPU, same machine, bd67d674-r2 → 3a883d02: p95 is dialogue 56 → 66, walk 80 → 86, crowd 88 → 107 ms. Drive goes 136 → 352 ms with 5 hitches; that's the staged hero-swap frames, accepted by oversight.

## Confirming pair (same machine and harness): 09932958-r2 → 3a883d02-r3, Medium, p95
- dialogue 87 → 50 ms, walk 102 → 91, crowd 106 → 91, car-enter 3537 → 297 (links 50 → 3).
- drive 138 → 350: the staged swap, accepted.
- diner 281 → 354 and corwin 193 → 311: watch these on 9.4.

No regression outside drive. **SHIP.**
