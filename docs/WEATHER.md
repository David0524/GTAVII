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
- **Shelter.** The static city from straight above, twice at 384 x 384 (all roofs for the drops, only what hangs below 9 m for the ground), drawn again only after 16 m of walking or when a building streams in.
- **Rain.** Three instanced draws while it rains (drops, splashes, drips); the drips alone go on while the street is soaked.
- **Outside the frame.** A reflected ray that leaves the screen is tested against the 20 nearest shops ahead (sign and lit window) and
  the 8 nearest lamps (`src/render/streetGlow.ts`), so neon and lamps above the frame still run down the road.

## Boards

    npx vite build --outDir <dist>
    npx tsx tools/weather/shots.ts <dist> <out> dry@18:00@clear,rain@18:00@rain,after@18:00@overcast@0.9
    python3 tools/weather/board.py <board.jpg> 3 <out>/dry="18:00 dry" <out>/rain="18:00 rain" <out>/after="18:00 after"

`--gpu` runs WebGPU and records refused pipelines in the .json. Frame times from this container mean nothing.
