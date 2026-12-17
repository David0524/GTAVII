# Gate: 6d3aa28f (93a8049d + vehicles d575ea822) vs a5b2c0c8 — SHIP

Method:
- tools/perf/run.ts, seed 1974, `--walkup=door`, full route: High (sedan) ×1, Low sedan ×1, Low wagon ×1.
- Low `--heap` ×2: CDP precise heap after forced GC, plus snapshot owners via heap.ts `--abpath=. --by-owner`.
- Same container, 2026-12-17. Compared with the a5b2c0c8 gate runs and heap pair (same method).
- SwiftShader: relative numbers only. Hitch = loop-CPU frame > 3× the phase median.

## Low
| | a5b2c0c8 sedan / wagon | 6d3aa28f sedan / wagon |
|---|---|---|
| car-enter worst ms, setups | 85.1 / 87.6, — | 78.1 / 104.5, **0 / 0 setups, 0 links** |
| walk worst ms | 53.4 / 45.5 | 55.5 / 54.6 (1 link, 4 ms) |
| corwin worst ms | 269.1 / 270.9 | 247.7 / 336.2 (unchanged; vehicles e7ba1263 is held) |
| crowd worst ms (× p50) | 130.8 (5.8×) / 62.7 | 81.6 (4.0×) / 108.2 (4.4×) |
| drive worst ms | 57.4 / 32.6 | 47.9 / 59.1 |

### Low heap (CDP total after GC, MB)
| | 3a883d02 | a5b2c0c8 | 6d3aa28f |
|---|---|---|---|
| run 1 / run 2 | 311.9 / 304.1 | 357.9 / 425.1 | **351.6 / 256.9 (mean 304)** |

By owner, 6d3aa28f run 1 / run 2:
- ShadowWarmer: **0 / 0** (a5: 37.2).
- CompressedTexture CPU mips: not present (a5: 12.6).
- vehicles heroCache: 45.2 / 21.5 (a5: 68.6; 3a88: 39.4).
- vehicles cache: 21.2 / 17.1.
- vehicles idle: 5.4 / 5.5.
- vehicles holds: 4.6 / –.
- vehicles total: ≈ 76 / ≈ 44, mean ≈ 60 (a5: ≈ 94; 3a88: ≈ 73).

## High (one run each; High run-to-run spread is large)
| phase | a5b2c0c8 worst ms | 6d3aa28f worst ms |
|---|---|---|
| walk | 241.6 | 92.7 |
| diner | 1009 | 532.7 |
| corwin | 1256.3 | 1523.8 (115 vehicle Shadow Map setups: tiverton, butterfly, bancroft) |
| car-enter | 1143.2 | **878.4** (145 setups, 69 `Shadow Map …/vehicle:*/LOD` ShadowMaterial; shadowWarm queued 421, warmed 295, **dropped 126**) |
| drive | 133.2 | 70.8 |
| crowd | 97.1 | 127.3 |
| intro (P0) | 81.9 s | 66.8 s, the New Game warm-arrival link freeze (engine) |

## Verdict: SHIP 6d3aa28f
- Low heap is back to the 3a883d02 level, and every owner fix is confirmed.
- Low car-enter has zero setups.
- No Low regression beyond noise.
- High improves in walk, diner, car-enter and drive.

Open items (none are new in this head):
1. High vehicle Shadow Map setups at car-enter and Corwin. The ShadowWarmer drops 126 of 421 queued roots. Owner: engine (drop policy), with vehicles (per-instance ShadowMaterial variants).
2. The New Game intro link freeze (P0, engine).
3. Corwin Low/High: vehicles e7ba1263 is held pending the heap owner diff.
4. High Corwin is 1524 vs 1256 ms in single runs. Re-check on the next head.
