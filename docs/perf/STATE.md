# Performance work: state (2026-12-25)

The plan is our own engine, grown from this game, for Steam (docs/PLAN.md on claude/awesome-keller-i9tmmu; Unreal is off). Next: stalls when walking into
new streets on High, with the next KIT step.

## Closed: cheaper walls, dropped
`patches/wall-weather-on-9bcaf1b92.patch` saves 1.8% on Low and nothing on High (-0.1%, -0.7 to +0.5). See the end of low-pixels.md. Kept only for its masks.

## Never measured, or withdrawn
- The old Corwin figures are withdrawn (low-pixels.md, "Correction"). Valid: all fronts together cost about 2% of the frame on Low.
- Not timed: 15X's daytime lamp fix, weather's cheaper haze and rain, vehicles' dense traffic on Fifth, the merged street furniture and park draws,
  the memory run of 30 minutes on High.

## What may carry over
- Weathering drawn once into a tiling mask texture is portable; noise that lives only in shader code is not. The four
  masks and their scales are in the patch (`weatherMap.ts`): soot blotches, rain streaks, soot colour, worn enamel; 100 m a tile.
- Skip what adds nothing: the street lamps were summed for every pixel at noon, for a result of zero.
- Stalls came from work done at first sight (shaders linked late, textures, building on the main thread), not only from the average frame.
- Before timing: check what is on screen, that loading is complete, and that both sides draw the same thing. Compare in turns, never across sessions.

Map of the reports: `gate-9.4-2dc7a0e1.md`, `low-pixels.md`, `BUDGETS.md` (written for the browser and iPhone; High and Ultra on the desktop come first now), `FIFTEEN_X.md`, `p0-sprint-freeze.md`, `webgpu.md`.
