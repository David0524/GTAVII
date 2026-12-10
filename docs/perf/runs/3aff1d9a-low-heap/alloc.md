# Allocations (sampled, incl. collected): 3aff1d9a-low-heap

Total sampled 2775.4 MB from the first play phase to the end of the route.

## By nearest src/ frame

- 745.4 MB  cross @ src/mission/places.ts:72
- 256.9 MB  render @ src/render/PostFX.ts:203
- 189.8 MB  (anon) @ src/physics/Physics.ts:138
- 178.9 MB  update @ src/physics/Physics.ts:57
- 116.6 MB  walk @ src/sim/peds.ts:900
- 59.5 MB  lookAhead @ src/sim/traffic.ts:586
- 54.7 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 49.9 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 37.1 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 30.7 MB  nearestPark @ src/audio/world/ambience.ts:178
- 26.9 MB  stepVehicles @ src/sim/traffic.ts:1039
- 26.1 MB  step @ src/sim/index.ts:241
- 25.9 MB  nearestDoor @ src/gameplay/index.ts:408
- 24.5 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.0 MB  add @ src/sim/network.ts:137
- 19.9 MB  update @ src/interiors/runtime/Interiors.ts:121
- 15.6 MB  emitPiece @ src/characters/build/garments.ts:683
- 15.4 MB  update @ src/world/StreetFurniture.ts:180
- 15.1 MB  pos @ src/gameplay/index.ts:1129
- 14.5 MB  chainCoord @ src/characters/build/fields.ts:48
- 14.3 MB  stepPeds @ src/sim/peds.ts:773
- 13.1 MB  bandAt @ src/sim/peds.ts:64
- 12.6 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 12.6 MB  analyze @ src/audio/acoustics/canyon.ts:37
- 12.1 MB  tri @ src/vehicles/gen/builder.ts:336

## By allocating function

- 655.8 MB  cross @ src/mission/places.ts:72
- 143.9 MB  hypot
- 134.4 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 124.6 MB  (anon) @ src/physics/Physics.ts:138
- 110.3 MB  walk @ src/sim/peds.ts:900
- 79.2 MB  set
- 67.2 MB  next
- 48.6 MB  lookAhead @ src/sim/traffic.ts:586
- 38.4 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 38.0 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 37.0 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 25.5 MB  unmapRemovedColliders @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 24.5 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.9 MB  step @ src/sim/index.ts:241
- 23.9 MB  stepVehicles @ src/sim/traffic.ts:1039
