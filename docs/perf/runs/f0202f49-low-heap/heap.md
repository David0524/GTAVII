# Heap by owner: f0202f49-low-heap

Snapshot 686.4 MB reachable (ArrayBuffer backing stores 522.2 MB). Unattributed 523.7 MB.

## By stream (scene subtrees counted as "scene")

- scene: 107.7 MB
- sim: 16.5 MB
- characters: 12.1 MB
- engine: 9.4 MB
- interiors: 7.2 MB
- audio: 6.3 MB
- ui: 1.5 MB
- gameplay: 0.7 MB
- vehicles: 0.4 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 49.3 | 49.3 | scene · hairNear |
| 27.6 | 26.7 | scene · world/chunk# |
| 16.9 | 15.7 | scene · (concatenated string) |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.2 | 1.4 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3.7 | 3.4 | engine · Physics (src/physics/Physics.ts) |
| 3.6 | 3.6 | characters · Character (src/characters/Character.ts) |
| 3 | 2.2 | scene · (concatenated string)/(concatenated string) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 1.8 | scene · vehicle-traffic |
| 2.4 | 0 | scene · vehicle-warmup/(concatenated string) |
| 2.3 | 2.2 | scene · (concatenated string)/cell_back |
| 2 | 1.7 | engine · World (src/world/World.ts) |
| 1.3 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.8 | scene · (concatenated string)/cell_gym |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.8 | 0 | scene · vehicle-warmup/vehicle-fire |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.4 | scene · crowd/(concatenated string) |
| 0.4 | 0.3 | scene · vehicle-traffic/traffic-paint |
| 0.3 | 0 | scene · interiors/(concatenated string) |
| 0.3 | 0 | vehicles · FadeLOD (src/vehicles/fadeLod.ts) |
| 0.2 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |

## Unattributed, by type:constructor

- 399.4 MB native:system / JSArrayBufferData
- 24.3 MB native:system / ExternalStringData
- 12.5 MB code:system / InstructionStream
- 8.4 MB array:(object elements)
- 6.0 MB array:
- 5.8 MB object:Object
- 5.0 MB native:blink::HeapHashTableBacking<blink::HashT
- 4.8 MB number:heap number
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.4 MB code:system / TrustedByteArray
- 2.6 MB object:OperatorNode
- 2.2 MB object:Array
- 2.1 MB code:system / BytecodeArray
- 1.7 MB object:ConstNode
- 1.4 MB native:ArrayBuffer

## Unattributed ArrayBuffers, grouped by retainer path

- 61.2 MB ×4229  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 51.2 MB ×1178  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 45.3 MB ×1004  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 45.2 MB ×1003  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 28.0 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← Object.memory ← Instance.exports ← system / WasmTrustedInstanceData.instance_object ← Global.hidden
- 12.0 MB ×29  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture
- 8.4 MB ×34  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 6.8 MB ×16  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← TextureNode._value
- 6.3 MB ×209  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 5.9 MB ×183  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 5.7 MB ×156  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 5.7 MB ×156  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 4.8 MB ×11  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← system / Context / scope .bufferMap
- 4.7 MB ×98  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← system / Context / scope .attribute ← .context ← Array.[i]
- 4.1 MB ×136  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← RenderObject.geometry
- 4.0 MB ×21  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← system / PropertyArray.hidden ← Object.properties
- 3.6 MB ×40  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body
- 3.2 MB ×24  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.body
- 3.2 MB ×58  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.color ← BufferGeometry.attributes ← RenderObject.geometry
- 2.8 MB ×25  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← Object.body

## Biggest unattributed ArrayBuffers

- 28.0 MB  ArrayBuffer.backing_store ← Memory.hidden ← Object.memory ← Instance.exports ← system / WasmTrustedInstanceData.instance_object ← Global.hidden ← system / PropertyArray.hidden ← Object.properties
- 10.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 10.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 2.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← system / Context / scope .st ← .context ← Object.detachAudio ← Driving.car
- 1.8 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.8 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.8 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.8 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.8 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.8 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← TextureNode._value ← system / Context / scope .baseNode ← .context
- 1.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 1.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.5 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← (object elements).4 ← Array.elements
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings

