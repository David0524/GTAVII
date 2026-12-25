# Shared street panoramas: what they would cost (12-25, for the look critic, vehicles, oversight)

**M** measured or read from the running game, **E** estimated. Integration 7784d54da.

**Short answer: cheap.** No extra texture slot, about 1-3 MB of graphics memory in use, about 0.3-0.4 MB of download per place. It can replace two things we pay for now. The real cost is work: baking them, and baking again whenever the light changes.

## What is there now
- **Cars, High and Ultra:** already reflect the street they stand in. It is read off the city's collision boxes and painted (1024x512) again every 35 m, at most 1 ms a frame while painting, then filtered once. So walls and gaps are right, but there are no real windows, signs or colours. **Low and Medium:** one made-up street everywhere.
- **Shop glass:** a separate made-up strip (`interiors.streetStrip`, 1024x256), the same everywhere. That is the blank blocks.

## Price
| | now | with panoramas |
|---|---|---|
| texture slots, High on WebGPU (limit 16) | shop glass 6, upper glass 6, traffic paint 4 (M) | shop glass and paint the same: each swaps its present source. Upper glass +1 |
| graphics memory | cars 6.3 MB (E, 768x1024 half floats), shops 1.4 MB (E) | 0.7 MB per picture at 1024x512 compressed with smaller copies (E); 2 to 4 pictures loaded: 1.4-2.8 MB |
| download | 0, both are painted at start | about 0.1 MB a picture (E, from our sky photographs: 2048x512 is 0.03-0.11 MB). 8 places x 3 hours = 24 pictures, about 2.5 MB, fetched by place; one place at start, 0.1-0.3 MB |
| main thread | up to 1 ms on frames that paint, plus a filter pass (from the code) | none of that, if the smaller copies are filtered offline |
| graphics card | | about the same (U): one lookup in place of one |

Full-detail cars were not in view, so their slot count is not measured; vehicles should check it first.

## What to watch
- **Brightness range:** lamps and the sun need more than 8 bits, or night reflections go flat.
- **Place:** a picture is right where it was taken and wrong 50 m on. Shop glass shows this more than paint does, as you walk past flat panes: it needs the far houses placed at a real distance (as the strip does now), not a plain panorama.
- **Hours:** three pictures blended make double shadows. Better light from the scene's own sky and sun over a neutral picture, or switch while nobody looks.
- **Baked too early, thrown away:** the light is still changing. Bake last.

## My recommendation
1. Shop glass first, two or three places, with the pictures taken in the game: it is the visible fault, and nothing else covers it.
2. Cars on Low and Medium take the same pictures.
3. Cars on High and Ultra only if the pictures look better side by side: theirs already follows the street.
