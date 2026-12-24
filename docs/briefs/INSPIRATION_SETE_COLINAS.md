# Inspiration: "Sete Colinas" (gtalisbon.vercel.app), user pointer, 2026-12-02

> User: "Continue and take inspiration from this too: https://gtalisbon.vercel.app/"

A browser open-world game set in Lisbon, built on three.js. Oversight reviewed its live build, its asset manifest
(`/assets/manifest.json`) and its licence files. **Study it for method, structure and feel. Copy no code,
assets, UI art or text.** We don't know its licence, so treat it like GTA: a reference, not a source.

## What it does well (adopt the *approach*)

1. **Asset pipeline with a machine-readable manifest.** `tools/assets/fetch.mjs` fetches every third-party asset
   and writes `manifest.json` with the source, licence, URL, triangle count, bytes on disk and physical texture size.
   It also keeps an explicit **`skipped` list with reasons** (for example "Poly Haven jacaranda: 215 MB, over budget,
   bake impostors"). This beats our hand-written ASSETS.md.
   → **Engine (owner) and all streams:** generate `docs/licenses/ASSETS.md` from a manifest of the same kind, with
   tris/bytes budgets checked in CI.
2. **Rocketbox clothed avatars for hero *and* crowd** (MIT, notice shipped). Their hero is `Male_Adult_07` with
   the clothes subdivided once and decimated to 80%, a beard painted into the head texture, and KTX2 textures.
   That confirms the garment route already given to characters (2026-12-02). Rocketbox also ships **417 mocap clips**
   (sit, phone, knock on door, and more) under the same licence.
   → **Characters:** use Rocketbox's own clothing as the base for the leads and crowd; restyle for 1974.
3. **Quaternius "Ultimate Base Characters" modular hair and eyebrows** (CC0): Hair_Buzzed, Long, Buns, Beard, and others.
   → **Characters:** evaluate as a hair-mesh source (period restyle) against our generated cards.
4. **Seven Poly Haven HDRIs** (clear midday, golden hour, golden cumulus, partly cloudy, overcast, sunset, night moon).
   Each comes as a 2k `.hdr` for PMREM lighting plus a tonemapped 8k `.jpg` for the visible sky.
   → **Engine:** an HDRI set per time of day and weather as part of the PBR/probe foundation, blended by TIME.md.
5. **CC0 PBR material library by surface** (ambientCG and Poly Haven, 1k): asphalt_worn, setts, limestone, plaster,
   concrete_mossy, painted wood, rusty metal, roof terracotta, plus local signature sets (7 azulejo sets).
   → **Engine/interiors:** our NYC signature sets: brownstone, glazed terracotta, cast iron, subway tile, Belgian
   block, NYC concrete sidewalk with expansion joints, tar roofing.
6. **Real geodata:** Overture Maps building footprints and heights (ODbL), city terrain, and an orthophoto (CC-BY).
   → **Engine:** check Overture Maps building heights against our OSM and NYC Open Data mix, for footprint and
   height accuracy only (1974 buildings still come from period references).
7. **Loading screen:** a dusk skyline silhouette with lit windows reflected in water; a yellow **tram travels along
   the waterline as the progress bar**; a line about what is loading ("Lighting the street lamps"); and a witty local tip in Portuguese.
   → **UI:** our own equivalent, not a copy. A 1974 Manhattan skyline at dusk from the river, with a
   **subway train or a yellow cab crossing on the elevated line or the West Side Highway** as the progress bar, period loading
   lines ("Opening the newsstands", "Sweeping 42nd Street") and New York tips in character voice. Design A styling.
8. **Minimap:** a clean rounded card, north marker, and the **current street name under the player arrow**.
   → **UI:** add the street name (and the cross street at intersections) to our Design A minimap if it's missing.
9. **CC0 footsteps by surface** from Freesound (asphalt, stone, timber, grass, gravel) and weapon sets.
   → **Audio:** our self-made, measured approach is already stronger. Optionally layer CC0 Freesound
   recordings for realism after a licence check. **They used ElevenLabs for voices, which is paid, so we don't**
   ($0 budget).

## Where it falls short of our bar (don't adopt)
- Flat lighting with little visible contact shadow or AO, empty sidewalks in our capture, and clean, uniform facades.
- Generic modern car (low-poly). Our period vehicle generator plus the wear layer is ahead.
- The scene took more than 3 minutes to reach gameplay under software GL. Load time matters, and ours is ~13–16 s headless.

## vs GTA V / VI / RDR2
It's a useful **peer** benchmark (the same browser and three.js constraints), not a quality ceiling. The bar stays VISUAL_BAR.md.
