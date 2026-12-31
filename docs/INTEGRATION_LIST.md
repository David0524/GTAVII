# What is in claude/integration-74, and what is not

**Unreal is off (docs/PLAN.md on claude/awesome-keller-i9tmmu, December 30, 2026). The build goes on here: our own engine, grown from this game. Order and state are at "Next steps" below; the tables of areas and branches above it are from December 24 and older than the steps.**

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

## The KIT step (12-30)

In: building kit 1.4 and 1.5 (exteriors 1, dad6779a6), Tenderloin 219cf35b2, plants b01aa98e, engine 9475ebe76 + 1f28867a0 (carts, wait for the near street) + fe599fe89 + the
asyncLinks part of 8c61db540, look critic's low-contact shade and headlight pools (037bd05f7), 15X's lamp saving by day, neutral HDR on Low without the baked light,
239 blocked street doors repaired (119 open, 120 closed; tests/doorsOpen), new light for Madison, W 23rd, Corwin and W 28th.
Tests: 2393 unit and 405 gameplay pass, 0 fail. New Game passes on WebGPU High and on WebGL2 High and Low: every front within 120 m is there at the first picture.
Pictures: shots/integration/kit/high.jpg, low.jpg, new_game.jpg, ultra.jpg.
WebGPU Ultra at noon in four places from W 23rd to Times Square: 0 graphics errors, 0 refused, 0 wrong shaders. Broadway north of Greeley Square, where fronts stayed away on Low after a visit to the
square: complete in all four visits. The empty picture at the start: loading's test says cured; not called so before playtest's eight High starts.
The parking lot at Broadway and W 31st is not in yet: its houses go with engine's third batch.
Low against c96fa64fc in six pictures here (software renderer, not a timing): draws 215 to 254 against 221 to 259, triangles -4% to +6%, main-thread drawing no slower. Timing (timing chat, against c96fa64fc): Low standing -2.2% a frame, -3.0% main thread, on a walk -1.6% and -1.6%: passes. High -0.4% and +1.0%: passes; Sixth Avenue at W 30th on High main thread +5.0%, two visits only, to be measured again.

## Small step 1 on the KIT (12-31; PASSED: WebGPU High, WebGL2 High and Low, empty frames 0 on both)

In: a drawing the graphics device refuses is built anew (engine eceaaff90), the street lamps' glow sits on the lamp (streets), rooms built before the street sim are kept (sim fd8cf0e7c: no session without rooms any more).
Measured: 2,401 unit and 405 gameplay tests, 0 fail; 8,846 rooms known in every start; 0 refused pipelines on WebGPU. The New Game check now also gets into a parked car, drives, gets out with F and walks.
Seen, still wrong: trash bags read as glass on WebGPU High (streets). Frame times: timing measures it. Pictures: shots/integration/step1.

## The crowd step (12-31; PASSED: WebGPU High and Ultra, WebGL2 High and Low; released by oversight)

