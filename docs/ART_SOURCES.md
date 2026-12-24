# Art sources (shared log)

One log for every third-party asset in the game: what it is, where it came from, its licence, what
we changed and where it is used. Required by `docs/briefs/ART_ASSETS.md`. Streams request
additions through ENGINE_REQUESTS, and the engine owns this file. Only CC0 or equally permissive
sources are allowed without the user's approval.

## Characters: fabric scans (characters request 4; full record in `docs/CHARACTER_SOURCES.md` §5)
Files: `public/characters/fabric_{a,b}_{hi,lo}.webp`.
- **Licence:** CC0 1.0 (https://polyhaven.com/license): no attribution required; credited here anyway.
- **Assets** (1k `Displacement` PNGs from the Poly Haven API, fetched 2026-11-26; scans by colormass, processed by Rico Cilliers):

| Channel | Asset | URL | Used for |
|---|---|---|---|
| a.R | Poly Wool Herringbone | https://polyhaven.com/a/poly_wool_herringbone | suitings, tweeds, checks, plaids |
| a.G | Denim Fabric | https://polyhaven.com/a/denim_fabric | jeans and denim jackets |
| a.B | Cotton Jersey | https://polyhaven.com/a/cotton_jersey | knits and rib |
| b.R | Stretch Poplin | https://polyhaven.com/a/stretch_poplin | shirting, blouses, plain cloth |
| b.G | Ribbed Corduroy | https://polyhaven.com/a/ribbed_corduroy | reserved (corduroy) |
| b.B | Brown Leather | https://polyhaven.com/a/brown_leather | leather grain (shoes, belts, jackets) |

- **Edits:** resampled to 512² / 256², high-passed (periodic Gaussian, σ = 1/64 of the tile, so
  the tiles stay seamless) to remove the swatches' own undulation, contrast-normalised, packed
  into RGB and saved as WebP (q85). Sampled triplanar in bind space at the scans' real size
  (0.27 m tile) as bump height; colour still comes from our procedural patterns.


## Engine: sky keyframes (look step 2b, 2026-12-03)
Files: `public/textures/sky/<id>.jpg` (2048x512) and `public/textures/sky/index.json`. Keyframe list: `content/sky.json`.
- **Licence:** CC0 1.0 (https://polyhaven.com/license): no attribution required; credited here anyway. Poly Haven
  "pure sky" HDRIs (authors credited on each asset page below).
- **Changes** (`tools/textures/hdri.py`, from the 2K .hdr; masters in `tools/textures/masters/hdri/`, gitignored): the sun
  disc and its aureole and lens rays inside 14 deg are filled radially from the sky around them (the engine draws its own sun);
  only the upper hemisphere is kept; values divided by the 99.7th-percentile luminance and stored gamma-2.2 in an 8-bit JPEG.
  The runtime rescales each to the analytic sky's level, so no photograph's exposure survives as-is.

| Asset | Set | Stands for sun elevation (deg) | URL |
|---|---|---|---|
| qwantani_night_puresky | clear | -18 (any) | https://polyhaven.com/a/qwantani_night_puresky |
| qwantani_dawn_puresky | clear | -4 (am) | https://polyhaven.com/a/qwantani_dawn_puresky |
| qwantani_sunrise_puresky | clear | 2 (am) | https://polyhaven.com/a/qwantani_sunrise_puresky |
| qwantani_morning_puresky | clear | 15 (am) | https://polyhaven.com/a/qwantani_morning_puresky |
| qwantani_mid_morning_puresky | clear | 35 (am) | https://polyhaven.com/a/qwantani_mid_morning_puresky |
| qwantani_noon_puresky | clear | 65 (any) | https://polyhaven.com/a/qwantani_noon_puresky |
| qwantani_late_afternoon_puresky | clear | 25 (pm) | https://polyhaven.com/a/qwantani_late_afternoon_puresky |
| qwantani_sunset_puresky | clear | 3 (pm) | https://polyhaven.com/a/qwantani_sunset_puresky |
| qwantani_dusk_1_puresky | clear | -2 (pm) | https://polyhaven.com/a/qwantani_dusk_1_puresky |
| qwantani_dusk_2_puresky | clear | -6 (pm) | https://polyhaven.com/a/qwantani_dusk_2_puresky |
| kloppenheim_07_puresky | overcast | -18 (any) | https://polyhaven.com/a/kloppenheim_07_puresky |
| kloppenheim_01_puresky | overcast | 1 (any) | https://polyhaven.com/a/kloppenheim_01_puresky |
| overcast_soil_puresky | overcast | 20 (any) | https://polyhaven.com/a/overcast_soil_puresky |
| kloofendal_overcast_puresky | overcast | 45 (any) | https://polyhaven.com/a/kloofendal_overcast_puresky |
| belfast_sunset_puresky | broken | -5 (any) | https://polyhaven.com/a/belfast_sunset_puresky |
| kloppenheim_06_puresky | broken | 3 (any) | https://polyhaven.com/a/kloppenheim_06_puresky |
| table_mountain_1_puresky | broken | 12 (any) | https://polyhaven.com/a/table_mountain_1_puresky |
| kloofendal_38d_partly_cloudy_puresky | high | 52 (any) | https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky |
| sunflowers_puresky | broken | 28 (any) | https://polyhaven.com/a/sunflowers_puresky |
| kloofendal_48d_partly_cloudy_puresky | broken | 62 (any) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky |
| hilly_terrain_01_puresky | high | 5 (any) | https://polyhaven.com/a/hilly_terrain_01_puresky |
| quarry_04_puresky | high | 14 (any) | https://polyhaven.com/a/quarry_04_puresky |
| evening_road_01_puresky | high | 26 (any) | https://polyhaven.com/a/evening_road_01_puresky |

## Vegetation: leaf and bark scans (vegetation request 2, 2026-12-10; full record in `docs/CREDITS.md` § Vegetation)
Files: `public/vegetation/tex/` (KTX2). Masters are rebuilt by `tools/vegetation/masters.py` and are not in git.
- **Licence:** CC0 1.0 (https://docs.ambientcg.com/license/): no attribution required; credited here anyway.
- **Assets** (ambientCG, 2K-JPG, fetched 2026-12-10):

| Asset | URL | Used for |
|---|---|---|
| LeafSet010 | https://ambientcg.com/a/LeafSet010 | London plane leaves |
| LeafSet014 | https://ambientcg.com/a/LeafSet014 | American elm leaves |
| LeafSet002 | https://ambientcg.com/a/LeafSet002 | honey locust leaflets |
| LeafSet016 | https://ambientcg.com/a/LeafSet016 | pin oak leaves |
| Bark009 | https://ambientcg.com/a/Bark009 | London plane bark |
| Bark001 | https://ambientcg.com/a/Bark001 | elm bark |
| Bark006 | https://ambientcg.com/a/Bark006 | honey locust bark |
| Bark004 | https://ambientcg.com/a/Bark004 | pin oak bark |

- **Edits:** leaves cut from the sheets, composed into 2×2 cluster atlases and graded; bark graded and resized;
  all encoded to KTX2. Tree geometry is our own (procedural space colonisation), not a third-party asset.
