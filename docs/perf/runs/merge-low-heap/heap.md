# Heap by owner: merge-low-heap

Snapshot 382.0 MB reachable (ArrayBuffer backing stores 258.8 MB). Unattributed 261.3 MB.

## By stream (scene subtrees counted as "scene")

- scene: 63.9 MB
- sim: 17.0 MB
- engine: 13.0 MB
- characters: 8.7 MB
- audio: 8.6 MB
- interiors: 6.0 MB
- ui: 1.4 MB
- gameplay: 1.2 MB
- vehicles: 0.2 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 50.4 | 49.3 | scene · world/chunk# |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.8 | 5.9 | scene · (concatenated string) |
| 6.7 | 6.4 | engine · Physics (src/physics/Physics.ts) |
| 6 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.6 | 2.1 | engine · World (src/world/World.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.2 | 1.6 | scene · vehicle-traffic |
| 2 | 2 | audio · EngineGrains (src/audio/vehicles/engineGrains.ts) |
| 1.6 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.4 | 1.4 | scene · crowd/(concatenated string) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0.8 | scene · (concatenated string)/cell_back |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0.7 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.6 | 0 | scene · (concatenated string)/(concatenated string) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0.4 | scene · (concatenated string)/cell_gym |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0.2 | scene · vehicle-traffic/traffic-paint |
| 0.3 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.2 | 0 | vehicles · TrafficRenderer (src/vehicles/traffic.ts) |
| 0.2 | 0 | gameplay · Gameplay (src/gameplay/index.ts) |
| 0.2 | 0 | engine · Parks (src/world/Parks.ts) |

## Unattributed, by type:constructor

- 175.6 MB native:system / JSArrayBufferData
- 24.4 MB native:system / ExternalStringData
- 12.5 MB code:system / InstructionStream
- 4.0 MB array:(object elements)
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.4 MB code:system / TrustedByteArray
- 2.7 MB object:Object
- 2.6 MB array:
- 2.2 MB number:heap number
- 2.1 MB code:system / BytecodeArray
- 1.1 MB object:Array
- 1.1 MB code:(script line ends)
- 1.0 MB code:system / FeedbackVector
- 0.9 MB object shape:system / Map
- 0.8 MB object shape:system / DescriptorArray

## Unattributed ArrayBuffers, grouped by retainer path

- 29.0 MB ×1172  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 28.1 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden
- 11.9 MB ×104  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 11.9 MB ×104  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 6.7 MB ×613  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 5.5 MB ×56  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body
- 5.3 MB ×40  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 5.3 MB ×40  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 4.9 MB ×30  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.body
- 3.3 MB ×12  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes
- 2.7 MB ×251  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 2.7 MB ×10  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 2.6 MB ×29  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← Object.body
- 2.5 MB ×10  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← system / PropertyArray.hidden ← Object.properties
- 2.4 MB ×142  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.geo
- 2.4 MB ×141  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.geo
- 2.4 MB ×10  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 2.4 MB ×32  ArrayBuffer.backing_store ← Uint16Array.buffer ← Uint16BufferAttribute.array ← BufferGeometry.index ← Object.body ← Object.lod0
- 2.3 MB ×8  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← (object elements).i ← Array.elements ← RenderObject.vertexBuffers
- 1.7 MB ×30  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture

## Biggest unattributed ArrayBuffers

- 28.1 MB  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden
- 1.5 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← Object.body ← .12 ← Map.table ← system / Context / scope .heroCache
- 1.3 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.body ← .12 ← Map.table
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).3 ← Array.elements ← Object.normal ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).2 ← Array.elements ← Object.normal ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).1 ← Array.elements ← Object.normal ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).0 ← Array.elements ← Object.normal ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).3 ← Array.elements ← Object.position ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).2 ← Array.elements ← Object.position ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).1 ← Array.elements ← Object.position ← BufferGeometry.morphAttributes ← Object.body
- 1.1 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).0 ← Array.elements ← Object.position ← BufferGeometry.morphAttributes ← Object.body

## three RenderObjects by object (DETACHED = the object is no longer under the Scene: removed without geometry.dispose())

Detached: 804 render objects, 7.7 MB of geometry buffers (each geometry counted once per group).

- 2.7 MB · 46 RO · 46 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 2.5 MB · 39 RO · 37 geometries · DETACHED (root Mesh "ground") · ground | obj Mesh name="ground" | material MeshStandardNodeMaterial "" | geometry ""
- 2.4 MB · 30 RO · 28 geometries · DETACHED (root Mesh "plugs") · plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""
- 1.8 MB · 43 RO · 43 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 1.8 MB · 3 RO · 1 geometries · IN SCENE · Scene/world/terrainBase/Mesh | obj Mesh name="" | material MeshStandardMaterial "" | geometry ""
- 1.6 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-1_-7/Group/ground | obj Mesh name="ground" | material MeshStandardNodeMaterial "" | geometry ""
- 1.5 MB · 46 RO · 46 geometries · IN SCENE · Scene/vehicle-traffic/traffic-paint | obj InstancedMesh name="traffic-paint" | material MeshStandardNodeMaterial "" | geometry ""
- 1.3 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-2_-5/Group/ground | obj Mesh name="ground" | material MeshStandardNodeMaterial "" | geometry ""
- 1.2 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-2_-7/Group/ground | obj Mesh name="ground" | material MeshStandardNodeMaterial "" | geometry ""
- 1.2 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-1_-6/Group/ground | obj Mesh name="ground" | material MeshStandardNodeMaterial "" | geometry ""
- 1.2 MB · 45 RO · 45 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 1.0 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-2_-6/Group/ground | obj Mesh name="ground" | material MeshStandardNodeMaterial "" | geometry ""
- 0.4 MB · 97 RO · 97 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.3 MB · 143 RO · 113 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/(concatenated string)/Mesh | obj Mesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.3 MB · 3 RO · 1 geometries · IN SCENE · Scene/storefronts/storefrontSigns | obj InstancedMesh name="storefrontSigns" | material MeshStandardNodeMaterial "" | geometry ""
- 0.2 MB · 68 RO · 68 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 0.1 MB · 43 RO · 43 geometries · DETACHED (root SkinnedMesh "hair") · hair | obj SkinnedMesh name="hair" | material HairNodeMaterial "" | geometry ""
- 0.1 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_-3_-6/Group/plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""

