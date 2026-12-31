# State of the browser build when it was frozen (December 25, 2026, 19:10 UTC)

**Overtaken on December 30, 2026: the move to Unreal is off, and this branch goes on. What is said here about freezing and moving no longer holds; docs/INTEGRATION_LIST.md has the present state.**

Reference build: **c96fa64fc** on claude/integration-74 (code, data and pictures). Commits after it on this branch are documents only.
The move is described in docs/UNREAL.md on claude/awesome-keller-i9tmmu. This file says what is in the reference, what was approved but is not in it, and where everything lies.

## 1. In the reference

| part | commit taken | note |
|---|---|---|
| engine | 9.4.6 cccf36c3f, c98adf4cc | the houses of 1974: 117 new, 59 redrawn, 54 gone, 28 lower |
| streets and weather | 5250a3510 | Broadway W 27th to 32nd and W 35th to 42nd, Times Square's east side, lanes, wet street; weather's 8eccc60ca came with it |
| exteriors: Madison Square, Tenderloin (first state), Fifth and Madison W 27th to 35th with the Empire State | Fifth 271dc10c7 | 24 fronts off because their house was redrawn |
| baked light | 15b9e197f | Madison, Corwin, W 23rd, W 28th |
| look critic | low-cloud, dark-values, medium-shadows (1552240e3 and later) | Low is still in the film look |
| plants | 225538de | |
| 15X, loading, vehicles, playtest | single commits, see docs/INTEGRATION_LIST.md | |

Checked on c96fa64fc: 2122 of 2123 unit tests (the camera timing test fails under load, passes alone), 405 gameplay tests, types clean. New Game with all near fronts at control on WebGPU High,
WebGL2 High and Low. WebGPU Ultra: three places without errors; New Game on Ultra not seen by me. Not timed. Known faults: docs/INTEGRATION_LIST.md.

**The city data under public/data in this build is the joined one** (engine's houses, streets' curbs and lanes, matching room index). Single branches hold older or partial tiles. Convert the
map from here, not from a branch, unless its owner names something newer.

## 2. Approved or ready, not in the reference

| part | commit | branch | what is known |
|---|---|---|---|
| crowd with movement, faces, hair; seated people at the right height | 2a2485d84, hair 3d7e3d982 | crowd-74, characters-74-hair | person 285 is out. tests/crowd-same-clothes fails also on their own head: far bodies differ in outline from the near ones (39 of 40) |
| Low in the neutral HDR look without baked light, shade under feet | my a6c1e78c9 (bundle), 08696f59e | look-critic-74 | browser only |
| headlight pools that add up | f35570957 | look-critic-74 | High seen |
| lamp list skipped by day | docs/patches/shared-values/0002 | fifteen-x-74 | browser only |
| kit 1.4 and later (brick, windows, shop fronts, awnings) | 2b29eaf43 | exteriors-madison-sq | |
| Tenderloin | 2fcbb84be | exteriors-tenderloin-74 | describes engine 9.4.7's map; house 4077 needs its old front on 9.4.6 |
| plants: new crowns, leaves in rain | b01aa98e | vegetation-74 | needs one line in main.ts for the eye under trees |
| Herald Square, the McAlpin | d2c5d1082 | exteriors-herald-74 | |
| rooms behind the fronts | bdc49d277 | interiors-herald | fitted to the map BEFORE 9.4.6: 19 shop lists and 2 doors do not match the houses of 1974; the Arden lobby's light is to be baked again |
| 42nd Street | 36fbd31a4 | exteriors-42nd-74 | full suite never run on it; six fronts lack their house in our data (940051 to 940053); two playhouses' marquee places lie inside houses 795 and 813 |
| Garment with engine 9.4.7 | 66d7c986a, 4824e437c | exteriors-garment-74, tenderloin-74-engine-qi54lt | not joined by me |
| Chelsea | 0ab1107d5 | exteriors-chelsea-74 | not joined by me |
| food | 4f6362fdf | food-74 | not joined by me |
| gameplay, set 9 | 247ccdaa2 | gameplay-74-set | not joined by me |
| UI: opening, cards, newspaper, cutscene fixes | 84f2032d1, 587e0e6cc | ui-cutscene-triggers | not joined by me |
| vehicles: doors, traffic cars seen through, lamps | 1542a62b2 | youthful-newton-py223e | only windshields and headlight beam taken |
| loading | feaf801ff, 0a1032e40, a71c5e60a | loading-74 | browser only |

"Approved" here means that its chat or oversight named it for a step. It does not mean seen working together.

## 3. My unfinished joins

