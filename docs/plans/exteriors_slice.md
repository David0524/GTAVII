# Exteriors: the Madison Square slice (U3 "the block", content side)

Owner: exteriors (branch `claude/exteriors-madison-sq`). Date: 2026-12-10. Status: **milestone 1** (plan + board 1).
Parent plan: [ultra_tier.md](ultra_tier.md) §4 and §8 (U3). The ownership boundary with engine is in §6 below.

The goal is a frame of the slice that a casual viewer mistakes for a photograph at dusk, on desktop WebGPU Ultra.
**Low, Medium and High must not change at all**: every exteriors asset loads only at Ultra (§4).

## 1. The eight buildings (1974)

**How the slice was read.** Fifth Avenue and Broadway cross at 23rd Street. Taken literally, "E 23rd between 5th and
Broadway" is only the Flatiron's prow. So the slice is the eight buildings that frame the 23rd Street crossing. These
are the frontages that engine's four U3 cameras see (23rd & 5th at dusk, at night, wet at night, and the Flatiron prow).
**Oversight approved this set on 2026-12-10.** Where a building's 1974 state can't be verified, it is chosen plausibly and marked as such.

Game ids are the building ids in `public/data/chunks/`. Heights are NYC footprint LiDAR roofs above the road.

| # | Building (1974 use) | Address / game id | Built, architect | Facade (surfaces) | 1974 state and sources | Confidence |
|---|---|---|---|---|---|---|
| 1 | **Flatiron Building** (offices) | 175 Fifth Ave, id 436, 91.5 m | 1902, D. H. Burnham & Co. | Rusticated limestone base; buff glazed terracotta above; cast-iron/bronze storefronts; copper-green cornice | Standing, sooty, with period storefronts at the prow. PD: Library of Congress, Detroit Publishing Co. photos (c. 1903–10). 1974: NARA DOCUMERICA street series (PD) for street character, not this building. | High |
| 2 | **Western Union Telegraph Building** (offices, shops) | 186 Fifth Ave, SW corner of 23rd, id 3742, 31.1 m | 1883–84, Henry J. Hardenbergh | Red pressed brick; stone and terracotta trim; round-arched 2nd and 6th floors; carved panels; corbelled cornice; slate mansard with gabled terracotta dormers; fire escape on the Fifth Ave front | Standing (Ladies' Mile HD, designated later, 1989). Facts: newyorkbefore.com (7 storeys, 1884), Flatiron NoMad Partnership history page, Daytonian in Manhattan (Feb 2019). Facade read from a 2010 Wikimedia photo (CC BY-SA, **reference only, not shipped**). | High (grammar), medium (1974 storefronts) |
| 3 | **Fifth Avenue Building**, by 1974 the **International Toy Center** | 200 Fifth Ave, NW corner of 23rd, ids 4914–4917, ~61–66 m | 1909, Maynicke & Franke | Limestone and light brick, tripartite office block; Hecla Iron Works sidewalk clock at the Fifth Ave entrance | Toy Center since the 1950s. In 1968 a bridge over 24th St joined it to 1107 Broadway (outside the slice). Source: Wikipedia "Toy Center". Facade materials still to check against an LPC/HABS source. | Medium |
| 4 | **The 23rd Street fire site** (vacant or parking lot) | S side of E 23rd, east of Broadway, id 2814 (the game has a 4-floor stand-in) | — | Exposed party walls: sooty common brick, painted ghost signs, flashing scars where the floors were; chain-link fence; cinders and litter | The building burned on 17 Oct 1966; twelve firefighters died. Metropolitan Life owned the site and did not sell it for about a decade. Madison Green went up on the site in 1982. Source: Wikipedia "Madison Green". **Whether the site was a fenced lot or a parking lot in 1974 is unverified.** | Medium |
| 5 | Commercial loft | S side of E 23rd, id 2105, 22.1 m, 6 fl | 1910 (PLUTO) | **Chosen plausibly:** buff brick loft with limestone base and sills, steel-sash windows, an altered 1960s ground floor | Not verified: no PD photo found yet. Marked plausible, per oversight. | Low (plausible) |
| 6 | Walk-up / small loft | S side of E 23rd, id 1830, 16.2 m, 5 fl | 1920 | **Chosen plausibly:** red brick, stone lintels, a painted-over ground floor with a hand-painted sign band | Not verified; plausible | Low (plausible) |
| 7 | Loft | S side of E 23rd, id 2790, 28.7 m, 9 fl | 1900 | **Chosen plausibly:** brick and stone Romanesque-revival loft, arched top floor | Not verified; plausible | Low (plausible) |
| 8 | **24 East 23rd Street** (commercial) | S side of E 23rd, the stand-in site ids 357/358 (where the game models a post-1974 replacement) | c. 1894 cast-iron front on an older brick building | **Six-storey neo-Renaissance cast-iron front**, painted | Standing in 1974; demolished c. 2006. Source: Victorian Society NY cast-iron survey (vicsocny.org castironnyc, id 39). The survey notes a 4-vs-6-storey discrepancy; the cast-iron front itself is six storeys. | Medium |

Id 1350 (1900, 6 fl, between 2790 and No. 8) is context, with materials but no hero geometry. It was swapped out for No. 8 because No. 8 has a verifiable 1974 facade.

**Context, with materials but no hero geometry:**
- the Metropolitan Life Tower (ids 4651–4658; in game the parody "Megapolitan Life");
- 180–184 Fifth Ave (id 3665, 1873 cast-iron loft, south of No. 2);
- No. 669 (the 5-floor building west of No. 2 along 23rd);
- Madison Square Park's edge (kerb, railings, lamps).

**Source rules.**
- Public domain only for anything that drives shipped content.
- Reference-only material is used for authorship and never ships. That covers modern CC BY-SA photos, LPC reports and Municipal Archives tax photos.
- Modern street photos are never traced: signage, cars and trees are 2020s.

**Next research step (milestone 2):**
- pin down buildings 5–8 and the fire site's 1974 state from NYPL Digital Collections and the 1940s tax photos (reference);
- check for a PD 1970s photo of the 23rd/5th crossing (DOCUMERICA, LoC) to use as the board's reference frame.

## 2. CC0 materials per surface

The manifest is `content/exteriors/materials.json` (sources, tile sizes, tints). `tools/exteriors/materials.ts` encodes
each set with engine's KTX2 encoder into `public/textures/exteriors/<id>/`. Credits are in `docs/CREDITS.md`.

Every set is CC0: Poly Haven (PH) or ambientCG (aCG). The grime is not in the textures:
- soot, staining and wetness are layered on top (vertex grime now, engine's wetness and masks later);
- the textures carry only the surface's own variation.

| Surface | Set (source) | Tile | Used on | Stage |
|---|---|---|---|---|
| Red pressed brick | `brick_red_pressed` (PH red_brick) | 1.4 m | No. 2, lofts 5–8 | **encoded (board 1)** |
| Sooty common brick | `brick_sooty` (PH red_brick_03) | 1.0 m | party walls, light courts, the fire site | **encoded** |
| Stone / cast-stone trim | `stone_trim` (aCG Concrete012, pink-grey tint) | 1.2 m | surrounds, sills, courses, cornice caps | **encoded** |
| Unglazed terracotta | `terracotta_unglazed` (aCG GlazedTerracotta001, roughness raised) | 0.9 m | friezes, dormer gables | **encoded** |
| Slate | `slate_roof` (PH roof_slates_02) | 3.0 m | mansards, dormer cheeks | **encoded** |
| Black iron, rusting | `iron_black` (aCG Metal021) | 1.0 m | fire escapes, railings, cresting, fascia caps | **encoded** |
| Painted brick | `brick_painted` (PH painted_worn_brick) | 1.8 m | ghost-sign party walls, taxpayers | planned |
| Limestone | `limestone_ashlar` (aCG Concrete034); joints as geometry | 1.5 m | Flatiron base, 200 Fifth | planned |
| Buff glazed terracotta | `terracotta_glazed_buff` (aCG GlazedTerracotta003) | 0.9 m | Flatiron shaft | planned |
| Brownstone | engine `brownstone` (aCG Bricks066, tinted), reused | 2.4 m | stoops and fronts if any | reuse |
| Cast iron (painted) | engine `cast_iron_painted` (aCG PaintedMetal012), reused | 1.5 m | storefront piers, 1974 fascias | reuse (board 1 uses it) |
| Granite kerb | `granite_kerb` (PH granite_tile) | 2.3 m | kerb face and top | planned |
| Asphalt, dry | `asphalt_dry` (PH asphalt_02) | 3.0 m | roadway | planned |
| Asphalt, wet | the same set plus engine's wet term (darker albedo, roughness 0.05–0.15, puddle mask feeding SSR) | — | roadway at night / rain | engine request |
| Asphalt, patched | `asphalt_patched` (PH road_damaged) | 2.2 m | kerb lanes, utility trenches | planned |
| Setts through asphalt | `setts_through_asphalt` (PH cobblestone_embedded_asphalt) | 1.9 m | worn patches (Belgian block under 1974 asphalt) | planned |
| Concrete sidewalk | `sidewalk_flags` (PH concrete_pavement), retiled to 5 ft flags | 1.52 m | sidewalks | planned |
| Vault doors / hatches | `vault_plate` (PH metal_grate_rusty) | 0.5 m | sidewalk cellar doors | planned |
| Manhole covers | decal plus a modelled rim (kit), on the `iron_black` set | — | roadway | planned |
| Storm grate | `grate_storm` (aCG Grate002) | 1.0 m | kerb inlets | planned |
| Window glass | untextured: dark, roughness 0.06; lit rooms get a warm emissive flag driven by the street-lights wave | — | all sashes, shop glass | board 1 |
| Sash paint | untextured, dark brown-black, roughness 0.55 | — | window frames | board 1 |

## 3. Geometry kits

Pure data, in `src/world/exteriors/` with no three.js import. Engine's hero-block hook can run it in the chunk worker.
The output is one buffer per material key, so the whole slice is about 11–16 draws, not one per piece.

**Done in board 1 (`kit.ts`, `facade.ts`, `fireEscape.ts`):**
- the face-frame kit: walls with rectangular or round-arched holes, boxes, bars, strips, baked vertex grime;
- reveals as geometry (0.24 m): jambs, head or arch soffit, sill bed, with occlusion graded into the reveal;
- 1-over-1 double-hung sashes with a meeting rail, plus arched fanlights;
- stone surrounds, keystones, lintels, sills with ears, string courses that wrap the corners, carved panels;
- a corbelled brick cornice with a terracotta frieze, modillions and a projecting cap;
- a slate mansard, hipped at street corners, with gabled dormers and iron cresting;
- the 1974 ground floor: piers, bulkheads, recessed plate glass, transoms, mullions, sign fascia, drip cap;
- a modelled fire escape: grated platforms, wall brackets, railings with balusters, alternating stairs with handrails, and a drop ladder;
- party walls exposed above the neighbour's roof, with coping.

**Still to build:**
- limestone ashlar with geometric joints and a rusticated base (Flatiron, 200 Fifth);
- the Flatiron's prow and curved corner, its oriel bays and its cornice;
- cast-iron loft fronts (columns, capitals, panelled spandrels) for buildings 5–8;
- ghost-sign party walls and the fire site (fence, rubble and cinders, bare floor scars);
- roof kit: water tanks (the engine already has them; re-dress at Ultra), bulkheads, chimneys, parapets;
- a storefront kit shared with interiors (awnings with real fabric sag, roll-down gates, neon brackets). Signs stay engine/narrative;
- **street props** (glTF, one instanced draw per kit):

| Prop | Source |
|---|---|
| fire hydrant | PH `fire_hydrant`, repainted to NYC 1974 colours |
| trash can | PH `metal_trash_can` (galvanized, period-exact) |
| mailbox | modelled |
| newsstand | modelled, with parody papers from narrative |
| cobra-head and twin-globe lamp posts | modelled, matching engine's lamp field positions |
| phone booth | modelled; 1970s aluminium booth with a parody "Bell"-like mark |
| parking meter | modelled |
| manhole covers, steam pipe stacks | modelled |
| litter and newspaper decals | — |
| optional dirty snowbank remnants | — |

## 4. Budget (Ultra only; High/Medium/Low = zero)

| | Ultra slice budget | Board 1 measured (one building) | Notes |
|---|---|---|---|
| GPU texture memory (exteriors sets) | **≤ 160 MB** of the slice's 600 MB (ultra_tier.md §4; interiors hold 192 MB) | **42.7 MB** for 8 sets: 2K albedo plus 1K normal/ORM, about 5.3 MB per set | 2K normal/ORM only for the ~6 sets seen within 10 m; the rest at 1K. Streamed by texel density once engine's streamer lands: nothing in the city at 2K. |
| Repo size (KTX2, 3 tiers) | ≤ 90 MB for ~20 sets | 23.4 MB for 6 new sets | Masters are gitignored. |
| Hero facade triangles | **≤ 400 k** for 8 buildings at LOD0 (< 60 m); LOD1 drops sashes, balusters and modillions (~-60%) | **19.8 k** (No. 2) | The Flatiron is the big one, ~120 k estimated. |
| Hero facade vertices | ≤ 0.9 M (44 B/vertex → ≤ 40 MB VRAM; a 1-byte grime channel later halves the colour cost) | 39.7 k (1.7 MB) | |
| Draw calls | ≤ 16 for every hero facade (merged per material across buildings), + ≤ 12 instanced prop kits | 11 | |
| Props | ≤ 80 k triangles, instanced | — | |
| Shadow casters | facades + fire escapes in the cached CSM; glass excluded | as budget | |
| CPU build | ≤ 15 ms per building in the worker | ~3 s including texture fetch and transcode in the board injector; the geometry alone is a few ms | Measure in the worker once hooked. |

**Why the Ultra frame shows ~2× the draws and triangles of High** (engine's breakdown, 2026-12-10; board 1: High 3.39 M tris / 588 draws, Ultra 6.54 M / 1,120):

| Item | High → Ultra | Effect on the board's renderer.info |
|---|---|---|
| **GTAO normals pre-pass** | none → a full redraw of the visible scene | **≈ 1× the scene's draws and tris**: the bulk of the doubling, because renderer.info counts both passes. Engine plans a depth/normal-only override material: the draw count stays, the cost drops. |
| lod0 radius (full-detail chunks) | 700 → 1000 m (~2× the area) | more buildings at LOD0 |
| props / detail radius | 450 → 700 m / 250 → 400 m | more water tanks, AC units and fire escapes |
| sun cascades | 3 × 2048 → 4 × 4096; far cascades cached | spiky on refresh frames, not steady |
| TRAA + AO resolve | a few full-screen quads | negligible draws |
| crowd / traffic caps | the same (400 peds, 150 cars) | — (boards now run `sim=0`) |
| **exteriors hero facade** | 0 → 11–15 draws, 20–22 k tris per building | small |

Exteriors' own budget lines above count only exteriors geometry. On the board, the GTAO pre-pass is a separate line: "Ultra GTAO pre-pass ≈ 1× scene draws".

**No-regression guarantee:**
- the hero path runs only when `quality === 'ultra'` (engine's gate);
- at Low/Medium/High no exteriors texture is fetched and no exteriors mesh exists;
- the procedural shell stays as it is;
- the boards carry High next to Ultra so this stays measured.

## 5. Boards

Every milestone gets a board in `shots/exteriors/`: HIGH next to ULTRA, the same camera, dusk (20:50) and night (23:00).
The rig is `tools/exteriors/board.ts`, composed by `tools/exteriors/compose.py`, with its report in `<board>.json`.

**What the boards can and cannot show yet:**
- **WebGPU is not verified here.** This container's headless WebGPU (SwiftShader) renders near-black (engine saw the same, PROGRESS.md). The boards render on **WebGL2** with `ultrapost=1`, engine's test override for the U1 TRAA+GTAO path. Frame times are SwiftShader CPU times, not GPU numbers.
- **Until engine's hero-block hook exists, the Ultra column is a runtime injection:**
  - `tools/exteriors/inject.ts` builds the facade with the page's own three;
  - it takes street-lamp light through the world prop material's lamp node;
  - it collapses the procedural shell's triangles in the streamed chunk;
  - the engine's procedural `detail` mesh (AC units, its own fire escapes) can't be collapsed, because its CPU arrays are released after upload.

  None of this ships.

Board 1: `shots/exteriors/wu_facade.jpg` (the Western Union Building), described in docs/EXTERIORS_PROGRESS.md. Engine answered requests 1–5 (ENGINE_RESPONSES, engine branch): the hook gains `materials`, and WebGL2 + `ultrapost=1` is the accepted board proxy.

## 6. Boundary with engine

**Exteriors owns:**
- `content/exteriors/**`, `src/world/exteriors/**`, `tools/exteriors/**`, `public/textures/exteriors/**`;
- the exteriors rows of `docs/CREDITS.md`, this plan, and `shots/exteriors/`.

**Engine keeps:**
- the renderer (TAA, SSR, GTAO, probes, lights, volumetrics, tonemap);
- `src/render/**`, `src/engine/**` and the World/meshBuilder hook;
- the KTX2 pipeline and the streamer, and tier selection.

Requests go in `ENGINE_REQUESTS.md`:
1. **Hero-block hook.** At Ultra, for listed building ids, replace the shell with exteriors' MeshArrays per material (uv in metres, colour = grime). It should drop the shell, plugs and procedural detail for those ids, and keep physics on the shell footprint.
2. **Lamp field on exteriors materials.** `applyLampLight` exported or exposed, instead of borrowing the prop material's node.
3. **Wet term and puddle mask** on exteriors ground sets (feeds SSR), and **soot/streak masks** in the facade layer (world-space streaks under sills and cornices). The vertex grime is the stopgap.
4. **Streamer by texel density** for `public/textures/exteriors/` (2K only within ~10 m).
5. A working **WebGPU capture path** for boards (a real GPU runner), or a confirmation that WebGL2 + `ultrapost=1` is the accepted proxy.
