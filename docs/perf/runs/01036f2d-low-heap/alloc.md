# Allocations (sampled, incl. collected): 01036f2d-low-heap

Total sampled 1068.3 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 293.6 MB
- vehicles: 209.7 MB
- sim: 191.0 MB
- gameplay: 121.2 MB
- audio: 100.6 MB
- characters: 73.5 MB
- interiors: 49.0 MB
- ui: 29.5 MB
- (no src/ frame): 0.4 MB

## By nearest src/ frame

- 190.8 MB  render @ src/render/PostFX.ts:223
- 42.2 MB  walk @ src/sim/peds.ts:949
- 36.1 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 28.3 MB  nearestPark @ src/audio/world/ambience.ts:178
- 27.4 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 21.3 MB  step @ src/sim/index.ts:285
- 20.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 17.3 MB  update @ src/interiors/runtime/Interiors.ts:126
- 16.6 MB  nearestDoor @ src/gameplay/index.ts:408
- 14.7 MB  step @ src/vehicles/physics.ts:143
- 13.2 MB  stepVehicles @ src/sim/traffic.ts:1054
- 12.8 MB  make @ src/vehicles/gen/builder.ts:386
- 12.1 MB  update @ src/world/StreetFurniture.ts:180
- 10.9 MB  pos @ src/gameplay/index.ts:1129
- 10.4 MB  (anon) @ src/world/Parks.ts:167
- 10.3 MB  vnoise @ src/vehicles/gen/morphs.ts:13
- 9.8 MB  distToStreet @ src/ui/map/grid.ts:146
- 9.6 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 9.6 MB  analyze @ src/audio/acoustics/canyon.ts:37
- 9.0 MB  update @ src/gameplay/health/Health.ts:150
- 8.9 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 8.5 MB  tri @ src/vehicles/gen/builder.ts:339
- 8.4 MB  portalRect @ src/interiors/runtime/Interiors.ts:653
- 8.4 MB  airUpdate @ src/audio/world/roomTone.ts:80
- 8.4 MB  toShell @ src/world/World.ts:408

## By allocating function

- 44.3 MB  next
- 43.3 MB  hypot
- 38.9 MB  walk @ src/sim/peds.ts:949
- 28.4 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 27.0 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 22.0 MB  nearestPark @ src/audio/world/ambience.ts:178
- 20.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 19.9 MB  push
- 19.8 MB  step @ src/sim/index.ts:285
- 17.5 MB  update @ node_modules/three/build/three.webgpu.js:6707
- 13.8 MB  update @ src/interiors/runtime/Interiors.ts:126
- 13.1 MB  getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 12.9 MB  nearestDoor @ src/gameplay/index.ts:408
- 12.7 MB  values
- 12.5 MB  stepVehicles @ src/sim/traffic.ts:1054
