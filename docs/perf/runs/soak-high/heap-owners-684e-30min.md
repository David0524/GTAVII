[1 s] nodes 5399582
[1 s] edges 19015783
[2 s] strings 960312
[2 s] retainers
[14 s] dominators
[17 s] owners
[18 s] unattributed buffers
# Heap by owner: soak-684e-high

Snapshot 1068.3 MB reachable (ArrayBuffer backing stores 871.6 MB). Unattributed 998.9 MB.

## By stream (scene subtrees counted as "scene")

- characters: 19.5 MB
- engine: 16.5 MB
- scene: 11.7 MB
- audio: 6.7 MB
- interiors: 5.4 MB
- sim: 5.2 MB
- ui: 1.5 MB
- gameplay: 1.5 MB
- vehicles: 0.5 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 10 | 9.7 | engine · Physics (src/physics/Physics.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 5.4 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.2 | 4.1 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3.6 | 3.2 | scene · hairMH |
| 3.1 | 1.2 | scene · (concatenated string) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.8 | 2.2 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.1 | 1.6 | scene · vehicle-traffic |
| 1.8 | 0.6 | scene · world/chunk# |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0.8 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.8 | sim · AgentGrid (src/sim/network.ts) |
| 0.7 | 0 | characters · SkinNodeMaterial (src/characters/render/skinLighting.ts) |
## ArrayBuffers matching /./ by deep owner

- 363.7 MB ×696  SkinNodeMaterial
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- BufferGeometry.geometry <- RenderObject.10 / part of key (SkinNodeMaterial @1560635) -> value (RenderObject @2073175) pair in WeakMap (table @2073173) <- SkinNodeMaterial.shared <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 134.1 MB ×4078  (three render cache / scene only)
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.scratchBuffer <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 71.0 MB ×533  closure scope .heroCache
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.position <- Object.attributes <- BufferGeometry.geo <- Object.[] <- Array.doors <- Object.23 <- array.table <- Map.heroCache <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 67.8 MB ×387  HeadLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.hair <- Object.reactions_or_result <- Promise.201 <- array.table <- Map.cache <- HeadLibrary.heads <- CrowdRenderer.crowd <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 39.6 MB ×624  InstancedBufferGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- InstancedBufferGeometry.geometry <- RenderObject.2131 / part of key (LightsNode @752313) -> value (RenderObject @5431791) pair in WeakMap (table @6054411) <- LightsNode.48 / part of key (Scene @752309) -> value (LightsNode @752313) pair in WeakMap (table @7750241) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 33.7 MB ×1  closure scope .xA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.xA <- system / Context / scope @1191075.context <- closure.KinematicCharacterController <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 22.8 MB ×134  WebGPURenderer
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.[] <- Array.vertexBuffers <- RenderObject.13805 <- array.table <- Set._renderObjects <- RenderObjects._objects <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 20.0 MB ×1556  closure scope .cache$3
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.bumperR <- Object.lod0 <- Object.98 <- array.table <- Map.cache$3 <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 11.3 MB ×186  HairNodeMaterial
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- BufferGeometry.geometry <- RenderObject.4 / part of key (HairNodeMaterial @1407935) -> value (RenderObject @2064079) pair in WeakMap (table @2064077) <- HairNodeMaterial.sharedHair <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 11.1 MB ×53  TextureSource
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.data <- TextureSource.source <- DataTexture.texture <- system / Context / scope @1140407.context <- closure.onDispose <- Object.320 / part of key (DataTexture @465513) -> value (Object @2060985) pair in WeakMap (table @2060007) <- array.table <- WeakMap.data <- Textures._textures <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 9.7 MB ×400  Physics
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.i <- Object.[] <- Array.pieces <- Object.68 <- array.table <- Map.chunks <- Physics.physics <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 9.5 MB ×116  Float64Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float64Array.MP <- system / Context / scope @2085449.context <- closure.onBeforeRender <- SkinnedMesh.object <- RenderObject.15067 <- array.table <- Set._renderObjects <- RenderObjects._objects <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 8.0 MB ×47  closure scope .READY
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.uv <- Object.86 <- array.table <- Map.READY <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 7.4 MB ×24  Bone"root"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.skinIndex <- Object.attributes <- BufferGeometry.geometry <- SkinnedMesh.parent <- Bone"root".[] <- Array.bones <- Skeleton.skeleton <- SkinnedMesh"garment.mh_teddy_suit".object <- RenderObject.1122 / part of key (LightsNode @752313) -> value (RenderObject @3877025) pair in WeakMap (table @3876999) <- LightsNode.48 / part of key (Scene @752309) -> value (LightsNode @752313) pair in WeakMap (table @7750241) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 7.3 MB ×168  closure scope .idle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.uv <- Object.attributes <- BufferGeometry.wheelL <- Object.lod0 <- Object.5 <- array.table <- Set.idle <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.5 MB ×31  BodyModel
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.basePos <- BodyModel.body <- CrowdRenderer.crowd <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.0 MB ×172  AnimLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.pelvis <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 5.3 MB ×13  closure scope .READY_DATA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.uv <- Object.12 <- array.table <- Map.READY_DATA <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 3.4 MB ×118  Interiors
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.position <- Object.opaque <- Object"lobby".[] <- Array.cells <- Object.built <- Object.6 <- array.table <- Map.live <- Interiors.interiors <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 3.0 MB ×243  World
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.windows <- Object.144 <- array.table <- Map.chunks <- World.world <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×56  TreeField
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InstancedBufferAttribute.iVar <- Object.[] <- Array.buckets <- TreeField.trees <- Parks.parks <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×2273  AcousticGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.ring <- Object.[] <- Array.buildings <- AcousticGeometry.geo <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.4 MB ×89  closure scope .holds
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.position <- Object.attributes <- BufferGeometry.geo <- Object.[] <- Array.doors <- Object.lod0 <- Object.5 <- array.table <- Map.holds <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.2 MB ×48  TreeKit
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.index <- Object.bark <- Object.mesh <- Object.41 <- array.table <- Map.geoms <- TreeKit.kit <- TreeField.trees <- Parks.parks <- system / Context / scope @1507543.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.0 MB ×15  closure scope .leadHeads
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.kind <- Object.12 <- array.table <- Map.leadHeads <- system / Context / scope @1841729.context <- closure.loader <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.7 MB ×242  closure scope .attribute
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.attribute <- system / Context / scope @1140641.context <- closure.onDispose <- Object.4834 / part of key (BufferAttribute @2222811) -> value (Object @10282409) pair in WeakMap (table @7750181) <- array.table <- WeakMap.data <- Attributes._attributes <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.5 MB ×4  closure scope .adjacency
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.tris <- Object.1 / part of key (BufferGeometry @3766467) -> value (Object @5218935) pair in WeakMap (table @9566929) <- array.table <- WeakMap.adjacency <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.4 MB ×3  Int16Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int16Array.CROWD_INDEX <- system / Context / scope @720225.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.3 MB ×2  closure scope .field
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.cells <- Object.grid <- Object.field <- system / Context / scope @1143789.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.0 MB ×7  Storefronts
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InstancedBufferAttribute.instanceMatrix <- InstancedMesh"storefrontSigns".mesh <- Storefronts.storefronts <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:45779.global_object <- system / NativeContext / http://localhost:45779.9 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
