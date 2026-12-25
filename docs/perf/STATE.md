# Performance work: state (2026-12-25)

The plan is our own engine, grown from this game, for Steam (docs/PLAN.md on claude/awesome-keller-i9tmmu; Unreal is off). Open now: prove or drop the
wall patch. After that measuring pauses until the new renderer's design is approved.

## Unfinished: cheaper walls
`patches/wall-weather-on-9bcaf1b92.patch`: the 1974 weathering as one tiling 1024 x 256 texture (1 read in place of 20 of 21 hashes a pixel, 2 in place
of 28 on enamel), the far average colour read once a corner, and on Low the average ORM for plain masonry. Off switches: `?wallnoise=old`,
`?wallavg=old`, `?wallorm=old`.
- It builds and type-checks. Street views on Low, noon and 22:30, old left and new right: `img/corwin-walls-13h-old-new.jpg`, `img/corwin-walls-22h-old-new.jpg`.
- NOT proven faster: the one valid timing run was stopped before it wrote a result. No look critic's verdict, no close-ups, not seen on High or Ultra.

## Never measured, or withdrawn
- What the Tenderloin fronts cost on Low is not known. All Corwin figures are withdrawn (low-pixels.md, "Correction").
- Not timed: 15X's daytime lamp fix, weather's cheaper haze and rain, vehicles' dense traffic on Fifth, the merged street furniture and park draws,
  the memory run of 30 minutes on High.

## What may carry over
- Weathering drawn once into a tiling mask texture is portable; noise that lives only in shader code is not. The four
  masks and their scales are in the patch (`weatherMap.ts`): soot blotches, rain streaks, soot colour, worn enamel; 100 m a tile.
- Skip what adds nothing: the street lamps were summed for every pixel at noon, for a result of zero.
- Stalls came from work done at first sight (shaders linked late, textures, building on the main thread), not only from the average frame.
- Before timing: check what is on screen, that loading is complete, and that both sides draw the same thing. Compare in turns, never across sessions.

Map of the reports: `gate-9.4-2dc7a0e1.md`, `low-pixels.md`, `BUDGETS.md` (written for the browser and iPhone; High and Ultra on the desktop come first now), `FIFTEEN_X.md`, `p0-sprint-freeze.md`, `webgpu.md`.
