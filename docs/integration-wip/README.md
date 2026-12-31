# Work in progress of the integration chat (December 30, 2026). Not tested as a whole, not for players

The build to use is **9d09e5531** (KIT). `joins.bundle` holds joins that exist on no branch: in a clone with all branches fetched,
`git fetch docs/integration-wip/joins.bundle 'refs/heads/*:refs/heads/joins/*'`

| branch | what | state |
|---|---|---|
| nextmap | 9b59aaa5f: today's KIT 9d09e5531 (crowd, ladders) + engine's third batch (map 9ca74a80d), Herald ac4dc6d8b, Garment 3c148aa3e, kit e8ff41dcc, interiors 960318eca | types clean, 7,805 doors, 0 blocked; the light of four blocks is being baked again (a parking lot on W 31st is black without it); full tests and New Games after that |
| nextfifth | an older nextmap (de91c4bec) + Fifth 6ba45d279 | types clean; 17 old rooms still to be taken out; gets the new nextmap next |
| step3 | front memory: 322 to 354 MB less (engine), on an older build | waits for its turn |
| stepveh | KIT + vehicles fc837f1c5 | in its tests |

`notes.md` is the working log. docs/INTEGRATION_LIST.md has what is in the build, its known faults and the order of the next steps.
