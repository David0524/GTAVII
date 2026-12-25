# Licensed head / hair asset research (2026-12-03)

Method: web search plus page fetches. Several primary pages (studio.blender.org, three.js repo, Adobe Mixamo FAQ, TressFX licence.txt) returned 403/503 or were only seen through search summaries. Anything marked **UNVERIFIED** must be re-checked on the actual page before any asset is committed. Licence quotes come from search-result summaries unless marked "fetched".

## Top 5 actionable

| # | Option | Licence (as stated) | Verdict |
|---|--------|---------------------|---------|
| 1 | Blender Studio character library: Victor, Spring, Rain/Snow, Ellie etc. | "CC-BY (use as you wish, just give a fair credit)"; per-page "CC-BY" | USE (for the adult/human-ish ones), with attribution file |
| 2 | Infinite-Realities / Lee Perry-Smith head scan (shipped in three.js examples) | "Creative Commons Attribution 3.0 Unported ... Based on a work at www.triplegangers.com" | USE as a reference / base for one hero head and for baking normal/skin maps (1 identity only) |
| 3 | MakeHuman community asset packs: Hair 02, Hair 03, system hair materials | CC0 (asset-pack index); eye materials 03 CC-BY | USE (CC0 hair meshes, per-pack check) |
| 4 | Smithsonian Open Access 3D (3d.si.edu) | CC0 flag on item pages (copyright only; Smithsonian warns third-party rights may remain) | MAYBE: mostly busts, casts, skulls; useful as sculpt/normal reference, not a living-adult head source |
| 5 | Mixamo (animations, auto-rig) | Adobe FAQ (via community post): usable in games if embedded, not as redistributable raw asset packs | MAYBE: animations only, embedded in game; not CC/MIT; check Adobe terms yourself |

Honest headline: no CC0/CC-BY photoreal adult head scan comparable to RDR2 exists freely. The realistic $0 path is hybrid: ICT-FaceKit identities + Blender Studio / MakeHuman hair + a CC-BY scan (Perry-Smith) used to author skin detail maps.

## 1. Heads / bodies

### Blender Studio character library (CC-BY) — USE
- URL: https://studio.blender.org/characters/ (fetch returned 403; seen via search)
- Licence: character library described as "permissive CC-BY license (use as you wish, just give a fair credit)". Pages: Spring "Download (406.5 MB), CC-BY, Blender 2.80"; Victor v1 "CC-BY", 18.4 MB; Sprite rig "License: CC-BY ... Grab the rig here, with included facial poses and animation loops"; Sprite Fright project page says "Creative Commons Attribution 1.0 license. Logos and trademarks are excluded" (v1.0 on the project page vs CC-BY on the character page: attribute as "(CC) Blender Foundation | studio.blender.org").
- Suitability: stylised/cartoon-realistic, not photoreal. Humans: Spring (young girl + old man), Victor, Ellie (Sprite Fright, teen), Rain/Snow (Rain rig mentioned as Blender-version-maintained). I could NOT confirm downloads for Agent 327, Coffee Run, Charge, Franck (Cosmos Laundromat). Some Sprite Fright production files say "Subscribe to view": check each is a free download.
- Quality: film-grade rigs with hair/fur via Blender particle hair or curve hair (older rigs need Blender 3.6; not updated for 4.1+ per a commenter). Blender hair systems do NOT export to glTF; you must convert to hair cards or strip meshes yourself. Adult-suitable "adult-looking" styles only; stylised proportions do not match a 1974 realistic setting.
- Verdict: USE for hair topology study and as stylised NPC rigs; MAYBE for the final look. Needs per-asset licence screenshot.

