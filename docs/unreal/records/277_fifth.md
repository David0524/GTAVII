# 277 Fifth Avenue and the corner of E 30th Street: complete record

For rebuilding in Unreal. Written by exteriors 6, December 25, 2026. Everything here can be used without reading the browser code; the code it comes from is
`src/world/exteriors/fifth/fifth277.ts` (281, 279, 277) and `fifth271.ts` (275, 273, 271) on `claude/exteriors-fifth-74`.

**How sure:** (R) city record · (M) measured by me on a photograph, about 5 percent either way · (E) judged by eye from a photograph · (G) guessed, no source.
All heights in meters over the sidewalk at the front. "Left" and "right" are as seen from the street. Colors are linear reflectance (0 to 1), clean, before dirt.

## Where it stands
Fifth Avenue, east side, from E 30th Street south. World coordinates of the game: x east, z south, meters.

| House | Front line x | z from, to (left to right) | Width | Height | Built | Gone |
|---|---|---|---|---|---|---|
| 281, corner | -4.46 | -578.56 to -570.87 | 7.69 (R) | 12.5 (R 41 ft) | 1949 (R) | 2016 |
| 279 | -5.16 | -570.87 to -563.47 | 7.40 (R) | 18.9 (R 62 ft) | 1915 (R) | 2016 |
| **277** | **-5.16** | **-563.47 to -556.34** | **7.13 (R)** | **23.1 (R 76 ft)** | 1910 (R) | 2016 |
| 275 | -4.44 | -556.32 to -549.08 | 7.24 (R) | 16.9 used; records 18.3 | 1925 or older | 2017 |
| 273 | -4.86 | -549.08 to -541.48 | 7.60 (R) | 18.3 (R 60 ft) | 1925 or older | 2017 |
| 271 | -4.86 | -541.48 to -532.96 | 8.52 (R) | 18.4 (R) | 1925 or older | 2017 |

All run back to about x 26. 279 and 277 stand 0.7 out past 281 and 275, so their side walls show there.
281's corner is a quarter circle of radius 1.5 above the ground floor; at street level it is cut off straight, 2.5 back on each street, with the door in the cut.

