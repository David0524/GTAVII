# Heap by owner: 6dc224ab-low-heap

Snapshot 411.2 MB reachable (ArrayBuffer backing stores 299.8 MB). Unattributed 323.5 MB.

## By stream (scene subtrees counted as "scene")

- scene: 37.9 MB
- sim: 17.4 MB
- characters: 10.9 MB
- audio: 6.6 MB
- engine: 6.0 MB
- interiors: 5.7 MB
- ui: 1.4 MB
- gameplay: 0.9 MB
- vehicles: 0.1 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 27.8 | 26.8 | scene · world/chunk# |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 5.7 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.8 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.7 | 2.1 | scene · (concatenated string)/(concatenated string) |
| 2.7 | 2 | scene · vehicle-traffic |
| 2.7 | 2.4 | scene · (concatenated string) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 2.3 | characters · Character (src/characters/Character.ts) |
| 2.1 | 1.8 | engine · World (src/world/World.ts) |
| 1.4 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.9 | 0.9 | sim · Memory (src/sim/memory.ts) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.5 | 0.5 | scene · (concatenated string)/cell_back |
| 0.4 | 0.3 | scene · vehicle-traffic/traffic-paint |
| 0.4 | 0.4 | scene · (concatenated string)/cell_gym |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.2 | 0 | gameplay · Gameplay (src/gameplay/index.ts) |
| 0.2 | 0 | engine · Physics (src/physics/Physics.ts) |
| 0.2 | 0 | engine · Parks (src/world/Parks.ts) |
| 0.2 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.2 | 0.2 | scene · (concatenated string)/cell_roof |

## Unattributed, by type:constructor

- 247.2 MB native:system / JSArrayBufferData
- 22.8 MB native:system / ExternalStringData
- 11.2 MB code:system / InstructionStream
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.0 MB code:system / TrustedByteArray
- 3.0 MB array:(object elements)
- 2.0 MB object:Object
- 2.0 MB code:system / BytecodeArray
- 1.9 MB number:heap number
- 1.7 MB array:
- 1.1 MB code:(script line ends)
- 0.9 MB object shape:system / Map
- 0.9 MB code:system / FeedbackVector
- 0.9 MB object:Array
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 72.6 MB ×1425  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 38.6 MB ×1  ArrayBuffer.backing_store ← DataView.buffer ← system / Context / scope .OA ← Bg.context ← system / PropertyArray.hidden ← Ag.properties
- 14.9 MB ×552  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 14.9 MB ×548  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 10.0 MB ×5  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture
- 7.6 MB ×32  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 6.4 MB ×52  ArrayBuffer.backing_store ← Float32Array.buffer ← Kg.vertices ← tg._shape ← Array.[i] ← Object.colliders
- 4.8 MB ×21  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 4.0 MB ×4  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture
- 3.2 MB ×325  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 3.1 MB ×228  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 3.0 MB ×40  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body
- 2.7 MB ×60  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 2.7 MB ×56  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 2.7 MB ×52  ArrayBuffer.backing_store ← Uint32Array.buffer ← Kg.indices ← tg._shape ← Array.[i] ← Object.colliders
- 2.5 MB ×18  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.body
- 2.3 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .bufferMap
- 2.0 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← .i ← Map.table
- 2.0 MB ×73  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 1.7 MB ×6  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers

## Biggest unattributed ArrayBuffers

- 38.6 MB  ArrayBuffer.backing_store ← DataView.buffer ← system / Context / scope .OA ← Bg.context ← system / PropertyArray.hidden ← Ag.properties ← Bg.prototype ← system / PropertyArray.hidden
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 2.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture ← BufferGeometry.24 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← Object.body
- 2.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .bufferMap ← .context ← EventNode.callback
- 2.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← .6 ← Map.table ← VehicleAudio.attached ← AudioSystem.vehicles
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 0.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture ← BufferGeometry.23 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← Object.hood
- 0.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .bufferTexture ← disposeTexture.context ← system / Context / scope .disposeTexture
- 0.6 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 0.6 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← system / PropertyArray.hidden ← Object.properties ← BufferGeometry.attributes ← RenderObject.geometry ← LightsNode.761 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 0.5 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 0.5 MB  ArrayBuffer.backing_store ← KTX2Loader.transcoderBinary ← Promise.reactions_or_result ← system / Context / scope .loaderP ← toGeometry.context ← system / Context / scope .toGeometry ← toGeometry.context ← system / Context / scope .toGeometry
- 0.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture ← BufferGeometry.24 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← .9

