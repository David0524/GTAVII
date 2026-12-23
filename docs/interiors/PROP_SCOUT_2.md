# Prop scout pass 2: Poly Haven and ambientCG (2026-12-02)

Scope: models per room type for 1974 NYC interiors, to replace procedural box primitives. Complements `PROP_CANDIDATES.md`; assets already listed there are included only when they are a top pick or carry new info (marked in the last column and in the notes).

## Method and what is verified

- Poly Haven: `GET https://api.polyhaven.com/assets?t=models` returned **522 models** (queried 2026-12-02, generic User-Agent). Tris are the API `polycount`. glTF size is the **1k glTF bundle** summed from `GET /files/<id>` (gltf json + bin + 1k textures, in MB); 1k and 2k gltf entries had identical size for the few checked, so treat the size as indicative. `n/v` means not verified.
- Licence: Poly Haven states all assets are CC0 (https://polyhaven.com/license); the API has no per-model licence field. Every PH row is CC0 on that blanket statement. Manifest entries record `CC0-1.0`.
- **Period fit was judged from asset names, tags and categories only; thumbnails were NOT inspected in this pass.** Anything flagged "check" needs a visual look before adoption. Brand marks cannot be ruled out without that look.
- Rank 1-5 is the suggested adoption order for that room (a blank rank means usable but lower priority). Rejected rows are listed so nobody re-checks them.
- Tri counts here mostly run high (many props 10k-30k) compared with the manifest budget (the 18 existing props are 0.6k-16k). Props over about 10k need decimation or instancing for phones.

## ambientCG

The ambientCG v2 API (`full_json`) ignores the `type=3DModel` filter, so the whole catalogue was paged (2,943 assets) and counted by `dataType`: Material 2,047, HDRI 440, Substance 211, Decal 127, Atlas 61, **3DModel 34**, PlainTexture 9, Terrain 5, Brush 5, HDRIElement 4. All 34 3DModels are `3D...` food and organics: apples, bread (x13), pears, melon, lemon, mango, kiwi, avocado, cucumber, cookies, pastries, cake, one tree stump and one stick. **No furniture, tools or interior props.** Only marginal use: bread/pastry/cake/cookie sets (`3DBread001`-`013`, `3DPastry001-003`, `3DCake001`, `3DCookie001-002`) for the diner counter. ambientCG licence is CC0 (https://ambientcg.com/license); polycounts and sizes not checked. Useful non-model finds: Decals (`Leaking*`, `ManholeCover010/011`, `RoadLines*`) and `GraffitiSet001` atlas for street grime.

## Gaps (nothing suitable on either site)

Cast-iron column radiator, rotary phone, typewriter, filing cabinet (steel 4-drawer; only a wooden drawer unit), key-cutting machine, jukebox, booths, napkin dispensers, coffee cups (diner mug), console CRT TV, sofa with rolled arms, coat rack, ashtray, glass display case. These stay procedural or need another source (Sketchfab CC0/CC-BY, per PROP_CANDIDATES). Search of the tag list for typewriter/phone/radiator/ashtray/jukebox/mug returned only `korean_public_payphone_01` (rejected, LCD and keypad) and `vintage_radio_transceiver` (military, 42k tris).

## Hardware store

| Rank | Asset id | URL | Licence | Tris / glTF 1k bundle | Period fit | Suggested use | In manifest |
|---|---|---|---|---|---|---|---|
| 1 | `wooden_ladder_02` | https://polyhaven.com/a/wooden_ladder_02 | CC0 | 6,126 / 2.34 MB | good: wooden folding step-ladder | Leaning/standing ladder, shop window | no |
|  | `wooden_bucket_02` | https://polyhaven.com/a/wooden_bucket_02 | CC0 | 7,252 / 2.51 MB | good: old wooden bucket | Bucket stack, floor clutter | no |
|  | `wooden_broom` | https://polyhaven.com/a/wooden_broom | CC0 | 14,258 / 3.42 MB | good: straw/wood broom | Wall hook, corner prop | no |
| 2 | `oil_tin` | https://polyhaven.com/a/oil_tin | CC0 | 2,834 / 2.09 MB | good: rusted tin | Shelf stock (tint to clean for new stock) | no |
| 3 | `cleaner_tin_01` | https://polyhaven.com/a/cleaner_tin_01 | CC0 | 3,560 / 1.82 MB | ok with tint: metal tin; check label for brand | Shelf can stock, strip label | no |
|  | `can_rusted` | https://polyhaven.com/a/can_rusted | CC0 | 3,520 / 2.11 MB | ok: rubbish-grade rusted can | Back-room clutter, not shelf stock | no |
| 4 | `cross_pein_hammer` | https://polyhaven.com/a/cross_pein_hammer | CC0 | 2,124 / 1.51 MB | good: wooden-handle hammer | Tool wall, counter | no |
|  | `wooden_hammer_01` | https://polyhaven.com/a/wooden_hammer_01 | CC0 | 3,617 / 1.89 MB | good: wooden mallet | Tool wall | no |
|  | `adjustable_wrench` | https://polyhaven.com/a/adjustable_wrench | CC0 | 5,390 / 2.64 MB | good: vintage | Tool wall | no |
|  | `combination_wrench` | https://polyhaven.com/a/combination_wrench | CC0 | 1,986 / 1.46 MB | good: scratched steel | Tool wall | no |
|  | `pipe_wrench` | https://polyhaven.com/a/pipe_wrench | CC0 | 10,746 / 3.02 MB | good: heavy iron | Tool wall, plumbing aisle | no |
| 5 | `handsaw_wood` | https://polyhaven.com/a/handsaw_wood | CC0 | 2,548 / 2.48 MB | good: wooden-handle saw | Tool wall | no |
|  | `rusted_hacksaw` | https://polyhaven.com/a/rusted_hacksaw | CC0 | 6,546 / 2.16 MB | ok: rusted; use for back room | Clutter | no |
|  | `pliers` | https://polyhaven.com/a/pliers | CC0 | 4,540 / 2.02 MB | ok with tint: tags say "plastic" grips; check | Tool wall | no |
|  | `screwdrivers_02` | https://polyhaven.com/a/screwdrivers_02 | CC0 | 3,548 / 2.08 MB | good: wooden-handle set | Counter | no |
|  | `sledgehammer_01` | https://polyhaven.com/a/sledgehammer_01 | CC0 | 2,596 / 1.78 MB | good | Wall mount | no |
|  | `crowbar_01` | https://polyhaven.com/a/crowbar_01 | CC0 | 2,300 / 1.59 MB | good | Wall mount | no |
|  | `measuring_tape_01` | https://polyhaven.com/a/measuring_tape_01 | CC0 | 2,868 / 0.45 MB | ok: steel tape; check markings/brand | Counter prop | no |
|  | `cement_bag` | https://polyhaven.com/a/cement_bag | CC0 | 844 / 1.45 MB | ok with tint: paper sack; check print | Floor stack | no |
|  | `wooden_crate_01` | https://polyhaven.com/a/wooden_crate_01 | CC0 | 6,576 / 2.28 MB | good: slatted crate | Stock crates, stackable | no |
|  | `hand_truck` | https://polyhaven.com/a/hand_truck | CC0 | 13,220 / 3.18 MB | good: steel dolly | Back room | no |
|  | `steel_frame_shelves_02` | https://polyhaven.com/a/steel_frame_shelves_02 | CC0 | 4,348 / 0.54 MB | ok with tint: tagged "modern" but plain steel frame; very cheap (0.54 MB) | Shelving, repaint olive/grey | no |
|  | `painted_wooden_shelves` | https://polyhaven.com/a/painted_wooden_shelves | CC0 | 524 / 2.11 MB | good: worn painted shelves | Shelving | no |
|  | `plastic_broom` | https://polyhaven.com/a/plastic_broom | CC0 | 18,736 / 1.46 MB | reject: red plastic janitor broom, modern | - | no |
|  | `lubricant_spray` | https://polyhaven.com/a/lubricant_spray | CC0 | 5,476 / n/v | reject: aerosol/modern branding risk (also file id lookup returned no glTF 1k) | - | no |

## Garage / workshop

| Rank | Asset id | URL | Licence | Tris / glTF 1k bundle | Period fit | Suggested use | In manifest |
|---|---|---|---|---|---|---|---|
| 1 | `old_tyre` | https://polyhaven.com/a/old_tyre | CC0 | 2,880 / 2.24 MB | good: bare tyre (tread pattern ok) | Stacks, wall racks | no |
|  | `rusted_wheel_rim_01` | https://polyhaven.com/a/rusted_wheel_rim_01 | CC0 | 16,440 / 2.6 MB | good: steel rim | Junk piles | no |
| 2 | `barrel_03` | https://polyhaven.com/a/barrel_03 | CC0 | 1,473 / 0.57 MB | good: oil drum, 1,473 tris | Drum rows, 0.57 MB | no |
|  | `Barrel_01` | https://polyhaven.com/a/Barrel_01 | CC0 | 2,682 / 0.69 MB | ok: tags include "explosive, radioactive"; check decals, strip | Drums | no |
|  | `Barrel_02` | https://polyhaven.com/a/Barrel_02 | CC0 | 2,688 / n/v | reject: plastic water barrel | - | no |
| 3 | `metal_jerrycan_green` | https://polyhaven.com/a/metal_jerrycan_green | CC0 | 9,636 / 2.66 MB | good: green steel jerrycan | Shelf/floor | no |
|  | `metal_jerrycan` | https://polyhaven.com/a/metal_jerrycan | CC0 | 20,022 / 3.03 MB | good: rusted steel jerrycan | Floor clutter | no |
|  | `plastic_jerrycan` | https://polyhaven.com/a/plastic_jerrycan | CC0 | 7,348 / n/v | reject: plastic fuel can, modern | - | no |
| 4 | `metal_tool_chest` | https://polyhaven.com/a/metal_tool_chest | CC0 | 14,576 / 2.36 MB | good: rolling steel chest | Workbench side | no |
|  | `metal_toolbox` | https://polyhaven.com/a/metal_toolbox | CC0 | 14,228 / n/v | good (already in manifest) | Workbench | yes (`toolbox`) |
|  | `tool_cart` | https://polyhaven.com/a/tool_cart | CC0 | 29,394 / 3.17 MB | good: rusted drawer cart | Floor | no |
| 5 | `bench_vice_01` | https://polyhaven.com/a/bench_vice_01 | CC0 | 2,864 / 2.44 MB | good: steel vice | Workbench, rigged | no |
|  | `old_drill_press` | https://polyhaven.com/a/old_drill_press | CC0 | 21,842 / 2.35 MB | good: bench drill | Workshop corner | no |
|  | `tire_pump` | https://polyhaven.com/a/tire_pump | CC0 | 6,572 / 1.67 MB | ok: hand pump; check for modern plastic | Wall | no |
|  | `small_oil_can_01` | https://polyhaven.com/a/small_oil_can_01 | CC0 | 16,746 / 0.93 MB | good: oil can with dropper (16,746 tris, heavy for size; decimate) | Bench clutter | no |
|  | `brass_blowtorch` | https://polyhaven.com/a/brass_blowtorch | CC0 | 11,750 / 2.33 MB | good: brass | Bench | no |
|  | `propane_torch_02` | https://polyhaven.com/a/propane_torch_02 | CC0 | 2,960 / 1.66 MB | ok: modern-ish handheld; check | Bench | no |
|  | `old_military_compressor` | https://polyhaven.com/a/old_military_compressor | CC0 | 79,042 / 4.43 MB | ok with tint: wheeled compressor; 79k tris | Hero prop only; decimate | no |
|  | `portable_welding_cart` | https://polyhaven.com/a/portable_welding_cart | CC0 | 29,418 / 2.8 MB | ok: 1970s-plausible; 29k tris | Corner | no |
|  | `caged_hanging_light` | https://polyhaven.com/a/caged_hanging_light | CC0 | 22,893 / 3.07 MB | good: caged fluorescent (already scouted in PROP_CANDIDATES) | Ceiling | no |
|  | `industrial_wall_lamp` | https://polyhaven.com/a/industrial_wall_lamp | CC0 | 4,446 / 3.78 MB | good | Wall | no |
|  | `wooden_stool_01` | https://polyhaven.com/a/wooden_stool_01 | CC0 | 10,946 / 0.96 MB | good: workshop stool, 11k tris (0.96 MB) | Seat | no |
|  | `crowbar_01` | https://polyhaven.com/a/crowbar_01 | CC0 | 2,300 / 1.59 MB | good | Wall | no |
|  | `covered_car` | https://polyhaven.com/a/covered_car | CC0 | 12,592 / 2.35 MB | ok: sheeted car, 12.6k tris | Garage backdrop, hidden-alley collection | no |

## Betting parlour / office

| Rank | Asset id | URL | Licence | Tris / glTF 1k bundle | Period fit | Suggested use | In manifest |
|---|---|---|---|---|---|---|---|
| 1 | `metal_office_desk` | https://polyhaven.com/a/metal_office_desk | CC0 | 6,898 / 1.61 MB | good: grey steel tanker desk | Main desk | yes (`steel_desk`) |
|  | `SchoolChair_01` | https://polyhaven.com/a/SchoolChair_01 | CC0 | 5,072 / 0.48 MB | reject for office (school, "plastic" tag); ok for a classroom | - | no |
| 2 | `vintage_wooden_drawer_01` | https://polyhaven.com/a/vintage_wooden_drawer_01 | CC0 | 5,184 / 2.09 MB | good: 5k tris filing drawer | Filing, record wall | no |
|  | `drawer_cabinet` | https://polyhaven.com/a/drawer_cabinet | CC0 | 26,406 / 1.14 MB | ok: 26k tris wooden drawer cabinet; decimate | Records | no |
|  | `desk_lamp_arm_01` | https://polyhaven.com/a/desk_lamp_arm_01 | CC0 | 25,710 / 2.88 MB | ok: anglepoise 25,710 tris (already scouted) | Desk lamp | no |
| 3 | `vintage_stapler` | https://polyhaven.com/a/vintage_stapler | CC0 | 4,370 / 2.32 MB | good: metal desk stapler, 4,370 tris | Desk clutter | no |
| 4 | `clipboard` | https://polyhaven.com/a/clipboard | CC0 | 6,176 / 1.79 MB | good: metal clipboard | Betting slips, desk | no |
|  | `office_notepads` | https://polyhaven.com/a/office_notepads | CC0 | 666 / 1.33 MB | good: 666 tris | Desk clutter | no |
| 5 | `stationery_supplies` | https://polyhaven.com/a/stationery_supplies | CC0 | 4,412 / 1.99 MB | good: pens/pencils | Desk clutter | no |
|  | `binder_notebook` | https://polyhaven.com/a/binder_notebook | CC0 | 18,077 / 1.89 MB | good: leather ledger/binder | Bookmaker ledger | no |
|  | `vintage_radio_transceiver` | https://polyhaven.com/a/vintage_radio_transceiver | CC0 | 42,350 / 6.3 MB | ok: military radio, 42k tris, 6.3 MB; hero only | Race-radio feel; prefer procedural radio | no |
|  | `portable_cassette_player` | https://polyhaven.com/a/portable_cassette_player | CC0 | 13,307 / 2.55 MB | ok: 1970s cassette (period fit marginal: portable recorders ~1969+) | Bookie recorder | no |
|  | `alarm_clock_01` | https://polyhaven.com/a/alarm_clock_01 | CC0 | 13,006 / 1.66 MB | good | Desk | no |
|  | `wall_clock` | https://polyhaven.com/a/wall_clock | CC0 | 3,658 / 1.56 MB | ok: shows Braun logo, strip | Wall | no |
|  | `vintage_telephone_wall_clock` | https://polyhaven.com/a/vintage_telephone_wall_clock | CC0 | 15,864 / 2.73 MB | ok: check dial face | Wall clock / telephone | no |
|  | `classic_laptop` | https://polyhaven.com/a/classic_laptop | CC0 | 14,450 / 2.18 MB | reject: a laptop in 1974 | - | no |
|  | `fire_alarm` | https://polyhaven.com/a/fire_alarm | CC0 | 2,705 / 1.95 MB | good: wall bell | Office wall | no |
|  | `metal_trash_can` | https://polyhaven.com/a/metal_trash_can | CC0 | 13,960 / 4.99 MB | ok: outdoor corrugated bin, 13,960 tris; scale down for office wastebasket | Wastebasket (poor fit indoors) | no |
|  | `mid_century_lounge_chair` | https://polyhaven.com/a/mid_century_lounge_chair | CC0 | 6,148 / 2.09 MB | ok: wood+leather lounge, ok for boss office | Visitor chair | no |
|  | `Ottoman_01` | https://polyhaven.com/a/Ottoman_01 | CC0 | 4,240 / 0.65 MB | ok | Waiting-room seat | no |
|  | `standing_chalkboard_01` | https://polyhaven.com/a/standing_chalkboard_01 | CC0 | 2,372 / 2.62 MB | good: chalkboard, 2k tris | Odds board (retexture to show odds) | no |
|  | `modern_arm_chair_01` | https://polyhaven.com/a/modern_arm_chair_01 | CC0 | 8,916 / n/v | reject: modern office chair | - | no |

## Bar / diner

| Rank | Asset id | URL | Licence | Tris / glTF 1k bundle | Period fit | Suggested use | In manifest |
|---|---|---|---|---|---|---|---|
|  | `bar_chair_round_01` | https://polyhaven.com/a/bar_chair_round_01 | CC0 | 14,373 / 2.81 MB | ok: round tall stool, 14k tris (verify look) | Bar stool alt | no |
| 1 | `metal_stool_03` | https://polyhaven.com/a/metal_stool_03 | CC0 | 6,576 / 2.29 MB | good: backed barstool (already scouted) | Counter stools | no |
|  | `metal_stool_01` | https://polyhaven.com/a/metal_stool_01 | CC0 | 8,334 / n/v | good (already in manifest) | Stools | yes (`bar_stool`) |
| 2 | `wine_bottles_01` | https://polyhaven.com/a/wine_bottles_01 | CC0 | 28,848 / 3.91 MB | ok with tint: labels need re-texture; 28k tris | Back-bar shelf; decimate | no |
| 3 | `dartboard` | https://polyhaven.com/a/dartboard | CC0 | 6,800 / 3.03 MB | good: 6,800 tris | Wall prop | no |
| 4 | `standing_chalkboard_01` | https://polyhaven.com/a/standing_chalkboard_01 | CC0 | 2,372 / 2.62 MB | good | Specials board | no |
|  | `tea_set_01` | https://polyhaven.com/a/tea_set_01 | CC0 | 40,296 / 2.28 MB | ok with tint: porcelain cups (40k tris, heavy) | Cups only; decimate | no |
|  | `jug_01` | https://polyhaven.com/a/jug_01 | CC0 | 5,770 / 1.23 MB | good: ceramic jug | Counter | no |
|  | `pot_enamel_01` | https://polyhaven.com/a/pot_enamel_01 | CC0 | 11,416 / 1.74 MB | good: enamel pot | Kitchen/diner | no |
|  | `brass_goblets` | https://polyhaven.com/a/brass_goblets | CC0 | 9,600 / 4.78 MB | ok: goblets read old-fashioned, 4.8 MB | Back bar only | no |
|  | `cigarette_case` | https://polyhaven.com/a/cigarette_case | CC0 | 16,912 / 2.07 MB | ok: tin case | Counter | no |
| 5 | `vintage_lighter` | https://polyhaven.com/a/vintage_lighter | CC0 | 3,366 / 1.75 MB | good: brass lighter | Counter | no |
|  | `wine_barrel_01` | https://polyhaven.com/a/wine_barrel_01 | CC0 | 10,820 / 0.92 MB | good: 10k tris | Pub decor | no |
|  | `round_wooden_table_02` | https://polyhaven.com/a/round_wooden_table_02 | CC0 | 4,254 / 1.92 MB | good: 4k tris round table | Bar tables | no |
|  | `round_wooden_table_01` | https://polyhaven.com/a/round_wooden_table_01 | CC0 | 8,640 / n/v | good: already in manifest as `cafe_table` | Tables | yes (`cafe_table`) |
|  | `wooden_cutting_board` | https://polyhaven.com/a/wooden_cutting_board | CC0 | 3,520 / 1.97 MB | good | Kitchen | no |
|  | `hamburger_buns` | https://polyhaven.com/a/hamburger_buns | CC0 | 11,588 / 2.31 MB | ok: food scatter | Diner counter | no |
|  | `carrot_cake` | https://polyhaven.com/a/carrot_cake | CC0 | 13,790 / 3.36 MB | ok: diner dessert | Pie case | no |
|  | `boombox` | https://polyhaven.com/a/boombox | CC0 | 10,168 / 3.07 MB | reject: 1980s | - | no |
|  | `plastic_monobloc_chair_01` | https://polyhaven.com/a/plastic_monobloc_chair_01 | CC0 | 3,356 / 1.95 MB | reject: plastic | - | no |

## Residential / lobby

| Rank | Asset id | URL | Licence | Tris / glTF 1k bundle | Period fit | Suggested use | In manifest |
|---|---|---|---|---|---|---|---|
| 1 | `Television_01` | https://polyhaven.com/a/Television_01 | CC0 | 1,918 / 0.53 MB | ok: 1970s CRT portable; strip "VTECH" mark (already scouted) | TV | no |
|  | `television_02` | https://polyhaven.com/a/television_02 | CC0 | 2,310 / 1.24 MB | reject: 1980s (already rejected) | - | no |
|  | `scandinavian_masonry_heater` | https://polyhaven.com/a/scandinavian_masonry_heater | CC0 | 9,350 / 2.46 MB | reject: tiled stove, wrong region; no cast-iron radiator in PH (gap) | - | no |
| 2 | `mid_century_lounge_chair` | https://polyhaven.com/a/mid_century_lounge_chair | CC0 | 6,148 / 2.09 MB | good: wood/leather lounge chair | Armchair alt | no |
| 3 | `Ottoman_01` | https://polyhaven.com/a/Ottoman_01 | CC0 | 4,240 / 0.65 MB | good: leather ottoman | Footrest | no |
| 4 | `vintage_day_bed` | https://polyhaven.com/a/vintage_day_bed | CC0 | 2,715 / 2.43 MB | good: 2.7k tris | SRO/lobby daybed | no |
|  | `Rockingchair_01` | https://polyhaven.com/a/Rockingchair_01 | CC0 | 11,866 / 0.8 MB | good: 11.9k tris | Widow flat | no |
| 5 | `CoffeeTable_01` | https://polyhaven.com/a/CoffeeTable_01 | CC0 | 10,404 / 0.96 MB | good: painted wooden coffee table, 10k tris | Side/coffee table | no |
|  | `ClassicNightstand_01` | https://polyhaven.com/a/ClassicNightstand_01 | CC0 | 2,002 / 0.44 MB | ok: gothic-tagged but plain; 2k tris | Bedside | no |
|  | `painted_wooden_nightstand` | https://polyhaven.com/a/painted_wooden_nightstand | CC0 | 470 / 2.15 MB | good: 470 tris | Bedside | no |
|  | `side_table_tall_01` | https://polyhaven.com/a/side_table_tall_01 | CC0 | 6,408 / 1.55 MB | good: 6.4k tris (already scouted) | Side table | no |
|  | `vintage_oil_lamp` | https://polyhaven.com/a/vintage_oil_lamp | CC0 | 7,208 / 2.07 MB | ok: oil lamp, fine for old buildings | Lamp | no |
|  | `lantern_chandelier_01` | https://polyhaven.com/a/lantern_chandelier_01 | CC0 | 5,971 / 1.48 MB | ok: Victorian; lobbies in old buildings | Ceiling | no |
|  | `industrial_wall_sconce` | https://polyhaven.com/a/industrial_wall_sconce | CC0 | 9,826 / 1.84 MB | ok | Wall light | no |
|  | `vintage_suitcase` | https://polyhaven.com/a/vintage_suitcase | CC0 | 16,474 / n/v | good (already in manifest) | Luggage | yes (`suitcase`) |
|  | `potted_plant_04` | https://polyhaven.com/a/potted_plant_04 | CC0 | 6,097 / 2.12 MB | ok: succulent 6k tris (cheap); other pots 70-96k tris reject on cost | Plant | no |
|  | `planter_pot_clay` | https://polyhaven.com/a/planter_pot_clay | CC0 | 3,080 / 1.8 MB | good: 3k tris | Plant pot (empty; add procedural leaves) | no |
|  | `throw_pillows_01` | https://polyhaven.com/a/throw_pillows_01 | CC0 | 6,362 / 1.19 MB | ok: check pattern | Sofa | no |
|  | `vintage_grandfather_clock_01` | https://polyhaven.com/a/vintage_grandfather_clock_01 | CC0 | 12,604 / 2.36 MB | good: 12.6k tris | Lobby hero prop | no |
|  | `wicker_basket_02` | https://polyhaven.com/a/wicker_basket_02 | CC0 | 17,850 / 3.06 MB | good | Floor | no |
|  | `coffee_table_round_01` | https://polyhaven.com/a/coffee_table_round_01 | CC0 | 4,044 / 1.56 MB | reject: modern marble | - | no |
|  | `alarm_clock_01` | https://polyhaven.com/a/alarm_clock_01 | CC0 | 13,006 / 1.66 MB | good | Bedside | no |

## Transit / street-level

| Rank | Asset id | URL | Licence | Tris / glTF 1k bundle | Period fit | Suggested use | In manifest |
|---|---|---|---|---|---|---|---|
| 1 | `metal_trash_can` | https://polyhaven.com/a/metal_trash_can | CC0 | 13,960 / 4.99 MB | good: corrugated steel can, 13,960 tris, 5 MB bundle (heavy; decimate/instance) | Street litter bin | no |
| 2 | `wooden_crate_01` | https://polyhaven.com/a/wooden_crate_01 | CC0 | 6,576 / 2.28 MB | good | Crates | no |
| 3 | `wooden_crate_02` | https://polyhaven.com/a/wooden_crate_02 | CC0 | 5,176 / 2.24 MB | good | Crates | no |
| 4 | `cardboard_box_01` | https://polyhaven.com/a/cardboard_box_01 | CC0 | 16,952 / n/v | good: 16,952 tris (heavy), 2.9 MB glTF | Boxes; decimate or use box primitive + texture | no |
|  | `painted_wooden_bench` | https://polyhaven.com/a/painted_wooden_bench | CC0 | 630 / 1.99 MB | good (already in manifest as `settle_bench`) | Bench | yes (`settle_bench`) |
| 5 | `modular_street_seating` | https://polyhaven.com/a/modular_street_seating | CC0 | 25,156 / 7.62 MB | ok: modular urban seating, 25k tris, 7.6 MB (verify look, tagged outdoor/urban) | Bus-stop bench | no |
|  | `wooden_picnic_table` | https://polyhaven.com/a/wooden_picnic_table | CC0 | 10,210 / 4.31 MB | ok | Park only | no |
|  | `trashbag` | https://polyhaven.com/a/trashbag | CC0 | 4,482 / 1.7 MB | good: 4.5k tris | Kerb piles | no |
|  | `postcard_set_01` | https://polyhaven.com/a/postcard_set_01 | CC0 | 2,720 / 0.52 MB | ok: paper scatter; use as newspaper stand-in | Litter | no |
|  | `plastic_crate_01` | https://polyhaven.com/a/plastic_crate_01 | CC0 | 18,320 / 3.19 MB | reject: plastic beverage crate (1970s used wood/plastic mix; cheaper to avoid) | - | no |
|  | `utility_box_01` | https://polyhaven.com/a/utility_box_01 | CC0 | 4,404 / 1.98 MB | good: 4.4k tris | Street box | no |
|  | `fire_hydrant` | https://polyhaven.com/a/fire_hydrant | CC0 | 86,316 / 5.52 MB | good: 86k tris (too heavy); decimate | Hero street prop | no |
|  | `street_lamp_01` | https://polyhaven.com/a/street_lamp_01 | CC0 | 30,610 / 2.17 MB | good: 30k tris | Street | no |
|  | `modular_fire_escape` | https://polyhaven.com/a/modular_fire_escape | CC0 | 11,322 / 4.81 MB | good: 11k tris | Facade | no |
|  | `rollershutter_door` | https://polyhaven.com/a/rollershutter_door | CC0 | 1,104 / 2.34 MB | ok: 1.1k tris | Shop front | no |
|  | `old_military_crate` | https://polyhaven.com/a/old_military_crate | CC0 | 10,476 / 2.5 MB | ok | Crate variety | no |
|  | `hand_truck` | https://polyhaven.com/a/hand_truck | CC0 | 13,220 / 3.18 MB | good | Loading dock | no |
|  | `barrel_03` | https://polyhaven.com/a/barrel_03 | CC0 | 1,473 / 0.57 MB | good | Street/alley drum | no |
|  | `wooden_bucket_01` | https://polyhaven.com/a/wooden_bucket_01 | CC0 | 5,116 / 2.33 MB | good | Clutter | no |

## Notes
- The manifest's 18 props are untouched; `cafe_table`, `bar_stool`, `settle_bench`, `toolbox`, `suitcase`, `steel_desk` etc. appear above where relevant.
- `Shelf_01` (182 tris) is the Poly Haven id with a capital S; the files endpoint lookup used the lowercase id and returned nothing, so its bundle size is `n/v`.
- Cheapest wins by tris: `painted_wooden_nightstand` 470, `Shelf_01` 182, `wooden_table_02` 196, `painted_wooden_shelves` 524, `SchoolDesk_01`/`CheeseBox_01` under 1k, `barrel_03` 1,473, `vintage_day_bed` 2,715.
