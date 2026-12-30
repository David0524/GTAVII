# What is in claude/integration-74, and what is not

**Frozen on December 25, 2026 at c96fa64fc: the game moves to Unreal Engine (docs/unreal-handover/STATE.md). The steps listed below as next are not taken in the browser.**

Updated with every push. "Newest" is the newest commit on the owner's branch when this list was written (12-24, 18:08 UTC), not a promise that it passed.
"Tested by the owner" is what the owner reported; nothing counts as tested here until it is in the build.

## Areas (building fronts), in the order they go in

| # | area | branch | newest | in the build | tested by the owner | what blocks it |
|---|---|---|---|---|---|---|
| 0 | Madison Square, W 23rd | exteriors-madison-sq | a83d04358 | yes, KIT 1.3 (454bda82e) | | newer work waits for KIT 1.4; clash in tests/heroInstall.test.ts |
| 1 | Tenderloin, W 27th to W 33rd, Fifth to Seventh | exteriors-tenderloin-74 | 02e4d2bf3 | yes | 920 + 11 pass | newer ground floors on the branch wait for the kit owner |
| 2 | Herald Square, W 34th, Penn | exteriors-herald-74 | 3b34e2609 | no; merged locally with all rooms | front tests pass; full suite not since 1d7c9d01e | waits for KIT 1.4's brick, or goes without. Open with engine: old collision above ten lowered buildings, Post Office steps |
| 3 | Garment District, W 35th to W 40th | exteriors-garment-74 | 0cc1d4211 | no; merged locally on Herald | 4905 pass, 1 fail (neck, fixed here) | its turn after Herald |
| 4 | Fifth and Madison from W 27th, Empire State | exteriors-fifth-74 | 271dc10c7 + two patches of 3e696ab34 | no; merged locally, goes BEFORE Herald | 812 + 371 pass, 0 fail | tests and pictures; the 277 corner stays out |
| 5 | 42nd St, Bryant Park, Fifth above 35th | exteriors-42nd-74 | e1bd12ffa | no | not given yet | after Fifth; engine: yes except FacadeMaterial.ts and meshBuilder.ts, which need Low within +2% |

Houses 64, 1344, 2631, 2653 (Eighth Ave, south of the middle of W 40th): built by Garment since ced963e63; 42nd has taken them out. Six on Seventh Ave (577, 1744, 2070, 2525, 3853, 5163): Herald's; Tenderloin's versions go off with Herald's step.

## Rooms and sound of those areas

| part | branch | newest | in the build | what blocks it |
|---|---|---|---|---|
| rooms, all areas, both interiors chats | interiors-herald | 9c1f17ab9 | no; merged locally with Herald | goes in with Herald |
| sound, Tenderloin | audio-tenderloin-74 | b70241ca4 | no | refresh by its owner on this build |

## Baked light by block (public/data/gi/blocks.json)

| block | commit | in the build |
|---|---|---|
| madison | 759d4f8f2 | yes, new format |
| corwin | 63c6c54c4 | yes |
| w23 | dfa18dbc8 | no; next to Herald |
| times42, timesnorth | f76fdc494, 2b0873727 | no; need 42nd's buildings |

## The stack (in the build since 12-24, 18:14 UTC; 029681ec6: passed WebGPU High and Low, but A BASE ONLY WITH THE FIX for returning fronts, which comes with the next push)

W 33rd and its lanes (streets f76f126ba), baked light 4ef575e6 + 759d4f8f2, room light 682f65fac, engine 9.4.2 (60d39b9a3), clear air, UI's opening layout (d993dd5f6, that file only).

## Since the stack: the Tenderloin step (12-24, 22:45 UTC; for pictures only until timing and WebGPU are in)

Tenderloin f22b843f1 + 02e4d2bf3 with the Corwin's baked light, hair cb6fda181, faces e179ee8be, streets 76bd4a608. Fixes: fronts and curbs missing for up to
600 frames after leaving a street and returning (in every build since KIT 1.2: now back within about 60 frames), start-up error in traffic, fire-escape shadows past 110 m.

## The 9.4.3 step (12-25; for pictures only until both graphics systems and timing are in)

Engine 9.4.3 (421f10356), loading 7086c3e65 + ce329b842's opening wait, neck fix 8e61998eb, skyline and streets past the edge (exteriors 4, ?fringe=0), cigar store
door 13d09da82, ?story=0 for pictures. Fix: a tile waiting for its fronts keeps its real ground (High on WebGPU began on black). Build with `npm run build` or
`build:fast`: a bare `vite build` leaves out loading's first files.

## The light step (12-25, 5b1ace231; PASSED on both graphics systems, Low and High; only the timing numbers are still to come)

