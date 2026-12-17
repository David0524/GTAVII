[1 s] nodes 5807740
[1 s] edges 23020917
[2 s] strings 1060689
[3 s] retainers
[19 s] dominators
[20 s] owners
[20 s] unattributed buffers
# Heap by owner: soak-3a88-high

Snapshot 797.9 MB reachable (ArrayBuffer backing stores 597.5 MB). Unattributed 631.4 MB.

## By stream (scene subtrees counted as "scene")

- scene: 97.0 MB
- characters: 19.3 MB
- engine: 17.2 MB
- audio: 11.9 MB
- sim: 8.4 MB
- interiors: 6.9 MB
- vehicles: 2.0 MB
- ui: 1.5 MB
- gameplay: 1.4 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 22.1 | 22.1 | scene · hairNear |
| 22.1 | 22.1 | scene · (concatenated string)/hairNear |
| 19.8 | 19.5 | scene · (concatenated string)/cell_stair |
| 17.6 | 17.5 | scene · warmup/(concatenated string) |
| 10.3 | 10 | engine · Physics (src/physics/Physics.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.9 | 1.4 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 6.1 | 5.9 | audio · AssetBank (src/audio/assets/bank.ts) |
| 5.5 | 4.2 | scene · world/chunk# |
| 4.8 | 0 | scene · warmup/vehicle-warmup |
| 4.3 | 4.1 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 4.2 | 0 | sim · Simulation (src/sim/index.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 2.2 | engine · World (src/world/World.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.3 | 1.8 | scene · vehicle-traffic |
| 1.1 | 0 | vehicles · FadeLOD (src/vehicles/fadeLod.ts) |
## ArrayBuffers matching /./ by deep owner

- 139.4 MB ×5772  (three render cache / scene only)
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.scratchBuffer <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 118.0 MB ×693  CompressedTexture
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.[] <- Array.mipmaps <- CompressedTexture.color <- Object.reactions_or_result <- Promise.23 <- array.table <- Map.cache <- HeadLibrary.heads <- CrowdRenderer.crowd <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 44.4 MB ×68  TextureSource
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.data <- TextureSource.source <- DataTexture.map <- MeshBasicNodeMaterial.material <- RenderObject.755 / part of key (LightsNode @713231) -> value (RenderObject @3178739) pair in WeakMap (table @3200369) <- LightsNode.50 / part of key (Scene @726631) -> value (LightsNode @713231) pair in WeakMap (table @9153833) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 41.7 MB ×652  InstancedBufferGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- InstancedBufferGeometry.geometry <- Mesh.[] <- Array.children <- Group"crowd".[] <- Array.children <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 37.3 MB ×68  CompressedArrayTexture
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.[] <- Array.mipmaps <- CompressedArrayTexture._texture <- NodeSampledTexture"nodeUniform3".[] <- Array.bindings <- BindGroup"object".[] <- Array._bindings <- RenderObject.17 / part of key (MeshStandardNodeMaterial @724121) -> value (RenderObject @2319653) pair in WeakMap (table @2421573) <- MeshStandardNodeMaterial.buildingMat <- World.world <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 33.6 MB ×1  closure scope .xA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.xA <- system / Context / scope @1631559.context <- closure.KinematicCharacterController <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 22.1 MB ×3  closure scope .near
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InterleavedBuffer.data <- InterleavedBufferAttribute.position <- Object.attributes <- BufferGeometry.geometry <- SkinnedMesh"hairNear".near <- system / Context / scope @776393.context <- closure.onBeforeRender <- SkinnedMesh.object <- RenderObject.2425 / part of key (LightsNode @713231) -> value (RenderObject @2821039) pair in WeakMap (table @9139579) <- LightsNode.50 / part of key (Scene @726631) -> value (LightsNode @713231) pair in WeakMap (table @9153833) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 20.7 MB ×1464  closure scope .cache$3
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.wheelL <- Object.lod0 <- Object.104 <- array.table <- Map.cache$3 <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 17.5 MB ×205  HeadLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.idx <- Object.reactions_or_result <- Promise.92 <- array.table <- Map.cache <- HeadLibrary.heads <- CrowdRenderer.crowd <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 13.1 MB ×168  closure scope .built
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.position <- Object.mesh <- Object.[] <- Array.doors <- Object.built <- system / Context / scope @1186605.context <- closure.hold <- system / Context / scope @904055.context <- closure.onAfterRender <- Mesh"cell_stair".[] <- Array.children <- Group"(concatenated string)".parent <- Mesh"(concatenated string)".object <- RenderObject.1008 / part of key (LightsNode @713231) -> value (RenderObject @5020995) pair in WeakMap (table @5021025) <- LightsNode.50 / part of key (Scene @726631) -> value (LightsNode @713231) pair in WeakMap (table @9153833) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 12.0 MB ×510  closure scope .proxies
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.128 <- array.table <- Map.proxies <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 10.0 MB ×412  Physics
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.v <- Object.[] <- Array.pieces <- Object.77 <- array.table <- Map.chunks <- Physics.physics <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 9.5 MB ×199  Interiors
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.light <- Object.glass <- Object"shop".[] <- Array.cells <- Object.built <- Object.15 <- array.table <- Map.live <- Interiors.interiors <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 8.1 MB ×562  Vehicle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.geometry <- Mesh.steerMesh <- Vehicle.224 <- array.table <- Map.OWNER <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.9 MB ×26  closure scope .READY
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.sw <- Object.26 <- array.table <- Map.READY <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.6 MB ×315  World
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.hide <- Object.plugs <- Object.399 <- array.table <- Map.chunks <- World.world <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.5 MB ×31  BodyModel
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.basePos <- BodyModel.body <- CrowdRenderer.crowd <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 6.0 MB ×172  AnimLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.rot <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 5.9 MB ×32  AssetBank
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.[] <- blink::HeapVectorBacking<cppgc::internal::BasicMember<blink::DOMTypedArray<float, v8::Float32Array, false>, cppgc::internal::StrongMemberTag, cppgc::internal::DijkstraWriteBarrierPolicy>>.[] <- AudioBuffer.[] <- Array.buffers <- Object.531 <- array.table <- Map.entries <- AssetBank.bank <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 5.3 MB ×13  closure scope .READY_DATA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.uv <- Object.12 <- array.table <- Map.READY_DATA <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 4.9 MB ×168  closure scope .heroCache
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.normal <- Object.attributes <- BufferGeometry.wheelL <- Object.6 <- array.table <- Map.heroCache <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 4.5 MB ×40  closure scope .seen
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.array <- BufferAttribute.index <- BufferGeometry.geometry <- Mesh.735 <- array.table <- Map.seen <- system / Context / scope @5804511.context <- closure.reps <- Object.set <- Object.warm <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 3.6 MB ×60  closure scope .adjacency
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.tris <- Object.1 / part of key (BufferGeometry @728085) -> value (Object @8285083) pair in WeakMap (table @7146729) <- array.table <- WeakMap.adjacency <- system / Context / scope @585289.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 3.5 MB ×21  closure scope .owner
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.data <- Object.irradiance <- Object"stair".owner <- system / Context / scope @904055.context <- closure.onAfterRender <- Mesh"cell_stair".[] <- Array.children <- Group"(concatenated string)".parent <- Mesh"(concatenated string)".object <- RenderObject.901 / part of key (LightsNode @713231) -> value (RenderObject @4089597) pair in WeakMap (table @4090473) <- LightsNode.50 / part of key (Scene @726631) -> value (LightsNode @713231) pair in WeakMap (table @9153833) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×2274  AcousticGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.ring <- Object.[] <- Array.buildings <- AcousticGeometry.geo <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.7 MB ×23  Float64Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float64Array.MP <- system / Context / scope @1044769.context <- closure.onBeforeRender <- SkinnedMesh.object <- RenderObject.2737 / part of key (LightsNode @713231) -> value (RenderObject @2542173) pair in WeakMap (table @10308931) <- LightsNode.50 / part of key (Scene @726631) -> value (LightsNode @713231) pair in WeakMap (table @9153833) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.4 MB ×3  Int16Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int16Array.rot <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @728731.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.3 MB ×2  closure scope .field
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.lamps <- Object.grid <- Object.field <- system / Context / scope @920059.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 1.0 MB ×7  Storefronts
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.letters <- Storefronts.storefronts <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
- 0.9 MB ×879  NodeUniformsGroup"render"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array._buffer <- NodeUniformsGroup"render".[] <- Array.bindings <- BindGroup"render".[] <- Array._bindings <- RenderObject.22 / part of key (LightsNode @713231) -> value (RenderObject @1060491) pair in WeakMap (table @1060557) <- LightsNode.50 / part of key (Scene @726631) -> value (LightsNode @713231) pair in WeakMap (table @9153833) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:42157.global_object <- system / NativeContext / http://localhost:42157.10 / V8PerContextData::context_ <- synthetic.[] <- synthetic.[]
