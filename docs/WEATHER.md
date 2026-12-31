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
- **Low and Medium.** No extra pass. The film mirrors the open sky along the street and dark fronts beside it, worked out from the street map
  (`skySheen`), and each lamp nearby draws its upright streak (`lampStreaks`, night only).
- **A dry street has no rain in its shader.** Two ground materials, swapped a few chunks a frame (`render/dryGround.ts`). The wet one is drawn once
  behind the title card. Check: `tools/weather/swap.ts`.
- **Low.** Walls, trunks and leaves darken by one uniform each; haze is per vertex; cloud shadow is one number for the block.
- **Shared values in a shader come first.** three writes a value again in every branch that asks for it. `V()` and `inOrder()` in GroundMaterial.ts
  put them all on top. `tools/weather/cost.ts <dist> <tier> <folder>` writes out what the materials really became.
- **34th Street sunset.** July 11 to 14, about 20:17 to 20:20, the sun stands at the west end of the street. Clear on all four evenings in the record.
- **Low sun.** From about 40 minutes before sunset the sun is up to four times stronger than the day's level curve gives (`lowSun` in skyModel.ts, `?lowsun=0`), and dry
  asphalt is a little smoother (`grazeGloss`), so there is a gold band down the street. HDR look only. Pictures: `shots/weather/low_sun.jpg`.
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

## What the weather does by itself

`src/world/climate.ts` plays the real summer of 1974 over New York, hour by hour, from NOAA's record (`summer1974.json`, 10 KB, made by
`tools/weather/climate.py`). It sets `worldClock.weather` and how hard it rains; the rest follows. The hour of a change is the record's, the minute is
ours (within 20); the deck closes at least 20 to 40 minutes before rain. Skies fade into each other (`HdriSky.ease`, about 25 s a picture), the deck over
some 40 s, cloud shadows in between. After a jump of the clock the streets are as wet as the six hours before left them (`wetAt`).
- **New game:** the opening's clear sky until 21:45, then the day's own. No rain in the first real hour.
- **Missions:** a running mission's `requires.weather` is an order (its first entry, if the day's own is not in the list); afterwards the day's comes back.
- **Anybody else** who sets `worldClock.weather` keeps it for three game hours.
- **The paper** prints `forecast(date)`.
- `?weather=` pins it as before, `?climate=0` switches it off. Dates outside June 15 to September 9 live through the story's summer again.
- Pictures on given dates, with the clock running or not: `tools/weather/summer.ts`.

