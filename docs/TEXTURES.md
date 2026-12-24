# Compressed textures (KTX2 / Basis Universal): the shared pipeline

PBR/probe foundation, step 1 (oversight 2026-12-02). Every stream ships textures through this pipeline, so a
2K desktop tier and a 512 phone tier both fit in memory.

## Encode (build time, master images stay out of git unless they're small)
```
npx tsx tools/textures/ktx2.ts list.json [--tiers 512,1024,2048] [--force]
```
`list.json` is `[{ "src": "masters/x.png", "out": "public/textures/<stream>/x", "kind": "color" | "normal" | "data" }]`.
| kind | codec | colour space | GPU (with mips) at 2K |
|---|---|---|---|
| `color` (albedo, emissive, decals) | ETC1S | sRGB | ~2.7 MiB |
| `normal` (OpenGL +Y) | UASTC + zstd, normal-map mode | linear | ~5.3 MiB |
| `data` (ORM: R = AO, G = roughness, B = metalness; masks) | UASTC + zstd | linear | ~5.3 MiB |

For comparison, RGBA8 is ~21 MiB per 2K map.

**Tier policy (oversight 2026-12-02, repo size):** colour maps get 2K/1K/512; normal and data maps are capped at 1K/512.
Full 2K data maps are only for hero close-up surfaces (cutscene faces and garments, hero-car paint and interior),
case by case, with `"hero": true` on the entry. Masters stay out of git. A full-2K interiors set is ~12.9 MiB, so the
20 sets would be ~260 MB; with the cap they're ~80 MB. The encoder writes `<out>.<tier>.ktx2` for each tier up to the master's
size (it never upscales) and `<out>.json` (tiers, file bytes, GPU bytes). Images are flipped at encode time.

## Load (runtime)
```ts
import { loadTexture } from '../render/Textures';
const tex = await loadTexture(renderer, 'textures/<stream>/x', { quality });   // quality: 'low' | 'medium' | 'high' | 'ultra'
```
- **Tier by preset:** Low (phones) 512, Medium 1K, High/Ultra 2K. A missing tier falls back to the next one down;
  with no KTX2 at all it loads `<base>.webp/.png/.jpg`.
- **One transcoder:** `public/basis/` (Basis Universal, Apache-2.0, from three.js r18x), with 2 workers shared by every
  stream. Streams with their own KTX2Loader (characters' heads) can switch to `ktx2Loader(renderer)` to share it.
- **Colour space and filtering:** `color` comes back sRGB and `normal`/`data` linear, with RepeatWrapping and
  anisotropy 2 (Low) / 8.
- **Texture arrays** (interiors: per-type arrays across sets): encode each layer with this tool, then assemble the
  array at load time. A helper for that comes with the material library (step 2).

Verified (2026-12-02, headless WebGL2): ETC1S → ETC2 RGB, UASTC → ASTC 4x4, full mip chains, tier pick per preset.

## Material library (PBR step 2, 2026-12-02)
Nine CC0 sets from ambientCG (`content/materials.json`), built with
```
npx tsx tools/textures/materials.ts [--only id,id] [--force]
```
It fetches the 2K masters into `tools/textures/masters/` (gitignored), tiles non-square sets to a square, packs
`orm` = R AO, G roughness, B metalness, **A height**, and encodes `public/textures/materials/<id>/{albedo,normal,orm}`.
`index.json` gives each set's tile size in metres and its mean linear albedo.

| set | source | used on |
|---|---|---|
| brick_tenement | Bricks097 | walk-ups, lofts, taxpayers, Chelsea; postwar white brick (luminance only) |
| brownstone | Bricks066 + tint | ~30% of tenements (hash per building), base colour replaced by brownstone |
| terracotta_glazed | Tiles008 + tint | prewar offices, setback towers, Beaux-Arts, civic, Deco |
| cast_iron_painted | PaintedMetal012 + tint | cast-iron fronts |
| tar_roof | Asphalt026A | every flat roof |
| asphalt_road / sidewalk | Asphalt025C / Concrete031 | ground: road, lots, paint / sidewalks, plazas |
| subway_tile, belgian_block | Tiles010 / PavingStones046 | not wired yet (stations, interiors; old streets, gutters) |

**Runtime** (`src/render/MaterialLibrary.ts`): `materialLibrary(renderer, quality).set(id)` or `.array(ids)`.
`assembleArray(textures)` stacks same-size KTX2 textures into a `CompressedArrayTexture`; interiors can use it for
their per-type arrays. `pbrArrayLayer(ids)` is the shader handle. Its `sample(map, uv, layer[, level])` creates nodes on
placeholders, and `load(lib)` swaps the real arrays in and raises `ready`, so the material blends in rather than pops.

**Shading rule:** detail is a *high-pass ratio*: albedo divided by the set's own 16-texel mip. It is applied to the
calibrated base colour (STYLE_GUIDE tones and per-building vertex colours stay authoritative). Detail is mostly
luminance, and normal, roughness and AO are blended by pixel footprint. This keeps stock-set blotches from repeating on
the tile grid and from shifting the palette. `?pbr=0` turns it off. Facades are off on Low until a phone bench (`?pbr=1`
forces them on).
