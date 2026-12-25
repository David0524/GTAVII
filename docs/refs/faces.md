# References: photoreal adult faces

Checked 2026-12-24. Brief: `docs/briefs/PHOTOREAL_STANDARD.md`.

## Values to use (ten lines)

1. **Skin base colour, face.** Light-to-medium skin averages L* 56 to 61, a* 10.5 to 12, b* 14 to 18. About sRGB #A7806A to #AF8B75. Lab read at source (2.1); sRGB is our conversion.
2. **Full tone range.** Inner-arm reflectance at 550 nm runs 0.11 to 0.42, median 0.33; at 650 nm 0.26 to 0.66. Read at source (2.2).
3. **Scatter distance, face.** Red 1.8 mm, green 1.0 mm, blue 0.65 mm. That is 1 / the measured cheek and forehead values. Read at source (2.3).
4. **Specular at normal incidence.** F0 = 0.028, index 1.4. Read at source (3.1).
5. **Two specular lobes.** 85% broad, 15% tight. Broad lobe exponent 26.5 on the main face, about GGX roughness 0.51. The second lobe squares the exponent. Mix and exponents read at source (3.2); roughness is our conversion.
6. **Zones.** Nose is the smoothest and shiniest part (m about 0.23); forehead, cheek about 0.27; upper-lip skin about 0.30. Read off a printed graph at source (2.3).
7. **Eyes.** Visible iris 11.8 mm across (10.8 to 12.8). Cornea index 1.376. Eyeball radius 12 mm, cornea radius 8 mm. Read at source (3.4, 3.6).
8. **Face size, mean, men / women (mm).** Length 122.7 / 113.4. Cheekbone width 143.5 / 135.1. Jaw width 120.4 / 110.1. Nose width 36.6 / 33.2. Mouth width 51.1 / 48.0. Read at source (4.1).
9. **Blinks.** About 17 a minute at rest, 26 talking, 4.5 reading. About 200 to 260 ms each: closing about 63 ms, opening about 138 ms. Read at source (5.1, 5.3).
10. **Speech.** The mouth starts 100 to 300 ms before the voice at the start of an utterance. In running speech use 40 ms late to 200 ms early. Read at source (5.5, 5.6).

## How to read this list

- "Read at source" means the page, paper or data file was opened and the number was seen there.
- "Our conversion" means we worked it out from a number read at source.
- "Not verified" means it was not seen at the source. Do not build on it until someone checks.
- Photos here are for study. Most are CC BY-SA, which is **not** on our ship list (CC0 or CC-BY only).
- Even a CC0 photo does not clear the person's face. Never copy a face from this list.
- Roughness conversions: exponent S to alpha = sqrt(2 / (S + 2)); engine roughness = sqrt(alpha). Beckmann m is treated as alpha. This is close, not exact.

## 1. Modern adult portraits

All pages were opened on Wikimedia Commons, and a small copy of each photo was viewed. Ages are as stated on the page. Where no age is stated, we say how the person looks.

### 1.1 Old and wise (elderly Gambian woman)
- Link: https://commons.wikimedia.org/wiki/File:Elderly_Gambian_woman_face_portrait.jpg
- Source, date: Ferdinand Reus, 11 January 2008.
- Licence: CC BY-SA 2.0. Study only.
- Shows: very dark skin, older woman, face fills the frame. 80 mm, f/5.6. Flash fired.
- Take: on very dark skin, shape is carried by highlights, not by diffuse shading. Highlights are neutral to slightly blue.
- Take: fine criss-cross lines on the cheeks and broken highlights. Lips are not much redder than the skin. The eye white is grey-cream, never white.
- Caution: the flash changes the highlights and eye reflections. Do not copy that light.

### 1.2 Hindu priest in Kathmandu
- Link: https://commons.wikimedia.org/wiki/File:Portrait_Nepalese_hindu_priest_in_Kathmandu-070A2930.jpg
- Source, date: Bijay Chaurasia, 26 February 2025.
- Licence: CC BY-SA 4.0. Study only.
- Shows: man, looks 30s to 40s, medium-brown skin, open shade by day. 95 mm, f/4, no flash.
- Take: **the shade reference.** Soft, wide highlight on the nose ridge and forehead. No hard shadow edges.
- Take: stubble shifts the jaw to blue-grey. Upper lids cast a soft dark band on the eyeball.
- Caution: red ritual powder is on the forehead and nose. Do not take skin colour there.

### 1.3 A 95 year old woman with her pet rooster, Havana
- Link: https://commons.wikimedia.org/wiki/File:A_95_year_old_woman_with_her_pet_rooster,_Havana,_Cuba.jpg
- Source, date: Jorge Royan, 2 January 2011.
- Licence: CC BY-SA 3.0. Study only.
- Shows: woman, 95, light skin, soft daylight, dark doorway behind. 60 mm, f/8, no flash.
- Take: **the old-age reference** (past our 75 limit, so use it as the far end). Loose lower lids, sunken cheeks, thin grey brows, deep folds beside the mouth.
- Take: colour is patchy, with brown spots and pink areas on a paler base. One flat tint is wrong.

### 1.4 Geneticist at work, Tartu
- Link: https://commons.wikimedia.org/wiki/File:Geneetik_Riin_Tamm.jpg
- Source, date: Lauri Kulpsoo, 7 September 2012.
- Licence: CC BY-SA 3.0. Study only. Named person: never copy the likeness.
- Shows: woman, looks 20s to 30s, light skin, indoor working light. 42 mm, f/3.2, no flash.
- Take: light from behind makes a thin gold rim of loose hairs. A clean hair outline looks fake.
- Take: the face is lit by soft room bounce, and picks up yellow from the wall. Even young skin shows small marks.

