# Allocations (sampled, incl. collected): f0202f49-low-heap

Total sampled 1994.3 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 680.3 MB
- sim: 430.4 MB
- characters: 400.1 MB
- gameplay: 137.3 MB
- audio: 114.1 MB
- interiors: 106.4 MB
- vehicles: 94.5 MB
- ui: 30.3 MB
- (no src/ frame): 0.9 MB

## By nearest src/ frame

- 285.1 MB  render @ src/render/PostFX.ts:203
- 251.8 MB  strandTangents @ src/characters/render/meshes.ts:28
- 179.8 MB  update @ src/physics/Physics.ts:92
- 107.5 MB  compactPieces @ src/physics/Physics.ts:29
- 99.2 MB  walk @ src/sim/peds.ts:900
- 67.4 MB  lookAhead @ src/sim/traffic.ts:586
- 45.2 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 36.3 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 29.1 MB  stepVehicles @ src/sim/traffic.ts:1039
- 28.4 MB  nearestPark @ src/audio/world/ambience.ts:178
- 25.8 MB  step @ src/sim/index.ts:241
- 23.5 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 20.7 MB  nearestDoor @ src/gameplay/index.ts:408
- 20.5 MB  add @ src/sim/network.ts:137
- 19.9 MB  update @ src/interiors/runtime/Interiors.ts:124
- 19.3 MB  step @ src/vehicles/physics.ts:143
- 16.9 MB  update @ src/world/StreetFurniture.ts:180
- 12.4 MB  pos @ src/gameplay/index.ts:1129
- 12.3 MB  analyze @ src/audio/acoustics/canyon.ts:37
- 12.1 MB  pathObstructed @ src/sim/traffic.ts:436
- 12.1 MB  separatePeds @ src/sim/peds.ts:93
- 11.6 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 11.1 MB  (anon) @ src/world/Parks.ts:147
- 11.1 MB  rebuildOcc @ src/sim/traffic.ts:61
- 11.1 MB  vehicleContacts @ src/sim/traffic.ts:1187

## By allocating function

- 235.7 MB  strandTangents @ src/characters/render/meshes.ts:28
- 135.7 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 92.9 MB  walk @ src/sim/peds.ts:900
- 67.1 MB  hypot
- 63.2 MB  set
- 58.5 MB  lookAhead @ src/sim/traffic.ts:586
- 53.7 MB  compactPieces @ src/physics/Physics.ts:29
- 51.3 MB  next
- 36.3 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 34.5 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:562
- 25.9 MB  stepVehicles @ src/sim/traffic.ts:1039
- 24.9 MB  unmapRemovedColliders @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 24.4 MB  getDataFromNode @ node_modules/three/build/three.webgpu.js:14596
- 24.1 MB  mapNewSoftBodies @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 23.5 MB  snap @ src/gameplay/integration/simAdapter.ts:90
