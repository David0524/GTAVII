# Ultra tier and the photoreal vertical slice (plan)

Status: **planning only.** Nothing here starts until batch 9 ships.
Owner of this document: engine. Sections from other streams are marked with their owner.
Date: 2026-12-10.

## 0. The ask, and an honest frame

The user's bar is now *photoreal*: beyond GTA VI, in the browser.

Oversight's brief:
- a **vertical slice** first: Madison Square, E 23rd St between 5th Ave and Broadway (M1's opening, the most-seen spot), at dusk and night, on desktop WebGPU Ultra;
- built to the highest standard we can reach, so the user sees the ceiling before anything rolls out citywide;
- Low and High must not regress: the iPhone and the desktop-lag P0 stay protected.

What a browser GPU can carry is not the question. The October 2026 GTA V port (WebAssembly plus WebGPU, full game, Chrome on an M3 Pro) settles that a 2013 AAA renderer fits. It is used here only as proof of headroom; nothing is taken from it.

The real limits are three:
1. **Content.** Photoreal is mostly assets: scanned materials, modelled detail, characters. We are $0, CC0 only, and we have no scanned humans.
2. **Renderer features three.js r187 does not ship ready-made for WebGPU.** These are written by us in TSL: GTAO, SSR, volumetrics, a temporal upscaler, SSS.
3. **Frame time.** Every feature has to pay for itself in milliseconds on a mid-range GPU.

Candid ceiling, which section 9 argues:
- **The slice can reach a convincing "photographic dusk street" at medium and wide shots.** That means wet asphalt with neon and headlight reflections, brick that reads as brick at 2 m, soft contact shadow, haze in the light cones, and a film-stock grade. In stills, that is roughly a 2018–2020 AAA open world (RDR2- or GTA V-enhanced-era street shots).
- **It will not match a 2030 AAA game** in four places:
  - characters at close range (eyes, hair, skin pores; see section 4);
  - dense geometric detail everywhere (we are procedural plus kits, not hand-built blocks);
  - fully dynamic GI;
  - the sheer volume of bespoke props.
- "Beyond GTA VI" is not an honest promise. "A frame of the slice that a casual viewer mistakes for a photograph at dusk" is, for some frames.

## 1. Where we are (the real starting point)

- **Tiers.** `src/engine/quality.ts` has low / medium / high / ultra.
  - ultra today is high with pixelRatio 1.5 and longer LOD radii.
  - Its `ssr`, `ao` and `taa` flags exist but are **not implemented**: the post stack is bloom, halation, grain, grade, then FXAA.
- **Renderer.** three r187 WebGPURenderer, with a WebGL2 fallback (`?webgl=1`, also the automatic fallback).
- **Shadows.** Cached CSM (`CachedCSM.ts`): 2–3 cascades, 1024–2048 maps, one shadowed light (the sun).
  - Street lamps are an analytic lamp field plus a few unshadowed spots (`lampSpots`).
- **Indirect light.**
  - A hemisphere fill;
  - the new street-bounce directional (2026-12-10);
  - a sky-only PMREM (128 px), off by default;
  - baked canyon AO per facade (`wallAO` attribute);
  - an HDRI sky keyframe blend.
- **Materials.**
  - The procedural facade TSL shader, with ambientCG detail layers (KTX2 array, tiered).
  - `MaterialLibrary` loads `content/materials.json` (ambientCG, CC0) as KTX2 albedo/normal/ORM.
  - A KTX2 + Basis pipeline exists (`tools/textures/ktx2.ts`, `src/render/Textures.ts`, `textureTiers.ts`).
- **Auto-quality.** `AutoQuality.ts` drops features in a fixed order when frame time misses, and has adaptive DPR.
- **Characters.** Characters' stream: ICT-FaceKit heads, MakeHuman bodies, card hair, an MRT skin weight (`skinMRT`), wrap-diffuse skin.

## 2. Tier selection: auto-enable Ultra on capable desktops

Ultra is WebGPU-first. WebGL2 gets "high" plus whatever ports cheaply; no Ultra-only pass is promised on WebGL2.

Selection, at startup, before the title finishes:

1. **Hard gates.** Ultra needs all of these:
   - the WebGPU backend;
   - not `pointer: coarse` (phones and tablets stay Low/High);
   - adapter `maxTextureDimension2D >= 8192`, `maxStorageBufferBindingSize >= 256 MB`, `maxColorAttachments >= 4` (the MRT for GTAO, velocity and SSS);
   - `timestamp-query` available (needed for the budget, otherwise Ultra is never auto-chosen);
   - `deviceMemory >= 8` where the browser reports it.
2. **Benchmark** (about 1.5 s, under the title's fade, never in play). Render a fixed 1080p scene: the slice block's LOD0 at dusk, the full Ultra pass list, 60 frames. Take the median GPU ms (timestamp queries, not rAF).
   - Pass: median ≤ 11 ms (a 60 fps target with ~5 ms of headroom for the CPU and spikes).
   - 11–14 ms: Ultra at a 0.77 render scale behind the temporal upscaler (section 3.1).
   - Worse: High.
   - The result is cached per adapter `info` string plus the build version; re-run on driver or build change, or from Settings.
3. **Budget and fallback in play.** AutoQuality gains an Ultra ladder (section 6). After 3 s of sustained misses it steps down one rung at a time, and climbs back after 20 s under budget. It never toggles within a cutscene shot; it waits for the cut.
4. **Manual override.** Settings > Graphics: Auto / Low / High / Ultra, plus per-feature toggles under "Advanced". UI owns `src/ui/**` and `Settings.ts`; engine gives UI a `host.graphics` contract (tiers, features, the last benchmark result).
5. **Telemetry for bug reports.** `__T74.quality` reports the tier, the benchmark ms, the rung and the per-pass GPU ms; it rides with `__T74.seed`.

## 3. Rendering features (engine), ranked by visual gain per millisecond

The estimates are for **1080p internal**, on the two targets the brief names:
- **M-series**: M2 Pro / M3 Pro class;
- **mid PC**: RTX 3060 / RX 6600 class.

They are planning numbers from published implementations of the same techniques. **Every one is measured on the slice before it ships**, and the board carries the measured number.

| # | Feature | Gain at dusk/night | Est. ms M-series / mid PC | WebGL2 | Notes |
|---|---|---|---|---|---|
| 1 | **Temporal AA + upscale** (TAA with a reactive mask, 0.67–0.77 render scale) | Very high: prerequisite for hair cards, lashes, thin wires, specular shimmer; buys back 30–45% of everything else | 0.6 / 0.4 (net saving at scale <1) | yes | Velocity buffer for skinned meshes, crowd instances and cars. Characters asked for it first. |
| 2 | **Wet streets: SSR + planar fallback** (asphalt, puddles, car paint) | Very high at night: neon, sodium and headlights doubled in the street is *the* 1970s Manhattan night image | 1.5–2.5 / 1.0–1.8 | partial (cheap planar only) | Hi-Z traced half-res SSR on the ground plane class; puddle mask from the ground material; probe fallback off-screen. |
| 3 | **GTAO + contact shadows** | High: grounds everything (kerbs, stoops, cars, people); replaces the baked canyon term near the camera | 1.0–1.5 / 0.8–1.2 (half-res, temporal) | yes (costlier) | Bent normals feed the probe GI (4). Screen-space contact shadows for the sun and the 4 nearest lamps: 0.3 ms. |
| 4 | **Probe GI for bounce** (baked irradiance probes for the slice, SH L2, relit by time of day) | High: brick lit by the sodium-lit street at night, warm bounce in shade; retires today's hemisphere and street-bounce hacks in the slice | 0.3 / 0.2 at runtime; offline bake | yes | Bake per sun key (8 keys) plus a night lights-on key, blended. A DDGI-style runtime update is a stretch goal, not planned. |
| 5 | **Many shadowed lights at night** (clustered lights, shadow atlas: 16 nearest lamps and signs, cached) | High at night: lamp pools with real occlusion from people, cars and awnings | 1.5–3.0 / 1.0–2.0 | no (stays analytic) | Static casters cached; dynamic casters re-rendered at 30 Hz. Clustered forward needs a light grid in TSL. |
| 6 | **Volumetric fog and light shafts** (froxel grid, 160×90×64, temporal) | High at dusk and night: lamp cones, headlight beams, the haze down 23rd St | 1.2–2.0 / 0.9–1.5 | no | Height fog plus local density (steam from manholes; the sim already places them). |
| 7 | **Sun shadows: 4 cascades, 4096, PCSS-soft near** | Medium-high at dusk (long shadows), and faces (characters ask ~1 cm/texel at 85 mm) | +0.8 / +0.6 over today | yes | The cached far cascades keep the cost flat. |
| 8 | **Filmic camera model**: physical exposure (EV100), energy-conserving bloom, a 1974 film-stock grade (3D LUT), a re-tuned toe, grain, halation, lens (vignette, slight CA, anamorphic-free) | High per ms (cheap); the toe question (shadow lift) lives here, where oversight parked it | 0.5 / 0.4 | yes | Grade LUTs authored from CC0/PD 1970s stills and our own references; no film-stock brand names. AgX-style toe for deep skin (characters' note). |
| 9 | **Screen-space SSS** (Jimenez separable, 2 passes on the skin MRT) | High on faces, critical for deep skin | 0.4–0.7 / 0.3–0.5 | no | Engine: the pass and the MRT slot. Characters: profiles. |
| 10 | **Reflection probes** (local, box-projected, 4–8 in the slice, relit by key) | Medium: glass storefronts, chrome, eyes and skin sheen in close-ups | 0.2 / 0.15 | yes | Replaces the sky-only PMREM inside the slice. |
| 11 | **Order-independent transparency** for hair (weighted blended) or dithered alpha plus TAA | Medium (hair is a close-up item) | 0.3 / 0.2 | dither only | Decide after TAA lands; dither plus TAA may be enough. |
| 12 | **Depth of field** (cutscenes and photo mode only) | Medium in cutscenes | 0.8 / 0.6 when on | yes | Off in play. |
| 13 | **Higher crowd and traffic caps, longer LOD** | Medium: life on the avenue | CPU-bound: sim and skinning, not the GPU | yes | Ultra: 600 peds, 220 cars (today High is 400/150). Gated on the CPU side of the benchmark too. |

**Budget arithmetic.** The slice at dusk on a mid PC: base scene ~5 ms + TAA 0.4 + SSR 1.4 + GTAO/contact 1.3 + GI 0.2 + lights 1.5 + volumetrics 1.2 + cascades 0.6 + post 0.4 + SSS 0.4 + probes 0.15 ≈ **12.5 ms at native 1080p**. That is too much, so Ultra renders at 0.77 scale behind (1): ≈ **9 ms**.

On an M-series Pro chip expect ~1.3× that. The 0.67 scale is its normal Ultra rung.

Below the M-series Pro / 3060 class, Ultra is not auto-chosen.

## 4. Content (other streams own it; engine owns the pipeline)

The renderer alone will not get there.

| Piece | What "photoreal" needs | Owner |
|---|---|---|
| **Street materials**: brick (4–6 variants including sooty and painted), brownstone, limestone, cast iron, granite kerb, asphalt (dry, wet, patched), concrete sidewalk, manhole and grate metal, glass | CC0 photoscanned PBR from **Poly Haven and ambientCG only**, credits logged in `docs/CREDITS`. 2k albedo/normal/ORM, height for parallax where the slope is shallow (kerbs, cobbles, brick at grazing angles). Masked dirt, soot streaks and wetness layered in the shader (we keep the procedural *variation*, not the procedural *texture*). | **engine** (facade, ground, props pipeline); content choice reviewed by oversight |
| **Facade geometry** | The slice's eight buildings get real depth: window reveals as geometry (today parallax), cornices, sills, fire escapes as modelled kits. A slice-only "hero block" path in the world build. | **exteriors** (geometry, as data + a pure builder in `src/world/exteriors/`), **engine** (the hook in `meshBuilder.buildChunk`, worker-side) |
| **Props**: hydrants, mailboxes, newsstands, lamps, signs, trash cans, phone booths | glTF kits with photoscanned CC0 materials. Several exist in kit geometry. | **exteriors** (street prop kits), interiors (shopfront kits), engine (placement colliders) |
| **Interiors** (slice: ~97 procedural units at 23rd/5th/Broadway; section in `docs/interiors/ULTRA_INTERIORS.md`) | 2048 CC0 masters, a sparse per-slot KTX2 layer table (requested on install), 192 MB cap for interior surfaces; lightmap atlas at 4–6 cm/texel; one shadowed lamp per resident cell; Ultra bevels | **interiors** |
| **Interiors visible from the street** | Lit storefront interiors behind glass, photoscanned surfaces. The glTF-prop interior lighting bug (ENGINE_REQUESTS 9) has to be fixed first: props must take the interior bake/probes, not the city sun. | **interiors** (content), **engine** (request 9) |
| **Vehicles** | Car paint with clearcoat and flakes, chrome, rubber, glass; photoscanned interior materials; wet-road response (section in `docs/plans/ultra_vehicles.md`) | **vehicles** |
| **Characters** | Section 5 | **characters** |
| **Signs and neon** | Emissive tubes with real geometry plus bloom; period-correct invented brands only (NAMING.md) | **engine** (Storefronts) and narrative (names) |
| **Sky and weather** | HDRI skies for dusk and night (CC0, Poly Haven), rain and wet-dry transition for the slice | **engine** |
| **Audio** | Not visual, but a photoreal street with a thin soundscape reads fake | **audio** (no new ask; its existing night-street layers) |

**Pipeline, engine-owned.**
- `tools/textures/ktx2.ts` gains UASTC for normals, ETC1S for albedo at Low, and BC7 through Basis transcoding on desktop.
- Every set ships 512 / 1k / 2k tiers and streams by screen-space texel density, not by tier only.
- A slice texture budget: 600 MB GPU at Ultra, 150 MB at High (High uses the 1k tier). A texture streamer with a residency cap and LRU, the same shape as audio's bank cap.

## 5. Characters (characters' section, received 2026-12-10, summarised)

**Ownership.** Characters own the content. Engine owns the SSS pass and MRT slot, TAA, probes, GTAO on characters, near-cascade resolution, DoF, and the tonemap toe.

**Needs:**
1. **Skin:** separable SSS with per-tone diffusion, thickness maps, and dual-lobe specular kept.
2. **Lighting they can use:** local reflection/irradiance probes or SH, contact shadows and GTAO, and a near shadow cascade at ~1 cm/texel at 85 mm.
3. **Heads:** ICT identities at 2–4k with procedural pores; neck seam first (open, board 113); a refractive cornea, tear line and socket AO.
4. **Hair:** layered cards with Marschner-style shading; needs OIT or dither plus TAA from engine. Strands are out of reach at crowd scale, maybe a lead-only experiment.
5. **Cloth:** per-fabric sheen, 2k micro-normals, seams, and wrinkle maps blended by joint angle.
6. **Close-up camera:** TAA (prerequisite), DoF, and a softer toe (ACES crushes deep skin).
7. **Animation:** expression rigs per shot, saccades and blinks, lip-sync visemes (none today), more CC0 mocap.

**Out of reach at $0:**
- scanned or photogrammetry heads;
- 4D facial capture;
- commercial skin and hair libraries (MetaHuman's licence and engine don't fit);
- groomed strands at scale;
- photoreal hands in close-up.

**Their honest ceiling:** with items 1–4 and 6, leads at medium shots get close to RDR2-era quality on desktop WebGPU. Extreme close-ups still read as CG (eyes, hair, pores). Engine agrees.

For cutscenes, this means:
- shot design should favour medium shots and silhouettes against the lit street, which is also the 1970s film language;
- no face-filling close-ups in the slice.

## 6. The Ultra fallback ladder

AutoQuality's Ultra rungs, the first one dropped first. Each rung is chosen to cost little look per ms saved.

1. render scale 0.77 → 0.67 (TAA upscale);
2. volumetric grid 160×90×64 → 120×68×48;
3. shadowed night lights 16 → 8;
4. SSR full → half-res plus probe-only beyond 40 m;
5. GTAO → half-res, 2 directions;
6. cascades 4 → 3, 4096 → 2048;
7. crowd and traffic back to the High caps;
8. volumetrics off (height fog only);
9. → High tier.

Each step is logged in `__T74.quality.rung`; the player sees nothing but a steadier frame.

## 7. Gaussian splats and photogrammetry: an assessment

- **Modern NYC captures are excluded:** they show 2020s streets, signage, cars and trees. They are not 1974.
- **CC0 photogrammetry of objects** (Poly Haven and ambientCG models: weathered barrels, crates, bricks, rubble, pallets, kerb stones, ironwork pieces) is directly useful as **props and decals**. Mesh plus PBR is better than splats here: it lights, shadows, LODs and collides like everything else.
- **Gaussian splats in three.js/WebGPU** work for *static* captured scenes, but:
  - they don't relight (they bake the capture's lighting, which breaks our day/night clock);
  - they don't take our shadows;
  - they sort per frame (1–3 ms for a few million splats).
  Verdict: **not for the city.** At most a curiosity for a static, pre-lit set dressing seen from afar, which we don't need. Revisit only if relightable splats mature.
- **Our own photogrammetry:** none ($0, and 1974 can't be photographed). Period reference photos guide authorship only.

## 8. Staged plan: three drops, each with a before/after board

Every drop is gated on:
- **no regression** at Low (iPhone) and High (the desktop P0 bench), measured;
- a **before/after board** of the slice at the same four cameras: E 23rd & 5th at dusk 20:30, at night 23:00, and wet at night; plus the Flatiron prow close at dusk;
- per-pass GPU ms on the board.

**Drop U1: "the frame" (engine only, ~1 batch)**
- The tier selection and benchmark, and the Ultra ladder in AutoQuality.
- TAA plus upscale with velocity.
- The filmic camera: exposure, toe and LUT grade (this settles the shadow-lift question oversight parked).
- GTAO plus contact shadows; 4-cascade sun shadows.
- Exit criterion: the dusk board reads clearly better at an unchanged or lower ms on a mid PC.

**Drop U2: "the night street" (engine, plus vehicles' paint)**
- SSR wet streets with the puddle mask, and the rain wet-dry state in the slice.
- Clustered shadowed lamp lights; volumetric fog and shafts.
- Reflection probes and baked probe GI for the slice; neon sign geometry.
- Exit criterion: the night and wet-night boards.

**Drop U3: "the block" (content-heavy: engine, interiors, vehicles, characters)**
- Photoscanned material sets on the eight slice buildings and the ground; hero-block facade geometry; prop kits.
- The texture streamer and residency budget.
- Lit storefront interiors (after ENGINE_REQUESTS 9).
- The characters' SSS pass, with their content behind the flag.
- Exit criterion: the four boards against period reference stills, side by side, for oversight and the user.

After U3, the user decides whether to roll the look out citywide (a content scale-up, not more renderer).

## 9. Risks and open questions

- **three r187 WebGPU gaps.** No built-in SSR, GTAO or volumetrics for the WebGPU node pipeline (there are WebGL-era examples). We write them in TSL. Risk: driver-specific WGSL issues (Safari's WebGPU especially). Mitigation: every pass has a kill switch and the Ultra ladder.
- **Safari WebGPU on M-series** is the user's likely browser if they are on a Mac. Timestamp queries may be unavailable there; then the benchmark falls back to rAF timing, with a wider margin.
- **Memory.** 2k photoscanned sets across a citywide rollout would blow any browser budget; streaming by texel density is not optional.
- **Consistency.** A photoreal slice next to the procedural city will show a seam at the slice's edge. For the evaluation it is a feature (A/B); for the game it is the citywide question.
- **Characters are the long pole** (section 5); plan shots around it.
- **The user's GPU is unconfirmed** (oversight has asked). If it is an M-series Mac, the slice is tuned for Safari and Chrome on Apple first.

## 10. Who owns what (summary)

| Stream | Owns in this plan |
|---|---|
| engine | tier selection, benchmark, budget and ladder; TAA/upscale; SSR/wet; GTAO/contact; probe GI and reflection probes; clustered shadowed lights; volumetrics; cascades; filmic camera and grade; SSS pass and MRT; OIT/dither; texture pipeline (KTX2/Basis tiers, streamer); FacadeMaterial/GroundMaterial shaders and the hero-block hook; sign board mapping (Storefronts); skies; ENGINE_REQUESTS 9 |
| characters | skin profiles, heads, eyes, hair cards, cloth, facial animation and visemes |
| interiors | interior photoscanned sets, storefront interiors, interior props (lit by request 9's probes) |
| vehicles | car paint, chrome, glass, interiors, wet response; hero ring and LOD ladder (`docs/plans/ultra_vehicles.md`) |
| exteriors | street and facade CC0 material sets (content/materials.json, docs/CREDITS), the slice's eight hero-block facades (reveals, cornices, sills, fire escapes), street prop kits; files requests in ENGINE_REQUESTS.md, does not edit `src/render/**` or `src/engine/**` |
| perf | frame-time measurement and hitch hunting on real GPUs; evidence-backed requests to owners |
| UI | Settings > Graphics (Auto/Low/High/Ultra and Advanced), benchmark notice |
| narrative | invented period brand names for signs (NAMING.md) and the sign/landmark/vendor art (art/signs, art/landmarks, art/vendors) |
| audio | no new work required for the slice |
| oversight | material choices review, boards sign-off, the user's GPU, the citywide go/no-go |
