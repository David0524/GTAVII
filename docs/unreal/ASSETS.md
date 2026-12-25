# Asset contract: how every piece reaches Unreal

> **Closed on December 25, 2026.** The owner decided: no money, and our own engine instead of Unreal (docs/PLAN.md on claude/awesome-keller-i9tmmu). Nothing here was ever run in Unreal. Kept as notes; do not act on it, spend nothing.

December 25, 2026. For Unreal 5.9. Read it whole; it is short on purpose. Questions to the Unreal chat.
**Status: checked against Epic's documentation, not yet tried in Unreal.** If the first real import shows an error here, this file changes and you are told.

## 1. What you deliver
One folder per piece on your own branch: `unreal/Import/<chat>/<piece>/`, holding
- `<piece>.glb`: glTF binary, shape only, **no pictures inside**
- `asset.json`: what it is, its materials, where it stands (section 6)
- its own textures as PNG. Textures several pieces share go once into `unreal/Import/<chat>/shared/`

Then run `python3 unreal/Tools/check_asset.py unreal/Import/<chat>/<piece>`. It must end with `OK`. No Unreal needed.
The repository is **public**: only work we made or may publish. Nothing from Epic, Fab or a photograph that is study-only.

## 2. Units, axes, scale
- 1 unit = 1 meter, scale 1. Real sizes.
- Same axes as the game: **x east, y up, z south**. Origin of the world: the Flatiron's north tip. You never convert; the import does (Unreal x = our x, Unreal y = our z, Unreal z = our y, times 100).
- Turn (`yaw`) in degrees, as three.js `rotation.y`: counterclockwise seen from above.
- **Origin of a piece:** building = its street corner or door at sidewalk height, model turned as it stands in the world (yaw 0). Prop and furniture = middle of its foot. Car = middle, on the road, **front toward +z**. Person = between the feet, facing +z.
- Transforms applied: no scaling, mirroring or shear left on nodes. Triangles counterclockwise from outside. Normals included.

## 3. Names
Lower case, digits and `_`. Never rename a piece once it is delivered; ids from the game (building ids, `char.*`, `item.*`) stay as they are.

| Thing | Name |
|---|---|
| fixed mesh / mesh with skeleton / clip | `sm_wu186` / `sk_nick` / `a_walk_tired` |
| part (node in the glb) | `body`, `door_fl`, `glass`, `cornice` |
| material slot | `brick_red_worn`, says what it is, not where |
| textures | `t_brick_red_bc.png`, `_n`, `_orm`, `_m` (mask), `_e` (light) |

## 4. Shape
- **Real geometry, not tricks:** bricks' relief may be a normal map; sills, mullions, moldings, fire escapes, letters and panes are modeled. No browser budgets and no hand-made distance steps: Nanite does that.
- Nanite **on** for everything solid or cut out (masked). **Off** for glass and anything translucent, and for heads with expression shapes (Nanite does not support those). Glass is therefore always its own node and material.
- Closed walls with thickness (15 cm or more for outer walls), or light leaks through. No faces lying in the same plane. Rooms you can see into are real rooms.
- File limit 50 MB per glb. Bigger: split it into sensible parts.
- **Collision:** simple hulls as extra nodes named `UCX_<part>_01`, `_02` (convex), or `UBX_` (box). Without them say `"collision": "complex"` (walls: use the mesh itself) or `"none"`.

## 5. Surfaces
- `bc` base color: 8-bit PNG, sRGB, **no light, shade or reflection painted in**. Darkest about 0.02, brightest about 0.8, linear.
- `n` normal: OpenGL style (green up), as our textures already are. The import flips it for Unreal; do not flip it yourself.
- `orm` in one picture, linear: **red = occlusion, green = roughness, blue = metal** (metal is 0 or 1). As our texture library has it.
- Sizes in powers of two: 2048 normal, 4096 only for what the camera meets close up (faces, hero cars, shop fronts at eye level), 1024 or less for small props. Aim: about 500 pixels per meter at eye level, 250 above the second floor. PNG masters, not KTX2 and not webp.
- **Two kinds of UV**, always in the first channel: *repeating* materials: UV in **meters**, and `tile_m` says how many meters one picture covers. *Unique* textures: 0 to 1, no `tile_m`. No lightmap UVs.
- Vertex color is allowed: red = dirt, green = wear, blue = free; 1 = clean, 0 = full (a missing color reads as 1). Say so in `asset.json`.
- Any look that exists only in shader code goes under `not_exported`, in one clear sentence with its numbers. The Unreal chat rebuilds it.

