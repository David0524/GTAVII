# Cached city shadows: design note for engine's review

Status: DESIGN. No code until engine has reviewed it and 9.4 has landed (agreed 2026-12-23). Author: baked lighting.
Goal (oversight): static city shadows re-rendered only when the sun or camera has moved enough to matter; people, cars and
other moving things drawn on top every frame. Same picture, less work.

## What happens today

- `CachedCSM`: the near cascade is fitted to the view and re-renders **every caster, every frame**.
- The far cascades are squares round the camera. They re-render when the camera moves a quarter of their half-width, when the
  sun turns 0.15 degrees, or at the latest every 30 x index frames (so streamed-in chunks, doors and cars show up).
- The clock runs at 0.5 game minutes a second, so the sun turns 0.125 degrees a real second: 0.15 degrees is about **1.2 s**.
- PERF's software-rendered figures (x15 baseline, before 9.4): shadows off saves 38% of the frame on Medium and about 40% of the
  median frame on High. Not GPU times; the only figures we have.

## Fault to fix first: sunlight passes through hero buildings

`ExteriorHeroes.NO_CAST` lists `glass` and `shopglass`. Those panes are drawn opaque but cast nothing, so the sun enters one
front and leaves by the other: window-shaped sun patches on shaded pavement (186 Fifth, 15:00; every board to date). An offline
trace of the same scene gives that pavement no direct sun. Whatever we cache, the static casters have to be closed solids.

## Proposal

**1. Two kinds of caster.**
- *Static:* chunk buildings and props, hero buildings, lamp posts, street furniture, trees' proxies.
- *Moving:* the player, crowd, traffic, parked cars (they get stolen), animals, dropped items, doors.
- By layer: static casters also go on a new `STATIC_SHADOW_LAYER`, and the static cascades' cameras see only that one. Movers go on
  a `MOVING_SHADOW_LAYER`. A caster on neither is treated as moving, so a forgotten one costs time but never leaves a stale shadow.

**2. Closed, cheap static casters.** Hero buildings cast exteriors' `shadowProxy` (solid walls, cornice, mansard) in every
cascade. In the nearest cascade the detailed parts that show (fire escapes, awnings, blade signs) cast as well.
Open question, asked of exteriors: does the proxy close the back and roof, and cover the row fronts?

**3. Static cascades, cached, all of them.** The near one too, as a square round the camera. One re-renders when:
- the sun has turned enough to shift a shadow by about one of that cascade's texels (measured at a 20 m caster), instead of one
  fixed angle for all;
- the camera has moved a quarter of its half-width;
- something static changed: a chunk or hero installed, removed or switched LOD; a prop broken. An explicit `invalidate(box)`
  from World, ExteriorHeroes and StreetFurniture replaces the age-based refresh.
At most one static cascade per frame. Time skips, teleports and interior exits invalidate all, as now.

**4. One moving-caster map.** Fitted to the view out to about 40 m, every frame, movers only. Beyond that, movers keep casting
into the static far cascades at their refresh, as today.

**5. Combining them.** Two options; I'd measure both before choosing:
- *A. Two lookups:* light = min(static, moving) inside 40 m. Simple, both backends, one more shadow lookup per near pixel.
- *B. Copy then draw:* copy the cached near depth into the live map, then draw movers over it. No extra lookup, but a depth copy
  every frame, and both maps must share one projection.
I'd start with A.

## Risks

- **Stepping.** A near map that updates in steps shows shadow edges ticking along. One texel per step should hide it under the soft
  filter; if not, blend the old and new map over a few frames, or let the near cascade follow the sun more often.
- **Missed casters.** `buildBudget` leaves out casters whose shader isn't built. A cached map must not keep that hole: static
  cascades render outside the budgeted frame, or stay invalid until every static caster is built.
- **Swaying trees.** Static shadows of moving leaves. Near trees may have to count as movers; vegetation's proxies help.
- **Texture slots.** Option A adds one texture to every lit material. WebGPU's default is 16 per shader stage. To be counted
  before building; the bake already uses one.
- **Memory.** One more depth map: 16 MB at 2048 x 2048, 4 MB at 1024.

## Edits needed in engine's files

| file | edit |
|---|---|
| `CachedCSM.ts` | near cascade cached; per-cascade sun threshold; `invalidate(box)`; layers; the moving map |
| `Atmosphere.ts` | `enableShadows`: create the moving map |
| `warmup.ts` | `ShadowWarmer`: warm a caster in the maps of its own kind |
| `ExteriorHeroes.ts` | proxies as casters; layers; invalidate on install and removal |
| `World.ts`, `StreetFurniture.ts`, `StreetLights.ts`, vegetation | static layer; invalidate on change |

Behind `?shadowcache=1` until measured.

## Done when

- Same picture: fixed-camera A/B at noon, 15:00 and 19:30, still and while driving, with no difference beyond PERF's noise floor
  except the false sun patches, which must be gone.
- No missing or stale shadow after a chunk streams in, a time skip, a hero LOD switch, a broken prop, a stolen parked car.
- PERF's A/B on Medium and High: shadow-pass draws and triangles per frame, main-thread time and, on a real machine, GPU time.
  If it isn't clearly cheaper, we don't ship it.

## Questions for engine

1. Two lookups first (A), or do you prefer the depth copy (B)?
2. Should the proxy fix go in on its own, ahead of the cache? I'd say yes: it corrects the picture by itself.
3. Do parked cars count as moving from the start, or static until touched?
