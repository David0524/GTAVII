# Asset and tool licences

Licence gate: docs/briefs/FREE_ASSETS.md. Each stream appends its own section. For every entry, the
licence was checked by reading the actual LICENSE/COPYING file, not a badge or listing.

## Audio (audio stream, branch claude/audio-tenderloin-74)
Checked 2026-11-27. **No third-party audio is used.** Every shipped sound is self-made synthesis
(per-file ledger: docs/AUDIO_SOURCES.md and docs/AUDIO_SOURCES_VOICES.md). No Freesound, Sonniss, BBC or other
library files are in the build. If any are adopted later, each gets a row here first (Freesound: CC0 or CC-BY 4.0 only,
credited; Sonniss GDC bundles: only after reading the bundle licence for game use and web-build redistribution).

| What | Source | Licence (file read) | Files / where | Shipped to players? | Attribution |
|---|---|---|---|---|---|
| All baked one-shots, loops, engines, ambience, music, weather, vendor, crowd and combat sounds | Own procedural synthesis (`src/audio/synth`, `src/audio/worklets`) | Project's own work | Generated in the browser at load; `public/audio/thunder.*` (own bakes, encoded) | Yes | None needed |
| Rendered speech (`public/audio/voice/`, build output, not in git) | Generated at build time by eSpeak NG from narrative's own lines | The audio is program output from our own text. eSpeak NG's code and voice data are GPL-3.0 and are **not** shipped (see next row). | `npm run audio:voices:build` | Yes (the audio only) | None needed; eSpeak NG credited in Credits as a courtesy |
| `@echogarden/espeak-ng-emscripten` 0.3.5 (eSpeak NG, WASM) | npm; source github.com/echogarden-project/espeak-ng | GPL-3.0 (`COPYING` in the package, read) | `tools/audio/voices.ts`, Node, build time only | **No.** Gate allows GPL tools at build time only; no `src/` import, absent from the production bundle (verified) | n/a |
| `ffmpeg-static` 5.3.0 (static ffmpeg binary) | npm | Wrapper `LICENSE` GPL-3.0; binary `ffmpeg.LICENSE` GPL-3.0 (both read) | `tools/audio/voices.ts`, `tools/audio/bake.ts`, `tools/audio/foley-check.ts`, separate process at build/dev time | **No** | n/a |

Not allowed for audio (gate): BBC Sound Effects (RemArc licence is non-commercial), any NC/ND or "no raw
redistribution" library, real recorded music, imitations of real voices, stations or jingles.

## UI, map and cinematics (UI stream, branch claude/ui-cinematics)
The date is the check date. Since 2026-11-27 the vehicle decals and street-sign blades also use the T74 faces and Libre Franklin (engine).

