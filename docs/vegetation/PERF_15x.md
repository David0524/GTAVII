# Vegetation cost, 15× directive (2026-12-17)

Measured with `tools/vegetation/overdraw.ts` from the Madison Square mid view (camera `40,1.7,-160`, yaw 30°, pitch 6°,
15:00, 1280×720, DPR 1, WebGL2 on SwiftShader).
- **Fragments** are every vegetation fragment rasterised that passes depth against the rest of the city. That counts
  alpha-tested leaf fragments, which are shaded and then discarded, so it is an upper bound on shading work.
- **Casters** are triangles drawn into the shadow map; light-facing proxies are counted separately and are small.
- **Baseline** is the state before the canopy densification:
  `?vegcanopy=0&vegquads=1&vegbark=full&vegshadow=real&vegimpquad=1` (and old radii). The lawn grid trim cannot be
  toggled, so it is in both columns.
- SwiftShader frame times are not meaningful, so there is no ms here; device numbers need PERF's report tool.

| Tier | Trees (city) | Tris, veg | Casters | Draws | Fragments | Overdraw (avg layers) | Leaf fragments | Impostor fragments |
|---|---|---|---|---|---|---|---|---|
| Ultra, base | 555 | 923k | 717k | 55 | 4.07 M | 7.10 | 2.77 M | 0 |
| Ultra, now | 721 | 1,252k | 861k | 55 | 4.60 M (+13%) | 6.68 | 3.22 M | 0 |
| High, base | 555 | 551k | 283k | 49 | 3.87 M | 6.71 | 2.74 M | 0 |
| High, now | 721 | 698k | 156k | 49 | 4.08 M (+5%) | 5.69 | 2.62 M | 0.29 M |
| Medium, base | 555 | 285k | 93k | 33 | 3.24 M | 5.27 | 2.29 M | 0.19 M |
| Medium, now | 721 | 452k | 239k | 39 | 3.47 M (+7%) | 4.89 | 2.15 M | 0.53 M |
| Low, base | 555 | 138k | 30k | 20 | 2.06 M | 2.71 | 0.44 M | 0.92 M |
| Low, now | 721 | 168k | 30k | 22 | 2.48 M (+20%) | 3.22 | 0.59 M | 1.18 M |
| Low far (230 m), base | 555 | 112k | 29k | 10 | 0.37 M | 2.83 | 0 | 0.16 M |
| Low far, now | 721 | 118k | 29k | 10 | 0.41 M (+13%) | 3.23 | 0 | 0.20 M |

## Levers shipped

Each was checked by A/B at a frame mean-colour ΔE00 under 1.

| Lever | Commit | Effect | ΔE00 |
|---|---|---|---|
| Lawn/walk grid trim | f17aa58f | lawn fragments 1.37 M → 0.69 M | 0 (same pixels) |
| Leaf-card hulls | e16bfe96 | leaf fragments −42% at equal trees; leaf tris +70% | ≤ 0.01 |
| High: LOD0 shadows via proxies | eddf61ea | −1.4 M tris across all passes; casters 467k → 156k | 0.87 (near-path dappling softer) |
| LOD0 bark, minR 2.5 cm, 32 seg/m | 53530fb8 | bark tris −30% per LOD0 tree | ≤ 0.30 |
| Impostor silhouette cards | 7bc88422 | Low impostor fragments −30% | < 0.001 |
| Tighter LOD radii | e279fd41 | High overdraw 6.49 → 5.69 | ≤ 0.28 |
| Litter culling per 64 m cell | 72be08bf | 3 draws in view; Low 17k tris city-wide | — |

The A/B switches stay in the build: `?vegquads`, `?vegshadow=real|proxy`, `?vegbark=full`, `?vegimpquad`,
`?veglodold`, `?vegcanopy=0`.

## Not yet paid back, options

- **Low, resolved (oversight's third option):** impostor clusters (2–4 overlapping park crowns as one widened
  card past LOD1 + 5 m) and Low LOD1 at 25 m bring Low to 2.09 M fragments, +1% against the baseline. Frame
  mean-colour ΔE00 is 0.27 at the mid view, 0.02 at 230 m and 0.002 at the walk. The near trees at 25–30 m are now
  impostors and read a little softer. Board: docs/vegetation/low_clusters_ab.jpg. A/B switches:
  `?vegcluster=0&veglod1=30`.
- **Low +20% (superseded by the line above).** All of it comes from the 166 extra canopy trees (impostors and the near LOD1 trees).
  - Option: Low keeps the pre-canopy tree count. Its far view is impostor-only, so the canopy read from the rooftops
    would be lost on Low.
  - Option: accept the cost. It is 0.42 M fragments at 1280×720, before dynamic resolution.
- **Ultra +13%.** Ultra keeps real LOD0 casters and 60/150 m radii.
- **Medium casters 93k → 239k.** Medium still casts real LOD0 shadows and has no proxies. Giving it proxies, like
  High, would bring that to about 30k.
