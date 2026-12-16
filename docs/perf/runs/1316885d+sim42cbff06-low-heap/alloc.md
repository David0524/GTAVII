# Allocations (sampled, incl. collected): wtsim3-low-heap

Total sampled 887.0 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 251.9 MB
- vehicles: 159.0 MB
- sim: 116.2 MB
- gameplay: 116.1 MB
- audio: 93.3 MB
- characters: 66.5 MB
- interiors: 57.5 MB
- ui: 25.6 MB
- (no src/ frame): 1.0 MB

## By nearest src/ frame

- 156.3 MB  render @ src/render/PostFX.ts:223
- 35.9 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 23.4 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 22.1 MB  nearestPark @ src/audio/world/ambience.ts:178
- 21.1 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 19.6 MB  walk @ src/sim/peds.ts:1206
- 15.8 MB  nearestDoor @ src/gameplay/index.ts:408
- 15.5 MB  update @ src/interiors/runtime/Interiors.ts:135
- 12.2 MB  airUpdate @ src/audio/world/roomTone.ts:80
- 11.9 MB  step @ src/vehicles/physics.ts:143
- 11.4 MB  update @ src/world/StreetFurniture.ts:180
- 11.0 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 10.5 MB  shadowBake @ src/vehicles/lighting.ts:21
- 10.1 MB  portalRect @ src/interiors/runtime/Interiors.ts:677
- 9.7 MB  distToStreet @ src/ui/map/grid.ts:146
- 9.6 MB  analyze @ src/audio/acoustics/canyon.ts:37
- 9.4 MB  stepVehicle @ src/sim/traffic.ts:1120
- 9.2 MB  (anon) @ src/world/Parks.ts:167
- 8.5 MB  draw @ src/vehicles/traffic.ts:267
- 8.2 MB  vnoise @ src/vehicles/gen/morphs.ts:13
- 8.1 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 7.8 MB  update @ src/gameplay/health/Health.ts:150
- 7.8 MB  streetAt @ src/ui/map/grid.ts:159
- 7.4 MB  toShell @ src/world/World.ts:408
- 7.4 MB  pos @ src/gameplay/index.ts:1129

## By allocating function

- 41.8 MB  hypot
- 34.9 MB  next
- 28.3 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 23.4 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 21.1 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 18.6 MB  walk @ src/sim/peds.ts:1206
- 17.1 MB  update @ node_modules/three/build/three.webgpu.js:6707
- 17.1 MB  push
- 15.6 MB  nearestPark @ src/audio/world/ambience.ts:178
- 12.6 MB  update @ src/interiors/runtime/Interiors.ts:135
- 12.2 MB  nearestDoor @ src/gameplay/index.ts:408
- 11.4 MB  update @ src/world/StreetFurniture.ts:180
- 10.9 MB  airUpdate @ src/audio/world/roomTone.ts:80
- 10.2 MB  getMaterialCacheKey @ node_modules/three/build/three.webgpu.js:5987
- 10.2 MB  values