### 1.5 Man giving a V sign, Havana
- Link: https://commons.wikimedia.org/wiki/File:Havana_-_Cuba_-_Man_giving_a_V_sign_-_1326.jpg
- Source, date: Jorge Royan, 2 January 2011.
- Licence: CC BY-SA 3.0. Study only.
- Shows: man, looks 40s, tanned skin, hard low sun in a van window. 88 mm, f/6.3, no flash.
- Take: **the sun reference.** Shadow edges are sharp and shadows are deep, with no grey fill.
- Take: the sunlit side shows fine lines and marks. The ear is clearly redder than the cheek.
- Take: people squint in sun. Narrow the eyes and raise the cheeks.

### 1.6 Fishmonger smiling, Maracaibo
- Link: https://commons.wikimedia.org/wiki/File:Fishmonger_smiling,_Maracaibo_street_market,_Venezuela.jpg
- Source, date: Wilfredo Rodríguez, 16 March 2013.
- Licence: **CC0 1.0.** The page says the person agreed to free publication.
- Shows: older man laughing, market shade. Black and white. 50 mm, f/5.6, no flash.
- Take: what a real laugh does. Crow's feet, deep nose-to-mouth folds, raised cheeks, narrowed eyes, uneven teeth.
- No use for colour.

### 1.7 Bearded man smoking pipe
- Link: https://commons.wikimedia.org/wiki/File:Bearded_man_smoking_pipe-3013924.jpg
- Source, date: Pixabay user ThuyHaBich, 2018.
- Licence: **CC0 1.0** as reviewed on Commons.
- Shows: old man, grey beard, side light on black. Black and white.
- Take: forehead creases are long and unevenly spaced. Beard hairs vary in length and stand off the face, with skin visible between them.
- No use for colour.

### 1.8 Model in field during sunset
- Link: https://commons.wikimedia.org/wiki/File:Model_in_Field_during_Sunset.jpg
- Source, date: Alan Antiporda, 12 August 2011, 19:53.
- Licence: **CC BY 2.0.**
- Shows: woman, looks 20s, dark skin, dusk sky. 85 mm, f/2.
- Take: **the dusk reference.** The warm light gives orange skin with small bright highlights on cheek and brow. The face stays darker than the sky.
- Caution: contrast and colour look pushed in editing. The warm key is an orange-filtered flash, as the page says. Treat it like a street lamp at dusk, not like the sun.

### 1.9 Harajuku street snap at night
- Link: https://commons.wikimedia.org/wiki/File:Harajuku_Fashion_Street_Snap_(October_09,_2017)_(39684600713).jpg
- Source, date: Dick Thomas Johnson, 9 October 2017.
- Licence: **CC BY 2.0.**
- Shows: woman on a shopping street at night, light skin, lit by a big shop window. 50 mm, f/1.8, ISO 3200, no flash.
- Take: **the shop-window reference.** One large cool source close by makes skin pale and nearly shadowless. The street behind stays dark with bright blurred lamps.
- Caution: LED light is modern. Take the shape of the light, not its colour. 1974 windows used tungsten and fluorescent.

### 1.10 Nightwalk, Moscow
- Link: https://commons.wikimedia.org/wiki/File:Natalie_Nightwalk_1_(7152099893).jpg
- Source, date: Alexander Annenkov, 7 May 2012, 00:56.
- Licence: **CC BY 2.0.**
- Shows: woman under street lamps by a river. 48 mm, f/4.5, 1/100 s, ISO 1600, no flash.
- Take: **the street-lamp reference.** Lamp light is almost one orange colour, so skin, hair and coat share one hue. Shadows go to dark blue-grey, not black.
- Limit: the picture is blurred, as if exposed twice, and the face is small. Use it for light colour only. Find a better one.

### 1.11 Pilgrim lighting ghee lamps
- Link: https://commons.wikimedia.org/wiki/File:A_Tibetan_Pilgrim_Lighting_Ghee_Lamps.jpg
- Source, date: Orly Liu, 11 June 2021.
- Licence: CC BY-SA 4.0. Study only.
- Shows: adult man lit from below by hundreds of small flames.
- Take: **the warm-lamp reference.** Warm orange skin, soft shadows because the source is wide, fast fall-off with distance.
- Caution: he looks down and cloth covers his mouth. Flames are lower and warmer than a table lamp.

### 1.12 Kolkata man
- Link: https://commons.wikimedia.org/wiki/File:Kolkata_Man_(54195957437).jpg
- Source, date: Rod Waddington, published 11 December 2024.
- Licence: CC BY-SA 2.0. Study only.
- Shows: man, looks 50s or older, brown skin, side-on in a very dark room with one light.
- Take: **the dark-room reference.** Only a rim of the face is lit. The rest falls away but keeps a little shape.

### Gaps and other photo sites
- No free close-up of a face lit by a table lamp in a room was found. 1.11 and 1.12 are stand-ins.
- No free close-up of a face under a street lamp was found.
- East Asian and South Asian faces close up, and women aged 40 to 70, are thin here.
- **Unsplash is not CC0.** Its own licence allows free use, also commercial. It bans building a competing image service. Read at https://unsplash.com/license. Study only for us.
- **Pexels is not CC0.** Own licence, with limits on resale and on how people are shown. Read at https://www.pexels.com/license/. Study only for us.

## 2. Measured skin

