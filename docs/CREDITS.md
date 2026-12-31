# Credits (CC0 and CC-BY assets)

This file starts with the exteriors stream. Other streams keep their own source logs: docs/ART_SOURCES.md, docs/TEXTURES.md, docs/AUDIO_SOURCES.md, docs/CHARACTER_SOURCES.md, and DATA_SOURCES.md for map data.

## Exteriors (content/exteriors/materials.json)

Sign-letter shapes (src/world/exteriors/glyphs.ts, Penn Station's canopy): outlines of Liberation Sans Bold, SIL Open Font License 1.1 (text: docs/licenses/OFL-1.1-Liberation.txt).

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
| streets ground layers (public/textures/streets/0..3) | ambientCG "Asphalt015", "Asphalt031", "PavingStones070" (ambientcg.com); layers 4 and 5 and every cover_* picture are drawn by tools/streets/groundTextures.py and coverArt.py | ambientCG (Lennart Demes) | CC0 |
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

Faces: speech, expression and eyelid shapes (`public/characters/rb/face_shapes.bin`) from ICT-FaceKit Light, USC ICT, MIT (notice in `public/characters/rb/LICENSE-ICT-FaceKit.md`). Head shapes of the written cast (`public/characters/rb/lead_*`) and of the 34 passers-by (`ict_*`, recipe `tools/characters/ict_pool.json`): made up from ICT-FaceKit Light's identity modes, Copyright (c) 2020 USC Institute for Creative Technologies, MIT, https://github.com/ICT-VGL/ICT-FaceKit; no real person was fitted. The ten photo heads still used for passers-by (`Male_Adult_*`, `Female_Adult_*`): Microsoft Rocketbox, MIT, as below. Haircuts, brows and beards (`public/characters/hair/`, `hair_groom.png`): our own, grown on that mesh. Skin detail in the head maps: MakeHuman system skins, CC0. Skin colour variation, relief and shine on the cast's heads (`tools/faces/skins.py`): measured off the head textures of the Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft, MIT, https://github.com/microsoft/Microsoft-Rocketbox.
Faces: speech, expression and eyelid shapes (`public/characters/rb/face_shapes.bin`) from ICT-FaceKit Light, USC ICT, MIT (notice in `public/characters/rb/LICENSE-ICT-FaceKit.md`). Haircuts, brows and beards (`public/characters/hair/`, `hair_groom.png`): our own, grown on that mesh. Skin detail in the head maps: MakeHuman system skins, CC0. Skin colour variation, relief and shine on the cast's heads (`tools/faces/skins.py`): measured off the head textures of the Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft, MIT, https://github.com/microsoft/Microsoft-Rocketbox.

Comparison pictures only (crops on `shots/exteriors/wall/` boards, not in the game): Poly Haven "rotes_rathaus" and "tears_of_steel_bridge" (polyhaven.com), CC0.

Story signs (`public/textures/exteriors/signs/story.*`): the project owner's own sign pictures from `art/signs` and `art/landmarks`, cut and put on one sheet by `tools/exteriors/storysigns.py`.

Painted walls, ghost signs, posters and the eight gold window signs (`public/textures/exteriors/signs/wallads.*`, `upperletters.*`): the project owner's own artwork (release Images002), aged and put on two sheets by `tools/exteriors/wallads.py` and `upperletters.py`.
