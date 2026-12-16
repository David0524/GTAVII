# Allocations (sampled, incl. collected): simb730-low-heap

Total sampled 1211.0 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 507.4 MB
- vehicles: 160.0 MB
- sim: 146.9 MB
- gameplay: 133.4 MB
- audio: 103.8 MB
- characters: 78.9 MB
- interiors: 55.8 MB
- ui: 23.9 MB
- (no src/ frame): 1.0 MB

## By nearest src/ frame

- 158.4 MB  update @ src/physics/Physics.ts:92
- 154.0 MB  render @ src/render/PostFX.ts:206
- 102.6 MB  compactPieces @ src/physics/Physics.ts:29
- 38.6 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 24.3 MB  nearestPark @ src/audio/world/ambience.ts:178
- 23.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 23.6 MB  walk @ src/sim/peds.ts:1141
- 21.8 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 19.8 MB  update @ src/interiors/runtime/Interiors.ts:126
- 19.7 MB  nearestDoor @ src/gameplay/index.ts:408
- 14.7 MB  shadowBake @ src/vehicles/lighting.ts:21
- 13.9 MB  step @ src/vehicles/physics.ts:143
- 13.7 MB  update @ src/world/StreetFurniture.ts:180
- 12.1 MB  analyze @ src/audio/acoustics/canyon.ts:37
- 12.0 MB  portalRect @ src/interiors/runtime/Interiors.ts:653
- 11.9 MB  airUpdate @ src/audio/world/roomTone.ts:80
- 11.8 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 11.1 MB  vehicleContacts @ src/sim/traffic.ts:1228
- 10.7 MB  stepVehicles @ src/sim/traffic.ts:1069
- 10.2 MB  (anon) @ src/world/Parks.ts:147
- 9.9 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 9.3 MB  pos @ src/gameplay/index.ts:1129
- 9.0 MB  update @ src/gameplay/health/Health.ts:150
- 8.6 MB  distToStreet @ src/ui/map/grid.ts:146
- 8.2 MB  bandAt @ src/sim/peds.ts:70

## By allocating function

- 118.2 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 58.7 MB  set
- 51.0 MB  compactPieces @ src/physics/Physics.ts:29
- 44.1 MB  hypot
- 34.6 MB  next
- 30.6 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:574
- 23.6 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 22.6 MB  unmapRemovedColliders @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 21.7 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 21.6 MB  walk @ src/sim/peds.ts:1141
- 20.6 MB  mapNewSoftBodies @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 18.6 MB  push
- 16.8 MB  nearestPark @ src/audio/world/ambience.ts:178
- 16.3 MB  update @ node_modules/three/build/three.webgpu.js:6707
- 15.8 MB  update @ src/interiors/runtime/Interiors.ts:126
