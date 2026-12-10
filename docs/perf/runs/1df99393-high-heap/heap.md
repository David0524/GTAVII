# Heap by owner: 1df99393-high-heap

Snapshot 1187.0 MB reachable (ArrayBuffer backing stores 923.4 MB). Unattributed 995.7 MB.

## By stream (scene subtrees counted as "scene")

- scene: 121.9 MB
- sim: 18.0 MB
- engine: 16.8 MB
- characters: 16.1 MB
- interiors: 7.4 MB
- audio: 6.7 MB
- ui: 1.5 MB
- gameplay: 1.3 MB
- vehicles: 0.5 MB
- narrative: 0.0 MB

## Top 30 owners

| MB | of which ArrayBuffers | owner |
|---|---|---|
| 74.4 | 74.4 | scene · hairNear |
| 20.5 | 19.4 | scene · (concatenated string) |
| 12 | 0 | sim · AgentGrid (src/sim/network.ts) |
| 10.9 | 9.6 | scene · world/chunk# |
| 10.2 | 10 | engine · Physics (src/physics/Physics.ts) |
| 7.4 | 1.7 | interiors · Interiors (src/interiors/runtime/Interiors.ts) |
| 7.1 | 7 | characters · AnimLibrary (src/characters/anim/AnimLibrary.ts) |
| 6.6 | 6.5 | characters · BodyModel (src/characters/body/BodyModel.ts) |
| 4.7 | 4.6 | scene · crowd/(concatenated string) |
| 4.2 | 2.6 | audio · AcousticGeometry (src/audio/acoustics/geometry.ts) |
| 3 | 2.4 | scene · vehicle-traffic |
| 2.9 | 2.2 | engine · World (src/world/World.ts) |
| 2.9 | 0.1 | sim · Network (src/sim/network.ts) |
| 2.5 | 0.3 | engine · Storefronts (src/world/Storefronts.ts) |
| 2.4 | 0 | scene · vehicle-warmup/(concatenated string) |
| 2 | 1.9 | scene · (concatenated string)/cell_back |
| 2 | 0 | sim · Simulation (src/sim/index.ts) |
| 1.4 | 1.3 | scene · (concatenated string)/cell_gym |
| 1.2 | 1.2 | characters · HeadLibrary (src/characters/heads/rocketbox.ts) |
| 1 | 0 | ui · RouteGraph (src/ui/map/Route.ts) |
| 1 | 0 | audio · Ambience (src/audio/world/ambience.ts) |
| 0.9 | 0.8 | audio · AssetBank (src/audio/assets/bank.ts) |
| 0.9 | 0 | engine · StreetFurniture (src/world/StreetFurniture.ts) |
| 0.8 | 0 | scene · vehicle-warmup/vehicle-fire |
| 0.7 | 0 | characters · CrowdRenderer (src/characters/crowd/CrowdRenderer.ts) |
| 0.6 | 0 | gameplay · FurnitureStream (src/gameplay/props/furniture.ts) |
| 0.6 | 0.6 | sim · Memory (src/sim/memory.ts) |
| 0.5 | 0 | scene · (concatenated string)/(concatenated string) |
| 0.5 | 0.5 | audio · Dispatch (src/audio/world/dispatch.ts) |
| 0.4 | 0 | sim · ParkedCars (src/sim/parked.ts) |

## Unattributed, by type:constructor

- 773.9 MB native:system / JSArrayBufferData
- 32.2 MB native:system / ExternalStringData
- 18.1 MB array:(object elements)
- 14.3 MB code:system / InstructionStream
- 13.7 MB array:
- 12.5 MB object:Object
- 11.5 MB number:heap number
- 10.0 MB object:OperatorNode
- 7.8 MB object:NodeUniform
- 6.5 MB object:NumberNodeUniform
- 6.4 MB object:ConstNode
- 5.0 MB native:blink::HeapHashTableBacking<blink::HashT
- 4.6 MB object:TextureNode
- 3.9 MB code:system / TrustedByteArray
- 3.8 MB native:system / CppGCManaged (WasmNativeModule)

## Unattributed ArrayBuffers, grouped by retainer path

- 163.3 MB ×5315  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 37.1 MB ×948  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.normal ← BufferGeometry.morphAttributes
- 36.3 MB ×936  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← Array.[i] ← Object.position ← BufferGeometry.morphAttributes
- 35.6 MB ×1825  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 31.3 MB ×1  ArrayBuffer.backing_store ← Memory.hidden ← Object.memory ← system / Context / scope .QI ← __wbindgen_object_drop_ref.context ← system / WasmImportData.hidden
- 27.3 MB ×76  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Object.position ← InstancedBufferGeometry.attributes
- 24.7 MB ×2  ArrayBuffer.backing_store ← Float32Array.buffer ← .i ← cavitySteps.parameters_and_registers ← .i ← cavitySteps.parameters_and_registers
- 24.7 MB ×2  ArrayBuffer.backing_store ← Float32Array.buffer ← .i ← blur3.parameters_and_registers ← .i ← cavitySteps.parameters_and_registers
- 18.5 MB ×49  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← NodeSampledTexture._texture
- 16.9 MB ×32  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← Array.[i] ← RenderObject.vertexBuffers ← LightsNode.i / part of key (LightsNode ) -> value (RenderObject ) pair in WeakMap (table )
- 16.0 MB ×72  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.c
- 13.7 MB ×216  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.position
- 13.5 MB ×68  ArrayBuffer.backing_store ← Uint8Array.buffer ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i]
- 13.3 MB ×90  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← (object elements).i ← Array.elements ← CompressedTexture.mipmaps
- 13.3 MB ×60  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedTexture.mipmaps ← Object.albedo
- 12.9 MB ×204  ArrayBuffer.backing_store ← Float32Array.buffer ← BufferAttribute.array ← (object elements).i ← Array.elements ← Object.normal
- 11.8 MB ×5  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture
- 11.8 MB ×29  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← TextureNode._value
- 10.7 MB ×34  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture
- 8.7 MB ×18  ArrayBuffer.backing_store ← Float32Array.buffer ← InterleavedBuffer.array ← InterleavedBufferAttribute.data ← Array.[i] ← RenderObject.attributes

