# Vehicles: 15x lever A/B views for PERF

All on branch `claude/youthful-newton-py223e`. Each lever is a URL switch, so one build serves both sides.

| Lever | Commit | Off switch | What it changes |
|---|---|---|---|
| L1a | 71d772c4c | `?vehmerge=0` | LOD1 body, trim and lamps in one draw per model-band |
| L1b | 51e11cf8c | `?vehdecal=0` | contact shadows, head pools, brake and tail glows: one draw each for all models |
| L2 | a30358b78 | `?parkskip=0` | parked renderer skips unchanged frames |
| L3 | this file's latest commit | off by default; `?vehphys=fake` turns it on | Medium paint on MeshStandard with a faked lacquer |

Views (`setCamera(x, y, z, yaw, pitch)`, Madison Sq, `&asynclink=0&autoq=0`):

| View | Time | Camera |
|---|---|---|
| night street | 23:10 | 35.2, 1.65, -37.6, -80, -3 |
| night, along the avenue | 23:10 | 35.2, 1.65, -37.6, -48.37, -5.08 |
| day street | 15:00 | 35.2, 1.65, -37.6, -80, -3 |

Use 23:10: at 20:15-21:45 a mission takes the camera, and at 21:50 it holds only from engine's 865cba7f on. Add `&movpromo=0` to force LOD1 on
moving cars (the most pixels through the merged shader). Traffic moves, so compare draws and CPU ms in the street and
take image differences on the test lot (`?vehicles=1&mode=traffic&n=120`, poses pinned through `tcars`, `handoff` stubbed).

L1b on the test lot (SwiftShader WebGL, 120 LOD1 cars, draws per frame): High day 123 -> 103, night 180 -> 107; Low day
167 -> 126, night 277 -> 130. Worst A/B dE00 mean 0.95, p99 block 2.4; two runs of the default look differ by up to 1.04 and 2.6.
`setInstances` stays at 0.1-0.2 ms (timer resolution 0.1). Frame CPU ms and WebGPU are not measured.

L3 on the test lot (Medium, four cars, day and night, near and mid): worst view dE00 mean 0.34, p99 block 3.0 dry; 0.37 and
3.1 wet. A whole-frame capture with one car filling much of the view (SwiftShader, includes the PNG read-back) is 5-9% faster.
Not checked in the street, and link time not re-measured since the fix.
