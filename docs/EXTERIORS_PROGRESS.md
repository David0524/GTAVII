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

## Milestone 2, in progress (2026-12-10): windows, grime, clutter, board hygiene

Oversight accepted milestone 1 and approved the 8-building slice. Its notes, in priority order:

1. **Windows** (`src/world/exteriors/nodes.ts`, kind `window`/`shop`): interior mapping.
   - A box room is traced per fragment behind each pane: wallpaper from a 1974 palette, floor, ceiling and a furniture band, lit by a warm ceiling fixture with falloff.
   - Holland or venetian blinds and lined curtains, both backlit when the room is lit.
   - Schlick-Fresnel reflection of the sky and street, plus a grime film on the glass.
   - Window AC units in about 22% of upper windows, with the lower sash propped on top.
   - Shops use the same tracer with a deep room and shelving bands.
2. **Grime and clutter:**
   - soot-streak decals under every sill, in ragged columns;
   - a rain-wash band under the cornice, on the piers only, so it never films the glass;
   - striped canvas awnings on iron arms;
   - roll-down steel gates pulled down on closed shops.

   Still to do: painted-over ground-floor brick, water staining, hand-painted signs (narrative art).
3. **Blown-out panes:** engine says these are interiors' Ultra-only RGBM storefront lightmaps (Storefronts are identical at High and Ultra). Passed on via oversight. Once the hero hook lands, engine's Storefronts glows and signs are skipped inside hero footprints.
4. **Budget:** engine's High → Ultra breakdown is in the plan §4. The GTAO normals pre-pass is about 1× the scene's draws, which accounts for most of the doubling; add the radii and the cascades.
5. **Board hygiene:**
   - boards run `sim=0&seed=1974`, so there is no crowd or traffic: the comparison is architecture only;
   - the injector now also hides engine's procedural detail mesh inside the hero footprint, on the GPU, with a cloned prop material whose vertices collapse there (it applies in the shadow pass too).
6. **PD reference row:** DOCUMERICA 554293 (6th Ave & 32nd St, Aug 1973, NARA). It is not this corner: no public-domain 1970s photo of 23rd & 5th found yet (Wikimedia search was rate-limited). It shows the period loft facades, AC units, signs and grime.

**Boards:**
- `shots/exteriors/wu_facade.jpg` (the corner);
- `shots/exteriors/wu_close.jpg` (the 23rd St face at about 8 m).

Both are HIGH vs ULTRA at 20:50 and 23:00, plus the reference row. One building is now 21.9 k triangles, 15 draws, 42.7 MB of GPU textures.

**Honest gaps still visible:**
- the facade is still too clean and too evenly lit next to the 1973 photo;
- the streaks read only up close;
- the lit rooms are better than flat cards, but still read as uniform at distance;
- engine's signs (Storefronts) clip my piers until the hook skips them;
- the shopfront fascia texture is blotchy;
- glass reflections are a sky/street gradient, not real probes (engine U2).

## Milestone 2 queue done, and the Flatiron started (2026-12-10, later)

Oversight's queue:
1. **15:00 overcast frame** on every board (`weather: overcast` set via `__T74.worldClock` in the rig).
   - Gap: the HIGH day tiles still show a hazy sun while ULTRA is overcast. The weather switch doesn't apply the same way on both runs; to fix in the rig.
2. **Varied lit windows:**
   - per-window brightness;
   - incandescent (~2700 K), fluorescent (~4000 K), TV-blue flicker;
   - a table-lamp shade on the back wall, a picture rail, an occasional silhouette mid-room.
   - By day, room lights drop to ~12% and rooms take daylight.
3. **Signs within bays:** agreed with engine. `heroSignSlots(spec, sidewalkY)` in facade.ts gives one slot per shop bay; engine snaps Storefronts signs to the nearest free slot once the hero hook lands. Signature frozen.
4. **Painted ground-floor brick:**
   - piers and returns in PH painted_worn_brick (dark green) — done;
   - hand-painted gold-leaf window lettering — done. It uses a generated atlas of generic trades (LUNCHEONETTE, SHOE REPAIR · HATS CLEANED, CUT RATE DRUGS, TAILOR · ALTERATIONS) in DejaVu Serif Bold, so no brands.
5. **Grime that reads at 20–30 m:**
   - building-scale soot by height (dark under the cornice, fading over 7 m; a dirty ground storey);
   - long soot runs down every pier, from the cornice to the fascia.

**Flatiron (board 2, `shots/exteriors/flatiron_prow.jpg`).** `facesFromRing` turns the game's footprint (id 436) into faces; the rounded corners become short 'corner' faces. The spec:
- rusticated limestone base (ground + 3), with procedural channel joints;
- buff glazed terracotta shaft (12 storeys) with shallow oriel bays every third bay on the long fronts;
- arcaded capital (3 storeys), attic, a 2.6 m terracotta cornice;
- the 1902 one-storey "cowcatcher" prow shop as a separate part.