### 2.1 Characterising the variations in ethnic skin colours
- Link: https://eprints.whiterose.ac.uk/id/eprint/100718/7/Xiao_et_al-2017-Skin_Research_and_Technology.pdf
- Source, date: Xiao and others, Skin Research and Technology, 2017.
- Licence: Creative Commons Attribution, read in the paper.
- Shows: colour of 960 people, measured by contact instrument, daylight D65. Mean (spread), read at source:

| Group | Forehead L* a* b* | Cheek L* a* b* | Inner arm L* a* b* |
|---|---|---|---|
| Caucasian | 59.2 (5.1), 11.6 (2.8), 15.1 (2.3) | 59.6 (5.5), 11.8 (3.1), 14.6 (2.6) | 63.0 (5.5), 5.6 (1.9), 14.0 (2.9) |
| Chinese | 56.4 (3.2), 11.7 (2.1), 16.3 (1.4) | 58.9 (3.1), 11.4 (2.1), 14.2 (1.5) | 60.9 (3.4), 7.0 (1.7), 15.0 (1.8) |
| Kurdish | 56.1 (4.5), 11.3 (2.1), 16.4 (2.2) | 58.0 (4.4), 11.7 (2.3), 15.8 (2.1) | 60.6 (4.8), 6.5 (1.6), 16.4 (2.3) |
| Thai | 56.8 (4.1), 11.6 (2.2), 17.7 (1.8) | 60.7 (4.0), 10.5 (2.3), 17.2 (2.1) | 61.9 (3.7), 7.1 (1.7), 17.4 (2.0) |

