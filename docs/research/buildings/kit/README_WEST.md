# The kit table, west side

Same form and same script as the east side: see `kit/README.md` on claude/building-research-74 for the fields. `tools/research/kit_table.py` here has one addition, `norm()`, which reads this side's record format, and it takes the wall color of a present-day photograph (`colorFrom`) where the old picture gives none, never graded better than C.

- Files here: all 99 west side blocks, 2,152 rows, read by the script.
- Read by eye from the 1980s photographs and entered in `hand/` on December 31, 2026: blocks 719 to 724, 727 to 729, 731 to 737, 744 to 749, 751 to 754, 757 to 763, 770 to 781, 783 to 789, 796 to 815, 829, 993, 999 to 1000, 1012 to 1017, 1032 to 1036, 1050 to 1051, 1053 to 1055. A count or color marked D is doubtful. Nearly all houses there have floors, bays, window, wall, color and crown.
- Two words beyond the list: wall `metal` (ribbed sheets), and `note` for what fits no field.
- Colors and signs are of about 1983 to 1988. Shape, floors, bays and brick are safe for 1974, paint and shop floors are not.
- Window `blank panels`: a front without windows upstairs. `storeysNote` where the count is only a lower limit.
- A hand entry that only repeats what better evidence says keeps the better grade.

## rows.json, west side

Made by `python3 tools/research/kit_rows.py all` from the table, in the row form of exteriors 7's `side.py`: 1,693 houses, drawn or not (filter by `id`). Nothing is filled in; what is not known is named in `blank`. The script started as the east side's and has these additions, which only add rows there too:

- Addresses on Seventh to Tenth Avenue, "W 23rd Street", "Avenue of the Americas" and "about 123" are read.
- `id` is the new outline number from `masses/` where the house has one; `was` is the old number and `outline` says `ready` or `not ready`. Do not draw a `not ready` one before the outline stands.
- `part`: one old number stands for several houses and there is no outline of its own. from/to is the share of the front, 0 to 1, from the west end (streets) or south end (avenues). **It is worked out from the count of house numbers, not measured.**
- `height` is the corrected one where `masses/heights_west.json` has the same ground at another height.
- `left`, 459 houses, gives the reason for each. The largest groups: shapes of their own or open ground, no map number (mostly open ground and the blocks north of W 46th, see `FOR_ENGINE_WEST.md`), no description (`NO_DESCRIPTION_WEST.md`), garages, floors not known or only one.

## Pieces (December 31, 2026)

The map cuts some houses in two or more. `pieces.json` lists the pieces; `kit_rows.py` gives each a row: `pieceOf` is the map number of the main piece, `pieces` on the main row lists the others. Draw them as one front: same brick, cornice line, story heights, fire escape on one of them only. `bays` is the share by width (grade D). `piece: side street, rear part` is the back of a corner house: no shop, no stoop; bays not known. `heads` may be `none` in the table: flat openings without heads; the row then simply has no `heads` and does not list it as blank.

## Second street of a corner house (December 31, 2026)

`secondStreet` says what the other side of a corner house looks like, read from the wide 1980s tax photographs that show both sides (55 corner houses), and since the evening of December 31 also from narrow photographs that show enough of the other side; there `blank` and `same` hold only as far as the photograph reaches.
- `windows`: `same` as the front; `few` (scattered, fewer than the front); `one` column; `blank`.
- `columns`: how many columns of windows were counted on that side, bricked-up ones not included. Left out where they were not counted.
- `shop`: `along` the whole side; `corner` only, with a plain wall behind it; `none`. `fire`: a fire escape on that side.
- `words`: what a drawing should not miss. Grade C: seen in the 1980s, so paint and boards may be later than 1974.

## Doors and fire escapes of tenements (December 31, 2026)

`doorAt`, `fireAt` (windows counted from the left, seen from the street) and `bands` are read so far only for block 1055, from its tax photographs. What they show holds for most five-story houses with four windows a floor there: the house door is in the middle, often in a pale frame, with two windows on each side; the fire escape hangs on the two middle windows, over the door; its flights all lean the same way, parallel, and do not zigzag.

Update, December 31, afternoon: `doorAt`, `fireAt`, `fireFlights` (parallel or zigzag, where the flights can be seen), `bands`, `heads` and `trait` (what tells the house from its neighbors) are now also read for blocks 804, 805, 806, 778, 779, 780, 762, 763, 1034, 1035, 1036, 803, 777, 807, 761, 809, 776, 802, 784 and 810. In the first eleven of these blocks 32 of 38 fire escapes whose flights can be made out run parallel, six zigzag: use the field, and parallel where it is missing. `heads: none` in the table means flat openings without heads.
