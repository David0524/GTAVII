# The whites of the night

For own engine, baked light and interiors 2, December 30, 2026. Builds on `docs/LIGHT_SOURCES.md` of claude/baked-light-74 (strengths are there and stay as they are). **Seen** = in a named photograph. **Read** = from a text. **Advice** = mine.

## The find: at least four whites in one frame

Best picture: [Times Square at W 46th, spring 1975, 8:11 by the sign's own clock, color](https://www.flickr.com/photos/dboo/5241133759), by Nick DeWolf. The radio company's board is in [his night view of the clothier's corner](https://www.flickr.com/photos/dboo/5241730790/), same series. Measured in the picture, linear, largest part = 1:

| What | Red : green : blue | Looks |
|---|---|---|
| bulb sign, clock digits | 1 : 0.64 : 0.53 | peach |
| shop, full of tubes | 0.74 : 0.95 : 1 | icy, a little blue |
| marquee board | 0.79 : 1 : 0.97 | cold, a little green |
| radio company's lit board | 0.78 : 0.99 : 1 | the same |
| W 42nd marquee boards, [spring 1975, dusk](https://cinematreasures.org/theaters/270/photos/276518) | 1 : 0.84 : 0.79 to 1 : 0.99 : 0.93 | neutral white |
| older marquee, [1966 by its film](https://cinematreasures.org/theaters/2945/photos/412739) | board 1 : 0.69 : 0.46, bulbs 1 : 0.56 : 0.35 | board and bulbs **both** warm |

**These are the film's colors, not the lamps'.** Daylight film shows tubes too green and bulbs too orange, and scans are edited. Never copy the values. What holds is the **difference inside one frame:** tubes are far colder than bulbs. The game paints both the same cream.

## What hung where

| Place | Lamp | Color temperature | Source, how sure |
|---|---|---|---|
| **Shop ceilings, drugstores, offices** | bare or boxed fluorescent tubes, "cool white" | **4100 K** (one catalog 4200) | color: [Don Klipstein](https://donklipstein.com/f-spec.html). Seen as tubes: SHOP_WINDOWS_1974.md. That cool white was the usual one in shops: likely, from the pictures, not proven by a text |
| restaurants, better clothes | tubes "warm white" 3000 K or "white" 3500 K; bulbs | 3000 / 3500 K; bulbs 2700 to 2850 K | colors: same page. Where: advice. Seen: a coffee shop of 1972 with warm yellow light |
| **Marquee boards** | tubes behind milky glass by 1975; bulbs in older ones | about 4100 K; old 2700 K | the pictures above. Read: [a Colorado theater](https://www.historycolorado.org/sites/default/files/media/documents/2019/5mr764.pdf) changed to tubes in 1966 |
| **Marquee rims and undersides, running bulbs, bulb signs, the news band** | small bulbs of 7 or 11 W | about **2700 K**, warmer when dimmed | 11 W: [Bardavon marquee](https://www.ledtronics.com/Applications/ApplicationsDetail.aspx?id=46), read in a search extract; color from LIGHT_SOURCES.md [4] |
| **Street lamps, most streets** | mercury, 400 W heads of 1958 to 1968 | clear lamp **5900 K**, coated about **4000 K**, both greenish | [clear](https://www.adlsupply.com/hid-lamps/mercury-vapor-lamps/sylvania-mercury-vapor/sylvania-69449-h33cd-400-14-17/), [coated](https://www.adlsupply.com/hid-lamps/sylvania-69450-h33gl-400-dx/): today's catalog. Fixtures: [Forgotten New York](https://forgotten-ny.com/2017/01/general-electric-m400/). Which of the two hung in New York: not found |
| **Street lamps already changed** | high pressure sodium | **2100 K** | [General Electric lamp of about 1965](https://www.lamptech.co.uk/Spec%20Sheets/D%20SHP%20GE%20LU500.htm) |
| painted boards on roofs | floodlights | open | not found |
| **Neon** | clear tube, neon gas: red-orange. Blue, green, white, pink: tube with mercury and a coating | no color temperature; white tubes 3500 to 6500 K today | read in search extracts only |
| plastic letters over shops | tubes behind colored plastic | their own color, strongest at the edges of the tube rows | seen in the 8:11 picture: ice blue, green |

## Mercury or sodium in summer 1974

The style guide says "avenues are sodium orange"; the game shows blue-green. What I found:

- **Sixth Avenue: sodium, probably from 1968** ([Forgotten New York](https://forgotten-ny.com/2006/02/mercury-falling/): the first new heads, "ushering in" the sodium lamps). One enthusiast's site.
- **Citywide:** began "around 1970" in districts with much crime, "probably the dominant" kind by the mid-1970s ([Jeff Saltzman](https://www.streetlightsite.com/95-The-Doubtful-Looking-GE-M400A2-CobraHeads.html), from memory, written 1996). A program from 1973 stands in our own notes. No city record with streets and dates found.
- **W 42nd, spring 1975: not orange.** Lamps have white cores and the road under them is gray to blue-green (0.67 : 0.97 : 1). Their pink rim is no proof of sodium: the headlights in the same picture have it too, it comes from the film. So **mercury there, likely.**
- **Times Square, winter 1972-73** ([a film of December 1972 is playing](https://cinematreasures.org/theaters/2945/photos/463307)): lamps white.

**Decided by oversight, December 30, 2026:** mercury everywhere, **only Sixth Avenue sodium, marked probable,** and the style guide's line is corrected.
- **Which blocks:** the source speaks of the whole Avenue of the Americas and names no block. So: Sixth Avenue's own lamps along its whole length on our map, both sides, corner lamps that stand on the avenue included. Lamps on the side streets, on Broadway and on the squares it crosses (Herald, Greeley) stay mercury. The square is my reading, not a find.
- **Never both kinds inside one block;** change at the corner.
- Fifth, Seventh, Eighth, Ninth, W 23rd, W 34th: no evidence either way; mercury by decision, not by proof.

## For the renderer

Linear sRGB, largest part 1, worked out from the color temperatures (tubes from the standard points for warm white, white and cool white; the others from the black body):

| Lamp | Red | Green | Blue |
|---|---|---|---|
| small bulb, 2700 K | 1 | 0.42 | 0.10 |
| household bulb, 2850 K | 1 | 0.45 | 0.13 |
| warm white tube | 1 | 0.46 | 0.15 |
| white tube, 3450 K | 1 | 0.56 | 0.24 |
| **cool white tube, about 4200 K** | 1 | **0.70** | **0.42** |
| sodium | 1 | 0.30 | 0.02 |
| mercury | keep 0.66 : 0.90 : 0.84, the look critic's judgment | | |

- **These are for a camera set to daylight.** With one white balance for the whole night of about 3800 to 4200 K, cool white tubes come out white, bulbs amber, mercury blue-green: the order seen in the 1975 frame. This one setting does most of the work. If the lights' own colors are already corrected in the game, do not correct twice.
- **Brightness order** in the dusk picture of W 42nd: boards, then shop interiors and undersides, then lamps' heads (small), people and road far below.
- **Inside a row of shops vary it:** advice for ten shops: six cool white, two warm white, one bulbs, one dark. A dying tube is pink-gray at its ends.
- **Office windows above:** cool white, seen greenish in rows in both night pictures, whole floors at once.

## Not found
A light meter reading of the time, whether New York's mercury lamps were clear or coated, city lists of changed streets, floodlights on roof boards, a text that says which tube shops bought.
