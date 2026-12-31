# Work in progress of the integration chat (December 30, 2026). Not tested as a whole, not for players

The build to use is **ec4861d42** (KIT). `joins.bundle` holds joins that exist on no branch: in a clone with all branches fetched,
`git fetch docs/integration-wip/joins.bundle 'refs/heads/*:refs/heads/joins/*'`

| branch | what | state |
|---|---|---|
| nextcrowd2 | KIT + crowd d662845d1 (194 people), hair 5dac7624d, movement e7a51d3fe, new night light for four blocks (fe11c97b7), room light the game accepts, smooth street steam, round corners at Fifth and W 23rd, grown mannequins, small steps 1 and 2 | types clean; full tests run now; waits for oversight's word |
| nextmap | KIT + engine's third batch (map 9ca74a80d) with Herald ac4dc6d8b, Garment 3c148aa3e, building kit e8ff41dcc, interiors 960318eca, front collision, Two Penn's steps, small step 1 | **7,015 unit and 405 gameplay tests pass, 0 fail (12-31)**; New Games and pictures still to come |
| nextfifth | an older nextmap (de91c4bec) + Fifth 6ba45d279 | types clean; 17 old rooms still to be taken out; gets the new nextmap next |
| step1, step3 | step1: refused pipelines rebuilt, lamp glow, rooms before the sim (fd8cf0e7c). step3: also no flash between front and house, 320 MB less | step1: 2,401 + 405 tests pass, New Games run now; the others one by one after it |

`notes.md` is the working log. docs/INTEGRATION_LIST.md has what is in the build, its known faults and the order of the next steps.
