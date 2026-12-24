# Recorded draws: one page for engine's review

**Status: trial, off by default.** First exact pictures match on WebGPU at noon; night, rain, interiors, WebGL2 and long play are not done. Engine has reviewed the approach (12-24): go on as a trial, not the default.

| switch | effect |
|---|---|
| `?lean=1` | refresh only what changed (src/render/leanDraw.ts) |
| `?recorded=1` | the above, plus replayed draws and flat matrix updates (src/render/recordedDraws.ts) |

## Why
On foot on High, every draw takes three's full refresh: about 690 draws and 47,000 node updates a frame. three's "nothing changed" check gives up on any material with a node graph.

Measured at bab88684 (WebGPU, GPU work dropped, five interleaved pairs in one page): render 21.4 -> 16.0 ms, loop 29.4 -> 23.4 ms, buffer writes about 2,790 -> 930 a frame. That covered static systems only.

At 8a791a8a, with cars, the matrix pass and engine's safety rules, 8 interleaved pairs: render 14.7 -> 10.0 ms, loop 19.5 -> 14.3 ms (every pair lower), writes about 2,800 -> 960, 457 of 655 draws replayed. Replaying people (draw callbacks) came later and is not timed.

Pictures, WebGPU, noon, four views, loop stopped, sun, fog and lamps changed between views, build 19f6289a's parent line before the safety rules: two views identical; in the other two on/off differs by 16-18 and 67-80 pixels where two off pictures differ by 15 and 72.

## How
1. **Shared values once a pass.** Camera, lights, fog, cascades and clocks are evaluated once per pass, then compared with the last pass. A change marks every object that uses them for an update.
2. **Own values by comparison.** World matrix, material values, geometry versions, textures and instance table are compared with what was last sent. Equal means no work. Nothing is flagged static by hand.
3. **One recorded command per opaque draw** (WebGPU: a render bundle of one draw), replayed at the object's own place in three's sorted list. Culling stays per object and the drawing order is three's own: replaying everything first changed scattered pixels where two surfaces share a depth (WebGPU, night, aerial view: 549 of 57,600). See-through objects always take three's normal path. On WebGL2 the same list calls `backend.draw`.
4. **Before each replay** the material, its version, geometry, counts, pipeline, bind groups and buffers are compared. Any difference: normal path that frame, then a new record.
5. **Matrices** are recomputed only for nodes whose position, rotation, scale or parent changed.

## What it replaces in three, at run time (no file in node_modules is changed)
`renderer._renderObjectDirect`, `renderer._renderObjects`, `renderer.drawingPipeline` (three's own hook), `bindingUtils.updateBinding`, `attributes.update`, and `updateMatrixWorld` on the scene's top-level objects.

## Safeguards
- It installs only on three r187 with every function it needs present; otherwise three's path stays, with a console warning.
- `tests/leanInternals.test.ts` holds the hashes of the 20 three files it depends on and fails if one changes.
- If preparing or replaying a draw throws, that draw and all later ones go the normal way and the feature stays off for the session, with one warning. This path has not been exercised yet.
- `tests/flatMatrices.test.ts`: world matrices equal three's bit for bit over 1,500 random steps.

## From engine's review
- **People and detailed buildings replay whole or not at all**, so a part still waiting for its shader never leaves a body without a head. Buildings also need `builds.shown(root)` once 9.4's build budget is merged: **not wired yet**.
- **Material flags** (side, blending, depth, alpha) are compared at every replay.
- **`DynamicDrawUsage` data goes up only when its version moved**, unlike in three. Every writer named in the review was read: all set `needsUpdate` (traffic.ts through `upload()`), so nothing relies on three's constant re-sending. `lean.audit` hashes arrays to catch one that doesn't. `lean.trustVersions = false` restores three's rule.
- A unit falls back as a whole only for a part that has not been drawn with its present material and geometry, so a see-through pane no longer sends a whole building the slow way.

## Always on, whatever the switch
- Clock, sun, night and wind uniforms sit in three's shared render group (src/render/frameUniform.ts). This changes shader source, so shader keys change.
- Shop plugs no longer use `DynamicDrawUsage` (World.ts); `applyPlug` sets `needsUpdate`.

## Questions for engine
1. `buildBudget` wraps `_renderObjectDirect`. It must be installed after this. Can an object that was drawn once be held back again later? A replay would still draw it.
2. Does anything change a material's `side`, `blending` or depth flags without `needsUpdate`? One object per material is checked each pass, not all.
3. Does anything write a buffer attribute without `needsUpdate`? It would no longer reach the card.

## Still to prove
Exact pictures with a moving camera, rain, night, interiors, glass, shadows, and objects appearing, vanishing or changing material; 30 minutes of play for stale draws and memory; WebGL2; PERF's independent before and after.
