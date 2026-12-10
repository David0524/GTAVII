# Heap by owner: 3aff1d9a-low-heap

Snapshot 559.1 MB reachable (ArrayBuffer backing stores 439.7 MB). Unattributed 443.7 MB.

## By stream (scene subtrees counted as "scene")

- scene: 58.2 MB
- sim: 17.8 MB
- characters: 13.2 MB
- audio: 8.6 MB
- interiors: 7.5 MB
- engine: 6.5 MB
- ui: 1.4 MB
- gameplay: 1.2 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 39 | 37.9 | scene · world/chunk# |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.5 | 1.5 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 5.7 | 5.4 | scene · (concatenated string) |
| 5.1 | 4.2 | scene · (concatenated string)/(concatenated string) |
| 4.6 | 4.5 | characters · Character (src/characters/Character.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.8 | 2.1 | scene · vehicle-traffic |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2 | 1.9 | scene · (concatenated string)/cell_back |
| 2 | 2 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
| 1.6 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.3 | 1.3 | scene · crowd/(concatenated string) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.9 | 0.9 | sim · Memory (src/sim/memory.ts) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.6 | 0.6 | scene · (concatenated string)/cell_gym |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0.4 | scene · vehicle-traffic/traffic-paint |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.3 | 0.3 | scene · (concatenated string)/cell_roof |
| 0.2 | 0 | vehicles · TrafficRenderer (src/vehicles/traffic.ts) |

## Unattributed, by type:constructor

- 361.6 MB native:system / JSArrayBufferData
- 23.2 MB native:system / ExternalStringData
- 11.3 MB code:system / InstructionStream
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.7 MB array:(object elements)
- 3.1 MB code:system / TrustedByteArray
- 2.4 MB object:Object
- 2.3 MB number:heap number
- 2.3 MB array:
- 2.1 MB code:system / BytecodeArray
- 1.1 MB code:(script line ends)
- 1.1 MB object:Array
- 0.9 MB object shape:system / Map
- 0.9 MB code:system / FeedbackVector
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 53.7 MB ×1651  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 36.3 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← Object.memory ← Instance.exports ← system / Tuple2.hidden ← .i
- 32.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmLamp
- 20.7 MB ×652  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 20.0 MB ×648  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 13.4 MB ×655  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 11.8 MB ×2  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture
- 9.4 MB ×36  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 8.4 MB ×35  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 8.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmWin
- 6.4 MB ×67  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← RenderObject.geometry
- 6.2 MB ×336  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.2 MB ×82  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← RenderObject.geometry
- 5.0 MB ×77  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← RenderObject.geometry
- 5.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .albedoArray
- 5.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .detailArray
- 4.5 MB ×30  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 4.3 MB ×28  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Array.[i]
- 4.3 MB ×28  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Array.[i]
- 4.3 MB ×28  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← Array.[i]

## Biggest unattributed ArrayBuffers

- 36.3 MB  ArrayBuffer.backing_store ← Memory.hidden ← Object.memory ← Instance.exports ← system / Tuple2.hidden ← .1 ← Table.hidden ← .0
- 32.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmLamp ← system / Context / scope .previous ← .context
- 11.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 8.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmWin ← system / Context / scope .previous ← .context
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .albedoArray ← system / Context / scope .previous ← .context
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .detailArray ← system / Context / scope .previous ← .context
- 1.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← TextureNode._value ← SplitNode.node ← Object.x
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.cells ← Object.grid ← system / Context / scope .field ← chunkReady.context ← Object.chunkReady ← Object.load
- 1.2 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← RenderObject.geometry ← system / Context / scope .this ← .context ← RenderObject.onObjectDispose
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← RenderObject.geometry ← system / Context / scope .this
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← RenderObject.geometry ← system / Context / scope .this
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← RenderObject.geometry ← system / Context / scope .this
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← RenderObject.geometry ← system / Context / scope .this
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes ← RenderObject.geometry ← system / Context / scope .this

