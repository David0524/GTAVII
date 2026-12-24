# Recorded draws: one page for engine's review

**Status: trial, off by default.** The exact picture comparison has not finished and WebGL2 has not been run. Please don't merge yet; review the approach.

| switch | effect |
|---|---|
| `?lean=1` | refresh only what changed (src/render/leanDraw.ts) |
| `?recorded=1` | the above, plus replayed draws and flat matrix updates (src/render/recordedDraws.ts) |

## Why
On foot on High, every draw takes three's full refresh: about 690 draws and 47,000 node updates a frame. three's "nothing changed" check gives up on any material with a node graph.

Measured at bab88684 (WebGPU, GPU work dropped, five interleaved pairs in one page): render 21.4 -> 16.0 ms, loop 29.4 -> 23.4 ms, buffer writes about 2,790 -> 930 a frame. That covers static systems only. Cars, people and the matrix pass came later and are not timed.

## How
1. **Shared values once a pass.** Camera, lights, fog, cascades and clocks are evaluated once per pass, then compared with the last pass. A change marks every object that uses them for an update.
2. **Own values by comparison.** World matrix, material values, geometry versions, textures and instance table are compared with what was last sent. Equal means no work. Nothing is flagged static by hand.
3. **One recorded command per opaque draw** (WebGPU: a render bundle of one draw), replayed at the start of the pass. Culling stays per object. See-through objects always take three's normal path. On WebGL2 the same list calls `backend.draw`.
4. **Before each replay** the material, its version, geometry, counts, pipeline, bind groups and buffers are compared. Any difference: normal path that frame, then a new record.
5. **Matrices** are recomputed only for nodes whose position, rotation, scale or parent changed.

## What it replaces in three, at run time (no file in node_modules is changed)
`renderer._renderObjectDirect`, `renderer.drawingPipeline` (three's own hook), `backend.beginRender`, `bindingUtils.updateBinding`, `attributes.update`, and `updateMatrixWorld` on the scene's top-level objects.

## Safeguards
- It installs only on three r187 with every function it needs present; otherwise three's path stays, with a console warning.
- `tests/leanInternals.test.ts` holds the hashes of the 20 three files it depends on and fails if one changes.
- If preparing or replaying a draw throws, that pass is drawn the normal way and the feature stays off for the session, with one warning. This path has not been exercised yet.
- `tests/flatMatrices.test.ts`: world matrices equal three's bit for bit over 1,500 random steps.

## Always on, whatever the switch
- Clock, sun, night and wind uniforms sit in three's shared render group (src/render/frameUniform.ts). This changes shader source, so shader keys change.
- Shop plugs no longer use `DynamicDrawUsage` (World.ts); `applyPlug` sets `needsUpdate`.

## Questions for engine
1. `buildBudget` wraps `_renderObjectDirect`. It must be installed after this. Can an object that was drawn once be held back again later? A replay would still draw it.
2. Does anything change a material's `side`, `blending` or depth flags without `needsUpdate`? One object per material is checked each pass, not all.
3. Does anything write a buffer attribute without `needsUpdate`? It would no longer reach the card.

## Still to prove
Exact pictures with a moving camera, rain, night, interiors, glass, shadows, and objects appearing, vanishing or changing material; 30 minutes of play for stale draws and memory; WebGL2; PERF's independent before and after.
