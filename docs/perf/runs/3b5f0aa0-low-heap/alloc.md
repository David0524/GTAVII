# Allocations (sampled, incl. collected): 3b5f0aa0-low-heap

Total sampled 2486.7 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 792.9 MB
- characters: 668.0 MB
- sim: 439.1 MB
- vehicles: 203.5 MB
- gameplay: 156.4 MB
- audio: 101.4 MB
- interiors: 100.0 MB
- ui: 24.1 MB
- (no src/ frame): 1.2 MB

## By nearest src/ frame

- 407.2 MB  strandTangents @ src/characters/render/meshes.ts:28
- 310.5 MB  render @ src/render/PostFX.ts:203
- 227.6 MB  compactPieces @ src/physics/Physics.ts:29
- 145.5 MB  update @ src/physics/Physics.ts:92
- 101.0 MB  walk @ src/sim/peds.ts:900
- 71.2 MB  lookAhead @ src/sim/traffic.ts:586
- 59.3 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 43.0 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 33.9 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 28.3 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 27.6 MB  nearestDoor @ src/gameplay/index.ts:408
- 26.1 MB  step @ src/sim/index.ts:241
- 25.1 MB  stepVehicles @ src/sim/traffic.ts:1039
- 24.4 MB  nearestPark @ src/audio/world/ambience.ts:178
- 23.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 22.2 MB  add @ src/sim/network.ts:137
- 18.8 MB  update @ src/interiors/runtime/Interiors.ts:121
- 15.5 MB  emitPiece @ src/characters/build/garments.ts:818
- 14.9 MB  update @ src/world/StreetFurniture.ts:180
- 14.5 MB  pos @ src/gameplay/index.ts:1129
- 13.8 MB  (anon) @ src/characters/build/shoes.ts:343
- 12.4 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 12.4 MB  chainCoord @ src/characters/build/fields.ts:48
- 12.4 MB  bandAt @ src/sim/peds.ts:64
- 12.3 MB  pathObstructed @ src/sim/traffic.ts:436

## By allocating function

- 378.3 MB  strandTangents @ src/characters/render/meshes.ts:28
- 126.0 MB  set
- 117.3 MB  compactPieces @ src/physics/Physics.ts:29
- 110.6 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 96.1 MB  walk @ src/sim/peds.ts:900
- 79.8 MB  hypot
- 75.8 MB  next
- 58.3 MB  lookAhead @ src/sim/traffic.ts:586
- 42.3 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 33.7 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 32.4 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 28.2 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 23.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.6 MB  values
- 22.8 MB  step @ src/sim/index.ts:241