| Asset (shipped files) | Source | Licence | Checked | Attribution / notes |
|---|---|---|---|---|
| T74 Heros, Heros Cn, Schola, Cursor (`public/fonts/T74*.woff2`) | TeX Gyre, CTAN `fonts/tex-gyre` (GUST e-foundry) | GUST Font License (LPPL 1.3c) | 2026-11-26 | Renamed subsets, as the licence asks. **Not OFL**: this conflicts with FREE_ASSETS "OFL only" and is raised with the user for a decision (keep, or swap to OFL/Apache equivalents) |
| Libre Franklin (`public/fonts/LibreFranklin-500-900.woff2`) | github.com/google/fonts `ofl/librefranklin` | SIL OFL 1.1 | 2026-11-26 | Licence text in `public/fonts/OFL-LibreFranklin.txt` |
| Map pictograms, landmark glyphs, touch and HUD glyphs | Our own, drawn in code (`src/ui/map/pictograms.ts`, `src/ui/Prompts.ts`) | Ours | 2026-11-27 | No third-party icon set yet. If one is adopted, Tabler/Lucide (MIT) or Phosphor (MIT) per FREE_ASSETS, logged here |
| Title wordmark (`public/ui/wordmark.svg`) | Our own constructed lettering (`tools/ui/wordmark.py`) | Ours | 2026-11-26 | Not a font |
| Map street geometry, landmark and subway positions | OpenStreetMap, via the engine's `public/data` | ODbL 1.0 | 2026-11-27 | "Map data © OpenStreetMap contributors, ODbL" on the title footer, the map screen and Credits › Data sources |
| Building footprints and heights (in map renders) | NYC Open Data (Building Footprints, PLUTO), via the engine | NYC Open Data terms of use | 2026-11-27 | "NYC Open Data" beside the OSM credit |
| Map aerial tile pyramid (`public/map/aerial/{0-3}/*.webp`, `manifest.json`) | Our own engine renders (`tools/ui/mapAerial.ts` colour + height passes, graded by `tools/ui/mapComposite.py`) | Ours (derived from OSM and NYC Open Data below) | 2026-11-27 | Underlying geometry: OpenStreetMap contributors (ODbL 1.0) and NYC Open Data (building footprints, heights). Map screen shows "Map data © OpenStreetMap contributors, ODbL" and "NYC Open Data" |
| Map aerial renders (mockups; directions A and C) | Our own engine, rendered by `tools/ui/mapAerial.ts` | Ours (derived from the data above) | 2026-11-27 | Carries the same data credits |
| Regional map land (`public/map/region.json`, baked by `tools/ui/mapRegion.ts`) | NYC Open Data Borough Boundaries `gthc-hcne` (NYC Dept. of City Planning, shoreline-clipped); US Census Bureau cartographic boundaries `cb_2023_us_county_500k` (NJ counties) | NYC Open Data terms of use (free use, no restrictions); US Census data is US Government work, public domain | 2026-11-27 | Projected with the game's geo.project, clipped, simplified (12 m). Credit covered by the map screen's existing "NYC Open Data" line; Census credit added to Credits › Data sources |
| Cutscene and UI sounds | None shipped by this stream | — | — | Audio is the audio stream's |
| Reference images (period print, game UIs) | Listed in `docs/research/UI_REFERENCES.md` | Various ©, and public domain | 2026-11-26 | **Never committed or shipped**: links only |

## Vehicles

All the vehicle textures come from **ambientCG**. The licence was checked on 2026-11-27 at
https://docs.ambientcg.com/license/, which says: "All ambientCG assets are provided under the Creative
Commons CC0 1.0 Universal License… You can include the raw files in your project, for example a video
game."

Each file was converted to greyscale, resized to 512² and re-encoded as JPEG (q88).

