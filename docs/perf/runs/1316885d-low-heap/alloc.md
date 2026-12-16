# Allocations (sampled, incl. collected): wtveh-low-heap

Total sampled 929.9 MB from the first play phase to the end of the route.

## By stream (nearest src/ frame; src/mission counted as engine)

- engine: 278.4 MB
- sim: 167.8 MB
- vehicles: 162.7 MB
- gameplay: 142.0 MB
- characters: 75.3 MB
- interiors: 70.4 MB
- ui: 32.3 MB
- (no src/ frame): 0.8 MB
- audio: 0.2 MB

## By nearest src/ frame

- 166.8 MB  render @ src/render/PostFX.ts:223
- 38.1 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 28.1 MB  walk @ src/sim/peds.ts:1189
- 27.6 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 25.8 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 19.7 MB  update @ src/interiors/runtime/Interiors.ts:135
- 16.3 MB  nearestDoor @ src/gameplay/index.ts:408
- 14.6 MB  update @ src/world/StreetFurniture.ts:180
- 13.1 MB  step @ src/vehicles/physics.ts:143
- 13.0 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 12.0 MB  portalRect @ src/interiors/runtime/Interiors.ts:677
- 11.8 MB  streetAt @ src/ui/map/grid.ts:159
- 11.6 MB  (anon) @ src/world/Parks.ts:167
- 11.5 MB  pos @ src/gameplay/index.ts:1129
- 11.4 MB  stepVehicles @ src/sim/traffic.ts:1076
- 10.4 MB  shadowBake @ src/vehicles/lighting.ts:21
- 10.4 MB  draw @ src/vehicles/traffic.ts:267
- 9.6 MB  distToStreet @ src/ui/map/grid.ts:146
- 9.0 MB  vehicleContacts @ src/sim/traffic.ts:1235
- 8.9 MB  toShell @ src/world/World.ts:408
- 8.7 MB  normalizePose @ src/characters/anim/AnimLibrary.ts:119
- 8.1 MB  makeColliders @ src/interiors/runtime/Interiors.ts:540
- 8.0 MB  bandAt @ src/sim/peds.ts:70
- 8.0 MB  update @ src/gameplay/health/Health.ts:150
- 7.9 MB  lookAhead @ src/sim/traffic.ts:604

## By allocating function

- 36.6 MB  hypot
- 30.4 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:593
- 29.8 MB  next
- 27.6 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 25.8 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 25.7 MB  walk @ src/sim/peds.ts:1189
- 18.8 MB  update @ node_modules/three/build/three.webgpu.js:6707
- 14.9 MB  push
- 14.6 MB  update @ src/world/StreetFurniture.ts:180
- 14.4 MB  update @ src/interiors/runtime/Interiors.ts:135
- 12.3 MB  rebuild @ src/gameplay/combat/cover.ts:32
- 12.3 MB  nearestDoor @ src/gameplay/index.ts:408
- 10.8 MB  stepVehicles @ src/sim/traffic.ts:1076
- 10.8 MB  pos @ src/gameplay/index.ts:1129
- 10.1 MB  draw @ src/vehicles/traffic.ts:267
