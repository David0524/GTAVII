# INTERIORS_PROGRESS: what's behind the doors

Source of truth for the interiors workstream (branch `claude/interiors-tenderloin`). Read it
first and update it last.

## Status
| Item | State |
|---|---|
| Door/frontage index for every building (`tools/interiors/buildIndex.ts`) | **Done**; coverage below |
| Kit, baked lighting, TSL uber-material, worker builds | **Done** (v1) |
| Tier B generators (30 kinds) | **Done** (v1). Every kind builds; 0 failures over all ~11,000 units |
| Streaming (30 m), portal culling, doors, colliders, power, slots, markers | **Done** (v1). Shown in the test scene |
| `?interiors=1` test scene (street block with facade cuts, gallery, overlays) | **Done** (v1) |
| Tier A heroes | **Hotel Corwin v1 done** (lobby, fire stair to roof, Teddy's 9F with the act 1 portrait, 11th-floor rooms 1104/1112, shared bath, a window to the Empire State checked by sightline). Other heroes next |
| Tier C window shader | **v1 done** (`src/interiors/windowRooms.ts`), shown on test-block facades. Engine integration pending (request 6). GPU cost not measured (no GPU here) |
| Reference library (interiors) + 5-grade condition boards | **v1:** 96 reviewed interior references in the shared `references/catalog.json`. Grades 0–4 are implemented (see the grade board); side-by-side boards against references are next |
| Subway stations and tunnels, homes, hospital, booking room | Not started (new requirements) |
| Walk-in frame sequences | **v1 done:** diner, bar, loft, tenement to roof, Corwin lobby, Corwin 11th-floor window (`docs/interiors/*.png`). Phone numbers are pending the user's device |

## Slice hero shops (beauty, pawn, bodega): approved for the post-9.4 delta
- Limits (oversight, 2026-12-23): High 45k and Low 20k vertices a shop; draws and card pages no higher than `docs/interiors/slice_beauty_pawn_v5.jpg`.
- Head: **22f3223c** (4bc8bd5f plus every occupant facing the right way and face light at Corwin's desk; `npx tsx tools/interiors/slotScan.ts` checks 304 units and exits 1 on a fault). Vertices in the street at 200 Fifth, High / Low: beauty (b4914s5) 41.5k / 18.1k, pawn (s6) 28.4k / 14.6k, bodega (s8) 43.5k / 19.2k. The bodega was over too (gallery unit 56.3k / 27.3k) and was trimmed with the salon. The gallery's bodega is a larger unit and still reads about 22k on Low; it is not one of the slice shops.
- PERF's frame-time A/B was agreed with 80745399 as its B side (board `docs/interiors/slice_hdr_v6.jpg`). This head has fewer vertices on Low and in the bodega, and Corwin's oxblood lower wall band; draws and pages are no higher.
- Blocked on engine: the sidewalk surface runs under the buildings and shows through shop floors (`docs/interiors/slice_doorways_v1.jpg`). Every street run of a shop now includes a picture from its doorway and one looking back at the door.
- Asked sim (2026-12-23): its occupant list skips many ordinary roles, so those places are empty in game, among them `counterman` (the bodega's counter) and `beautician`. Slots named after a story character are never filled; they are only marked positions (Nick's booth at the Iron Gate, the Varelas office desks).
- Counter customers now sit on their stools facing the counter (none on a torn seat). Nick's and Eleni's desks at Varelas Co. face the door, with their chairs behind them and seated slots. The Garden's back corridor has an empty `augustus_kitt` slot at the PROMOTER door (it replaces `public_promoter`).
- Penn Station is back in the arena on 8th Ave (building 4188, door at x -863.07, z -727.06). The pin to 1137 was an interiors mistake of 3 Dec (Carmen's commit), not the renumbering. `tests/interiorsPins.test.ts` compares every pin with its street and cross streets and checks each hero door is cut through its wall.
- Story release: branch `claude/interiors-story-rooms` on engine 83fe5015, b9317e9d (Penn alone) and a72a1c86 (gallery, lower concourse, Garden lobby, arden_back_stairs), without the shops.
- Carmen's flat moved to building 1137 (Penn South, 8th Ave and W 26th; door on the lawn side, x -916.11, z -253.21), slots carmen_table, carmen_guest, carmen_visitor, carmen_stove. Old saves: `src/interiors/movedRooms.ts` relocateSaved(), to be called once by the save schema's v2 to v3 migration (engine).
- To walk on the merged build before calling them playable: Penn (8th Ave door, stairs, concourse, lockers, 7th Ave exit and back), the whispering gallery, the Garden lobby.
- Penn's stair down needs the engine's ground cut under buildings; the 7th Ave stair needs the cut-out in public/data/interiors/below/-4_-4.json (ENGINE_REQUESTS 12, not read by the engine yet).
- To do when engine's ground cut lands: re-shoot the doorways, then oversight takes the branch head.
- Next, low priority: vary roughness (worn floor paths, glossy tile, reflecting chrome, dust on the pawn's top shelf); round vanity bulbs with a hot center and falloff.
- Recheck after engine's exposure and lamp white-balance fix, no tuning before it: the dark lower halves of Teddy's room and Arden. Arden keeps its dark wallpaper.

## W 23rd St row (exteriors' new fronts, Nos. 14 to 22)
- Layout: `src/interiors/slice.ts` row(), from exteriors' `docs/exteriors/row_bays.json`: the narrow bay is a stair door, the wide one a shop with its door in the middle. No reveals of ours; the fronts are exteriors'.
- Built (`src/interiors/gen/rowShops.ts`, board `docs/interiors/w23_shops_v1.jpg`, gallery only): No. 14 hardware, No. 16 shoe repair, No. 18 coffee shop. High 45k / Low 20k vertices a shop at most.
- No. 20 men's clothing and No. 22 barber shop (2026-12-23, `src/interiors/gen/rowShops2.ts`, board `docs/interiors/w23_shops_20_22_v1.jpg`).
- Light (`rowLight`): by day the show window lights the front and the lamps drop to 42%; in the evening the lamps carry the room and are 1.25 to 1.6 times as strong as before. All five, day beside evening: `docs/interiors/w23_shops_v2_day_evening.jpg`.
- No. 18's back counter has steel sheets, a range, a stained hood and plates.
- Next, in exteriors' order: buildings 1462, 2833, 1865, 2105 ...

## Story rooms
- **Every story room can be walked to** (2026-12-23): `npx tsx tools/interiors/reachRooms.ts origin/claude/sharp-maxwell-jnb6hr` walks each of the 49 rooms from its street door and lists shut-off, hollow or floorless places; `--cams file.json` then `capture.ts rooms file.json outdir` takes one picture per room (`docs/interiors/room_check_1.jpg` to `_3.jpg`). It does not cover the street or engine's ground.
- **Story rooms are kept clear** (2026-12-23): `tools/interiors/clearHeroes.ts` (end of every index build) shortens, shuts or takes out any generated unit whose rooms or walls stand in a story room; `reachRooms.ts` loads the neighbors and fails on any that do. Before it, 16 of 49 rooms had a neighbor's walls inside.
- **New places** (2026-12-23): a boiler room under the Corwin lobby (M29, `cine.m29_open` opens the firebox), a trunk room off the Arden's back stairs, seats at Lisle's conference table, standing room behind the Velvet Moon's last row. Board of the Feld street hall: `docs/interiors/feld_hall_v3.jpg`.
- **Feld loft v2** (2026-12-23): sewing stations, cutting table, work bins and a dressed hall. Board `docs/interiors/feld_loft_v2.jpg`.
- **Brick, tile and mirrors** (2026-12-23): brick is laid in common bond at true size, subway tile is 6 x 3 in, and shop mirrors show a soft reflection that moves with the camera. Building 2814 (E 23rd St) is a vacant lot with no rooms.
- **Entry spike** (2026-12-23): drawing a room's cards and sending whole 2048 pages to the GPU used to land in one frame. Cards are now drawn about 3 ms a frame, card pages are made empty, and only changed cards go up, at most one 512 square (High) or 256 square (Low) a frame. The card mesh appears once all its cards are up; `stats.pending` counts rooms still drawing. `npx tsx tools/interiors/entrySpike.ts <unit id>` measures it (byte counts are exact; its ms are software GL and only good for comparing).

  | worst single frame | before | after |
  |---|---|---|
  | W 23rd hardware shop, High: textures, streaming in | 209.7 MB (includes the shared arrays, which the title warm pass normally sends) | 1.05 MB |
  | same, walking to the door | 33.6 MB | 1.05 MB |
  | same, install | 526 to 762 ms | 12 ms |
  | same, Low: textures, any phase | 15.2 MB | 0.52 MB |
  | Shamrock Rail, High: textures / install | 33.6 MB / 49 ms | 1.05 MB / 4 ms |
  | Penn concourse, High: textures / install | not measured / 190 ms of card drawing | 1.05 MB / 22 ms |

  Follow-up the same day: the goods picture is painted at the title, long shelves are drawn at half size, so one card takes 18 ms at most here (High; 9 ms on Low). On WebGPU (`--webgpu` with PERF's probe) the same walk uploads at most 1.05 MB of texture a frame, with no errors.

  Left over: vertex buffers reach 7.8 MB in a frame when a block of shops first shows, and Penn's install is 22 ms (its cells).
- Moved since f26acecf: Corner Pocket to building 2092 (W 40th St, 8th-9th Aves, south side), Herald Square's entrance behind its doorway. Both in `movedRooms.ts`.
- Abend's street door keeps hours, 10:00 to 02:00 (`HERO_HOURS` in `indexFormat.ts`), with a `clerk` slot for the same hours.
- Known, for later: 597 units have a step of more than 3 cm between the floor and the pavement at the door (engine's count).
- Head: **97df644c**. All 48 interiors listed in narrative's content resolve to a built room: `npx tsx tools/interiors/contentRooms.ts <ref>` (exit 1 on a missing one).
- New: `interior.gc_whispering_gallery`, `interior.grand_central_lower` (both inside the Grand Central hero) and `interior.garden_lobby`. Board `docs/interiors/gc_whispering_v1.jpg`; dimensions, sources and what is unverified in `docs/interiors/GC_WHISPERING_GALLERY.md`.
- **Penn Station stands in the wrong place.** It is pinned to building 1137, a 1963 apartment slab at 8th Ave and about W 26th St; its address is 8th Ave and W 33rd St. The building ids were renumbered after the pin. The right building is 4188 (the arena's 8th Ave front). Not moved: other teams may have built around it. Waiting for oversight.

## Coverage (measured, `docs/interiors/coverage.json`; playable bounds from `src/shared/bounds.ts` after the shrink)
| Metric | Value | Target |
|---|---|---|
| Commercial frontage (PLUTO use 4/5/6/7/10) with an enterable unit | **73.5%** (38.0 of 51.7 km) | ≥ 70% (oversight, superseding the brief's 40%) |
| Ground buildings with a reachable roof | **54.0%** (1,656 of 3,067) | ≥ 50% (superseding 25%) |
| Ground buildings with any enterable door | 75.8% | — |
| Units in bounds | 6,637 (4,623 shops, 2,014 cores) | — |
| Tier C windows | shader built; 100% of street-facing upper windows on test shells. City-wide needs the engine facade pipeline | 100% |
Not yet verified: "unlocked apartments on every residential block" and "a gameplay hook on
every block". Both need a per-block report.

Roofs are reached by: tenement, SRO, loft and apartment stair cores (≤ 16 floors), fire-stair
towers in office and hotel lobbies (≤ 14 floors), and a ship's ladder in the back room of deep
shops in buildings of 3 floors or fewer.

## Build cost (measured, `docs/interiors/stress_low.json`)
Node, one thread, desktop container CPU, every unit in the index. **These are not phone
numbers**; expect phones to be roughly 3–5× slower.
- Low quality: p50 2–50 ms by kind. The worst p95 values are union hall 82 ms, pool hall 62 ms,
  bar 47 ms and liquor 28 ms (after goods were simplified on Low).
- Triangle counts at p50 range from 1.5k (apartment lobby) to 16k (union hall).
- In the headless SwiftShader browser, about 11 interiors resident at the Corwin block took a
  worker build average of 146 ms (max 428 ms) and 1.8 s from request to ready. That's
  software-rendered and CPU-starved; real devices are pending.

## Architecture
```
tools/interiors/buildIndex.ts  frontage probe (sidewalk/plaza beside an edge, nearest OSM street), collinear-edge merge,
                               bays, kinds by PLUTO use, style and 1974 district, two-pass depth fit, doors, hours, roofs
public/data/interiors/index.json  compact wire format (src/interiors/indexFormat.ts)
src/interiors/facade.ts        facadeOpenings(): the one definition of door/alcove/window/transom holes
src/interiors/layout.ts        stair core and tower layouts, roof hatches (shared with the engine)
src/interiors/kit/             Kit (tessellated walls with openings, boxes, stairs with ramp colliders, doors, portals,
                               lights, slots, markers), materials (period palette), props (period prop library)
src/interiors/gen/             common (shop shell), food, retail, vertical (tenement/SRO/loft/apartment, roof,
                               fire tower, ship's ladder), halls (lobbies, garage, church, union hall, cinema, upstairs)
src/interiors/bake.ts          per-vertex lamp rgb + window light, portal-gated, occupancy shadows and AO, one-bounce fill
src/interiors/runtime/         material.ts (TSL, procedural patterns, filtered), Interiors.ts (stream/cull/doors/physics)
src/interiors/worker.ts        builds off the main thread
src/interiors/test/            testScene.ts (?interiors=1), testShell.ts (reference facade cut)
tools/interiors/capture.ts     gallery and screenshot rig; stress.ts builds every unit
```

## Decisions
- **The index is precomputed; interiors are generated at runtime.** Doors must be known before
  chunk meshes exist (to cut facades), and coverage has to be measurable offline. Geometry is
  generated in a worker, and nothing is shipped but a 1.5 MB index.
- **Unlit, baked interior material.** Interiors use no scene lights. Lamp and window light are
  baked per vertex in the worker; uniforms scale them for opening hours, brownouts (dim flicker,
  off) and time of day. This is cheap on mobile and the sun can't leak through walls. The cost is
  that characters need an indoor light scale (request 4).
- **Portal culling by cells.** Each room and floor is a cell. Street portals face outward, and
  culling recurses with screen-rect clipping. Roof dressing is an "outdoor" cell.
- **Doors open automatically when unlocked.** Street doors lock outside hours, and residential
  street doors are about 40% unlocked (period buzzers were often broken). Apartment doors carry a
  `key.<unit>.<label>` id for inventory keys.
- **Upper-floor windows in halls, apartments and lofts look out through the engine facade's
  culled back face.** No facade hole is needed for looking out; Tier C covers looking in.

## Known issues (honest)
- Showroom and clothing rails read as solid striped walls at the door view (racks too dense).
- Cinemas are too dark; stair halls are dim from the door. Exposure needs a pass against
  references.
- Some prop faces z-fight (fixed for booths; needs a sweep).
- Bars and taverns are generic: no tin-ceiling and back-bar variety yet, and no brand-free period
  signage set.
- Office and hotel elevators are decorative (except the planned Corwin elevator, request 5).
- No interior reference library yet, so the period critique is from knowledge, not from boards.
- Coverage counts unit width against frontage length; corner overlap is not double counted.

## Evidence (headless SwiftShader; layout and visuals only, no performance claims)
- `docs/interiors/gallery_v1_allkinds.png`: one seeded interior of each of the 30 kinds, viewed from the door.
- `docs/interiors/walkin_diner_bar_loft_v1.png`: 8 m → 1.5 m → threshold → 3 m inside. Interiors are resident and visible
  through display windows at 8 m (streaming starts at 30 m), so nothing pops.
- `docs/interiors/walkin_corwin_v1.png`, `docs/interiors/corwin_11th_window_esb_v1.png`: the Empire State's setback shaft is
  framed in the 11th-floor window. Sightline data: `docs/interiors/corwin_sightline.txt` (clear above 150 m from the north face's
  west half only).
- `docs/interiors/climb_tenement_to_roof_v1.png`: street → lobby → floors 1–4 → roof (`inside()` reports the right cell at every stop).
- `docs/interiors/tierC_night_vs_brownout_v1.png`: 21:30 normal power vs `setPower('all','off')`.

## Gallery critique v1 (honest)
Reads as 1974:
- the storefront grammar: recessed glazed entries, display beds, transoms, mullions;
- diner counters with chrome stools, booths and menu boards; tenement halls with two-tone dado, bare bulbs and dog-leg stairs;
- tin ceilings in older units, fluorescent remodels in newer ones;
- through the window, AC units, blinds at random drops and dark offices at night.

Reads as a modern kit or is wrong:
- Surfaces are too clean and flat: the wear is noise, not decals (no water stains, peeling paint or nicotine gradients).
- Props are boxy (stools, booths and chairs are boxes and cylinders), and there's no signage text.
- Rails at the showroom door read as walls. Cinemas are too dark.
- The lighting is plausible, but there's no bounce colour and no specular on linoleum or chrome beyond a fake environment term.
- Nothing has been compared to period interior photos yet: there are no interior references in `references/`. Building
  the HABS and DOCUMERICA interior library is the next step before any "looks right" claim.

## Interior reference library v1 (`tools/refs/collectInteriors.ts`, collected by a helper, reviewed by hand)
- 96 interior entries:
  - **Gottscho-Schleisner** (LOC, "no known restrictions on publication"): 1930s–60s restaurants, bars, hotel and office lobbies, all condition 3;
  - **DOCUMERICA** (public domain): subway in 1973–74, condition 1;
  - **HABS** (no known restrictions on US Government images): 451/455 Madison Ave rooms, condition 4.
- Each entry is tagged by topic, condition (0–4) and a `reviewed` note. Rejected:
  - 14 outdoor or storefront shots;
  - 10 near-duplicate carved-panel close-ups.
- **Gaps:** SRO rooms, tenement halls, diners and lunch counters, walk-up stairwells, garment lofts and worn or derelict
  grades are missing. Those are exactly what the Corwin and most of Tier B need. Next searches: DOCUMERICA housing and
  "welfare hotel" sets, HABS tenement documentation (97 Orchard St), and NYPL public-domain items.
- **Caveat:** HABS rights say "images copied from other sources may be restricted". The 8 HABS items kept are HABS
  survey photographs dated 1962–1977, not copies from other sources.

## Grade and Corwin boards v1–v2 (against references)
- `docs/interiors/grades_vs_refs_v1.png`: the same diner at grades 0–4 above reference exemplars (1, 3 and 4; there are no 0 or 2
  exemplars yet).
  - **Verdict:** the steps read, but too subtly. In the references, grade 3 is chandeliers, columns, patterned carpet and
    linen, and grade 4 is carved panelling and coffered ceilings. Our recipe changes colour, stains and mouldings but
    not the furniture, fixtures or ceiling. Next: grade-driven fixture and furniture sets (chandeliers and pendants vs
    bare bulbs, linen vs formica, carpet vs linoleum, panelling vs paint) and a derelict set (boarded windows, stripped
    fixtures).
- `docs/interiors/corwin_vs_ref_lobby_v2.png`: the Corwin lobby rebuilt against the Aberdeen Hotel lobby (17 W 32nd St,
  1941, a block away). It now has the recessed desk window with pigeonholes and a 1970s wire grille, square columns,
  uplight bowl pendants (one dead), a patterned carpet with a threadbare path, sofas and lamp tables, a picture and a pale
  patch where one hung, and the mailbox bank and clock on the back wall.
  - **Verdict:** the plan and fixtures now match the period. Still flat: no carpet pattern detail at distance, vinyl aliasing,
    no pattern on the bowl undersides. The ceiling cove and cornice are missing. Exposure is darker than the reference by
    design (1974 worn vs 1941 new), but it may be too dark on a real display.

- `docs/interiors/walkin_corwin_v2.png`: the walk-in with lobby v2. The interior is resident at 8 m (15 live); the street door swings
  open as you approach; inside you see the desk window grille, sofas and lamp table. 16 cells visible, 76 draws, headless.
- `docs/interiors/grades_board_v2.png`: grade-driven fixtures. Derelict rooms are dark, boarded and lit by bare bulbs; pristine rooms get chandeliers,
  panelling and linen.
- Tier C: `interiorRoomNode()` is ready for FacadeMaterial (request 6b).

## Art slots in the narrative prompt queue
- Six Corwin slots are queued (narrative commit c88da12, `assets/prompts/sources/interiors.json`); files arrive as `int_<id>.png`, to ingest to `art/interiors/<id>.png`.
- **Ingest TODO:** draw the July 1974 date grid in-engine on `teddy_calendar` (the generated image has an empty grid; 1 July 1974 was a Monday).
- The notice text uses "MGMT." to match the Corwin's exterior sign.

## Tier C cost (honest)
- `docs/interiors/tierC_cost_swiftshader.json`: 17,373 windows on the test block at 21:30, 1280×720, render plus a forced readback,
  median of 12 frames. With Tier C: 994 and 1,048 ms. Without: 1,026 and 1,016 ms. The difference is inside SwiftShader's
  run-to-run noise (about ±5%), so this proves nothing about GPU cost. The engine's new `lodFade` (a 4 → 1.5 px bay fade) widens
  the near-LOD band, so the brief's ≤0.3 ms at 1080p still needs a real GPU: the Vercel build with `?hud=1` on the user's
  phone, or any desktop GPU.

## Sim door hand-off
- Street ↔ interior traffic per kind lives in the sim (`src/sim/doors.ts` on claude/nice-sagan-2jh4m2, from our table). It's tunable at
  runtime through `sim.setDoorRates()`.
- Interiors' side, still to wire: on `pedEnteredDoor`, fill a slot by role in resident interiors; offer `exitFromDoor`
  candidates from slots. Residential doors never take passers-by.

## Every building has a door (user feedback via oversight)
- **Assertion:** `buildIndex.ts` throws unless 100% of ground buildings in bounds have at least one door. Result: **3,072 / 3,072**.
  The enterable share is unchanged: 75.9% of buildings, 73.6% of commercial frontage, 53.9% with roofs.
- **Locked or decorative entrances** (`kind: 'facade_only'`, `locked: true`, `enterable: false`) for the 742 buildings with no enterable
  unit, plus freight or service doors on long frontage the units leave bare. Each sits on its real frontage at sidewalk height
  from `heightAt`.
- **Period styles** (`DoorRec.style`): stoop (with rise) on walk-up tenements; vestibule on apartment, SRO, loft and hero entrances;
  brass double doors on office and hotel towers, revolving on 1920s–50s towers of 15+ floors at grade 3+; freight on lofts;
  church; garage; boarded at grade 0. Shops get `nightGate` for a roll-down gate outside hours.
- **Honest caveat:** 576 buildings in bounds have no street frontage. 158 get a rear door onto a yard or lot. The other 418
  are hemmed in on every side by other footprints (back buildings, split lots). They get `style: 'internal'` with
  `via: <adjoining building id>`, so nothing is drawn into a wall. **Visible street or yard entrances: 2,654 of 3,072 (86.4%);
  the remaining 13.6% are reached through a neighbour.**

- Back buildings (`internal` doors): oversight confirmed that no alley or areaway geometry is needed. Story places resolve only to buildings
  with street frontage, so none of them carries a mission.
- Furniture form v2: the shared sofa and armchair props now have skirts, tapered legs, piped cushions and rolled arms
  (`Kit.tube`). They're used by every lobby, apartment and hotel generator (`docs/interiors/armchair_v2.png`).

## Aligned with the engine's pipeline and facade grid (E16)
- **Index regenerated** on the engine's new building ids: 3,078 ground buildings, every one with a door (assertion holds). Enterable: 75.4%
  of buildings, 72.9% of commercial frontage, 54.7% with roofs. The Corwin still resolves to 1255 Broadway.
- **Shared floor height:** `floorHeight()` from `src/shared/facade.ts` sets every building's `fh`.
- **Upper-floor windows** in apartments, lofts, tenement halls and Corwin rooms now sit on the engine's bay grid
  (`bayWidth`, `sillFrac`, plus FacadeMaterial's window fraction). Each unit stores `ringU`/`ringDir`, its position along the outer
  ring from vertex 0, which is the facade shader's u. Checked: 1,587 sampled window centres sit mid-bay, 0 off-grid. Whether they
  line up with the engine's drawn windows is verified only at merge, since both use the same chunk ring.

## Next
1. Hero: Corwin lobby + 11th floor (room 1104, room 1112, shared bath, window to the Empire
   State), Teddy's room 9F.
2. Walk-in sequences: diner, bar, loft, tenement to roof, Corwin.
3. Tier C shader with an engine integration proposal.
4. Condition grades (shared `condition.ts`) driving materials and wear; interior reference library.
5. The new requirements from oversight: subway stations and tunnels, lead homes, hospital ER,
   booking room and holding cell, garages and car lots, economy `upgradeLevel`, nav graph export
   for police pursuit.

## Resume note (condition-grade furniture, in progress)
- Done: `src/interiors/kit/wear.ts` (seat tape/tears, mismatched chairs, broken/fallen chairs, missing cushions, antimacassars, tablecloths/vases, ashtrays; `dressCells` post-pass adds grade clutter: cartons, bottles, trash bags, plywood, mattresses, papers at 0-1; rugs and plants at 3-4). Kit.wr is a separate wear RNG so layouts stay identical across grades. Stress: 0 failures.
- Board: docs/interiors/grades_board_v3_furniture.jpg (rows: tenement apt cell, diner 3, bar 1; columns grade 0..4). Honest critique: bar reads best (g0 papers/debris and empty bulbs, g1-2 tape/mismatch, g4 tablecloths, vases, carpet). Diner: mismatched stools read at g0/g1; clutter is thin in big open shops. Tenement: the `cell:apt_` camera lands in a long apartment that reads as a corridor; potted plants still read as spidery shapes (need leaf blades, not tubes); derelict rows are too dark to read the clutter (lamp 0.55 + dying lamps) - add a daylight/window spill check before judging g0.
- Next (was): capture `grades` boards (tenement `cell:apt_`, diner 3, bar 1) as JPEG beside references, critique, tune; then review the pass-2 reference helper output (tools/refs/collectInteriors2.ts, uncommitted until reviewed).

## Gap list against docs/briefs/VISUAL_BAR.md (2026-11-27, judged on grades_board_v3_furniture.jpg)
Honest verdict: interiors are **well below the GTA V floor** today. Layout, content density and grade storytelling are the strong part; rendering is the gap.

| Bar item | Interiors today | Gap / plan |
|---|---|---|
| PBR photoscan/CC0 materials (albedo, normal, roughness, AO) | Unlit uber material, procedural patterns from vertex colour; no normal or roughness maps | **Major.** Move to lit PBR node material fed by the engine's shared CC0 library (texture arrays: plaster, tile, terrazzo, wood, vinyl, carpet, brick, tin, linoleum), procedural patterns kept as masks and wear layers |
| Physically based lighting, HDR, filmic tonemap | Baked per-vertex lamp and window light, output unlit into the engine's tonemap | Bake to lightmaps (second UV) or per-cell irradiance probes instead of vertex colour; keep the bake as indirect, let a few real lights per room light the PBR material directly |
| Light through windows following the sun | Window light baked as a constant term, portal-gated | Window sun patches as projected light (sun direction from engine) with shadowing through window frames; brightness by time of day already wired via the `window` uniform |
| Contact shadows / AO in every corner | Baked corner AO plus hemisphere AO per vertex (coarse, tessellation-limited) | Use the engine's SSAO/GTAO in interiors; lightmap AO at texel density, not vertex density |
| Dynamic shadows from characters and props | None (engine request 4 open) | Shadowed local lights (one or two per visible room) and character contact shadows; depends on engine 4 |
| Reflections (glass, chrome, wet floors, mirrors) | Chrome and mirror are patterns only | Per-room reflection probe (box-projected cubemap captured at build time), SSR from the engine |
| Furniture form | Box primitives plus tubes; plants read as spidery | Hero props as authored or CC0 meshes (chairs, stools, booths, registers, plants, beds), kit primitives only for architecture; bevels or normals on every box edge |
| Decals: grime, wear, stains | Procedural wear in the shader, ceiling water stains | Decal layer (grime, scuffs, posters, graffiti at derelict) projected on walls and floors |
| Readable derelict grade | Too dark to read (lamp 0.55 plus dying lamps) | Daylight through windows and grime-lit exposure, not a dimmer; tune once lighting is PBR |
| Phone frame time | Unmeasured on device (SwiftShader only) | Measure on iPhone 17 Pro once the PBR path exists |

The first three rows are an architecture change to the interior renderer (from unlit baked vertex light to lit PBR with lightmaps and probes, sharing engine materials). Raised with oversight before starting it, since it touches the engine's lighting pipeline and the material library.

## Reference pass 2 (2026-11-27)
44 entries added (catalog 211 -> 255), all viewed by the helper and contact sheets reviewed by me (references/contact/pass2_*.jpg): sro_room 9, tenement_hall 5, diner 15, loft 13, plus 2 tenement rooms. All LoC "No known restrictions", stored verbatim. Mostly 1908-1940 (Hine/NCLC homework rooms, FSA 1938 stair halls, Gottscho cafeterias incl. the Garden Cafeteria at 50th and 8th). Gaps that remain: grade 0 has one exemplar (266 Elizabeth St collapsed hall); no 1970s SRO or welfare-hotel rooms; DOCUMERICA on Commons is nearly all exterior, NARA API returned HTML only; HABS 97 Orchard St items are 1980+.

## Traversal markup (MOVEMENT.md, ENGINE_REQUESTS 10)
BuiltInterior.traversal now carries roof hatches (bulkhead doors, locked flag) and roof-edge ledges along every reachable roof's footprint edge (outward normals); `Interiors.traversal(id)` returns them in world space. Stress over all units: 2,101 hatches, 17,703 ledges, 0 failures. Next: fire-escape placement and roof gaps in the index builder once the engine confirms the type and mesh ownership.

## vs GTA V / VI / RDR2 (REFERENCE_GAMES.md; behaviour and quality only, nothing copied)
Judged on grades_board_v3_furniture.jpg, the Corwin walk-ins and the coverage report.

| Axis | What the reference does | Where we match | Where we fall short | Plan |
|---|---|---|---|---|
| Interior density and storytelling clutter | RDR2: every enterable room is a hand-dressed story (personal effects, mess that tells who lives there). GTA V: few enterable buildings, but those are dense. GTA VI (trailers): more enterables, with lived-in clutter | Breadth already beats GTA V: 100% of ground buildings have a door, about 73% of commercial frontage is enterable, and grade clutter tells derelict-to-pristine. The Corwin rooms carry character-specific props (Teddy's footlocker, photos, calendar) | Clutter is generic and sparse in large shops; there are no personal effects per occupant in Tier B, and the props are primitive boxes, so the read is "dressed set", not RDR2's "someone lives here" | Per-occupant dressing sets (job, age, vice) driven by sim residents; real CC0 or modelled props replace the boxes (oversight sequence step 3); a clutter density target per m² by grade |
| Lighting quality | RDR2: lamp-lit interiors with strong window shafts, GI bounce, deep contact shadow, warm/cool contrast. GTA V: baked lighting plus dynamic lights, with reflections on floors | Warm lamp pools, window light gated by portals, one-bounce fill, and grade-driven dying lamps give the right mood direction | Unlit vertex-baked material: no normal or roughness response, no sun shafts, no dynamic shadows, coarse AO, no reflections. Derelict reads as underexposed, not atmospheric. Well below the floor | ENGINE_REQUESTS 9 (PBR library, probes, SSAO, reflection probes), then the renderer conversion with sun through windows following time of day |
| Entry and exit transitions | RDR2 and GTA V: seamless doors for most interiors; GTA V uses loading cuts for some missions | Seamless: real facade doors, streaming at 30 m, portal culling, no loading screens anywhere | Door animation and hand IK are not in yet; the exterior facade cut is pending the engine merge (request 1); exterior-to-interior exposure adaptation is unverified | Engine merge of the facade cuts; ask characters for door-push animations; check the eye-adaptation curve at a door at noon once on the PBR path |
- Fire escapes and roof gaps (index builder, `public/data/interiors/traversal/<i>_<j>.json`, 94 chunk files, 1.8 MB raw): 991 street-front fire escapes, on walk-up tenements and lofts of 4-8 floors built 1867-1940, with about 15% left bare. Marks: 4,231 platforms, 4,231 sills, 3,240 stair flights, 991 gooseneck roof ladders, and 991 drop ladders 2.5-5.3 m long, flagged noisy. 1,130 roof gaps of 0.75-4 m (median 1.75 m), landing between 0.6 m higher and 6 m lower (median 1.0 m down). The engine builds the fire-escape meshes from these marks (oversight ruling). Not yet checked: overlap with facade doors and signage, and rear-yard fire escapes.

## Grand Central Terminal (user decision 2026-11-27)
Plan in docs/interiors/GRAND_CENTRAL_PLAN.md: 1974 content list, engine/interiors split (ENGINE_REQUESTS 11), build order, vs RDR2 Saint Denis station. The build waits on the PBR foundation.

## Free-asset scouting (FREE_ASSETS.md, $0)
- docs/interiors/PROP_SET.md: the period prop list (priorities A/B/C). docs/interiors/PROP_CANDIDATES.md: about 85 candidates judged.
  - A: 24 of 26 items have an acceptable free model. B: about 15 of 24.
  - Best sources: Poly Haven (CC0) and Sketchfab CC0/CC-BY. Spot-checked: Poly Haven ids resolve via its API (caged_hanging_light 22.9k tris, ceiling_fan, desk_lamp_arm_01); Sketchfab "Bentwood chair" and "Diner Stool" are CC Attribution and downloadable.
- Gaps, to be modelled procedurally with bevels and normals: dinette chair and table, clawfoot tub, high-tank toilet, console TV, wall payphone, opal globe, booth, tanker chair, display case, mailbox bank, cigarette machine, coin-op washer, window AC.
- Blockers needing the user's free accounts:
  - Sketchfab downloads require a logged-in account.
  - Smithsonian Open Access needs a free api.data.gov key.
- Before adoption: confirm the CC-BY version (4.0) on each Sketchfab model page, strip brand marks (listed in the candidates file), and log each in docs/licenses/ASSETS.md.
- **CC0 prop pipeline (Poly Haven, no account):** tools/interiors/fetchProps.ts downloads 18 models (the hero-room picks from PROP_CANDIDATES), downsizes textures to 512 px JPEG, and packs each into one GLB in public/models/interiors/ (6.0 MB total, 600-16k tris each). It writes src/interiors/props/manifest.json (bounds computed through the node TRS) and the ledger rows in docs/licenses/ASSETS.md (CC0 1.0, polyhaven.com/license, checked 2026-11-27).
  - Generators place models with `Kit.model(key, x, y, z, yaw)`, carried in `BuiltInterior.models`. The runtime parents each model to its cell mesh, so portal culling hides it with the cell. `src/interiors/runtime/models.ts` is a small GLB reader on three/webgpu, because GLTFLoader would pull in a second copy of three.js.
  - First use: a slat-back chair in Teddy's room 9F (docs/interiors/first_cc0_model_corwin_v1.png).
  - Honest critique: the model reads as pasted in. Its lit PBR material is far brighter than the baked room around it, and the interim point lights from `cellLights` don't match the bake. This is the expected seam until the engine's PBR and probe foundation (request 9) lights the rooms and the props with the same lights.
  - To verify: the facing offset per model, and scale (`kitchen_table` is 0.96 m high, so it needs about 0.8× scale; `suitcase` bounds are 1.6 m wide, so check its scale before use).
- **Bug fixed: upper-floor furniture.** Frame-based props (bed, sofa, TV, dinette, radiator, payphone, sewing machines, cutting tables, pool tables, grade clutter) were built from y = 0, so on upper floors they sat at street level. Every apartment, Corwin room, loft floor and upstairs hall was affected. The fix is `Kit.at(y0, fn)`, a scoped floor offset applied in every primitive, collider, light, marker, slot and model, now used at all upper-floor call sites. Checked with `tools/interiors/probe.ts`: Corwin room 9F furniture now sits at 36.31 m and rooms 1104 and BATH at 45.38 m (their floors), tenement floors at 3.79, 7.58 and 11.38 m. Stress over all units: 0 failures.
- **Gap builds (no free model):** `src/interiors/kit/propsGap.ts`, on two new kit primitives: `Kit.bbox` (bevelled box with chamfered edges and corners) and `Kit.loft` (smooth lofts through superellipse rings). Pieces:
  - chrome tube-frame dinette chair and formica dinette table with a chrome edge band, now in every tenement apartment kitchen;
  - cast-iron clawfoot tub (rolled rim, enamel bowl, claw feet, taps) and high-tank pull-chain toilet, both in the Corwin bathroom;
  - single-slot wall payphone (keypad, armoured cord, directory shelf), in the Corwin lobby and hall phones.
  - Remaining gaps: console TV, opal globe, booth seat mesh, tanker chair, display case, mailbox bank, cigarette machine, coin-op washer, window AC.
- Speckle reported on the engine board: not reproducible in the interiors gallery. Fixed anyway: the bake's visibility cache is now keyed by surface direction at 0.125 m. Door objects are now named `door_<id>`. Asked the engine to pick the speckled object and report its name.
- Evidence: docs/interiors/gap_builds_corwin_bath_v1.jpg (Corwin 11th-floor bathroom: clawfoot tub on claw feet; high-tank toilets with pipe and chain). Critique: the tub silhouette and rim read correctly. The toilet seats read as flat slabs. The room is too dark (worn grade, one bulb) to judge materials. The Corwin rooms are 2.9 × 10.5 m (they run from the facade to the corridor), far too deep for the brief's "eight by ten" SRO rooms: split each into a room plus a closet or a second room. Next pass.
- **Speckle root cause found and fixed** (engine board: door leaves and jambs; also on every stool post, booth side and seat in my own boards). The material selected the pattern with `id.equal(13)` on the per-vertex float `pat.x`. Interpolation left it a hair off the integer on some pixels (SwiftShader/WebGL2), so those pixels fell through to another pattern's colour, giving a stable cm-scale speckle wherever the two patterns differ strongly (chrome above all). Now `id = floor(pat.x + 0.5)`, and the emissive select is rounded the same way.
  - Bisected in the gallery: wear off still speckled, the fwidth fade off still speckled, chrome as plain colour clean, rounded id clean (docs/interiors/speckle_fix_before_after.png).
  - Also adopted the engine's mod-wrap of world position, replaced the sin hash with a sin-free hash12 (stable at Manhattan coordinates), and made the chrome reflection world-space with a floor-bounce level.
  - The gallery gained `?woff=x,z` (world-scale offset), `?unit=<id>` and `?streetDoors=1` to reproduce game conditions.
  - Earlier boards (grades v1–v3, walk-ins) carry this artefact on chrome and vinyl.
- **Corwin rooms at SRO proportions.** On deep floors the front rooms now stop 3.8 m behind the facade (2.9 × 3.8 m: window, bed, footlocker, shelf), reached from the corridor door by a 1 m private passage (`passage_<label>` cell with portals). The probe shows rooms 9F, 1104, 1112 and BATH at 2.9 × 3.8 m. The bathroom has a porcelain ceiling globe plus a mirror sconce, and now reads as bright white tile. Toilets have oval wooden seat rings with the lid raised. Evidence: docs/interiors/corwin_bath_v2.jpg, docs/interiors/corwin_rooms_split_v1.jpg.
  - Critique:
    - The 6.7 m private passages are long and bare. Better: give the inner zone to a second "inside room" (cheaper, no window, period-true), with the passage as its vestibule.
    - Teddy's room is still dark.
    - The CC0 chair is over-lit (the interim lighting seam).
- More gap builds:
  - schoolhouse globe light: brass canopy, stem, fitter, and a lofted opal sphere (every `globeLight`);
  - 1960s console TV: bevelled walnut cabinet on splayed legs, a domed CRT in a rounded bezel, speaker cloth, knobs (every `consoleTV`);
  - window air conditioner: bevelled enamel case half outside, louvred grille, knobs, drip stain (tenement apartments and Teddy's room).
- Teddy's 9F: the AC with its towel now sits in the room's real window (dressing gets the window span). Letter-labelled rooms prefer the back (airshaft) side when one exists; floor 9 has none, so 9F looks onto the street. The brief says airshaft, so that's flagged for narrative. Evidence: docs/interiors/corwin_teddy_9F_v2.png.
- Poly Haven props in hero rooms: held at the one test chair until the PBR foundation lands. With the interim lights the models read as pasted-in (much brighter than the baked rooms), so placing more now would make the hero rooms look worse.
- The Grand Central concourse build spec is added to docs/interiors/GRAND_CENTRAL_PLAN.md: cells, content list, markers and slots, practicals, phone budget, steps.
- **Hero: Midtown Central station house** (`interior.station_house_desk`, src/interiors/gen/heroes/precinct.ts). Placed at 232 W 31st St, a 1920 seven-storey building, 12 × 21.8 m.
  - Placement: the resolver now handles "7th–8th Aves" addresses and a `lowrise` preference (floors nearest 4, built before 1935, frontage at least as wide as the hero, depth at least 18 m).
  - Rooms:
    - public room: terrazzo floor; the sergeant's raised desk on a platform behind a brass rail, with the log and a green lamp; benches; the WANTED board (art slot); payphone; Kearney's desk slot;
    - corridor, with the locked squad-room stair door;
    - booking room: fingerprint stand, height chart (art slot), mugshot camera on a tripod, booking desk; two barred holding cells with steel benches and toilets (spawn and wait markers);
    - muster room: lectern, rows of chairs, roll-call board;
    - property clerk's wire cage: counter, shelving, a `deposit_box` marker, an evidence stash.
  - Evidence: docs/interiors/precinct_v1.jpg.
  - Critique:
    - The muster room is narrow (2.9 m) and the property room long (12.8 m): rebalance the back-room widths by the lot width.
    - The desk front is a flat dark slab; it needs panel mouldings.
    - The reference pass for precinct interiors is still running; judge against it when it lands.

## Reference pass 3 (heroes: precinct, hospital, co-op, luxury apartment)
29 entries (catalog 255 → 284); contact sheets in references/contact/pass3_*.jpg.
- precinct 6: mostly 1950s NYWTS press photos of arrests (people-led; useful only for tiled and plaster walls, cell bars with a strap rail, a cell-block corridor). No desk, booking gear or property cage was found, so precinct_v1 keeps its period-grammar build.
- hospital 9: curved nurses' station, ward ceiling curtain tracks, tile wards, 1961 NYC iron-bed wards, corridors.
- coop_apartment 4: two are modest 1956 NYC compact flats; the 1970 dining nook with plants is a designer interior, not modest.
- luxury_apartment 10: panelled living room with grand piano, library, doorman lobbies (Essex House penthouse noted as a hotel).
- Rights: five NYWTS items read "No known copyright restriction" (LoC's NYWTS staff-photographer statement), not "No known restrictions". They are kept as internal references only; nothing ships. Press photos of identifiable people are reference-only, never textures.
- Gaps: sewing machines in homes, ER triage desk, gurneys, waiting benches, a property cage.
- **Heroes: lead homes** (src/interiors/gen/heroes/homes.ts, shared `genHomeTower`):
  - Shared plan: building lobby, fire stair open at the home's floor, corridor, then a one-bedroom flat fitted to the footprint (living room and bedroom on the facade with real bay windows; foyer, kitchenette and bath along the corridor).
  - Resolver: now takes corner addresses ("Madison Ave & E 37th St"), and set-back towers with no street frontage (the tallest building between the avenues within 70 m of the street, entered from its longest wall).
  - **Delphine**, Penn South: 345 8th Ave, 1960, 22 floors. Apartment 7C, grade kept.
    - Co-op lobby: terrazzo, glazed tile, notices board, bench, globes, mailboxes, elevator.
    - Flat: parquet. Sofa, rug and dinette; the sewing machine under the rust cover she made; the pressing iron on a shelf like a trophy; union card and mother's photo (art slots); the green notebook (decoy stash).
    - Plants everywhere; bedroom with wardrobe and bed markers; string over the bath for the act 2 prints.
  - **Nick**, Madison & E 37th: 1925, 16 floors. Apartment 11A, grade pristine.
    - Marble and panelled lobby with the doorman's desk and Cas Wojcik's slot, mirror, chandelier.
    - Flat: panelled living room with the grand piano (lofted case, three legs, bench), Eleni's reading chair, sofa, rug, chandelier, three photo art slots.
    - Bedroom desk with the bills drawer (burglary marker) and the velvet case (Delacroix stash marker); dead geraniums at the balcony.
  - Evidence: docs/interiors/homes_delphine_nick_v1.jpg.
  - Critique:
    - Nick's flat is too small for "grand", limited by a 7.3 m frontage. Spread it across two bays or a corner.
    - The back strip rooms are deep (bath 2.2 × 5.3 m): split it with a closet.
    - The rug medallions read as targets.
    - The elevator is a prop until engine request 5; reaching floors 7 and 11 means climbing the stairs.
- Nick re-placed (oversight): corner lots now need at least 15 m of frontage on the first-named street, so 11A moved to 220 Madison Ave (1941, 15 floors, 16 m frontage). The `grand` plan variant gives a 15.5 m flat, 3.2 m ceilings, a gallery-width entrance hall (4.6 m), and a 9 × 4.6 m living room with every facade bay as a tall window. Evidence: docs/interiors/varelas_grand_living_v2.png. Critique: the back strip is now a very large kitchen (8.5 × 8.8 m). Next pass: split it into a dining room plus a kitchen.
- **Hero: Pennington General ER** (`interior.pennington_er`, src/interiors/gen/heroes/hospital.ts).
  - Placement: a local hero entry until narrative lists it in content/interiors.json. It sits at 407 W 25th St (1962, 19 floors), 14 × 14 m. The resolver now excludes buildings that already hold a hero and can filter by land use; minimum frontage and depth now apply to every placement.
  - Rooms:
    - waiting room: tile dado, green paint, rows of chrome-and-vinyl seats, a TV on a bracket, triage window and desk, cashier window (register marker), payphone, and the respawn spawn ("You're out…");
    - glazed double swing doors into the corridor, with a curved nurses' station;
    - treatment bays: curtains on ceiling tracks (gathered panels), gurneys on casters, IV poles, bed markers, a hide spot;
    - trauma room behind a half-glazed partition: big surgical lamp, gurney, instrument trolley, locked drug cabinet stash.
  - Evidence: docs/interiors/pennington_er_v1.jpg.
  - Critique:
    - From the waiting room you see straight into the bays (the triage glass and the open swing doors in the gallery). Real ERs screen this; add a solid lower wall and frosted glass.
    - There is no ambulance bay on the street side yet.
- **Working elevators** (engine `src/engine/Elevators.ts`, request 5). `Kit.elevator(id, x, z, stops, {w, d, yaw, labels})` emits a `MoverOut`: shaft centre, stops in local y, a cab mesh (panelled walls, floor, ceiling, brass button panel), labels, and the doors' facing (engine heading, 0 = −z). Generators place `elevatorDoors` at every stop and keep d/2 + 0.7 m walkable in front.
  - `Interiors.movers(id)` returns world-space banks (x, z, heading through the frame, stops as world y).
  - Wired:
    - Corwin: L / 9 / 11. The OUT OF ORDER card is removed and doors were added on the 9th and 11th-floor corridors.
    - Penn South 7C: L / 7.
    - Madison 11A: L / 11.
  - Lead homes no longer need a 7–11-flight climb. Stress over all units: 0 failures.
- **Hero: Hotel Arden** (`interior.arden_lobby` + child `interior.arden_back_stairs`, src/interiors/gen/heroes/arden.ts).
  - Placement: 589 8th Ave (1927, 23 floors), facing W 39th. The resolver now honours "(door on W 39th)" and corner addresses with a ", NE corner" suffix.
  - Lobby:
    - Rita's lobby bar: counter, six stools, back bar of bottles under a mirror, TV on a shelf, register, red neon plus a sign art slot, green bar shades, Rita's slot, shop marker;
    - the desk behind a wire window with key cubbies and the night clerk's slot;
    - the porter's stool by the door (porter slot and wait marker);
    - a payphone, and the hotel stair (upper floors locked).
  - Service corridor behind the bar end:
    - the back stairs up to a locked landing door;
    - a hide spot under the stairs;
    - the boiler room at grade: a riveted drum on brick piers, firebox glow, gauges, flue; a coal bin (hide); the bench with the club cash box (stash marker); Marcus's slot.
    - The cellar was moved to grade because the engine's ground collider can't be cut for basements yet. If it can be cut later, the boiler room goes down a flight; that would be a new engine request.
  - Evidence: docs/interiors/arden_v1.jpg.
  - vs GTA V / VI / RDR2: RDR2 saloons give a front room, a staff route and a back room with a stash. The Arden matches that structure and is seamless from the street. It falls short on lighting (vertex-baked, until PBR) and on props: the bottles are blocks and the boiler a 16-sided tube.
- **Hero: Varelas & Co.** (`interior.varelas_office` + child `interior.varelas_vault`, src/interiors/gen/heroes/varelasCo.ts). Placed at 128 W 31st St (a 1925 loft, 17 floors, through-lot onto W 30th), 12 m front, use 5/6 lots only.
  - Ground:
    - loading dock: dock plate, hand trucks, receiving desk and clerk slot;
    - the vault behind a locked steel vault door (key.varelas.vault): rows of coat racks under cold blue light, a burglary marker on the stored furs, a stash on the unlisted back rack, a hide spot;
    - compressor room: two motor-compressor sets on plinths, risers, a gauge board marker for the sabotage beat.
  - Freight elevator: DOCK ↔ PH, as a working mover.
  - Penthouse:
    - the cutting floor: two cutting tables, fur-sewing machines, rolling racks, dress forms, skylight fluorescents;
    - a raised platform two steps up with half-glazed fronts: Nick's office (desk, armchair, files, photo art slot) and Eleni's glass office, with slots for both.
  - Evidence: docs/interiors/varelas_co_v1.jpg.
  - vs GTA V / VI / RDR2: GTA V's businesses are shells with a counter; ours has a working back of house (dock, vault, plant room, offices) that missions can use. It falls short on props (coats are flat boxes on racks, not hanging garment bags) and lighting (vertex bake). The build is slow at about 750 ms on the main thread (worker in game); trim the rack goods on Low.
- **Hero: 34th St–Herald Square station + the old 33rd St passage** (`interior.herald_sq_station` + `interior.passage_33rd`, src/interiors/gen/heroes/subway.ts). The entrance is in 1328 Broadway; everything else is below grade, so it is reachable in game only after **engine request 12** (ground cut-outs, subway entrances, underground cells). It is viewable now with `?lift=14` in the gallery.
  - Entrance: street door, two flights down to the mezzanine (−4.2 m).
  - Mezzanine:
    - white tile with an ochre mosaic band, painted I-beam columns;
    - the token booth (bars, glass, clerk slot, shop marker);
    - six turnstiles as **vault traversal marks flagged noisy** (fare evasion);
    - newsstand, payphone, name-tablet art slots.
  - Stairs down to the island platform (−8.6 m): yellow edge strips, columns, benches, name tablets.
  - Track beds: ballast, sleepers, running rails, and the **third rail under its cover board** (a hazard marker: touching it kills); rats markers; train-arrival spawns for the sim; dark tunnel mouths at both ends.
  - The 33rd St passage: a 40 m tiled corridor behind a locked half-shutter (key.teddy.passage); shuttered shopfronts, mostly dead bulbs, a flooded dip (noisy splash), rats, a hide spot.
  - Evidence: docs/interiors/herald_square_v1.jpg.
  - vs GTA V / VI / RDR2: GTA V's subway is a closed set seen from the train and RDR2 has none, so a walkable 1974 station with fare-evasion vaulting and a live third rail goes past both. It falls short on grime and graffiti density (one material pass, no decals), on trains (sim-owned) and on lighting (vertex bake). The mezzanine still reads too clean for 1974.
- **Side interiors, first pass: 20 content heroes** (src/interiors/gen/heroes/content.ts). Each is a Tier B kind generator plus signature dressing and story markers from content/interiors.json `contains`:
  - Teletrack: betting windows behind glass, results board, pencils on chains, tickets on the floor.
  - Moss Barbers, plus the radio and Zeke's scissors.
  - Corner Pocket: chalkboard of debts.
  - Abend Bail: desk, board of skips, safe.
  - Marty Glass: repair counter, back-room goods stash, scale.
  - Krause Hardware: key machine, nail bins, crowbars.
  - Dukes' garage: chalk list, parts shelves.
  - Taxi bureau: glazed counters, broken ticket machine, benches.
  - Daily Ticker: photo desks, darkroom with red safelight, scanner, pneumatic tube.
  - Telegraph office: counter, messenger bench, bicycles.
  - Velvet Moon lobby, beauty shop (papered window), carriers' garage (glass dispatch booth), Kallis salon, Iron Gate (Nick's booth slot), Herald lunch counter, Hanyang House (kye back room), Shamrock Rail, Royal Cafeteria, Feld loft.
  - Placement fixes: avenue-span addresses can't contain "&"; the corner path excludes hero buildings; a relaxed corner fallback takes a free building on the first street within 60 m of the cross street; buildings with no units get an edge-derived inward normal.
  - Index: 28 heroes placed, no building holds two; doors 100%, commercial frontage 71.8%. Stress: 0 failures.
  - Evidence: docs/interiors/side_interiors_v1.jpg.
  - Honest critique: the dressing reads, but the rooms are sparse. The generic-shop base gives bare walls and a lone counter, well below RDR2's density for named places. Next pass per interior: clutter sets (stacks of racing forms and ashtrays at the Teletrack, filing chaos at the bureau, darkroom trays and enlarger at the Ticker), wall dressing, and real props once CC0 models land. Not yet built: the Garden lobby, the Fifth Ave tower machine room (with the elevator machine room backlog), the Pennsylvanian ballroom, the Lisle office, the bank branch, the Velvet Moon auditorium, the Carmen apartment, the pigeon roof, and the Penn Station concourse and IND platform.
- **Light-leak seams fixed** (oversight review item 3). There were three sources:
  1. Every tower lobby's back wall stopped 15 cm short of the stair tower's front face (Corwin, Arden, Varelas & Co., both homes): now joined.
  2. The ground-floor stair compartment had no floor under the first flight or through the doorway: now floored across.
  3. Room floors and ceilings ended exactly at the wall line (hairlines at oblique angles): they now run 6 cm under the walls.
  - Re-shot the three flagged views (Arden lobby left edge, boiler room right edge, Varelas dock and stair door): clean.
- **CC0 surface textures (interim interiors path, until engine request 9).**
  - Source: 20 texture sets from ambientCG and Poly Haven (CC0, licences verified and logged in docs/licenses/ASSETS.md), fetched by tools/interiors/fetchTextures.ts at 512 px: 4.1 MB.
  - Format: `runtime/surfaceTextures.ts` packs them into two texture arrays, albedo (sRGB) and detail (normal xy, AO, roughness), plus a per-layer mean colour. The interior material maps pattern → slot:
    - replace mode for planks (good and worn by wear), hex and subway tile, lino, terrazzo, brick, concrete: the texture's structure, tinted by the authored colour over the texture mean;
    - detail mode for plaster, wallpaper, dado, panelling, vinyl (leather), carpet, fabric, fur, wood props, brushed metal: the procedural layout stays and the texture's luminance modulates it;
    - normal and AO become cavity shading (the material is unlit), on top of the baked corner AO.
  - Stand-ins: the pressed-tin slot is ribbed steel (unused; the procedural tin is kept) and the formica slot is terrazzo (unused).
  - Evidence: docs/interiors/cc0_textures_sheet.jpg and docs/interiors/cc0_textures_in_use_v1.jpg (subway tile, terrazzo, leather booth seats).
- **Dressing kit** (src/interiors/kit/dress.ts):
  - bar: bottles, back bar with under-shelf glow, bar-top ashtrays, glasses and matchbooks, phone booth, wall frames with photo art slots, letter menu board;
  - garment loft: hanging coats on hangers with sloped shoulders, lofted bodies, fur sheen, garment bags and tags; coat rails; fabric bolts; cutting-table tops with pattern paper, chalk and shears; steam press; ceiling sprinkler and steam lines; fire buckets; time clock;
  - dock: pallets with cartons, crates, platform scale;
  - plant room: riveted boiler with seam bands and rivets, firebox and ash doors, gauges, gauge glass, safety valve, flue, feed line with valve wheels; coal bunker with chute and shovel; caged work light;
  - office and transit: paper stacks, typewriter, litter.

## Arden and Varelas & Co. v2 (oversight quality pass, 2026-12-02)
- **Boards:** docs/interiors/arden_v1v2.jpg and docs/interiors/varelas_co_v1v2.jpg.
  - v1 was rendered from the previous commit and v2 from this one, at identical cameras: Arden bar, desk and boiler; Varelas dock, vault and cutting floor.
  - Each board carries one 1970s public-domain reference photo. Arden: DOCUMERICA 547794, a Texas tavern from 1972. No 1970s New York bar interior exists in the PD sets I searched, so it is used for light, clutter and wear only. Varelas: DOCUMERICA 549867, the Garment District in 1973.
- **Arden v2:**
  - Back bar with about 120 bottles on three lit tiers, bar-top ashtrays and glasses, a cigarette machine, a phone booth, framed photos, a letter menu board and floor litter.
  - Boiler room re-framed: riveted fire-tube boiler with seam bands, valve wheels, the feed line, firebed and coal bunker; a work light over the bench; the cash box sits in shadow under the bench.
  - The boiler shell was lifted from near-black to painted grey-green so the rivets read under the baked light.
- **Varelas v2:**
  - The vault is now three long fur rails with two working aisles. Coats hang on hangers with fur sheen, about 45% are in garment bags, and they carry claim tags; there are dress forms at the end.
  - Dock: pallets of cartons, crates, a platform scale, a time clock, fire buckets, ceiling pipes and litter.
  - Cutting floor: coat rails, cutting tables with pattern paper, chalk and shears, a steam press, shelves of fabric bolts, fire buckets, a time clock, sprinkler and steam lines.
- **Cost:**
  - Arden: 48.9k tris, up from 36.7k.
  - Varelas: 77.8k tris, up from 51.8k.
  - The vault on High is the heaviest view so far: it needed the capture screenshot timeout raised to 150 s on SwiftShader. Low trims coats per rail.
- **Honest critique:**
  - The Arden bar room is still under-filled: the floor between the stools and the street door is empty (no tables, booths read small), and the cigarette machine is a plain red box with no face.
  - The coats read as flat panels from the side (no sleeves, weak shoulders).
  - The Varelas dock's red standpipe rails read as unexplained poles.
  - The lighting is the biggest gap: no light pools like the reference's hanging enamel shades. It is flat, baked fill, so the bar never gets the reference's dark-room-with-islands look.

### vs GTA V / VI / RDR2 (Arden and Varelas v2)
| Axis | Reference | Where we are | Gap → plan |
|---|---|---|---|
| Set dressing density | RDR2's saloons: every shelf full, things on every surface. GTA V's bars (Vanilla Unicorn, Yellow Jack): dense back bar, signage, clutter | The back bar now reaches RDR2-like shelf density; the vault aisles and cutting floor read as working spaces | Floor-level dressing (tables, chairs, crates at Arden; bins and carts at Varelas) and wall layers (calendars, notices) → next dressing-kit pass on the 20 side interiors and Herald Square |
| Prop fidelity | RDR2: modelled props with silhouettes (sleeves, folds, labels) | Lofted coats, bevelled cabinets and riveted boiler: GTA V-era silhouettes at best | Coats need sleeves and folds; the cigarette machine needs a face (art slot plus pull knobs); CC0 GLB props where they exist |
| Light | RDR2: pools of warm light in dark rooms. GTA VI trailers: bounce plus emissive signage | Baked fill, evenly lit; the work light is the only real pool | Hanging-shade pools with lower ambient per grade now; real fix on the PBR path (ENGINE_REQUESTS 9) |
| Materials | PBR everywhere | CC0 albedo, normal and AO as cavity shading on brick, planks, concrete and fur | Roughness and specular wait for the PBR path |

## Arden and Varelas & Co. v3: light pools, haze, density (oversight review 2026-12-02)
- **Boards:** docs/interiors/arden_v2v3.jpg and docs/interiors/varelas_co_v2v3.jpg. v2 is HEAD before this pass and v3 is this pass, at identical cameras, with the same references. The boiler camera was moved so the boiler no longer clips (2.95, 2.2, 15.15, heading 318°, pitch −22°).
- **Light:**
  - New `shade` light kind for enamel-shade pendants and caged work lights: a downward cone, full within about 23°, cut off at about 45°, with 3% spill. Floors now show hard pools under each shade and go dark between them, as in the Lampasas reference. This applies to every interior that uses `pendant()` or `workLight()`; stress was re-run with 0 failures.
  - Haze: `BuiltInterior.haze` gives exponential fog toward a lamp-lit warm grey. The Arden bar is at 0.02; a first try at 0.045 washed the room out and was rejected.
  - The Arden boiler gets a dim caged bulb at the gauge end, so the rivets and valves read while the bench corner with the cash box stays dark.
  - Window spill is not reworked yet: the Arden board cameras face away from the street front.
  - All of this stays on the baked path until engine request 9 lands. ENGINE_REQUESTS 13 says the records (`shade` lights, `haze`) are shaped for the engine's probe and lightmap path, so the swap is a consumer change.
- **Density:**
  - Arden: three small tables with ashtrays and odd chairs, a jukebox, a coat rack, a darker worn tile, and a cigarette machine with a face (lit header, pack faces behind glass, chrome pull knobs, coin plate) turned to the door.
  - Varelas dock: the red poles were badly built hand trucks; they are now real ones (rails, cross bars, nose plate, wheels, grips). There is a carton delivery queue along the wall and a bolt cart like the 1973 reference.
  - Varelas cutting floor: sewing rows of paired machines with chairs, two more bolt carts, scrap bins, cutting scraps on the floor, and a time card rack.
  - Coats have sleeves.
- **Cost:** Arden 51.1k tris; Varelas 100.1k tris on High, now the heaviest interior (vault rails plus sewing rows). Low halves coats and bolts.
- **Still short:**
  - The sleeves are boxy.
  - The rooms are still lot-sized rather than period-cramped. I filled them instead of shrinking them, because the shells come from the real building footprints.
  - The bar's window spill and the bright-window contrast of the reference are not done.
  - No people: the reference's density is half people. Characters' NPCs at the slots will close much of that gap.

## Dressing kit rolled out: 21 side interiors and Herald Square (2026-12-02)
- **Kit:** `src/interiors/kit/sets.ts`, `dressSet(k, kind, box)` for office, shop, bar, workshop, residential and transit. Each set has four layers:
  1. Wall layer, non-colliding: a calendar art slot, a clock, pinned notices, conduit with a switch plate, cork boards, pegboards, price cards and frames.
  2. Edge clutter, placed only where the base generator's colliders leave room (rotated-footprint test): file boxes, a water cooler, coat racks, cartons, a broom, a cigarette machine, drums, tyre stacks, a CC0 steel rack, a radiator, a CC0 suitcase, trash cans.
  3. Mid-floor islands on a grid of free spots, keeping a 2 m entrance zone and the centre aisle clear: desk clusters with chairs, papers and green banker's desk lamps (office); shelving islands (shop); tables with CC0 painted wooden chairs (bar); engine stands and parts carts in the back half only, so the bay lanes stay clear (workshop); benches (transit).
  4. Grade-scaled litter and cigarette butts.
- **Light:** desk lamps and the workshop's caged work light use the `shade` cone, so the offices now show pools on the desks.
- **Applied:**
  - Every content hero maps to a set. The Teletrack takes the transit set.
  - The barbers, beauty shop, fur salon, hardware store and Marty's skip the islands, because their floor is the trade.
  - Herald Square: the mezzanine gets the transit set without islands (benches blocked the turnstile flow). The platform gets gum and candy machines on the columns, trash cans, a garbage-bag heap, thick newspapers and framed poster panels on the track walls.
- **Boards:** docs/interiors/side_interiors_v1v2.jpg (8 interiors at the gallery default camera; v1 = before this pass) and docs/interiors/herald_square_v1v2.jpg. Stress: 0 failures.
- **CC0 props now used** (Poly Haven, already in docs/licenses/ASSETS.md): painted wooden chairs (two designs), the steel rack, the toolbox and the suitcase.
- **Honest critique, vs GTA V / VI / RDR2:**
  - The offices (Ticker, taxi bureau, bail, telegraph) and the Shamrock moved from empty shells to working rooms. That is about GTA V density, below GTA VI and RDR2, whose rooms carry personal story clutter on every surface.
  - Primitive props still dominate (engine stands, carts, desks), and the CC0 chairs show how far apart the two kinds look.
  - Floor stains and oil stains are off: on the unlit baked floor they read as holes and manholes. They return as decals on the PBR path.
  - The Krause and Marty shops changed little at the default camera, because their own aisles fill the view.
  - The Herald Square mezzanine is still thin.
  - Signage and packaging wait for narrative's content/brands.json (user decision: about 75% parody brands, real place names fine).
- **Next:** 2K desktop textures for hero rooms (user decision) with the ORM repack (engine: per-type arrays across sets); more CC0 props in place of primitives (the steel desk, the club sofa and armchair for lobbies, the settle bench); then the remaining heroes.

## Architecture layer and story-room purpose fill (oversight review 2026-12-02, bar raised to GTA VI)
- **Board:** docs/interiors/side_interiors_v2v3.jpg (8 rooms, v2 vs v3 at the default camera).
- **Architecture layer** (`Kit.room()` → `trimEdge`, every interior):
  - baseboards that stop at doorways;
  - a darker scuffed lower band (the period two-tone);
  - door casings, a crown cove at every grade, a switch plate by the first door;
  - an optional wainscot or tile dado with a chair rail. Pre-war shop shells pick tile for food kinds and beadboard or panelling otherwise.
- **City-wide fix:** `shelves()` drew its solid panel on the room side, so every generic shop's stock sat behind a black slab (the "black rectangle"). The panel now backs onto the wall.
- **Story rooms** (`gen/heroes/storyRooms.ts`):
  - Teletrack OTB parlour on its own base: tote boards, TV odds monitors, grilled windows, ledges, high tables, ashtray stands, ankle-deep tickets, smoke haze.
  - Dukes' garage: a two-post lift with a `vehicle_on_lift` slot (vehicles team asked) and the car's collider volume, a parts wall, a bench with a CC0 vice, a CC0 tool chest, a compressor, an engine hoist, a CC0 tyre rack.
  - Krause: rope coils, hung pails, CC0 ladders, a paint-can pyramid, a tool rack, a pegboard, CC0 oil tins.
  - Ticker newsroom: teletypes spilling paper, bundled papers, a photo wall, a light table, file cabinets.
  - Telegraph office: writing ledges with blanks, a pigeonhole wall, a rate board (brand.western_reunion).
  - Taxi bureau: queue rails, a forms rack, notices.
  - Office-type rooms use `genOfficeBase` (no grocery shelving).
- **Accessible-zone shrink:** the telegraph office, beauty shop, barbers, fur salon and taxi bureau end at a partition with a locked staff door.
- **CC0:** 8 more Poly Haven models from PROP_SCOUT_2.md (tyre, drum, jerrycan, bench vice, tool chest, ladder, oil tin, crate), logged in ASSETS.md.
- **Brands** follow brands.json 591f38b8 by id; all 19 used ids verified.
- **Stress:** 0 failures.
- **Honest critique:**
  - The Teletrack, Dukes', Krause and the Ticker now read as purpose-built rooms: GTA V level, and in the Teletrack's case approaching GTA VI busyness.
  - The taxi bureau and the bail office are still sparse.
  - CC0 models are not instanced yet: Dukes went from 15 to 38 draws. They should be merged into one draw per model per interior.
  - The lift waits for a vehicle from the vehicles team.
  - No people: every reference frame is half people.

## Review fixes v4 (oversight review of v2/v3, 2026-12-02)
- **Board:** docs/interiors/side_interiors_v3v4.jpg. Stress: 0 failures.
1. Ticker "black box": it was the darkroom enclosure from the content dressing, dark-brown board with no features. It is now painted board with a capping rail, a door with a handle, a red in-use lamp, a sign slot and contact sheets pinned outside.
2. **Shelf stock** (`shelves()`, every shop):
   - boxes are runs of 2-5 identical facings with label panels and top bands;
   - cans get label bands;
   - hardware mixes labelled packet facings with rope and hose coils;
   - each unit carries one branded `packaging` art slot at eye level (brands.json ids);
   - size jitter per facing.
   - Krause went from 20.7k to 35.6k tris on High (labels are skipped on Low).
3. **Wall finishes per room:** `genOfficeBase` picks painted plaster in a period colour, glazed tile, painted-over brick or panelling, each with its own tint and wear. The Teletrack has its own yellowed plaster.
4. **Sparse rooms:**
   - Bail office: shrunk to 8.5 m, with a grilled counter and pass slot, wanted posters, a waiting bench.
   - Taxi bureau: a dispatcher's wire cage with the radio set, mic and chalk call board, staff lockers, a coffee urn on a cart, queue rails.
   - The taxi bureau's new pieces sit near the door, behind the default camera, so the board under-shows them.
5. **Lighting:** unchanged by design. The `shade` cone, `priority` and `haze` records stay clean for the engine's probe path (ENGINE_REQUESTS 13).

## Lisle office, M19 shaft, payphones, story-state decor, texture tiers (2026-12-02)
- **Lisle & Associates** (`interior.lisle_office`, gen/heroes/lisle.ts; board docs/interiors/lisle_office_v1.jpg).
  - Placement: tallest pre-war building on Fifth Ave, at least 12 floors (the buildIndex fallback is now minFloors-aware). No street number on any sign (narrative).
  - Ground-floor lobby: terrazzo with a border, marble pilasters, bronze sconces, a mail chute and box, floor dials, a three-car bank, a cigar stand, palms, sand urns, a bench, a clock and a hose cabinet.
  - Suite on 11: reception with a switchboard, a corridor, conference, the records room and the private office.
  - M20 stealth markup: a reception post, a guard patrol loop, `interior.lisle_records` (restricted) and `interior.lisle_conference`.
  - Narrative art ids: `int.lisle_lobby_directory`, `int.lisle_nameplate`, `int.lisle_door_goldleaf`, `int.lisle_photo_ribboncut`.
- **M19 Corwin shaft** (gen/heroes/corwinShaft.ts; board docs/interiors/corwin_shaft_v1.jpg).
  - Spaces: basement and pit (y −2.8), the dead elevator shaft `interior.corwin_elevator_shaft` with named traversal marks, the machine room on 5 and the floor-5 rear hall. The cab is parked dead (`MoverOut.deadY`).
  - The MAIN POWER marker `corwin_main_power` is the o2b completion action.
  - Art ids: `int.corwin_gus_calendar`, `int.corwin_main_power_sign`, `int.corwin_floor_closed_notice`. Accepted by narrative.
  - Waiting on the engine: below-grade support (request 12), cab render at deadY with a roof collider, named traversal.
  - Ladder silhouette fixed: flat-bar stiles on wall standoffs, worn-bright rungs (docs/interiors/corwin_shaft_ladder_v2.jpg, debug fill).
- **Ringable payphones:**
  - `MarkerOut.yaw/src/ring` and `Kit.payphoneMarker`, used by every payphone prop (booth, wall and drugstore).
  - `Interiors.payphones()` returns the live interiors' phones in world space, using the engine heading convention.
- **Story-state decor:**
  - `Kit.variant(id, {quest, show, all, none}, fn)` emits `CellOut.variant`. Variant cells are lit from their parent, have no colliders, and toggle in culling from `Interiors.setWorldState({flag, quest})`.
  - 13 of the 22 content/foreshadow.json items are placed (foreshadow.ts). Their quest ids are `mission.side_<key>`; their art ids are `int.fs_<key>_<state>`.
  - Open:
    - the three rooftop items wait on a roof hero;
    - `three_am_phone` is probably the engine's street payphone;
    - `rent_day` needs a building;
    - `buyers_banquet` waits on the Pennsylvanian hero.
  - setWorldState wiring is on the engine.
- **Texture tiers (oversight option A):**
  - Rule: 2K colour, 1K data, a 512 phone tier; masters stay out of git (docs/interiors/TEXTURE_TIERS.md, sent to the engine for docs/TEXTURES.md).
  - The 20 sets are being encoded to KTX2 with the engine's tools/textures/ktx2.ts.
  - The runtime keeps 1K/512 RGBA arrays until engine step 2 (KTX2 array assembly) lands.

## Pennington ER v2: screening and ambulance entrance (2026-12-02)
- **Board:** docs/interiors/pennington_er_v2.jpg (waiting room, ambulance recess from the kerb, hall into the bays, clock). Stress: 0 failures.
- **Screening** (v1 critique: the waiting room saw straight into the bays):
  - The real cause was the waiting room's back wall, which faced the hall, so from the seats you looked through its back face. It now faces the room, and walls are owned by the cell they face (they had baked dark).
  - The triage window is frosted below eye height, with a pass slot.
  - The swing doors are solid steel.
  - A screen wall now stands between the hall and the bays. It has two openings, at the far end and on the stretcher line in front of trauma, and neither lines up with the swing doors.
- **Ambulance entrance:**
  - `facadeOpenings()` returns an ER-only `alcove` (3 × 3 m, at the end of the frontage away from the door), so the world's facade cut matches.
  - The recess has concrete, yellow kerb paint, rubber bumper rails, caged bulkheads, `int.pennington_ambulance_sign` over wire-glass doors, and an `int.pennington_ambulances_only` plate.
  - A stretcher corridor (parked gurney, oxygen, linen hamper) leads into the hall opposite trauma.
  - The `ambulance_kerb` slot serves narrative's respawn walk-out and the cardiac_fare arrival (mission.side_cardiac_fare).
- **Kit:** `wallClock` is now a round schoolroom clock (rim, ticks, hands at 10:10) everywhere.
- **vs GTA V/VI:** GTA V's hospitals are exterior-only respawn points. Here the respawn walks out past a dressed ER and a staffed kerb, which is closer to GTA VI's lived-in interiors. Still below that bar: flat lighting from the baked material (no specular on the lino or tile), and the recess shows the test scene's missing exterior around it.

## Hero homes: dining split and reachability fix (2026-12-02)
- **Board:** docs/interiors/homes_dining_v1.jpg (Nick's living room and dining room, Delphine's living room and dining alcove). Stress: 0 failures.
- **Bug found:**
  - In both `genHomeTower` homes, the living room and bedroom connected only through their window portals. The foyer never overlapped the living room, so the arch never formed, and the player couldn't walk from the foyer to the front rooms.
  - The bath door was also misaligned: the kitchen-side opening was at the back, the bath's portal at the front, and the bath wall had no opening.
  - A portal-reachability check (scratch tool) now passes for every hero; only roofs are unreachable, and those use hatch traversal.
- **Plan change:**
  - A deep back strip (over 5.2 m) splits into a dining room behind the living room, with the kitchen and bath behind that. The dining room has a cased opening to the living room at the foyer end of its back wall, double doors to the foyer, and a pantry door to the kitchen.
  - Shallow strips get a kitchen door into the living room instead.
  - Nick's back strip went from an 8.5 × 8.8 m kitchen to a dining room (10.8 × 4.4) plus a kitchen (8.5 × 4.3), which answers the critique.
- **Dressing:**
  - Nick gets a formal dining room: damask green walls, a table for seven under a chandelier, a sideboard with candlesticks, a china cabinet and a rug.
  - Delphine (modest co-op) gets a dinette alcove: a chrome table for four, a maple hutch with the good plates, a calendar.
  - Delphine's sofa moved to the party wall, and her green-notebook stash sits on the alcove table.
- **Critique:** Nick's dining room is wider than it needs to be (10.8 m across both columns); a library or study could take the party-wall end. The kitchens are still bare runs (counter and fridge only), so a kitchen dressing pass comes next.

## Penn Station v1: concourse, IND platform, two exits (2026-12-03)
- **Ids:** `interior.penn_station_concourse` (the root unit) and child `interior.penn_ind_platform`. Board: docs/interiors/penn_station_v1.jpg (concourse, IND mezzanine, IND platform, 7th Ave stair). Stress: 0 failures.
- **Placement:**
  - The Garden's 8th Ave frontage, building 4188 (a 1968 strip). The data's footprint for that block doesn't front W 33rd, so `HERO_PLACEMENT.building` pins it.
  - The 8th Ave stair stays inside the footprint.
  - The 7th Ave stair rises to the west sidewalk near W 32nd. Its ground cut-out is baked by tools/interiors/bakeBelow.ts, which buildIndex now runs, to public/data/interiors/below/-4_-4.json at world y −0.02.
- **Plan:** local frame, s along 8th Ave and d toward 7th.
  - Vestibule with double doors and a newsstand, then a stair down 5 m to the junction.
  - West: the IND Eighth Ave mezzanine under the avenue. Token booth; a turnstile line closed by railings, so fare evasion means vaulting; a stair down to the island platform at −9.6 with the third-rail hazard and solid tunnel mouths.
  - East: the main concourse, 44 × 54 m:
    - split-flap departures board, Amtrak and LIRR windows with queue stanchions, information booth;
    - benches (the M09 o10 breather), closed track gates with stair heads, coin lockers (loc.penn_station_lockers, locker 1147 stash), Nadine's hot-dog counter, shoeshine stand, payphone bank, transit police post;
    - porter, commuter and sleeper slots, baggage carts, hanging direction signs;
    - the M09 o9 safe zone.
  - Then a 175 m passage (shuttered shops, a stair up halfway) to the 7th Ave stair hall.
- **Runtime:** `ensure(childId)` builds the parent via `HERO_CHILDREN`: the IND platform, the Corwin basement and shaft, and the 33rd St passage (renamed to `interior.passage_33rd`).
- **Tooling:** the gallery camera clamps to terrain height, so below-grade captures need `&lift=14`. probe.ts prints per-cell triangles (`TRIS=1`, `Q=high`).
- **Critique:**
  - Triangles on High: concourse 85k, passage 64k, platform 52k. Mostly the bake tessellation over long surfaces; portal culling shows one or two of these cells at a time.
  - The concourse is still a big open hall: real 1974 Penn had retail islands, low soffits and a cramped LIRR side. A density pass with partitions comes next.
  - The 7th Ave sidewalk kiosk and railings are the engine's (request 12).
- **Art ids for narrative:** int.penn_station_sign, int.penn_wayfinding, int.penn_departures_board, int.penn_amtrak_tickets, int.penn_lirr_tickets, int.penn_track_0..2, int.penn_police_post, int.penn_information, int.penn_7th_ave_exit, int.penn_ind_tablet.

## Kitchen dressing pass (2026-12-03)
- **Board:** docs/interiors/homes_kitchens_v1.jpg (Nick's kitchen, left; Delphine's, right).
- **New kit module kit/kitchen.ts.** `kitchenRun` lays out one wall: refrigerator, gas range, base cabinets and a porcelain sink with a gooseneck faucet, then wall cabinets and a hood shelf. Its parts:
  - the gas range has a backguard and clock panel, four grates, knobs and a chrome oven handle;
  - the base cabinets have a formica top with a steel edge band, door seams and knobs;
  - grade-aware clutter: canisters, bread box, toaster, dish rack, a pot on the front burner, a dish towel on the oven handle.
- **Homes:**
  - Nick's grand flat: white enamel and chrome, plus a breakfast table.
  - Delphine's co-op: mint cabinets and maple uppers.
  - Kitchens over 3.2 m deep get a dinette.
- **Earlier the same day (cutscene set dressing for UI):**
  - Corwin lobby armchairs by the street window (m30).
  - The m22 broadcast rows and radio, shown only while the `cine.m22_lobby` flag is set.
  - The beauty shop's vacant state before `mission.lease` (FOR LEASE, dust sheets), plus a shampoo sink.
  - Kit: foldingChair, cardTable, tableRadio.

## Hotel Pennsylvania v1: lobby, ballroom, service corridor (2026-12-03)
- **Id:** `interior.pennsylvania_ballroom` at 401 7th Ave (1919, 22 floors), on the 7th Ave face. Board: docs/interiors/pennsylvanian_v1.jpg. Stress: 0 failures.
- **Used by:** M06 (the staff entrance), Brownout's opening scene, the M15 opener, M22's lobby deals, and side.buyers_banquet. The hotel is the real Hotel Pennsylvania; the ballroom is the invented Carmine Room (narrative 3 Dec).
- **Lobby:**
  - marble floor with a red border band, square marble columns, a panelled dado, three chandeliers;
  - the front desk with pigeonholes and a key rack, bell and register book;
  - a three-car elevator bank, a cigar and newspaper counter, seating groups, palms and sand urns, a clock over the gallery.
- **Gallery:** framed big-band photographs.
- **Ballroom (Café Rouge grammar):**
  - red carpet, mirrored pilasters with gilt capitals and sconces, red banquettes;
  - a parquet dance floor and round tables in white cloth with settings and carnations, each table with a `wait` marker;
  - the bandstand: scalloped riser, six music stands with logo slots, a drum kit, an upright piano, CAFÉ ROUGE over it, shade lights;
  - the champagne station (coupe tower, ice buckets) beside the service doors.
- **Service corridor:** inside the hero's frontage. Carts with plates, a linen hamper (the quiet takedown `hide` spot), a restricted zone `interior.pennsylvania_service`, and a STAFF ONLY notice.
- **Not built:**
  - M06's staff entrance on W 33rd is another face of the building, which facade openings can't cut. The corridor carries a prop marker toward it; the exterior door is the engine's.
  - interior.garden_lobby is blocked: the Garden building isn't in the world data. Engine has been asked.
- **Art ids:** int.pennsylvanian_desk_sign, int.pennsylvanian_cafe_rouge, int.pennsylvanian_bandstand_logo.
- **Penn v2 density** (board docs/interiors/penn_station_v1v2.jpg, v1 top-left against v2):
  - A retail island between the columns: a coffee shop, a lunch counter and Nadine's, with glass fronts on both long sides, brand signs, counters behind the glass and a `hide` corner.
  - Low soffit bulkheads around all four walls.
  - Narrative queued all 12 Penn art ids. The ticket headers read INTERCITY / LONG ISLAND TICKETS under the invented-brands rule; the ids are unchanged.

## Velvet Moon v1: lobby, auditorium, projection booth (2026-12-03)
- **Ids:** `interior.velvet_moon_lobby`, with child `interior.velvet_moon_auditorium` (HERO_CHILDREN). Building: 229 W 42nd St (1918), the building's only unit. Board: docs/interiors/velvet_moon_v1.jpg (house and back views use the `amb` debug fill). Stress: 0 failures.
- **Generator:** a dedicated one (gen/heroes/velvetMoon.ts) replaces the generic cinema base. The content-hero wrapper keeps its placement and condition.
- **Lobby:** ticket booth, concession, poster frames, the film-can foreshadow.
- **Auditorium:**
  - The full building width (23 m) behind the lobby, about 21 m deep.
  - A cross aisle, then raked rows stepping down 1.6 m to the stage, in three banks with two aisles. Some seats are folded or torn.
  - Proscenium with gilt and red curtains, the glowing screen, amber sconces, exit signs and fire doors.
  - The closed balcony overhead: slab, parapet, stepped seats, rats.
  - Markers: row M's aisle seat (side.the_lost_husband) and hide spots.
- **Projection booth:**
  - Reached by a staff stair from the lobby.
  - Two projectors on pedestals at their ports, a rewind bench and film cans. The stash reads "reel 4 of 12 is missing" (side.projectionist).
  - Outward shells keep the booth and stair from reading as holes when seen from the house.
- **Critique:**
  - The theatre is very dark without the fill (by design: the screen and sconces are the light). The engine's GI and probes will matter here.
  - The film reels are flat stand-ins; edge-on discs would need a rotated cylinder primitive.

## Fifth Ave tower v1 (side.stuck_elevator) (2026-12-03)
- **Id:** `interior.fifth_ave_tower` at 366 5th Ave (1908, 12 floors), by the corner resolver on "5th Ave & W 35th St". Board: docs/interiors/fifth_ave_tower_v1.jpg. Stress: 0 failures.
- **Lobby at brownout:** marble with a dark dado, three elevator cars with bronze dials (car 2's needle stopped between 9 and 10, a taped OUT OF ORDER card), the doorman's desk with a battery lantern (the o2 marker), the directory, a bench. The ceiling fixtures are dead; two battery emergency lamps give the light.
- **Stair tower:** from vertical.ts, lobby to the roof bulkhead.
- **Machine-room penthouse on the roof:** brick shell with a tar cap, owned by the roof cell. Inside:
  - three hoist machines (motor, gearbox, sheave, ropes, brake drum);
  - car 2 with the yellow brake-release lever and handwheel (the o4 service marker);
  - the governor, controller boards and a workbench, under the doorman's battery work light.
- **Not working cars:** the cars are decor (no mover), because the upper floors aren't built. The quest runs on markers: o2 doorman, o4 handwheel, o5 "car 2 doors".
- **Address mismatch:** the side quest's text says E 34th & 5th, which would be the Empire State Building. content/interiors.json says W 35th, west side; I followed interiors.json and flagged it to narrative.
- **Foreshadow tells in generated units (3 Dec):**
  - `buildIndex` resolves four of narrative's newer interior tells to Tier B units (the same pass as the collectibles; `tellsByUnit` in public/data/interiors/collectibles.json). The runtime passes them into the build, and foreshadow.ts `UNIT_TELLS` draws each as a story-state variant:
    - tin birds on wire perches in a clothing-shop window, E 31st;
    - hats on wooden heads with one bare, in a W 39th garment showroom;
    - the freight-gate plate (int.fs_lost_shoe_before) at a W 37th showroom near 7th Ave;
    - a cartoon wall with the empty NEXT WEEK frame (int.fs_caption_before) in a W 44th bar.
  - Foreshadow is now 19 of 25. Left: the three rooftop items, which wait for the pigeon roof.
  - The postcard resolve now places 15 cards in interiors, with 0 unmatched after narrative's moves.

## Ashgrove Trust, 34th St branch v1 (M16 Margin Call) (2026-12-03)
- **Id:** `interior.bank_branch` at 358 5th Ave (1920, 13 floors). Board: docs/interiors/bank_branch_v1.jpg. Stress: 0 failures.
- **Banking hall:** marble with a dark dado, a coffered ceiling with bronze pendants, and:
  - the teller line (marble counter, brass grille, glazed windows, pen stands, number plates, a teller slot at each window);
  - check-writing stands down the middle with deposit slips;
  - the guard post, a clock, the ASHGROVE TRUST COMPANY sign;
  - the officers' platform behind a bronze rail (two desks, a secretary, a bench);
  - the vault door open on its hinge behind the locked day gate.
- **Whitlock's corner office:** walnut panelling, the desk with the file on the blotter, a green-shaded banker's lamp, two client chairs, a bookcase, glass onto the hall. Markers: `whitlock` slot, M16 o2 service marker.
- **Fixes during review:** the office first z-fought with the hall's floor and walls (now inset), and the partition above it baked dark (now owned by the hall).
- **Art ids:** int.ashgrove_trust_sign, int.ashgrove_whitlock_nameplate.

## Carmen's apartment v1 (2026-12-03)
- **Id:** `interior.carmen_apartment`, flat 5D. Board: docs/interiors/carmen_apartment_v1.jpg. Stress: 0 failures.
- **Placement:**
  - Pinned to building 2445, a 1962 slab on the W 26th St face (`HERO_PLACEMENT.building` + `face`). The data's address for it is 407 W 25th St.
  - The 8th Ave corner buildings have cruciform plans or narrow ends that squeeze `genHomeTower`'s flat to unwalkable widths. I tested each Penn South-era candidate with the reachability check before choosing.
  - Placement gained `minYear` (skip pre-Penn South buildings) and `face`.
- **Dressing (homes.json portrait):**
  - living room: the sewing machine by the window with a mending basket, the sofa with a crocheted throw, a console TV, the saint candles (five glass novena candles lit, a framed saint, Teddy's academy photo face-up);
  - kitchen: the kit run with the pot on the front burner, the red oilcloth kitchen table;
  - bedroom: a chenille bed and a dresser.
  - The kitchen kit's dinette now takes a per-home tabletop (`finishes.kitchenTable`).
- **Critique:** `genHomeTower` still assumes the flat grows toward −x from the stair tower. A layout that picks the side with room would let the 8th Ave buildings work; noted for the homes pass.

## The Commodore's roof v1, and the rooftop foreshadow (2026-12-03)
- **Id:** `interior.pigeon_roof` at 207 W 28th St (1925, 6 floors), fronting W 29th through the block. Board: docs/interiors/pigeon_roof_v1.jpg; the gallery has no roof surface (the engine draws it), so the floor below shows. Stress: 0 failures.
- **Placement:** gained `maxFloors`. Walk-ups only; the first pick was a 21-floor tower.
- **Build:** a walk-up tenement base (genTenement: hall, stair, bulkhead, tar), plus:
  - the Commodore's coop: a loft on legs with chicken-wire front, tar-paper roof, perches, landing board, about 14 birds, a feed bin;
  - his folding chair and coffee can (`the_commodore` slot, `wait` marker) and a bamboo flagging pole with its rag;
  - a tar beach (two beach chairs, a towel, a transistor radio);
  - a plank across the nearest non-street parapet to the next roof (`roof_gap` traversal `tv.pigeon_roof_plank`).
- **Foreshadow:**
  - pigeon_commodore before/after: the IF FOUND sign, then CHAMPIONS ALL HOME (int.fs_pigeon_commodore_before/after), on the coop.
  - coop_thief: an empty wire basket with feathers on a W 35th tenement's parapet.
  - water_tank_radio: chalk hearts and an arrow toward a water tank on a W 36th tenement near 9th, with the after-state second set pointing back.
  - Both are UNIT_TELLS roof tells resolved by buildIndex.
  - **All 25 interiors-owned foreshadow items are now placed.**

## Quality pass: precinct front room (2026-12-03)
- **Desk:** the desk front was a featureless dark slab at eye level. It now has raised panels with a dark plinth and top moulding, and a brass DESK OFFICER plate (int.precinct_desk_officer).
- **Room:** the flag on its staff behind the desk (moved off the gate passage), a wall clock and the MIDTOWN CENTRAL PRECINCT plaque over the desk (int.precinct_plaque), a patrol-notice cork board, a radiator, a coat rack.
- **Housekeeping:** Whitlock's nameplate comment corrected to G. R. (Gordon). Narrative's brand renames (Manhattan Tomes, Shuffler, Valmonde, Halvorsen) need no change, because interiors reference brands by id only.

## Art upgrade, first four heroes (3 Dec)

Oversight's directive: real meshes, trim on every wall and ceiling, practicals that emit, nothing black, and a measured prop density. Boards: `docs/interiors/velvet_moon_v1v2.jpg`, `bank_branch_v1v2.jpg`, `station_house_v1v2.jpg`, `carmen_apartment_v1v2.jpg`.

**New kit**
- `kit/arch.ts`: wallBreakup (pilasters, panel mouldings, frieze and cornice), ceilingCoffers with rosettes, theatreRow (shaped seats).
- `kit/civic.ts`: potted palm, rug, stanchions, big clock, flag stand, pedestal desk, banker's lamp, bookcase, sconce, globe pendant.
- `kit/domestic.ts`: panelled bed, nightstand, table and floor lamps, curtains, picture rail, coffee table, crucifix, calendar, hall tree, telephone bench, bath fittings.
- Low tier simplifies palms, grilles, flutes, books, rosette beads and clock ticks.

**Tooling and lighting**
- `tools/interiors/density.ts` prints props/m² and tris per room. Targets: public ≥6, homes ≥8, back-of-house ≥4. Circulation is exempt.
- Bake: an absolute fill floor, so no face bakes to black.

**Per room** (tris are High / Low; draws are the gallery's draw calls for the whole interior)

| Interior | Room | m² | props/m² (v1 → v2) | tris High / Low | Draws |
|---|---|---|---|---|---|
| Velvet Moon | lobby | 70 | 2.4 → 6.7 | 12.7k / 6.6k | 6–13 |
| | auditorium | 485 | 9.5 | 99.6k / 31.8k | |
| | booth | 27 | 1.1 → 6.5 | 4.2k / 1.8k | |
| Bank | hall | 347 | 1.1 → 7.4 | 82.4k / 38.1k | 10 |
| | Whitlock's office | 23 | 2.0 → 16.4 | 8.0k / 4.0k | |
| Precinct | public room | 83 | 1.5 → 7.9 | 18.7k / 9.4k | 10–14 |
| | booking | 75 | 1.4 → 4.1 | 9.9k / 6.8k | |
| | corridor | 19 | 0.2 → 3.7 | 2.5k / 1.5k | |
| Carmen 5D | living | 21 | 2.5 → 13.4 | 7.2k / 4.3k | 24–34 |
| | bedroom | 15 | 0.9 → 9.2 | 4.8k / 2.8k | |
| | kitchen | 17 | 5.4 → 7.6 | 4.4k / 2.8k | |
| | bath | 11 | 2.1 → 6.0 | 2.8k / 1.8k | |
| | foyer | 10 | 0.4 → 4.7 | 2.0k / 1.3k | |

**Still short**
- Carmen's foyer and bath are under the homes target of 8. Both are small rooms that hold their fixtures.
- Velvet Moon's auditorium is the heaviest room at 31.8k Low tris. Seat rows beyond the screen's falloff could drop to the Low seat on mid tiers.
- No engine number for the phone tier exists yet. The working target is ≤60k Low tris per resident interior, and all four heroes are under it. I've asked the engine to confirm.

**The Corwin and the ER (3 Dec)**

Boards: `docs/interiors/corwin_sro_v1v2.jpg` and `pennington_er_v2v3.jpg`.

- **Corwin SRO rooms:** a shared `sroDress` pass runs on top of each story dressing. It adds a picture rail, a shelf over the bed (cans, a coffee jar, paperbacks, a clock), coat hooks with a coat, a curtain on a wire, a rag rug, a cardboard suitcase, empties and a calendar. Nothing goes within a metre of the door.
  - Props/m²: 9F 2.8 → 6.6, 1104 1.8 → 5.5, 1112 2.4 → 6.1.
  - Each room is about 2k tris High.
- **Pennington ER:** bays 1.1 → 4.4 props/m², corridor 0.4 → 3.7. Bays are about 17k tris High / 10k Low; the whole ER is about 33k High.
  - Bays: cabinets, wall gas panels with gauges and a BP gauge, exam lamps, dispensers, sharps boxes, dressing shelves, visitors' chairs, pedal bins, blankets and charts.
  - Equipment: a crash cart with a defibrillator and a wheelchair.
  - Trauma room: instruments, an anesthesia machine, O2 cylinders, a scrub sink, supply shelving, and a lit X-ray viewbox that is a practical light.
  - Corridor: the station is dressed (chart rack, phone, typewriter, stools) and there is a parked gurney, a handrail and notices.
  - Both ceilings have a suspended T-bar grid.
- **Still short:** the ER bays (4.4) and the Corwin corridors (1.5, counted as circulation) are under the public target of 6.

## v3 light and materials (3 Dec)

Oversight's v3 notes. Boards: `docs/interiors/bank_branch_v2v3.jpg`, `velvet_moon_v2v3.jpg`, `pennington_er_v3v4.jpg`, `corwin_sro_v2v3.jpg`.

**Bake, all interiors**
- Contact shadows: every prop's box darkens the surfaces under and around it, crisp at the base and softer the higher it stands. Kit.contacts feeds the bake through a 0.5 m bucket grid.
- The one-bounce fill now carries the vertex AO and the contact term.
- The absolute floor drops from 0.20 to 0.13, so fixtures pool light instead of sitting on a flat fill.
- Floors tessellate at about 0.25 m on High so the shadows resolve.

**Materials**
- Terrazzo chips are about 4× finer (tile 1.0 → 0.28 m).
- Terrazzo and marble floors get a polished grazing-angle sheen, cut by the wear amount and by scuffs.
- Ceiling water stains and peeling plaster are soft tide marks and darker patches, not hard cut-outs.

**Bank**
- Globe pendants put most of their light in a pool below, with a weak omni part.
- A worn, dull traffic path runs from the doors to the teller line.
- The flag stand in Whitlock's office (the stray red sheet) is gone.

**Velvet Moon**
- The screen runs a projected film (Pat.Film): our own procedural night footage in three shots (skyline, a hat-and-coat silhouette in a doorway, headlights on a wet street), with 18 fps gate weave, grain, scratches, flicker and vignette.
- The screen casts a cool, flickering light onto the front rows, far rows, side walls and ceiling.
- A projector beam (Pat.Beam, `Kit.beam`) runs from the booth port to the screen through house haze. It is brightest at the port, has soft edges and drifting motes, and flickers with the shutter.
- Seats: brighter house half-lights, amber aisle step lights at the seat ends, and a darker aisle runner.
- Lobby: lightbox poster cases, a fluorescent over the concession, and sconces down both walls and flanking the house doors.

**ER and the Corwin:** they pick up the same contact shadows, AO and pooled light from the bake.

## v4: edge detail, floor gloss, shadows (3 Dec)

Boards: `docs/interiors/bank_branch_v3v4.jpg`, `velvet_moon_v3v4.jpg`, `pennington_er_v4v5.jpg`, `corwin_sro_v3v4.jpg`.

**All hero rooms**
- `Kit.rich` is on for every hero unit. Each room() wall now gets a chair rail broken at openings, a stepped cornice, outlet plates along the floor runs, a vent grille on long walls, and a riser pipe in worn rooms. These sit on top of the existing baseboards, casings and switch plates.
- The ER corridor and the Corwin corridors were plain `k.wall` planes. They now call `trimEdge` explicitly.
- Fix: trimEdge compared opening heights as if relative to the floor, but callers pass absolute heights. On upper floors, baseboards ran across doorways. It now compares against the wall's own floor.
- Shadows: solid props (≥25 cm in plan, ≥10 cm tall) now also join the bake's occupancy grid, so the lamps cast real shadows from desks, counters, gurneys and seat rows. The contact shadows stay as well.

**Bank floor**
- Terrazzo tile is 0.5 m (between v2 and v3), and the chip contrast is boosted ×1.55.
- Each pendant has a floor glint decal (Pat.Glint): its soft reflection, stronger at grazing angles and weaker where worn.
- The worn path is the same stone with the sheen removed.
- The pendants put more light into the pool below them (shade ×1.5, omni ×0.25).
- I asked the engine for SSR on High. The glints remain as the Low-tier stand-in.

**Velvet Moon**
- Film: soft building silhouettes, rounded windows with halation, a glowing horizon, and lighter grain.
- Seat backs: a thin cool rim line from the screen, stronger near the screen.
- Lobby: lighter wallpaper and higher fixture output. The concession now has a lit menu board, a red REFRESHMENTS fascia, a counter strip light and lit poster frames.
- The old "lobby_back" frame was the gallery's `view=back`, which in this building lands in the auditorium. It is relabelled `house_from_screen`, and a real lobby reverse shot (`lobby_rev`) is added.
- Art slots (one-sheets, menus) only render in the engine, not in the interiors gallery, so the lightboxes show their glow without the poster.
- Fallen-plaster debris is now flat chunks instead of 18 cm slabs.

**Triangles, High / Low**

| Interior | High | Low |
|---|---|---|
| Velvet Moon | 138.6k | 49.4k |
| Bank | 97.7k | 43.0k |
| Corwin | 74.1k | 41.6k |
| Precinct | 73.9k | 37.6k |
| Carmen | 50.4k | 25.7k |
| ER | 36.3k | 20.8k |

All six are within the 60k Low budget.

## v4.1 fixes and queue top-ups (3 Dec)

Board: `docs/interiors/v4_1_fixes.jpg`. The left column is v4; frames that are new in v4.1 have no left image.

**Velvet Moon**
- Seat rims are dropped because they striped. The front three rows get extra screen spill instead.
- The film's roofline has setbacks, water tanks on legs and a spire.
- Fix: the booth stair grew toward −x from the centre of its cell, so 0.6 m of stair and soffit stuck into the lobby. That was the black diagonal.
- The standee now faces the doors on a strut, beside the ticket booth.
- The concession has menu and one-sheet art slots and its own camera (`cam=4.6,1.6,3.4,270,-4`).

**Gallery**
- Art slots render a placeholder card (poster, menu, photo or notice) titled from the art id, in the gallery only.

**Bank**
- Floor glints are a stretched reflection, long toward the camera and narrow across. The decal's local axes are mapped to world space with screen derivatives, so the streak follows any building yaw.

**Corwin**
- Each room gets one riser, tucked into the corner with wall brackets (it was one per wall).
- Corridors: one piece in each wall gap between doors (radiator, framed notice, fire-hose cabinet, extinguisher, butt can or folding chair), papers and milk at some doors, and a lit EXIT over the stair door. Corridors go from 1.5 to 3.5 props/m².

**ER bays**
- New: CRT monitors on wall arms, pillows, step stools, gowns on hooks, call cords, wall diagnostic sets, chart holders, tissue and glove boxes, bedpans and thermometers.
- New: a glass-front instrument cabinet in trauma, a supply cart, a linen hamper, and a hand-wash sink with notices and a clock.
- Density goes from 4.4 to 5.9 props/m².

**Triangles, Low tier:** Velvet Moon 43.4k, ER 23.2k, Corwin 43.7k.

## Phone budget, per interior (engine, 3 Dec)

Per resident interior on Low: ≤150k tris, ≤80 draws, ≤16 MB textures (KTX2, lightmaps included), ≤4 dynamic lights with 1 shadowed. I keep my own ≤60k Low tris target.

| Interior | Low tris | Draws (all cells resident; portals cull most) | Textures | Dynamic lights | Shadow candidates (`shade`) | Baked lights |
|---|---|---|---|---|---|---|
| Velvet Moon | 43.4k | ~9 | shared 10.5 MB | 0 | 0 | 66 |
| Bank | 43.0k | ~5 | shared 10.5 MB | 0 | 26 | 62 |
| ER | 23.4k | ~12 | shared 10.5 MB | 0 | 2 | 22 |
| Corwin (36 cells) | 44.4k | ~76 (one floor's cells are about 12) | shared 10.5 MB | 0 | 1 | 62 |
| Precinct | 37.7k | ~11 | shared 10.5 MB | 0 | 0 | 20 |
| Carmen 5D (28 cells incl. stair) | 25.7k | ~55 (the flat alone is about 10) | shared 10.5 MB | 0 | 4 | 42 |

- **Textures:** every interior shares one 20-layer surface array (albedo plus detail). Each costs 2 × 20 × S² × 4 B: at 512² that is 42 MB, over budget. Low and phones now load 256² (10.5 MB, downsampled from the 512 files). Medium is 512² on desktop and High/Ultra 1024² on desktop. Lighting is baked into vertices, so there are no lightmap textures. KTX2 compression of the array is open for the engine and would cut it further.
- **Lights:** all interior light is baked, so none is dynamic. Only `shade` lights are shadow candidates; LightOut says the engine promotes the 2 nearest the camera per cell. On Low it should take 1, which keeps the bank's 26 globe pools within budget.
- **Draws:** the interior material is shared, so each cell costs one opaque and one glass draw, plus doors and models. The Corwin and Carmen's tower stay under 80 only because portal culling keeps a single floor resident.

## The Varelas and Delphine flats, lived-in pass (3 Dec)

Boards: `docs/interiors/varelas_apartment_v1v2.jpg` and `delphine_apartment_v1v2.jpg`. Oversight's references: Franklin's aunt's house and Floyd's apartment.

**Shared helpers in homes.ts**
- `bedroomExtras`: panelled bed, nightstands with lamps and a book, a chair with a cardigan and folded slacks, a hamper with a shirt spilling out, slippers, curtains, a picture rail and a rosette.
- `bathExtras`: toilet, medicine cabinet with bottles, towels, shower curtain, mat, hamper, toothbrush glass and toilet roll.
- `kitchenExtras`: calendar, clock, radio, dishes stacked and drying, glasses, cereal and coffee on the fridge, a fruit bowl and mail on the table.
- `foyerExtras`: hall tree with coat and hat, telephone bench, runner, shoes by the door and a framed photo.

**Delphine 7C**
- A console TV with a doily, folded laundry on the sofa, a basket still to fold, magazines by the set, a floor lamp, framed photos over the TV, curtains, and a coffee table when the plan has a dining room.
- Props/m²: living 10.6, bedroom 8.7, kitchen 11.6, bath 10.9, foyer 3.6.
- Triangles: 52.3k High / 27.9k Low.

**Varelas 11A**
- Living room: a console TV, a floor lamp by Eleni's chair, a palm, a drinks cart with metaxa and ouzo, a lace runner with framed photos and a vase on the piano, the Greek paper on the coffee table, worry beads, and curtains.
- Bedroom: Eleni's icon corner (shelf, icon, a burning red-glass kandili), a dresser with cologne and a jewellery box, a rug, and Nick's suit on a valet stand.
- Gallery foyer: a console table with a mirror and a vase, a bench, two framed paintings, an urn of umbrellas and walking sticks, and a rug.
- Props/m²: living 6.7, bedroom 4.7, kitchen 5.3, bath 6.2, foyer 1.4, dining 1.8. The bedroom and the 40 m² gallery foyer are under the homes target of 8. The flat is meant to read sparse and kept, and I have not padded it.
- Triangles: 68.0k High / 30.6k Low.

**Kit fix:** chenille rows on the bed are a shade lighter than the spread, so they no longer read as stripes.

## Flat fixes and the interior validator (3 Dec)

Boards: `docs/interiors/varelas_apartment_v2v3.jpg` and `delphine_apartment_v2v3.jpg`. The living and bedroom rows use the new opposite-corner camera (`view=cell2:<cell>`); the v2 shots from the first corner showed the bed's foot and missed the clutter.

**Validator** (`src/interiors/validate.ts`)
- Run it with `npx tsx tools/interiors/validate.ts [ids]` (the default is the art-pass heroes), or add `&validate=1` to a gallery URL for counts in the overlay plus the full list in the console.
- It works from debug builds, which return every prop box and typed scale records (`Kit.record`).
- Checks:
  - **floating:** support propagates from the floor, ceiling and walls, through resting, hanging and side contact; a box with no grounded chain is flagged. Results are sorted biggest first.
  - **scale:** real-world ranges for lamp shades, beds, nightstands, towels, doors, chairs and sofas.
  - **camera:** a board camera (cell corners and camera marks) inside or within 10 cm of a prop.
  - **door:** the closed leaf must lie in its portal (or, for a mid-cell gate, in its cell).
- The CLI exits with code 1 on any camera, scale or door issue. Floating is advisory.

**Real bugs it found and I fixed**
- Doors with the leaf on the wrong side of the hinge, so a closed door covered the wall and left the doorway open. Found in every tower flat (bedroom and bath), the Corwin pit, the Arden boiler room, the Varelas & Co. compressor room and the Herald Square passage gate.
- Theatre seat pans hovering between their standards.
- Corwin coats hanging 8 cm off their hooks.
- ER gowns and sharps boxes hung on the curtain line.
- The ER anesthesia machine floating 10 cm (it now has casters).
- The bank platform's front rail had no posts.
- The chandelier ring hung free of its body (now held by six arms).
- The booth film cans hovered in a staggered stack.
- Long kitchens: after the counter run was shortened, the radio, dishes and glasses were left standing where no counter was. Caught before render.

**Flats**
- Beds: no more slat-like chenille rows. They now show a turned-down sheet, the spread over the foot, pillows and a blanket.
- Lamp shades are true size: 28 cm across, base 13 cm.
- The shower curtain has folds, rings, a print and a rod, drawn back to the tap end.
- The sewing machine has a fitted cover.
- The piano top has a 60 cm runner and standing frames.
- Long kitchens get a 4.6 m run plus a pantry corner: cupboard, jars, radiator, wall phone, broom and pail.
- The gallery renders doors closed, as in game; add `?doorsOpen` to show them open.

**Remaining validator counts** (floating is mostly attachment the boxes can't see, such as glass-topped cases)
- Floating: bank 4, Velvet Moon 77, precinct 5, Carmen 4, Corwin 8, ER 4, Varelas 19, Delphine 1.
- Camera: only the kitchen opposite-corner views, which stand in the fridge. Boards don't use that camera.

## Scanned plants and validator clean-up (3 Dec)

Board: `docs/interiors/plants_concession_v1.jpg`.

**Plants.** The procedural "folded paper" fronds are gone on Medium and up. `CV.pottedPalm` and the flats' `plantAt` now seat
a CC0 Poly Haven leaf crown (alpha-masked leaf cards) in the kit urn or terracotta pot:

| Key | Source | Tris | Used for |
|---|---|---|---|
| `fern` | fern_02 (variant b) | 2.4k | lobby urns, h >= 1.6 (bank, scale 1.8) |
| `calathea` | calathea_orbifolia_01 (variant a) | 5.9k | room plants (homes, precinct, bank office) |
| `fern_small` | fern_02 (variant a) | 0.8k | small sill and table pots |
| `potted_plant` | potted_plant_04 | 6.1k | tabletop succulent (fetched, not yet placed) |

- `fetchProps.ts` has two new options. `--only k1,k2` merges into the existing manifest and ledger without refetching the rest. A `node` entry keeps one variant of a multi-variant scan, moved to the origin.
- All four are logged in `docs/licenses/ASSETS.md`.
- The light-weight scans were the only option. potted_plant_01/02 and pachira are 70–96k tris.
- Low (phones) keeps the procedural fronds, so the Low tri counts are unchanged.

**Validator.**
- Every plant records a `plant` box (leaf volume). The camera check now tests board cameras against it; thin tubes and model cards never reached the contact list.
- Glass boxes are now supports (glass shelves, case tops). They are not reported themselves.
- Thin glass panes now register their contact.

**Fixes.**
- Varelas living plant: moved off the board-camera corner to the window wall.
- Flat kitchens: the run stops 0.45 m short of the corner, with a pedal bin and broom in the gap, so the fridge no longer contains the opposite-corner camera. The cereal box and coffee can follow the fridge.
- Corwin SRO: the window AC is centred in the sash.
- Velvet Moon, 77 → 0 floating:
  - The concession counter stands 0.9 m off the back bar with a staff aisle. The popcorn machine previously hung in the air past the counter's end; it and the cartons now sit on the counter. The lip strip light is on the counter face.
  - Aisle step lights are on the end standards. `theatreRow` now closes every run with a standard, not only the row's last.
  - The screen frame has wall brackets.

Validator (High, all art-pass heroes): camera 0, scale 0, door 0. Floating residuals:

| Hero | Floating |
|---|---|
| Velvet Moon | 0 |
| Delphine | 1 |
| Bank | 4 |
| Carmen | 4 |
| ER | 4 |
| Precinct | 5 |
| Corwin | 8 |
| Varelas | 19 |

## Penn Station art pass v2 (3 Dec)

Board: `docs/interiors/penn_station_v1v2.jpg`. Dressing lives in `gen/heroes/pennDress.ts`, called at the end of
`genPennStation`.

**Concourse**
- Every clad column carries one of three things:
  - a backlit ad box with a glowing edge and an AMBIENT brand poster;
  - a fire extinguisher on its bracket under a red FIRE plate;
  - a blade direction sign hung from the ceiling, lettered both faces (wayfinding and 7th Ave exit art).
- Gum and butts gather at the column bases.
- Litter drifts to the ticket windows, lockers, payphones and gates; the walked middle stays sparse.
- The waiting rows get luggage, newspapers, the sleepers' cardboard, bags and bottles, and concrete planters at the row ends with fern crowns (CC0 scans on Medium+).
- Benches face the track gates.
- A newsstand kiosk stands on the floor: papers, magazine racks, canopy, sign, tube light.
- About a quarter of the troffers are dead (grey tubes, no light), so the light pools instead of washing evenly.

**Elsewhere**
- 7th Ave passage: lit poster frames between the shopfronts, trash cans, a grime band at the wall foot, wall-side litter, two sleepers' alcoves.
- IND platform and mezzanine: trash cans, newspapers, litter, a sleeper.
- 8th Ave vestibule: a door-width rubber mat.

**Fixes**
- The 8th Ave stair's lower fluorescent hung a metre below the stair ceiling.

**Validator**
- `k.floor`, `k.ceiling` and every stair flight now register as validator-only supports, so fixtures under dropped ceilings and rail posts on stairs no longer read as floating. The camera check uses props only.
- Penn floating went from 76 to 0.
- Penn is now in the validator CLI's default list.

**Budget:** High 337k tris (v1 317k); Low 105k (v1 92k). That is under the 150k phone cap, but over the interiors' own 60k target. Penn is about 5,200 m² across seven streamed cells, and the largest (the concourse) is 43k on Low.

**Gallery:** the free-fly camera clamps to the terrain, so below-grade heroes need `&lift=14` with an explicit `cam=` (cells taller than 5.5 m skip the corner views).

**Next pass:** ceiling eggcrate depth and stains, crowd slots, a second shop wall on the passage.

## Velvet Moon projector light state (UI request, 3 Dec)

Board: `docs/interiors/velvet_moon_projector_states.jpg`.

- **Switched spill.** `Interiors.screen(id).setPlaying(false)` now drops the screen's spill on the house and the projector beam as well as darkening the screen. That gives UI shot s10, "the empty house from the screen's side, the beam off".
- **How it works.**
  - Screen-spill lights carry `LightOut.screen`, and the auditorium cell carries `CellOut.screenLit`.
  - The bake puts that spill into the cell's window channel (`light.w`, unused there: the auditorium has no windows).
  - The runtime gives screen-lit cells a look (`screenLook`) whose window colour is the screen's cool spill times the projector state.
  - The beam shader scales by the same uniform.
- **Gallery:** `?projector=off` shows the off state.
- **Screening slots** (UI blocking):
  - The aisle seat is kept empty and marked as a prop.
  - `screening_cho` sits one seat in, `screening_lead` beside her.
  - The `faces_lit_by_screen` camera mark is centred between them.

## Penn Station v3 (oversight 3 Dec: "still a vast, clean, empty floor")

Board: `docs/interiors/penn_station_v2v3.jpg`. The work is in `dressPennV3` in `pennDress.ts`.

**Floor wear at hall scale**
- Worn traffic lanes run from the 8th Ave connector to each track gate, to the 7th Ave passage and to the LIRR windows. There is also a queue strip in front of the windows.
- Each lane is three stacked matte strips, stepping only slightly darker toward its middle. A single dark strip read as paint.
- Two-ring patches break up the terrazzo, and glazed puddles sit at the two mouths.

**Sightline breakers**
- A back-to-back bank of eight phone booths under a lit sign.
- A line of parked redcap carts by the gates, some with luggage.
- A lit gate sign over each stair head, carrying the TRACK art.

**Ceiling depth**
- Soffit beams on the column lines.
- Two duct runs with seams and diffusers.
- Water stains on the tiles.

**Validator and budget:** 0 issues. Low is 111k tris; oversight accepted this hero under the 150k phone cap.

## Penn Station v3.2: shader wear and puddles (oversight 3 Dec: "real wear has no edges")

Board: `docs/interiors/penn_station_v3_wear.jpg`.

The lanes, patches and puddles are now shader decals in the glass (transparent) pass, alongside the beam and glint decals. They are drawn with `k.quad(..., { glass: true })` and need no geometry beyond one quad each.

**`Pat.Wear` (30).** The decal's uv runs along the lane in metres; the length is in `pat.w` and the half-width in `pat.y`.
- Opacity is a wide Gaussian across the lane. Its centre line and width wander with low-frequency world noise, mid-frequency noise breaks it up, and it fades at the ends.
- The colour is a darker, lit grime.
- Opacity rises at grazing angles, where it cancels the floor's polish. That is the reduced-sheen term.

**`Pat.Puddle` (31).** The decal's uv is in metres from its centre; the radius is in `pat.y`.
- The outline is noisy and wandering, with a thin wet ring around it.
- The surface is dark water with a sharp Fresnel reflection of the room's baked light, giving a low-roughness look.

**Penn uses them for:**
- lanes from the 8th Ave connector to the gates, the passage and the LIRR windows;
- the queue strip;
- 16 random wear patches;
- three puddles at the two mouths.

## The Pennsylvanian, art pass v2 (3 Dec)

Board: `docs/interiors/pennsylvanian_v1v2.jpg`. The work is in `hpDress` in `pennsylvanian.ts`.

**Lobby**
- A coffered ceiling.
- Pilasters, panel mouldings and a cornice on the three inner walls, skipping the pigeonholes, the gallery opening and the elevators.
- Sconces.
- A rug under the seating, with lamp tables at the sofa ends.
- Brass stanchions at the front desk and a banker's lamp on it.
- A brass birdcage luggage cart with cases and a hatbox.
- A hotel directory notice.
- The palms are now CC0 scanned plants in green-glazed urns. The corner plant moved out of the board camera.

**Ballroom**
- A coffered ceiling with gilt rosettes, and a stepped gilt cornice.
- Gilt panel mouldings between the mirrored pilasters.
- A pleated red drape and valance behind the bandstand.
- Table settings: napkins, cutlery, candle pairs, an ashtray and a menu card.
- A waiter's sideboard with plate stacks, and corner plants.
- The drum toms are on stands.

**Service corridor**
- Linen shelving, spare banquet chairs, a mop and bucket, a time clock.
- The carts are on wheels.

**Validator and budget:** 0 issues (it was 11 floating and 1 camera). Low is 54k tris, inside the 60k target. The Pennsylvanian is now in the validator's default list.

## Velvet Moon seats v2 (oversight 3 Dec: "flat maroon slabs")

Board: `docs/interiors/velvet_moon_seats_v1v2.jpg`.

**The seat.** `arch.theatreRow` now builds a 1970s movie-house seat:
- a lofted back, reclined and bowed toward the sitter, on a wooden rear shell;
- a rounded cushion (about 12% tipped up, for UI's empty-seat beat) with a darker sat-in patch;
- worn seats are a darker velour, not black;
- cast-iron standards (foot, leg, arm bracket) shared between neighbours, with rounded wooden armrests;
- on aisle ends, an octagonal cast ornament and a brass row plate.

**Cost.** About 170 tris a seat on High, fewer on Medium; Low keeps the box seats. The Velvet Moon is 238k on High and unchanged at 44k on Low.

**Not GPU-instanced.** The house is lit by baked screen spill that the projector switches (`screenLook`). Instanced models are lit by up to two point lights per cell, so they would receive neither the spill nor the switch. This should be revisited once the engine offers per-instance baked light.

**Rows.** Sticky soda spills (small `Pat.Puddle` decals), gum and spilled popcorn under the seats. A red glow from the exit signs. The raked floor, aisle runners, sconces and step lights were already there.

**Reference.** No RDR2 frames are in the board: third-party game captures cannot go into the CC0 repository.

## The Pennsylvanian v3 (oversight 3 Dec: what still read "blockout")

Board: `docs/interiors/pennsylvanian_v2v3.jpg`.

**Lighting.** A darker mood: lobby chandeliers at 1.6 and 2.1, ballroom chandeliers at 2.8. Warm glint pools (`Pat.Glint`) sit under the lobby chandeliers in the marble, and the sconces are stronger. Contact shadows and AO come from the bake.

**Walls.**
- Lobby: striped paper above the panelled dado.
- Ballroom: a red trellis damask.
- The panel mouldings stay.

**Mirrors.** The mirror material is now smoked, antiqued silver: a view-dependent band, foxing spots and a self-lit term carrying the room's light. They were rendering as black slabs.

**Tablecloths.** A draped skirt: a loft whose folds deepen toward a slightly flared hem (32 segments; 16 on Low).

**Seating.**
- New `civic.chesterfield`: bun feet, a plinth with piping, loose cushions, a back as high as the rolled arms, button tufting.
- New `civic.clubChair`: rolled arms, a rolled and tufted back, piping, short legs.
- Both replace the lobby's box sofas and armchairs.

**Floor.**
- Marble veining at higher contrast: sharp primary veins, fine secondary veins, a cloudy body. This applies to all marble.
- Black inlay lines on both edges of the red border band.
- The lobby rug has a patterned field and a knotted fringe (`civic.rug` fringe option; a single strip on Low).

**Validator and budget:** 0 issues. Low is 57k tris.

## Velvet Moon house lights (oversight 3 Dec: "house lights up must read")

Board: `docs/interiors/velvet_moon_house_lights.jpg`.

- **API.** `Interiors.screen(id).setHouseLights(up)` lifts the screen-lit cells' baked house lamps and their glow together (×3.4) and warms the tint: sconces, under-balcony downlights, rosette pendants and step lights.
- **Independent of the projector.** House up with the projector off is "between shows". House down with the projector on is the show.
- **Gallery:** `?house=up`.
- **How it works:** the switch rides on the same `screenLook` as the projector spill (getters on `lampPower` and `lampTint`), so it costs nothing to switch.

## Marble and leather v3.1 (oversight 3 Dec)

Board: `docs/interiors/marble_leather_v31.jpg`. Both changes affect every marble and leather surface in the game.

**Marble (`Pat.Terrazzo` variant 2).**
- Veins come from domain-warped ridged noise, so they branch and wander.
- Their width varies along each vein, and a low-frequency mask fades them out. A faint secondary web sits over a warm, cloudy body.
- Contrast is lower: at most 60% toward the vein tone.
- The polish term is higher for marble (0.85, against 0.55 for terrazzo), and the lobby's chandelier glints reflect in it.

**Leather (`Pat.Vinyl`).**
- The leather texture is tiled at 0.2 m, and its luminance modulation is clamped and damped to 22%. It had read as mottled camouflage.
- Tufted vinyl (variant 0) keeps its diamonds and gains darker creases along the diamond seams and in the button hollows.
- New variant 1 is plain leather: grain, sheen, and lighter rubbed wear on upward faces such as arm tops and seat fronts. The chesterfields and club chairs use it; their buttons are geometry.

## Fifth Ave tower (lobby and machine-room penthouse), art pass v2 (3 Dec)

Board: `docs/interiors/fifth_ave_v1v2.jpg`.

**Lobby** (a 1908 lobby re-clad in deco bronze in the '30s):
- Ceiling coffers with bronze rosettes.
- Marble pilasters with bronze panel mouldings on the side walls.
- A stepped bronze ziggurat header and fluted jambs on each car.
- A marble floor with a black border band, and a rubber mat at the doors.
- A bronze mail chute and box between the cars.
- A CC0 plant in a bronze urn.
- An out-of-service sawhorse by car 2, and a flashlight on the doorman's desk.

**Machine room**
- A lighter machinery green and a brighter battery work light, so the hoists read in the brownout.
- Brass nameplates, rope slots and an oil can.

**Fixes**
- Roof dressing could put a chimney through the penthouse. `Kit.roofKeepOut` now lists roof footprints the dressing keeps clear of, and the chimney's fallback spot is skipped if it isn't clear.
- The penthouse's exterior shell is built under the new `Kit.asArch`, so it no longer reads as a room-sized prop to the validator.
- `Kit.contact` now keeps cords and poles (any box at least 1.2 cm in some dimension) and drops only hairline wires (thinner than 6 mm in two dimensions). This made the work light's cord a support, and Corwin's floating count fell from 5 to 3.

**Validator and budget:** 0 issues on Fifth Ave, which is now in the default list. Low is 16k tris.

**Next:** the doorman's desk as a real piece; floor marble exposure.

**Fifth Ave v2.1** (board `docs/interiors/fifth_ave_v21_desk.jpg`):
- The doorman's desk is now a deco reception desk: black marble plinth, walnut body with bronze fluting and a band, an overhanging marble top, bronze end columns, an open logbook and a desk phone.
- The lobby's marble floor is a step darker, so its veining reads under the emergency light.

## The Commodore's pigeon roof, art pass v2 (3 Dec)

Board: `docs/interiors/pigeon_roof_v1v2.jpg`.

**Dressing** (all on the tar near the coop):
- Tar patches, puddles (`Pat.Puddle`) and droppings.
- The coop's regulars on its roof and on the feed bin, with feed scattered in front of the landing board.
- Burlap feed sacks and a galvanized fountain on a brick.
- The Commodore's corner: a weathered club chair, a crate table with his radio, and tomato buckets planted with the CC0 small fern on Medium and up.
- A line of washing.

**Fixes**
- The tenement's back half-landing bulb hung from nothing; it now has a drop cord from the next landing (`vertical.ts`).
- The validator skips corner cameras in the generic `floorN` stair halls of walk-ups.

**Gallery**
- The engine draws a building's roof in the game. The gallery now draws a tar plane at the roof cell's level, so roof heroes stand on something in boards.
- The dressing's `y` was checked against the building's real top: both are 21.86 here.

**Validator and budget:** 0 issues; the pigeon roof is in the default list. Low is 16k tris.

## The pigeon roof v3, judged in-engine (oversight 3 Dec)

Board: `docs/interiors/pigeon_roof_v3_engine.jpg`. It is shot in the real game with the sky, the city and neighbors' water towers, at golden hour (7:40 pm) and at dusk (8:40 pm) on the game date, June 21.

**How to shoot in-engine:** `?cam=x,y,z,yaw,pitch&time=HH:MM&timescale=0&at=x,z,h&title=0` (world coordinates).

**Shared rock dove** (`src/shared/pigeon.ts`, with `pigeonThree.ts` for three.js):
- Procedural, so no asset and no licence: a bird silhouette, blue-grey body, paler wings with two dark bars, an iridescent green and purple neck, coral feet.
- 448 tris on High, 336 on Low.
- Four poses (stand, peck, preen, flap) share one topology, so they work as morph targets for idles. `createPigeon()` returns a mesh with `morphTargetInfluences` = [peck, preen, flap].
- `Kit.rawMesh` bakes it into interiors.

**Roof surface**
- `Kit.polyFloor` lays our own membrane over the footprint (ear-clipped; collinear points are dropped, with a fan fallback).
- `Pat.Tar` gives it rolled-roofing courses with laps and shadow lines, sun-faded areas, gravel ballast in patches, fresh-tar repairs with noisy edges, and grit.
- Puddles reflect the sky by time of day: the glass material now has the window-colour uniform.

**Architecture**
- A brick parapet on every footprint edge, with tar flashing and a stone coping cap, gapped where the chase plank crosses.
- Cast-iron vent stacks and a hipped wire-glass skylight.
- The fire escape's gooseneck ladder over the rear parapet.

**Coop**
- Posts and rails, board walls with gaps and battens, a braced underside, a deep roof with rafter ends.
- Diagonal chicken wire with real gaps, a wire door, nest boxes, perches, and a bob-wire trap over the landing board.
- Birds on the board, inside, on the roof and on the tar.

**Validator and budget:** 0 issues. Low is 25k tris.

**Pigeon roof v3.1** (board `docs/interiors/pigeon_roof_v31_engine.jpg`, in-engine at golden hour):
- The roof membrane's albedo is now weathered grey-brown with a sun-bleached top. It read near-black.
- Scale check: the shared rock dove measured 0.416 m long, against a real bird's 32 cm. It is now exactly 0.320 m long and 0.220 m tall. The birds read small because they are small at roof distances; close shots show them properly.

## Hotel Arden, art pass v2 (9 Dec)

Board: `docs/interiors/arden_v1v2.jpg`. The lobby already had its lived-in pass at 6.6 props/m².

**Lobby**
- Rita's bar gets a brass foot rail on brackets and a leather armrest bead.
- A ceiling fan over the tables, water stains on the tin ceiling, and peeling paper on the side wall.
- A sagging tufted sofa and a tired CC0 plant by the desk wall.

**Boiler room** (validator, 20 floating to 0)
- The workbench had no legs; it now stands on four.
- The boiler kit's feed-water line hung beside the shell; it now has brackets down to it.
- The valve wheels have stems and spokes. This fixes every boiler that uses `dress.boiler`.

**Validator and budget:** 0 issues; Arden is in the default list. Low is 27k tris.

## Herald Square station, art pass v2 (9 Dec)

Board: `docs/interiors/herald_square_v1v2.jpg`.

**`dressStationHall`** (new in `pennDress.ts`) is Penn's grammar for any rectangular station hall:
- litter drifting to the long walls and gathering at column feet;
- newspapers, gum, worn lanes (`Pat.Wear`) and puddles (`Pat.Puddle`);
- an optional sleeper's corner.

It is applied to the mezzanine, the island platform and the 33rd St passage.

**Mezzanine mid-height:** lit ad frames on the far wall, hung blade signs, trash cans at the columns, and a wall bench.

**Validator**
- Axis-aligned `k.wall` planes are now supports, so ad frames on the track walls no longer float. This also cleared Corwin's last 3.
- Closed door leaves are now supports: a padlock on the passage gate, signs on doors.

**Results:** 0 issues on all 14 heroes in the default list; Herald Square is now in it. Low is 26k tris.

## Hotel Arden and Herald Square, v3 (9 Dec, oversight review of v2)

Boards: `docs/interiors/arden_v2v3_r2.jpg`, `docs/interiors/herald_square_v2v3.jpg` (gallery, v2 left, v3 right).

- **Arden.**
  - Lobby and bar pendants now cast shaded pools; a warm neon spill comes off the bar back; the corners fall off to dark.
  - The tufted chesterfield is now in view north of the desk run, under a new brass floor lamp (its own pool).
  - The boiler header valves are rebuilt: a short vertical stem, a bonnet, a gland nut and a spoked handwheel.
- **Herald Square.**
  - The mezzanine and track walls carry 14 distinct parody ads from the ambient brand list, each aged: a torn corner, a peeled strip and grime at the foot.
  - Grime bands and thin water streaks run on the white tile. The token booth is lit inside.
  - The platform shows its edge strip, the track bed and the third-rail cover. Litter is tabloid-sized, folded or crumpled.
  - 33rd St passage: the old black shop windows alternate between lit plywood boarding (battens and a posted notice) and tiled ad frames with torn posters. Caged ceiling fixtures cast pools, and every third one is dead.
- **Gallery.**
  - Placeholder cards now show the brand name, not the raw id.
  - The cell view takes `ceye`, `cyaw` and `cpitch` framing overrides.
- **Validator:** both heroes are at 0 floating, scale, camera and door issues.

## Arden and Herald Square v3.1 (9 Dec, oversight's four v3 follow-ups)

Board: `docs/interiors/arden_herald_v3_v31.jpg` (v3 left, v3.1 right).

- **Arden boiler.**
  - The "stray rods" were the feed-line brackets. The line used to hang 0.2 m off the shell on long diagonal stays.
  - The feed line now runs along the shell crown on short saddle straps (`dress.ts boiler`, also used in the Corwin basement).
  - A close shot shows the valves: handwheel, stem, gland nut and bonnet.
- **Herald track bed.**
  - The platform slab is now full depth, so there is no void under the lip.
  - Track: grey ballast with an oil-dark centre strip, ties under the third rail, and running rails (base, web and a bright head).
  - The third rail sits on insulator chairs under its board, which rests on brackets.
  - Fixtures over each track light it, with tabloid litter on the bed.
  - Herald is now 83k tris on High. That is inside the 150k phone budget but over my own 60k target; the ties and litter are the cost.
- **Ad variety (gallery stand-ins).**
  - Six 1970s car-card layouts: type-led, soda bottle, face illustration, cigarette pack with surgeon-general box, airline sky, beer glass.
  - Each parody brand gets a layout by product category. Titles shrink to fit their column.
- **"Blown-out stair opening" (mezzanine reverse).**
  - The white hole was the 33rd St passage mouth cut 7 m off. `k.room` measures x0-wall openings from the z1 end, so it was a hole into nothing, and the real mouth was walled up. Now fixed.
  - The street stair itself drew nothing usable. `k.stair` with a falling rise collapsed to two giant steps, and the entrance cell box stopped short of the lower flight.
  - `Kit.stair` now builds descending flights ascending from the far end, on the same footprint. Penn (5 flights) and Corwin (1) benefit.
  - The street stair flights now sit in the shaft, with dim globes and cool daylight from the door.
- **Gallery bug found on the way.** The poster hash used a signed shift, so some titles indexed `undefined` and the page hung. Fixed with `>>>`.
- **Validator:** Arden and Herald are both at 0 floating, scale, camera and door issues.

## How the rooms look: traced light, plaster, a 1974 kit (24 Dec, branch `claude/interiors-look-74`)

Owned by the second interiors chat. The Corwin comes first; the other rooms of M1 to M6 follow.

**Traced room light.** `node --import tsx tools/interiors/bakeRooms.ts <unit id>` writes `public/data/interiors/light/<unit id>.bin.gz` and
lists the room in `src/interiors/roomLight.json`. High and Ultra load it in the build worker (`roomLight.ts`) in place of the quick bake.
- Lamps, windows and the street door light the room with soft shadows, then three bounces. Lamp light and window light stay separate, so
  power cuts and the time of day work as before.
- Flat faces get 5 cm texels (back stairs, shafts and passages 2.5 times coarser). Small and curved pieces and closed doors keep light per
  vertex. Each cell gets a 0.5 m volume of probes, and each paper card its own light.
- Beside the window light the atlas keeps the direction the light comes from. The room material uses it to shade the bumps of plaster and carpet.
- **Bake again after any change to geometry, colors or lamps.** A moved piece changes the hash; the game then warns in the console and
  uses the quick bake. A change of color or lamp alone does not change the hash.
- Lamp colors are balanced for the room (`balanced()`): half of the bulb's own orange.
- Rooms are judged in neutral light (`?look=hdr`); nothing corrects for the old film grade any more.
- Daylight (`runtime/daylight.ts`, one function for the game and the test page): neutral, evened out by the baker (strong light by the window held
  back, weak light across the room lifted).
  Only rooms with traced light get it; the others keep the level their windows were tuned to. `k.fillOf(cell, fill, win)` strengthens one
  cell's windows, `k.lampDayOf(cell, share)` turns its lamps down by day. Test page: `&noon=` (default 5) tries another strength.
- People: `Interiors.lightAt(x, y, z, out)` gives fill from above and below plus a key light with its direction (`runtime/peopleLight.ts`).
- The shut doors of a floor (three or more) draw as one mesh; a door on the move draws by itself.
- The whole Corwin takes about 3 minutes on 3 threads. While working: `--draft --only corwin_lobby,floor11_corridor` takes about 45 s and
  leaves every other cell dark, so never commit a draft.

**Plaster.** `Pat.Plain` variant 1 (every `M.plaster*` and the ceiling) and the two-tone `Dado` get trowel waves, hairline cracks, filled
patches and, up under the ceiling where it is damp, paint chips at true scale. High and Ultra only, and only in rooms with an atlas for the relief part.

**Kit.** `kit/seventies.ts`: cushions, rolled arms, shaded lamps, a rotary pay phone, frames, brass numbers, narrative's papers
(`paper(k, 'corwin.notice_mail', ...)`). `P.sofa`, `P.armchair`, `wallPayphone` and `Kit.door` use it on Medium and up in every room, with
the same sizes, seat heights, colliders and random rolls. Low is unchanged.

**Blank notices.** Slots whose finished copy is in `artText.ts` but that never got a picture were not drawn at all. They are set in type now.

**Pictures.** `roomShots.mjs`: the test page, all four cameras day and night in about 20 s. `lookShots.mjs`: the real game, either graphics
system. Cameras: `lookCams.json`.
### Added 24 Dec, evening

- **Compressed light maps** (`src/interiors/lightBlocks.ts`): where the card has BC6H and BC7, the build worker turns a room's light into
  blocks: 12 MB instead of 48 MB on High and Ultra, 0.3 to 0.6 s per room in the worker, no change to the files. Off: `?lightbc=0`.
  `useLightBlocks(renderer)` must run before `createInteriors`.
- **People in the room's light**, behind `?roomlight`: near people read it per person at the head joint (`roomPeople.ts`), the batched
  crowd and all of Low from a 16 x 6 x 16 volume (`roomVolume.ts`). `?roomball` hangs gray balls beside heads to judge faces by.
- **Television light**: `k.tv` marks the set; the picture and its flicker reach walls and people (`look.tv`, `look.tvDir`).
- **Shut doors** of a floor are one mesh; `doorSides.ts` says from which rooms a door can be seen.
- **Window panes** `M.pane` (pattern 39): by day, from inside a traced room, the soot in the glass washes the street out. `M.glass`
  stays clear and is for tumblers, booths and shopfronts. Changing one to the other needs no new bake.
- **Bars and diners**: channeled booths, round stools, bottles from `dress.ts`, brass wall lamps, tile to 1.98 m (`k.dadoTop`). Wear
  lanes fade before their own edge and take a dust color, so pass a dark one on dark floors.
- **Stale light**: `stool`, `booth`, `table` and the other shared pieces also stand in traced rooms. After changing one, run
  `bakeRooms.ts` for every room whose geometry moved (the page warns "stale"). The Arden uses `stool`.
- Tools: `roomShots.mjs` (test page, 20 s a room; `--kind bar --unit <id>` for ordinary shops, `--gpu webgpu`), `lookShots.mjs` (the real game, 4 to 6 min).

## Hotel Corwin lobby, reference-led photoreal pass (17 Dec)

References: `docs/interiors/corwin_photoreal_refs.md` (NARA DOCUMERICA 552647, LoC Gottscho and Margolies, all PD). Boards:
`corwin_photoreal_v0.jpg` (refs vs before), `_v1`, `_v2`, `_v3` (oversight's same 5 rows each round).

- v1: fill and pools, banker's-lamp key, panelled desk front, the clerk's TV and calendar, a scarred table and cork board.
- v2: oxblood paint over a real dark wainscot (chair rail, skirting, stiles), modelled desk props (open register, rotary
  phone, bell, portable TV, bronze pass-through, sand urn), mail in the pigeonholes, triple the paper, vinyl sofas.
- v3: cards now carry a per-card `shade` (ArtSlotOut.shade, from the lamps that reach them; runtime card material and the
  gallery multiply by it), so paper no longer glows in a dark room; aged and taped notice stock with curls and torn
  corners; `*.poster_faded` brand cards; tight hot pools from the banker's lamp and a pendant over the table; glowing lamp
  shades; the TV flickers; chipped pillar corners and a scuffed base; the tin ceiling yellowed and water-stained.

Accepted by oversight at 8a883f55 (17 Dec). Follow-ups, for later:
- desk props to scan quality (CC0 scans or a modelled set with real bevels and wear);
- 1974 decal typography for the notices and signs (ingested period lettering rather than the code-drawn paper cards);
- push the table pool to about 4 stops over the room (now about 3);
- brand cards less red at distance;
- Ultra visibility at low exposure: a dimmer warm reflection probe so SSR has something to pick up on the floor.

## Hotel Arden lobby + bar, reference-led photoreal pass (17 Dec)

References: `docs/interiors/arden_photoreal_refs.md` (NARA DOCUMERICA 547376, 546676, 547794, 556440; LoC Margolies 1972;
all labelled US substitutes, no rights-clear NYC hotel-bar interior was found). Boards `arden_photoreal_v0`..`v4`.
Accepted by oversight at v4 (9f860ea2) with the mirror/glass must-fix (crop `arden_mirror_glass_fix.jpg`): the mirror
pattern (17) and the glass pass now honour the authored tint as a ratio to the kit default (untinted is unchanged); the
bar mirror is smoked (~0.2), the booth panes dim.
Follow-ups: bottle rim highlights from the green tubes; a less uniform top-shelf bottle row.

## One interiors branch (24 Dec)

`claude/interiors-tenderloin` and `claude/interiors-story-rooms` are the same commit from here on.

- Only on tenderloin before: the W 23rd St row (Nos. 14 to 22) and its shops, the slice shops of buildings 436, 3742 and 4914, the
  rebuilt Shamrock Rail, Penn's ticket windows, benches and display car, the Feld street hall's freight and card racks, the vacant
  lot (2814), stable unit ids, seated counter customers, the entry-hitch fix, `entrySpike.ts`, `perfab.ts`, `distCheck.ts`.
- Only on story before: every scene mark and the rooms made for scenes, wall cuts, roof stairs, live Herald bays, the three neighbor
  rooms, traced Corwin light and the 1974 kit (from `claude/interiors-look-74`).
- Moved: Feld Frocks to 240 W 37th St (building 294), the closed beauty shop to 221 W 37th St, north side (building 2842)
  (`tools/interiors/moveRooms.ts`). Old saves inside either room load outside the new door (`movedRooms.ts`).
- Fixed: deli countermen stood inside the display case, garage dispatchers and movie cashiers inside a solid booth; the Corwin's
  mailboxes hung across the basement door.
- `validate.ts` without arguments now covers every story room and slice shop (80). It used to cover 16, so older notes here that say
  "all rooms" from a run without arguments mean those 16.

## Rooms on the new map (30 Dec)

After the chain, by hand (31 Dec): `shopsOff.ts 1599 3851` (St. John's convent and church stand back from the old line). `CAP` and `TRADE` in fitBays.ts hold the corner
houses 2154 and 4044 and W 34th St's trades. `ARCADE` in lisleDoor.ts: 6 until exteriors 3's six-bay front of 2821 is in the tree, then 8.48, together with missions 2's
m15_vault_door layout. Checks: `closed.ts` (holes in walls), `outside.ts` (things on the sidewalk), `clearance.ts` (ways), tests/roomsWhole.test.ts.

- `tools/exteriors/heraldbays.ts '.'` lists every front that has shops; without the department stores and offices that is `docs/exteriors/all_bays.json`. `tools/interiors/fitBays.ts`
  puts a room behind each of its doors. A house with several fronts is fitted as one house, and its old shops on streets without a new front stay.
- Order, on an index that has not been fitted: `heraldFronts.ts --rooms`, `addRooms.ts`, `m8Roofs.ts`, `fitBays.ts docs/exteriors/all_bays.json`, `clearHeroes.ts`, `shopsOff.ts 3486`,
  `bakeCuts.ts`, `bakeBelow.ts`, `doorsOpen.ts`, `goneBays.ts`, `sliceBays.ts`, `goneBays.ts` again, `tools/exteriors/bayfloors.ts`, `tools/exteriors/shopBays.ts`, `shopfronts.ts`.
- Traced light: the game had refused the files since 24 Dec, because worn floor lanes were counted on from room to room (`tests/roomLightSame.test.ts`).
- Ways: `tools/interiors/clearance.ts` measures every door, stair and landing; `tests/clearance.test.ts` has the player walk the story's stairs. Known and open: the half landings of
  M8's stairhead stair (72 cm), and a chair in the way to the back room in some bars and diners.
- Seen in the browser on High with WebGL2 only: W 37th St by day, Fifth Avenue at 27th to 30th in the evening, the Corwin's lobby. Not seen on WebGPU.
