# What is in claude/integration-74, and what is not

Updated with every push. "Newest" is the newest commit on the owner's branch when this list was written (12-24, 18:08 UTC), not a promise that it passed.
"Tested by the owner" is what the owner reported; nothing counts as tested here until it is in the build.

## Areas (building fronts), in the order they go in

| # | area | branch | newest | in the build | tested by the owner | what blocks it |
|---|---|---|---|---|---|---|
| 0 | Madison Square, W 23rd | exteriors-madison-sq | a83d04358 | yes, KIT 1.3 (454bda82e) | | newer work waits for KIT 1.4; clash in tests/heroInstall.test.ts |
| 1 | Tenderloin, W 27th to W 33rd, Fifth to Seventh | exteriors-tenderloin-74 | f22b843f1 | no; merged locally | 920 + 11 pass | our tests and pictures (next step) |
| 2 | Herald Square, W 34th, Penn | exteriors-herald-74 | e04dd6da4 | no | not given yet | one sha with its test result |
| 3 | Garment District, W 35th to W 40th | exteriors-garment-74 | 42052924c | no | not given yet | one sha with its test result |
| 4 | Fifth W 27th to 35th, Empire State, Madison Ave | exteriors-fifth-74 | 237a0b261 | no | not given yet | one sha with its test result |
| 5 | 42nd St, Bryant Park, Fifth above 35th | exteriors-42nd-74 | 4a09fba65 | no | not given yet | one sha with its test result (on this build); engine's word on its core files, the kit owner's on facade.ts |

Doubled houses between Garment and 42nd: row64, row1344, row2631, row2653. The middle of W 40th divides: 42nd keeps north, Garment keeps south. All four stand south; 42nd says they are out of its branch since d232322e4.

## Rooms and sound of those areas

| part | branch | newest | in the build | what blocks it |
|---|---|---|---|---|
| rooms, Tenderloin and story rooms | interiors-tenderloin | 554d70591 | up to fbde65d8c | one joint sha with interiors 2's room light |
| rooms, light and story rooms (interiors 2) | interiors-look-74 | 5bd2ab804 | up to 682f65fac | goes into the same joint sha; 13 clashes if taken alone |
| rooms, Herald | interiors-herald | 4ac5efe5f | no | the same joint sha; goes in with the Herald fronts |
| sound, Tenderloin | audio-tenderloin-74 | b70241ca4 | no | refresh by its owner on this build |

## Baked light by block (public/data/gi/blocks.json)

| block | commit | in the build |
|---|---|---|
| madison | 759d4f8f2 | yes, new format |
| corwin | 63c6c54c4 | no; merged locally with the Tenderloin fronts |

## The stack (in the build since 12-24, 18:14 UTC; for pictures only, not a base until the WebGPU run and the timing are in)

W 33rd and its lanes (streets f76f126ba), baked light 4ef575e6 + 759d4f8f2, room light 682f65fac, engine 9.4.2 (60d39b9a3), clear air, UI's opening layout (d993dd5f6, that file only).

## Waiting, not tied to an area

| part | newest or named | what blocks it |
|---|---|---|
| UI: rest of the opening set, help cards, newspaper, credits | d993dd5f6 | after the stack; clashes in src/main.ts |
| crowd release | not named | the owner names a sha |
| full clear air | not named | weather names a sha |
| near streets ready before the opening | loading 93721177d | engine and loading agree on one commit |
| look critic's light patch | not named | the owner names a sha |
| Tenderloin fronts + Corwin light | f22b843f1 + 63c6c54c4 | merged locally, in test |
| hair + faces | cb6fda181 + e179ee8be | merged locally on top of Tenderloin; tests and pictures queued |

## For everyone who tests on WebGPU without a graphics card

Found by the vehicles chat: the headless browser can lose its WebGPU device ("SharedImageStub: Unable to create shared image"). The game then reloads on
WebGL2 without saying so, and the "WebGPU" picture is not one.

- Every WebGPU test must read the running backend (`__T74.backend`) at the moment it takes the picture, and fail if it says `webgl2`.
  `tools/integration/six.ts` and `play.ts` do this.
- Flags that worked for the vehicles chat: `--enable-unsafe-webgpu --enable-features=Vulkan --use-webgpu-adapter=swiftshader --use-vulkan=swiftshader
  --use-angle=vulkan --disable-vulkan-surface --ignore-gpu-blocklist`
