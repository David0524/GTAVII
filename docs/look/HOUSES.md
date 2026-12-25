# The houses in the 24 views, records against game

Asked for by the oversight chat on 2026-12-25: wrong houses first, then light.

**How.** `tools/look/houses.ts` follows every column of each picture from the camera over the map's own outlines and heights (integration c96fa64fc) and
measures how much of the picture each house fills. Trees, people and cars are not known to it, so houses behind the park's trees count too much. The records are the building
research's (both branches). Share = of all house area in the 22 outdoor views and the lead view together. My cameras stand around one corner, so this is the order for these
pictures, not for the whole game; for that, see the research's IN_GAME.md.

Only 71 houses fill all the views, and **three of them are 62% of it.**

| | Share % | Views | House | Game id |
|---|---|---|---|---|
| 1 | 33.8 | 15 | 200 Fifth Avenue, Broadway and Fifth, W 23rd to W 24th St, F | 4914 |
| 2 | 18.8 | 13 | 186 Fifth Avenue (2-10 West 23rd Street), SW corner of W 23r | 3742 |
| 3 | 9.6 | 6 | 173-185 Fifth Avenue (945-953 Broadway), the wedge between F | 436 |
| 4 | 4.3 | 9 | 12 West 23rd Street | 669 |
| 5 | 2.4 | 11 | 28-30 West 23rd Street / 9-19 West 22nd Street, Stern Brothe | 1462 |
| 6 | 2.3 | 3 | 11-25 Madison Avenue, whole block from E 24th to E 25th St,  | 4722, 4714, 4693, 4721 |
| 7 | 2.3 | 1 | 44-50 West 28th Street | 1396 |
| 8 | 2.1 | 8 | 14 West 23rd Street | 1197 |
| 9 | 1.4 | 5 | 51 Madison Avenue, whole block from E 26th to E 27th St, Mad | 4143, 4147, 5686, 4146 |
| 10 | 1.4 | 4 | 35-41 Madison Avenue, SE corner of E 26th St, 41 Madison Ave | 4223 |
| 11 | 1.3 | 6 | 32-46 West 23rd Street / 21-35 West 22nd Street, Stern Broth | 2395 |
| 12 | 1.3 | 5 | 213-231 Fifth Avenue (1-9 East 26th Street, 2-4 East 27th St | 3990 |
| 13 | 1.2 | 5 | 27-33 West 23rd Street, through to West 24th Street | 3782 |
| 14 | 1.0 | 5 | 184 Fifth Avenue | 3665 |
| 15 | 1.0 | 1 | 43 West 28th Street | 169 |
| 16 | 0.9 | 1 | 45 West 28th Street | 2213 |
| 17 | 0.9 | 6 | 15-19 East 26th Street (10-14 East 27th Street), Madison Squ | 3410 |
| 18 | 0.8 | 5 | 11-13 East 26th Street (6-8 East 27th Street) | 2789 |
| 19 | 0.8 | 1 | 1107 Broadway, NW corner of W 24th St, Toy Center North | 4354 |
| 20 | 0.7 | 2 | 1 Madison Avenue, SE corner of E 24th St (tower), Metropolit | 4211 |
| 21 | 0.7 | 4 | 5-9 East 22nd Street (Madison Green, 1985, today) | 2814 |
| 22 | 0.6 | 4 | 23 West 23rd Street | 3715 |
| 23 | 0.6 | 5 | 54-60 Madison Avenue (23-25 East 26th Street, 18-20 East 27t | 36 |
| 24 | 0.6 | 3 | 149-151 Fifth Avenue (923 Broadway), NE corner of E 21st St, | 1776 |
| 25 | 0.5 | 5 | 37-41 West 22nd Street / 48-54 West 23rd Street, Addition to | 263 |
| 26 | 0.5 | 3 | 1 Madison Avenue, E 23rd to E 24th St (home office), Metropo | 4652 |
| 27 | 0.5 | 4 | 212-216 Fifth Avenue, SW corner of W 26th St | 3468 |
| 28 | 0.4 | 1 | 2 Madison Avenue (Madison Square Park, Madison Avenue side) | 546 |
| 29 | 0.4 | 6 | 16 West 23rd Street | 2442 |
| 30 | 0.4 | 4 | 25 West 23rd Street | 3272 |
| 31 | 0.4 | 3 | 935-939 Broadway (159-161 Fifth Avenue), SE corner of E 22nd | 3549 |
| 32 | 0.4 | 5 | 27 Madison Avenue, NE corner of E 25th St, Appellate Divisio | 3687 |
| 33 | 0.4 | 3 | 182 Fifth Avenue | 3367 |
| 34 | 0.4 | 3 | 202 Fifth Avenue, NW corner of W 25th St | 2034 |
| 35 | 0.4 | 3 | 178-180 Fifth Avenue | 3554 |
| 36 | 0.4 | 1 | 810-812 Sixth Avenue, corner of W 28th | 3878 |
| 37 | 0.4 | 3 | 71 West 23rd Street (716-722 Sixth Avenue), NE corner of Six | 1722 |
| 38 | 0.3 | 6 | 20 West 23rd Street | 1923 |
| 39 | 0.3 | 1 | 47 West 28th Street, Tin Pan Alley | 2501 |
| 40 | 0.3 | 3 | 210 Fifth Avenue | 1659 |
| 41 | 0.2 | 4 | 18 West 23rd Street | 3587 |
| 42 | 0.2 | 1 | 170 Fifth Avenue (2 West 22nd Street), SW corner of W 22nd S | 3983 |
| 43 | 0.2 | 2 | 43-47 West 23rd Street, through to West 24th Street | 3675 |
| 44 | 0.2 | 1 | 174-176 Fifth Avenue | 1395 |

## What is wrong, biggest first

Read from the code of claude/exteriors-madison-sq d07ce9d4f and from the baseline picture `shots/look/baseline/lead_2230_c96fa64fc.jpg`. Heights and masses agree with the records nearly everywhere; it is the fronts.

1. **200 Fifth (4914).** The record has a base of **two** storeys with flat smooth pilasters two storeys high between the shops; the game has three storeys, two of them in deep horizontal grooves. On Fifth, three middle bays
   stand forward with granite half-columns and an arched entrance: missing. The top is **three** storeys of piers and round arches over every bay with windows in threes, a cornice on brackets, a balustrade: the game has one arched
   storey with small windows over it and no balustrade.
2. **186 Fifth (3742).** Painted red brick with **white painted stone** and red terracotta. In the game the bands, sills and window edges are as dark as the brick, so at every hour the house is one brown surface. Missing: the stone
   edges at the paired windows, half-round raised brick over the 4th floor, the light band, the gable with the white tablet "1883" (the game has a mansard with dormers), the stone arch over the old entrance.
3. **Flatiron (436).** Rebuilt on the Madison Square branch after the photographs of 1979; to be judged there.
4. **The south side of W 23rd, Nos. 12 to 32.** The records are mostly **light painted iron, stone and stucco**: 12 dark green-gray with light columns, 14 white, 16 light, 18 white, 20 light, 22 cream, 28-30 light limestone.
   The game (setting of 044040817) shows brown and red brick with fire escapes. No. 18 is now as on record on the branch; the others still take their front by lot.
5. **W 28th, the view at noon (herald_noon).** 43 to 51 are light painted row houses with bay windows and dark hoods; 49 is gray-green with a fire escape. The game has raw brown and red brick. 810-812 Sixth (3878) was a house of 3
   storeys; the game's is 36 m high.
