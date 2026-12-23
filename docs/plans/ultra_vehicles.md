# Ultra tier: the vehicles section

This section is for engine's `docs/plans/ultra_tier.md` (§4 Content, the Vehicles row). It covers four things:

- what the Ultra car materials do;
- what a car costs in texture memory and triangles;
- the LOD ladder;
- how many hero-quality cars fit in the Madison Square slice (E 23rd St, from 5th Ave to Broadway).

Figures marked **measured** come from the vehicle test lot and docs/VEHICLES_PROGRESS.md. Figures marked **estimate**
are arithmetic, not a capture. This container has no GPU, so no frame time below is measured.

## 1. Ultra materials (`quality === 'ultra'` only; High, Medium and Low are unchanged)

All of this lives in `src/vehicles/gen/materials.ts`.

| Surface | Ultra adds | What High already has |
| --- | --- | --- |
| **Paint** | A layered finish. Orange peel moves into `clearcoatNormalNode` (8 mm peel plus finer spray texture), and the water beads sit on the lacquer. The base coat gets metallic flake facets: per-fleck normal tilt that glints under a point light, faded by 2.5 m. A dry dust film builds on up-facing panels with age and dirt; it greys the colour, dulls the clearcoat, and is washed off when wet. | Clearcoat, 2k flake map, a single-scale peel in the base normal, beads, sun-fade chalking, rust, cavity grime, road spray, edge wear, dent chips |
| **Chrome** | Measured chromium reflectance as the base colour (linear F0 0.549 / 0.556 / 0.554, not an sRGB grey), and buffing arcs in the roughness | Pitting, polish swirl, water spots, road film, rust freckles |
| **Glass** | Period green tint, and dried water-spot rings on dirty cars (hidden when wet) | Rain streaks, dirt film, belt-line grime, wiper arcs, crazing from the impact point |
| **Tyres** | Age bloom: a brown-grey antiozonant haze on the upper sidewall. Ozone crazing in the flex zone above the rim. | Tread, grooves, sipes, moulding rings, raised lettering, kerb scuffs, dust |
| **Headlamp lens** | A fake of refraction. The reflector facets ~25 mm behind the lens are sampled with view-direction parallax and bent by the prism slope, so the lens sparkles where they line up. A Fresnel term makes the rim mirror-like at grazing angles. | Block prisms in the normal, and a see-through lens over the reflector up close |

- **Textures:** CC0 only (ambientCG, logged in docs/licenses/ASSETS.md). Ultra adds no new texture files: everything
  above is procedural, from the same 2K packs.
- **Shader cost (estimate):** paint gains about 3 noise octaves and one extra bump (the clearcoat normal). That is
  roughly +15% ALU on the paint pass. It only matters on hero cars that fill the screen.

## 2. Memory per car

**Shared by every car** (measured, docs/VEHICLES_PROGRESS.md):

| Item | GPU |
| --- | --- |
| 3 KTX2 packs (rubber, leather, surface) at 2K | about 16 MiB |
| Flake map, R8 2048² with mips | about 5.3 MiB |
| Reflection panorama (prefiltered) | about 6 MiB |
| **Total** | **about 27 MiB, paid once** |

**Per model** (measured):

- Dial, meter and sidewall-lettering faces, and plates: 0.6–1.2 MB.
- Instances of one model share all of it.

**Per hero car** (measured):

- Cavity field (RG8 3D texture): 2–5 MB. It is built time-sliced in steps of 4 ms or less (0.4–0.7 s per model).
- An LRU keeps at most 6 fields, so the cap is about 30 MB.

**Geometry** (estimate from the triangle counts; position + normal + uv + slot index, 32-bit indices):

| LOD | Triangles | GPU |
| --- | --- | --- |
| Ultra hero | about 100k (93k body, wheels and glass + 7k cabin) | about 5 MB |
| LOD0 | 8–10k | about 0.5 MB |
| LOD1 | 1.5–2.7k | about 0.1 MB |

A dented car owns its geometry copy, because dents are written into the positions. An undented car shares its
model's copy.

**Budget for the slice (estimate):**

- 27 MiB shared;
- + 6 hero cars × (5 MB mesh + 4 MB cavity) = 54 MB;
- + about 20 models × 1 MB of faces;
- + LOD0/LOD1 meshes for about 20 models × 0.6 MB.

That totals **about 110 MB, under a fifth of the 600 MB Ultra slice budget**.

## 3. LOD ladder on Ultra

| Ring | Distance | Mesh | Materials |
| --- | --- | --- | --- |
| Hero | player + nearest 5 within 30 m (hysteresis 38 m) | Ultra hero, about 100k triangles | full Ultra set, cavity field |
| LOD0 | to 60 m | 8–10k triangles | full per-car set (paint, glass, chrome, tyre wear) |
| LOD1 | 60–180 m | 1.5–2.7k triangles | per-car paint; shared chrome, glass and tyre |
| LOD2 / traffic | beyond 180 m | 72-triangle box, instanced | `trafficSlotColor` flat colours |

- **The change asked of engine:** `HERO_RING.ultra` goes from 3 to 5 (the player's car is always added on top).
  That is one line in `src/vehicles/Vehicle.ts`, mine to change once engine agrees.
- **Hitch:** the hero swap is already built in a worker (about 240 ms at Ultra density). The cavity field is
  time-sliced, so a hero swap costs no frame hitch beyond the GPU upload.

## 4. How many hero cars fit the Madison Square slice

The slice is E 23rd St between 5th Ave and Broadway, the Flatiron frontage. A street-level view down 23rd shows
about 150–200 m of street.

**In view (estimate):**

| Group | Cars | Mesh |
| --- | --- | --- |
| Parked, both kerbs | 14–18 | |
| Moving traffic and turners off 5th / Broadway | 10–14 | |
| Within 60 m | about 12 | LOD0 or hero |
| Beyond 60 m | about 20 | LOD1 |

**Triangle cost:**

| Group | Triangles |
| --- | --- |
| 6 hero cars × 100k (a hero car is mostly in view, about 60% of its triangles after backface culling) | 600k submitted |
| 6 LOD0 × 9k | 54k |
| 20 LOD1 × 2.2k | 44k |
| **Vehicles total** | **about 0.7M triangles a frame** |

- On a desktop GPU (RTX 3060 class) that is comfortable. The real limit is draw calls, not triangles.

**Draw calls:**

- A car draws one call per material group in use: about 22–26 calls for a hero or LOD0 car, and 6–8 for LOD1.
- 12 near cars × 24 + 20 × 7 gives about **430 calls**.
- **The ask for engine:** batch LOD1 into the instanced traffic path (per-car colour as an instance attribute). That
  cuts the LOD1 share from about 140 calls to about 8. It would leave about 300 calls for vehicles at Ultra.

**Recommendation: 6 hero-quality cars (the player + 5).**

- That is enough that every car in a normal street-level frame within 30 m is hero quality.
- An 8-car ring costs +200k triangles, +18 MB and about +50 calls, for cars that are mostly hidden behind the
  near ones. It is not worth it until engine has occlusion culling.

## 5. Boards and status

- `shots/vehicles/ultra_vs_high_dusk_wet.jpg`: one 1974 sedan (the Bancroft), High against Ultra. It is lit at
  dusk under a sodium street lamp, wet, on the test lot.
- **Not yet done:** the same board in the real game at W 22nd. That waits for the engine's Ultra path (WebGPU
  backend); this container renders through the WebGL2 fallback on SwiftShader.
