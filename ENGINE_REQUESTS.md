
## From interiors: 12. Below-grade interiors: subway stations, the 33rd St passage, cellars
The subway (Herald Square mezzanine and platforms, the old 33rd Street passage, the Penn Station IND platform), the Arden boiler-room cellar and the Corwin elevator pit (M19) all sit below street level. Interiors can build the geometry and colliders down to about −12 m, but the world ground and terrain colliders at street level block the way down.
Needed from the engine:
1. **Ground cut-outs:** a list of polygons (world x/z) where the street or sidewalk ground mesh and its collider are removed. Interiors would publish them per chunk beside the traversal files (`public/data/interiors/below/<i>_<j>.json`). Typical cases: subway stairwells (about 1.6 × 4 m, with a railing kerb), sidewalk cellar doors, building basements (inside footprints, which have no ground collider today).
2. **Subway stair entrances:** the engine owns the street-level stair kiosk and railings (exterior geometry, the green globe lamps); interiors own everything below the first landing.
3. **Rendering below grade:** the sky and sun are off when the camera is in a below-grade cell. Interiors already flag such cells; a flag `underground: true` on CellOut is proposed.
Until this lands, below-grade interiors are built and testable in the `?interiors=1` gallery but not reachable in the game. The Arden boiler room was moved to grade for this reason.
