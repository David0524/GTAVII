# Interiors 15× lever plan (received 2026-12-17 18:33)
Budget: 4%. All work is post-9.4.

Corrections from interiors: builds already run in workers (geometry, lighting bake, Ultra lightmap), and portal culling exists (stats.visibleCells, cullMs).

Step 0: a baseline at the diner view, Low and High (5-frame min/median/max, draws, cullMs, installMsMax, buildMs).

1. **Main-thread residue at install.**
   - (a) Paint art cards on OffscreenCanvas in the worker and return ImageBitmaps.
   - (b) Slice per-cell geometry installs within a ms budget.
   - (c) Slice the Ultra lightmap upload.
   - Estimated: install spikes from tens of ms to < 4 ms per frame on High; steady state about 0.
   - Kill switches: ?intSlice=0, ?intWorkerArt=0.
2. **Frustum culling within visible cells.**
   - Bounding spheres per cell mesh; cards, props and doors follow their cell; lights restricted to visible cells.
   - Estimated: −20–40% of interior draws in multi-cell heroes (Corwin, Penn, GC); about 0 in single-room shops.
   - Kill switch: ?intFrustum=0.
3. **Capped and named atlases.**
   - c91354de / a4d995bb are done. Remaining: card pages at 2048 on Medium/High, and the decision on 1024 for Medium.
   - Saves memory.
   - Proof: a card-readability board at 1.5 m and 4 m.

Proof for each: A/B boards (diner, Corwin lobby, Penn), mean ΔE00 < 1 via their tools/interiors/deltaE.ts, plus 5-frame min/median/max.

Order: baseline, then 2, then 1, then 3.

## Update 18:41: baseline f0ee1684 (docs/interiors/x15_baseline.md)
Frame ms (min/median/max), SwiftShader 1280×720, 22:40:

| view | Low | High | draws |
|---|---|---|---|
| diner | 250/267/300 | 467/500/550 | 26–27 |
| Corwin lobby | 350/367/383 | 667/683/717 | 59 |
| Penn concourse | 183/200/217 | 350/367/383 | 280–299 |

- **Interiors are fragment-bound:** Corwin High at a quarter of the pixels drops 683 → 200 ms; bloom off saves only 67 ms.
- **New lever 2' goes first:** profile the uber material's fragment branches (noise/fbm, light loop, High extras) and gate them by tier and distance. Kill switch: ?intLite=0.
- **Corrections:** cell meshes already frustum-cull, and lever 2 must be measured in-game.
- **PERF caveat:** SwiftShader exaggerates fragment cost relative to a GPU. The pixel-scaling and Low-vs-High ratios hold as relative evidence, but the per-branch savings need a hardware check before being counted toward the budget.

## Update 18:46: lever 2' branch 1 (b4e1e3bd, ?intLite=0)
- The grime / ceiling stains / fallen plaster / floor scuff noise now only runs where it can show.
- A/B on High, SwiftShader, interleaved pairs, median frame ms, off → on:
  - diner 517, 533 → 467, 500;
  - Corwin 717, 717 → 683, 667;
  - Penn 367, 383 → 367, 350.
- CIEDE2000 0/0/0 at all three views (pixel-identical).
- About 5–10% of the proxy frame. Pending a hardware ?bench before it counts.
- Next: the surface-texture block, the pattern chain and fade ladder, the haze exp and the shoulder.
- PERF re-measures on the first engine head that carries it.
