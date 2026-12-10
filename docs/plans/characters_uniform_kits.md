# Characters: modelled uniform kits (plan)

Oversight, after board 115: the interior occupants and the uniformed peds read as procedural shells. Seen at 1–4 m, they show:
- faceted busts;
- card-cut collars;
- hems cut from the body mesh.

The route to RDR2-level garments is the one the cast already takes. MakeHuman community garments (CC0 or CC-BY) are fitted to our body by `build/garmentFit.ts` (`fitGarment`, the `mh` path), tinted per slot from the outfit's fabrics, with folds, weave and patterns from the existing garment material. This plan extends that route to five uniforms: nurse, doctor, guard, bellhop and police.

## 1. Sources

All of these must pass the licence gate (CC0 or CC-BY with attribution) and be logged in `docs/licenses/ASSETS.md` before use. The build rejects any `.mhclo` whose header licence isn't on the list, which is how the peasant blouse was rejected.

| Uniform | Base garments to start from | Packs (files.makehumancommunity.org/asset_packs/) | Our edits |
| --- | --- | --- | --- |
| Police (NYPD 1974: light-blue shirt, dark trousers, 8-point cap) | Namuhekam male polo/dress shirt (CC0, already in use); Toigo `wool_pants` (CC0) | shirts01, suits01 | Shoulder epaulettes and pocket flaps as small modelled parts; badge and buttons as our trims (raycast on the built garment, fe2f3cad). The cap stays our accessory. |
| Guard (grey work shirt, tie, peaked cap) | The same shirt and trousers as police, grey | shirts01, suits01 | Point collar with tie: the shirt's own collar (MakeHuman shirts carry one), so no card-cut collar. |
| Doctor (white knee-length coat over shirt and tie) | Toigo `male_suit_tie_and_jacket` (CC0, in use as `mh_teddy_sportcoat`) with its jacket lengthened; or a community lab coat if a CC0/CC-BY one exists | suits01; search "lab coat", "coat" | A length morph in `garment-deform.ts` (hem to the knee, vent), white tint. |
| Nurse (white shirtwaist dress, short sleeves, cap) | Toigo `shift_dress` (CC0, `mh_delphine_dress`) or `female_suit` blouse plus `long_full_skirt` (CC0) | dress01, suits01 | Short sleeves from the blouse; a waist seam with a self-fabric band as a real panel join. The cap stays our accessory. |
| Bellhop / usher (short jacket / tailcoat) | Toigo `male_double-breasted_suit` (CC0, `mh_teddy_suit`) shortened to the waist (bellhop), or kept long (usher) | suits01 | Double-breasted brass buttons and gold piping as trims on the built kit; the usher's satin lapels as a slot tint. |

Before building, search for better matches: MakeHuman community "uniform", "scrubs", "nurse", "police" assets. Keep only CC0 or CC-BY, and read every header. Not usable:
- MetaHuman (licence and engine);
- MB-Lab (AGPL);
- anything with NC or ND terms.

## 2. Fitting method (the existing pipeline)

1. `tools/characters/build-mh-garments.ts` with `tools/characters/mhg_specs.json`:
   - reads the `.mhclo` (proxy offsets onto the MakeHuman base mesh) and its textures;
   - checks the licence header;
   - writes `public/characters/rbg/<id>.bin`, plus colour, normal and roughness maps as webp and KTX2 (`ktx2-garments.ts`);
   - adds an index entry with its triangle count.
2. At runtime, `fitGarment`:
   - follows our body shape through the MakeHuman offsets;
   - applies the style knobs (flare, waist, leg and torso ease, lapel, vDepth, collarPoint, skirt);
   - pushes the garment out to clearance (including the shoulder ease, d9ce2a95), with the skin weights from the body.
   Skirts and coats hang on SkirtBones (spring bones).
3. Slot tints and patterns (`outfitSlotColour`, `outfitSlotPattern`): one kit dresses every colour of its uniform. The occupant and ped presets choose the kit by `uniform` class (`kitFor`, which today returns null for uniforms).
4. Trims stay ours and sit on the built kit: buttons, badges, piping, ties and lapel colours, raycast onto the garment's own triangles (fe2f3cad, 22633db6).
5. Morphs for 1974 cut: `garment-deform.ts` (length, flare, lapel width, waist), as for the leads.

## 3. Triangle budget per tier

Today the leads' kits run 5–28k triangles. Uniform kits are shared by many NPCs, so they're budgeted tighter and simplified per LOD with meshoptimizer, the same path as the crowd templates.

| Tier | Use | Garment triangles (whole outfit) | Body + head under it | Textures |
| --- | --- | --- | --- | --- |
| Ultra / High, LOD 0 (≤ 8 m: interior occupants, near ring) | Full kit | ≤ 12k | about 15k body + head | 2k (Ultra) / 1k (High) KTX2 |
| High / Medium, LOD 1 (near ring, 8–25 m) | Simplified (`simplify`, borders locked) | ≤ 5k | 7k | 1k / 512 |
| Crowd mid (template) | Vertex-coloured kit, borders locked (as now) | ≤ 3k (`MID_TRIS`) | Included | None (vertex colour) |
| Crowd far | Sloppy simplify | ≤ 300 | Included | None |
| Low | Our procedural pieces (no kits on Low, as now) | — | — | — |

Memory, per uniform kit: about 0.5–1.5 MB of geometry and maps at High (from the existing kits' sizes). With five uniforms, about 5–7 MB more on High and Ultra.

## 4. Order of work and checks

1. Police and guard first: the most NPCs, and they share a shirt and trousers pair. Then the nurse, the doctor, and the bellhop/usher.
2. For each kit:
   - licence logged;
   - `mhg_specs.json` entry;
   - build;
   - `kitFor` mapping for the uniform class;
   - board at 85 mm and 3/4 against today's procedural shell, with notes vs GTA V/VI/RDR2;
   - neck-seam tests and the crowd bench (draws, triangles, template time).
3. Checks: no skin through cloth from 8 cameras (the seam-test rig, extended to the torso); the triangle budget above; the bake time per template.
4. Out of scope: real-time cloth simulation. Skirts and coat tails stay on spring bones.
