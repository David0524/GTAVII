# Work in progress of the integration chat (December 30, 2026). Not tested as a whole, not for players

The build to use is **ec4861d42** (KIT). `joins.bundle` holds joins that exist on no branch: in a clone with all branches fetched,
`git fetch docs/integration-wip/joins.bundle 'refs/heads/*:refs/heads/joins/*'`

| branch | what | state |
|---|---|---|
| nextcrowd2 | KIT + crowd c8b2de59d, hair 98f80822d, movement e7a51d3fe, new night light for four blocks (fe11c97b7), room light the game accepts, thin cart steam, round corners at Fifth and W 23rd, grown mannequins, engine's shell swap | all tests passed on 12-30 before the last small parts; waits for crowd's newer sha (skin tones) |
| nextmap | KIT + engine's third batch (map 9ca74a80d) with Herald ac4dc6d8b, Garment 3c148aa3e, building kit e8ff41dcc, front collision, Two Penn's steps | front tests pass; waits for interiors' fitted rooms (claude/interiors-map-fit) and exteriors 1's WebGPU result |
| nextfifth | nextmap (a little older) + Fifth 6ba45d279 | 4,180 front tests pass; 17 old rooms to be taken out after interiors' sha |

`notes.md` is the working log. docs/INTEGRATION_LIST.md has what is in the build, its known faults and the order of the next steps.
