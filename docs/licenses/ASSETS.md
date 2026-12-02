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