| File (public/vehicles/tex/) | Source asset | Source map | Licence | Used for |
| --- | --- | --- | --- | --- |
| rubber_h.jpg | [Rubber004](https://ambientcg.com/view?id=Rubber004) | Displacement (1K-JPG) | CC0 1.0 | tyre micro-texture (bump) |
| rubber_r.jpg | Rubber004 | Roughness | CC0 1.0 | tyre roughness |
| leather_h.jpg | [Leather026](https://ambientcg.com/view?id=Leather026) | Displacement | CC0 1.0 | vinyl roof and seat grain (bump) |
| leather_r.jpg | Leather026 | Roughness | CC0 1.0 | vinyl and seat roughness |
| metal_r.jpg | [Metal009](https://ambientcg.com/view?id=Metal009) | Roughness | CC0 1.0 | chrome wear in the roughness |
| grime.jpg | [SurfaceImperfections003](https://ambientcg.com/view?id=SurfaceImperfections003) | Color | CC0 1.0 | dirt and rain-streak mask on paint and glass |

Optional credit (CC0 needs none): "Created using Rubber004, Leather026, Metal009 and
SurfaceImperfections003 from ambientCG.com, licensed under CC0 1.0 Universal."

Period photographs in `references/` are reference only (shape and colour) and are not shipped.

## Interiors: prop models (tools/interiors/fetchProps.ts)

| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |
|---|---|---|---|---|---|---|
| kitchen_chair | Painted Wooden Chair 02 | https://polyhaven.com/a/painted_wooden_chair_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_chair.glb | Kirill Sannikov (no attribution required) |
| kitchen_chair_b | Painted Wooden Chair 01 | https://polyhaven.com/a/painted_wooden_chair_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_chair_b.glb | Kuutti Siitonen (no attribution required) |
| kitchen_table | Painted Wooden Table | https://polyhaven.com/a/painted_wooden_table | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_table.glb | Kirill Sannikov (no attribution required) |
| cloth_table | Dining Table | https://polyhaven.com/a/dining_table | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/cloth_table.glb | Aron Łyczek (no attribution required) |
| kitchen_cabinet | Painted Wooden Cabinet | https://polyhaven.com/a/painted_wooden_cabinet | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/kitchen_cabinet.glb | Kirill Sannikov (no attribution required) |
| club_sofa | Sofa 02 | https://polyhaven.com/a/sofa_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/club_sofa.glb | Kirill Sannikov (no attribution required) |
| parlour_armchair | Arm Chair 01 | https://polyhaven.com/a/ArmChair_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/parlour_armchair.glb | Kirill Sannikov (no attribution required) |
| settle_bench | Painted Wooden Bench | https://polyhaven.com/a/painted_wooden_bench | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/settle_bench.glb | Kirill Sannikov (no attribution required) |
| cafe_table | Round Wooden Table 01 | https://polyhaven.com/a/round_wooden_table_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/cafe_table.glb | Ulan Cabanilla (no attribution required) |
| bar_stool | Metal Stool 01 | https://polyhaven.com/a/metal_stool_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bar_stool.glb | Ulan Cabanilla (no attribution required) |
| steel_desk | Metal Office Desk | https://polyhaven.com/a/metal_office_desk | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/steel_desk.glb | Ulan Cabanilla (no attribution required) |
| steel_rack | Worn Metal Rack | https://polyhaven.com/a/worn_metal_rack | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/steel_rack.glb | Luca B (no attribution required) |
| barber_chair | Barber Shop Chair 01 | https://polyhaven.com/a/BarberShopChair_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/barber_chair.glb | Fernando Quinn (no attribution required) |
| bulb_socket | Pull Chain Light Socket | https://polyhaven.com/a/pull_chain_light_socket | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bulb_socket.glb | Josh Dean (no attribution required) |
| bulb | Lightbulb 01 | https://polyhaven.com/a/lightbulb_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bulb.glb | Josh Dean (no attribution required) |
| enamel_pendant | Hanging Industrial Lamp | https://polyhaven.com/a/hanging_industrial_lamp | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/enamel_pendant.glb | Kuutti Siitonen (no attribution required) |
| suitcase | Vintage Suitcase | https://polyhaven.com/a/vintage_suitcase | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/suitcase.glb | Maximilian Schuster (no attribution required) |
| toolbox | Metal Toolbox | https://polyhaven.com/a/metal_toolbox | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/toolbox.glb | Mateusz Sadek (no attribution required) |
| old_tyre | Old Tyre | https://polyhaven.com/a/old_tyre | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/old_tyre.glb | MP (no attribution required) |
| oil_drum | Barrel 03 | https://polyhaven.com/a/barrel_03 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/oil_drum.glb | Serhii Khromov (no attribution required) |
| jerrycan | Metal Jerrycan Green | https://polyhaven.com/a/metal_jerrycan_green | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/jerrycan.glb | Ulan Cabanilla (no attribution required) |
| bench_vice | Bench Vice 01 | https://polyhaven.com/a/bench_vice_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/bench_vice.glb | Yann Kervran, Antanas Kep (no attribution required) |
| tool_chest | Metal Tool Chest | https://polyhaven.com/a/metal_tool_chest | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/tool_chest.glb | Yann Kervran, John Hutcheson (no attribution required) |
| ladder | Wooden Ladder 02 | https://polyhaven.com/a/wooden_ladder_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/ladder.glb | JN_3DPRINTINGNERD (no attribution required) |
| oil_tin | Oil Tin | https://polyhaven.com/a/oil_tin | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/oil_tin.glb | Niklas (no attribution required) |
| wooden_crate | Wooden Crate 01 | https://polyhaven.com/a/wooden_crate_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/models/interiors/wooden_crate.glb | James Ray Cock (no attribution required) |
| potted_plant | Potted Plant 04 | https://polyhaven.com/a/potted_plant_04 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/potted_plant.glb | James Ray Cock (no attribution required) |
| calathea | Calathea Orbifolia 01 | https://polyhaven.com/a/calathea_orbifolia_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/calathea.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| fern | Fern 02 | https://polyhaven.com/a/fern_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/fern.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| fern_small | Fern 02 | https://polyhaven.com/a/fern_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-03 | public/models/interiors/fern_small.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| cash_register | Cash Register 01 | https://polyhaven.com/a/CashRegister_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/cash_register.glb | Joe Seabuhr (no attribution required) |
| wall_clock | Wall Clock | https://polyhaven.com/a/wall_clock | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/wall_clock.glb | PierreB3D (no attribution required) |
| lighter | Vintage Lighter | https://polyhaven.com/a/vintage_lighter | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/lighter.glb | Slinc (no attribution required) |
| notepads | Office Notepads | https://polyhaven.com/a/office_notepads | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/notepads.glb | Ulan Cabanilla (no attribution required) |
| stationery | Stationery Supplies | https://polyhaven.com/a/stationery_supplies | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/stationery.glb | Mateusz Sadek (no attribution required) |
| stapler | Vintage Stapler | https://polyhaven.com/a/vintage_stapler | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/stapler.glb | Mateusz Sadek (no attribution required) |
| display_shelves | Wooden Display Shelves 01 | https://polyhaven.com/a/wooden_display_shelves_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/display_shelves.glb | James Ray Cock (no attribution required) |
| wooden_drawer | Vintage Wooden Drawer 01 | https://polyhaven.com/a/vintage_wooden_drawer_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/wooden_drawer.glb | James Ray Cock (no attribution required) |
| toy_duck | Rubber Duck Toy | https://polyhaven.com/a/rubber_duck_toy | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/toy_duck.glb | Plat251 (no attribution required) |
| toy_elephant | Carved Wooden Elephant | https://polyhaven.com/a/carved_wooden_elephant | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/toy_elephant.glb | Greg Zaal (no attribution required) |
| baseball | Baseball 01 | https://polyhaven.com/a/baseball_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/baseball.glb | Rico Cilliers (no attribution required) |
| baseball_bat | Baseball Bat | https://polyhaven.com/a/baseball_bat | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/baseball_bat.glb | Enrique Martín (no attribution required) |
| football | American Football | https://polyhaven.com/a/american_football | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/football.glb | Riley Queen (no attribution required) |
| ukulele | Ukulele 01 | https://polyhaven.com/a/Ukulele_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/ukulele.glb | Joseph Burgan (no attribution required) |
| picture_frame | Fancy Picture Frame 01 | https://polyhaven.com/a/fancy_picture_frame_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/picture_frame.glb | Rob Tuytel, Rico Cilliers (no attribution required) |
| magnifier | Magnifying Glass 01 | https://polyhaven.com/a/magnifying_glass_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/magnifier.glb | Nazar Borodavka (no attribution required) |
| clipboard | Clipboard | https://polyhaven.com/a/clipboard | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/clipboard.glb | ProgrammerOnCoffee (no attribution required) |
| postcards | Postcard Set 01 | https://polyhaven.com/a/postcard_set_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/models/interiors/postcards.glb | James Ray Cock, Jurita Burger (no attribution required) |
## Characters (claude/characters-74)
Full records with edits are in `docs/CHARACTER_SOURCES.md`; the head-source research is in `docs/research/HEAD_SOURCES.md`.

### In use

| Asset | Licence | Key clause (source) | Used for |
|---|---|---|---|
| MakeHuman system assets (base mesh, targets, rig, weights, 18 default skins, eyes and teeth) | CC0 1.0 | each .mhmat: "explicitly released as CC0 in september 2020"; makehumancommunity.org asset pages list CC0 | every body; skin detail for all tiers; Delphine's face micro-detail (the high-pass of `skins/young_african_female`, mapped onto her ICT head by 3 landmarks; licence re-verified 2026-11-27 in the .mhmat: "explicitly released as CC0 in september 2020") |
| Quaternius Universal Animation Library 1 and 2 | CC0 1.0 | quaternius.com: "CC0" | locomotion and action clips |
| Poly Haven fabric scans (6) | CC0 1.0 | polyhaven.com/license: "CC0" | cloth relief maps |
| ICT-FaceKit "Light" (USC ICT) | MIT | github.com/ICT-VGL/ICT-FaceKit LICENSE: "Permission is hereby granted, free of charge... to use, copy, modify, merge, publish, distribute, sublicense, and/or sell"; notice shipped in `public/characters/rb/LICENSE-ICT-FaceKit.md` | Delphine's head (`lead_delphine`): one synthesised identity baked by `tools/characters/bake-ict.ts`; the basis is dev-only and never ships; textures are procedural (ours). Synthesised identities only, never fitted to photos of real people. The separately licensed "Full ICT Face Model" is not used. |
| Basis Universal transcoder (`public/characters/basis/`, copied from three's `examples/jsm/libs/basis`) | Apache-2.0 | Binomial LLC; redistribution permitted with the licence notice | decoding KTX2 head textures at runtime |
| Microsoft Rocketbox (adult heads) | MIT | repo LICENSE.md "Permission is hereby granted, free of charge... to deal in the Software without restriction"; notice shipped in `public/characters/rb/LICENSE-Rocketbox.md` | Teddy and Nick heads, near-ring heads |
| Salon portrait prints (`public/textures/interiors/salon/portraits.webp`) | MIT (derived from Microsoft Rocketbox) | derived work: renders of eight Rocketbox pool heads, graded as faded 1974 prints by `tools/interiors/salon_prints.py`; same notice, `public/characters/rb/LICENSE-Rocketbox.md` | framed prints in the beauty salons. Heads: Female_Adult_01, 04, 05, 13, 14, 17, Female_Party_01, Male_Adult_04 (none worn by a named character) |

### Approved to adopt (passes the gate)

| Asset | Licence | Key clause (source) | Plan |
|---|---|---|---|
| CMU Graphics Lab Motion Capture Database | free use | mocap.cs.cmu.edu FAQ: "may be copied, modified, or redistributed without permission"; home: "may include this data in commercially-sold products, but you may not resell this data directly" | cutscene body performance (retargeted); never sold as an animation pack |
| 100STYLE | CC BY 4.0 | ianxmason.com/100style: "licensed under a Creative Commons Attribution 4.0 International License" | locomotion styles; credit required |
| ACCAD Open Motion Project files | CC BY 3.0 | accad.osu.edu motion-lab system-data page | supplementary mocap; credit required |

### To verify before use

| Asset | Status |
|---|---|
| Blender Human Base Meshes | listed CC0; page not readable by our tools, so verify on blender.org |
| "Hair Galore" alpha textures (OpenGameArt) | listed CC0; verify on the page. No tight-coil textures |
| FLAME 2023 Open | CC-BY with extra content clauses (no pornographic, defamatory or misleading use); needs a legal read; low-poly, no teeth or textures |
| Rokoko free mocap | commercial use OK; raw redistribution unverified |
| MetaHuman | **not used** (user may check the EULA); proprietary terms |

### Rejected (one line each)
- FLAME (pre-Open), Basel Face Model, LYHM, FaceScape, HiFi3D++, NPHM: research or non-commercial only.
- SFU MoCap, Bandai Namco motion sets, LAFAN1, AMASS, Motorica: non-commercial or no redistribution.
- Mixamo: raw redistribution barred.
- Lee Perry-Smith head and Sketchfab CC-BY scans: identifiable real people with no game release.
- Renderpeople, Human Generator, Reallusion: anti-extraction clauses.
- 3D Scan Store: paid (user: $0).

## Interiors: surface textures (tools/interiors/fetchTextures.ts)

| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |
|---|---|---|---|---|---|---|
| plaster_painted | PaintedPlaster017 | https://ambientcg.com/a/PaintedPlaster017 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/plaster_painted/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| plaster_peeling | PaintedPlaster009 | https://ambientcg.com/a/PaintedPlaster009 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/plaster_peeling/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| tile_subway_white | Tiles136A | https://ambientcg.com/a/Tiles136A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/tile_subway_white/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| tile_hex_mosaic | Tiles071 | https://ambientcg.com/a/Tiles071 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/tile_hex_mosaic/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| terrazzo | Terrazzo011 | https://ambientcg.com/a/Terrazzo011 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/terrazzo/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| terrazzo_lobby | Terrazzo019M | https://ambientcg.com/a/Terrazzo019M | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-16 | public/textures/interiors/terrazzo_lobby/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| linoleum | linoleum_brown | https://polyhaven.com/a/linoleum_brown | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/textures/interiors/linoleum/ | Rob Tuytel (Poly Haven) (no attribution required) |
| wood_planks_worn | Planks012 | https://ambientcg.com/a/Planks012 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/wood_planks_worn/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| wood_planks_good | Planks035A | https://ambientcg.com/a/Planks035A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/wood_planks_good/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| parquet | WoodFloor053 | https://ambientcg.com/a/WoodFloor053 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/parquet/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| carpet_patterned_or_plain | Carpet013 | https://ambientcg.com/a/Carpet013 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/carpet_patterned_or_plain/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| brick_painted | Bricks048 | https://ambientcg.com/a/Bricks048 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/brick_painted/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| concrete_floor_grimy | Concrete036 | https://ambientcg.com/a/Concrete036 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/concrete_floor_grimy/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| pressed_tin_ceiling | CorrugatedSteel003 | https://ambientcg.com/a/CorrugatedSteel003 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/pressed_tin_ceiling/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| wood_paneling | Wood026 | https://ambientcg.com/a/Wood026 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/wood_paneling/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| fabric_upholstery | Fabric040 | https://ambientcg.com/a/Fabric040 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/fabric_upholstery/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| fur_or_fleece | curly_teddy_natural | https://polyhaven.com/a/curly_teddy_natural | CC0 1.0 (https://polyhaven.com/license) | 2026-12-02 | public/textures/interiors/fur_or_fleece/ | colormass, Rico Cilliers (Poly Haven) (no attribution required) |
| metal_painted_scratched | PaintedMetal006 | https://ambientcg.com/a/PaintedMetal006 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/metal_painted_scratched/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| metal_brushed | Metal011 | https://ambientcg.com/a/Metal011 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/metal_brushed/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| formica_or_laminate_speckle | Terrazzo001 | https://ambientcg.com/a/Terrazzo001 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/formica_or_laminate_speckle/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| leather_worn | Leather033B | https://ambientcg.com/a/Leather033B | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-02 | public/textures/interiors/leather_worn/ | ambientCG (Lennart Demes and contributors) (no attribution required) |

## Interiors: Ultra-tier surface textures (tools/interiors/fetchTextures.ts --set ultra)

| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |
|---|---|---|---|---|---|---|
| marble_veined | Marble012 | https://ambientcg.com/a/Marble012 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/marble_veined/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| marble_beige | Marble014 | https://ambientcg.com/a/Marble014 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/marble_beige/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| wallpaper_base | Wallpaper001A | https://ambientcg.com/a/Wallpaper001A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/wallpaper_base/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| metal_brass | Metal048B | https://ambientcg.com/a/Metal048B | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/metal_brass/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| metal_chrome | Metal049A | https://ambientcg.com/a/Metal049A | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/metal_chrome/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| enamel_paint | beige_wall_001 | https://polyhaven.com/a/beige_wall_001 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-10 | public/textures/interiors/enamel_paint/ | Dimitrios Savva, Rico Cilliers (Poly Haven) (no attribution required) |
| vinyl_shiny | Leather024 | https://ambientcg.com/a/Leather024 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/vinyl_shiny/ | ambientCG (Lennart Demes and contributors) (no attribution required) |
| tile_quarry | Tiles139 | https://ambientcg.com/a/Tiles139 | CC0 1.0 (https://docs.ambientcg.com/license/) | 2026-12-10 | public/textures/interiors/tile_quarry/ | ambientCG (Lennart Demes and contributors) (no attribution required) |

## Interiors: magazine cover photographs (public/textures/interiors/covers)

Poly Haven HDRI preview images, CC0 1.0 (https://polyhaven.com/license), cropped and downsized for the cigar store magazine covers (artCards paper cards). Checked 2026-12-10. No attribution required.

| File | Source |
|---|---|
| c0.jpg | https://polyhaven.com/a/aarfontein_sunrise |
| c1.jpg | https://polyhaven.com/a/autumn_field |
| c2.jpg | https://polyhaven.com/a/approaching_storm |
| c3.jpg | https://polyhaven.com/a/autumn_forest_04 |
| c4.jpg | https://polyhaven.com/a/aristea_wreck |
| c5.jpg | https://polyhaven.com/a/arboretum |
| c6.jpg | https://polyhaven.com/a/aviation_museum |
| c7.jpg | https://polyhaven.com/a/aarfontein_dusk |
