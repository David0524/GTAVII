# Heap by owner: 09932958-low-heap

Snapshot 320.5 MB reachable (ArrayBuffer backing stores 206.1 MB). Unattributed 267.5 MB.

## By stream (scene subtrees counted as "scene")

- scene: 14.4 MB
- engine: 10.9 MB
- characters: 8.6 MB
- interiors: 5.9 MB
- sim: 5.1 MB
- audio: 4.6 MB
- ui: 1.5 MB
- gameplay: 1.1 MB
- vehicles: 0.1 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 7.6 | 6.6 | scene · (concatenated string) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 5.9 | 0 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 5 | 4.7 | engine · Physics (src/physics/Physics.ts) |
| 4.1 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 1.8 | scene · vehicle-traffic |
| 2.2 | 1.9 | engine · World (src/world/World.ts) |
| 1.4 | 0 | sim · Simulation (src/sim/index.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0.9 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 1 | 0.8 | scene · (concatenated string)/cell_back |
| 1 | 0.1 | scene · world/chunk# |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0 | scene · (concatenated string)/(concatenated string) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.5 | 0 | scene · interiors/(concatenated string) |
| 0.4 | 0.4 | scene · (concatenated string)/cell_gym |
| 0.4 | 0.4 | sim · AgentGrid (src/sim/network.ts) |
| 0.3 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.3 | 0.3 | scene · vehicle-traffic/traffic-paint |
| 0.2 | 0 | gameplay · Gameplay (src/gameplay/index.ts) |
| 0.2 | 0 | engine · Parks (src/world/Parks.ts) |
| 0.2 | 0 | sim · ParkedCars (src/sim/parked.ts) |
| 0.2 | 0 | ui · MiniMap (src/ui/map/MiniMap.ts) |
| 0.1 | 0 | ui · LoadingSkyline (src/ui/LoadingSkyline.ts) |
| 0.1 | 0 | gameplay · CoverSystem (src/gameplay/combat/cover.ts) |
| 0.1 | 0 | vehicles · TrafficRenderer (src/vehicles/traffic.ts) |

## Unattributed, by type:constructor

- 176.8 MB native:system / JSArrayBufferData
- 24.2 MB native:system / ExternalStringData
- 11.6 MB code:system / InstructionStream
- 5.5 MB array:(object elements)
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)
- 3.6 MB object:Object
- 3.1 MB code:system / TrustedByteArray
- 3.0 MB number:heap number
- 2.5 MB array:
- 2.0 MB code:system / BytecodeArray
- 1.6 MB object:ArrayBuffer
- 1.5 MB object:Float32Array
- 1.4 MB object:Array
- 1.1 MB code:(script line ends)
- 0.9 MB object shape:system / Map

## Unattributed ArrayBuffers, grouped by retainer path

- 41.4 MB ×1590  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 30.3 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden
- 11.3 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← TextureNode._value
- 10.4 MB ×1032  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 6.9 MB ×100  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 6.8 MB ×96  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 5.0 MB ×54  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.normal ← BufferGeometry.attributes ← Object.body
- 4.4 MB ×25  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.position ← BufferGeometry.attributes ← Object.body
- 3.3 MB ×12  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 3.0 MB ×11  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← BufferGeometry.attributes
- 2.9 MB ×25  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Object.uv ← BufferGeometry.attributes ← Object.body
- 2.8 MB ×14  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 2.4 MB ×2  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← Object.body ← Promise.reactions_or_result
- 2.2 MB ×40  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 2.1 MB ×36  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 2.1 MB ×27  ArrayBuffer.backing_store ← Uint16Array.buffer ← Uint16BufferAttribute.array ← BufferGeometry.index ← Object.body ← Object.lod0
- 2.0 MB ×1  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← .i ← Map.table
- 2.0 MB ×264  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32BufferAttribute.array ← Array.[i] ← RenderObject.attributes ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 1.7 MB ×30  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← TextureNode._value
- 1.4 MB ×91  ArrayBuffer.backing_store ← Uint32Array.buffer ← Uint32Array.[i] ← Uint32Array.[i] ← Uint32Array.[i] ← Uint32Array.[i]

## Biggest unattributed ArrayBuffers

- 30.3 MB  ArrayBuffer.backing_store ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden ← system / PropertyArray.hidden ← ArrayBuffer.hidden ← Memory.hidden
- 11.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← TextureNode._value ← TextureNode.referenceNode ← NodeSampledTexture.textureNode
- 2.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← Object.grain ← .6 ← Map.table ← VehicleAudio.attached ← AudioSystem.vehicles
- 1.5 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.3 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← Object.body ← Promise.reactions_or_result ← .9 ← Map.table
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← Uint32Array.[i] ← Uint32Array.[i] ← Uint32Array.[i] ← Uint32Array.[i] ← Uint32Array.[i] ← Uint32Array.[i]
- 1.2 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.2 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← Object.tris ← BufferGeometry.22 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← Mesh.geometry ← Vehicle.bodyMesh ← ShardSystem.driver ← Scene.49 / part of key (Scene ) -> value (ShardSystem ) pair in WeakMap (table )
- 1.2 MB  ArrayBuffer.backing_store ← Uint32Array.buffer ← BufferAttribute.array ← BufferGeometry.index ← Object.body ← Promise.reactions_or_result ← .6 ← Map.table
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.0 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 1.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]

## three RenderObjects by object (DETACHED = the object is no longer under the Scene: removed without geometry.dispose())

Detached: 627 render objects, 2.7 MB of geometry buffers (each geometry counted once per group).

- 5.6 MB · 19 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 5.6 MB · 4 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 2.6 MB · 46 RO · 46 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 1.8 MB · 3 RO · 1 geometries · IN SCENE · Scene/world/terrainBase/Mesh | obj Mesh name="" | material MeshStandardMaterial "" | geometry ""
- 1.5 MB · 35 RO · 35 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 1.5 MB · 46 RO · 46 geometries · IN SCENE · Scene/vehicle-traffic/traffic-paint | obj InstancedMesh name="traffic-paint" | material MeshStandardNodeMaterial "" | geometry ""
- 1.2 MB · 39 RO · 9 geometries · IN SCENE · (concatenated string)/FadeLOD/Group/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 1.2 MB · 44 RO · 44 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 0.5 MB · 206 RO · 168 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/(concatenated string)/Mesh | obj Mesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.4 MB · 98 RO · 98 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.4 MB · 4 RO · 4 geometries · IN SCENE · (concatenated string)/FadeLOD/Group/Group/Mesh | obj Mesh name="" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 0.3 MB · 3 RO · 1 geometries · IN SCENE · Scene/storefronts/storefrontSigns | obj InstancedMesh name="storefrontSigns" | material MeshStandardNodeMaterial "" | geometry ""
- 0.3 MB · 84 RO · 84 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 0.3 MB · 108 RO · 89 geometries · IN SCENE · Scene/interiors/(concatenated string)/(concatenated string)/Mesh | obj Mesh name="" | material MeshBasicNodeMaterial "" | geometry ""
- 0.2 MB · 6 RO · 6 geometries · DETACHED (root Group "warmup") · warmup/(concatenated string)/SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 0.2 MB · 16 RO · 2 geometries · IN SCENE · Object3D/Object3D/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 0.2 MB · 42 RO · 42 geometries · IN SCENE · Scene/groundItems/(concatenated string)/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 0.1 MB · 1 RO · 1 geometries · IN SCENE · Scene/world/chunk_0_0/Group/plugs | obj Mesh name="plugs" | material MeshStandardNodeMaterial "" | geometry ""

