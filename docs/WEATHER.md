# Rain and wet streets

Owner: weather. Code: `src/world/weather.ts` (state), `src/render/wetness.ts` (where the water lies), `src/render/WetReflections.ts`
(reflections), `src/render/RainShelter.ts` (what is covered), `src/world/Rain.ts` (drops and splashes).

## The state

`weather` in `src/world/weather.ts` is the only one: `rain` 0..1 and `wet` 0..1, both eased. `worldClock.weather` stays the switch
that missions, saves and the sim set. Sound, clothes, ground, reflections and rain all read `weather`. It is saved as the `weather`
section; a save from before it existed settles from its `world.weather`.

- Rain starts and stops in about 15 s. The street is wet after about 90 s and dry about 15 minutes of play after the rain ends.
- A clock jump (sleep, wait, a mission's start time) dries or soaks the street by the time that passed.

| Parameter | Does |
|---|---|
| `?wet=0` | nothing of this is drawn (sound and sim still know it rains) |
| `?weather=rain` | rain at 0.7 on a wet street from the first frame |
| `?wetness=0.8` | holds the wetness |
| `?rain=0.3` | how hard it rains |

`__T74.weather`, `.worldClock`, `.setTime`, `.wetMap`, `.rain` and `.shelter` are on the debug handle.

## How it draws

- **Ground.** One number for the city, compared with the ground's own relief: the gutters, the settled flags and the worn patches fill
  first and dry last. The distance to the kerb comes from a 256 m map built on the CPU from the street centrelines, in 0.7 ms slices,
  only while it is wet.
- **Reflections (High, Ultra).** The ground is level and is the only reflector, so there is no normal or roughness target. It writes how
  mirror-like it is into the scene pass's alpha: 1 is dry. Anything opaque drawn over it puts 1 back.
  **Anything additive must not touch alpha:** use `additiveLight()` (`src/render/additive.ts`), not `AdditiveBlending`, for light that
  lies on the street, or it dries the ground under it.
- **Low and Medium.** No extra pass: darker ground with a plain sky sheen.
- **Shelter.** The static city from straight above in 64 m tiles, 3 x 3 round the camera, two maps (all roofs for the drops, only what
  hangs below 9 m for the ground). A tile is drawn once and again only if the city under it changed; at most one tile and one map every
  6 frames.
- **Rain.** Three instanced draws while it rains (drops, splashes, drips); the drips alone go on while the street is soaked.
- **Outside the frame.** A reflected ray that leaves the screen is tested against the 20 nearest shops ahead (sign and lit window) and
  the 8 nearest lamps (`src/render/streetGlow.ts`), so neon and lamps above the frame still run down the road.

## Making other things wet

Read two uniforms from `src/render/wetness.ts`: `wetU.wet` (0..1, the street) and `wetU.rain` (0..1, falling now). Both are 0 with
`?wet=0`, so an effect built on them switches off with the rest. On the CPU: `weather` in `src/world/weather.ts`. Put the wet part
behind `If(wetU.wet.greaterThan(0.001), ...)` so dry costs one compare. `roofAt(xz)` in `src/render/RainShelter.ts` gives the height of
whatever is overhead: a point is out of the rain where `roofAt(p.xz) > p.y + 0.3`.

| Material | Colour x | Roughness | Where |
|---|---|---|---|
| Wool, cotton, denim | 0.5 to 0.6 | 0.95 to 0.7 | shoulders, hat, upper back first (normal.y > 0.3); the rest slowly |
| Leather, vinyl, raincoat, umbrella | 0.9 | to 0.15 | everywhere it faces up; beads |
| Hair | 0.6 | to 0.35 | top |
| Car paint, chrome, glass | 1 | unchanged | beads (small normal bumps) on level panels, streaks on sides; tires and lower sills 0.6 |
| Brick, brownstone | 0.55 to 0.65 | -0.15 | below ledges and near the ground; dry bands stay under cornices |
| Limestone, terracotta | 0.75, glazed 0.95 | -0.1, glazed to 0.2 | sills and ledge tops, runs under them |

Never tint, only darken. People and cars dry in a few minutes, not the street's fifteen: ease your own copy down faster.

## Boards

    npx vite build --outDir <dist>
    npx tsx tools/weather/shots.ts <dist> <out> dry@18:00@clear,rain@18:00@rain,after@18:00@overcast@0.9
    npx tsx tools/weather/boot.ts <dist>      (does it start at all: before every push)
    npx tsx tools/weather/change.ts <dist> <out> [first | soaked | save | drive]
    python3 tools/weather/board.py <board.jpg> 3 <out>/dry="18:00 dry" <out>/rain="18:00 rain" <out>/after="18:00 after"

`--gpu` runs WebGPU and records refused pipelines in the .json. Frame times from this container mean nothing.
