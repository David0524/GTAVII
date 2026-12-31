# Credits (CC0 and CC-BY assets)

This file starts with the exteriors stream. Other streams keep their own source logs: docs/ART_SOURCES.md, docs/TEXTURES.md, docs/AUDIO_SOURCES.md, docs/CHARACTER_SOURCES.md, and DATA_SOURCES.md for map data.

## Exteriors (content/exteriors/materials.json)

Sign-letter shapes (src/world/exteriors/glyphs.ts, Penn Station's canopy): outlines of Liberation Sans Bold, SIL Open Font License 1.1.

The material sets below are all CC0 1.0 (public domain dedication); credit given as courtesy.

| Set id | Source | Author(s) | Licence |
|---|---|---|---|
| brick_red_pressed | Poly Haven "red_brick" (polyhaven.com/a/red_brick) | Rob Tuytel | CC0 |
| brick_sooty | Poly Haven "red_brick_03" | Rob Tuytel | CC0 |
| slate_roof | Poly Haven "roof_slates_02" | Rob Tuytel | CC0 |
| stone_trim | ambientCG "Concrete012" (ambientcg.com/a/Concrete012) | ambientCG (Lennart Demes) | CC0 |
| terracotta_unglazed | ambientCG "GlazedTerracotta001" | ambientCG | CC0 |
| iron_black | ambientCG "Metal021" | ambientCG | CC0 |
| cast_iron_painted, tar_roof (reused) | ambientCG "PaintedMetal012", "Asphalt026A" (engine library) | ambientCG | CC0 |

Planned sets (not yet in the repo): Poly Haven painted_worn_brick (Dimitrios Savva), granite_tile and concrete_pavement (Charlotte Baglioni), asphalt_02 (Rob Tuytel), road_damaged (Dimitrios Savva), cobblestone_embedded_asphalt (Amal Kumar), metal_grate_rusty (Rob Tuytel, Dimitrios Savva); ambientCG Concrete034, GlazedTerracotta003, Grate002. Planned models: Poly Haven fire_hydrant, metal_trash_can.

**Reference only, not shipped:**
- the Wikimedia Commons photo "186 Fifth Ave Western Union Telegraph Bldg.jpg" (2010, CC BY-SA 3.0), used to read the facade grammar of board 1.

## Vegetation (src/vegetation, public/vegetation/tex)
Trees are procedural (our own space-colonisation generator). Leaf clusters are composed from scanned leaves, and
bark comes from scans. All of these are CC0, so no credit is required; we credit them anyway.

| Used for | Source | Author | Licence |
|---|---|---|---|
| London plane leaves | ambientCG "LeafSet010" (ambientcg.com/a/LeafSet010) | ambientCG (Lennart Demes) | CC0 |
| streets ground layers (public/textures/streets/3..5) | ambientCG "PavingStones070" (layer 3) (ambientcg.com); layers 4 and 5 and every cover_* picture are drawn by tools/streets/groundTextures.py and coverArt.py | ambientCG (Lennart Demes) | CC0 |
| streets asphalt (public/textures/streets/0, 1, 6) | Poly Haven "asphalt_pit_lane", "asphalt_05", "asphalt_floor" (polyhaven.com/a/asphalt_pit_lane, /a/asphalt_05, /a/asphalt_floor), brightness, normal and height only | Dimitrios Savva; Amal Kumar; eye-candy.xyz | CC0 |
| streets concrete (public/textures/streets/2, 7) | Poly Haven "granular_concrete", "gravel_concrete_03" (polyhaven.com/a/granular_concrete, /a/gravel_concrete_03), brightness, normal and height only | Dario Barresi (processing), Michael Jenkins (photography); Charlotte Baglioni | CC0 |
| streets fruit stand, heaps of fruit and vegetables (public/textures/streets/produce_color, produce_normal) | made from the scans of NVIDIA SimReady Assets (huggingface.co/datasets/nvidia/simready-assets), packages food_produce_: orange_j01, apple_c01, apple_q01, apple_r01, tomato_a01, tomato_e01, tomato_h01, potato_a01, potato_d01, potato_f01, peach_d01, peach_f01, lemon_a07, lemon_a11, onion_b01, eggplant_a01, eggplant_c01, bellPepper_a01, bellPepper_b01. Changed: scaled, tinted (peppers red to green), rendered as heaps by tools/streets/heapBake.py from the single fruits of the next line, whose packages it therefore uses too. Lettuce, cabbage, crates, labels and cards are drawn by fruitArt.py and standArt.py | NVIDIA Corporation | CC-BY 4.0, license file read in every package |
| streets fruit stand, single fruits (public/textures/streets/fruit_color, fruit_normal; src/world/streets/fruitShape.ts) | made from the scans of NVIDIA SimReady Assets (huggingface.co/datasets/nvidia/simready-assets), packages food_produce_: orange_d01, orange_f01, orange_j01, apple_c01, apple_q01, apple_r01, apple_s01, apple_redDelicous_a01, tomato_a01, tomato_b01, tomato_e01, tomato_h01, bellPepper_a01, bellPepper_b01, bellPepper_d01, lemon_a07, lemon_a09, lemon_a11, onion_a01, onion_b01, potato_a01, potato_d01, potato_f01, potato_j01, peach_c01, peach_d01, peach_f01, eggplant_a01, eggplant_c01, corn_a01. Changed: skins unrolled, colors brought to the brightness of the real goods (peppers red to green), shapes reduced to 74 points by tools/streets/fruitArt.py. Cabbage and lettuce are drawn there | NVIDIA Corporation | CC-BY 4.0, license file read in every package |
| American elm leaves, privet hedges | ambientCG "LeafSet014" | ambientCG | CC0 |
| Honey locust leaflets | ambientCG "LeafSet002" | ambientCG | CC0 |
| Pin oak leaves | ambientCG "LeafSet016" | ambientCG | CC0 |
| London plane bark | ambientCG "Bark009" | ambientCG | CC0 |
| Elm bark | ambientCG "Bark001" | ambientCG | CC0 |
| Honey locust bark | ambientCG "Bark006" | ambientCG | CC0 |
| Pin oak bark | ambientCG "Bark004" | ambientCG | CC0 |
| Worn lawn under park trees | ambientCG "Ground003" | ambientCG | CC0 |
| Tree-pit dirt | ambientCG "Ground102" | ambientCG | CC0 |
| Park lawn | ambientCG "Grass006" | ambientCG | CC0 |
| Grass tufts (blades) | ambientCG "Foliage008" | ambientCG | CC0 |
| Park walk hex pavers | ambientCG "PavingStones075" | ambientCG | CC0 |
| Litter drift: dried leaves | ambientCG "LeafSet030" | ambientCG | CC0 |
| Litter drift: torn cardboard | ambientCG "CardboardSet001" | ambientCG | CC0 |
| Litter drift: newspaper and paper scraps | ambientCG "Paper001", "Paper002", "Paper003", "Paper005" | ambientCG | CC0 |
| Flower beds: marigold-like and vinca bedding plants | Poly Haven "flower_gazania", "periwinkle_plant" (texture scans) | Poly Haven | CC0 |
| Ivy on park rails and lamp bases | ambientCG "LeafSet017" | ambientCG | CC0 |

Faces: speech, expression and eyelid shapes (`public/characters/rb/face_shapes.bin`) from ICT-FaceKit Light, USC ICT, MIT (notice in `public/characters/rb/LICENSE-ICT-FaceKit.md`). Haircuts, brows and beards (`public/characters/hair/`, `hair_groom.png`): our own, grown on that mesh. Skin detail in the head maps: MakeHuman system skins, CC0. Skin colour variation, relief and shine on the cast's heads (`tools/faces/skins.py`): measured off the head textures of the Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft, MIT, https://github.com/microsoft/Microsoft-Rocketbox.

- **Newsstand covers and front pages** (sixteen magazine covers, four newspaper pages): made by the project's owner, release Images002 of 25 December 2026, and four of the covers with ChatGPT, release Images003 (Gotham Nights, Counter & Stool, Screen Whispers, Cornice); toned to print colors and given small type by `tools/exteriors/papers.py`, sources in `tools/exteriors/owner/`.
