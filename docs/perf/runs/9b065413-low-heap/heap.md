# Heap by owner: 9b065413-low-heap

Snapshot 313.8 MB reachable (ArrayBuffer backing stores 201.5 MB). Unattributed 257.8 MB.

## By stream (scene subtrees counted as "scene")

- scene: 16.3 MB
- engine: 10.3 MB
- characters: 8.6 MB
- audio: 6.3 MB
- interiors: 5.8 MB
- sim: 5.3 MB
- ui: 1.5 MB
- gameplay: 1.0 MB
- vehicles: 0.1 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 8.5 | 7.2 | scene · (concatenated string) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 5.8 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.5 | 4.2 | engine · Physics (src/physics/Physics.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 1.8 | scene · vehicle-traffic |
| 2.1 | 1.8 | engine · World (src/world/World.ts) |
| 1.7 | 1.4 | scene · (concatenated string)/cell_back |
| 1.4 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 1 | 0.1 | scene · world/chunk# |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0 | scene · (concatenated string)/(concatenated string) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.8 | 0.8 | scene · (concatenated string)/cell_gym |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0 | scene · interiors/(concatenated string) |
| 0.4 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.4 | 0.4 | sim · AgentGrid (src/sim/network.ts) |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0.3 | scene · vehicle-traffic/traffic-paint |
| 0.2 | 0 | gameplay · Gameplay (src/gameplay/index.ts) |
| 0.2 | 0.2 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.2 | 0 | engine · Parks (src/world/Parks.ts) |
| 0.2 | 0 | ui · MiniMap (src/ui/map/MiniMap.ts) |
| 0.1 | 0 | ui · LoadingSkyline (src/ui/LoadingSkyline.ts) |

## Unattributed, by type:constructor

- 170.6 MB native:system / JSArrayBufferData
- 24.5 MB native:system / ExternalStringData
- 12.9 MB code:system / InstructionStream
- 3.9 MB native:system / CppGCManaged (WasmNativeModule)
- 3.8 MB array:(object elements)
- 3.4 MB code:system / TrustedByteArray
- 2.8 MB object:Object
- 2.6 MB array:
- 2.3 MB number:heap number
- 2.1 MB code:system / BytecodeArray
- 1.2 MB object:Array
- 1.1 MB code:(script line ends)
- 1.0 MB code:system / FeedbackVector
- 1.0 MB object shape:system / Map
- 0.9 MB native:blink::HeapHashTableBacking<blink::HashT

## Unattributed ArrayBuffers, grouped by retainer path

- 45.8 MB ×1910  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 31.6 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← .i ← system / WasmTrustedInstanceData.memory_objects ← Instance.trusted_data ← system / Tuple2.hidden
- 7.2 MB ×437  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 6.1 MB ×18  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 4.5 MB ×19  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 4.4 MB ×54  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body
- 4.2 MB ×95  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 4.2 MB ×92  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 4.1 MB ×16  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 3.9 MB ×28  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.body
- 2.9 MB ×11  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes
- 2.7 MB ×29  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← Object.body
- 2.3 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture
- 2.1 MB ×29  ArrayBuffer.backing_store ← Uint16Array.buffer ← Uint16BufferAttribute.array ← BufferGeometry.index ← Object.body ← Object.lod0
- 2.0 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← system / Context / scope .st ← h.context
- 1.8 MB ×118  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.geo
- 1.8 MB ×118  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.geo
- 1.7 MB ×158  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 1.7 MB ×30  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture
- 1.4 MB ×77  ArrayBuffer.backing_store ← Float32Array.buffer ← InstancedBufferAttribute.array ← InstancedMesh.instanceMatrix ← Object.object ← (object elements).i

## Biggest unattributed ArrayBuffers

- 31.6 MB  ArrayBuffer.backing_store ← Memory.hidden ← .0 ← system / WasmTrustedInstanceData.memory_objects ← Instance.trusted_data ← system / Tuple2.hidden ← .1057 ← Table.hidden
- 2.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 2.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← system / Context / scope .st ← h.context ← Object.h ← system / Context / scope .st
- 1.5 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.3 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]

## three RenderObjects by object (DETACHED = the object is no longer under the Scene: removed without geometry.dispose())

Detached: 637 render objects, 2.6 MB of geometry buffers (each geometry counted once per group).

- 2.8 MB · 48 RO · 48 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 1.8 MB · 3 RO · 1 geometries · IN SCENE · Scene/world/terrainBase/Mesh | obj Mesh name="" | material MeshStandardMaterial "" | geometry ""
- 1.5 MB · 48 RO · 48 geometries · IN SCENE · Scene/vehicle-traffic/traffic-paint | obj InstancedMesh name="traffic-paint" | material MeshStandardNodeMaterial "" | geometry ""
- 1.5 MB · 37 RO · 37 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 1.2 MB · 45 RO · 45 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 1.2 MB · 11 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 1.2 MB · 2 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 0.4 MB · 194 RO · 158 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/(concatenated string)/Mesh | obj Mesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.4 MB · 6 RO · 3 geometries · IN SCENE · (concatenated string)/FadeLOD/Group/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 0.4 MB · 99 RO · 99 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.3 MB · 84 RO · 84 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 0.3 MB · 3 RO · 1 geometries · IN SCENE · Scene/storefronts/storefrontSigns | obj InstancedMesh name="storefrontSigns" | material MeshStandardNodeMaterial "" | geometry ""
- 0.2 MB · 16 RO · 2 geometries · IN SCENE · Object3D/Object3D/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 0.1 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-2_0/Group/plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""
- 0.1 MB · 37 RO · 37 geometries · DETACHED (root SkinnedMesh "hair") · hair | obj SkinnedMesh name="hair" | material HairNodeMaterial "" | geometry ""
- 0.1 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-3_-2/Group/plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""
- 0.1 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-1_0/Group/plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""
- 0.1 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_0_0/Group/plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""

