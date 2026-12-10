# Heap by owner: d1510c26-low-heap

Snapshot 617.0 MB reachable (ArrayBuffer backing stores 497.7 MB). Unattributed 404.9 MB.

## By stream (scene subtrees counted as "scene")

- scene: 148.7 MB
- sim: 17.0 MB
- characters: 13.8 MB
- engine: 13.0 MB
- audio: 8.6 MB
- interiors: 7.5 MB
- ui: 1.4 MB
- gameplay: 1.2 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 80.6 | 79.5 | scene · world/chunk# |
| 49.3 | 49.3 | scene · hairNear |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.5 | 1.5 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.7 | 6.4 | engine · Physics (src/physics/Physics.ts) |
| 6.2 | 5.4 | scene · (concatenated string)/(concatenated string) |
| 5.7 | 5.3 | scene · (concatenated string) |
| 5.2 | 5.1 | characters · Character (src/characters/Character.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 1.7 | scene · vehicle-traffic |
| 2 | 2 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
| 1.6 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.2 | 1.1 | scene · (concatenated string)/cell_back |
| 1.1 | 1.1 | scene · crowd/(concatenated string) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.6 | 0.6 | scene · (concatenated string)/cell_gym |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0.2 | scene · vehicle-traffic/traffic-paint |
| 0.3 | 0.2 | scene · (concatenated string)/cell_roof |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |

## Unattributed, by type:constructor

- 323.0 MB native:system / JSArrayBufferData
- 23.2 MB native:system / ExternalStringData
- 11.5 MB code:system / InstructionStream
- 3.8 MB array:(object elements)
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.1 MB code:system / TrustedByteArray
- 2.3 MB object:Object
- 2.3 MB number:heap number
- 2.3 MB array:
- 2.0 MB code:system / BytecodeArray
- 1.1 MB code:(script line ends)
- 1.1 MB object:Array
- 0.9 MB object shape:system / Map
- 0.9 MB code:system / FeedbackVector
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 52.2 MB ×1135  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 32.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmLamp
- 29.8 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← system / Context / scope .xA ← HA.context ← system / Context / scope .HA ← HA.context
- 22.9 MB ×865  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 17.8 MB ×532  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 17.2 MB ×528  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 12.5 MB ×2  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture
- 10.0 MB ×3  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture
- 8.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmWin
- 6.0 MB ×26  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.9 MB ×368  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.1 MB ×25  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 5.0 MB ×15  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Array.[i] ← RenderObject.attributes
- 4.8 MB ×47  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← RenderObject.geometry
- 4.3 MB ×120  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 3.8 MB ×46  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← RenderObject.geometry
- 3.7 MB ×116  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 3.7 MB ×53  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← Mesh.geometry
- 3.6 MB ×21  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes
- 3.1 MB ×45  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )

## Biggest unattributed ArrayBuffers

- 32.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmLamp ← nearestOn.context ← Object.nearestOn
- 29.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← system / Context / scope .xA ← HA.context ← system / Context / scope .HA ← HA.context ← system / Context / scope .HA ← HA.context
- 11.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 11.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture ← .15 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← WeakMap.table
- 8.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .lmWin ← nearestOn.context ← Object.nearestOn
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← TextureNode._value ← system / Context / scope .baseNode ← .context
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← RenderObject.geometry ← LightsNode.1335 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode ← system / Context / scope .this
- 1.3 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← Object.tris ← BufferGeometry.23 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← RenderObject.geometry ← LightsNode.1335 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode ← system / Context / scope .this
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.1335 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode ← system / Context / scope .this
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.1335 / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table ) ← RenderObject.lightsNode ← system / Context / scope .this

