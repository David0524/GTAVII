# Weather and baked light: one branch for engine

`claude/weather-74` holds engine 654e2fa9, `claude/baked-light-74` at dc332c0f (with vegetation 83bb74aa and exteriors' fronts in it) and all
of weather. The five conflicts are solved on it. What it draws: `docs/WEATHER.md`.

## What was decided in the merge
- `src/main.ts`: both sides of the debug handle. `gi.sunShade = blockShade.value` goes in before `gi.update(renderer)`. Exposure: baked light's eye
  adaptation when it is on, else weather's own small one for cloud shadows, never both.
- `src/render/GroundMaterial.ts`: both sides' imports. Baked light's dry colours and `unlessBaked(...)` stay; wetness multiplies them, adds no diffuse.
- `src/render/PostFX.ts`: the glow's input leaves the scene's alpha out (it is the wet mask), then baked light's `daylook` line.
- `src/vegetation/Lawn.ts`, `TreeKit.ts`: baked light's side (vegetation's newest) plus weather's calls: `wetFloor`, `wetBark`, `wetLeaves`. When
  vegetation ships these itself, take vegetation's files whole.

## To know when merging further
- The scene pass's **alpha is the wet ground's mask**. Anything additive must go through `additiveLight()` (`src/render/additive.ts`); it also keeps
  glows from adding haze.
- `wetWall()` goes round the *finished* material in `ExteriorHeroes.material()`, after `buildExtMaterial`.
- The fog is `scene.fogNode` (`src/render/haze.ts`); `scene.fog.color` is Atmosphere's and still counts, `near` and `far` are only an approximation.
- The sun's colour goes through `sun.colorNode` (cloud shadows): keep driving `sun.color` and `sun.intensity`.
- The two cross-fade textures in `HdriSky` must never be the same object.

## For engine to do
- Street lamps: 170 is agreed by baked light, weather and oversight, and is what this branch has.
- Audio request 29, once audio's branch is in: `audio.setSteamVents(STEAM_VENTS, steamAmount)` next to `followWeather`.
- Sim (`claude/nice-sagan-2jh4m2` at 4de0c3f8): `setRain` and `setKerbBlocks` are already called here, as optional calls; they work once sim is in.
- The pictures use `?look=hdr&sun=1.5&daylook=1&adapt=2`; which of these become the default is engine's and baked light's decision.

## Not measured
GPU times (PERF has the list).
