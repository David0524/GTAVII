# The exteriors kit: how seven chats build on one copy

Owner: exteriors (Madison Square), branch `claude/exteriors-madison-sq`. Build on the newest commit whose message starts with **KIT**.

## Whose streets

| Chat | Branch | Area | Folder |
|---|---|---|---|
| exteriors | claude/exteriors-madison-sq | Madison Square, up to the W 27th St roadway (z -351), west up to the houses that front on Sixth Avenue | `src/world/exteriors/` |
| exteriors 2 | claude/exteriors-herald-74 | Herald Square, W 34th St, Penn | `herald/` |
| exteriors 3 | claude/exteriors-tenderloin-74 | W 27th to W 33rd St | `tenderloin/` |
| exteriors 4 | claude/exteriors-42nd-74 | 42nd St, Bryant Park, Fifth above 35th | `midtown42/` |
| exteriors 5 | claude/exteriors-garment-74 | Garment District, W 35th to W 40th, Sixth to Ninth | `garment/` |
| exteriors 6 | claude/exteriors-fifth-74 | Fifth 27th to 35th, Empire State, Madison Ave | `fifth/` |
| exteriors 7 | claude/exteriors-chelsea-74 | Sixth Avenue, both sides, W 21st to W 27th, corner houses with their side street fronts, and everything west of it | `chelsea/` |

Ground, street furniture, trash and roof water tanks belong to the streets chat (claude/streets-74).

## Add an area

1. Put everything in your own folder; its `index.ts` exports `AREA_BUILDINGS` and `AREA_GROUPS`.
2. In `areas.ts` uncomment the two lines under your heading. Touch no other line there. Two fronts with one id throw at load.
3. Row fronts: `npx tsx tools/exteriors/rowdata.ts <ids> <out file> <export name>`, then `rowSpec(front, previous)` in street order.
4. Landmarks: `mass` (stacked footprints, `mass.ts`) or `build` (your own builder, with `FacadeTools`).

At a seam between two areas the party wall or gap belongs to whoever builds the taller house.

No new hand-made front on a lot that docs/research/buildings/SUSPECTS.md (claude/building-research-74) lists, until the lot has its record.

## Change a shared file

Shared: `kit, facade, rowKit, mass, materials, nodes, heroMerge, far, setback, props, areaClutter, glyphs, glyphsSlab, buildings, areas` and `tools/exteriors/{closed,rowdata,rowrank,survey}`.
Push the change on your branch as its own commit with nothing of your area in it, and send the hash. The owner takes it by cherry-pick and publishes
the next KIT commit. Until then keep it on your branch: do not wait for it.

