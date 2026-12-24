# References: weather (haze, rain, wet ground, steam, dusk)

Read on 2026-12-24. "Read" says how much was really read; nothing here is quoted from memory. Nothing below ships in the game.

| What | Source, date, license | Read | What it says | What we do with it |
|---|---|---|---|---|
| Rain and visibility | [The influence of rainfall on the extinction coefficient](https://scielo.org.mx/j/atm/a/PgTvDyPxczk3vbRSX37fkSq/?lang=en), Atmósfera 39, 2025; Creative Commons, probably BY-NC (not confirmed) | most of the text; the table of fits through a summary | extinction per km = 0.16 R^0.74 (reference fit); earlier work: 0.15 to 0.38 x R^(0.55 to 0.70); widespread rain about 0.25 to 0.32 (R in mm/h) | the usual rain (`rain` 0.7) 6e-4 per meter (widespread rain of about 3 mm/h), a cloudburst 1.1e-3 (about 8 mm/h; a real one has more, kept low so that the city stays visible) (`world/air.ts`); it was 1.4e-3 for any rain and hid the city past 200 m |
| Rain and visibility | thesis quoted by a search, University at Albany, 1973 ([core.ac.uk](https://core.ac.uk/download/230537853.pdf)) | search summary only | visibility = 11.6 R^-0.63 (units not stated there) | same order as the line above |
| Summer haze, eastern US | [NRC, Protecting Visibility, chapter 4](https://nap.nationalacademies.org/read/2097/chapter/4), 1993 | search summary only | median visual range east of the Mississippi generally under 30 km | 30 km is 1.3e-4 per meter (3.9 / range): so is our clean noon |
| Haze in the 1970s | [EPA, visibility trends 1995](https://webarchive.library.unt.edu/eot2008/20090511180540/http://www.epa.gov/air/airtrends/aqtrnd95/vis.html), US government | search summary only | eastern summer haze grew greatly from 1970 to 1980; sulfate in humid air | the rush hours 3.1e-4 (13 km), a hot smoggy day 2.6e-4 more (7 km). **No measured value for New York in 1974 found yet** |
| Haze by the angle to the sun | our own CC0 sky photographs (Poly Haven, list in `docs/ART_SOURCES.md`) | measured, all 23 | clear sunset: the horizon is 2.3 times its mean towards the sun and warm, 0.5 times away from it and cooler; overcast: even | `tools/textures/skyRim.py` writes both colors for every picture; `render/haze.ts` uses them |
| Wet concrete | [Levinson and Akbari, LBNL, 2001](https://digital.library.unt.edu/ark:/67531/metadc737346/m2/1/high_res_d/820773.pdf), US government report | the wetting sections | wetting lowers albedo by 0.17 on average over all samples, 0.23 for smooth ones | our sidewalk falls by about 0.15, from 0.27-0.31 to 0.13-0.14 |
| Asphalt, dry | [Cool pavements review](https://arxiv.org/pdf/2409.12242), arXiv, 2024 | search summary only | new 0.05, worn up to 0.15 | our worn road: 0.09 to 0.10 dry, 0.04 to 0.06 wet |
| Rain streaks | [Garg and Nayar, Vision and Rain](https://www.cs.columbia.edu/CAVE/projects/camera_rain/params.php), IJCV 2007 | search summary only | the longer the exposure, the fainter the rain (1 / sqrt T) | the streak is what an eye sees in 1/60 s, not a camera's 1/110 s: longer and fainter |
| Fall speed of drops | Gunn and Kinzer 1949, quoted by [NSF PAR 10413442](https://par.nsf.gov/servlets/purl/10413442) | search summary only | the standard curve for drops of 0.5 to 5 mm | ours fall at 6.5 to 9 m/s (still to be checked against the curve itself) |
| Dusk | [Visual Expert, twilight](https://visualexpert.com/Resources/twilightcriterion.html) | search summary only | the light on the ground falls from about 330 to 3.2 lux over the half hour of civil twilight, and only falls | the evening sky may never brighten again (`duskSky`); on screen it falls far less, because the eye adapts |
| Steam in the street | [Con Edison, steam safety](https://www.coned.com/en/safety/energy-safety/steam-safety) | search summary only | seen when water falls on a hot steam pipe or cover, or from a leak; a stack is set over a known one | more plumes in rain and in the cold (`steamVents.ts`) |

## Still missing
- Footage: at least two pieces each of real steam, drizzle and a storm, watched for timing.
- Modern photographs of wet asphalt and of a hazy street towards and away from the sun, to set beside our pictures.
- New York airport visibility for the summer of 1974.
