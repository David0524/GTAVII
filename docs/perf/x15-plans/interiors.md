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
