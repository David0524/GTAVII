# The kit table, west side

Same form and same script as the east side: see `kit/README.md` on claude/building-research-74 for the fields. `tools/research/kit_table.py` here has one addition, `norm()`, which reads this side's record format, and it takes the wall color of a present-day photograph (`colorFrom`) where the old picture gives none, never graded better than C.

- Files here: all 99 west side blocks, 2,152 rows, read by the script.
- Read by eye from the 1980s photographs and entered in `hand/` on December 31, 2026: blocks 719 to 724, 727 to 729, 731 to 737, 744 to 749, 751 to 754, 757 to 763, 770 to 781, 783 to 789, 796 to 815, 829, 993, 999 to 1000, 1012 to 1017, 1032 to 1036, 1050 to 1051, 1053 to 1055. A count or color marked D is doubtful. Nearly all houses there have floors, bays, window, wall, color and crown.
- Two words beyond the list: wall `metal` (ribbed sheets), and `note` for what fits no field.
- Colors and signs are of about 1983 to 1988. Shape, floors, bays and brick are safe for 1974, paint and shop floors are not.
- Window `blank panels`: a front without windows upstairs. `storeysNote` where the count is only a lower limit.
- A hand entry that only repeats what better evidence says keeps the better grade.

## rows.json, west side

Made by `python3 tools/research/kit_rows.py all` from the table, in the row form of exteriors 7's `side.py`: 1,669 houses, drawn or not (filter by `id`). Nothing is filled in; what is not known is named in `blank`. The script started as the east side's and has these additions, which only add rows there too:

- Addresses on Seventh to Tenth Avenue, "W 23rd Street", "Avenue of the Americas" and "about 123" are read.
- `id` is the new outline number from `masses/` where the house has one; `was` is the old number and `outline` says `ready` or `not ready`. Do not draw a `not ready` one before the outline stands.
- `part`: one old number stands for several houses and there is no outline of its own. from/to is the share of the front, 0 to 1, from the west end (streets) or south end (avenues). **It is worked out from the count of house numbers, not measured.**
- `height` is the corrected one where `masses/heights_west.json` has the same ground at another height.
- `left`, 483 houses, says why each is missing: 160 are shapes of their own (theaters, churches, towers) or open ground, 86 have no description, 81 no map number (mostly open ground and the blocks north of W 46th, see `FOR_ENGINE_WEST.md`), 52 are garages, 63 have one floor or an unknown count, 30 have no street number, 9 share a number and cannot be divided, 2 stand where the map has another building.
