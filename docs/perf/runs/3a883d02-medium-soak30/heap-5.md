[1 s] nodes 4674862
[2 s] edges 18726157
[2 s] strings 866691
[3 s] retainers
[16 s] dominators
[18 s] owners
[19 s] unattributed buffers
# Heap by owner: 3a883d02-medium-soak30

Snapshot 641.0 MB reachable (ArrayBuffer backing stores 471.3 MB). Unattributed 519.4 MB.

## By stream (scene subtrees counted as "scene")

- scene: 60.4 MB
- characters: 16.6 MB
- engine: 14.8 MB
- audio: 11.8 MB
- interiors: 6.9 MB
- sim: 6.1 MB
- vehicles: 1.6 MB
- ui: 1.5 MB
- gameplay: 1.2 MB
- narrative: 0.0 MB

## Top 40 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 22.1 | 22.1 | scene · hairNear |
| 17.6 | 17.5 | scene · warmup/(concatenated string) |
| 8.3 | 7.2 | scene · world/chunk# |
| 8.1 | 7.8 | engine · Physics (src/physics/Physics.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.9 | 1.4 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 6 | 5.9 | audio · AssetBank (src/audio/assets/bank.ts) |
| 4.8 | 0 | scene · warmup/vehicle-warmup |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3.4 | 2.8 | scene · vehicle-traffic |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.8 | 2.7 | scene · (concatenated string)/cell_stair |
| 2.7 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 1.8 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.7 | 1.7 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 1.1 | 0 | vehicles · FadeLOD (src/vehicles/fadeLod.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
