# Streets: progress

Owner: streets (`claude/streets-74`, based on `claude/weather-74` 1bf50da3, which holds the engine's head, baked light and the wet ground).

## Board 0: before (`shots/streets/00_before_noon.jpg`)

High, WebGL2, 12:30, the running game with its crowd and traffic. `tools/streets/shots.ts`, views in `tools/streets/views.ts`.
Not yet taken: WebGPU, golden hour, night, wet.

What betrays each picture:

1. **Madison Square, 0.5 m.** Flag joints are 7 cm soft shadows, not cut lines. A second, unrelated set of joints from the photographed
   texture runs under them. The surface is a cloudy smear. No curbstone, no gutter: the slab ends in a line. No gum, cracks or covers.
2. **Madison Square, driving.** The road is one black tone from curb to curb. Lane dashes are clean, even and untouched by traffic.
3. **Herald Square, 1.7 m.** The same smear, blue in the shade. The curb has no top or face of its own. The roadway is blank.
4. **Herald Square, driving.** Six lanes with no wheel tracks, oil, patches, covers or cracks. Hoop fence and grass meet the road with no curb.
5. **W 31st, 0.5 m.** Flags are not laid out from the curb. Nothing at the curb line, nothing in the gutter.
6. **W 31st, 1.7 m.** No cellar doors, vault lights, gratings or coal covers on a block that was full of them. No stains at shop doors.

Cost of what stands in the street, one frame: 507 to 709 draws and 2.9 to 4.6 million triangles in all. Street furniture takes about 45 to 55
draws, signals 12, lamps 11 to 14, ground 18 to 21.

## Order of work

1. One ground material: asphalt, flags, gutters, wheel tracks, oil, cracks, worn paint. One texture array instead of three.
2. Curbstones, covers, gratings, cellar doors, vault lights, patches, cable cuts, stains: one mesh and one draw a chunk.
3. Lamp, signal and sign poles with three distance steps. Roof tanks.
4. Furniture: right models and places, few draws, collision agreed with sim.
5. Madison Square finished first, then W 31st, then the rest of the map. Bryant Park's benches and lamps after that.
