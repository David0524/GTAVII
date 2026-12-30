# References: hair

What each one is, where it is, its licence, and what it was used for. "Seen" = looked at or read by the hair chat; "to find" = still missing.

## 1974 hair in photographs (public domain, US federal work: EPA DOCUMERICA, National Archives)
| Picture | Source, date, author | Shows | Used for |
|---|---|---|---|
| `references/img/documerica_556823.jpg` (556823) | New York subway platform, July 1974, Jim Pickerell. In `references/catalog.json` | dark permanents on two women, silver hair combed back, a balding crown, a cropped afro from behind, a young man's thick hair over the ears | shape, outline and tone of all four pilots and Teddy; crops on board H2 |
| `references/img/documerica_556697.jpg` (556697) | New York subway escalators, April 1974, Jim Pickerell | a woman's brushed-out set, men's side partings from above, afros of several sizes | volume, partings |
| 412-DA-13860 | Bongo player, Chicago, fall 1973, John H. White, [NARA blog](https://unwritten-record.blogs.archives.gov/2020/09/15/spotlight-photographer-john-h-white) | beard and short natural hair in stage light against black | how coils light up at the edge |
| 412-DA-13853 | Guitarist, Chicago, 1973-74, John H. White, same page | a full afro out of focus against low sun behind him | glow through an afro's rim |
What they taught: at a few metres the outline is smooth and soft, with very few flyaways; dark hair is a mass a little lighter at the rim;
silver hair shows broad bands of light and shade, not single white strands. Heads in the subway pictures are 60-120 px, too small to
judge strands. Colour is not used (faded film).

## How real hair looks: modern photographs (public domain, NASA; cropped here to the hair, no faces)
The user's rule: old film settles which cut, modern photographs settle how hair looks.
| Crop (`references/hair/`) | Source, date, photographer | Shows |
|---|---|---|
| `coils_daylight.jpg` | [jsc2017e067121](https://images-assets.nasa.gov/image/jsc2017e067121/jsc2017e067121~orig.jpg), 2017, Robert Markowitz | short natural hair in daylight: brown light on every coil, a fine haze round it, a hairline of single coils |
| `irongrey_studio.jpg` | [jsc2025e074864](https://images-assets.nasa.gov/image/jsc2025e074864/jsc2025e074864~orig.jpg), 2025, Josh Valcarcel | iron grey: bright hairs over dark ones, darkest on top, lightest at the temples |
| `white_studio.jpg` | [jsc2015e107904](https://images-assets.nasa.gov/image/jsc2015e107904/jsc2015e107904~orig.jpg), 2015, Bill Stafford | white hair combed back, lit from behind: the outline glows, single hairs stand off it |
| `sandy_studio.jpg` | [MSFC-20171120-1701420](https://images-assets.nasa.gov/image/MSFC-20171120-1701420/MSFC-20171120-1701420~orig.jpg), 2017, Emmett Given | thinning sandy hair: skin between the locks, no edge anywhere |
| `black_daylight.jpg` | [jsc2017e067113](https://images-assets.nasa.gov/image/jsc2017e067113/jsc2017e067113~orig.jpg), 2017, Robert Markowitz | thick black hair in daylight: a soft broad sheen, skin showing through over the last centimetre |
Measured (linear brightness of the hair as a share of the forehead beside it; darkest tenth / middle / lightest tenth):
| | photograph | ours at noon, sun in the face | then changed |
|---|---|---|---|
| iron grey | 0.05 / 0.21 / 0.59 | Nick: H1 0.55 / 0.77 / 0.98; fbd94db4b 0.17 / 0.39 / 0.64 | a little darker still |
| black, straight | 0.02 / 0.03 / 0.12 | Teddy, fbd94db4b 0.02 / 0.07 / 0.20 | less shine |
| black, coils | 0.01 / 0.02 / 0.05, red 1.5 times green | Mi-sook 0.01 / 0.04 / 0.12; Delphine 0.03 / 0.06 / 0.10 (on much darker skin), both neutral grey | browner and lighter base |
| white | 1.03 / 1.37 / 1.68 | Ostrow 0.48 / 0.88 / 1.12 | whiter |
At 22:30 the hair is no brighter against the skin than at noon (Nick 0.87 against 0.77) and takes the lamp's green: mostly the lamp, not the hair.
The photographs are studio or bright daylight with their own tone curve, so these are guides, not exact targets.

What they taught: strands differ from their neighbours down to the pixel; every outline has a haze of single hairs a few mm deep; hairlines thin
out over about 10 mm. All three are now in `material.ts` and `styles.ts` (streaks, `haze`, `edge`).

## Looked for, not usable or not found
- Wikimedia Commons, reference only (CC BY-SA, never shipped; the image server refused this machine on 24 Dec 2026, so the pages were read and
  the pictures not seen): [back of a permed black head](https://commons.wikimedia.org/wiki/File:HK_WanChai_woman_paasenger_black_head_hair_style_November_2018_SSG_01.jpg) (Hukoeu Cimhra, CC BY-SA 4.0),
  [white hair, about 50](https://commons.wikimedia.org/wiki/File:1_Cheveux_blancs_white_hiars_female_circa_50_years_old.jpg) (Lamiot, CC BY-SA 4.0),
  [afro-textured hair close up](https://commons.wikimedia.org/wiki/File:Afro-textured_hair_close-up.jpg) (Anna reg, CC BY-SA 3.0 AT).
- A 1970s barber or salon manual: none found that can be read online under a free licence. To find: *Standard Textbook of Professional Barber
  Styling* (Milady) in a library scan.
- To find: wet hair, hair against low sun at 1 m, a strand-level close-up of each hair type, film of hair in motion.

## Published work
| Work | Used for |
|---|---|
| B. Karis, "Physically Based Hair Shading in Unreal", SIGGRAPH 2016 course, [slides](https://blog.selfshadow.com/publications/s2016-shading-course/karis/s2016_pbs_epic_hair.pdf). Read | the three paths of light (white surface highlight; tinted one after two passes; light through the strand), index 1.55, scattering as wrapped Lambert with absorption along the light's path through the hair, wider highlights for wide lights: `src/characters/hair/material.ts` |
| S. Marschner et al., "Light Scattering from Human Hair Fibers", SIGGRAPH 2003, [page](https://graphics.stanford.edu/papers/hair/). Abstract read, tables not yet | where that model comes from; its measured angles are still to be compared with ours |
| three.js r187, `NodeMaterial.setupDiffuseColor`. Read | why coverage lost its soft edges (alpha test and coverage together) |
| "Anti-aliased Alpha Test", B. Golus, [forum copy](https://discussions.unity.com/t/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage/674016). Known by title from a search, not read here | to read before Ultra's edges |
| C. Wyman, "Hashed Alpha Testing", 2017, [paper](https://research.nvidia.com/sites/default/files/pubs/2017-02_Hashed-Alpha-Testing/Wyman2017Hashed.pdf). Not read yet | Ultra (temporal AA, no samples) |
