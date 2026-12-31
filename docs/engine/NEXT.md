# Own engine: where it stands, what comes next. December 31, 2026, 18:40 UTC

| Part | Switch | State |
|---|---|---|
| Lamp shadows, without the six old spots | on; `?lamps=old` off | **won** (first of three, 20:45). Frame time open: TIMING, `?lamps=old` against no parameter, at this branch's head |
| Sun's soft edge | on (High, Ultra, WebGPU); `?sunsoft=0` | **won**, at a glance. Frame time open |
| Real street in glass and paint | `?mirrors=1` | **won** (2 of 3, and the critic). Since then: corner panes, shop glass; seen by me, not judged |
| Contact shade under wheels and street things | on | seen once, not judged |
| Headlights | `?beams=1` | third pair (`shots/engine/step2/headlights_third_*`) with the critic, no word yet |
| Shop windows and signs as lights | `?shoplights=1` | **lost twice**: walls evenly lit high up. Changed since, not shown again. Also: the cars' far version needs 18 textures where 16 are allowed |

**Next, in this order**
1. Read the critic's word on the headlights. Send the new mirror pictures: `shots/engine/step3/third_lead_1500_{on,off}` and `shops_1300_{on,off}` (names tell which is which: put them in an order by lot first).
2. Seen in them and not solved: the arched window at the left still shows mostly even sky, though by calculation it should meet the house across W 23rd about 40 m up. Not understood yet. In the window over LOANS the roof line does stand.
3. Exteriors 1 puts `streetMirror` into its panes (asked December 31, no answer yet): one input, one switch, one sha, then TIMING.
4. Merge from integration (KIT 390ed320a or later: sim's fix for lost rooms).
5. Loading measures the shaders again since the lamps are one loop (aim: about 10 s for our share), with `?mirrors=1` too; its light loop is on claude/loading-74, off by default.
6. Depth first on WebGPU, with a picture and time check of its own. 7. A smaller picture from earlier frames, as a trial; decide only with panes and chrome in it. 8. Houses, cars, people from the card's list. 9. Bounced light.
Also asked for: Herald Square 21:30, the man before the show window (needs a light list); wet street 22:30; Times Square's sign list (claude/exteriors-timessq-74, `tools/gi/glows/timessq.json`); twin lamps from streets (`shedLampList()` on claude/streets-74) into the lamp list; the desktop shell's first black screen; Wine test of the Windows package.

**Not measured or not checked:** frame time of everything above on any real card, the mirrors in motion (pops, stutter; one small picture costs 7 to 29 ms here, once 61), Ultra with mirrors, the full test suite since the merges of December 31 (only the own tests ran).

**Bench again after a new container:** `tools/engine/fastcard/make.sh`, then `vite build --outDir <dist>` and `tools/engine/bench.ts open --dist=<dist> --exe=<browser> --q=...`; `go`, `ready`, `clear`, `eval freeze.js`, `shot`. A picture at 1920 x 1080 takes 3 to 6 minutes. Checks of the shaders by numbers: `shopCheck`, `sunCheck`, `beamCheck`.
