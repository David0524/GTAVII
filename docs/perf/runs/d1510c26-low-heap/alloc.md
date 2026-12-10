# Allocations (sampled, incl. collected): d1510c26-low-heap

Total sampled 2256.3 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 783.9 MB
- characters: 511.4 MB
- sim: 431.9 MB
- gameplay: 156.9 MB
- vehicles: 124.1 MB
- audio: 113.0 MB
- interiors: 108.0 MB
- ui: 26.1 MB
- (no src/ frame): 1.0 MB

## By nearest src/ frame

- 308.7 MB  render @ src/render/PostFX.ts:203
- 243.4 MB  strandTangents @ src/characters/render/meshes.ts:28
- 224.5 MB  compactPieces @ src/physics/Physics.ts:29
- 141.5 MB  update @ src/physics/Physics.ts:92
- 109.0 MB  walk @ src/sim/peds.ts:900
- 59.9 MB  lookAhead @ src/sim/traffic.ts:586
- 40.5 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 34.9 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 29.9 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 28.5 MB  nearestPark @ src/audio/world/ambience.ts:178
- 26.2 MB  nearestDoor @ src/gameplay/index.ts:408
- 25.8 MB  step @ src/sim/index.ts:241
- 25.0 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.7 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 21.7 MB  stepVehicles @ src/sim/traffic.ts:1039
- 21.7 MB  add @ src/sim/network.ts:137
- 20.2 MB  update @ src/interiors/runtime/Interiors.ts:121
- 18.3 MB  (anon) @ src/characters/build/shoes.ts:343
- 16.3 MB  emitPiece @ src/characters/build/garments.ts:818
- 15.3 MB  update @ src/world/StreetFurniture.ts:180
- 15.1 MB  pos @ src/gameplay/index.ts:1129
- 15.0 MB  pathObstructed @ src/sim/traffic.ts:436
- 14.9 MB  chainCoord @ src/characters/build/fields.ts:48
- 12.1 MB  bandAt @ src/sim/peds.ts:64
- 12.1 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119

## By allocating function

- 226.9 MB  strandTangents @ src/characters/render/meshes.ts:28
- 118.3 MB  set
- 118.3 MB  compactPieces @ src/physics/Physics.ts:29
- 106.0 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 102.9 MB  walk @ src/sim/peds.ts:900
- 71.1 MB  hypot
- 62.9 MB  next
- 50.5 MB  lookAhead @ src/sim/traffic.ts:586
- 34.8 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 31.4 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 29.9 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 26.6 MB  getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 25.0 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.3 MB  step @ src/sim/index.ts:241
- 21.7 MB  add @ src/sim/network.ts:137
