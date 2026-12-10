# Allocations (sampled, incl. collected): 6dc224ab-low-heap2

Total sampled 5636.6 MB from the first play phase to the end of the route.

## By nearest src/ frame

- 2569.7 MB  slabs @ src/gameplay/core/boxworld.ts:57
- 769.8 MB  cross @ src/mission/places.ts:72
- 249.6 MB  render @ src/render/PostFX.ts:169
- 165.8 MB  update @ src/physics/Physics.ts:49
- 115.9 MB  ray @ src/gameplay/core/boxworld.ts:21
- 104.4 MB  walk @ src/sim/peds.ts:836
- 86.8 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 61.6 MB  lookAhead @ src/sim/traffic.ts:586
- 58.3 MB  pos @ src/gameplay/index.ts:1116
- 53.9 MB  aimTargets @ src/gameplay/index.ts:2834
- 47.3 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 40.9 MB  nearestDoor @ src/gameplay/index.ts:395
- 39.7 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 30.7 MB  snap @ src/gameplay/integration/simAdapter.ts:90
- 29.9 MB  nearestPark @ src/audio/world/ambience.ts:178
- 28.4 MB  stepVehicles @ src/sim/traffic.ts:1039
- 28.4 MB  tri @ src/vehicles/gen/builder.ts:336
- 26.3 MB  step @ src/sim/index.ts:241
- 23.9 MB  evaluate @ src/characters/body/BodyModel.ts:103
- 22.6 MB  update @ src/interiors/runtime/Interiors.ts:119
- 22.4 MB  yaw @ src/gameplay/index.ts:1116
- 20.7 MB  add @ src/sim/network.ts:137
- 19.9 MB  closestOnPoly @ src/mission/places.ts:128
- 18.2 MB  zoneDisplacement @ src/vehicles/gen/morphs.ts:25
- 17.6 MB  make @ src/vehicles/gen/builder.ts:385

## By allocating function

- 2569.7 MB  slabs @ src/gameplay/core/boxworld.ts:57
- 681.0 MB  cross @ src/mission/places.ts:72
- 159.3 MB  hypot
- 156.4 MB  __wbg_call_187d372bd5fdd4aa @ node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs:1
- 98.9 MB  walk @ src/sim/peds.ts:836
- 71.2 MB  next
- 62.5 MB  splitAtPlanes @ src/vehicles/gen/builder.ts:466
- 56.2 MB  pos @ src/gameplay/index.ts:1116
- 53.9 MB  lookAhead @ src/sim/traffic.ts:586
- 52.2 MB  aimTargets @ src/gameplay/index.ts:2834
- 42.8 MB  ray @ src/gameplay/core/boxworld.ts:21
- 39.6 MB  streamRank @ src/interiors/runtime/locate.ts:38
- 35.8 MB  setAgents @ src/characters/crowd/CrowdRenderer.ts:527
- 33.8 MB  push
- 31.4 MB  nearestDoor @ src/gameplay/index.ts:395
