[1 s] nodes 5686323
[1 s] edges 22951197
[2 s] strings 1108139
[3 s] retainers
[16 s] dominators
[20 s] owners
[20 s] unattributed buffers
# Heap by owner: soak-gate-high

Snapshot 691.5 MB reachable (ArrayBuffer backing stores 461.8 MB). Unattributed 613.2 MB.

## By stream (scene subtrees counted as "scene")

- scene: 21.0 MB
- characters: 19.1 MB
- engine: 15.7 MB
- audio: 6.8 MB
- sim: 6.1 MB
- interiors: 5.5 MB
- ui: 1.5 MB
- gameplay: 1.4 MB
- vehicles: 0.6 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 9.3 | 9 | engine · Physics (src/physics/Physics.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 5.5 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 5.4 | 5 | scene · parks/vegetation |
| 4.4 | 4.3 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3.2 | 2.9 | scene · hairMH |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.8 | 2.2 | engine · World (src/world/World.ts) |
| 2.8 | 1 | scene · (concatenated string) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.1 | 2 | scene · garment.mh_delphine_dress |
| 1.9 | 1.6 | scene · vehicle-parked |
| 1.6 | 1.5 | scene · garment.mh_teddy_suit |
| 1.5 | 0.3 | scene · world/chunk# |
| 1.4 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 1.1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
## ArrayBuffers matching /./ by deep owner

- 103.3 MB ×793  closure scope .heroCache
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.position <- Object.attributes <- BufferGeometry.geo <- Object.[] <- Array.doors <- Object.33 <- array.table <- Map.heroCache <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 101.4 MB ×5285  (three render cache / scene only)
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.scratchBuffer <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 70.2 MB ×425  HeadLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.sw <- Object.reactions_or_result <- Promise.407 <- array.table <- Map.cache <- HeadLibrary.heads <- CrowdRenderer.crowd <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 38.7 MB ×613  InstancedBufferGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- InstancedBufferGeometry.geometry <- Mesh.[] <- Array.children <- Group"crowd".[] <- Array.children <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 33.6 MB ×1  closure scope .xA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.xA <- system / Context / scope @1492095.context <- closure.KinematicCharacterController <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 20.9 MB ×1325  closure scope .cache$3
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.wheelR <- Object.lod0 <- Object.83 <- array.table <- Map.cache$3 <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 11.4 MB ×47  TextureSource
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.data <- TextureSource.source <- DataTexture.48 / part of key (InstancedMesh @5490617) -> value (DataTexture @1628717) pair in WeakMap (table @9646485) <- InstancedMesh.object <- RenderObject.439 / part of key (LightsNode @1021439) -> value (RenderObject @3031605) pair in WeakMap (table @3031603) <- LightsNode.51 / part of key (Scene @1311929) -> value (LightsNode @1021439) pair in WeakMap (table @10867475) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 9.0 MB ×376  Physics
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.i <- Object.[] <- Array.pieces <- Object.197 <- array.table <- Map.chunks <- Physics.physics <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 8.3 MB ×306  closure scope .idle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- Float32BufferAttribute.uv <- Object.attributes <- BufferGeometry.lod2 <- Object.11 <- array.table <- Set.idle <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 7.2 MB ×41  closure scope .READY
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.sw <- Object.41 <- array.table <- Map.READY <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.5 MB ×31  BodyModel
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.183 <- array.table <- Map.blobs <- BodyModel.body <- CrowdRenderer.crowd <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.0 MB ×172  AnimLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.pelvis <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 5.3 MB ×13  closure scope .READY_DATA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.uv <- Object.45 <- array.table <- Map.READY_DATA <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 5.3 MB ×18  Bone"root"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- BufferGeometry.geometry <- SkinnedMesh.parent <- Bone"root".[] <- Array.bones <- Skeleton.skeleton <- SkinnedMesh"hairMH".reference <- ReferenceNode.[] <- Array.updateNodes <- NodeBuilderState._nodeBuilderState <- RenderObject.3674 / part of key (LightsNode @1021439) -> value (RenderObject @1910247) pair in WeakMap (table @10335299) <- LightsNode.51 / part of key (Scene @1311929) -> value (LightsNode @1021439) pair in WeakMap (table @10867475) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 3.3 MB ×16  ReferenceNode
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InterleavedBuffer.data <- InterleavedBufferAttribute.position <- Object.attributes <- BufferGeometry.geometry <- SkinnedMesh.reference <- ReferenceNode.[] <- Array.updateNodes <- NodeBuilderState._nodeBuilderState <- RenderObject.2424 / part of key (LightsNode @1021439) -> value (RenderObject @3414629) pair in WeakMap (table @7724327) <- LightsNode.51 / part of key (Scene @1311929) -> value (LightsNode @1021439) pair in WeakMap (table @10867475) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×2273  AcousticGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.ring <- Object.[] <- Array.buildings <- AcousticGeometry.geo <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×208  World
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.orig <- Object.plugs <- Object.486 <- array.table <- Map.chunks <- World.world <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×99  closure scope .holds
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.position <- Object.attributes <- BufferGeometry.body <- Object.lod0 <- Object.8 <- array.table <- Map.holds <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.4 MB ×335  closure scope .attribute
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- Float32BufferAttribute.attribute <- system / Context / scope @715675.context <- closure.onDispose <- Object.6353 / part of key (Float32BufferAttribute @1974741) -> value (Object @1975601) pair in WeakMap (table @10867411) <- array.table <- WeakMap.data <- Attributes._attributes <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.0 MB ×48  TreeKit
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.index <- Object.bark <- Object.mesh <- Object.47 <- array.table <- Map.geoms <- TreeKit.kit <- TreeField.trees <- Parks.parks <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.8 MB ×20  Float64Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float64Array.lastL <- VoiceManager.vm <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.7 MB ×111  MeshBasicNodeMaterial"veh-shared-caster"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- BufferGeometry.geometry <- RenderObject.32 / part of key (MeshBasicNodeMaterial @1966505) -> value (RenderObject @2266555) pair in WeakMap (table @5197427) <- MeshBasicNodeMaterial"veh-shared-caster".casterMat <- system / Context / scope @1108581.previous <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.4 MB ×3  Int16Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int16Array.rot <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.3 MB ×2  closure scope .field
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.cells <- Object.grid <- Object.field <- system / Context / scope @1483061.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.0 MB ×95  TreeField
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InstancedBufferAttribute.instanceMatrix <- InstancedMesh"(concatenated string)".[] <- Array.children <- Group"vegetation".root <- TreeField.trees <- Parks.parks <- system / Context / scope @1381581.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.0 MB ×7  Storefronts
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InstancedBufferAttribute.aLet <- Storefronts.storefronts <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 0.9 MB ×670  NodeUniformsGroup"render"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array._buffer <- NodeUniformsGroup"render".[] <- Array.bindings <- BindGroup"render".[] <- Array._bindings <- RenderObject.16 / part of key (LightsNode @1021439) -> value (RenderObject @1527623) pair in WeakMap (table @1989021) <- LightsNode.51 / part of key (Scene @1311929) -> value (LightsNode @1021439) pair in WeakMap (table @10867475) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×259  PlaneGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- PlaneGeometry.geometry <- RenderObject.1026 / part of key (LightsNode @1021439) -> value (RenderObject @3424519) pair in WeakMap (table @4101259) <- LightsNode.51 / part of key (Scene @1311929) -> value (LightsNode @1021439) pair in WeakMap (table @10867475) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×24  AgentGrid
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int32Array.cur <- AgentGrid.vGrid <- Object.core <- Simulation.sim <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 0.7 MB ×4065  NodeUniformsGroup"object"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array._buffer <- NodeUniformsGroup"object".[] <- Array.bindings <- BindGroup"object".[] <- Array._bindings <- RenderObject.16 / part of key (LightsNode @1021439) -> value (RenderObject @1527623) pair in WeakMap (table @1989021) <- LightsNode.51 / part of key (Scene @1311929) -> value (LightsNode @1021439) pair in WeakMap (table @10867475) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:40729.global_object <- system / NativeContext / http://localhost:40729.21 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