Measured: 150.5 k triangles, 301 k vertices, 1,224 openings, 15 draws, 34.7 MB GPU textures (two new CC0 sets: aCG Concrete034 limestone, GlazedTerracotta003 buff terracotta).

**Flatiron gaps:**
- the shaft reads too plain and too uniform: the real terracotta is richly moulded, with vertical piers between bays, and the oriels barely read at 40 m;
- the prow is a 6.7 m flat face from the game footprint, where the real one is rounded to ~2 m;
- no 1905 penthouse (the roof stops at ~82 m against LiDAR's 91.5 m);
- no copper-green cornice patina.

## Milestone: lived-in block (oversight, 2026-12-16)

Oversight accepted prow_plaza and wu_facade as steps, not as meeting the bar: against the 1973 DOCUMERICA reference, density and wear are the misses. The items below are in oversight's order.

**1. Street furniture kit v2** (`src/world/exteriors/props.ts`, 11e79398, ca16ccfa):
- `Kit.lathe`: smooth-normal surfaces of revolution (turned cast iron).
- A `paint` material: paint colour × grime in the vertex colour; value noise chips it to primer and rust, with a dirt film.
- A builder for every furniture.json type:
  - turned NYC hydrant with capped, chained nozzles;
  - single-head meter with a dome dial (every sixth shows VIOLATION);
  - FDNY ERS alarm pedestal (EMERGENCY: FIRE · POLICE, amber globe), the game's call box;
  - open pedestal payphone, with a generic TELEPHONE header and no brand;
  - bus-stop pole;
  - USPS-blue mailbox;
  - the three 23rd St BMT stair entrances: green railings, globe lamp posts, SUBWAY / BMT 23 STREET plates.
- Plates come from `tools/exteriors/propsigns.py`.
- The slice's 106 props, merged: Ultra 47.9k tris, High 35.4k, Low 6.9k, in 4 materials (4 draws).
- Preview: `shots/exteriors/street_kit_lineup.png` (plain three.js, no paint shader). Board 5: `street_kit`.
- Engine request 7: instance the kits in StreetFurniture, and cut a hole for the subway well. Until then the well is a dark plate.
- Unverified: 1974 colours are PLAUSIBLE (aluminium-painted hydrants, a POLICE button on the alarm box in 1974); entrance orientation is a guess from the nearest street.

**2. Newsstand** (29c98538):
- 1970s sheet-steel stand: panel seams, scuffed kick plate, NEWS fascia with CANDY · CIGARS · GUM and ICE COLD SODA bands;
- flap on struts; side shutters swung open and hung with magazines; a clip line;
- weighted paper stacks; the vendor's stool and cash box;
- parody tins: The Daily Ticker, Cola-Coma, Marlbrawl, TV Glued, Ghoul Menthols.
- Previews: `shots/exteriors/newsstand_{front,back}_preview.png`.

**3. Facade life** (8d8d1eef):
- blinds in four period colours (holland or venetian), some crooked;
- curtains as side drapes, café curtains, sheer nets, or newspaper taped over the glass, in five fabric colours;
- gold-leaf loft lettering (original firms from brands.json, `tools/exteriors/upperletters.py`) on about one upper-floor window in 16. It's seeded from the window seed, so the rest of the dressing is unchanged.
- Already present: AC units, paper signs, soot runs, ghost wall ad.

**4. Storefront signage** (381432fc):
- painted fascia boards on three bays in four (`tools/exteriors/storesigns.py`: generic trades plus Nadine's Infamous, Chock Full o' Nerves, Hoarder & Hart, Mr. Lucky's Lunch, Krause Hardware);
- additive window neon in every third bay (BAR, BEER, OPEN, LIQUORS, COFFEE SHOP, Rhinegilt, Shuffler, PIZZA);
- blade signs on every third pier.

**Rig fix:** under the engine hook, the board now waits for every hero group in shot. Before this fix a frame could be captured before the Flatiron finished building; earlier hook boards have frames like that.

## Perf baseline for the 15× target (2026-12-17, oversight)
wu_facade board camera, HIGH 21:50, autoq=0, asynclink=0, 5-frame median, WebGL2 on SwiftShader, engine c40e6139 + exteriors
93ff2267 (local merge): **1349 draws, 10.06 M tris** (`shots/exteriors/wu_facade_high_2150_check.jpg`).
For reference, same rig: 5d Ultra 15:00 2424 draws / 18.1 M tris; 6b Ultra 15:00 528 draws median, with a periodic pass to
1392 one frame in five (engine's list). Per-owner scene totals are about a third of the frame tris; the rest is passes.
