# Heap by owner: 3b5f0aa0-low-heap

Snapshot 663.8 MB reachable (ArrayBuffer backing stores 544.6 MB). Unattributed 407.3 MB.

## By stream (scene subtrees counted as "scene")

- scene: 193.0 MB
- sim: 16.9 MB
- characters: 14.0 MB
- engine: 13.0 MB
- audio: 8.6 MB
- interiors: 7.4 MB
- ui: 1.4 MB
- gameplay: 1.2 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 96.6 | 96.6 | scene · hairNear |
| 77.4 | 76.2 | scene · world/chunk# |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.4 | 1.4 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.7 | 6.4 | engine · Physics (src/physics/Physics.ts) |
| 6.1 | 5.8 | scene · (concatenated string) |
| 5.5 | 4.8 | scene · (concatenated string)/(concatenated string) |
| 5.4 | 5.3 | characters · Character (src/characters/Character.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 1.7 | scene · vehicle-traffic |
| 2.4 | 2.3 | scene · (concatenated string)/cell_back |
| 2 | 2 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
| 1.5 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.6 | 0.6 | scene · (concatenated string)/cell_gym |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0.4 | scene · crowd/(concatenated string) |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0.2 | scene · vehicle-traffic/traffic-paint |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.3 | 0.3 | scene · (concatenated string)/cell_roof |

## Unattributed, by type:constructor

- 325.3 MB native:system / JSArrayBufferData
- 23.2 MB native:system / ExternalStringData
- 11.5 MB code:system / InstructionStream
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.7 MB array:(object elements)
- 3.1 MB code:system / TrustedByteArray
- 2.3 MB object:Object
- 2.3 MB array:
- 2.2 MB number:heap number
- 2.0 MB code:system / BytecodeArray
- 1.1 MB code:(script line ends)
- 1.1 MB object:Array
- 0.9 MB object shape:system / Map
- 0.9 MB code:system / FeedbackVector
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 67.2 MB ×1225  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 32.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmLamp
- 29.9 MB ×947  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 27.6 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← .i ← system / WasmTrustedInstanceData.memory_objects ← Table.hidden ← .i
- 18.0 MB ×552  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 17.8 MB ×540  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 12.5 MB ×4  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .texture
- 8.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmWin
- 8.0 MB ×29  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.8 MB ×27  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 5.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .albedoArray
- 5.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .detailArray
- 4.7 MB ×144  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 4.6 MB ×132  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 4.0 MB ×36  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← system / PropertyArray.hidden ← Object.properties ← BufferGeometry.attributes
- 3.9 MB ×13  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 3.7 MB ×19  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes
- 3.5 MB ×24  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 3.2 MB ×51  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← Mesh.geometry
- 3.1 MB ×43  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body

## Biggest unattributed ArrayBuffers

- 32.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmLamp ← system / Context / scope .previous ← emit.context
- 27.6 MB  ArrayBuffer.backing_store ← Memory.hidden ← .0 ← system / WasmTrustedInstanceData.memory_objects ← Table.hidden ← .0 ← system / WasmTrustedInstanceData.tables ← Table.hidden
- 11.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 11.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .texture ← .context ← Object.onDispose
- 8.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmWin ← system / Context / scope .previous ← emit.context
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .albedoArray ← system / Context / scope .previous ← emit.context
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .detailArray ← system / Context / scope .previous ← emit.context
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← TextureNode._value ← SplitNode.node ← OperatorNode.aNode
- 1.3 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← Object.tris ← .1 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← WeakMap.table ← system / Context / scope .adjacency ← system / Context / scope .previous ← emit.context
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← Mesh.geometry ← RenderObject.object ← LightsNode.287 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.tangent ← BufferGeometry.attributes ← SkinnedMesh.geometry ← RenderObject.object
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.119 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode ← LightsNode.2 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 1.1 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]

