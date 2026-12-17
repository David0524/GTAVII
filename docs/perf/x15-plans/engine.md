# Engine 15× lever plan (received 2026-12-17 18:47)
Budget: 40%. All work is post-9.4. Every item comes with abshots/abboard (mean ΔE00 < 1) and 5-frame min/median/max.

1. **Shadows** (first). Today: CachedCSM with 4/3/2 cascades (Ultra/High/Medium).
   - (a) **No sun shadow map below the horizon** (moon shadows negligible next to the lamp field).
     - Estimated: the full shadow share at night (Medium −30–38%, High −35%).
     - Proof: night A/B, plus a check of the dusk crossover around 20:00.
     - Kill switch: ?nightshadow=1.
   - (b) **2 cascades on High/Medium; near cascade split static/dynamic** (a cached static depth map, blitted each frame, plus dynamic casters drawn on top).
     - Estimated: −20–28% by day on High.
     - Proof: day boards at noon, 15:00 and 18:30; contact shadows must match.
     - Kill switches: ?shadowcache=0, ?cascades=N.
     - Oversight sees the board before it becomes the default.
2. **Passes ≤ 15, draws ≤ 400.**
   - Step 1: instrument per-pass draws and ms (T.tier.passes). Likely folds: fewer bloom mips with halation in the bloom chain; lamp spots inside the lit pass.
   - Step 2: merge static chunks per material (BatchedMesh or merged geometry) and an HLOD past LOD1.
   - Step 3: GPU culling, WebGPU only.
   - Estimated on High: draws 1277 → ~450, passes 59 → ~20, −15–25% of submit.
   - Kill switches: ?batch=0, ?hlod=0, ?bloommips=N.
3. **Render on demand.**
   - Scope: the idle cost — menus, pause, title, a still photo mode, a background tab — with the loop at 10 Hz for audio/UI. In play, skip a redraw only when the camera and focus are still and nothing visible changed.
   - Estimated: idle 118–222% → < 25% of a core; active play unchanged.
   - Kill switch: ?ondemand=0.

Order: 1a, then 1b, then the lever-2 instrumentation, then 3, then the lever-2 merges.

PERF note: 1a saves only at night, and the x15 breakdown's steady view is the night view. To avoid flattering the total, 1a gets reported at both day (13:00) and night, and the 15× scorecard weights day and night views equally.
