# Work in progress of the integration chat (December 30, 2026). Not tested as a whole, not for players

The build to use is **ec4861d42** (KIT). `joins.bundle` holds joins that exist on no branch: in a clone with all branches fetched,
`git fetch docs/integration-wip/joins.bundle 'refs/heads/*:refs/heads/joins/*'`

| branch | what | state |
|---|---|---|
| nextcrowd2 | KIT + crowd c8b2de59d with the height rule, hair e1e50280a, movement e7a51d3fe, level hems on Low, one camera on foot, loading and baked light's small savings | full check running |
| nextmap | KIT + engine's third batch of houses (3cb6ce97d, map 9.5.2, and ead3c522d, twelve heights) with Herald 9d5b4eea4, Garment 3c148aa3e, building kit 2ac365a16, front collision 282e1e6cb and both interiors chats' room code | types clean, no blocked street door; rooms NOT fitted to the new map, front tests and full check still to run |

`notes.md` is the working log. docs/INTEGRATION_LIST.md has what is in the build, its known faults and the order of the next steps.
