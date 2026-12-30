# Light, reflectance and color targets, for any engine

What a person standing in that street in June 1974 sees with their own eyes. No film look, no camera effects. Tied to no engine; the first user is our own renderer.
Cameras: [views.json](views.json). The first corner: [LEAD_VIEW.md](LEAD_VIEW.md). Bar and six checks: `docs/briefs/PHOTOREAL_STANDARD.md`.

**Where each number comes from**
- **[C]** computed: published clear-sky spectra (Bird and Riordan 1986, `tools/look/lux.py`) or the game's sun position
- **[M]** measured in our own pictures or in a named picture; the picture was then judged by eye
- **[T]** common textbook range, written from memory: check before relying on it
- **[J]** my judgment

Work in real units: lux for light, candela per square meter for what glows, true reflectance for surfaces. Then one exposure serves the whole street, and
nothing needs its own trick. In the browser every fault of this kind (white fog in shop windows, bleached cars, a road like snow) came from a light that was not on the common scale.

## 1. Daylight on 21 June 1974, clear summer air

Aerosol depth 0.2 (ordinary) and 0.35 (hazy city air). "Facing the sun" is on a surface square to it. [C]

| Clock (EDT) | Sun height | Sun, facing it, lux | Sun on level ground | Sky on level ground | Sun : sky on the ground |
|---|---|---|---|---|---|
| 11:00 | 59.9 | 91,000 / 78,000 | 78,600 / 67,500 | 21,300 / 30,000 | 3.7 / 2.3 |
| 13:00 | 72.7 | 94,000 / 82,000 | 89,700 / 78,100 | 22,200 / 31,600 | 4.0 / 2.5 |
| 17:30 | 31.3 | 72,000 / 56,000 | 37,500 / 29,100 | 16,300 / 21,800 | 2.3 / 1.3 |
| 19:00 | 14.8 | 41,000 / 24,000 | 10,300 / 6,300 | 9,800 / 11,700 | 1.1 / 0.5 |
| 19:15 | 12.0 | 32,000 / 17,000 | 6,600 / 3,600 | 8,200 / 9,400 | 0.8 / 0.4 |
| 20:00 | 4.5 | 5,000 / 1,000 | 400 / 100 | 3,000 / 2,800 | 0.1 / 0 |

**The last hour, by the sun's height** (same model; very clear air, aerosol depth 0.1 / ordinary summer air, 0.2; facing the sun against the sky on open ground). [C], least sure at 1 degree:

| Sun height | Sun, lux | Sky, lux | Sun : sky |
|---|---|---|---|
| 1.0 | 960 / 110 | 660 / 570 | 1.5 / 0.2 |
| 1.75 | 2,400 / 420 | 1,160 / 1,040 | 2.0 / 0.4 |
| 2.5 | 4,550 / 1,090 | 1,660 / 1,550 | 2.7 / 0.7 |
| 4 | 10,700 / 3,770 | 2,650 / 2,610 | 4.1 / 1.4 |
| 6 | 20,700 / 9,700 | 3,870 / 4,100 | 5.4 / 2.4 |
| 9 | 35,400 / 20,700 | 5,470 / 6,270 | 6.5 / 3.3 |

The ratio must fall steadily as the sun sinks. Headlights add only a few percent to a road while the sun is up [J].

Sunset 20:31 [C]. The sun sets at about 305 degrees, nearly straight down the cross streets (they point to 299). A street between houses gets only part of the sky: the renderer must find that by itself.

- **Full cloud:** open ground gets about a sixth of a clear noon [J, tested in the browser], so 15,000 to 20,000 lux; no sun disc, no hard shadow.
- **20:45, sun 3 degrees below the horizon:** some 50 to 100 lux from the sky [T]; street lamps and shop windows take over at about this time.
- **22:30:** no daylight. No moon: new moon was on 20 June 1974 (there was a solar eclipse that day) [T].

**Color** (linear light, red = 1):

| | Sun | Sky, blue = 1 |
|---|---|---|
| 13:00 | 1 : 0.85 : 0.69 | 0.62 : 0.75 : 1 |
| 17:30 | 1 : 0.80 : 0.56 | 0.67 : 0.79 : 1 |
| 19:00 | 1 : 0.69 : 0.36 | 0.73 : 0.82 : 1 |
| 19:15 | 1 : 0.65 : 0.29 | 0.74 : 0.82 : 1 |

This is the raw light. The eye adapts to the whole of it: white concrete in noon sun must look white, not yellow, so set white to the noon light on the ground (sun plus sky) and hold it all day;
against that white the sun at 19:00 is about 1 : 0.77 : 0.43. Do not warm the picture on top, and do not neutralize the evening.

## 2. Night

