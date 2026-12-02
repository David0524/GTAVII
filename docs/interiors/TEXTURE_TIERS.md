# Texture tiers policy (oversight decision, 2 Dec 2026)

**Rule for every stream:** 2K colour (albedo, emissive, decals), 1K data (normal, ORM, masks), plus the 512 tier for phones.
Go above 1K for data only for a hero close-up surface that visibly needs it, with oversight sign-off. Masters stay out of git.

- **Why:** measured on interiors' tile_hex_mosaic with the engine encoder (tools/textures/ktx2.ts):
  - albedo ETC1S: 2K 0.75 MiB;
  - normal UASTC: 2K 5.2 MiB against 1K 1.3 MiB;
  - ORM UASTC: 2K 4.3 MiB against 1K 1.1 MiB.
  - Normals and ORM at interior viewing distances don't earn 2K. Option A keeps the 20 interior sets at about 80 MB in git instead of about 260 MB.
- **Interiors:**
  - Encode: `tools/interiors/fetchTextures.ts --masters <dir>` writes 2048 masters outside the repo. The engine encoder then writes `public/textures/interiors/<slot>/albedo.{512,1024,2048}.ktx2` and `{normal,orm}.{512,1024}.ktx2`.
  - Runtime: the 1K/512 RGBA arrays stay until engine step 2 (array assembly from KTX2 layers) lands. Then High/Ultra desktop loads 2K albedo with 1K data, and phones load 512.
- The engine is asked to copy this paragraph into docs/TEXTURES.md (its file) so every stream sees one rule.
