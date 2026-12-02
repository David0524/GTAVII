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