| Light | Target | |
|---|---|---|
| Street lamp, sidewalk right under it (head 8.3 m up) | about 20 to 40 lux | [T, check with a mercury lamp's data sheet] |
| Street lamp, color | blue-green white, linear 0.66 : 0.90 : 0.84; converted avenues sodium 1 : 0.56 : 0.20 | [J] |
| Halfway between lamps | a tenth to a fifth of that | [M in our pictures, judged] |
| One low beam on the road, 10 m ahead | 5 to 20 lux, dark for the first 3 m, two soft overlapping ovals, warm white near 3000 K | [oversight; J] |
| Several cars | their light **adds**; it never multiplies | |
| Head lamps seen from the front | the brightest points in the street; from the side much dimmer | [J] |
| Tail lamp / brake lamp | a few candela / about ten to thirty times that, with a bright spot where the bulb is | [T] |
| Shop windows | the brightest areas; the top twentieth of the picture about 14 times its middle (photograph), ours 4.5 to 7.7 | [M] |
| Shops at 22:30 | about a third shut; every open one its own brightness and its own white | [M in photographs] |
| Upper floors | few lit windows, uneven, different colors, some with a shade half down | [M in photographs] |

By night the eye loses some color in the dark and sees it a little bluer; it opens slowly, by at most one and a half stops, where no lamp stands [J, tested].

## 3. How bright things stand in the finished picture

sRGB values from 0 to 255, for one exposure that fits the hour. Use them to check, never by painting single things to match.

| Place | Target | |
|---|---|---|
| Concrete sidewalk in sun, 13:00 | 180 to 200 | [M, judged] |
| Worn asphalt in sun, 13:00 | 110 to 140 | [M, judged] |
| Sidewalk in open shade, 13:00 | 65 to 85 | [M, judged] |
| Clear sky near noon, 30 degrees up, away from the sun | about 150 / 180 / 228 | [M, judged] |
| Skin in open shade | the person gets about 0.6 of the light the open sidewalk beside them gets | [M] |
| Road right under a street lamp | 60 to 90 | [J] |
| Sidewalk right under a street lamp | 100 to 130 | [M, judged] |
| Sidewalk between lamps | 45 to 60 | [M, judged] |
| Road between lamps | 15 to 35 | [M, judged] |
| Night sky over the street | about 63 / 66 / 75 | [M, judged] |
| Sky at 20:45, low in the west / high | 139 / 124 / 140 and 132 / 135 / 158 | [M, judged] |
| Darkest places | nothing below 8 where a person would still see shape: green paint in a deep corner, a black suit, dark hair | [J] |

- Shade is never black and never gray fog: a person sees into shade and bright sky at once. Dark skin in shade is the test case: it stays brown, and forehead, cheekbones, nose and lips carry the sky's shine.
- Bright warm things keep their color. A curve that bleaches sunlit stone, brick or skin to white is wrong; lamps, neon and the sun themselves go pale, as they do to the eye.

## 4. Reflectance of materials

Share of light given back, for base color textures without baked light or shade. Dry unless noted.

| Material | Reflectance | |
|---|---|---|
| Old concrete sidewalk | 0.25 to 0.35 | [T] |
| Worn asphalt | 0.08 to 0.12, fresh patches 0.04 to 0.05 | [T; 0.09 used in our sums] |
| White lane paint, worn | 0.4 to 0.6 | [T] |
| Limestone and light brick, city dirt | 0.25 to 0.40 | [T] |
| Red brick | about 0.12 to 0.25, redder than it is bright | [T] |
| Dark green shop paint | 0.05 to 0.10 | [J] |
| White paint, enamel, paper | 0.7 to 0.85; nothing in the street above 0.9 | [T] |
| Black cloth, rubber | 0.03 to 0.05; nothing below 0.02 | [T] |
| Tree leaves | about 0.05 red, 0.10 green, 0.04 blue, and nearly as much passes through, yellower | [T] |
| Dark skin (Delphine) | 0.159 / 0.070 / 0.040 | [M in our model, judged right] |
| Wet asphalt and concrete | base color down to about half, with a smooth film that mirrors | [T] |

- Plate glass mirrors about 8% straight on (both faces), about a fifth at 65 degrees, nearly all at a grazing look; what it mirrors is sharp. [C]
- Skin, car lacquer, leaves and water mirror about 2 to 4% straight on, more at the edges; the shine has the color of the light, not of the material. [T]
- Haze: far houses keep their own color up to several blocks away; toward a low sun the air takes the sun's color. If the first block already looks gray, the haze is too thick. [J]

## 5. Contact

- A sun shadow starts at the sole, the tire, the foot of the wall. A gap of a few centimeters makes everything hover; this was our largest single fault by day.
- Under cloud and in shade there is no hard shadow, but the ground right beside a shoe gets about a third of the open light, fading out within 0.75 m. [J, tested: sidewalk 141, between the feet 81]

## 6. Three quick tests for a new scene

1. A white, a gray (0.18) and a black card, a light and a dark face, and a taxi, on the sidewalk in sun and in shade. If these seven are right, the street will be.
2. Turn off all but one light, one after the other, and compare with sections 1 and 2. Every lamp and window must fit the same exposure.
3. Take the same frame at 13:00, 19:15, 20:45, 22:30, under cloud and in rain without touching a single number in between.

## Street in open shade by day (30 December, Fifth and W 23rd after rain, 18:10, sun 24 degrees)

Middle value of the street band (44 to 67 % of the picture's height) in 15 daylight reference photographs: 11 of them between 87 and 145 of 255. The game: 69.
The same street with the eye opened further (light only, nothing else changed; the sky stays as it is; board `day_shade_eye.jpg`, top +0, bottom +1.1):

| stops more | street band 5/25/50/75/95 % | wall in the sun | sidewalk in shade |
| --- | --- | --- | --- |
| 0 | 28 48 69 92 145 | 176 167 148 | 72 |
| 0.5 | 32 54 76 99 157 | 192 182 162 | 80 |
| 0.8 | 33 58 80 102 159 | 201 192 170 | 87 |
| 1.1 | 36 62 87 110 169 | 210 200 178 | not measured, a cab in the way |

Wanted: one stop more when the ground ahead lies in shade by day. The traffic moved between the four, so the band's numbers are good to a few steps only.
