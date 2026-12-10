# Ultra tier: interiors section (for docs/plans/ultra_tier.md)

Owner: interiors. Status: proposal, 10 Dec 1974-slice kickoff. Low/Medium/High (and every phone tier) stay byte-identical;
everything here is gated on `quality === 'ultra'`.

## 1. Interiors in the Madison Square slice (E 23rd St, 5th Ave to Broadway)

The playable map's east edge is the 5th Ave frontage, so the enterable interiors in the slice are the west-side
buildings at the 23rd St / 5th Ave / Broadway crossing (index ids, all procedurally generated, owned by interiors):

| Building | Year, floors | Units the player can enter |
|---|---|---|
| 1097 Broadway (b4914) | 1909, 15 | office lobby (marble, terrazzo, brass: **the first Ultra board**), 28 shopfronts on Broadway/24th: coffee shops, bodegas, florist, newsstand, pawn, tailors, beauty, shoe repair |
| 186 5th Ave (b3742) | 1884, 10 | apartment lobby, bar, pool hall, liquor, beauty |
| 184 5th Ave (b3665) | 1873, 8 | loft, diner |
| 182 / 178 / 174 / 172 / 170 5th Ave | 1858-1930 | tenements, office lobby, gym, barber, coffee shop, deli, tailor, apartment lobby |
| 12-24 W 23rd St | 1854-1875 | lofts, tenement, barber, pool hall, beauty, newsstand |

About 97 units within 100 m of the crossing, 21 interior kinds. No hero interior sits in the slice; the nearest are the bank branch and the Fifth Ave
tower (358/366 5th Ave, about 1 km north).

## 2. Materials and texture memory

**Today.** The interior material samples two RGBA8 texture arrays: albedo, and detail (normal.xy, AO, roughness). Each
has one layer per surface slot (20 slots), at 1024 on High/Ultra and 512/256 on phones. That costs about 160 MB
uncompressed at 1024, plus mips.

**Ultra proposal.**
- 2048 photoscanned CC0 masters for every slot. Source, licence and URL go in `docs/licenses/ASSETS.md`.
- New slots: marble (white veined, green verde), wallpaper base (paper fibre plus print), brass (aged, polished),
  glossy enamel paint, vinyl/leatherette, chrome (worn), ceramic quarry tile.
- Encoded by engine's KTX2 tool as Basis UASTC with RDO, transcoded to BC7 on desktop. Height goes into the detail
  array's alpha for parallax occlusion, roughness into the albedo alpha.

| | per layer, 2048, BC7 + mips | 26 slots, both arrays |
|---|---|---|
| uncompressed RGBA8 (for comparison) | 22.4 MB | 1.16 GB |
| BC7 | 5.6 MB | 291 MB |
| BC7, slice-resident layers only (12-14 slots) | | 135-155 MB |

- The slots are shared by every interior, so texture memory is per slice, not per interior. Each interior's
  marginal cost is ~0 for surfaces plus its prop models: a lobby, bar or diner uses roughly 6-9 slots (about 35-50 MB resident if it
  were the only interior); the exact per-kind slot lists come with the first board.
- **Streaming ask (engine):** a sparse layer table. An interior requests the slots it uses on `install()` and they
  load into free array layers; untouched layers keep a 4x4 mean colour. That holds the slice at about 150 MB, with a
  hard Ultra cap of 192 MB for interior surfaces. Download: about 1.6 MB per slot as KTX2 UASTC+RDO+zstd, about 22 MB for the slice.

## 3. Beyond materials (what blocks photoreal more than texels)

In order of payoff:
1. **Lighting resolution.** Interiors bake light per vertex (0.6 m tessellation on High). Ultra needs a per-cell
   lightmap atlas: the same baker writing texels at 4-6 cm/texel, with one-bounce GI and AO from the existing
   occluder grid. Then soft lamp pools, contact shadows and window light shafts read at photo fidelity. Cost: about
   1-2 MB of RGBM per interior, baked in the worker on install.
2. **Real-time key light.** One shadowed lamp per resident cell (the existing `shade` candidates), plus screen-space
   reflections on polished floors (terrazzo, marble, waxed lino), replacing the faked glint decals.
3. **Bevels.** On Ultra, Kit.box exposed edges get a 6 mm chamfer (12 mm on furniture, 3 mm on trim), with normals
   split per facet. No edge stays razor sharp. About 2.2x triangles on boxes, about 1.6x per interior
   (High 80k → Ultra ~130k for a large lobby).
4. **Real-world-scale trim profiles.** Swept profiles for base (150 mm ogee), crown, chair rail, door and window
   casings, terrazzo divider strips and marble saddles, replacing stacked boxes. Brass kick plates and push bars on
   doors. Wall surfaces get plaster waviness: a low-frequency normal, plus 1-3 mm displacement on Ultra tessellation.
5. **Decals with normals.** Wear, scuffs, burns, water stains and peel gain normal and roughness response
   (worn-glossy lanes, raised paint lips), from the same glass pass.
6. **Props.** The CC0 glTF props render in the PBR path once engine's foundation lands. Interior props must be
   excluded from the world's sun, hemi and environment lights; today they glow by day inside dark rooms.
7. **Dusk/night look** (the slice's times): neon and sign spill through glazing onto interior surfaces, which the
   9F neon-wash decal (Pat 36) prototypes; street-lamp sodium through windows as a projected window channel.

## 4. First board

The 1097 Broadway office lobby (marble wainscot, terrazzo floor, brass directory and elevator doors), High vs Ultra
materials side by side, at dusk, judged against a 1974 photo reference. The reference will be a US-government
public-domain image (NARA DOCUMERICA, 1972-77) of a Manhattan lobby or interior, credited on the board.
