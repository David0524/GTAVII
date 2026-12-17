[0 s] nodes 3164152
[1 s] edges 10911821
[1 s] strings 606426
[1 s] retainers
[7 s] dominators
[7 s] owners
[7 s] unattributed buffers
# Heap by owner: hd-6d3a-1

Snapshot 384.9 MB reachable (ArrayBuffer backing stores 263.0 MB). Unattributed 284.3 MB.

## By stream (scene subtrees counted as "scene")

- scene: 57.9 MB
- engine: 13.0 MB
- characters: 8.7 MB
- audio: 7.1 MB
- interiors: 6.0 MB
- sim: 4.5 MB
- ui: 1.4 MB
- gameplay: 1.2 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 55.2 | 54.2 | scene · world/chunk# |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.7 | 6.4 | engine · Physics (src/physics/Physics.ts) |
| 6 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 1.7 | 1.1 | scene · vehicle-traffic |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.8 | sim · AgentGrid (src/sim/network.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.5 | 0 | scene · (concatenated string) |
| 0.4 | 0.4 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
## ArrayBuffers matching /./ by deep owner

- 65.4 MB ×3210  (three render cache / scene only)
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.scratchBuffer <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 56.5 MB ×940  World
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.windows <- Object.363 <- array.table <- Map.chunks <- World.world <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 45.2 MB ×266  closure scope .heroCache
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InterleavedBuffer.data <- InterleavedBufferAttribute.position <- Object.attributes <- BufferGeometry.geo <- Object.[] <- Array.doors <- Object.20 <- array.table <- Map.heroCache <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 27.3 MB ×1  closure scope .xA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.xA <- system / Context / scope @1189453.context <- closure.KinematicCharacterController <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 21.2 MB ×1500  closure scope .cache$3
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.lod2 <- Object.56 <- array.table <- Map.cache$3 <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 6.4 MB ×238  Physics
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.i <- Object.[] <- Array.pieces <- Object.44 <- array.table <- Map.chunks <- Physics.physics <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 6.0 MB ×172  AnimLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.pelvis <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 5.4 MB ×245  closure scope .idle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.array <- BufferAttribute.index <- BufferGeometry.geo <- Object.[] <- Array.doors <- Object.lod0 <- Object.5 <- array.table <- Set.idle <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 4.6 MB ×95  closure scope .holds
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.normal <- Object.attributes <- BufferGeometry.wheelL <- Object.lod0 <- Object.8 <- array.table <- Map.holds <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 3.6 MB ×138  InstancedBufferGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- InstancedBufferGeometry.geometry <- RenderObject.409 / part of key (LightsNode @1157657) -> value (RenderObject @2358293) pair in WeakMap (table @3539417) <- LightsNode.45 / part of key (Scene @1148685) -> value (LightsNode @1157657) pair in WeakMap (table @1155853) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 3.3 MB ×45  TextureSource
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.data <- TextureSource.source <- DataTexture.5 / part of key (InstancedMesh @1282733) -> value (DataTexture @1267535) pair in WeakMap (table @1383103) <- array.table <- WeakMap.texOf <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×2273  AcousticGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int32Array.sCellItems <- AcousticGeometry.geo <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.4 MB ×3  Int16Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int16Array.CROWD_INDEX <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.3 MB ×2  closure scope .field
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.cells <- Object.grid <- Object.field <- system / Context / scope @1189191.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.0 MB ×7  Storefronts
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.letters <- Storefronts.storefronts <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.9 MB ×12  BodyModel
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.98 <- array.table <- Map.blobs <- BodyModel.body <- CrowdRenderer.crowd <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×162  PlaneGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- PlaneGeometry.geometry <- RenderObject.88 / part of key (LightsNode @1157657) -> value (RenderObject @2166943) pair in WeakMap (table @2166825) <- LightsNode.45 / part of key (Scene @1148685) -> value (LightsNode @1157657) pair in WeakMap (table @1155853) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×24  AgentGrid
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int32Array.pv <- AgentGrid.obsGrid <- Object.core <- Simulation.sim <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.7 MB ×1  AssetBank
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.[] <- blink::HeapVectorBacking<cppgc::internal::BasicMember<blink::DOMTypedArray<float, v8::Float32Array, false>, cppgc::internal::StrongMemberTag, cppgc::internal::DijkstraWriteBarrierPolicy>>.[] <- AudioBuffer.[] <- Array.buffers <- Object.369 <- array.table <- Map.entries <- AssetBank.bank <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.7 MB ×88  closure scope .attribute
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.attribute <- system / Context / scope @1130165.context <- closure.onDispose <- Object.3144 / part of key (BufferAttribute @3566177) -> value (Object @3566195) pair in WeakMap (table @1155751) <- array.table <- WeakMap.data <- Attributes._attributes <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.7 MB ×6  closure scope .READY
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.uv <- Object.8 <- array.table <- Map.READY <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.7 MB ×73  Interiors
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.color <- Object.mesh <- Object.[] <- Array.doors <- Object.built <- Object.17 <- array.table <- Map.live <- Interiors.interiors <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×1  KTX2Loader
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.transcoderBinary <- KTX2Loader.reactions_or_result <- Promise.loaderP <- system / Context / scope @1189191.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×12  Float64Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float64Array.VDT <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×60  Vehicle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.8 <- array.table <- Map.extra <- Object.dentGeo <- Vehicle.12 <- array.table <- Map.OWNER <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×4  Dispatch
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.[] <- blink::HeapVectorBacking<cppgc::internal::BasicMember<blink::DOMTypedArray<float, v8::Float32Array, false>, cppgc::internal::StrongMemberTag, cppgc::internal::DijkstraWriteBarrierPolicy>>.[] <- AudioBuffer.alertTone <- Dispatch.dispatch <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.4 MB ×2  EngineGrains
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.data <- Object.reactions_or_result <- Promise.6 <- array.table <- Map.cache <- EngineGrains.engineGrains <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.3 MB ×4  closure scope .geometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- InterleavedBuffer.data <- InterleavedBufferAttribute.position <- Object.attributes <- BufferGeometry.geometry <- system / Context / scope @1142813.context <- closure.onDispose <- Object.312 / part of key (BufferGeometry @3517301) -> value (Object @4394071) pair in WeakMap (table @1155737) <- array.table <- WeakMap.data <- Geometries._geometries <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.3 MB ×2  Lawns
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.mask <- Object.[] <- Array.areas <- Lawns.lawns <- TreeField.trees <- Parks.parks <- system / Context / scope @992997.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.3 MB ×1  closure scope .wStamp
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.wStamp <- system / Context / scope @962599.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:41853.global_object <- system / NativeContext / http://localhost:41853.17 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
