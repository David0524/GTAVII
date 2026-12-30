# Shading what nobody sees

Integration c96fa64fc, 12-30, WebGL2 in software, 960x540. One frozen moment, five times each way in turn.

## The ceiling: a quarter of High's frame, a sixth of Low's
Side B keeps the finished depth of the same picture from before, so only visible surfaces are shaded. The picture is the same as far as two usual frames are, except at (-26.4, -69.6) on High, where 341 and 1,111 of 518,400 pixels differ (not explained yet). **It is a ceiling, not a saving:** a real way to know the depth beforehand costs something.

| place, hour | High: as usual, only what is seen | | pixels off (between two usual frames) | Low | | pixels off |
|---|---|---|---|---|---|---|
| (-56.1,-42) 13:00 | 1566 -> 1131 ms | **-27.8%** | 4 (3) | 353 -> 285 ms | **-19.2%** | 0 (0) |
| (17.4,-52.5) 13:00 | 2755 -> 1862 ms | **-32.4%** | 3 (2) | 465 -> 389 ms | **-16.3%** | 0 (0) |
| (48.2,-103.2) 13:00 | 2044 -> 1587 ms | **-22.3%** | 8 (7) | 416 -> 346 ms | **-16.7%** | 0 (0) |
| (-26.4,-69.6) 13:00 | 1668 -> 1188 ms | **-28.8%** | 341 (0) | 313 -> 260 ms | **-16.8%** | 0 (0) |
| (-56.1,-42) 22:30 | 1975 -> 1415 ms | **-28.4%** | 470 (463) | 375 -> 300 ms | **-19.9%** | 6 (9) |
| (17.4,-52.5) 22:30 | 3221 -> 2219 ms | **-31.1%** | 282 (299) | 490 -> 398 ms | **-18.9%** | 1 (1) |
| (48.2,-103.2) 22:30 | 2325 -> 1830 ms | **-21.3%** | 418 (701) | 401 -> 336 ms | **-16.1%** | 0 (0) |
| (-26.4,-69.6) 22:30 | 2068 -> 1540 ms | **-25.6%** | 1111 (64) | 398 -> 323 ms | **-18.9%** | 0 (0) |

## Where: W 23rd over Madison Square, High
What the frame loses when a part is left out (17.4, -52.5), 3 rounds in turn. Whole frame 2,898 ms by day, 3,216 ms at night. Parts overlap, so they don't add up to 100.

| left out | day | night |
|---|---|---|
| whole park | 40.0% | 36.1% |
| leaves and bark | 24.4% | 23.6% |
| people | 14.7% | 11.8% |
| cars | 12.2% | 11.8% |
| flat far trees | 7.4% | 4.4% |
| lawn | 7.1% | 2.4% |
| shrubs, ivy, flowers, tufts | 5.6% | 3.8% |
| street ground | 5.3% | 8.0% |
| houses plain and fronts | 2.3% | 1.1% |
| worn ground | 0.9% | -2.4% |
| walks | 0.1% | 1.2% |

- **The dearest single thing is the trees' leaves and bark,** about a quarter of the picture in 3 to 5 draws, not the lawn (7% by day). Leaves are see-through cards behind each other, each with full light.
- **Drawn first today, before anything can cover them:** sky (`renderOrder` -2 and -1), lawn (-2), worn ground (-1).

## First real saving: the leaves in two steps (`docs/patches/overdraw/0001`)
First only the shape of the leaves (same place, same holes, no light), then the leaves as before. A leaf behind another is then never lit. Two more draws at most, nothing stored twice, no leaf removed.

| place, hour | High | | pixels off (two usual frames) | Low | |
|---|---|---|---|---|---|
| (-56.1,-42) 13:00 | 1630 -> 1660 ms | **1.9%** | 0 (2) | 331 -> 333 ms | 0.6% |
| (17.4,-52.5) 13:00 | 3104 -> 2879 ms | **-7.3%** | 1 (3) | 426 -> 441 ms | 3.5% |
| (48.2,-103.2) 13:00 | 2087 -> 2058 ms | **-1.4%** | 6 (3) | 396 -> 413 ms | 4.1% |
| (-26.4,-69.6) 13:00 | 1812 -> 1761 ms | **-2.8%** | 0 (0) | 336 -> 334 ms | -0.9% |
| (-56.1,-42) 22:30 | 1969 -> 1903 ms | **-3.4%** | 405 (355) | 370 -> 365 ms | -1.4% |
| (17.4,-52.5) 22:30 | 3366 -> 3057 ms | **-9.2%** | 203 (16) | 524 -> 544 ms | 3.8% |
| (48.2,-103.2) 22:30 | 2267 -> 2260 ms | **-0.3%** | 119 (9009) | 398 -> 408 ms | 2.4% |
| (-26.4,-69.6) 22:30 | 1865 -> 1882 ms | **0.9%** | 65 (92) | 380 -> 373 ms | -1.9% |

- **7% by day and 9% at night at the park on High, level elsewhere.** The picture is the same: at most 6 pixels by day. At night two usual frames already differ by up to 9,009, so night proves less.
- **Slower on Low at the park** (+2 to +4%), so High and Ultra only. `?leafpre=0` / `1` forces.
- **Not checked:** WebGPU, Ultra, wind over many frames, a real graphics card.
- **Lesson:** when the lit step does not write depth, 9,605 pixels go wrong. Kept in the code as a comment.

## Tried without success: another order
Drawing people, cars, houses and leaves first and ground, far city and sky last: between -7% and +17% on High, same picture. The covering happens inside the merged batches, not between them. Stopped after High; Low and "only the sky last" were not run.

**Depends on a real card:** how large the share is there. The rule itself (a hidden pixel costs nothing if its depth is known first) holds on any card.

Tools: `tools/perf/overdraw.js`, `tools/perf/leafpre.js`, `tools/perf/budget.js` (run in the page).