Look critic's light 96cb494c9 (hues kept, a real white, brighter shade by day), bus riders (15X: 120-205 ms a bus down to about 17), car paint 78153b1f7,
PERF's cheaper Low ground d02786bc5 (?groundlite=0 for before). Seen: New Game on High and Low (WebGL2) pass; Low at noon, in rain and at night; High at noon and
golden hour. Tests before the Low ground: 1862 unit, 405 gameplay, all pass; 37 ground tests with it; the whole suite passed with it on the Fifth branch, but for one
timing test that passes alone. New Game on High and the High pictures were taken before the Low ground, which High does not use.
Seen since the push, all with ?look=hdr&gi=1: Low at noon, 19:15, in rain and at night in three places and New Game (WebGL2); High at night, in rain and in a diner; New Game on
WebGPU High here, Low and High at oversight. The film look is still the default; the switch to HDR and baked light is its own commit, coming next.
Known: cars look as if they hover by day; the look critic's shadow fix comes later.

## Savings, camera, HDR default, shadows (12-25, 7e2461348; PASSED: WebGPU Low, High and Ultra at oversight, WebGPU High, WebGL2 High and Low here, rain and night on High; timing to come)

- 15X's shared values and still tables: about 10% less main thread on Low, 4 to 6% on High (15X's numbers); ?stilltables=0 for before.
- Playtest's camera 0c122ce62: no pillar in the player's first view. Engine is agreeing one version with missions; that one replaces it.
- The neutral HDR look and the baked light are the DEFAULT on Medium, High and Ultra. ?look=film and ?gi=0 are the way back. Low stays in the film look until its
  overcast light is fixed; ?look=hdr tries it there. In the HDR look the cutscenes keep their exposure but not their color tints.
- Look critic's shadow fix 92b9a89e5: sun shadows start at the feet, tires and curbs.

Tests: 1865 unit, 405 gameplay, 0 failures. New Game on High (WebGL2) without any look parameter: passes, all fronts in, first view clear.
RULES from here on: a value set once a frame is frameUniform(), not uniform(); an instanced buffer that is written sets needsUpdate, or it stands still.

## The Fifth step (12-25, 13:50 UTC; passed here on WebGL2 Low and High and WebGPU High; oversight's three WebGPU levels and timing to come)

Fifth and Madison from W 27th to 35th with the Empire State and the department store (exteriors 6, 271dc10c7), its light far version and its floodlights by the calendar (dark
until dusk on July 3, 1974); plants 225538de; the checkerboard on sidewalks from above gone (47ad59f35); loading 9066f6653, 5619da0ed, 88510b90c, cc18d7684.
Fix: on Low a set of fronts above 4 MB was never reported complete, and New Game came up without a single modelled front (buildBudget.hold). tools/integration/play.ts now fails when a front
near the player is missing. Tests: 2116 unit, 405 gameplay, 0 failures. Shop windows: ten each on Fifth and at Madison Square, no sky through any shop.

## The houses of 1974 (12-25, engine 9.4.6 cccf36c3f)

117 houses new, 59 redrawn, 54 gone, 28 lower, joined with streets' curbs and W 33rd (tools/integration/mergeTiles.py: tile section by tile section). At 22 redrawn houses the modelled front is
off until its owner has fitted it: 17 of the Tenderloin's (back with KIT 1.4), 7 on and near Fifth (2834, 4130, 319, 3934, 3981, 2835, 4030). They look plain, and on Low dark at street level;
none hangs in the air (tools/integration/frontsOffWalls.ts). Baked light for Madison, Corwin, W 23rd and W 28th done again with these houses. From vehicles: no black teeth in windshields, a
headlight beam without hard edges. From 15X: tools/perf/unmarked.ts (instance data written without saying so).
Tests: 2115 unit, 405 gameplay, 0 failures. Pictures: shots/integration/houses (20 of the redrawn houses on Low, four streets on High). Not seen on High: the redrawn houses one by one.

## The streets step (12-25)

