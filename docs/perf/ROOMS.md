# Indoors: the room first, the street last

Integration 0b5de1484 with `docs/patches/room-first/0001`, 12-31. WebGL2 in software, 960x540, camera just inside the street door, looking in. One frozen moment, five times each way in turn, the game's own order against three's.

| room, hour | High: before | room first | ceiling | Low: before | room first | ceiling | pixels off, High / Low |
|---|---|---|---|---|---|---|---|
| Corwin lobby 13:00 | 1275 ms | **-13.2%** | -41.0% | 373 ms | **-12.7%** | -33.6% | 0 / 0 |
| Corwin lobby 22:30 | 1810 ms | **-25.5%** | -49.3% | 396 ms | **-6.7%** | -29.9% | 0 / 0 |
| Herald lunch counter 13:00 | 1546 ms | **-16.3%** | -37.3% | 325 ms | **-8.1%** | -23.8% | 0 / 0 |
| Herald lunch counter 22:30 | 1708 ms | **-20.0%** | -41.5% | 384 ms | **-19.0%** | -32.0% | 0 / 0 |
| Duke's garage 13:00 | 1344 ms | **-18.0%** | -36.3% | 380 ms | **-9.5%** | -19.8% | 1 / 5 |
| Duke's garage 22:30 | 1500 ms | **-21.9%** | -38.6% | 416 ms | **-13.4%** | -29.4% | 0 / 0 |

- **Why:** three sorts by the distance of an object's origin, and the city's shared meshes have theirs anywhere. So the street was lit in full and then covered by the walls of the room one stands in.
- **The rule:** while the camera is in a room: people first, then the room and what stands in it, then everything outdoors. Things that lie on others (`renderOrder` above 0) stay last. See-through things keep their order.
- **Ceiling:** only visible pixels lit, same picture. Between a fifth and half of the frame indoors is still lit for nothing; the rest needs shape-first (own engine).
- **Tried and dropped:** furniture before walls. Walls, floor and built-in furniture are one mesh; reordered inside it, High moved between -5% and +4%. Drawing separate objects before the walls but the street before both was 18 to 33% slower.
- **Not checked:** WebGPU, Ultra, a walk through a door (the order switches there, the picture should not), a real graphics card, the main thread's cost of the new sorting.

`?roomfirst=0` is the old way. Tool: `tools/perf/roomOrder.js`. Tests: `tests/roomFirst.test.ts`.
