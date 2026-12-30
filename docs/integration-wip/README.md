# Work in progress of the integration chat (December 30, 2026). Not tested as a whole, not for players

The build to use is still c96fa64fc. `joins.bundle` holds joins that exist on no branch: in a clone with all branches fetched,
`git fetch docs/integration-wip/joins.bundle 'refs/heads/*:refs/heads/joins/*'`

| branch | what |
|---|---|
| nextkit4 | the KIT step without the crowd: kit d07ce9d4f, Tenderloin 6444b0dd8, plants b01aa98e, Low in the new look without baked light, look critic's shade and headlight pools, freed street doors, no headless pedestrians, engine 1f28867a0 (carts, near-street wait). 2366 of 2369 unit tests, 405 gameplay |
| nextkit | older KIT with crowd a3652769f and movement f69d3cc21 |
| nextcrowd | crowd a3652769f on the streets step |
| next42 | older KIT with 42nd Street 36fbd31a4 |
| nextherald | Herald d2c5d1082 with rooms, partly fitted |

Next state, made from nextkit4 without a clash worth noting: merge dad6779a6 (kit 1.5, lit shops on Low) and 3110d898f (Tenderloin), cherry-pick fe599fe89, then of 8c61db540 only
src/render/asyncLinks.ts, its test and tools/load/emptyFrame.ts, then `git am kit_tests.patch`. After that: `npx tsx tools/gi/rebake.mts --blocks madison,corwin,w28,w23` (34 minutes),
full tests, New Game on WebGL2 Low and High and WebGPU High, pictures, push.
`notes.md` is the working log. docs/unreal-handover/STATE.md is out of date: the game does not move to Unreal (docs/PLAN.md on claude/awesome-keller-i9tmmu).