Streets 5250a3510 with weather (Broadway W 27th to 32nd and W 35th to 42nd, Times Square's east side, the crosswalk over W 24th, Greeley Square's sidewalk, lanes, a wet street, clear air, the
newsstand's own light); baked light 15b9e197f; look critic: foot shade, car cabins and paint under cloud, Low's shop glass, the darkest values lifted, Medium's near sun shadows to 40 m; engine
c98adf4cc: WebGPU Ultra no longer black. One plane in Greeley Square moved back into its bed.
Low stayed in the film look in this step. Correction (12-30): commit c39f3d1ff says HDR with baked light costs Low 2.2 to 2.5% a frame. That was a rough measurement of mine that never checked whether
the baked light had finished loading; do not use it. Valid is the timing chat's: +21.5% with baked light, +1.8% (within noise) without, on 9bcaf1b92. ?look=hdr tries it.
Tests: 2122 of 2123 unit (camera timing, passes alone), 405 gameplay. New Game with all near fronts at control on WebGPU High (alone on the machine), WebGL2 High and Low. WebGPU Ultra at three
places: 0 errors, no wrong shader. tools/perf/unmarked.ts on Low: nothing unsaid. New Game now starts on wet asphalt. Pictures: shots/integration/streets.

## Low against 9.4, step by step (timing chat, software renderer, walk route; goal: within 5%)

| step | commit | frame against 9.4 | main thread against 9.4 | against the step before |
|---|---|---|---|---|
| the stack | 029681ec6 | +32.2% (24.9 to 37.8) | +51.4% (33.1 to 70.6) | frame +0.6%, main thread -8.6%, draws -8% |
| the Tenderloin step | 5ce7563fb | +30.4% on the walk | not split out | walk +0.9%; standing at the Corwin +22%, over the limit, being split by the timing chat |

Optimizations go in as soon as they come, ahead of new content. High on 5ce7563fb against 9.4: +14.9% (W 23rd +42% and +79%).
Start on High, WebGL2 (loading chat): on dcde3ebf5 34.4 MB before first control (goal 25; it was 132.7), textures 392 to 599 MB (limit 700, met). No build with new areas goes to players before
loading's patch is in.

## Known faults in the pushed build

| fault | where | owner | state |
|---|---|---|---|
| on Low the dark plate that closes a shop bay stops 10 to 20 cm above a sloping sidewalk | Broadway near W 29th, camera [-167, 1.7, -470] to [-182, 5, -512]; shots/integration/light/low_window_gap.jpg | exteriors 3 | told 12-25 |
| WebGPU Ultra: 78 stale links at three spots; New Game not seen since the fix | New Game | engine, oversight | c98adf4cc in; oversight tests |
| on Low the corner house's shops are closed tan and gray panels at the first view, where High has lit windows | New Game, Broadway at W 23rd; shots/integration/streets/low_shops_shut.jpg (left Low, right High) | exteriors 1 | told 12-25 |
| on Low shirts end in ragged points over the waistband near the camera | Greeley Square, camera streets' greeley; shots/integration/streets/low_ragged_shirts.jpg | characters | told 12-25; to be looked at again in the crowd step |
| at the moment of control the near houses can still be plain for a few pictures | New Game on a very slow machine, WebGPU High | engine | told 12-25 |
| seated guests in the diner look too small | the diner | crowd | in the making 12-25; no pictures with seated people until then |
| leaves turn milky white in rain, High and Low | Madison Square; shots/integration/light/rain_leaves.jpg | vegetation | told 12-25 |

## Next steps, in order (oversight, 12-25)

1. (in, passed but for timing) Light step. 2. (in, passed but for timing) Savings, camera, HDR default, shadows.
3. (in) Fifth, the Empire State, the park's plants, loading's savings, and the fix for fronts that never came in on Low.
4. (in) Engine 9.4.6's houses.
5. (in) Streets with weather, baked light, look critic's patches, engine's Ultra fix.
6. The crowd with movement, faces and hair (2a2485d84, hair 3d7e3d982): seated guests at the right height. Before KIT 1.4 (oversight).
7. KIT 1.4 (09d4c6fc6, 64cd87d93) with Tenderloin 2fcbb84be and plants b01aa98e, engine 9475ebe76.
8. Herald d2c5d1082 with interiors' joint rooms (bdc49d277 or newer, fitted to 9.4.6) and food 4f6362fdf. 9. 42nd a516e7f14. 10. Garment 66d7c986a with engine 9.4.7. 11. Chelsea 0ab1107d5.
12. Sim, gameplay's set, UI, the rest of weather. Then the four cutscenes.

## Waiting, not tied to an area

| part | newest or named | what blocks it |
|---|---|---|
| UI: rest of the opening set, help cards, newspaper, credits | d993dd5f6 | after the stack; clashes in src/main.ts |
| streets: finished newsstand, Pershing Square and Vanderbilt | 64b4a349e | with sim's next push (its lanes). Not c3296c583 (headlines give the story away), not 4d4ace130 to d625d5fc3 (withdrawn cover) |
| sim (traffic and people), with its lanes and bus stops | b2e3cbbe0 | after Herald, before characters; main thread to be timed on its own against 9.4 |
| characters, then new walks (one step after sim) | characters-74, movement-74 e2de8f818 or later | one green sha with the neck fix 46b16141c; heavy walk switched off |
| crowd release | not named | after the walks; the owner names a sha |
| full weather branch: clear air, summer of 1974, storms, dusk, wet street | 984d5b93d | its own step; Low timing first; WebGPU for the wet street not seen |
| vegetation: soft path edges, puddles, merged park draws | 225538de | after weather (puddles) and sim with streets' ground |
| engine 9.4.4 (light step) | 96d9fc5e6 | after the light patch |
| light patch, cheaper bus riders, car paint in shade | 96cb494c9, 0fe79c055, 78153b1f7 | merged locally, tests next |

## For everyone who tests on WebGPU without a graphics card

Found by the vehicles chat: the headless browser can lose its WebGPU device ("SharedImageStub: Unable to create shared image"). The game then reloads on
WebGL2 without saying so, and the "WebGPU" picture is not one.

- Every WebGPU test must read the running backend (`__T74.backend`) at the moment it takes the picture, and fail if it says `webgl2`.
  `tools/integration/six.ts` and `play.ts` do this.
- Flags that worked for the vehicles chat: `--enable-unsafe-webgpu --enable-features=Vulkan --use-webgpu-adapter=swiftshader --use-vulkan=swiftshader
  --use-angle=vulkan --disable-vulkan-surface --ignore-gpu-blocklist`