## Photographs (study only, link, never copy into the game)
City color tax photographs, about 1982 to 1987, Municipal Archives: https://80snyc.bdon.org/photos/1/00859/0087.jpg (**277**), `0086` (279), `0085` (281), `0088` (275),
`0004` (273), `0003` (271). They are 150 to 200 pixels wide: enough for shape and rhythm, not for surface.
281's lot is empty on June 30, 1938 (https://www.oldnyc.org/#708471f-a, reported by building research 1; I have not opened it).
**Never fetch from 1940s.nyc**: its robots file bars us. The owner could look up block 859, lots 86 and 87 there by hand (279's cornice; whether 277 once had one).
**Confidence C**: the photographs are about ten years later than 1974. Nothing proves that the arches and the shop front of 277 were there in 1974.

## 277: shape
### Levels
| From | To | What | |
|---|---|---|---|
| 0 | 3.95 | ground floor, cream, four arches | M |
| 3.85 | 4.07 | dark ledge, 0.30 out, 0.02 past both sides | M |
| 4.05 | 4.27 | dark base under the bay, 0.13 out | G, closes the joint |
| 4.25 | 6.55 | bay window 1, the tallest | M |
| 7.85 | 9.87 | bay window 2 | M |
| 11.45 | 13.47 | bay window 3 | M |
| 15.05 | 17.07 | bay window 4 | M |
| 17.10 | | head of the frame's opening | M |
| 18.20 | 18.60 | stone ledge, 0.24 out | M |
| 18.78 | 21.95 | windows of the top floor, set back 1.2 | M |
| 21.95 | 23.1 | smooth panel, thin metal edge on top | M |

Floor to floor 3.60 in the bay. Dark bands between the windows: 1.30 above the first window, 1.58 above the others. Band to story in the photograph: 0.39 and 0.45.

### Frame (stone or terracotta, pale)
Piers 1.00 wide on the left, 0.95 on the right. The opening is 5.18 wide and 12.85 high. Three plain steps round it: the wall; a strip 0.20 wide, its outer edge
0.66 from the opening, 0.10 out; a strip 0.20 wide, outer edge 0.34 from the opening, 0.06 out. They turn across the head in square corners. A keystone in the middle under the ledge:
0.40 wide, 17.94 to 18.54, 0.32 out. Blocks 0.50 high and 1.10 long, half a block shifted from row to row (G: the photograph is too small to show joints).
Building research calls the material white terracotta; I drew it as limestone. **Open.** A sharp photograph would settle it. Terracotta would have thinner joints and a faint glaze.

### Bay
Dark metal, four floors high, set in the opening. In plan: a flat middle, and at each side a wing 1.30 wide that bends back.
The bay swells out of the opening: at the frame it lies 0.70 behind the wall face, its middle only 0.08 behind it.
Wing curve, t from 0 (at the frame) to 1 (where it meets the middle):
`along = 1.30 (0.45 t + 0.55 (1 - cos(t 90 deg)))`, `depth = -0.70 + 0.62 (0.45 t + 0.55 sin(t 90 deg))`.
From the photograph's angle the left wing is nearly edge-on and dark. Oversight has passed this shape against the photograph: keep it.
Each window: one sheet in each wing (bent) and one wide sheet in the middle, no crossbars. Thick posts at the four corners of the bay: 0.15 wide, 0.15 deep, with a thinner fillet 0.06 wide
in front. Thin inner frame 0.07 at the sill, 0.08 at the head.
Ledges on each band, from the window up: at the head 0.18 high, 0.17 out, with a fillet 0.07 high, 0.10 out; two thin lines at 45 and 62 percent of the band, 0.05 to 0.06 high, 0.07 out;
under the next sill 0.13 high, 0.13 out; the sill 0.14 high, 0.21 out.

### Top floor
Three plain windows with no frames visible in the photograph, left to right 0.42 to 1.85, 2.20 to 4.75, 5.10 to 6.70, each 18.78 to 21.95, 0.22 deep. Wall pale gray-white.

### Ground floor
Four equal round arches. Centers at 0.83, 2.475, 4.12 and 5.765 from the left. Radius 0.62. The arches spring at 2.24 and reach 2.86. 0.405 of wall between them.
Opening 0.34 deep. Dark frame 0.085. A bar 0.10 high at the spring; above it a fan of five ribs from a small half ring (radius 0.10 to 0.16).
The first arch on the left is the door: two leaves, glass from 0.4 up, dark vestibule on its left half, brass pull. The other three are show windows with sills 0.26 over the sidewalk.
The lettering sits midway between arches and ledge: letters 0.32 high, foot at 3.10, centered, about 5.2 long.

## 277: surfaces
| Part | Color, linear | Finish | Notes |
|---|---|---|---|
| Frame | 0.67 / 0.59 / 0.43 | matte, roughness about 0.85 | block to block 10 percent lighter or darker, a trace warmer or cooler |
| Ground floor | 0.61 / 0.52 / 0.36 | matte, painted or rendered stone | darkens to 0.4 of that at the foot, over 0.95 m |
| Bay metal | 0.024 / 0.026 / 0.023, green-black | roughness about 0.55 | each piece faded its own way, 0.85 to 1.35 times; gray-tan dust on what lies flat |
| Top floor wall | 0.39 / 0.39 / 0.35 | matte | |
| Main ledge | 0.08 / 0.063 / 0.04 | roughness 0.85 | dark bronze-brown |
| Arch frames | 0.06 / 0.048 / 0.038 | roughness 0.85 | |
| Letters | 0.12 / 0.012 / 0.04 | paint | dark maroon |

**What the browser could not do, wanted by oversight and the owner:**
1. *Stone:* real relief at the joints, not drawn lines; tone that varies inside a block; fine tooling; soot gathered under the ledge, under the keystone, below the sill, along the frame's inner edge
   and in the corners; clean streaks where rain runs. The left edge of the left pilaster must not look torn. In the browser the neighbor's rough limestone texture shows there.
2. *Glass:* old plate, slightly warped, every pane leaning differently. By day it mirrors sky or the houses across and the room behind is dim. Never one flat black or gray. Shades in some: white, cream or
   gray, drawn to different heights. No colored drapes in business houses.
3. *Metal:* a little gloss worn dull at the edges, rust runs from the ends of the ledges, dust.
4. *Night:* lit by the shop, the lamps in the first bay window, a few rooms above; street lamps wash the lower two floors. After dark most upper floors of a trade house are dark.

### Behind the glass
- **First bay window**, a showroom: table 1.24 by 0.65, 0.68 high, five folded pieces on it; a dress form at each side, one tan, one wine red; two enameled dome lamps on cords, 0.38 across, green-gray outside, white and lit inside;
  two pale framed boards on the back wall. Room 1.10 deep in the browser; make it a real room.
- **Third bay window** (second from the top), middle pane: steel shelves with cartons and bolts of cloth, as in the photograph.
- **Shades**: share of the pane covered, left, middle, right. Second window: 0.94, 0.9, 0.4. Third: 0.93, stock, 0.62. Top: 0.9, 0.35, 0.95. Lowest: none, showroom, 0.12. (E: after the photograph where it can be read)
- **Show windows**: stocking legs toe up, 0.98 high; gloved hands on turned stands; flat boxes in stacks on two glass shelves at 1.62 and 2.05; wine red plinth 0.28 high.
  This stock belongs to HOSIERY & GLOVES, my own guess. See "Shops".

## The neighbors
**281, 1949.** Smooth buff wall (0.50 / 0.43 / 0.30). Two ribbon windows run round the corner: 5.15 to 7.20 and 8.75 to 10.70 (M), 0.14 deep, steel frames, thin blue-green sill 0.16 / 0.25 / 0.24. The corner panes are one bent sheet.
Flat metal edge on top. A low floor 1.9 high set back 2.6 on the roof. Ground floor 3.45 high: glass fronts under a cloth awning on both streets, cream with a red edge, red bulkheads. The middle of the E 30th St ground floor is hidden in the photograph (G).
**279, 1915.** Metal front between slim pale piers, 0.30 left and 0.12 right. Sills at 3.91, then every 3.70. Windows 2.05, 2.15, 1.95 and 1.55 high. My window cuts: 4, 4, 3 and 4 lights. **Building research reads the same photograph differently:**
three panes a floor with a row of small panes above, and small blocks under the cornice. Look again before rebuilding. The first band over the windows is stone-colored; the ones above dark metal,
in separate sheets with a seam at each post, each faded differently, screws at the corners. The cornice is cut off in the photograph (G).
**275.** Brown brick, plain, flat parapet (0.24 / 0.17 / 0.11 before variation; more ochre in the photograph, whose color cannot be trusted). Three windows a floor at 19, 51 and 83 percent of the width, 1.0 wide, 1.55 high, sills at 8.6, 11.5 and 14.3.
Each window has white painted stone round it: posts 0.17 wide turning 0.24 back into the opening, a **thin** lintel (0.13 high, 0.065 out), a sill 0.10 high, 0.12 out. Edges soft, stained below, dripping soot.
(Oversight: the first version's lintels were thick gray blocks.) Mended brick in places. Show window 4.95 to 6.95 across the second floor, sign board 3.55 to 4.95, shop below with the door at the right.
**273.** White painted brick above, three windows at 18, 50 and 82 percent, 1.05 by 1.85, sills 11.0 and 14.1, dark bracketed cornice. Below it a dark metal front: three wide panes 6.1 to 9.6 with a crossbar at 8.75, dark panel in three sheets below, yellow sign.
**271.** Dark gray painted brick, three windows 1.1 by 1.95, sills 8.5, 11.8, 15.0, the same cornice line. The two lower floors smooth pale stone with one window 2.9 by 1.8 at 5.0 and a stair door at the right.

## Shops
All shops of 1974 are unknown. What the browser shows now, and narrative's later list (`content/signs_east.json`, builder "exteriors 6", branch claude/sharp-maxwell-jnb6hr), **which wins**:

| House | In the browser | Narrative | Window line |
|---|---|---|---|
| 281 | NOSHMAN, DELICATESSEN | stays NOSHMAN | deli window: CORNED BEEF SINCE BREAKFAST |
| 279 | IMPORTED LINENS | FLUFF & NAP TOWELS | SOFTER ON ONE SIDE |
| 277 | HOSIERY & GLOVES | SALAD FORKS ONLY (cutlery) | KNIVES IN THE BACK. OF THE SHOP |
| 275 | TEXTILES | none given | bolts of cloth: standing along the back, folded on a table with ends hanging, calm colors, some patterned |
| 273 | CAMERAS | SILVER PLATITUDES | TRAYS · CUPS · CONGRATULATIONS |
| 271 | ORIENTAL RUGS | none given | |

If 277 becomes a cutlery shop, its window stock changes with it.
**Lettering:** the browser's letters are one Arial-like font. Wanted: painted or cut-out letters of the 1930s to 1950s, uneven weight, a thin shadow, standing 1 to 3 cm off the board; NOSHMAN in red neon script.
Boards need a rim, screws, faded paint, dirt washed down from the top edge.

## The street in front (stage 4, not built)
Sidewalk dusty and spotted with gum, a standpipe at the wall, a cellar hatch, a hydrant. Across E 30th St: 285 to 299 Fifth, a very large brick block, 60.4 high. Across Fifth: 284 (the Wilbraham, LP-2153), 276.

## Views to judge by
| View | Camera x, height, z | Looking at |
|---|---|---|
| The photograph's angle, estimated | -28.4, 1.65, -546 | -4.35, 9.8, -560.2 |
| Straight across | -28.4, 1.65, -559.9 | -5, 9.6, -559.9 |
| Sidewalk | -10.2, 1.60, -561.2 | -5.1, 3.5, -559.7 |

Browser pictures: `shots/exteriors/fifth/corner277_5_afternoon.jpg` and `corner277_5_sidewalk.jpg`. They are older than the thin lintels and the calmer cloth.

## Cannot be exported as it is
- All glass: its reflections, shades and rooms are made in the shader (materials `glass`, `shopglass`, `clearglass`). Model rooms and shades, or use Unreal's own.
- Stock and lamps in `globe`: their light is baked into vertex colors. They need real materials and lights.
- Soot runs (`streak`) and light on the sidewalk (`pavespill`): decals and lights in Unreal.
- Block tones, dirt toward the foot and shading under ledges: vertex colors.
- Smooth stone, metal, boards: plain colors without texture (`roofkit`, `sash`, `paint`). They have no useful UVs for a texture yet.
- Brick on 275 and limestone on 281: the texture files exist, but brick-by-brick tone, weathering and joints are added in the shader.
