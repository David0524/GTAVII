# Rendering target: how GTA VI renders, mapped to our browser engine (user pointer, 2026-12-03)

> User shared: https://ben3d.ca/blog/gta-6-graphics-rendering-what-we-know-so-far (dated 28 Nov 2026), plus "look into Spawn7".
> That page is the author's reconstruction from Rockstar interviews, Digital Foundry analysis and datamined settings, not a
> Rockstar document. Treat its numbers as informed estimates. **Copy no code or assets; adopt techniques only.**

## GTA VI frame, in order (console, 30 fps, 1440p internal → 4K reconstruction)
1. **Camera pass and streaming:** deferred G-buffer; tessellation and parallax occlusion on near pavement and stone; a BVH ray-tracing scene including skinned characters.
2. **Direct light:** sun with soft cascaded shadows (contact-hard, distance-soft, PCSS-like); most local lights are **textured area lights** (LTC shading), clustered; many cast shadows; coloured glass tints shadows.
3. **Diffuse GI:** ray-traced and denoised at reduced resolution, likely a screen-probe gather plus a world cache. No leaks, contact indirect shadowing, bounce from characters and small objects. About 3–7 ms.
4. **Reflections:** hybrid SSR plus traced rays; planar mirrors; cubemap fallback. About 3–4 ms.
5. **Sky and volumetrics:** physical sky, volumetric clouds; near-camera froxel grid (160×88×64 to 160 m) evaluating sun and local lights with shadow-map shafts, plus a far half-res raymarch. **Nearly all local lights get volumetrics, even at distance**, which carries the night mood.
6. **Characters:** screen-space subsurface scattering for skin, dual-specular skin, and **strand hair on every character** (GPU-simulated, Marschner shading, self-shadowing, wet clumping), the single most praised system.
7. **Water and transparents:** fog applied at each transparent layer's own depth.
8. **Presentation:** a cinematic camera/film pipeline (exposure, bloom, flares, DoF, vignette) and a temporal upscaler.

## What we can do on iPhone 17 Pro / desktop WebGPU (three.js r187+ TSL), by priority
| GTA VI technique | Our equivalent | Owner | Phone tier |
|---|---|---|---|
| Soft cascaded sun shadows (PCSS-like) | CSM with **cached far cascades** (recompute only near or moving), PCSS or PCF soft filter, contact shadows | engine | yes (fewer cascades) |
| Clustered textured area lights | Clustered forward/deferred light grid; RectAreaLight + LTC for signs, shop windows, marquees; cap shadow-casting lights, cache static ones | engine | capped |
| RT diffuse GI | **Baked GI** (three-gpu-pathtracer lightmaps/probes, offline) for the static city, plus SSGI/GTAO near; **realtime SDF GI on desktop WebGPU** (Spawn 7 claims live SDF GI even on phones; worth a spike) | engine | baked + GTAO |
| Hybrid reflections | SSR + reflection probes per block; planar only for hero mirrors and puddles | engine | SSR low-res + probes |
| Volumetrics with local-light shafts | Froxel volumetric fog with the sun + N nearest lights (shadowed shafts at street lamps, marquees, headlights); far raymarch at half res | engine | reduced froxel count |
| Physical sky and clouds | Hillaire 2020 sky + HDRI blend per time/weather; volumetric clouds on desktop | engine | HDRI + cheap clouds |
| Parallax occlusion on near ground | POM on cobbles, Belgian block, sidewalk joints, brick near the camera | engine | near only |
| Skin SSS + dual specular | Separable screen-space SSS on flagged pixels; dual-lobe spec | characters | half res |
| **Strand hair on all characters** | Hero leads: hair cards with a Marschner-lite model + self-shadow (strands on desktop if affordable); crowd: card/shell LODs | characters | cards |
| Fog per transparent layer | Apply fog in transparent shaders at their own depth | engine | yes |
| Film pipeline | Physically based exposure, bloom, a subtle lens model, DoF in cutscenes, grade per time of day | engine + UI (cinematics) | yes |
| Temporal upscale | TAAU/FSR-style reconstruction with good history rejection (hair, foliage, dithered volumetrics depend on it) | engine | **required** |

Budget principle (theirs and ours): ray-traced or GI work at reduced resolution plus denoise plus temporal reconstruction. Never full-res.

## Spawn 7 (spawn.co), a peer browser engine, studied for techniques only
- It is a closed platform that is WebGPU-only (no desktop Firefox). Its ToS gives Spawn a perpetual licence to user content and **forbids porting games out**, so we **do not build on it**.
- Techniques worth adopting, as their claims describe them:
  - cached sun cascades remade only where something moved;
  - clustered lamps (thousands, about 1k shadowed);
  - **live SDF-traced GI**;
  - flow-field crowds with ORCA avoidance off the main thread;
  - **ordered auto-quality** (effects cadence → shadow distance → bloom → resolution, remembering where it landed);
  - meshlet or cluster geometry with HZB occlusion.
- Their own phone numbers are honest: heavy scenes drop to 11–30 fps on an iPhone 12 at half resolution. That's a reminder to keep tiers.

## Check
Every look milestone gets a "vs GTA VI" section naming which rows of this table it implements and its measured cost.
