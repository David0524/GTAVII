# The Tenderloin's fronts: progress

## Board 1, the Corwin's block (Dec 24): `shots/exteriors/tenderloin/corwin_block.jpg`

Shot in the running game on High, in a local build: engine 654e2fa9, `exteriors_heroes.patch`, this branch's exteriors, and one line in `slice.ts` that
opens the lobby bay (interiors has been asked for it). The sim runs; only the HUD is hidden.

**Built:** Hotel Corwin (after 1261 Broadway, which really stands there), 1250 Broadway, the old Grand Hotel and the loft beside it, 23 more
row-kit fronts on W 31st, Broadway and Sixth, painted signs with narrative's names.

**Checked:** no gaps at any detail level in the named buildings, one of 6 cm² in a row front (954, Ultra only). The kit's closed test passes. Hero tests
pass, 183 of 183, once the second chat's `herald_heroCut_test.patch` is in; without it 6 of mine and 29 of Herald Square's fail.
WebGPU: 3 pictures, no errors, no lost device.

**Still wrong**
1. Weight: 276k to 314k exteriors triangles a view with only this block built, and 250k to 290k shadow casters against a target of 3k. See the plan.
2. Interiors' generated shopfronts stand inside my shop windows, so doors and frames show twice. They have the bay table.
3. The Corwin's smooth stone is lumpy up close; the texture is shared with the other areas.
4. The Grand's front reads too even: its pavilions need more depth, and its two flat signs (IMPORTERS, TRANSIENT · WEEKLY) crowd the shop signs below.
5. The neon doesn't blink. The glow material has no per-sign flicker; the light inside Teddy's room does blink.
6. The street is too clean for the place: no hand trucks, crates or bales yet.
7. Far buildings on Sixth and north on Broadway are still the game's plain blocks.
8. Collision and the far view keep the old shapes of 1250 Broadway and the Grand (`ENGINE_REQUEST_MASSING_TENDERLOIN.md`).
9. Ultra hasn't been looked at. No golden-hour picture on WebGPU.