In: crowd d662845d1 (194 people, all of them read as adults; long coats only from 1.70 m up; real shoes), hair 5dac7624d, movement e7a51d3fe, night light for four blocks (fe11c97b7), the Arden's and the Corwin's traced light, smooth street steam (weather), round curb corners at Fifth and W 23rd, grown mannequins, no flash between a front and its house (small step 2, engine's shell swap).
Measured: 2,528 unit, 405 gameplay, 10 neck tests, 0 fail; 0 WebGPU errors, 0 refused pipelines. Frame times: timing measures it. Pictures: shots/integration/crowd.
Known faults: loose tufts off short dark curls at 1 m; a bald man (seed 2400497856) with a gray sideburn alone on the cheek (both hair). The cream dress on the Corwin's sofa ends at the knee with a ragged edge (crowd). Greeley Square: a walker comes within 1 m of the camera (sim). Low in rain: one dress like a cone, torn white cuffs on a checked coat (crowd). Pink neon light on the walls at Broadway and W 29th at night (baked light).

## The vehicles step (12-31; PASSED: WebGPU High, WebGL2 High and Low, hands run no worse than before)

In: vehicles fc837f1c5. Measured: 2,547 unit and 405 gameplay tests, 0 fail; 0 refused pipelines; timing: frame -5.1%, main thread -0.6% (first reading). Pictures: shots/integration/vehicles.
Hands run on Low (every control of the player by real keys): 15 work, among them ladder, vault, car in and out, save and Continue. Not working, before this step too: a counter inside a shop opens nothing (no goods written for ordinary shops: comes with the story step), a stalled hot-wire holds nobody up because a parked car's engine already runs (gameplay). No key to sit down yet.
Known fault: while climbing at 186 Fifth the camera stands inside the shop (movement).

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
| on Low, by day, most shop windows are plain gray panes; at dusk most show goods, a few stay plain | Sixth Ave at W 30th and W 28th; shots/integration/kit/low.jpg | exteriors 1 | better than on 12-25, told 12-30 |
| on Low shirts end in ragged points over the waistband near the camera | Greeley Square, camera streets' greeley; shots/integration/streets/low_ragged_shirts.jpg | characters | told 12-25; to be looked at again in the crowd step |
| at the moment of control the near houses can still be plain for a few pictures | New Game on a very slow machine, WebGPU High | engine | told 12-25 |
| seated guests in the diner look too small | the diner | crowd | in the making 12-25; no pictures with seated people until then |
| too much shop light at night on High: the bake reads the kit's shop hours as window width | Madison, W 23rd, Corwin, W 28th; W 23rd's sidewalk about 174 where 100 to 130 is wanted | baked light | bakes the four blocks again on this commit |
| the Corwin's lobby is lit by its simple light: its traced light no longer fits the room ("stale or missing file for interior.corwin_lobby") | near the Hotel Corwin, High | interiors | told 12-30; to be baked again with the map step |
| some mannequins in short flared dresses can be taken for girls (hard rule: no children) | show windows on Fifth | exteriors 2 | fixed (f8813dd96), in the next push |
| a plume of steam from the street breaks into a coarse checker pattern at the right edge of the first view | New Game, High; also in c96fa64fc | weather | their newest Steam.ts alone doesn't cure it (shots/integration/people/plume_checker_4x.png) |
| the low hoop fence is gray at noon on Low; a plane tree stands on the fence line | Greeley Square, camera greeley | vegetation | told 12-30 |
| the hot dog cart's steam is a large round gray ball | New Game, Madison Square; shots/integration/kit/new_game.jpg | vehicles | cured in the crowd step, seen in a New Game on High |
| New Game on a machine without a graphics card: the wait for the near street gave up after 60 s; the pictures were complete all the same | WebGPU High | engine | to be seen on a real card |

## Next steps, in order (oversight, 12-31)

(in) KIT, small step 1, the crowd with small step 2, ladders repaired, vehicles. Then, one at a time:
1. crowd's clothing colors 2266acc9b 3. shared materials for people (characters; hair's two repairs with it) 4. weather's half-size rain smear 7bf2b9e56
5. MAP: engine's third batch, Herald, Garment, kit e8ff41dcc, interiors 960318eca 6. walls: rooms closed toward the next room, interiors aff9e5f8ae 7. LIGHT: baked light 75469d307 or newer, baked on the map (its cost is open) 8. (sim: 7317dcbaf comes with the story, the newer one with Times Square)
9. STORY: one mission branch (mission play leads the merge), UI's shops, narrative, audio 799fde144; five missions are played on the joined build before it is pushed
10. 42nd St 11. Fifth 12. streets' new road 13. Times Square 1e6fa070d with streets' ground north of W 46th 14. engine's next map with Garment's new fronts, exteriors 3, Greeley Square and Chelsea.
Small step 3 (322 to 354 MB less) and kit 5ba1d1efe in between, after the map. Then vegetation, weather, the four cutscenes.
Every step: the merge read with tools/integration/lostLines.py, all tests, New Games on WebGPU High and WebGL2 High and Low, and the hands run.
Not to be taken: exteriors 1's new window panes (cfe203936, lost a side-by-side); gameplay 82a797134 and 3c1d288b2, any gameplay or UI state without 7e42f57c6 (F gets nobody out of a car).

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
