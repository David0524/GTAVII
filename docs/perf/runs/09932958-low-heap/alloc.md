# Allocations (sampled, incl. collected): 09932958-low-heap

Total sampled 1782.3 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 696.1 MB
- sim: 446.3 MB
- vehicles: 207.4 MB
- gameplay: 157.3 MB
- characters: 94.0 MB
- audio: 74.6 MB
- interiors: 73.7 MB
- ui: 32.2 MB
- (no src/ frame): 0.7 MB

## By nearest src/ frame

- 243.6 MB  update @ src/physics/Physics.ts:92
- 229.2 MB  render @ src/render/PostFX.ts:206
- 112.8 MB  walk @ src/sim/peds.ts:928
- 111.2 MB  compactPieces @ src/physics/Physics.ts:29
- 70.4 MB  lookAhead @ src/sim/traffic.ts:587
- 48.4 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 33.6 MB  modal @ src/audio/synth/bake.ts:20
- 31.8 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 29.9 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 28.1 MB  stepVehicles @ src/sim/traffic.ts:1040
- 25.4 MB  stepPeds @ src/sim/peds.ts:800
- 25.0 MB  step @ src/sim/index.ts:244
- 23.8 MB  update @ src/interiors/runtime/Interiors.ts:126
- 19.4 MB  nearestDoor @ src/gameplay/index.ts:408
- 17.8 MB  update @ src/world/StreetFurniture.ts:180
- 14.5 MB  portalRect @ src/interiors/runtime/Interiors.ts:653
- 14.0 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 13.2 MB  rebuildOcc @ src/sim/traffic.ts:62
- 13.1 MB  separatePeds @ src/sim/peds.ts:93
- 12.8 MB  pos @ src/gameplay/index.ts:1129
- 12.8 MB  update @ src/gameplay/health/Health.ts:150
- 12.7 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 12.5 MB  placeOnEdge @ src/sim/peds.ts:28
- 12.2 MB  bandAt @ src/sim/peds.ts:64
- 12.2 MB  make @ src/vehicles/gen/builder.ts:386

## By allocating function

- 180.4 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 105.8 MB  walk @ src/sim/peds.ts:928
- 64.9 MB  lookAhead @ src/sim/traffic.ts:587
- 63.7 MB  set
- 56.8 MB  compactPieces @ src/physics/Physics.ts:29
- 44.9 MB  next
- 39.8 MB  hypot
- 36.4 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 32.8 MB  unmapRemovedColliders @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 31.6 MB  mapNewSoftBodies @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 31.6 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 30.7 MB  modal @ src/audio/synth/bake.ts:20
- 29.9 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 25.9 MB  stepVehicles @ src/sim/traffic.ts:1040
- 25.1 MB  stepPeds @ src/sim/peds.ts:800