## 6. asset.json
```json
{
  "id": "sm_wu186", "kind": "building", "by": "exteriors", "game_id": 3742,
  "mesh": "sm_wu186.glb", "parts": "combined", "nanite": true, "collision": "complex",
  "place": { "p": [-32.9, 0.02, -16.3], "yaw": 0 },
  "materials": {
    "brick_red_worn": { "type": "opaque", "bc": "../shared/t_brick_red_bc.png", "n": "../shared/t_brick_red_n.png", "orm": "../shared/t_brick_red_orm.png", "tile_m": [2.0, 2.0], "tint": [0.9, 0.8, 0.75] },
    "glass_old": { "type": "glass", "color": [0.9, 0.95, 0.92], "rough": 0.03 },
    "sign_bar": { "type": "emissive", "color": [1.0, 0.12, 0.05], "nits": 900 }
  },
  "lights": [ { "type": "rect", "p": [-40, 3.1, -12], "size": [1.2, 0.3], "aim": [0, -1, 0], "lumens": 2800, "kelvin": 4000, "on": "shop_hours" } ],
  "sources": "own work; brick from ambientCG Bricks097 (CC0)",
  "not_exported": ["soot under ledges: shader, 0.4 of the color over 0.95 m"]
}
```
`type`: `opaque`, `masked`, `glass`, `emissive`. `bc`, `n`, `orm` may be left out and given as numbers: `color` (linear), `rough`, `metal`. Every material slot of the glb must be listed, and nothing else.
`parts`: `combined` = one mesh; `separate` = one mesh per node, for what moves. Then add `"pivots": { "door_fl": { "p": [0.9, 0.7, 0.4], "axis": [0, 1, 0], "max_deg": 68 } }`; the nodes themselves stay where they belong in the closed car.
Lights: position relative to the piece, brightness in lumens, color in kelvin or `color`. Real lamp values, not "looks right in the browser".

## 7. People and movement
- One skeleton for everybody, the one in `src/characters/rig.ts`: same joint names (`root`, `pelvis`, `spine_01` ... `ball_r`, `jaw`, `eye_l`), same order. Extra bones (skirt, coat, hair) only as children, named `x_*`.
- At most 8 joints per point. Body, garments, hair and head as separate nodes with one shared skeleton.
- Clips: one glb per clip with skeleton and no mesh, 30 frames a second, walking distance on `root`, loops close exactly. In `asset.json`: `"loop"`, `"speed_mps"`, and moments such as `"events": {"foot_l": 0.42}`.
- Expressions: shapes (morph targets) on the head, with their names listed. **Open:** whether faces stay ours or use Epic's MetaHuman. Do not rebuild heads for it yet.

## 8. How a street block is laid out
Placement is **data, never baked into a mesh**: `unreal/Data/blocks/<area>.json`, world coordinates in meters.
```json
{ "area": "fifth_23rd", "ground": [ { "kind": "sidewalk", "rings": [[[x, z]]] } ], "paint": [ { "kind": "crosswalk", "width": 0.3, "pts": [[x, z]] } ],
  "buildings": [ { "game_id": 3742, "height": 31.1, "rings": [[[x, z]]], "asset": "sm_wu186" } ],
  "put": [ { "id": "meter_014", "asset": "sm_parking_meter", "p": [-44.6, 0.1, -40.6], "yaw": -0.1, "vary": 7 } ],
  "lamps": [ { "p": [x, y, z], "yaw": 90, "kind": "mercury" } ] }
```
The Unreal chat makes the first version out of `public/data/` with `tools/unreal/exportBlock.ts`. Streets owns what stands on the street afterward, exteriors the building list. A building without `asset` appears as a plain gray block, so gaps are visible.

## 9. Existing JSON
`content/` stays the one source for missions, lines, prices, hours, signs. Unreal copies it when building and reads the same files while running; nobody retypes data into Unreal tables.
Keep it plain JSON in UTF-8, ids unchanged, keys starting with `_` are notes and ignored, dollars as in the files today (the game counts in cents), times as `"HH:MM"`. No numbers hidden in text or code: if Unreal needs it, it belongs in the file.

## Epic's pages behind this (5.9, read December 25, 2026)
Interchange import and its Python classes; FBX static mesh pipeline (UCX_ names; the importer's own option covers glTF too, to be proven by the test piece in `unreal/Import/calibration`); Nanite (opaque and masked only, no morph targets); coordinate system (left-handed, z up).
