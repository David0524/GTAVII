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

## Honest limits and open items
- **Low heap is +47 MB over the blobs.** This breaks the "no regression" rule. The causes are unpacked skeleton
  objects, the LOD0 meshes kept after the impostor bake, and CPU copies of the attribute arrays. Next fix: free
  all three on Low.
- **High is about 1 M vegetation tris,** and shadow passes multiply the draws (the scene total varies 552–888
  between runs; this is still under investigation). Planned: trim the LOD0 bark (twigs below 1.5 cm) and use
  impostor shadows.
- Impostors are horizontal views only (no top views). Looking down from a high roof will show it.
- The pin oak uses a white-oak leaf scan, so its lobes are rounder than the pin oak's bristle-tipped lobes.
  The honey locust uses a pinnate sprig scan, not real locust leaflets.
- Wind has not been checked in motion. It needs a video capture on a real GPU.
- No grass blades yet: the lawn is the engine's flat ground plus our wear decals. Tree pits are not yet on a board.
- The reference is DOCUMERICA 551772 (Bryant Park, October 1973, public domain): crowd-level planes, not a
  single-tree close-up. A public-domain or CC0 single-plane photo is still to find; the Commons API was
  rate-limited from here.
