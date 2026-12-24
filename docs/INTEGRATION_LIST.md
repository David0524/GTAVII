# What is in claude/integration-74, and what is not

Updated with every push. "Newest" is the newest commit on the owner's branch when this list was written (12-24, 18:08 UTC), not a promise that it passed.
"Tested by the owner" is what the owner reported; nothing counts as tested here until it is in the build.

## Areas (building fronts), in the order they go in

| # | area | branch | newest | in the build | tested by the owner | what blocks it |
|---|---|---|---|---|---|---|
| 0 | Madison Square, W 23rd | exteriors-madison-sq | a83d04358 | yes, KIT 1.3 (454bda82e) | | newer work waits for KIT 1.4; clash in tests/heroInstall.test.ts |
| 1 | Tenderloin, W 27th to W 33rd, Fifth to Seventh | exteriors-tenderloin-74 | 02e4d2bf3 | no; f22b843f1 merged locally, 02e4d2bf3 with the step after it | 920 + 11 pass | a return visit to W 23rd showed fronts missing; being measured |
| 2 | Herald Square, W 34th, Penn | exteriors-herald-74 | 346fe561b, then the McAlpin's crown 284740bd1 | no | 843 of 849 + 371 pass; the 4 failures (one test file) since fixed | waits for the joint rooms commit. Open with engine: collision shapes (herald_massing.json), Post Office step colliders |
| 3 | Garment District, W 35th to W 40th | exteriors-garment-74 | e9d66a87c | no | 3166 of 3167, before the last fix | must build houses 64, 1344, 2631, 2653; one full green run; engine's word on two patches |
| 4 | Fifth and Madison from W 27th, Empire State | exteriors-fifth-74 | 271dc10c7 | no | 812 + 371 pass, 0 fail | its turn; engine's word on landmark_far.patch and stand_out.patch; shopsOff 4369 in the merge |
| 5 | 42nd St, Bryant Park, Fifth above 35th | exteriors-42nd-74 | 4a09fba65 | no | not given yet | one sha with its test result (on this build); engine's word on its core files, the kit owner's on facade.ts |

Houses 64, 1344, 2631, 2653 (Eighth Ave, south of the middle of W 40th): Garment builds them, 42nd has taken them out. At the moment neither branch has them.

## Rooms and sound of those areas

| part | branch | newest | in the build | what blocks it |
|---|---|---|---|---|
| rooms, Tenderloin and story rooms | interiors-tenderloin | 554d70591 | up to fbde65d8c | one joint sha with interiors 2's room light |
| rooms, light and story rooms (interiors 2) | interiors-look-74 | 5bd2ab804 | up to 682f65fac | goes into the same joint sha; 13 clashes if taken alone |
| rooms, Herald, Tenderloin and Fifth | interiors-herald | b1edfdfee | no | lacks interiors 2's 5bd2ab804; one joint commit asked for; 14 clashes as it is |
| sound, Tenderloin | audio-tenderloin-74 | b70241ca4 | no | refresh by its owner on this build |

## Baked light by block (public/data/gi/blocks.json)

| block | commit | in the build |
|---|---|---|
| madison | 759d4f8f2 | yes, new format |
| corwin | 63c6c54c4 | no; merged locally with the Tenderloin fronts |

## The stack (in the build since 12-24, 18:14 UTC; 029681ec6: passed WebGPU High and Low, but A BASE ONLY WITH THE FIX for returning fronts, which comes with the next push)

W 33rd and its lanes (streets f76f126ba), baked light 4ef575e6 + 759d4f8f2, room light 682f65fac, engine 9.4.2 (60d39b9a3), clear air, UI's opening layout (d993dd5f6, that file only).

## Low against 9.4, step by step (timing chat, software renderer, walk route; goal: within 5%)

| step | commit | frame against 9.4 | main thread against 9.4 | against the step before |
|---|---|---|---|---|
| the stack | 029681ec6 | +32.2% (24.9 to 37.8) | +51.4% (33.1 to 70.6) | frame +0.6%, main thread -8.6%, draws -8% |

Optimizations go in as soon as they come, ahead of new content. High is not measured yet.
Start on High, WebGL2 (loading chat): 132.7 MB before first control (goal 25), 760 MB of textures (limit 700). No build with new areas goes to players before
loading's patch is in.

## Waiting, not tied to an area

| part | newest or named | what blocks it |
|---|---|---|
| UI: rest of the opening set, help cards, newspaper, credits | d993dd5f6 | after the stack; clashes in src/main.ts |
| fix: fronts and curbs missing for up to 600 frames after leaving a street and returning (since KIT 1.2) | local 032b156a4 | in the next push; first-sight check running |
| streets: ash cans, cartons, newsstand | 76bd4a608 | merged locally after hair + faces; High's cost not measured |
| streets: finished newsstand, Pershing Square and Vanderbilt | 04cb79578 | with sim's lanes. Not c3296c583 (headlines give the story away), not 4d4ace130 to d625d5fc3 (withdrawn cover) |
| sim (traffic and people), with its lanes and bus stops | b2e3cbbe0 | after Herald, before characters; main thread to be timed on its own against 9.4 |
| characters, then new walks (one step after sim) | characters-74, movement-74 e2de8f818 or later | one green sha with the neck fix 46b16141c; heavy walk switched off |
| crowd release | not named | after the walks; the owner names a sha |
| full weather branch: clear air, summer of 1974, storms, dusk | 8dea903c6 | its own step; Low timing first; four clashes and one line in main.ts for the missions' host |
| near streets ready before the opening | loading 93721177d | engine and loading agree on one commit |
| look critic's light patch | not named | the owner names a sha |
| Tenderloin fronts + Corwin light | f22b843f1 + 63c6c54c4 | merged locally, in test |
| hair + faces | cb6fda181 + e179ee8be | merged locally on top of Tenderloin; tests running |

## For everyone who tests on WebGPU without a graphics card

Found by the vehicles chat: the headless browser can lose its WebGPU device ("SharedImageStub: Unable to create shared image"). The game then reloads on
WebGL2 without saying so, and the "WebGPU" picture is not one.

- Every WebGPU test must read the running backend (`__T74.backend`) at the moment it takes the picture, and fail if it says `webgl2`.
  `tools/integration/six.ts` and `play.ts` do this.
- Flags that worked for the vehicles chat: `--enable-unsafe-webgpu --enable-features=Vulkan --use-webgpu-adapter=swiftshader --use-vulkan=swiftshader
  --use-angle=vulkan --disable-vulkan-surface --ignore-gpu-blocklist`
