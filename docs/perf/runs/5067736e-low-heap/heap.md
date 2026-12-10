# Heap by owner: 5067736e-low-heap

Snapshot 579.9 MB reachable (ArrayBuffer backing stores 460.9 MB). Unattributed 354.9 MB.

## By stream (scene subtrees counted as "scene")

- scene: 162.2 MB
- sim: 17.0 MB
- characters: 14.2 MB
- engine: 13.0 MB
- audio: 8.6 MB
- interiors: 6.7 MB
- ui: 1.4 MB
- gameplay: 1.2 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 84 | 82.9 | scene · world/chunk# |
| 49.3 | 49.3 | scene · hairNear |
| 15.8 | 15 | scene · (concatenated string) |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.7 | 0.7 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 6.7 | 6.4 | engine · Physics (src/physics/Physics.ts) |
| 6.1 | 5.8 | scene · (concatenated string)/cell_back |
| 5.6 | 5.5 | characters · Character (src/characters/Character.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.6 | 1.9 | scene · vehicle-traffic |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2 | 2 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
| 1.6 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.5 | 1.5 | scene · crowd/(concatenated string) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.8 | scene · (concatenated string)/cell_gym |
| 0.8 | 0 | scene · (concatenated string)/(concatenated string) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0.3 | scene · vehicle-traffic/traffic-paint |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.2 | 0 | vehicles · TrafficRenderer (src/vehicles/traffic.ts) |

## Unattributed, by type:constructor

- 273.7 MB native:system / JSArrayBufferData
- 23.2 MB native:system / ExternalStringData
- 11.4 MB code:system / InstructionStream
- 3.9 MB array:(object elements)
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.1 MB code:system / TrustedByteArray
- 2.4 MB object:Object
- 2.3 MB array:
- 2.2 MB number:heap number
- 2.0 MB code:system / BytecodeArray
- 1.1 MB object:Array
- 1.1 MB code:(script line ends)
- 0.9 MB object shape:system / Map
- 0.9 MB code:system / FeedbackVector
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 54.4 MB ×1413  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 27.8 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden
- 22.2 MB ×912  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 21.6 MB ×628  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 21.5 MB ×624  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 11.5 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .texture
- 7.7 MB ×120  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← RenderObject.geometry
- 6.9 MB ×35  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.6 MB ×106  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 5.0 MB ×92  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← RenderObject.geometry
- 4.6 MB ×51  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.wallAO ← BufferGeometry.attributes ← RenderObject.geometry
- 4.3 MB ×18  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 3.9 MB ×21  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes
- 3.7 MB ×16  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← system / Context / scope .attribute ← .context ← Object.onDispose
- 3.6 MB ×39  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 3.4 MB ×137  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← RenderObject.geometry ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 3.4 MB ×9  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Array.[i] ← RenderObject.attributes
- 3.2 MB ×235  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 3.1 MB ×43  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body
- 3.0 MB ×7  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .bufferTexture

## Biggest unattributed ArrayBuffers

- 27.8 MB  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden
- 11.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 11.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .texture ← .context ← Object.onDispose
- 1.5 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← RenderObject.geometry ← LightsNode.394 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode ← LightsNode.86 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 1.3 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.cells ← system / Context / scope .grid ← .context ← ShaderNodeInternal.jsFunc ← ShaderCallNodeInternal.shaderNode ← OperatorNode.bNode
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes ← RenderObject.geometry ← LightsNode.527 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.1 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.1 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.1 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.1 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.1 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]

