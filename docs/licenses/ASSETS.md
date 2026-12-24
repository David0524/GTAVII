# Asset licences (shared log; one section per stream)

Rule (docs/briefs/FREE_ASSETS.md, user decision of 2026-11-27): **$0 budget**. Every third-party asset must:
- allow redistribution inside a commercial web game where files ship and can be extracted (CC0, CC-BY, MIT or equivalent; no NC, ND or research-only terms);
- be adults-only where it's people;
- show no identifiable real person without a documented release.

Each entry: source, exact licence, the key clause, what we use it for, status.

## Characters (claude/characters-74)
Full records with edits are in `docs/CHARACTER_SOURCES.md`; the head-source research is in `docs/research/HEAD_SOURCES.md`.

### In use

| Asset | Licence | Key clause (source) | Used for |
|---|---|---|---|
| MakeHuman system assets (base mesh, targets, rig, weights, 18 default skins, eyes and teeth) | CC0 1.0 | each .mhmat: "explicitly released as CC0 in september 2020"; makehumancommunity.org asset pages list CC0 | every body; skin detail for all tiers; Delphine's face micro-detail (the high-pass of `skins/young_african_female`, mapped onto her ICT head by 3 landmarks; the Teddy/Nick ICT candidates use `skins/young_caucasian_male` and `skins/middleage_caucasian_male` the same way, both .mhmat files read 2026-11-27: "explicitly released as CC0 in september 2020"; licence re-verified 2026-11-27 in the .mhmat: "explicitly released as CC0 in september 2020") |
| Quaternius Universal Animation Library 1 and 2 | CC0 1.0 | quaternius.com: "CC0" | locomotion and action clips |
| Poly Haven fabric scans (6) | CC0 1.0 | polyhaven.com/license: "CC0" | cloth relief maps |
| ICT-FaceKit "Light" (USC ICT) | MIT | github.com/ICT-VGL/ICT-FaceKit LICENSE: "Permission is hereby granted, free of charge... to use, copy, modify, merge, publish, distribute, sublicense, and/or sell"; notice shipped in `public/characters/rb/LICENSE-ICT-FaceKit.md` | Delphine's head (`lead_delphine`, plus its lighter `lead_delphine_l1`) and the near-ring pool (`ict_*`, `ict_pool_topo.bin`: 10 synthesised adult identities, `tools/characters/ict_pool.json`): baked by `tools/characters/bake-ict.ts` / `bake-ict-pool.ts`; the basis is dev-only and never ships; textures are procedural (ours). Synthesised identities only, never fitted to photos of real people. The separately licensed "Full ICT Face Model" is not used. |
| Basis Universal transcoder (`public/basis/`, shared with the engine; copied from three's `examples/jsm/libs/basis`) | Apache-2.0 | Binomial LLC; redistribution permitted with the licence notice | decoding KTX2 head and garment textures at runtime |
| Microsoft Rocketbox (adult heads) | MIT | repo LICENSE.md "Permission is hereby granted, free of charge... to deal in the Software without restriction"; notice shipped in `public/characters/rb/LICENSE-Rocketbox.md` | Teddy and Nick heads, near-ring heads |
| Microsoft Rocketbox (adult clothed bodies, Professions/Business_*) | MIT | same repo LICENSE.md; notice shipped in `public/characters/rbg/LICENSE-Rocketbox.md` | garment-pipeline prototype (`public/characters/rbg/{nick_suit,teddy_suit,delphine_coat}`, built by `tools/characters/build-rb-garments.ts`); hands and bare skin dropped, textures recoloured. Adults only: the Children folder is never read |
| MakeHuman community clothes: MargaretToigo "suits01" pack (`toigo_male_suit_3`, `toigo_male_double-breasted_suit`, others downloaded for evaluation) | CC0 | each .mhclo header: "# license CC0" (read 2026-12-02); pack zip files.makehumancommunity.org/asset_packs/suits01/suits01_cc0.zip | garment-pipeline prototype (`mh_nick_suit`, `mh_teddy_suit`, `tools/characters/build-mh-garments.ts`) |
| MakeHuman community clothes: punkduck "Winter coat" (dress03 pack) | CC BY 3.0 (attribution: punkduck) | .mhclo header "# author punkduck / # license CC BY 3.0" (read 2026-12-02); files.makehumancommunity.org/asset_packs/dress03/dress03_cc-by.zip | garment-pipeline prototype (`mh_delphine_coat`); credit line required if shipped |
| MakeHuman community clothes, lead kits (2026-12-02): Toigo `toigo_male_suit_tie_and_jacket` (suits01), `toigo_shift_dress` (dress01), `toigo_female_suit_2` (suits01); Namuhekam `namuhekam_male_polo_shirt` (shirts01) | CC0 | each .mhclo header "# license CC0" / "# license: CC0" (read 2026-12-02); packs at files.makehumancommunity.org/asset_packs/<pack>/<pack>_cc0.zip | `mh_teddy_sportcoat`, `mh_teddy_shirtsleeves`, `mh_teddy_white_shirt`, `mh_delphine_dress`, `mh_delphine_suit` (tools/characters/mhg_specs.json) |
| MakeHuman community clothes, women's everyday kits (2026-12-03): Toigo (MRT) `toigo_basic_tucked_t-shirt`, `toigo_wool_pants`, `toigo_long_full_skirt`, `toigo_fisherman_sweater` | CC0 | each .mhclo header "# author MRT / # license CC0" (read 2026-12-03). Rejected by the build's licence gate: `elvs_ruffle_sleeve_peasant_blouse_1` ("# license CC-by", no version) | `mh_women_top_slacks`, `mh_women_top_skirt`, `mh_women_knit_slacks` (tools/characters/mhg_specs.json) |
| MakeHuman community clothes, women's jacket + skirt (2026-12-03): Toigo (MRT) `toigo_female_suit` (suits01: jacket, blouse, pencil skirt, cameo brooch) | CC0 | .mhclo header "# author MRT / # license CC0" (read 2026-12-03) | `mh_women_jacket_skirt`, `mh_women_knit_jacket_skirt` (tools/characters/mhg_specs.json) |
| Microsoft Rocketbox mocap (Assets/Animations, `all_animations_max_motextr_static`) | MIT | same repo LICENSE.md; notice in `public/characters/rbg/LICENSE-Rocketbox.md` | ambient clips `rb_*` in `public/characters/anims.bin` (tools/characters/build-anims.ts), adult clips only |

### Approved to adopt (passes the gate)

| Asset | Licence | Key clause (source) | Plan |
|---|---|---|---|
| CMU Graphics Lab Motion Capture Database | free use | mocap.cs.cmu.edu FAQ: "may be copied, modified, or redistributed without permission"; home: "may include this data in commercially-sold products, but you may not resell this data directly" | cutscene body performance (retargeted); never sold as an animation pack |
| 100STYLE | CC BY 4.0 | ianxmason.com/100style: "licensed under a Creative Commons Attribution 4.0 International License" | locomotion styles; credit required |
| ACCAD Open Motion Project files | CC BY 3.0 | accad.osu.edu motion-lab system-data page | supplementary mocap; credit required |

### To verify before use

- Quaternius Universal Base Characters (free Standard pack, evaluated 2026-12-02): `License_Standard.txt` says "CC0 1.0 Universal"; quaternius.com/license.html adds a clause against redistributing the assets as a standalone pack. Not adopted (stylised hair); this needs a read before any use.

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
| Cast identities `lead_cast_{marjorie_kell,mi_sook_baek,mei_lin_chow,albertine_cho,odessa_pruitt}` (public/characters/rb) | MIT (ICT-FaceKit Light, © 2020 USC ICT) + CC0 1.0 (MakeHuman skins) | Synthesised ICT-FaceKit identities: hand-set coefficients in tools/characters/ict_leads.json, never fitted to photographs. Face micro-detail is the high-pass of MakeHuman system-asset skins `middleage_caucasian_female`, `middleage_asian_female` (×2), `old_asian_female` and `old_african_female`, from makehuman_system_assets_cc0.zip (files.makehumancommunity.org, downloaded 2026-12-03). Each .mhmat read 2026-12-03: "This asset was explicitly released as CC0 in september 2020." | The cast's own heads (oversight: doll faces) |
| MakeHuman system hair `afro01, bob01, bob02, braid01, long01, ponytail01, short01-04` (public/characters/rbh) | CC0 1.0 | makehuman_system_assets_cc0.zip (files.makehumancommunity.org, downloaded 2026-12-03), hair/*: each .mhclo header read 2026-12-09: "This asset was explicitly released as CC0 in september 2020"; textures resized to 1024² RGBA by tools/characters/build-mh-hair.ts | Authored card hair for the cast with baked heads (oversight boards 99-101: procedural cards read as straw/cut paper), and since board 135 for near NPCs with generated heads at LOD 0-1. Derived files: `<id>_c.{512,1024,2048}.ktx2` (ETC1S with alpha, tools/textures/ktx2.ts) from the same CC0 masters, 2026-12-16 |
| Hair clump card texture `public/characters/hair_clumps.png` | CC0 1.0 (our own work) | Generated by tools/characters/hair_clumps.py (numpy/PIL, seeded); no source image | Layered clump cards for card hair (`?clumps`, board 111 work) |
| Men's shirt with tie, tucked: `elvs_male_shirt_tie_tucked1` by Elvaerwyn, MakeHuman community repository nid 1799 (http://www.makehumancommunity.org, asset metadata https://files.makehumancommunity.org/sites/default/files/assets.json), in the patrol uniform kit `mh_uniform_patrol` with Toigo's (MRT, CC0) suit trousers | CC BY, version unstated (.mhclo header "# license CC_by"; repository metadata "CC-BY"); accepted for this asset only by oversight 2026-12-10 under the user's policy (CC0, or CC-BY with credit, no NC). Allowlisted by file hash in tools/characters/build-mh-garments.ts (sha256 3dd4b9f0c132435bc3431efb89c844030a538e8c2f06ef6ff575ef7d420a68dc); not a general unversioned-CC-BY path | Modified: refitted to our bodies, recoloured per uniform (shirt, trousers, tie), merged with the trousers into one kit, simplified for the crowd LODs. Attribution in public/characters/rbg/CREDITS-MakeHuman.md (credit, link, changes indicated, no endorsement implied: CC BY 3.0 and 4.0 terms) | `mh_uniform_patrol` (police and guards, men) |
| Cine-tier head maps `public/characters/rb/<head>_{c,n,o}.1024.ktx2` (+ `.json` sidecars) for lead_teddy, lead_nick, lead_delphine and the nine ICT cast heads in cutscenes | Same as each source head (Rocketbox MIT for lead_teddy/lead_nick; ICT-FaceKit synthesised identities with MakeHuman CC0 skin detail for the rest) | Re-encodes of the committed `_c/_n/_o.webp` maps (tools/textures/ktx2.ts, tier 1024; the ICT `_o` maps through tools/characters/cine-omaps.ts, alpha 255 outside the card triangles), 2026-12-17 | Cutscene cast on Low (cine LOD, board 153) |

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
| Head map KTX2 quality tiers `public/characters/rb/<head>_{c,n,o}.{512,1024,2048}.ktx2` (+ `.json` sidecars) for the 39 heads with 2048 masters (the ICT cast, lead_delphine, the ICT Teddy/Nick variants) | Same as each source head (ICT-FaceKit synthesised identities with MakeHuman CC0 skin detail; MIT/CC0) | Re-encodes of the committed `_c/_n/_o.webp` maps by tools/characters/head-ktx2.ts (tools/textures/ktx2.ts; packed `_o` with alpha 255 outside the card triangles), 2026-12-17 | Loaded by quality tier instead of the WebP masters (9.4 texture blocker) |

### Clothes cut and draped here (tools/characters/drape)
`mh_teddy_khaki`, `mh_h_shirt_tie`, `mh_h_longshirt`, `mh_h_longshirt_tie`, `mh_h_bowtie`, `mh_h_rolled`, `mh_h_polo`, `mh_h_tee`, `mh_h_shirt_out`, `mh_h_sportcoat`, `mh_h_blouson`, `mh_h_cardigan`: shirt, collar, tie, braces, belt, coat and trousers are our own flat patterns hung by our own cloth solver; no outside asset. `mh_nick_navy`, `mh_h_smock`, `mh_h_overcoat`: ours in the same way, except the shirt front and tie under the coat, which are Toigo's (`toigo_male_suit_3`, CC0). Women's (`mh_h_blouse_skirt`, `mh_h_blouse_slacks`, `mh_h_shift`, `mh_h_shirtwaist`, `mh_h_cardigan_dress`, `mh_h_cardigan_skirt`, `mh_h_wcoat`, `mh_h_wcoat_slacks`, `mh_h_wsmock`, `mh_h_wsmock_slacks`, `mh_h_wsuit`): all ours, no outside asset. Tools used offline only, none of them shipped: numpy, scipy, numba (BSD), Pillow (HPND), Blender's `bpy` package for ray casting (GPL; a tool, its output is ours).
