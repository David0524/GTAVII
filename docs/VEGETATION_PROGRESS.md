# Vegetation progress (claude/vegetation-74)

Goal: replace the blob park and street trees with period trees (London plane, American elm, honey locust, pin oak),
June 1974, on every tier, without regressing iPhone Low.

## What's in
- **Generator** (`src/vegetation/gen/`): space-colonisation skeletons inside per-species crown envelopes:
  - plane: a broad, clumpy dome;
  - elm: a vase umbrella with drooping rim;
  - locust: open and flat-topped;
  - pin oak: pyramidal, with graded tropism.

  Radii follow the pipe model, with a root flare. Bark is swept tubes. Leaves are cluster cards with bent normals.
  Skeletons are baked once (`tools/vegetation/bake.ts`, 373 KiB for 16 variants). Meshes are built at load per
  tier and LOD (a few ms each), so no generator runs on the phone.
- **Textures** (`tools/vegetation/masters.py`, then the shared KTX2 encoder): leaf-cluster atlases cut from ambientCG CC0
  leaf scans, and ambientCG CC0 bark. Sources are listed in `docs/CREDITS.md` § Vegetation.
- **Shading:**
  - Bark is PBR.
  - Leaves are Lambert, alpha-tested and two-sided, with bent normals, crown-depth occlusion and translucency
    toward the sun. Cards seen edge-on fade out, and alpha keeps its coverage in the mips.
  - Wind is a whole-tree bend, limb sway, twig sway and leaf flutter. Phase and tint are per tree, from a stable
    instanced attribute.
- **LOD** (`TreeField`): LOD0, then LOD1 (about 25% of the tris), then impostors. Impostors are baked at load into
  8 azimuth frames (albedo plus tree-space normals) and lit at runtime by the scene's sun and shadows.
  | Tier | Full mesh | Reduced mesh | Impostors to |
  |---|---|---|---|
  | Ultra | 80 m | 200 m | 1600 m |
  | High | 45 m | 120 m | 1400 m |
  | Medium | 30 m | 80 m | 900 m |
  | Low | none | 40 m | 700 m |
- **Ground** (`Ground.ts`): worn lawn decals under park trees (ambientCG Ground003), and sidewalk tree pits with
  granite edging and iron guards on flagged trees (ambientCG Ground102).
- **Integration:** the engine's Parks hook (engine 3d53dc4). `?veg=0` gives the blob fallback; `?vegground=0` turns
  the ground dressing off.

## Measured (2026-12-16, headless Chromium, WebGL2 on SwiftShader; frame times are not meaningful here)
Madison Square interior view, 15:00 (`cam=40,1.7,-160,30,6`):

| Tier | Veg draws (main pass) | Veg tris | Trees by LOD (LOD0 / LOD1 / impostor) | Veg GPU geometry | Veg textures | Scene draws (blob baseline) | JS heap (blob baseline) |
|---|---|---|---|---|---|---|---|
| High | 31 | 1.04 M | 32 / 96 / 536 | 17.7 MB | 69 MB | 552–888 (291) | 853 MB (670) |
| Low | 13 | 101 k | 0 / 26 / 243 | 8.9 MB | 13 MB | 247 (237) | 415 MB (368) |

