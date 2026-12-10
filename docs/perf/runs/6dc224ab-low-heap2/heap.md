# Heap by owner: 6dc224ab-low-heap2

Snapshot 498.1 MB reachable (ArrayBuffer backing stores 382.8 MB). Unattributed 389.9 MB.

## By stream (scene subtrees counted as "scene")

- scene: 50.9 MB
- sim: 17.6 MB
- characters: 13.2 MB
- audio: 10.4 MB
- engine: 6.5 MB
- interiors: 6.1 MB
- ui: 1.3 MB
- gameplay: 1.1 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 38.5 | 37.4 | scene · world/chunk# |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.1 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.6 | 4.6 | characters · Character (src/characters/Character.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3.8 | 3 | scene · (concatenated string)/(concatenated string) |
| 3.2 | 3 | scene · (concatenated string) |
| 2.8 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.6 | 2.5 | audio · AssetBank (src/audio/assets/bank.ts) |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.5 | 1.8 | scene · vehicle-traffic |
| 2 | 2 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
| 1.5 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.9 | 0.9 | sim · Memory (src/sim/memory.ts) |
| 0.8 | 0.7 | scene · (concatenated string)/cell_back |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0.3 | scene · vehicle-traffic/traffic-paint |
| 0.4 | 0.4 | scene · (concatenated string)/cell_roof |
| 0.4 | 0.4 | scene · (concatenated string)/cell_gym |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.2 | 0 | gameplay · Gameplay (src/gameplay/index.ts) |
| 0.2 | 0 | vehicles · TrafficRenderer (src/vehicles/traffic.ts) |

## Unattributed, by type:constructor

- 311.4 MB native:system / JSArrayBufferData
- 22.8 MB native:system / ExternalStringData
- 11.3 MB code:system / InstructionStream
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.1 MB array:(object elements)
- 3.1 MB code:system / TrustedByteArray
- 2.1 MB object:Object
- 2.0 MB number:heap number
- 2.0 MB code:system / BytecodeArray
- 1.9 MB array:
- 1.1 MB code:(script line ends)
- 1.0 MB object:Array
- 0.9 MB object shape:system / Map
- 0.9 MB code:system / FeedbackVector
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 57.7 MB ×1035  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 35.1 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden
- 20.4 MB ×262  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 17.9 MB ×568  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 17.2 MB ×556  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 6.5 MB ×69  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← system / Context / scope .attribute ← .context ← Array.[i]
- 6.0 MB ×92  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 5.6 MB ×60  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← RenderObject.geometry
- 5.4 MB ×25  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.1 MB ×257  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.1 MB ×124  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 5.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .albedoArray
- 4.9 MB ×33  ArrayBuffer.backing_store ← Float32Array.buffer ← Kg.vertices ← tg._shape ← Array.[i] ← Object.colliders
- 4.4 MB ×17  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 4.3 MB ×112  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 4.0 MB ×58  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← RenderObject.geometry
- 3.7 MB ×56  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← RenderObject.geometry
- 3.4 MB ×18  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.facade ← BufferGeometry.attributes ← RenderObject.geometry
- 3.4 MB ×45  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← system / PropertyArray.hidden ← Object.properties ← BufferGeometry.attributes
- 3.4 MB ×45  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Mesh.geometry

## Biggest unattributed ArrayBuffers

- 35.1 MB  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden
- 11.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 5.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .albedoArray ← system / Context / scope .previous ← system / Context / scope .previous
- 1.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← TextureNode._value ← SplitNode.node ← Object.x
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← system / Context / scope .geometry ← .context ← (object elements).1 ← Array.elements
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes ← system / Context / scope .geometry ← .context

