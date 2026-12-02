
## From interiors: 12. Below-grade interiors: subway stations, the 33rd St passage, cellars
The subway (Herald Square mezzanine and platforms, the old 33rd Street passage, the Penn Station IND platform), the Arden boiler-room cellar and the Corwin elevator pit (M19) all sit below street level. Interiors can build the geometry and colliders down to about −12 m, but the world ground and terrain colliders at street level block the way down.
Needed from the engine:
1. **Ground cut-outs:** a list of polygons (world x/z) where the street or sidewalk ground mesh and its collider are removed. Interiors would publish them per chunk beside the traversal files (`public/data/interiors/below/<i>_<j>.json`). Typical cases: subway stairwells (about 1.6 × 4 m, with a railing kerb), sidewalk cellar doors, building basements (inside footprints, which have no ground collider today).
2. **Subway stair entrances:** the engine owns the street-level stair kiosk and railings (exterior geometry, the green globe lamps); interiors own everything below the first landing.
3. **Rendering below grade:** the sky and sun are off when the camera is in a below-grade cell. Interiors already flag such cells; a flag `underground: true` on CellOut is proposed.
Until this lands, below-grade interiors are built and testable in the `?interiors=1` gallery but not reachable in the game. The Arden boiler room was moved to grade for this reason.

## From interiors: 13. Light records for the PBR/probe foundation (addendum to request 9, 2026-12-02)
Oversight asked that interiors use the engine's probe and lightmap path, not a parallel one. Until request 9 lands, interiors keep baking into vertex light. The records are already in the shape the foundation will consume, so the switch is a consumer change, not a data change:
- `BuiltInterior.lights[]` (`LightOut`): per-cell x, y, z, colour, intensity, kind and flicker.
- **New kind `shade`:** an enamel or steel shade over a bulb. It is a downward spot, full intensity within about 23°, cut off at about 45°, with a 3% spill outside. It is used by `pendant()` and `workLight()`.
  - These are the natural candidates for the "2 shadowed per cell" budget.
  - `tube` is a 1.2 m linear fluorescent, `neon` is omnidirectional with little reach, and `bulb` is a bare or opal source that throws more down than up.
  - Window portals (`PortalOut` with b = -1) carry the glazed opening for sun and sky.
- **New `BuiltInterior.haze`:** smoke or dust density per metre of view distance (the Arden bar is 0.02). The interiors material fogs toward a lamp-lit warm grey. Please carry it as a per-interior volumetric or fog parameter in the PBR path.
- **Asks:** confirm `shade` as a spot type in the light importer, and say whether interiors should tag the two shadowed lights per cell explicitly (proposed: `LightOut.shadow?: true`), or whether the engine picks them by intensity and kind.
