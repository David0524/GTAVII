# Exteriors progress

## Milestone 1 (2026-12-10): material plan and board 1

**Plan.** [docs/plans/exteriors_slice.md](plans/exteriors_slice.md) covers:
- the eight 1974 buildings, with sources and confidence;
- the CC0 set per surface;
- the geometry kit list;
- the Ultra-only budget;
- the engine boundary. Engine agreed it; the hook spec is in ENGINE_RESPONSES on the engine branch.

**Built:**
- `src/world/exteriors/`: a pure-data facade grammar plus a fire-escape kit. It covers reveals, sashes, stone surrounds, arches, the cornice, the mansard and dormers, the 1974 shopfront and party walls.
- `content/exteriors/materials.json` and `tools/exteriors/materials.ts`: Poly Haven and ambientCG sets, encoded with engine's KTX2 encoder.
- Six sets encoded: red pressed brick, sooty brick, stone trim, terracotta, slate and black iron.

**Board 1:** `shots/exteriors/wu_facade.jpg`. The Western Union Building (186 Fifth Ave) from the NE corner of 23rd & 5th, HIGH vs ULTRA, at 20:50 and 23:00.

**Measured** (one building; SwiftShader CPU frame times are meaningless for the GPU):
- 19.8 k triangles, 39.7 k vertices, 11 draws, 80 openings;
- 42.7 MB of GPU textures: 8 sets at 2K albedo plus 1K normal/ORM;
- 23.4 MB added to the repo for the 6 new sets.

**What reads better on ULTRA:**
- real depth in the window reveals, round arches with keystones, and stone sills that cast shadow;
- string courses, a corbelled cornice, and a modelled fire escape;
- 1974 storefront piers and fascia;
- brick texture at street distance;
- the correct storey grammar (6 floors + mansard), against the procedural 10-floor box.

**Gaps against a real 1970s photo (honest):**
- **Too clean and too uniform.** The 1974 facade was black with soot, streaked under every sill and cornice, and its storefronts were cluttered with signs, awnings and gates. Vertex grime is a stopgap until engine's U3 masks.
- **Glass reads as flat black.** There is no reflection probe or interior behind it yet (engine U2 probes; interiors). The lit windows are flat cards.
- **Lighting is flat.** It's the WebGL2 proxy with GTAO on indirect light only, without the U2 lights, SSR or volumetrics. The facade looks matte and under-lit at dusk.
- **Board-injection artefacts.** Engine's procedural detail mesh (AC units) for this building can't be removed. Crowd and traffic differ between runs.
- **Not verified on WebGPU.** Headless WebGPU on SwiftShader renders near-black here. Engine accepts WebGL2 + `ultrapost=1` as the proxy.
- **No 1970s reference frame on the board yet.** The facade was read from a 2010 CC BY-SA photo, which is reference only and not shipped. A public-domain 1970s photo of the corner is still to find.
