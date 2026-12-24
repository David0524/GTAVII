# Fifth Avenue, the Empire State and Madison Avenue: the plan

Sixth exteriors chat, 2026-12-24. Branch `claude/exteriors-fifth-74`, on KIT 1.

**What is really there.** The walkable map ends at x = 213, halfway from Madison to Park. **Park and Lexington Avenues can't be reached** in this area;
they only close the views down the side streets. All 210 buildings visible beyond that line make **under 2% of the wall seen**. So the work is Fifth and Madison, 27th to 35th, the side streets between, and Madison up to 40th.

**Beyond x = 213.** Build nothing by hand; no doors, shops or street detail. Three things must look right from afar, at the row kit's far weight: the first houses
past the line on E 29th to E 35th St (6 to 17 m from where the player stops: 1516, 722, 2486, 5640, and the low base of Two Park Avenue, 4747 and 4748),
the two tall blocks that end the views at 34th and 32nd (2072, 4750), and the tone of the rest of the engine's shell.

**Borders, proposed to chats 1, 3 and 4.** Chat 4 agrees; 1 and 3 have not answered. South: the 27th St roadway (z -351), plus the New Yawk Life block. Chat 3 keeps two corners
on Fifth it has already built (738, 1508). Chat 4 keeps Fifth above W 35th and everything above 40th.

**How it was ranked.** 215 eye points on sidewalks and crossings, 5 of them discarded, weighted by hand toward the missions' places
(`tools/exteriors/fifth_walks.json`): the luncheonette and the car follow at Fifth and 34th to 36th, the race starts at 34th and Madison, the ring
trick at 33rd, the toy importers on E 31st. Shares are of all wall seen from those points; the weights are a judgment.

## The Empire State first

From 6,000 random street points in the whole walkable map, about 24% see some of the tower. **Of those, 58% are over 500 m away and 46% over 700 m**,
where High today drops every detailed building and shows the plain block. So it gets a version of its own for any distance: 4,410 triangles.

| Distance | Version | Triangles |
|---|---|---|
| Under 90 m | full, windows and doors as openings | 44k High, 52k Ultra |
| 90 to 700 m | a pane and a spandrel a floor | 14k |
| Beyond | strips, the windows that light up, mast, red lamps | 4.4k |

This needs a small engine change (`docs/patches/landmark_far.patch`). Other areas' towers can use it with one field.

## Named buildings

| # | Building (game id) | Share | What it needs |
|---|---|---|---|
| 1 | Empire State (4155 to 4165) | 1.9%+ | Built; boards next. The ranking ignores everything that starts above the street, so its tower is undercounted |
| 2 | Department store, whole block 34th to 35th (4369 to 4374, 3455) | 7%+ | Limestone palazzo, 8 storeys on Fifth, 13 on Madison; colonnade, glass canopies |
| 3 | The Textile Building, 295 Fifth (152) | 3.4% | Block front of 1920, rug and linen showrooms |
| 4 | New Yawk Life (4143 to 4151, 5686) | 2.1% | Stepped masses, arcade, pyramid roof; seen from the park. Needs the any-distance version too |
| 5 | 63 Madison, 1962 (999) | 2.3% | Postwar slab |
| 6 | Towers of the 1920s: 261, 245 and 303 Fifth (1368, 2068, 444) | 4.7% | Setbacks, crowns |

**Row kit:** 110 more buildings bring the total to about 91% of the wall. First pass generated, not yet judged in the game.

## Weight (my area alone, before culling; the limit is 300k with neighbors)

| View | High | Within 90 m |
|---|---|---|
| W 33rd and Fifth | 299k | 185k |
| Fifth and 29th | 325k | 217k |
| Fifth and 31st | 289k | 170k |
| Madison and 31st | 363k | 249k |
| Madison and 34th | 297k | 172k |

**Over the limit** once neighbors are added. It needs KIT 1.1's cheaper windows; I also plan to drop the backs of blocks and to use fewer panes above 25 m.
Shadow casters: the tower has a stand-in of 200-odd triangles, but the engine does not use stand-ins yet, so today it casts from the full model.

## Errors in the map

| Where | The map has | Survey, or 1974 |
|---|---|---|
| Empire State, base | 18 m | 23 m |
| Empire State, 72nd and 81st floor steps | 255 and 290 m | 264 and 297 m |
| Empire State, west step at the 21st floor | missing | 77 m |
| Empire State, antenna | an 8 m thick box to 443 m | thin, 449 m until 1985 |
| 330 Fifth (3130) | 67 m | mostly 57 m |
| Department store, main block | 44 m | 47 to 49 m |
| Corner of 33rd and Fifth (4130) | 15 m | 22 m today; age to be checked |

**Update, December 24, evening:** the triangle numbers above are from before KIT 1.1. On KIT 1.3, High, whole view: 89k to 193k facade triangles, 10k to 18k shadow casters, 29 to 32 facade draws. Border with chat 3: 738, 1508 and the W 30th St side of 2740 are theirs; its Fifth Avenue front, 3704 and 1568 (372 Fifth, agreed with chat 4) are mine.

Heights: 130 highest-ranked compared with the USGS laser survey, which is recent, not 1974. 16 had no data (north of 35th). About 30 disagree, several because a new
tower stands there now. Dates: a second source confirms the Empire State, the department store and the Textile Building. **All others rest on city tax records.**

**The tower's floodlights were off** from November 1973 to about July 3, 1974 (fuel shortage; two secondary sources). The game starts in June, so I
leave it dark: lit windows, two lit observatories, red lamps. If the story runs past July 3, someone must decide whether to switch them on.

## Order

1. Empire State: noon, golden hour, night, close; WebGL2 and WebGPU. 2. Fifth, 31st to 35th, with the store. 3. Madison, 33rd to 35th.
4. Fifth, 27th to 31st. 5. Madison, 26th to 33rd, with New Yawk Life. 6. Side streets; Madison above 35th.

## What I need

- **Engine:** `landmark_far.patch`, after `exteriors_heroes.patch`. Later the tower's true outline for collision and roofs.
- **First chat:** two shared commits: `BuildingSpec.distant`, and smooth limestone with a weaker normal map (it read as rough plaster).
- **Narrative:** a name for the department store and about 40 shops; is EMPIRE STATE alone over the main door all right? That is what the building has.
- **Interiors:** which doors open. Known: the luncheonette, the bank on 34th St, the office tower at 35th.
