[0 s] nodes 3237587
[1 s] edges 11237188
[1 s] strings 628403
[1 s] retainers
[6 s] dominators
[7 s] owners
[7 s] unattributed buffers
# Heap by owner: hd-6d3a-2

Snapshot 303.2 MB reachable (ArrayBuffer backing stores 179.5 MB). Unattributed 257.7 MB.

## By stream (scene subtrees counted as "scene")

- engine: 11.2 MB
- characters: 8.6 MB
- audio: 6.6 MB
- interiors: 5.7 MB
- scene: 5.6 MB
- sim: 4.4 MB
- ui: 1.5 MB
- gameplay: 1.1 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 5.7 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 5.2 | 5 | engine · Physics (src/physics/Physics.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.3 | 1.9 | engine · World (src/world/World.ts) |
| 1.9 | 1.3 | scene · vehicle-traffic |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0.1 | scene · world/chunk# |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 1 | 0.9 | scene · world/(concatenated string) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.8 | 0.8 | sim · AgentGrid (src/sim/network.ts) |
| 0.7 | 0 | scene · interiors/(concatenated string) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
## ArrayBuffers matching /./ by deep owner

- 50.3 MB ×3903  (three render cache / scene only)
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.scratchBuffer <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 35.0 MB ×1  closure scope .xA
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.xA <- system / Context / scope @971157.context <- closure.KinematicCharacterController <- Object.RAPIER <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 21.5 MB ×204  closure scope .heroCache
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.uv <- Object.attributes <- BufferGeometry.bumperF <- Object.20 <- array.table <- Map.heroCache <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 17.1 MB ×1289  closure scope .cache$3
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.geo <- Object.[] <- Array.doors <- Object.lod0 <- Object.53 <- array.table <- Map.cache$3 <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 6.7 MB ×837  Interiors
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.color <- Object.mesh <- Object.[] <- Array.doors <- Object.built <- Object.84 <- array.table <- Map.live <- Interiors.interiors <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 6.0 MB ×172  AnimLibrary
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.pelvis <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 5.5 MB ×241  closure scope .idle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.dmgP1 <- Object.attributes <- BufferGeometry.geo <- Object.trunkLid <- Object.lod0 <- Object.9 <- array.table <- Set.idle <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 5.0 MB ×198  Physics
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.i <- Object.[] <- Array.pieces <- Object.35 <- array.table <- Map.chunks <- Physics.physics <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 3.9 MB ×138  InstancedBufferGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- BufferAttribute.index <- InstancedBufferGeometry.geometry <- RenderObject.728 / part of key (LightsNode @900027) -> value (RenderObject @2296989) pair in WeakMap (table @3934479) <- LightsNode.48 / part of key (Scene @900023) -> value (LightsNode @900027) pair in WeakMap (table @2994729) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 3.3 MB ×43  TextureSource
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.data <- Object.data <- TextureSource.source <- DataTexture.11 / part of key (InstancedMesh @900443) -> value (DataTexture @900445) pair in WeakMap (table @900411) <- array.table <- WeakMap.texOf <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 3.0 MB ×201  World
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.windows <- Object.303 <- array.table <- Map.chunks <- World.world <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 2.6 MB ×2273  AcousticGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int32Array.sCellItems <- AcousticGeometry.geo <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 2.0 MB ×2  closure scope .st
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.marks <- Object.grain <- Object.st <- system / Context / scope @4145825.context <- closure.detachAudio <- Object.car <- Driving.driving <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.8 MB ×104  Vehicle
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.normal <- Object.attributes <- BufferGeometry.9 <- array.table <- Map.extra <- Object.dentGeo <- Vehicle.6 <- array.table <- Map.OWNER <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.8 MB ×64  closure scope .holds
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- BufferGeometry.wheelL <- Object.lod1 <- Object.8 <- array.table <- Map.holds <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.4 MB ×3  Int16Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int16Array.rot <- Object.[] <- Array.clips <- AnimLibrary.lib <- CrowdRenderer.crowd <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.3 MB ×2  closure scope .field
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.cells <- Object.grid <- Object.field <- system / Context / scope @910109.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 1.0 MB ×7  Storefronts
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.letters <- Storefronts.storefronts <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.9 MB ×12  BodyModel
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.98 <- array.table <- Map.blobs <- BodyModel.body <- CrowdRenderer.crowd <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×159  PlaneGeometry
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.array <- Uint16BufferAttribute.index <- PlaneGeometry.geometry <- RenderObject.126 / part of key (LightsNode @900027) -> value (RenderObject @2014177) pair in WeakMap (table @2014067) <- LightsNode.48 / part of key (Scene @900023) -> value (LightsNode @900027) pair in WeakMap (table @2994729) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×24  AgentGrid
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Int32Array.hk <- AgentGrid.obsGrid <- Object.core <- Simulation.sim <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.8 MB ×7  closure scope .READY
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint16Array.uv <- Object.11 <- array.table <- Map.READY <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.7 MB ×1  AssetBank
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.[] <- blink::HeapVectorBacking<cppgc::internal::BasicMember<blink::DOMTypedArray<float, v8::Float32Array, false>, cppgc::internal::StrongMemberTag, cppgc::internal::DijkstraWriteBarrierPolicy>>.[] <- AudioBuffer.[] <- Array.buffers <- Object.369 <- array.table <- Map.entries <- AssetBank.receiver <- Generator.extension <- system / Context / scope @459.context <- closure.[] <- system / PromiseReaction.reactions_or_result <- Promise.[] <- blink::ScriptPromiseResolver<blink::AudioBuffer>.blink::internal::BasicCrossThreadHandle<blink::ScriptPromiseResolver<blink::AudioBuffer>, blink::internal::StrongCrossThreadHandleWeaknessPolicy>::BasicCrossThreadHandle(const BasicCrossThreadHandle<T, WeaknessPolicy> &) [T = blink::ScriptPromiseResolver<blink::AudioBuffer>, WeaknessPolicy = blink::internal::StrongCrossThreadHand
- 0.6 MB ×69  closure scope .attribute
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.array <- BufferAttribute.attribute <- system / Context / scope @947043.context <- closure.onDispose <- Object.3858 / part of key (BufferAttribute @916563) -> value (Object @1236529) pair in WeakMap (table @2994665) <- array.table <- WeakMap.data <- Attributes._attributes <- WebGPURenderer.renderer <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.6 MB ×10  closure scope .adjacency
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint32Array.tris <- Object.2 / part of key (BufferGeometry @900391) -> value (Object @900393) pair in WeakMap (table @900389) <- array.table <- WeakMap.adjacency <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×1  KTX2Loader
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.transcoderBinary <- KTX2Loader.reactions_or_result <- Promise.loaderP <- system / Context / scope @910109.context <- closure.mark <- Object.load <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×12  Float64Array
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float64Array.wKeys <- system / Context / scope @898441.context <- closure.registerWarmup <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.5 MB ×4  Dispatch
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array.[] <- blink::HeapVectorBacking<cppgc::internal::BasicMember<blink::DOMTypedArray<float, v8::Float32Array, false>, cppgc::internal::StrongMemberTag, cppgc::internal::DijkstraWriteBarrierPolicy>>.[] <- AudioBuffer.alertTone <- Dispatch.dispatch <- AudioSystem.audio <- Object.audioGlue <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.3 MB ×1292  NodeUniformsGroup"object"
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Float32Array._buffer <- NodeUniformsGroup"object".[] <- Array.bindings <- BindGroup"object".[] <- Array._bindings <- RenderObject.232 / part of key (LightsNode @900027) -> value (RenderObject @2296727) pair in WeakMap (table @2343095) <- LightsNode.48 / part of key (Scene @900023) -> value (LightsNode @900027) pair in WeakMap (table @2994729) <- Scene.scene <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
- 0.3 MB ×2  Lawns
    e.g. system / JSArrayBufferData.backing_store <- ArrayBuffer.buffer <- Uint8Array.mask <- Object.[] <- Array.walks <- Lawns.lawns <- TreeField.trees <- Parks.parks <- system / Context / scope @904629.context <- closure.get tier <- Object.__T74 <- Window [JSGlobalObject] / http://localhost:36729.global_object <- system / NativeContext / http://localhost:36729.11 / blink::ScriptStateProtectingContext::context_ <- synthetic.[] <- synthetic.[]
