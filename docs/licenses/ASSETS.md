# Third-party assets and licences

Every third-party file shipped with the game, per docs/briefs/FREE_ASSETS.md. Each stream adds its own
section. Allowed licences: CC0, public domain, MIT, BSD, Apache-2.0, zlib, OFL, and CC-BY 4.0 (with credit).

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
| rust.jpg (also tex2k/) | [PaintedMetal008](https://ambientcg.com/view?id=PaintedMetal008) | Displacement (2K-JPG) | CC0 1.0 | rust chip field: the chips (relief below the paint) as a signed distance, 0.5 on the edge, plus the scan's pitting; added 2026-12-17 (licence re-checked at https://docs.ambientcg.com/license/) |

Optional credit (CC0 needs none): "Created using Rubber004, Leather026, Metal009 and
SurfaceImperfections003 from ambientCG.com, licensed under CC0 1.0 Universal."

Period photographs in `references/` are reference only (shape and colour) and are not shipped.

### 2048² tier (ultra quality), added 2026-12-02
Same four ambientCG assets, from their **2K-JPG** downloads (CC0 1.0, licence re-checked at https://docs.ambientcg.com/license/).
Converted to greyscale and saved at JPEG q82 in `public/vehicles/tex2k/`: `rubber_h`, `rubber_r` (Rubber004 Displacement
and Roughness), `leather_h`, `leather_r` (Leather026), `metal_r` (Metal009 Roughness) and `grime` (SurfaceImperfections003
Color). Total about 4.6 MB, loaded only on ultra quality.
The metallic-flake map for that tier is generated at runtime in `src/vehicles/gen/materials.ts`; it is ours and has no licence.

### Compressed (KTX2) copies, added 2026-12-02
`public/vehicles/ktx2/{rubber,leather,surface}.{512,1024,2048}.ktx2` are the same CC0 maps packed two per texture
(rubber: R Rubber004 displacement, G roughness; leather: R Leather026 displacement, G roughness; surface: R Metal009
roughness, G SurfaceImperfections003 colour). They were encoded with the engine's shared `tools/textures/ktx2.ts`
(UASTC data, Basis Universal). The licence is unchanged: CC0 1.0.

### Horse (2026-12-03): sources scouted, none shipped
The horse is generated (`src/vehicles/horse/`), so it is ours and carries no third-party licence. The CC0 sources checked
first:
- **Quaternius, *Ultimate Animated Animals*** (quaternius.com): CC0 1.0. Not downloaded, because the Google Drive copy was
  over its quota.
- **Quaternius, *Farm Animals*** (opengameart.org/content/lowpoly-animated-farm-animal-pack): CC0 1.0, licence file read.
  The horse is 690 triangles with walk, run, idle, jump and death clips, and no trot, graze or eat clips. Inspected but not
  used (below the look bar, and missing the sim's gaits).
- **"Rigged Horse"** (opengameart.org/content/rigged-horse): CC0, a Blender file only. Not used.
- **"Horse lowpoly"** (opengameart.org/content/horse-lowpoly): CC-BY 3.0. Excluded (CC0 only).
- **Poly Haven** (API listing of 522 models): only `horse_head` and `horse_statue_01`, which are statues with no rigged animal. Poly Pizza refused the fetch.

`public/vehicles/ktx2/coat.{512,1024}.ktx2` is our generated coat-grain map (hair strokes), encoded with the engine's
`tools/textures/ktx2.ts` (UASTC data). No licence applies.
