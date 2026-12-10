# Heap by owner: 09932958-high-heap

Snapshot 744.0 MB reachable (ArrayBuffer backing stores 605.7 MB). Unattributed 626.6 MB.

## By stream (scene subtrees counted as "scene")

- scene: 61.5 MB
- characters: 17.9 MB
- engine: 15.6 MB
- audio: 6.8 MB
- sim: 6.3 MB
- interiors: 5.7 MB
- ui: 1.5 MB
- gameplay: 1.1 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 23.5 | 22.7 | scene · (concatenated string) |
| 22.1 | 22.1 | scene · hairNear |
| 9.1 | 8.8 | engine · Physics (src/physics/Physics.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 5.7 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 5.7 | 5.6 | scene · crowd/(concatenated string) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3 | 2.4 | scene · vehicle-traffic |
| 2.9 | 2.8 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.8 | 2.2 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2 | 1.9 | scene · (concatenated string)/cell_back |
| 1.9 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.5 | 0.3 | scene · world/chunk# |
| 1.4 | 1.3 | scene · (concatenated string)/cell_gym |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0.8 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0 | scene · (concatenated string)/(concatenated string) |
| 0.8 | 0.7 | scene · warmup/(concatenated string) |
| 0.7 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.6 | 0.6 | sim · Memory (src/sim/memory.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0.4 | sim · AgentGrid (src/sim/network.ts) |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.3 | 0 | characters · SkinNodeMaterial (src/characters/render/skinLighting.ts) |

## Unattributed, by type:constructor

- 514.8 MB native:system / JSArrayBufferData
- 31.0 MB native:system / ExternalStringData
- 14.3 MB code:system / InstructionStream
- 7.0 MB array:(object elements)
- 4.0 MB array:
- 3.9 MB object:Object
- 3.8 MB code:system / TrustedByteArray
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.5 MB number:heap number
- 2.3 MB code:system / BytecodeArray
- 1.6 MB object:Array
- 1.1 MB code:(script line ends)
- 1.1 MB code:system / FeedbackVector
- 1.0 MB object shape:system / Map
- 0.9 MB object:OperatorNode

## Unattributed ArrayBuffers, grouped by retainer path

- 107.7 MB ×1824  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 32.5 MB ×959  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 30.7 MB ×57  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture
- 28.2 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden
- 27.6 MB ×77  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 18.7 MB ×84  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.albedo
- 17.3 MB ×104  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← system / Context / scope .t
- 13.1 MB ×21  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 12.5 MB ×20  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 9.3 MB ×67  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← (object elements).i ← Array.elements ← CompressedTexture.mipmaps
- 9.3 MB ×17  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← system / PropertyArray.hidden ← Object.properties
- 8.0 MB ×66  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.normal
- 8.0 MB ×66  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.orm
- 8.0 MB ×36  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.c
- 6.0 MB ×1  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture
- 5.9 MB ×36  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 5.9 MB ×36  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 5.7 MB ×5  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← (object elements).i ← Array.elements
- 5.3 MB ×44  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.n
- 5.3 MB ×12  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← NodeSampledTexture._texture

## Biggest unattributed ArrayBuffers

- 28.2 MB  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden
- 10.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 9.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 9.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 6.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← (object elements).0 ← Array.elements ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture ← Array.[i]
- 5.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 4.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 4.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← NodeSampledTexture._texture ← (object elements).1 ← Array.elements
- 4.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← TextureNode._value ← Array.[i] ← ShaderCallNodeInternal.rawInputs
- 4.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 2.9 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i]
- 2.7 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← system / Context / scope .st ← h.context ← Object.h ← system / Context / scope .st
- 2.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 2.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.albedo ← Promise.reactions_or_result ← .26

## three RenderObjects by object (DETACHED = the object is no longer under the Scene: removed without geometry.dispose())

Detached: 877 render objects, 32.5 MB of geometry buffers (each geometry counted once per group).

- 10.8 MB · 91 RO · 90 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 9.5 MB · 142 RO · 77 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 5.0 MB · 5 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 5.0 MB · 69 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 5.0 MB · 18 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 3.1 MB · 50 RO · 50 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 2.9 MB · 75 RO · 25 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 2.6 MB · 76 RO · 61 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 2.0 MB · 50 RO · 50 geometries · IN SCENE · Scene/vehicle-traffic/traffic-paint | obj InstancedMesh name="traffic-paint" | material MeshStandardNodeMaterial "" | geometry ""
- 1.9 MB · 45 RO · 15 geometries · DETACHED (root Group "warmup") · warmup/(concatenated string)/SkinnedMesh | obj SkinnedMesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 1.8 MB · 3 RO · 1 geometries · IN SCENE · Scene/world/terrainBase/Mesh | obj Mesh name="" | material MeshStandardMaterial "" | geometry ""
- 1.7 MB · 75 RO · 25 geometries · IN SCENE · Scene/vehicle-traffic/traffic-paint | obj InstancedMesh name="traffic-paint" | material NodeMaterial "ShadowMaterial" | geometry ""
- 1.6 MB · 93 RO · 32 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 1.5 MB · 9 RO · 9 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/(concatenated string) | obj Mesh name="(concatenated string)" | material MeshBasicNodeMaterial "" | geometry ""
- 1.4 MB · 13 RO · 13 geometries · DETACHED (root Group "warmup") · warmup/(concatenated string)/SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 1.1 MB · 9 RO · 7 geometries · IN SCENE · Scene/crowd/(concatenated string)/SkinnedMesh | obj SkinnedMesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 1.1 MB · 7 RO · 7 geometries · IN SCENE · Scene/crowd/(concatenated string)/SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 1.1 MB · 25 RO · 7 geometries · IN SCENE · (concatenated string)/FadeLOD/Group/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""