- Our conversion, linear RGB: Caucasian cheek 0.42, 0.24, 0.18 (#AD8877). Thai forehead 0.38, 0.22, 0.14 (#A7806A).
- Take: the face is about 3 to 6 a* redder than the inner arm. Neck and arms must not share the face's red.
- Take: the forehead is 0.4 to 4 L* darker than the cheek.
- Take: vary people by L* spread of about 3 to 5.5 inside each group.
- Limit: no African group here. Do not stretch these numbers to dark skin.

### 2.2 Reference data set of human skin reflectance (NIST)
- Paper: https://nvlpubs.nist.gov/nistpubs/jres/122/jres.122.026.pdf
- Data: https://opendata.nist.gov/1832_Data_JResNIST_skinrefl%20v3.txt
- Source, date: Cooksey, Allen, Tsai; NIST, 2017.
- Licence: NIST open data terms, read at https://www.nist.gov/director/licensing. Reuse allowed; name NIST as the source.
- Shows: spectra of 100 people, inside of the right forearm, 250 to 2500 nm.
- Our count from the opened data file (each person's average):

| Wavelength | Lowest | 5% | Middle | 95% | Highest |
|---|---|---|---|---|---|
| 460 nm | 0.079 | 0.129 | 0.297 | 0.352 | 0.385 |
| 550 nm | 0.114 | 0.197 | 0.328 | 0.391 | 0.416 |
| 610 nm | 0.200 | 0.325 | 0.512 | 0.574 | 0.609 |
| 650 nm (649) | 0.262 | 0.388 | 0.575 | 0.630 | 0.657 |

- Take: these are hard limits for our base colour maps. Dark skin still reflects about 26% of red light. Nobody passes about 66%.
- Limit: forearm, not face. Age, sex and ethnicity were not used to choose people.

### 2.3 Analysis of human faces using a measurement-based skin reflectance model
- Link: https://cdfg.csail.mit.edu/pdf/journal/2006-weyrich-analysis-of-human-faces-using-a-measurement-based-skin.pdf
- Source, date: Weyrich and others, ACM Transactions on Graphics (SIGGRAPH), 2006.
- Licence: ACM copyright. Study only.
- Shows: 149 people: scattering at three spots, shine at ten face zones.
- Scattering, 1/mm, mean, read at source:

| Channel | Cheek | Forehead | Under chin |
|---|---|---|---|
| Red | 0.5572 | 0.5443 | 0.6911 |
| Green | 0.9751 | 0.9831 | 1.2488 |
| Blue | 1.5494 | 1.5499 | 1.9159 |

- Range of the scatter distance across people, mm: lowest 1.09, 0.64, 0.60; highest 2.81, 1.26, 0.66 (red, green, blue).
- Shine per zone, **read by eye off Figure 15** (about plus or minus 0.003):

| Zone | Roughness m | Strength |
|---|---|---|
| Nose | 0.234 | 0.30 |
| Eyelids | 0.263 | 0.29 |
| Forehead | 0.27 | 0.27 |
| Cheeks | 0.27 | 0.23 |
| Eyebrows | 0.276 | 0.30 |
| Beard area | 0.28 | 0.20 |
| Lips | 0.285 | 0.29 |
| Chin | 0.289 | 0.23 |
| Upper-lip skin | 0.304 | 0.25 |

- Take: use the strength column as a ratio between zones, not as F0. Nose to cheek is about 1.3 to 1.
- Take: skin tone predicts shine better than age or sex does. Darker skin absorbs more and scatters less.
- Limit: only 4 people of the darkest type, and 114 men to 35 women.

### 2.4 A practical model for subsurface light transport
- Link: https://graphics.stanford.edu/papers/bssrdf/bssrdf.pdf
- Source, date: Jensen, Marschner, Levoy, Hanrahan; SIGGRAPH 2001.
- Licence: ACM copyright. Study only.
- Shows: two measured skin samples from an arm. Read at source:
  - Skin 1: reduced scattering 0.74, 0.88, 1.01; absorption 0.032, 0.17, 0.48 (1/mm); diffuse colour 0.44, 0.22, 0.13.
  - Skin 2: reduced scattering 1.09, 1.59, 1.79; absorption 0.013, 0.070, 0.145; diffuse colour 0.63, 0.44, 0.34.
  - Index 1.3 was used.
- Take: a check on our colour and scatter pairs. The authors say the arm is likely more see-through than the face, so do not go softer than this.

### 2.5 Light diffusion in multi-layered translucent materials
- Link: http://graphics.ucsd.edu/~henrik/papers/layered/layered.pdf
- Source, date: Donner and Jensen; SIGGRAPH 2005.
- Licence: ACM copyright. Study only.
- Shows: three skin layers. Read at source: outer layer 0.03 mm, index 1.4; upper dermis 0.05 mm, index 1.34; blood layer below, index 1.4.
- Take: a single wide blur makes a **waxy** face. The authors show this. Keep a narrow part and a wide part in the blur.

### 2.6 A spectral BSSRDF for shading human skin
- Link: http://graphics.ucsd.edu/~henrik/papers/skin_bssrdf/skin_bssrdf.pdf
- Source, date: Donner and Jensen; Eurographics Symposium on Rendering, 2006.
- Licence: Eurographics copyright. Study only.
- Shows: skin colour from few controls. Read at source: blood 0.001 to 0.1; melanin 0 to 0.5; melanin type 0 to 1; oil 0 to 1.
- Take: make skin tones from melanin and blood, not from a multiply tint. Example at source: blood 0.5%, melanin from 0.1% to 50%, 70% dark type.
- Take: flush and cold change blood only.

### 2.7 Measurement-based synthesis of facial microgeometry
- Link: https://vgl.ict.usc.edu/Research/Microgeometry/Measurement_Based_Synthesis_of_Facial_Microgeometry.pdf
- Source, date: Graham and others; Eurographics, 2013.
- Licence: publisher copyright. Study only.
- Shows: skin patches scanned at about 10 microns, and two-lobe fits. Values for a normal-detail face, read at source (m1, m2, share w):

| Zone | Person 1 | Person 2 |
|---|---|---|
| Forehead | 0.250, 0.125, 0.85 | 0.250, 0.125, 0.80 |
| Temple | 0.225, 0.125, 0.80 | 0.225, 0.150, 0.70 |
| Cheek | 0.275, 0.200, 0.60 | 0.225, 0.150, 0.50 |
| Nose | 0.175, 0.100, 0.65 | 0.150, 0.075, 0.80 |
| Chin | 0.250, 0.150, 0.35 | 0.300, 0.225, 0.15 |

- With pore-level detail in the normal map, lobes get tighter: forehead 0.150 and 0.050.
- Take: **the best two-lobe start values.** Broad 0.25 and tight 0.125 at normal distance. Move to the tighter pair only when the fine normal map is truly visible.
- Limit: two people only.

### 2.8 Skin colour, two instruments compared
- Link: https://eprints.whiterose.ac.uk/128275/15/Wang_et_al-2018-Color_Research_%26_Application.pdf
- Source, date: Wang and others, Color Research and Application, 2018.
- Licence: Creative Commons Attribution, read in the paper.
- Shows: contact and no-contact readings for Caucasian, Chinese, South Asian and African people.
- Take: contact tools and cameras do not agree. Do not tune our colour to better than a few units.
- We took no colour values from it. The African group is only 8 people.

## 3. Real-time skin, eyes and lips

### 3.1 GPU Gems 3, chapter 14: realistic real-time skin
- Link: https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin
- Table image: https://developer.download.nvidia.com/books/gpugems3/14fig13.jpg
- Source, date: d'Eon and Luebke, NVIDIA, 2007.
- Licence: free to read; no reuse licence seen. Study only.
- Shows: skin blur as six Gaussians. Read at source:

| Variance mm² | Red | Green | Blue |
|---|---|---|---|
| 0.0064 | 0.233 | 0.455 | 0.649 |
| 0.0484 | 0.100 | 0.336 | 0.344 |
| 0.187 | 0.118 | 0.198 | 0 |
| 0.567 | 0.113 | 0.007 | 0.007 |
| 1.99 | 0.358 | 0.004 | 0 |
| 7.41 | 0.078 | 0 | 0 |

- Also read: F0 0.028 for skin, from index 1.4. Lips and nose are shinier.
- Take: the target curve for our blur. Only red goes past about 1 mm. Blue stays almost sharp.

### 3.2 Next-generation character rendering
- Link: https://www.iryoku.com/downloads/Next-Generation-Character-Rendering-v6.pptx (339 MB)
- Source, date: Jimenez and von der Pahlen, Activision; event and year not verified.
- Licence: Activision copyright. Study only.
- Shows: a full working recipe for skin and eyes. Read in the slides:
  - Lobes: 85% first, 15% second. Second exponent is the first squared.
  - Exponents, with our roughness conversion:

| Zone | Exponent | Roughness (ours) |
|---|---|---|
| Main face | 26.5 | 0.51 |
| Nose | 38.49 | 0.47 |
| Skin above lip | 18.37 | 0.56 |
| Lips | 111.43 | 0.36 |
| Ear | 10.07 | 0.64 |
| Upper eyelid edge | 73.51 | 0.40 |
| Lower eyelid edge | 512 | 0.25 |
| Tear-duct corner | 31288 | 0.09 |

  - Pores: multiply F0 by the pore map, not the finished highlight. Otherwise side light looks wrong.
  - Far away: turn normal-map bumps into roughness, or the eyes and skin sparkle.
  - Occlusion bleeds red: `pow(AO, 1 - (0.4, 0.15, 0.13))` for their light-skinned model.
  - Specular occlusion: `lerp(pow(AO, 8), 1, saturate(NdotV² - 0.3))`.
- Take for eyes:
  - Keep the cornea reflection perfectly sharp. Only the white of the eye gets wavy normals.
  - Add a thin wet strip along the lower lid, and blur the edge between lid and eyeball.
  - Blend iris to white with an S-curve, not a line. The dark ring comes from bent light and fades from the side.
  - Cornea-to-iris depth 3.23 mm.
  - Reflect lids, lashes and nose in the eye. Without it, eyes look stuck on.
- Conflict: their lips are much glossier (about 0.36) than the lips in 2.3 (m 0.285, about 0.53). Start dry lips near 0.5 and wet or painted lips near 0.36. That split is our choice.

### 3.3 Separable subsurface scattering
- Link: https://www.iryoku.com/separable-sss/downloads/Separable-Subsurface-Scattering.pdf
- Source, date: Jimenez and others, Computer Graphics Forum, copyright line 2014.
- Licence: publisher copyright on the paper; code licence not verified.
- Shows: skin blur in two screen passes. Read at source: seven samples per pixel; 0.489 ms at 1080p on a Radeon HD 7970. Close-up 0.498, middle 0.348, long 0.304 ms.
- Take: the right method for WebGPU and WebGL2. Shrink the blur with distance and skip it far away.

### 3.4 Rendering of eyes for eye-shape registration
- Link: https://arxiv.org/pdf/1505.05916
- Source, date: Wood and others, Cambridge and Max Planck, 21 May 2015.
- Licence: not verified. Study only.
- Shows: a simple eyeball that renders well. Read at source: two joined spheres, 12 mm and 8 mm radius; index 1.376; 0.5 mm gap for the cornea; flat iris disc.
- Take: build our eyeball this way. Add a bumpy white with soft noise. Upper lid follows every up or down look.

### 3.5 Advanced skin rendering (GDC talk)
- Link: https://developer.download.nvidia.com/presentations/2007/gdc/Advanced_Skin.pdf
- Source, date: NVIDIA, 2007.
- Licence: NVIDIA copyright. Study only.
- Shows: why one lobe is not enough. Read at source: m 0.3 as a face average; a four-lobe mix with weights 0.1, 0.2, 0.3, 0.5 at roughness 0.05, 0.1, 0.2, 0.3.
- Take: a small share of very tight shine reads as skin oil. Too much reads as sweat or plastic.

### 3.6 White-to-white corneal diameter in adults
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC4877715
- Source, date: Hashemi and others, Journal of Current Ophthalmology, 2015.
- Licence: CC BY-NC-ND 4.0. Study only.
- Shows: iris-area width, people aged 40 to 64. Read at source: mean 11.80 mm; normal 10.8 to 12.8; men 11.87, women 11.75.
- Take: keep the iris at 11.8 mm in every head, whatever the face size. Too big an iris makes an adult look like a child.

### 3.7 Unreal Engine subsurface profile
- Link: https://dev.epicgames.com/documentation/en-us/unreal-engine/subsurface-profile-shading-model-in-unreal-engine
- Source, date: Epic Games, current page.
- Licence: Epic copyright. Study only.
- Shows: controls for two roughness lobes, a lobe mix, scatter radius and index.
- Take: the control set our material should offer. The page gives no default numbers.

### 3.8 Separable SSS and photorealistic eyes (SIGGRAPH 2012 talk)
- Link: https://www.advances.realtimerendering.com/s2012/index.html
- Source, date: Jimenez, Activision, 8 August 2012.
- Licence: not verified.
- Shows: eye reflections, bent light, caustics, redness and tear fluid. Only the course page was read; the 162 MB slides were not opened.
- Caution: 3.2 later corrects it. Do not paint a gloss map for the eye, because tear fluid always covers it.

## 4. Face measurements by sex and age

### 4.1 Head-and-face survey of U.S. respirator users
- Paper: https://stacks.cdc.gov/view/cdc/190020/cdc_190020_DS1.pdf
- Full report: https://nap.nationalacademies.org/resource/11815/Anthrotech_report.pdf
- Source, date: Zhuang and Bradtmiller, NIOSH; paper 2005.
- Licence: not verified.
- Shows: 3,997 working adults, 18 to 66. Mean (spread) in mm, read at source:

| Measure | Men (2,543) | Women (1,454) | Men 5% to 95% | Women 5% to 95% |
|---|---|---|---|---|
| Face length, chin to nose root | 122.7 (7.0) | 113.4 (6.1) | 111 to 135 | 104 to 124 |
| Cheekbone width | 143.5 (6.9) | 135.1 (6.5) | 132 to 155 | 124 to 146 |
| Jaw width | 120.4 (10.4) | 110.1 (8.9) | 105 to 140 | 98 to 125 |
| Nose width | 36.6 (4.1) | 33.2 (3.9) | 31 to 45 | 28 to 41 |
| Mouth width | 51.1 (4.2) | 48.0 (4.0) | 44 to 58 | 42 to 55 |
| Between pupils | 64.5 (3.6) | 61.9 (3.5) | 59 to 71 | 56 to 68 |

- Take: the base table for our head sliders. Keep crowds inside the 5% to 95% range.
- Take: face length to cheekbone width is about 0.86 for men and 0.84 for women.

### 4.2 Facial differences among gender, ethnicity and age groups
- Link: https://stacks.cdc.gov/view/cdc/187926/cdc_187926_DS1.pdf
- Source, date: Zhuang and others, Annals of Occupational Hygiene, 2010.
- Licence: not verified.
- Shows: the same survey, with sex, group, age, weight and height separated. Change in mm, read at source:

| Measure | Woman vs man | African-American vs Caucasian | Hispanic vs Caucasian | Age 45+ vs 18 to 29 | Per 10 kg |
|---|---|---|---|---|---|
| Face length | -5.3 | +2.7 | +2.8 | +2.1 | +0.5 |
| Cheekbone width | -6.0 | +0.8 | +3.6 | +0.9 | +2.0 |
| Jaw width | -7.6 | -0.4 (not significant) | +3.6 | +1.0 | +3.5 |
| Nose width | -3.0 | +7.6 | +2.7 | +2.0 | +0.4 |
| Nose length | -1.9 | -1.2 | +0.9 | +2.3 | -0.1 (not significant) |
| Mouth width | -2.1 | +3.7 | +1.5 | +2.4 | +0.3 |

- Take: an ageing rule. From the 20s to past 45, add 2 mm each to nose width, nose length, mouth width and face length.
- Take: weight goes to the jaw first, then the cheeks. The nose hardly changes.

### 4.3 Small-to-medium head and face dimensions, Taiwan
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC5703559
- Source, date: Lin and Chen, PLoS One, 27 November 2017.
- Licence: CC BY 4.0, read on the page.
- Shows: 206 adults, 21 to 30. Read at source, men / women, mm: face length 115.8 / 107.8; cheekbone width 128.2 / 122.7; jaw width 114.0 / 105.5; nose width 36.5 / 33.6; mouth width 48.0 / 44.9.
- Take: use this for young East Asian heads.
- Caution: cheekbone width is about 10% below the U.S. survey. Part of that may be method.

### 4.4 Lip shape with age, Chinese women
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC7984336
- Source, date: Chong and others, Skin Research and Technology, 26 June 2020.
- Licence: CC BY 4.0, read on the page.
- Shows: 3D photo measurements. Mean (spread) mm, read at source:

| Age | Mouth width | Upper red lip | Lower red lip |
|---|---|---|---|
| 20 to 29 | 45.38 (2.93) | 8.10 (1.40) | 9.79 (1.56) |
| 30 to 39 | 47.67 (4.16) | 7.53 (1.07) | 9.70 (1.61) |
| 40 to 49 | 49.15 (3.42) | 7.43 (1.35) | 9.00 (1.69) |
| 50 to 59 | 49.51 (2.89) | 6.57 (1.38) | 8.57 (1.62) |

- Take: the upper lip loses about 1.5 mm over 30 years, the lower about 1.2 mm, and the mouth gets about 4 mm wider.
- Limit: women from one country. No lip-height numbers for men were found.

### 4.5 Gender, ethnicity and mask fit: review
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC8587533
- Source, date: Chopra and others, BMJ Global Health, 2021.
- Licence: CC BY 4.0, read in the text.
- Shows: pooled male-minus-female gaps. Read at source, mm: cheekbone width 7.54; jaw width 6.75; nose root to chin 7.82; nose base to chin 5.26.
- Take: a second check that male and female heads must differ by 7 to 8 mm in length and width.

### 4.6 3D Facial Norms: sex differences
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC4841054
- Source, date: Kesterke and others, Biology of Sex Differences, 2016.
- Licence: CC BY 4.0, read in the text.
- Shows: 29 face measurements for 1,555 people aged 3 to 25, with definitions. No table of means was taken from it.
- Take: use its landmark names. **Use only the adult groups.** The younger ones must never guide our heads.

## 5. Speech and expression timing

### 5.1 Blink rate patterns in normal subjects
- Link: https://pubmed.ncbi.nlm.nih.gov/9399231/ (the abstract was read through the Europe PMC service)
- Source, date: Bentivoglio and others, November 1997.
- Licence: not verified.
- Shows: 150 people aged 5 to 87. The study found no age effect. Read in the abstract: 17 blinks a minute at rest, 26 talking, 4.5 reading. Two thirds follow talking > rest > reading.
- Take: set the rate by what the person is doing. Draw it from a skewed (log-normal) spread. Never blink on a fixed beat.

### 5.2 Blink rate while reading and talking
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC9927758/
- Source, date: Chidi-Egboka and others, 10 February 2023.
- Licence: CC BY-NC-ND 4.0. Study only.
- Shows: read at source: reading 10.7 (9.7) a minute; talking 32.4 (12.4). Gap between blinks: talking 1.5 s, reading 9.6 s.
- Take: 26 to 32 a minute in dialogue is normal. Spread between people is large.

### 5.3 What is a blink?
- Link: https://link.springer.com/article/10.3758/s13428-023-02333-9 (read through Europe PMC, PMC11133197)
- Source, date: Nyström and others, Behavior Research Methods, 29 February 2024.
- Licence: CC BY, as listed by Europe PMC.
- Shows: read at source: mean blink 261.5 ms (112.9) by lid opening. Closing peaks at 285 degrees a second, opening at 151.
- It also quotes older work: about 200 ms in alert people, closing 63 ms, opening 138 ms.
- Take: close in about 4 frames at 60 fps, open in about 8. Ease the end of the opening. Never use the same speed both ways.
- Take: lids end about 0.6 mm lower than they started.

### 5.4 Spontaneous blinking in healthy persons
- Link: https://pubmed.ncbi.nlm.nih.gov/18565090/ (abstract read through Europe PMC)
- Source, date: Sforza and others, July 2008.
- Licence: not verified.
- Shows: read in the abstract: women 19 a minute, men 11. Closing 40 to 47% faster than opening. Older people move their lids slower. Young men closed fully in only 44% of blinks.
- Take: about half of blinks should be partial. Slow the lids for older people.
- A 2024 study agrees on size: about 12 to 13 a minute, about 200 ms, about half complete. Schuhmann and others, CC BY, https://www.nature.com/articles/s41598-024-68707-x (read through Europe PMC).

### 5.5 The natural statistics of audiovisual speech
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC2700967
- Source, date: Chandrasekaran and others, PLoS Computational Biology, 2009.
- Licence: Creative Commons Attribution, read on the page.
- Shows: read at source: the mouth leads the voice by 100 to 300 ms. Mouth opening moves at 2 to 7 Hz.
- Take: start opening the mouth 100 to 300 ms before a line begins. Filter out jaw motion faster than about 7 Hz.

### 5.6 No, there is no 150 ms lead
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC4117430
- Source, date: Schwartz and Savariaux, PLoS Computational Biology, 31 July 2014.
- Licence: Creative Commons Attribution, read on the page.
- Shows: read at source: inside running syllables, sound leads by 20 ms to lags by 70 ms. In wider speech, 40 ms lead to 200 ms lag. Lip rounding can show 100 to 300 ms before it is heard.
- Take: **do not shift the whole face early by one number.** Give the first sound a long lead and the inner sounds a short one. Start "oo" rounding during the consonants before it.
- Take: lips must fully touch on p, b and m.

### 5.7 Gaze during conversation
- Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC5844880 (read through Europe PMC)
- Source: "Using dual eye tracking to uncover personal gaze patterns during social interaction".
- Date: 9 March 2018.
- Licence: CC BY 4.0, read in the text.
- Shows: read at source: both people look at each other's face 63% of the time, 2.2 s at a time (0.7 to 4.7). True eye-to-eye contact is 12%, 0.36 s at a time.
- Take: look at the eyes, then the mouth, then away. A fixed stare is wrong.
- A second study quotes older work: speakers look 20 to 65% of the time, listeners 30 to 80%. It also shows people looking away as they start a turn. https://pmc.ncbi.nlm.nih.gov/articles/PMC4550266, CC BY 4.0.

### 5.8 Saccade speed
- Source: "An inverse-linear logistic model of the main sequence". Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC7166123 (read through Europe PMC).
- Date: 29 May 2017.
- Licence: CC BY 4.0, read in the text.
- Shows: read at source: saccade time = 23 ms + 2.7 ms per degree (quoting Collewijn). It also quotes 20 to 30 ms plus 2 to 2.7 per degree for "Eyes Alive".
- Take: a 5 degree eye jump takes about 37 ms, a 10 degree jump about 50 ms. That is 2 to 3 frames. Eyes jump; they never glide between targets.
- **Not verified:** the "Eyes Alive" paper itself (Lee, Badler, Badler, 2002). Its link now goes to another page. Figures seen only in search results: 41% mutual gaze talking, 75% listening.

### 5.9 Smile timing: not verified
- Schmidt and others, https://pmc.ncbi.nlm.nih.gov/articles/PMC2843933. The page would not open.
- Search text says a natural smile takes 0.5 to 0.75 s to form. Check before use.

### Footage of adults talking
The file pages and licences were opened. **The clips themselves were not watched here.** Someone must watch them before timing is taken from them. Never copy one person's habits.

- **5.10 Interview with political scientist Rein Taagepera.** https://commons.wikimedia.org/wiki/File:Interview_with_political_scientist_Rein_Taagepera.webm. Sillerkiil, 5 July 2018. **CC BY 4.0.** 1 min 40 s, 1080p. Use for: older man, lid speed, partial blinks, pauses.
- **5.11 Interview with pharmaceutical scientist Karin Kogermann.** https://commons.wikimedia.org/wiki/File:Interview_with_pharmaceutical_scientist_Karin_Kogermann.webm. Sillerkiil, 14 June 2018. **CC BY 4.0.** 2 min 39 s, 1080p. Use for: jaw range, brow beats, gaze breaks.
- **5.12 Interview with linguist Birute Klaas-Lang.** https://commons.wikimedia.org/wiki/File:Interview_with_linguist_Birute_Klaas-Lang.webm. Sillerkiil, 2 August 2018. **CC BY 4.0.** 2 min 50 s, 1080p. Filed under videos in Estonian. Use for: rhythm, not English mouth shapes.
- **5.13 Ward Cunningham, inventor of the wiki.** https://commons.wikimedia.org/wiki/File:Ward_Cunningham,_Inventor_of_the_Wiki.webm. Victor Grigas, 2011. CC BY-SA 3.0, study only. 17 min 13 s, 1080p. Use for: long natural speech.
- **5.14 The Grid Audio-Visual Speech Corpus.** https://zenodo.org/records/3625687. Cooke and others, 2006. **CC BY 4.0**, read on the page. 34 talkers, 1,000 short English sentences each, front view, word timings included. Use for: measuring our own mouth lead times. The page says one talker has no video.
- **5.15 RAVDESS emotional speech.** https://zenodo.org/records/1188976. Livingstone and Russo, 5 April 2018. **CC BY-NC-SA 4.0: never ship, never train shipped files on it.** 24 actors, 720p. Study only, for emotion timing.

## 6. Skin micro detail we may ship

**Plain answer: no free, proven, scanned pore set was found that is clearly better than what the repo has.** One possible extra is 6.1, after checks. The best scan data is closed (6.7) or a real person's face (6.6).

### 6.1 Human Materials 1
- Link: https://sketchfab.com/3d-models/human-materials-1-cc0-be48a7526b304914b7c9f45c289b2ecf
- Source, date: Sketchfab user britdawgmasterfunk, 10 March 2024.
- Licence: **mixed signals.** The licence field says CC BY 4.0. The text says "CC0 free to use however you want". Treat as **CC BY 4.0 and give credit.**
- Shows: seamless 2K colour, occlusion, roughness, normal and height maps. Tags name pores, stubble and lips.
- Take: test normal and roughness as a tiling detail layer.
- Check first: the page does not say how they were made. Not downloaded, quality unknown.

### 6.2 MakeHuman system skins (already in the repo)
- Link: https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md
- Licence: assets, textures included, are **CC0 1.0.** Read in the licence file.
- Shows: 2048 colour maps for young, middle-aged and old adults.
- Take: keep using them for freckles, spots, lips and brows. They are colour maps, so they hold no true pore depth.

### 6.3 MakeHuman community pack "skins02"
- Link: https://static.makehumancommunity.org/assets/assetpacks/skins02.html
- Date: not shown on the page as read.
- Licence: **CC0**, read on the page for the pack and each skin.
- Shows: 13 male skins, 72 MB. Includes middle-aged African, old Eurasian, and freckled ones.
- Take: more variety for middle-aged and old men, on the body layout we already use. Leave out the tattooed and make-up skins.
- Limit: no normal or roughness maps are mentioned. Some include body detail we must crop away.
- Six of them are also at https://opengameart.org/content/toigo-natural-male-skin (15 January 2026, CC0, 2048 px).

### 6.4 Microsoft Rocketbox (already in the repo)
- Link: https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md
- Licence: **MIT**, 2020 Microsoft. Read at source.
- Take: usable head normal maps for middle distance. Too coarse for a 1 m close-up. Adults only.

### 6.5 ICT-FaceKit Light (already in the repo)
- Link: https://github.com/ICT-VGL/ICT-FaceKit/blob/master/LICENSE
- Licence: **MIT**, 2020 USC Institute for Creative Technologies. Read at source.
- Take: face shapes and expressions. It is not a pore source.

### 6.6 Infinite head scan (in the three.js examples)
- Link: https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LeePerrySmith/LeePerrySmith_License.txt
- Licence: **CC BY 3.0**, read at source.
- Shows: a real scanned man's head.
- Take: use it only to test our shader beside a known scan. **Do not ship it:** it is a real, named person's face. A small patch of its normal map would need a decision from oversight.

### 6.7 Digital Emily 2
- Link: https://vgl.ict.usc.edu/Data/DigitalEmily2/
- Licence: **not usable.** Read at source: research and illustration only, no commercial use, no passing on.
- Shows: colour, shine and micro-height maps, plus photos under known lights.
- Take: look at it to judge our shader. Ship nothing from it.

### 6.8 Other places checked
- **Sketchfab "Skin Texture"**, user Cat28, 26 October 2022, CC BY 4.0. https://sketchfab.com/3d-models/skin-texture-a80b57b33b3d4b738cf22ef173558271. No maps, size or origin named. Not recommended.
- **Poly Haven** (CC0 per our own `docs/CHARACTER_SOURCES.md`): its full list of 877 textures was searched. No human skin.
- **ambientCG** (CC0, read at source): a search for "skin" gives only one leather.
- **USC ICT skin stretch work**: https://vgl.ict.usc.edu/Research/SkinStretch. Not opened; search found no open map set. Licence not verified.
- **Ten24 free head scans**: seen only in search text, which says no commercial use for the 2019 head. Not verified.

### What to do instead
- Make our own pore map in code. Use 2.7 for scale and roughness, and vary it by zone:
  - Forehead: fine lines and small pores. Nose: larger round pores, smoother between them.
  - Cheek: slanted, stretched pores. Lips: vertical folds, no pores.
- Give each zone its own tile and offset, so no two people match.
- Our own work has no licence risk and no real person in it.

## Could not be opened

- PubMed pages (robot check). Two abstracts were read through Europe PMC instead.
- PMC2843933 smile onset, PMC2668537 smiles, PMC4043155 blink filming, PMC4841760 3D Facial Norms part 1.
- "Eyes Alive" PDF at the University of Pennsylvania (now redirects). SmartBody manual pages (404).
- Unreal "Digital Humans" 4.26 page (403), so no Epic skin or eye numbers are quoted.
- ANSUR II army survey, https://apps.dtic.mil/sti/pdfs/ADA611869.pdf (403).
- The Commons search service was often busy, so topic 1 is not a full search of the site.

## 7. Colour portraits on board F5 (NASA, public domain in the US; opened and viewed 2026-12-24)
Used beside our people for skin, eyes and light only. No likeness is taken from them.
- https://images.nasa.gov/details/jsc2025e068207_alt (2025-09-19): man, light skin, studio light. Take: ears and nose tip clearly redder than the cheeks; a soft wide shine on nose and forehead.
- https://images.nasa.gov/details/jsc2003e41874 (2003-06-19): man in his fifties. Take: the upper lids lie over the top of the iris; little of the white shows; lines are soft except across the forehead.
- https://images.nasa.gov/details/jsc2026e035015_alt (2026-04-24): woman, brown skin, even white studio light. Take: warm, bright highlights on cheek and nose; brows are soft, with skin between the hairs.