## Biggest unattributed ArrayBuffers

- 31.3 MB  ArrayBuffer.backing_store ← Memory.hidden ← Object.memory ← system / Context / scope .QI ← __wbindgen_object_drop_ref.context ← system / WasmImportData.hidden ← system / WasmDispatchTableForImp.hidden ← system / WasmTrustedInstanceData.dispatch_table_for_imports
- 12.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← .25 ← cavitySteps.parameters_and_registers ← .4 ← cavitySteps.parameters_and_registers ← .4 ← cavitySteps.parameters_and_registers
- 12.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← .27 ← cavitySteps.parameters_and_registers ← .4 ← cavitySteps.parameters_and_registers ← .4 ← cavitySteps.parameters_and_registers
- 12.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← .4 ← blur3.parameters_and_registers ← .74 ← cavitySteps.parameters_and_registers ← .4 ← cavitySteps.parameters_and_registers
- 12.3 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← .3 ← blur3.parameters_and_registers ← .74 ← cavitySteps.parameters_and_registers ← .4 ← cavitySteps.parameters_and_registers
- 10.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 9.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i] ← Float32Array.[i]
- 9.8 MB  ArrayBuffer.backing_store ← Float32Array.buffer ← Object.data ← TextureSource.data ← DataArrayTexture.source ← Object.texture ← BufferGeometry.23 / part of key (BufferGeometry ) -> value (Object ) pair in WeakMap (table ) ← Object.body
- 6.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← TextureSource.data ← DataTexture.source ← NodeSampledTexture._texture ← Array.[i] ← BindGroup.bindings
- 5.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 5.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 4.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Object.data ← Array.[i] ← CompressedArrayTexture.mipmaps ← NodeSampledTexture._texture ← (object elements).0 ← Array.elements
- 4.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 4.0 MB  ArrayBuffer.backing_store ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i] ← ArrayBuffer.[i]
- 4.0 MB  ArrayBuffer.backing_store ← Uint8Array.buffer ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i] ← Uint8Array.[i]

## three RenderObjects by object (DETACHED = the object is no longer under the Scene: removed without geometry.dispose())

Detached: 7336 render objects, 93.9 MB of geometry buffers (each geometry counted once per group).

- 10.3 MB · 241 RO · 20 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/FadeLOD/Group/veh-morph | obj Mesh name="veh-morph" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 10.3 MB · 98 RO · 20 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/FadeLOD/Group/veh-morph | obj Mesh name="veh-morph" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 10.3 MB · 339 RO · 20 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/FadeLOD/Group/veh-morph | obj Mesh name="veh-morph" | material NodeMaterial "ShadowMaterial" | geometry ""
- 8.2 MB · 394 RO · 118 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/FadeLOD/Group/Group/veh-morph | obj Mesh name="veh-morph" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 8.2 MB · 532 RO · 118 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/FadeLOD/Group/Group/veh-morph | obj Mesh name="veh-morph" | material NodeMaterial "ShadowMaterial" | geometry ""
- 6.6 MB · 57 RO · 56 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material SkinNodeMaterial "" | geometry ""
- 6.2 MB · 39 RO · 28 geometries · DETACHED (root Mesh "buildings") · buildings | obj Mesh name="buildings" | material NodeMaterial "ShadowMaterial" | geometry ""
- 5.8 MB · 63 RO · 44 geometries · DETACHED (root SkinnedMesh "") · SkinnedMesh | obj SkinnedMesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 5.2 MB · 138 RO · 78 geometries · DETACHED (root Group "(concatenated string)") · (concatenated string)/FadeLOD/Group/Group/veh-morph | obj Mesh name="veh-morph" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 5.0 MB · 19 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "(concatenated string)" | geometry ""
- 5.0 MB · 5 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material MeshPhysicalNodeMaterial "(concatenated string)" | geometry ""
- 5.0 MB · 72 RO · 1 geometries · IN SCENE · Scene/(concatenated string)/FadeLOD/Group/Mesh | obj Mesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 3.3 MB · 79 RO · 66 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 3.1 MB · 50 RO · 50 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material MeshStandardNodeMaterial "" | geometry ""
- 2.9 MB · 21 RO · 12 geometries · DETACHED (root Mesh "props") · props | obj Mesh name="props" | material NodeMaterial "ShadowMaterial" | geometry ""
- 2.9 MB · 75 RO · 25 geometries · IN SCENE · Scene/vehicle-traffic/InstancedMesh | obj InstancedMesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 2.1 MB · 108 RO · 37 geometries · IN SCENE · Scene/crowd/Mesh | obj Mesh name="" | material NodeMaterial "ShadowMaterial" | geometry ""
- 2.0 MB · 50 RO · 50 geometries · IN SCENE · Scene/vehicle-traffic/traffic-paint | obj InstancedMesh name="traffic-paint" | material MeshStandardNodeMaterial "" | geometry ""

