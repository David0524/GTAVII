# Shading what nobody sees

Integration c96fa64fc, 12-30, WebGL2 in software, 960x540. One frozen moment, five times each way in turn.

## The ceiling: a quarter of High's frame, a sixth of Low's
Side B keeps the finished depth of the same picture from before, so only visible surfaces are shaded. The picture is the same. **It is a ceiling, not a saving:** a real way to know the depth beforehand costs something.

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

**Depends on a real card:** how large the share is there. The rule itself (a hidden pixel costs nothing if its depth is known first) holds on any card.

Tools: `tools/perf/overdraw.js`, `tools/perf/budget.js` (run in the page).