From KIT 1.2 this branch stands on claude/integration-74 (7ea2ed5db, with f8bf6872e's loader change) and holds the loader itself: `src/world/ExteriorHeroes.ts, heroCut.ts,
heroWorker.ts, heroBase.ts`. There is no heroes patch any more. Merge this branch and build. A loader change of yours goes the way of any shared file. The curb's trash is
streets' (cff5b0ace or later must be in the build).

## What the loader draws, by distance from a front's box

| Distance | Drawn | Built by |
|---|---|---|
| under 26 m, Ultra only (`?heronear=35` to compare) | every sash and bracket (LOD0); real sashes to 11 m up (`sashTo`), plain crowns from 25 m up | `buildHeroBuilding`, lod 0 |
| to 90 m | LOD1 | lod 1 |
| 90 to 260 m | flat windows that still light up (LOD2) | lod 2 |
| past 260 m | a few quads in one material for the whole city (`farwall`) | `far.ts` from the same spec |

`?heromile=0` turns the last one off, `?heromerge=0` all merging. Fronts behind the camera are left out (`?herobehind=1` draws them), and a front that
turns every street face away draws its LOD2 from 25 m (`?heroaway=0`).

For a staged shot from afar: `heroes.fullIn(frustum)` draws every front in that view whole at any distance, `fullIn(null)` gives the distances back. Only at a cut,
only on High and Ultra (the opening: +0.43 million triangles, no more draws).

## Shop storeys

`enamels` (each shop its own paint), `quiet`, `trade` (every bay one kind), `shopKind` (the same, but doors keep theirs), `freight` (steel doors; `freightOpen`: open on a hall), `named` (the bay has its own painted name), `lots[].plain`, `lit` (lit
windows by storey), `marginB`, `mansard.open`, `cut` (an outline of any shape), `seat`.

**Window cards** (KIT 1.4): `content/window_cards.json` is narrative's list; `tools/exteriors/winsigns.py` draws 144 of them (12 x 12 on a 2048 sheet)
and writes `windowCards.ts`. `cardAt()` in facade.ts picks by shop kind and by place along the street, so a building never shows one card twice.
To change a card, change the JSON and run the tool; do not edit the sheet or `windowCards.ts`.

**A room built into the front** (a lobby, a dressed window) shows through at any distance if its pane's red is raised by 2: `k.rgb = t.shopRGB(...); k.rgb[0] += 2`.
Other clear panes fade to the stocked room between 32 and 45 m, because interiors' rooms are not there yet.

- **Shop windows follow the trade.** A bay nobody names (no door, no index, no `shopKind`, `trade` or `dress`) gets a trade without food, never its neighbor's display.
  Give a real food shop its kind, or it won't show food. `floor(seed * 8)` is the display's version, another for each shop of a kind along a front.
- **Shop fronts are dealt out shop by shop** (`shopStyle.ts`): twelve makes of frame, panel, sign band and pier, never two alike side by side. Your landmark keeps its own look
  with `plainShops: true`; one store along a whole face (`shopKind`, `trade`) gets one make. On a row of your own, let `rowSpec(f, prev)` see the house before: it alternates.
- **A name of your own over a bay:** give the words, `dress: [{ trade: 'CHICKARELLI POULTRY' }]`, and the window follows them (`trades.ts`); a door's kind is `kindOfSign(words)`.
- **Facings:** `bronze` with a code in uv.y draws brushed metal, Vitrolite, enameled panels, tile and stainless (`TRIM`). One material, one draw.
- **Real doors are interiors'**, 0.12 m in from the wall line. The kit leaves that doorway free close by and shows the shop there from 15 m on. Shops nobody can enter get a porch.
- **A door with a room behind it needs free depth.** The player collides with the map's own wall, not with your front. Where your 1974 front
  stands off the map's line, the old wall can stay behind the door. `tests/exteriorsDoorDepth.test.ts` looks 2 m in behind every such door; a story room's
  stretch is left out by `npx tsx tools/interiors/bakeCuts.ts` (run it again when a front or room moves).
- **Polished metal at a door:** `bronze` (no texture; the vertex color is the metal's own). One more draw where it appears, folded into `shopfront` on Low.
- **One sheet of show-window glass:** `glassRGB` with height 0 draws no sash.

## Towers at the street, cornices, balconies (KIT 1.5)

- `face.foot = { kind, mat?, bay?, stone? }` puts something other than shops at the foot of one front (towerFoot.ts). The first floor stays `kind: 'shop'`; its `h` may be 5 to 12 m.
  `columns` (a bank's hall: round columns 95 cm deep, tall bronze windows; give it 8 m or more), `arcade` (round arches; 6 m or more), `granite` (`stone: GRANITE.black|red|gray`,
  bronze doors 1.5 m back), `glass` (1960s lobby 3 m back behind square columns). Doors stand at `face.doors`, else in the middle. They cannot be entered: a front with a
  real room keeps its shops. `rowSpec` uses arcade, granite or glass by itself on a tower's or slab's front over 12 m wide that has no street door in interiors' index.
- `cornice.deep = { pitch, rail?, bay? }` with `proj` 0.8 to 2 m and `h` 2 to 4 m: brackets, dentils, a lip, on request a balustrade `rail` m high (crown.ts). It miters round corners.
  Two lofts of three have one from `rowSpec`.
- `floor.balcony`: a small balcony under each window. `floor.arch`: round heads on a pair. `floor.giant`: an arch through two storeys. `piers` may be a list; `order` gives them base and capital, `every: 2` skips lines.
- `floor.frame = { mat, band, seg?, post?, roll?, bars?, every? }` (stoneFrame.ts): stone round every window at High too, where the plain surround leaves only the sill; flat or round arches, a post between a
  pair, bars in a wide window, only every so many-th bay. Windows over 1.7 m wide never get a blind drawn all the way down.
- `roofLife(k, y, things, lod, shadow)` (crown.ts): machine houses, tanks, stacks, ducts, vents, patches on a big flat roof, in map coordinates, called from `onRoof`.
- `face.quiet = [s0, s1]`: no awnings, boards, cards or gates there. Shops close by themselves after dark, each at its own hour and with its own white (nodes.ts `shopHours`); a live room does not.
- `spec.onRoof(k, y, lod, shadow)`: what stands on a part's roof. Anything seen from the air (the opening) wants it.
- recorded.ts: `RECORDED[id]` lays a front's record over what the kit drew by lot. Look at it with `CAM=x,y,z,tx,ty,tz npx tsx tools/exteriors/wall/wall.ts <out> 60 front:<id>~<part>`.
- The shop's window follows, in this order: a live room, the door's kind, the words on its sign (`dress[i].trade`), interiors' index, a made-up trade.

## Painted walls, posters, gold leaf (KIT 1.5)

The user's artwork (release Images002), aged by tools/exteriors/wallads.py and upperletters.py; names and helpers in wallArt.ts. Then `atlasKtx2.ts`.

- `paintWall(k, 'zissis', s0, y0, width)` on a brick wall, 9 to 13 m wide; `lots[i].ad = 'zissis'` chooses the one on a lot wall, else it goes by lot. The brick's joints show through by themselves.
- `posterRow(k, s0, s1, y0, seed, which)` pastes a run of them. Shops that stand empty have one already.
- `goldTile(e)`: 0 to 31 firms, 32 to 39 the artworks (`GOLD`).
- Slots 13 to 19 of the walls and 7 to 16 of the posters wait for Images003: don't use them yet (`WALLS_DONE`, `POSTERS_DONE`).

After interiors' index changes: rowdata.ts, bayfloors.ts, then `WRITE=1 npx tsx tools/exteriors/shopnames.ts` (the sign keeps the last word over its window).

## The story's signs (KIT 1.4)

`src/world/exteriors/storySigns.ts` hangs the owner's sign pictures. You own the building, so you hang its sign; the sheet and the functions are shared.
- `storyBoard(k, id, s, y, w, lod)`: a name board over a shop front. `storyMarquee(...)`: a canopy; it returns the empty board, for the film's title in your own letters.
- `storyBlade(k, id, s, y, h, lod)`: out from the wall, both sides. `storyGlass(k, id, s, y, w, d, lod)`: painted on a pane.
- Size by width (blades by height); the picture's own proportions give the rest (`storyAspect(id)`). Set `k.f` to the face first. Leave the fascia's own board out there.
- Bulbs, tubes and lit faces shine after dark and go out with the power. One more draw for the front that has one; on Low only the board's body in the sign's color.
- See them all: `npx tsx tools/exteriors/wall/wall.ts <folder> 36 signs` (NIGHT=1 for the night). New pictures: `tools/exteriors/storysigns.py`, then `atlasKtx2.ts`.

## Walls and glass from afar (KIT 1.4)

- Brick and stone don't fade to a flat average. Past 22 m the wall is laid piece by piece in the shader (`grain`, `grainAmp`, `mean` in materials.ts), with a real
  wall's measured spread. `blocks` draws the joints of terra cotta and smooth limestone. Give a tone with `tint`, not with a texture of your own.
- Panes come in three kinds: bare and near black, a shade or curtain lit by the scene, one in five flashing sky. Pass every window its own seed.
- **Blackouts:** `ctx.power` (engine's `powerAt()`, 1 on, 0 off). The kit's windows, shops, neon, marquees, lettering, light pools and `globe` lamps follow it. A light you
  make in a material of your own must be multiplied by `ctx.power` too. One lit window in four keeps a candle.
- Judge a wall on the bench first: `npx tsx tools/exteriors/wall/wall.ts <folder> 40,80,150 <material>` (`NIGHT=1`, `POWER=0`), then in the game.

## Shadows

A front does not cast from its walls. The worker asks the kit for three light casters, positions only and seen from both sides:

- **stand** (always): walls 0.5 m behind the face, cornice, mansard, roof, side walls and awnings. Rows and `floors` specs get it by themselves
  (`shadowProxy` in facade.ts), `mass` specs from `massShadow`. A `build` spec must bring `proxy`: a few boxes in the material `shadow`. Without one it
  casts from its `far.ts` walls, which is safe but has no cornice. So does a `proxy` that draws nothing: a sign part with an empty one casts every letter.

**A `build` whose outline is not its street faces** (a tower over a store, a terminal) needs `ownFar: true` (or `distant`): past 260 m far.ts otherwise makes it
from `faces` and `roofH`, and the tower is gone. Its builder is then called with `part = 'distant'`; `farKit.ts` draws in the shared material.
- **iron**: simplified fire escapes and the awnings, for houses farther than about 28 m and no farther than 110 (back at 100).
- **near**: the window reveals, the real ironwork and the awnings, for houses within about 28 m of the camera, house by house. `iron` and `relief` go in by themselves.
  Anything thin of yours that should throw a shadow up close goes in the material `iron`.

A front casts while the camera is within 110 m + the length of its shadow of its box (its height / tan of the sun's elevation, at most 4 x its height), and stops 25 m farther out (KIT 1.5), whichever way the camera looks.

`?heroshadow=full` is the old way, to compare. If engine exports
`SHADOW_NEAR_LAYER` and `SHADOW_FAR_LAYER` from render/warmup, `near` goes only into the nearest cascade and `iron` only into the others; without them all
of it stays on `SHADOW_ONLY_LAYER`.

## Before you hand a front over

- `npx tsx --test tests/{exteriorsClosed,drawnKeys,heroCut,garmentCut,heroShellLeft,heroInstall,heroSigns,groundSink}.test.ts`
- `npx tsx tools/exteriors/closed.ts <id>`: no ray gets in, corners included. Run it where interiors' `slice.ts` exists too: real doors differ.
- `tools/gi/materials.mts` on claude/baked-light-74: reflectance and red/blue in range.
- Look at it edge-on, at 10 m, 60 m and past 90 m and past 260 m (the versions are below), at noon and 21:50.
- Neighbours never share window heads and cornice; names only from `content/brands.json`, or a trade.
- Load: keep what a street view draws of ours under 400k triangles on Ultra (the survey prints it). Group fronts by street face.

## Marks on lamp glass (`globe`, uv.y)

1000 a bulb that chases (uv.x = its place in the row) · 2000 a neon tube, gray glass by day · 3000 a sign that blacks out · 4000 a panel of bulbs with a rolling picture ·
5000 one of two drawings lit by turns (uv.x 0 or 1) · 6000 a tube whose transformer is failing · 7000 the painted letter behind it · 8000 the Met Life lantern (flashes the time) · 9000 a light box: pale by day, soft by night. Take the next free thousand and add it here.

## Heights of the map

`npx tsx tools/exteriors/mapHeights.ts` sets the 1974 height and storeys of a building in the finished map (far version, collision, minimap) and in the interiors' index.
Add your building with its source to the table there. It never changes an outline and never takes a building away.

## Fire escapes

`fireEscape` in a face spec is all it takes: drawing, collision and ladders come from one `escapeLayout`. The loader's `NearEscapes` adds the boxes within 60 m of the player and
lists the ladders for movement. No awning is drawn under a drop ladder. A front with its own `build` draws no kit escape and gets no collision from it.
