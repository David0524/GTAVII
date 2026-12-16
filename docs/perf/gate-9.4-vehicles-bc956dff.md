# 9.4 vehicles gate: bc956dff, `--walkup=door`

Method: run.ts, seed 1974, `--walkup=door`, `--carpref=sedan` then `wagon` (the car taken: walkin step van, promenade sedan), High with sedan (taken: ferris compact). Reference: 3a883d02 Low a/b with the default walk-up. The two refs ran on a different container instance, so treat heap deltas as indicative.

| Low | 3a883d02 a / b | bc956dff sedan / wagon |
|---|---|---|
| car-enter node setups | 67 / 49 | 9 / 11 (vehicles: 6 / 0) |
| car-enter worst ms | 670 / 724 | 230 / 117 |
| car-enter hitches (gate 3) | 4 / 2 | 4 / ≤3 |
| walk setups (vehicles) | 0 / 0 | 0 / 0. The heading gate stages nothing on foot; 2× vehicle-traffic MeshBasic |
| walk worst ms | 47 / 50 | 86 / 108 (player+physics+gameplay 34–56) |
| drive p95 ms | 90 / 90 | **45 / 46** |
| drive heap max MB | 363 / 383 | 421 / 404 |
| live after GC MB | 267.5 / 270.9 | 298 / 314 |

Gate (Low):
- sedan run: fails car-enter hitches 4 (worst 230 ms, player+physics+gameplay 132).
- wagon run: fails walk worst× 4.7 and crowd worst× 7.4. The crowd frame is 213 ms with traffic at 87.6 ms.

High (ferris compact): the car-enter worst frame is **1839 ms** (render submit), with 22 links and 143 setups.
- links: crowd Physical, SSS and hairMH shadow (characters);
- setups: 33 Shadow Map vehicle:ferris (prepare doesn't stage the shadow pass); 23 interiors MeshBasic; 9 interiors mad_prow_cigar ShadowMaterial.
