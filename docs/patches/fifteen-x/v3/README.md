# 15x series, version 3, on engine's 9.4.3 (421f10356)

Version 2's 0001 (shop plugs) and 0004 (game logic) are in engine's branch. These two are left.

| patch | state |
|---|---|
| 0001 clock, sun, night, wind and blackout values shared once a frame (was 0002) | **checked, ready** |
| 0002 `?lean=1` and `?recorded=1`, off by default (was 0003) | type check and 98 related tests pass; **pictures on this base still to come** |

## 0001: before and after, High, 320x180, two separate starts
Leaves held still, people hidden. Two views each (street and from above). Pixels that differ, and the largest step out of 255:

| | WebGPU | WebGL2 |
|---|---|---|
| noon | 1 (1), 21 (4) | 1 (1), 2 (1) |
| night | 0, 0 | 39 (5), 87 (6) |
| rain | 4 (2), 54 (8) | 137 (35), 547 (9) |

At most 4 pixels in any view differ by more than 8 steps. No graphics errors. The rest is not traced; two starts are never quite the same (rain drops).

New Game on WebGL2 (`tools/tests/newgame.ts`): PASS, opening reached 99 s after the click on the software renderer.

Gain on its own: not measurable on Low. It is the base for sharing the newer haze and cloud values, where the gain is (docs/perf/LOW_WALK.md).

## 0002: what is new since version 2
9.4.2's near-street hold ticks a mesh off in the normal drawing path, which a replayed object skips. Meshes being waited for now take the normal path, with a test.