`integration_joins.bundle` holds four branches that were never pushed. In a clone with all branches fetched: `git fetch docs/unreal-handover/integration_joins.bundle 'refs/heads/*:refs/heads/joins/*'`

| branch | commit | contains | state |
|---|---|---|---|
| nextcrowd | a6c1e78c9 | reference + crowd, movement, faces, hair + Low in HDR | 2180 of 2181 unit (only the crowd outline fails), types clean; 405 gameplay tests on the state before the Low change |
| nextkit | 6419cdec0 | nextcrowd + kit, Tenderloin, plants, engine 9475ebe76 | front tests 1301 pass, 0 fail; full suite not run; light not baked again |
| next42 | 99877443f | nextkit + Herald's code (fronts off) + 42nd Street | front tests 1572 pass, 4 failed; one cleared since, one not run again (house 4077; its fix is in nextkit, not here), two open: the marquee places and the six fronts without a house. Never seen in the game |
| nextherald | f66e0cb37 | nextkit (earlier) + Herald's fronts + rooms 7cbda1a24 | rooms partly fitted; 22 front and room tests failed at the last run |

Seen in nextcrowd on High at noon: people at the diner's counter sit at the right height and read as adults; in the barber shop next door **everybody is black, without any light** (cause not looked into).

`integration_notes.md` is my working log: what each chat named, cameras, merge recipes. Its older entries are superseded by newer ones.

## 4. Rules and knowledge worth carrying over

- Nobody seated, standing or far away may read as a child: check seat heights against the seat, and pictures of every kind of seat.
- A front belongs to a house by its id AND its outline and height. Whenever the map changes: check fronts against walls, doors against walls behind them, shops against party walls.
- Counting parts is not enough. A run with perfect counts showed plain houses; somebody has to look at the picture.
- Compare builds in time only when everything has finished loading in both; several figures of December 25 were withdrawn for that reason (timing-74).
- A night sidewalk of concrete right under a street lamp reads 100 to 130 of 255, 45 to 60 between lamps, road 60 to 90 and 15 to 25 (look critic, oversight).

## 5. Every branch, as it stood on the server at 19:06 UTC

"Not in" counts commits (merges left out) that the reference does not have. Chats were still committing; take the head of a branch if it is newer.

