# The whispering gallery, Grand Central: dimensions and sources

Room `interior.gc_whispering_gallery`, built inside `interior.grand_central_concourse` (`src/interiors/gen/heroes/gcLower.ts`).
Photographs were used for content only, not color.

## What the sources say
| Fact | Source |
|---|---|
| The ramps lead down from the Main Concourse to the restaurant and the lower concourse and span 302 ft (92 m) east to west. A bridge over them joins the waiting room and the Main Concourse. Its underside is Guastavino tile, and its arches make the whispering gallery on the landing below | Wikipedia, "Grand Central Terminal", Passageways and ramps |
| In 1927 the ramps were partly covered by enlarged ticket offices, and the bridge had an eight-foot solid wall. Both lasted until the 1998 restoration, so both are right for 1974 | same |
| Four arched entryways in a square; people stand in diagonal corners | allthatsinteresting.com, "whispering gallery"; baruch.cuny.edu, "Hidden Gems" |
| Herringbone tile | Atlas Obscura, quoted by simanaitissays.com |
| Guastavino tile in general: about 6 x 12 in, less than 1 in thick | Wikipedia, "Guastavino tile", quoted by simanaitissays.com |
| Low, wide arch with a keystone, springing about 1 m off the floor; stone walls; a second ramp rising beyond; an arched grille in the side wall; small rectangular paving | Library of Congress, Detroit Publishing Co. 4a24546, "Incline from subway to suburban concourse", c. 1910-20, public domain |

## What no source gave
- **Plan size: the sources conflict.** Planning.org says the chamber is 50 ft wide; another page says the listeners stand about 30 ft apart.
- No source gave the vault's height, the pier size, or the ramps' slope. We found no photograph of the room in the 1970s.
- We could not open the one modern photograph of the vault we found (Wikimedia Commons, rate limit). **The vault's exact curve and the tile's direction on it are therefore our reading of the written descriptions, not checked against a picture.**

## What we built
| Part | Size | Basis |
|---|---|---|
| Chamber | 9.8 m (32 ft) square between the arch faces | the bridge above it in our model is 10 m wide; between the two published figures |
| Listening spots, diagonal | 9.8 m (32 ft) apart | follows from the plan; close to the 30 ft figure |
| Arches | 8.0 m clear, spring 1.05 m, crown 3.10 m | proportions estimated from the Library of Congress photograph (about 0.33 high to 1 wide there; 0.39 here, so that people can pass near the piers) |
| Vault crown | 3.5 m | estimate: must clear the bridge floor |
| Tile | 0.305 x 0.152 m, herringbone at 45 degrees to the arches | general Guastavino size; direction is our reading |
| Ramps | 24 m long each, 4.4 m drop, 10.4 degrees | the drop to our existing lower landing. Steeper than the real ones, which are longer |
| Ramp cover | the lower 9 m is roofed, the rest open above | the 1927 ticket offices |

Differences from the real place: the floor is worn stone flags (oversight's brief), while the photograph shows small paving
tile; the restaurant is The Concourse Oyster Room, shut since the end of July 1974 (content).

## Slots
`whisper_a` / `whisper_b` are one diagonal and `whisper_c` / `whisper_d` the other. Each stands facing its pier and is empty unless a scene fills it.

Tile: 30.5 x 15.2 cm (12 x 6 in), measured on the built vault: 30 to 31 cm along the tile over the crown and most of the dome, stretching only in the last half meter by the piers. Joints about 1 cm.

The restaurant is open until 31 July 1974 (lamps behind the glass, DINNER FROM 5) and shut from 1 August (dark, CLOSED card). Gallery: `&date=1974-08-14`.