## Street steam, haze and clouds
**Steam** (`src/render/Steam.ts`, list in `src/world/steamVents.ts`): Con Edison manholes and orange and white chimney stacks. One pass,
only while a vent is in view, marched through each plume at reduced size and stopped at the scene's depth, so it is soft where it meets
walls, cars and the road. Lit by the sun (none in a building's shadow: two physics rays a plume, 8 times a second), the sky, lamps, neon and headlights. More of it
when the air is cool or wet (`steamAmount`). By day a third thinner. The wind leans and tears it; a car driving through drags the low part along (traffic and the player's).
Add a vent to the list and picture and position follow; sound reads its own list for now. The wet street mirrors the sky photograph along
the true mirrored ray (`mirrorSky` in `src/render/WetReflections.ts`).

**Haze** (`src/render/haze.ts`, amounts in `src/world/air.ts`): replaces three's linear fog in every fogged material (`scene.fogNode`), exponential
with distance and thinner with height (1/e over 50 m, 0.3 of it stays aloft; no fall in rain). In the street 1.05e-4 per metre on an ordinary day, 1.35e-4 at
the rush hours (peaks 8:24 and 17:48), at most 2.5e-4 on the hottest days, 1.1e-4 just after rain with a knee-high mist over warm wet asphalt for the first
minutes, 3.8e-4 in the usual rain, 1.1e-3 in a cloudburst (sources: `docs/refs/weather.md`). Its mean colour and level are Atmosphere's
`scene.fog.color`; by the angle to the sun it runs from `away` to `toward`, two colours fitted to each sky photograph
(`tools/textures/skyRim.py`, in `sky/index.json`): at a clear sunset 2.3 times the mean and warm towards the sun, half of it and cooler away.
The sky's horizon band uses the same factor. Baked lighting has agreed: they own the mean colour, weather owns thickness, height and direction.
**Evening sky**: `duskSky()` in `src/world/skyModel.ts` sets how bright the sky stands on screen from a sun at 4.5 degrees to night; it only falls.
Glows made with `additiveLight()` lose light in the haze and add none.

**Clouds**: each dry day is clear, high thin cloud or broken cumulus by its date, so a reload shows the same sky. They are photographs
(`content/sky.json` sets `high` and `broken`; the game reads the copy in `public/textures/sky/index.json`, written by `tools/textures/hdri.py`). **Cloud shadows** (`src/render/cloudShade.ts`) are a pattern on the sun light's own colour:
no pass, no texture, everything the sun lights gets them. They do not match the photographed clouds one for one.

| parameter | effect |
|---|---|
| `?steam=0` | no steam pass and no stacks |
| `?air=0` | three's linear fog, as shipped |
| `?clouds=clear`, `high`, `broken` | fix the day's sky |
| `?cloudshade=0` | no cloud shadows |
| `?lampint=` | another street lamp strength (170 is agreed, engine sets it) |

## Storms, heat, dawn fog, wind
| what | when | where |
|---|---|---|
| **Thunderstorm** | rain on about two dates in five; `weather.intensity` goes to 1 | schedule `src/world/storm.ts`, picture `src/render/Lightning.ts`. A strike lights the street through the sun or moon light (real shadows), glows in the clouds, draws a bolt. At most three flashes a second; the "reduce flashing" setting makes each one slow dim glow without a bolt. Sound: `storm.listeners` gets every strike as it flashes; thunder is due `distance / 340` s later |
| **Hot day** | about three dates in ten in July and August | `src/render/Shimmer.ts`, in the post graph: the far road boils and mirrors the sky at very flat angles; the air is milkier |
| **Dawn fog** | about two mornings in five, gone by eight | in `src/render/haze.ts`, a layer in the nearest park of `FOG_PARKS` (`src/world/air.ts`) |
| **Wind** | each date has its own, more with rain | `src/world/gusts.ts` (`gustAt`), papers and flags in `src/world/Windblown.ts`: three draws. Wet paper sticks |

`?storm=1` (with rain), `?hot=0..1`, `?fog=0..1`, `?wind=0..1` pin them; `?wind=0` also takes papers and flags away. Tools: `strike.ts` holds a
strike, `wind.ts` finds the nearest flag and paper.

## Boards

    npx vite build --outDir <dist>
    npx tsx tools/weather/shots.ts <dist> <out> dry@18:00@clear,rain@18:00@rain,after@18:00@overcast@0.9
    npx tsx tools/weather/boot.ts <dist>      (does it start at all: before every push)
    npx tsx tools/weather/change.ts <dist> <out> [first | soaked | save | drive]
    python3 tools/weather/board.py <board.jpg> 3 <out>/dry="18:00 dry" <out>/rain="18:00 rain" <out>/after="18:00 after"

`--gpu` runs WebGPU and records refused pipelines in the .json. Frame times from this container mean nothing.

## Water on the road in three states (2026-12-31)
- `m.relief.hold` (GroundMaterial.ts) says how deep each hollow is, in meters: wheel ruts, gutter, wide sags, flags settled to one side, holes to the old block. `groundWater` (wetness.ts) lays a waterline into it: `y` standing water, `x` damp, `z` how much of the damp ground has a film that shines.
- The puddle's edge goes through the stones' height; far off it is their average. Depth clears the mirror. The mirror's strength grows in step with the mask (a curve there drew a flat ring round every puddle).
- The blur of the mirror (WetReflections `smear`) runs at half size and never reads a mip finer than the way between two taps, or lamps turn into beads at 1080 lines. Judge it at 1920x1080, not at 540 lines.
- Low and Medium have no mirror pass: no puddle rims there, only damp and the sky's sheen.
- July 4, 1974: the full moon stands at the end of the cross streets about 20:45 to 20:55 (W 42nd seen: 20:49, 20:52), then goes behind the houses.
