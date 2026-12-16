# Allocations (sampled, incl. collected): sim4-low-heap

Total sampled 1006.5 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 295.9 MB
- vehicles: 165.1 MB
- gameplay: 145.9 MB
- sim: 137.0 MB
- audio: 104.7 MB
- characters: 77.0 MB
- interiors: 52.5 MB
- ui: 27.4 MB
- (no src/ frame): 1.1 MB

## By nearest src/ frame

- 177.5 MB  render @ src/render/PostFX.ts:223
- 35.8 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 35.8 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 28.4 MB  nearestPark @ src/audio/world/ambience.ts:178
- 24.2 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.8 MB  nearestDoor @ src/gameplay/index.ts:408
- 18.8 MB  update @ src/interiors/runtime/Interiors.ts:135
- 14.6 MB  walk @ src/sim/peds.ts:1292
- 13.8 MB  vnoise @ src/vehicles/gen/morphs.ts:13
- 13.4 MB  update @ src/world/StreetFurniture.ts:180
- 11.6 MB  update @ src/gameplay/health/Health.ts:150
- 11.5 MB  pos @ src/gameplay/index.ts:1129
- 11.3 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 10.9 MB  analyze @ src/audio/acoustics/canyon.ts:37
- 9.9 MB  portalRect @ src/interiors/runtime/Interiors.ts:677
- 9.9 MB  distToStreet @ src/ui/map/grid.ts:146
- 9.7 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 9.4 MB  stepVehicle @ src/sim/traffic.ts:1124
- 9.4 MB  (anon) @ src/world/Parks.ts:167
- 9.3 MB  toShell @ src/world/World.ts:408
- 8.6 MB  update @ src/audio/vehicles/vehicles.ts:362
- 8.5 MB  draw @ src/vehicles/traffic.ts:267
- 8.5 MB  vert @ src/physics/Physics.ts:49
- 8.3 MB  streetAt @ src/ui/map/grid.ts:159
- 8.2 MB  damageMorphSteps @ src/vehicles/gen/morphs.ts:108

## By allocating function

- 44.5 MB  hypot
- 35.6 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 32.8 MB  next
- 28.0 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 24.2 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 21.7 MB  nearestPark @ src/audio/world/ambience.ts:178
- 19.8 MB  nearestDoor @ src/gameplay/index.ts:408
- 16.8 MB  update @ node_modules/three/build/three.webgpu.js:6707
- 14.3 MB  update @ src/interiors/runtime/Interiors.ts:135
- 14.3 MB  push
- 13.8 MB  vnoise @ src/vehicles/gen/morphs.ts:13
- 13.8 MB  walk @ src/sim/peds.ts:1292
- 13.4 MB  update @ src/world/StreetFurniture.ts:180
- 11.5 MB  values
- 11.4 MB  update @ src/gameplay/health/Health.ts:150
