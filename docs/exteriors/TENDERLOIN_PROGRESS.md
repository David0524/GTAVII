# The Tenderloin's fronts: progress

## Board 1, the Corwin's block (Dec 24): `shots/exteriors/tenderloin/corwin_block.jpg`

Shot in the running game on High, in a local build: engine 654e2fa9, `exteriors_heroes.patch`, this branch's exteriors, and one line in `slice.ts` that
opens the lobby bay (interiors has been asked for it). The sim runs; only the HUD is hidden.

**Built:** Hotel Corwin (after 1261 Broadway, which really stands there), 1250 Broadway, the old Grand Hotel and the loft beside it, 24 more
row-kit fronts on W 31st, Broadway and Sixth, painted signs with narrative's names.

**Checked:** no gaps at any detail level in the named buildings, one of 6 cm² in a row front (954, Ultra only). On KIT 1: `exteriorsClosed` and
`drawnKeys` pass, and so do `heroCut` and `heroSigns` in an engine tree with the fronts patch (111 of 111). WebGPU: 3 pictures, no errors, no lost device.
The board was shot before KIT 1; two views shot again since look the same.

**For the merge:** `npx tsx tools/interiors/shopsOff.ts 3975` (interiors' tool), in the same merge that brings these fronts in, not before. Shared-file
changes for the first chat are in `docs/patches/kit_from_tenderloin.patch`, against KIT 1.

**Still wrong**
1. Weight: 207k to 213k exteriors triangles in the two views shot on KIT 1, with this block and Madison Square in (289k to 296k on the board, which also had Herald Square); 183k to 188k shadow casters against a target of 3k. See the plan.
2. Interiors' generated shopfronts stand inside my shop windows, so doors and frames show twice. They have the bay table.
3. The Corwin's smooth stone is lumpy up close; the texture is shared with the other areas.
4. The Grand's front reads too even: its pavilions need more depth, and its two flat signs (IMPORTERS, TRANSIENT · WEEKLY) crowd the shop signs below.
5. The neon doesn't blink. The glow material has no per-sign flicker; the light inside Teddy's room does blink.
6. The street is too clean for the place: no hand trucks, crates or bales yet.
7. Far buildings on Sixth and north on Broadway are still the game's plain blocks.
8. Collision and the far view keep the old shapes of 1250 Broadway and the Grand (`ENGINE_REQUEST_MASSING_TENDERLOIN.md`).
9. Ultra hasn't been looked at. No golden-hour picture on WebGPU.

## Board 2, the opening walk (Dec 24): `shots/exteriors/tenderloin/opening_walk.jpg`

**Built:** Gilsey House, Hotel Breslin, the Johnston and Baudouine buildings, and the row fronts from W 27th to W 31st with the ends of the side
streets: 58 row buildings and 7 named ones in this area so far.

**Checked:** kit tests pass (closed 2, warm-up 1), no ray gets through the round corners. Hero tests passed 184 of 184 before the last small change to
the round corners' windows. WebGPU: 2 pictures, no errors, no lost device.

**Still wrong**
1. Weight on High: 298k to 336k exteriors triangles in these views, without Herald Square in the build; 270k to 305k shadow casters. The loader changes are the first chat's.
2. Gilsey House is simplified: single wide windows where the real ones are in three parts, and no paired columns.
3. The Johnston's dome and the Baudouine's temple can hardly be seen from the sidewalk below them.
4. Shut roll-down gates look blue and blotchy in the shade (shared material).
5. The Corwin's three notes still stand: lumpy stone, the Grand's front, no blinking neon.
6. No hand trucks, crates or bales. No Ultra picture.

## The rest of the district (Dec 24, not a finished board yet)

**Built:** 321 buildings, 8 of them named. New: Hotel Martingale (the Martinique) and the row fronts of W 27th to W 33rd, Sixth and Seventh, with
narrative's trade names. Fifth Avenue's fronts belong to the sixth exteriors chat.

**Oversight's notes, done:** cut stone at half its relief (`limestone_smooth` is the fourth chat's fix, taken over; `limestone` and `stone` follow it); the
Grand's pavilions stand forward and its signs moved; the Corwin's neon goes dark a third of every 3.7 s.

**Checked:** hero tests 564 of 564. `exteriorsClosed` passes on every front (3 of 3). It first failed on nine buildings; measured, those cracks were 0.004 to
0.058 mm, the rounding of 32-bit coordinates where a test ray ran exactly along a shared edge, so the checker now allows 0.2 mm and a new test proves it
still reports a pane 3 cm short. WebGPU: the flower market renders since the neon shader changed; the neon itself has not been seen there yet.

**Still wrong**
1. Weight on High: 370k to 502k exteriors triangles a view and 345k to 471k shadow casters. Over the limit in every view until the loader leaves
   hidden fronts out.
2. The flower market has names but no stalls, boxes or plants. Narrative's painted wall ads are not up yet.
3. Heights: all 313 row buildings compared with the laser survey; 58 disagree by 4 m or more and keep the game's heights. The 21 worth a look are in
   `ENGINE_REQUEST_MASSING_TENDERLOIN.md`.
