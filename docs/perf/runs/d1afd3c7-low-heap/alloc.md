# Allocations (sampled, incl. collected): d1afd3c7-low-heap

Total sampled 1623.3 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 679.2 MB
- sim: 367.6 MB
- vehicles: 185.5 MB
- gameplay: 138.8 MB
- audio: 93.8 MB
- characters: 74.7 MB
- interiors: 57.9 MB
- ui: 25.1 MB
- (no src/ frame): 0.7 MB

## By nearest src/ frame

- 227.0 MB  compactPieces @ src/physics/Physics.ts:29
- 199.6 MB  render @ src/render/PostFX.ts:206
- 156.8 MB  update @ src/physics/Physics.ts:92
- 86.3 MB  walk @ src/sim/peds.ts:928
- 45.0 MB  lookAhead @ src/sim/traffic.ts:587
- 34.5 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 34.3 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 27.3 MB  nearestPark @ src/audio/world/ambience.ts:178
- 24.4 MB  step @ src/sim/index.ts:244
- 23.1 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 22.9 MB  nearestDoor @ src/gameplay/index.ts:408
- 21.6 MB  stepVehicles @ src/sim/traffic.ts:1040
- 21.5 MB  update @ src/interiors/runtime/Interiors.ts:126
- 19.9 MB  stepPeds @ src/sim/peds.ts:800
- 12.6 MB  update @ src/world/StreetFurniture.ts:180
- 11.8 MB  pos @ src/gameplay/index.ts:1129
- 11.7 MB  vnoise @ src/vehicles/gen/morphs.ts:13
- 11.1 MB  update @ src/gameplay/health/Health.ts:150
- 10.5 MB  make @ src/vehicles/gen/builder.ts:386
- 10.5 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 10.5 MB  damageMorphSteps @ src/vehicles/gen/morphs.ts:108
- 10.5 MB  distToStreet @ src/ui/map/grid.ts:146
- 10.4 MB  placeOnEdge @ src/sim/peds.ts:28
- 10.2 MB  vehicleContacts @ src/sim/traffic.ts:1188
- 10.1 MB  separatePeds @ src/sim/peds.ts:93

## By allocating function

- 121.0 MB  set
- 117.5 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 114.8 MB  compactPieces @ src/physics/Physics.ts:29
- 80.3 MB  walk @ src/sim/peds.ts:928
- 50.6 MB  hypot
- 45.4 MB  next
- 42.2 MB  lookAhead @ src/sim/traffic.ts:587
- 34.4 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 26.3 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 23.1 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 21.6 MB  unmapRemovedColliders @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 21.4 MB  step @ src/sim/index.ts:244
- 20.5 MB  mapNewSoftBodies @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 19.9 MB  stepVehicles @ src/sim/traffic.ts:1040
- 19.8 MB  stepPeds @ src/sim/peds.ts:800