### Lee Perry-Smith "Infinite" head scan — USE (single hero/reference)
- URL: https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith (licence txt fetched via mirror: https://designheritage.mit.edu/_dh_debug/THREEjs_122/examples/models/gltf/LeePerrySmith/LeePerrySmith_License.txt; mirror fetch 503 on retry, text seen via search)
- Licence quote: "Infinite, 3D Head Scan by Lee Perry-Smith is licensed under a Creative Commons Attribution 3.0 Unported License. Based on a work at www.triplegangers.com. Permissions beyond the scope of this license may be available at http://www.ir-ltd.net/"
- Adult male, real person scan (model release status not stated: low risk, widely redistributed, but flag). Original scan is very high-res (millions of tris, 4K+ textures; Unity HDRP SSS demo ships it). The three.js copy is a decimated GLB.
- Verdict: USE with attribution (CC-BY 3.0 allowed). Only one identity; use as texture/normal-detail donor, not as every NPC's face.

### Ten24 / 3D Scan Store free scans — NO
- URL: https://www.3dscanstore.com/blog/multi-expression-basemesh
- Licence: "Personal single user license" (private or non-commercial); 2023 female scan "exclude[s] commercial use"; 2015 one "private use and testing". Contact info@3dscanstore.com for commercial. NO.

### Triplegangers / Captured Dimensions / CGTrader / ArtStation scans — NO
- Paid; Sketchfab "Standard" licence (e.g. cdbc reference male head scan, $25). Not allowed.

### Sketchfab CC0/CC-BY heads — MAYBE, needs per-model hunt
- My search found no clearly-CC0 photoreal adult head scan. "Human materials 1 (CC0)" (https://sketchfab.com/3d-models/human-materials-1-cc0-be48a7526b304914b7c9f45c289b2ecf) is skin/hair textures only, labelled CC0. Use the Sketchfab filter: Downloadable + CC0/CC-BY + "head scan". Reject "Standard" and CC-BY-NC/ND/SA. Also verify uploader owns the rights (sitter consent) — Sketchfab licence does not guarantee that.

### Smithsonian Open Access 3D — MAYBE
- URL: https://3d.si.edu/cc0 ; https://dashboard.si.edu/openaccess/faq
- Licence: CC0 per item. FAQ-type caveat: "CC0 only applies to copyright so you may still need someone else's permission". ~3,400-3,600 CC0 items; found George Washington bust (NPG.70.4, ~300k tris), San Lorenzo head, hominin crania. No living adult head scans confirmed. Good for anatomy/sculpt reference.

### Ready Player Me — NO
- Docs conflict: Avatar Creator avatars "available under the Creative Commons 4.0 license, allowing you non-commercial use"; commercial integration needs developer sign-up. Terms last amended Aug 2024; service status in 2026 unchecked. Developer-account terms are not CC/MIT. NO.

### VRoid — UNVERIFIED, stylised anime; skip.

### Mixamo — MAYBE (animations only)
- Via Adobe community post reproducing FAQ: usable in "any type of creative project", incl. video games, "as long as they are embedded"; excluded: "blueprints, templates, or asset packages for video game engines which redistribute character or animation raw files as the product". Not an OSI/CC licence and your allow-list does not list it. Treat as NO unless owner explicitly accepts Adobe terms; baked into compiled game it is the common practice but raw FBX in a public repo is a risk.

### Research-only datasets — NO
- FaceScape: "internal, non-commercial research, evaluation or testing purposes only" (https://nju-3dv.github.io/projects/FaceScape).
- Headspace / LYHM: "non-commercial research and education purposes only" (York agreement).
- FLAME, Basel Face Model: non-commercial licences (https://flame.is.tue.mpg.de/modellicense.html).
- FaceWarehouse: research licence (UNVERIFIED, standard knowledge).
- Digital Emily / Digital Mike (USC ICT): USC licence, not open (UNVERIFIED; USC RLv4.0 found, not tied to these assets). NO.
- NVIDIA Asset License (https://developer.download.nvidia.com/licenses/NVIDIA_Asset_License.pdf) appeared in results; not on allow-list. NO unless read and approved.
- Daz: NO (confirmed by your own policy; EULA not re-checked). MetaHuman: NO.

### Poly Haven — no human models found (UNVERIFIED: no query returned). Its CC0 skin/body-part content is minimal; checking https://polyhaven.com/models is still worthwhile.

## 2. Hair

### MakeHuman community hair — USE
- URL: https://static.makehumancommunity.org/assets/assetpacks/index.html
- Licence: index lists Hair 02 ("mostly high-poly hair by Elvaerwyn"), Hair 03 ("alpha 7 hair adaptations and misc hair") and system hair materials 01/02 as CC0 (index layout looks mis-headed under a "Pose assets" heading, so open each pack's own page). Asset FAQ: "If an asset is licensed CC0 you can use it ... without doing anything in particular. If CC-BY, you must meet the obligations." Only CC-BY hit was eye materials 03 and JALdMIC animal assets.
- Quality: MakeHuman hair are polygon alpha-cards/volumes, mesh-fitted to MakeHuman base; Hair 02 high-poly (heavy for web; decimate). Fits MakeHuman skeleton/topology only.
- Verdict: USE, you already depend on MakeHuman CC0 system assets.

### Cem Yuksel hair models — NO (for game ship)
- URL: https://www.cemyuksel.com/research/hairmodels/ (fetched)
- Quote: "You may freely download and use the hair model files provided above for your personal or research projects." Not commercial-clear, not on allow-list. Strand data (10k-50k strands) is good as a reference for procedural hair generation only (do not ship).

### USC-HairSalon / Hair20K — NO
- Licence not found on the original page; derived Hair20K states non-commercial research. Treat as research-only.

### AMD TressFX — MAYBE (code yes, assets unclear)
- URL: https://github.com/GPUOpen-Effects/TressFX ; GitHub page fetched: "MIT license", "© 2020 Advanced Micro Devices". Sample directory has its own `amd_tressfx_sample/prebuilt/LICENSE.txt` ("makes use of some third-party code"). Licence of the example `.tfx` hair models/heads was not stated in anything I could read. Code is a useful reference for strand simulation; copy no model without reading the file.

### NVIDIA HairWorks — NO (UNVERIFIED but NVIDIA Asset/GameWorks licence is non-allow-listed).

### Unity demoteam hair — NO (Unity Companion Licence; also Unity-only). Epic groom assets: NO.

### CGTrader/TurboSquid/Superhive hair cards — NO (all paid; searches for CC0 hair cards on OpenGameArt/itch/Sketchfab returned none, and I did not search those sites directly). Open follow-up: search OpenGameArt "hair" tag with CC0 filter and itch.io `free` + CC0 asset tag.

### Practical route: author your own hair cards
Blender Studio hair curves + MakeHuman CC0 hair as reference, generate strip meshes procedurally (clumps/guides), texture with a self-made alpha/flow map (CC0 by construction). Blender's Hair BSDF source is GPL-compatible only: do not copy shader code.

## 3. Hair shading references
All from general knowledge; I did not fetch these pages, so licences are UNVERIFIED:
- Kajiya-Kay (anisotropic tangent shading): the technique is unpatented, simple (~20 lines); implement from the 1989 paper / Scheuermann GDC 2004 "Hair Rendering and Shading".
- Marschner 2003 with Karis 2016 (Epic "Physically based hair shading in Unreal" blog) approximation: describes math; the Unreal source is not allowed, but the paper/blog equations are not code licences.
- Google Filament (Apache-2.0) has anisotropy and cloth shading docs (https://google.github.io/filament/Filament.html) useful as clean PBR reference; no full hair model that I confirmed.
- Godot (MIT): anisotropy in BaseMaterial; no dedicated hair shader confirmed.
- three.js (MIT): MeshPhysicalMaterial has anisotropy and sheen; a hair-specific node material would be custom TSL.
- Bevy (MIT/Apache-2.0): has anisotropy; no hair shader confirmed.
- TressFX (MIT code, above): has Kajiya-Kay-style lighting and strand sim shaders; the most concrete MIT hair-shading code. Read `LICENSE.txt` first.
- Dual scattering (Zinke 2008): paper only.

## Licence handling notes
- CC-BY needs a credits file (author, title, source URL, licence link, changes made). Create `CREDITS.md` entries for Blender Foundation and Perry-Smith.
- CC-BY-SA: nothing recommended here uses it; flag if found.
- Real-person scans: licence does not prove consent; prefer the synthesised ICT identities for crowds and the Perry-Smith scan only as texture reference.
