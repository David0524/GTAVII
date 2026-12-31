# Exteriors 6: where it stands on December 31, 2026; next steps for January 6

State: everything is on claude/exteriors-fifth-74. Full suite last green at 6c9660775 (given to integration); NOT run since.
Empire State pictures in shots/exteriors/fifth/esb/: `_0_before` = 6c9660775, `_1` = 8a3d0449e, `_2` = 6f9992611, all six fixed views, 1920x1080, High, WebGL2, with
weather eedd7479d and crowd 6322dfd4e merged in. **The `_2` pictures were pushed without being looked at.** Cameras: a = esb33_up, b = esb_door, c = esb5, d = esb_madsq (tools/exteriors/fifth_shots.ts).

1. Look at the six `_2` pictures: is the steel bright, does the spandrel pattern still shimmer, does the granite reflect, do bronze, marble and floor look right, the eagles, the night crown. Then send pairs to the look critic (it draws its own from 8a3d0449e).
2. Building research's page section 0 (The Architectural Forum, 1930-31): steel edge 0.25 m, post between two windows 0.56 m, window 1.50 m, plate 1.37 m high; glass 4 cm before the stone; tall entrance windows are FROSTED glass, flat gray, not glossy green; shop posts of three ribs ending in a scroll; mast shaft and lookout sizes. The tulip caps' folds are unproven.
3. The tower's sunny and shady side are nearly equal at 13:00: weather's sun and shade step (asked, waiting for their commit).
4. Shop windows with goods and depth. Then Low: triangles and draws against the rule (+3 %, no more draws). High grew by about 20,000 triangles on this building.
5. Full suite on the head. New shared materials: esbstone, nickel, polish, redglass. The next KIT merge has 14 conflicts, listed by the look critic: `lit()` takes a number `mark` in the KIT and a list `uv` here; chunks -1_-1, 0_-1, 1_-1 and interiors/index.json from the KIT's side.
6. Map step from integration (nextmap 9b59aaa5f): merge when told, MAP_952 true, LISLE_DOOR true once the walls step is in. Then a sha for baked light (they wait for one for this block).
7. Eight open fronts (234, 240, 242, 254, 256, 306, 308, 307 Fifth): rooms are in claude/interiors-map-fit df0290ed92; cut the door holes, clear glass, keep our boards.
8. 277 Fifth: bent corner glass changed, not seen; stone of 281 less yellow; awnings and shop glass with reflections; retake with crowd a8736b0fd. Church: new marble and glass, not seen.
9. Not seen in the game: 10 E 40th, 299, 241, 232 and 161 Madison, 307 and 501 Fifth. 101 Park needs a map outline. 315 Fifth is pale cream-gray stone, not dark.

To build and take pictures again: tools/exteriors/runs/bldR.sh and esb.sh (paths point into the old scratch folder; change S). lexington_houses.json is the input of tools/exteriors/boxes.py.