### Board matrix (`tools/vegetation/boards.sh`, 2026-12-16; boards `docs/vegetation/madison_tiers_{1500,2015}.jpg`)
Vegetation numbers are from `TreeField.stats` (main pass; shadow passes add the same buckets per cascade). The scene
totals are the whole frame and vary by ±300 draws between runs with the same view (sim and pedestrians), so compare
the vegetation columns. Heap is measured after a forced GC.
```
ultra_close_1500   veg draws  35 tris  1414482 lod0  74 lod1  58 imp 627 | scene draws 1055 heap 954
ultra_close_2015   veg draws  35 tris  1414482 lod0  74 lod1  58 imp 627 | scene draws 552 heap 1020
ultra_mid_1500     veg draws  33 tris  1523380 lod0  83 lod1  48 imp 628 | scene draws 573 heap 954
ultra_mid_2015     veg draws  33 tris  1523380 lod0  83 lod1  48 imp 628 | scene draws 644 heap 1020
ultra_far_1500     veg draws  13 tris    26666 lod0   0 lod1   9 imp 817 | scene draws 514 heap 853
ultra_far_2015     veg draws  13 tris    26666 lod0   0 lod1   9 imp 817 | scene draws 1086 heap 853
high_close_1500    veg draws  31 tris   787172 lod0  26 lod1  98 imp 547 | scene draws 444 heap 756
high_close_2015    veg draws  31 tris   787172 lod0  26 lod1  98 imp 547 | scene draws 514 heap 756
high_mid_1500      veg draws  31 tris   888728 lod0  32 lod1  96 imp 536 | scene draws 513 heap 756
high_mid_2015      veg draws  31 tris   888728 lod0  32 lod1  96 imp 536 | scene draws 580 heap 756
high_far_1500      veg draws  13 tris    26486 lod0   0 lod1   9 imp 727 | scene draws 755 heap 670
high_far_2015      veg draws  13 tris    26486 lod0   0 lod1   9 imp 727 | scene draws 536 heap 712
low_close_1500     veg draws  13 tris    84300 lod0   0 lod1  22 imp 245 | scene draws 203 heap 326
low_close_2015     veg draws  13 tris    84300 lod0   0 lod1  22 imp 245 | scene draws 243 heap 347
low_mid_1500       veg draws  13 tris   100984 lod0   0 lod1  26 imp 243 | scene draws 247 heap 307
low_mid_2015       veg draws  13 tris   100984 lod0   0 lod1  26 imp 243 | scene draws 287 heap 307
low_far_1500       veg draws   5 tris      484 lod0   0 lod1   0 imp 242 | scene draws 292 heap 326
low_far_2015       veg draws   5 tris      484 lod0   0 lod1   0 imp 242 | scene draws 336 heap 326
```
Since the V1 board: Low heap is down from +47 MB to +17 MB over the blobs (307 vs 290 MB, mid view). The plane
LOD0 bark dropped from 13.8k to 9.4k tris.

## Since the tier boards (2026-12-16, later)
- **Heap, measured properly:** `performance.memory` is bucketed in Chromium, so the earlier +47/+17 MB deltas
  were artefacts. `shoot.ts` now reads V8 heap plus ArrayBuffer backing stores over CDP after a GC. Against the
  blob trees, Madison Sq mid view:
  - Low: +6 MB (290.5 vs 284.3 MB);
  - High: +43 MB (738 vs 695 MB).
- **Tree-space vertex maths:** three applies the instance matrix before `positionNode`. Wind, girth and crown
  occlusion now read the raw attributes, and the offsets go through a per-instance `iXf`. Crown AO had been
  inactive in game.
- **Layout and age:** park trees are kept along the walks and the lawns are open (Madison Sq: 538 to about 210
  trees). 10% are veterans and 25% young fill, about 3.5× in trunk diameter. High is now about 0.33 M vegetation
  tris. Board: `docs/vegetation/layout_age_1500.jpg`.
- **Lawns:** a lawn mask baked from the chunks feeds a mottled CC0 turf overlay on every tier (one draw), plus grass
  tufts near the camera on High (14 m) and Ultra (22 m). Tree pits are on a board. Board:
  `docs/vegetation/grass_pits_1500.jpg`.
- **Park furniture:** exteriors' kit, behind an optional import, merged per 300 m cell. The board is partial:
  `docs/vegetation/park_dressing_partial.jpg`.
- **Wind:** a 3-frame strip with a pixel diff, `docs/vegetation/wind_strip.jpg`.

## Honest limits and open items
- **Low heap is still +17 MB over the blobs** (307 vs 290 MB; the stated live budget is ~300 MB, the gate 600). What
  remains is mostly 12 node materials (compiled programs) and the CPU copies of the LOD1 meshes. Next: one leaf and one bark
  material across species, through a texture array.
- **Ultra is 1.4–1.5 M vegetation tris and High 0.8–0.9 M** at the park. LOD1 casts shadows on High and Ultra. Next:
  a cheaper shadow proxy (LOD1 or impostor cards) for the shadow pass.
- Impostors are horizontal views only (no top views). Looking down from a high roof will show it.
- The pin oak uses a white-oak leaf scan, so its lobes are rounder than the pin oak's bristle-tipped lobes.
  The honey locust uses a pinnate sprig scan, not real locust leaflets.
- Wind is checked in motion only as a 3-frame strip in the lab, not as a video on a real GPU.
- Lamp and fence close-ups for the park furniture are still owed, and the engine still has to skip its own furniture (ENGINE_REQUESTS vegetation 3).
- The reference is DOCUMERICA 551772 (Bryant Park, October 1973, public domain): crowd-level planes, not a
  single-tree close-up. A public-domain or CC0 single-plane photo is still to find; the Commons API was
  rate-limited from here.
