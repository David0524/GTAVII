# Heap by owner: int3a-medium-soak30

Snapshot 498.1 MB reachable (ArrayBuffer backing stores 378.7 MB). Unattributed 402.7 MB.

## By stream (scene subtrees counted as "scene")

- scene: 41.9 MB
- characters: 17.5 MB
- engine: 14.5 MB
- audio: 6.6 MB
- sim: 6.0 MB
- interiors: 5.4 MB
- ui: 1.5 MB
- gameplay: 1.1 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 40 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 22.1 | 22.1 | scene · hairNear |
| 13.4 | 12.3 | scene · world/chunk# |
| 8.1 | 7.8 | engine · Physics (src/physics/Physics.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 5.4 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3.4 | 2.8 | scene · vehicle-traffic |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.8 | 2.6 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 2.7 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 1.7 | 0 | scene · (concatenated string) |
| 1.7 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.8 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
## Retainer paths to Object3D named *cell_stair* (1 live)

- Mesh"cell_stair" .[] <- Array .children <- Group"(concatenated string)" .[] <- Array .children <- Group"interiors" .[] <- Array .children <- Scene .scene <- Object .__T74 <- Window [JSGlobalObject] / http://localhost:42939 .global_object <- native .1 / V8PerContextData::context_ <- synthetic .[] <- synthetic .[]