| branch | head | last commit | not in | subject |
|---|---|---|---|---|
| claude/exteriors-timessq-74 | 0e6890e37 | 12-25 19:04 | 252 | Doors file: the folding boards on the sidewalk |
| claude/exteriors-tenderloin-74 | dbd916982 | 12-25 19:04 | 97 | Boards 6 and 7: W 30th with the High Line, the parking lot, St. Francis, 1158 Broadway |
| claude/exteriors-fifth-74 | 8f1f352f7 | 12-25 19:03 | 86 | Twelve row fronts on Fifth and Madison in the wall color their photographs show (research 1's WALLS.md): gra |
| claude/movement-74 | 55d401bfe | 12-25 19:03 | 142 | Car door patch carried over to today's Driving.ts |
| claude/audio-hooks-74 | 55a05bf49 | 12-25 19:03 | 64 | Audio: film the running game with its sound, picture and sound one step at a time |
| claude/timing-74 | 95ee852e1 | 12-25 19:02 | 30 | Timing closed: state of every figure, raw readings, and what to keep for measuring in Unreal |
| claude/exteriors-42nd-74 | 44982b0e3 | 12-25 19:02 | 233 | Pictures: Eighth and W 41st, and under the Gilded Lyre's marquee, 21:30 |
| claude/loading-74 | c018f5651 | 12-25 19:02 | 32 | Loading closed: results, what is not proven, what any engine should keep; UI's card patch saved |
| claude/crowd-74 | a3652769f | 12-25 19:02 | 275 | Crowd probe: the faces of seated people from the front |
| claude/perf-74 | 2421f9dd3 | 12-25 19:02 | 248 | Browser performance work ends: state, the unfinished wall patch and its pictures |
| claude/mission-play-74 | d4c138405 | 12-25 19:02 | 531 | Bot: at every spoken line, is everybody where he belongs (same room and floor, the guests' side of a counter |
| claude/awesome-keller-i9tmmu | e7f81c6ee | 12-25 19:01 | 13 | The move to Unreal Engine and Steam: what stays, what changes, who does what |
| claude/youthful-newton-py223e | 92da7d26c | 12-25 19:01 | 23 | Merge integration 9bcaf1b92 |
| claude/characters-74-faces | 045621bf1 | 12-25 19:00 | 154 | Faces: the lips' colour runs to the corners of the mouth and fades there (Nick, Delphine; the others follow) |
| claude/streets-74 | 68962b860 | 12-25 19:00 | 17 | Bags lighter at a few steps' distance; nine more payphones, the stalls at 34th among them, turned to the sid |
| claude/mission-play-74-c | 65a524611 | 12-25 18:59 | 544 | M29: Calloway waits only for him who brings her the ledger |
| claude/exteriors-herald-74 | ba73736b3 | 12-25 18:57 | 224 | Hotel McAlpin: LUNCHEONETTE clear of the canopy |
| claude/mission-play-74-b | 245234228 | 12-25 18:56 | 495 | Rooms inside rooms are drawn from both cells; a voice on the telephone keeps the shot on the man who listens |
| claude/look-critic-74 | 08696f59e | 12-25 18:56 | 48 | Patch: shade under people and cars on Low without the baked light; the crossing from 1.5 m |
| claude/building-research-74-west | 0d774a012 | 12-25 18:56 | 72 | Building research west: library photographs of 1946 to 1968, Seventh Avenue and W 34th corner measured from  |
| claude/exteriors-garment-74 | 6a2b46803 | 12-25 18:53 | 143 | Garment: Ninth Avenue's food shops by name with their goods on the sidewalk; wall colors from the photograph |
| claude/audio-tenderloin-74 | 4be95389f | 12-25 18:52 | 55 | Voices: missions are recorded first |
| claude/gameplay-74-set | 029b60cd3 | 12-25 18:52 | 517 | Shops for a new player: the coffee shop 19 m from the first step is open to one, the diner across the avenue |
| claude/gameplay-74-next | 029b60cd3 | 12-25 18:52 | 517 | Shops for a new player: the coffee shop 19 m from the first step is open to one, the diner across the avenue |
| claude/sharp-maxwell-jnb6hr | 6a8078989 | 12-25 18:50 | 128 | Doormen's calls for the movie houses and go-go bars |
| claude/exteriors-madison-sq | 1ab41209c | 12-25 18:47 | 70 | Smooth limestone is honed: its fine relief read as printed plaster at a doorway |
| claude/building-research-74 | d1cf64afa | 12-25 18:47 | 50 | Research: wall colors on the ways of missions 2 to 12, views of Fifth Avenue |
| claude/exteriors-chelsea-74 | d6ecfecf7 | 12-25 18:44 | 26 | Merge integration 9bcaf1b92: the houses of 1974; Chelsea's waiting fronts switched on |
| claude/integration-74 | c96fa64fc | 12-25 18:42 | 0 | The streets step: list and pictures |
| claude/characters-74-hair | fb03166dc | 12-25 18:40 | 12 | Merge remote-tracking branch 'origin/claude/integration-74' into claude/characters-74-hair |
| claude/baked-light-74 | 917538bf1 | 12-25 18:40 | 2 | Board: W 42nd's marquees at 21:30 with people, trial bake |
| claude/ui-cutscene-triggers | eb5551097 | 12-25 18:39 | 345 | The crane's last frame keeps the sleeper in it |
| claude/characters-74 | 7f62a1675 | 12-25 18:39 | 121 | A low-set head's chin keeps its underside (Nick in profile: drawn back onto the neck, it was a flat blade) |
| claude/tenderloin-74-engine-qi54lt | 63484ac1d | 12-25 18:35 | 15 | PROGRESS 9.5.0; what the third batch changed, by area |
| claude/interiors-look-74 | f21b4ec55 | 12-25 14:57 | 78 | Zelnick's moves to 209 W 38th St, behind exteriors' front; the two Seventh Ave shops are back; coffee shops  |
| claude/vegetation-74 | b01aa98e7 | 12-25 14:52 | 8 | Boards: crowns, evening, florists |
| claude/weather-74 | 74abf488c | 12-25 14:49 | 14 | Merge streets 3bbce1a6e; Low's wet street looks at four lamps, not eight, and leaves out the small highlight |
| claude/nice-sagan-2jh4m2 | 8e4bd94bf | 12-25 14:47 | 1 | After a shot people run away, hide, look back and return, drivers brake or leave the car; one police version |
| claude/playtest-74 | 16ef3580a | 12-25 14:41 | 560 | Playtest: pictures with seated guests taken down until the seat fix is in |
| claude/food-74 | 2f8fae2ee | 12-25 14:40 | 31 | Food: what makes the item pictures look better than the counter, measured one thing at a time |
| claude/fifteen-x-74 | 2d9fdfd66 | 12-25 14:38 | 38 | Lamp list skipped while the lamps are off; a counter for what a shader asks of a pixel |
| claude/interiors-tenderloin | bdc49d277 | 12-25 14:26 | 76 | Shop windows are never a hole: a mapped room stands behind a front's clear glass until the real one is there |
| claude/interiors-story-rooms | bdc49d277 | 12-25 14:26 | 76 | Shop windows are never a hole: a mapped room stands behind a front's clear glass until the real one is there |
| claude/interiors-herald | bdc49d277 | 12-25 14:26 | 76 | Shop windows are never a hole: a mapped room stands behind a front's clear glass until the real one is there |
| claude/characters-74-neckfix | 8e61998eb | 12-24 19:09 | 0 | Neck seams: the head's edge lies on our neck and turns with it; our neck eases in to a thinner head's; its s |
| claude/gameplay-74 | 1549fc650 | 12-24 07:05 | 5 | The record of M4's run on set 2: the newsstand that stops the tail |
| claude/gameplay-74-missions | 752f164f5 | 12-24 03:01 | 28 | The tackle homes in on the man, and it is an assault when he is touched |
| claude/characters-74-ui | 3732b2bc7 | 12-24 01:05 | 0 | Characters for the final cutscene boards: skin, necks, eyes, draped clothes on Teddy and Nick (all of charac |
| claude/characters-74-batch95 | 4a3d59c92 | 12-24 00:59 | 0 | Merge branch 'claude/characters-74' into claude/characters-74-batch95 |
| claude/characters-74-eyes | 8c1108a7d | 12-23 21:03 | 1 | Eyes look where they should: no empty sockets in close-ups |
| claude/characters-74-adults | 4399b76c8 | 12-23 19:20 | 3 | Crowd tint reads one copy of the surface colour |
| claude/ui-cinematics | 174513b79 | 12-23 16:15 | 0 | HUD: the corner under the district follows the player (it was written only when the district changed) |
| claude/characters-74-varyings | bfb69c3d8 | 12-23 16:02 | 0 | Garment material within WebGPU's default of 16 fragment inputs |
| claude/characters-74-cinewalk | 40e79f83e | 12-23 14:58 | 0 | Cutscene actors who walk their marks: legs under them, steps that cover the ground |
| claude/characters-74-hairwarm | 31104a610 | 12-23 12:45 | 1 | Authored hair: one program for every near ped, warmed at title (9.4 gate: links in play) |
| claude/interiors-card512 | 4496222ba | 12-17 20:06 | 1 | Perf 9.4 Low texture gate: card atlas pages 512 on Low |
| claude/characters-74-low94 | f2be66e32 | 12-17 20:06 | 1 | 9.4 Low texture gate: lead_teddy's head as KTX2 tiers (512 on Low), the Low cine pipeline at the 512 tiers |
| claude/characters-74-tex94 | 946af86f9 | 12-17 18:29 | 2 | Kit materials keyed by their maps: the warm-up's 1x1 placeholder material was reused by real kit builds |
| claude/interiors-tex94 | a4d995bbb | 12-17 18:06 | 0 | Perf 9.4: name, dedupe and cap interiors canvas textures |
| claude/characters-74-tex | 316642040 | 12-17 17:38 | 7 | [from bc68557fa] Head lifetimes: the cast's baked heads were pinned in the LRU, and evicted heads' maps were |
| claude/characters-74-neckbake | c6008a61a | 12-17 14:37 | 1 | Neck rebake, crack-free: band subdivision decides split edges on welded positions |
| claude/characters-74-leak | f95c2a381 | 12-17 12:27 | 5 | 9.4 blocker: no long main-thread tasks from character builds; prebuild pool with no leaks |
| claude/characters-74-prebuildfix | 8e2a2190c | 12-17 12:20 | 3 | 9.4 blocker: no long main-thread tasks from character builds; prebuild pool with no leaks |
| claude/characters-74-lowhair | e4717a9e1 | 12-17 06:35 | 1 | Low hair: no card or authored hair on Low, shells grown from our skull as a solid cap (standalone of 91a1a18 |
| claude/characters-74-delivery | 5306ca822 | 12-17 06:35 | 1 | Delivery drivers draw the worker family without the garment cart (standalone of 0cf3d672 for engine's 683ccb |
| claude/gameplay-74-runner-fix | 5ed04b4e5 | 12-10 00:46 | 3 | Mission runtime: honor line-level goto and negated/&& if in dialogue (every branch played after a choice); w |
| claude/ui-for-engine | cfc549b45 | 12-02 21:48 | 0 | Merge-ready for the engine: UI fdbe1180 on engine 1d8cc939; receipts, wasted, arrested and released go to UI |
| claude/ui-combat-feedback | fdbe1180c | 12-02 21:45 | 0 | Cinematics: register narrative's cast sheets with the characters factory (supporting cast built from their s |
