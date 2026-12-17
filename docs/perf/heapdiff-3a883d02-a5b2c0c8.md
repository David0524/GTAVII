# Low heap: 3a883d02 vs a5b2c0c8 (+40 to +160 MB)

Method:
- `run.ts --quality=low --heap --no-trace --walkup=door --carpref=sedan`, interleaved 3a88/a5b2/3a88/a5b2 on the same machine.
- A snapshot is taken after a forced GC at the end of the route.
- `tools/perf/heap.ts --abpath=. --by-owner` (harness on claude/perf-74) charges every ArrayBuffer to the nearest class or closure-variable owner on its shortest strong path from the roots.

| | 3a88 #1 | 3a88 #2 | a5b2 #1 | a5b2 #2 |
|---|---|---|---|---|
| live after GC (performance.memory) | 306.4 | 298.4 | 348.9 | 417.1 |
| CDP precise total (V8 + backing + embedder) | 311.9 | 304.1 | 357.9 | 425.1 |
| snapshot reachable | 351.5 | 343.0 | 401.3 | 465.0 |

## ArrayBuffer growth by owner (mean of 2 vs 2)
| Δ MB | 3a88 → a5b2 | owner | stream |
|---|---|---|---|
| **+37.2** | 0 → 37.2 (39.7 / 34.8) | `ShadowWarmer.jobs[].meshes` (SkinnedMesh "hair" geometry and others): the queue keeps the roots, and on Low (no shadows) it never warms or drains (stats: queued 264–288, warmed 0) | engine (3ff1631b) + characters/vehicles queueing |
| **+29.2** | 39.4 → 68.6 | vehicles `heroCache` (src/vehicles/assets.ts:193), hero models of staged and prepared cars | vehicles |
| +6.9 | 0 → 6.9 | vehicles `idle` Set (the same module scope), LOD0 geometries | vehicles |
| −15.1 | 34.0 → 18.9 | vehicles `cache` (assets.ts:105) | vehicles |
| +16.5 | 45.5 → 62.0 | three RenderObject caches, i.e. more distinct drawn geometry (vegetation, toys, …) | mixed |
| +10.9 | 1.7 → 12.6 | `CompressedTexture` mipmaps kept on the CPU after upload, reached via a MeshStandardNodeMaterial aoNode | engine texture loading, or vegetation's new textures (to confirm) |
| −20.6 | 47.2 → 26.6 | World (chunks) | engine |

Net vehicles caches: +21 MB. These account for about 86 MB of the ~90 MB mean reachable growth. The a5b2 run-to-run spread (+64 MB between its two runs) is mostly ShadowWarmer and heroCache contents, which depend on which cars and characters were queued.
