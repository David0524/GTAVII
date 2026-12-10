# Allocations (sampled, incl. collected): 5067736e-low-heap

Total sampled 2304.2 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 750.2 MB
- characters: 521.5 MB
- sim: 445.0 MB
- vehicles: 206.0 MB
- gameplay: 149.1 MB
- audio: 110.8 MB
- interiors: 94.5 MB
- ui: 26.6 MB
- (no src/ frame): 0.6 MB

## By nearest src/ frame

- 259.4 MB  strandTangents @ src/characters/render/meshes.ts:28
- 249.2 MB  render @ src/render/PostFX.ts:203
- 231.0 MB  compactPieces @ src/physics/Physics.ts:29
- 163.8 MB  update @ src/physics/Physics.ts:92
- 108.3 MB  walk @ src/sim/peds.ts:900
- 67.4 MB  lookAhead @ src/sim/traffic.ts:586
- 58.5 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 46.7 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 33.3 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 30.3 MB  nearestPark @ src/audio/world/ambience.ts:178
- 26.3 MB  nearestDoor @ src/gameplay/index.ts:408
- 25.8 MB  step @ src/sim/index.ts:241
- 22.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 21.9 MB  add @ src/sim/network.ts:137
- 21.4 MB  stepVehicles @ src/sim/traffic.ts:1039
- 20.3 MB  (anon) @ src/characters/build/shoes.ts:343
- 19.3 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 18.7 MB  update @ src/interiors/runtime/Interiors.ts:124
- 16.5 MB  pos @ src/gameplay/index.ts:1129
- 15.9 MB  emitPiece @ src/characters/build/garments.ts:818
- 15.4 MB  update @ src/world/StreetFurniture.ts:180
- 14.2 MB  toGeometry @ src/characters/render/meshes.ts:5
- 13.5 MB  pathObstructed @ src/sim/traffic.ts:436
- 13.3 MB  chainCoord @ src/characters/build/fields.ts:48
- 12.8 MB  analyze @ src/audio/acoustics/canyon.ts:37

## By allocating function

- 242.4 MB  strandTangents @ src/characters/render/meshes.ts:28
- 127.1 MB  set
- 124.3 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 117.3 MB  compactPieces @ src/physics/Physics.ts:29
- 101.3 MB  walk @ src/sim/peds.ts:900
- 70.4 MB  hypot
- 66.3 MB  next
- 61.5 MB  lookAhead @ src/sim/traffic.ts:586
- 42.0 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 35.6 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 33.1 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 23.2 MB  push
- 22.7 MB  unmapRemovedColliders @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 22.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 22.4 MB  step @ src/sim/index.ts:241
