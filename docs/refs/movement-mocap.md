# Motion capture we may ship

Checked 2026-12-24. This is a reading of published terms, not legal advice.

Everything is downloaded to `/tmp/claude-0/s/322619331450/scratchpad/mocap` (4.3 GB). That folder is temporary: copy what we need into durable storage before building on it.

## Read this first

1. **We can cover most needs.** 100STYLE for walking, Rocketbox for standing, sitting and talking (it has fingers), CMU for actions, ACCAD for clean starts, stops, turns and boxing.
2. **CMU frame rates are wrong in the files.** Every BVH in our CMU copy says 120 fps. Some subjects were shot at 60 fps and will play at double speed. See "CMU frame rates" before importing anything.
3. **CMU's own license page could not be opened.** We have its wording only through others who quoted it. Someone should open <https://mocap.cs.cmu.edu/> in a normal browser and save a copy before release.
4. **Nothing usable exists** for leaning on a wall, a one-sided shove, real high heels, or pushing a cart at walking pace with a normal posture.

## Licenses

| Set | Verdict | License | Credit needed |
|---|---|---|---|
| 100STYLE | **Ship** | CC BY 4.0 | Yes, and say we changed it |
| Microsoft Rocketbox animations | **Ship** | MIT | Yes, include the MIT text |
| Quaternius UAL 1 and 2 (Standard) | **Ship** | CC0 1.0 | No |
| ACCAD Open Motion Project | **Ship** | CC BY 3.0 | Yes, and say we changed it |
| CMU Graphics Lab | **Ship, with one check left** | Custom: free use, no reselling the data | Requested; we should |
| CeTI-Locomotion | **Ship** (adults 25+ only) | CC BY 4.0 | Yes |
| CongreG8 (conversation groups) | **Ship** | CC BY 4.0 | Yes |
| Environment-aware Motion Matching data | **Ship** | CC BY 4.0 (record metadata) | Yes |
| Full-Body 3D Human Gait | **Ship, but low value** | CC BY 4.0 (record metadata) | Yes |
| Anderson Rohr free packs | **Unclear** | Custom | No |

### 100STYLE: ship

- Author's page, <https://www.ianxmason.com/100style/>: "This work is licensed under a Creative Commons Attribution 4.0 International License."
- Same page: "For creative or commercial work please credit in an appropriate way. E.g. "The 100STYLE Dataset - Ian Mason"."
- Zenodo record, <https://zenodo.org/records/8127870>: license `cc-by-4.0`, on the record that holds the BVH files, so the data itself is covered.
- CC BY allows retargeted and edited versions. The zip contains no license file, so keep a copy of the record.

### Microsoft Rocketbox: ship

- <https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/LICENSE.md>: "MIT License / Copyright (c) 2020 Microsoft / Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software".
- README: "The library of avatars is now released under MIT License." and "4/2022: Release of 417 animations compatible with the Microsoft Rocketbox Avatars (in Assets/Animations)".
- The animations were added to the same repository after the change to MIT, and no separate license for them was seen. The README sentence names avatars, not animations; we rely on the repository-wide license. An older Microsoft blog title says "for research and academic use"; the later MIT license replaces it.
- "Motion capture" is the mirror's description. Microsoft's README does not say how the clips were made.

### Quaternius Universal Animation Library 1 and 2: ship

- Pack pages, <https://quaternius.com/packs/universalanimationlibrary.html> and <https://quaternius.com/packs/universalanimationlibrary2.html>: "License CC0". The UAL 2 page adds: "Free to use in personal, educational and commercial projects. (CC0 License)".
- `License.txt` inside both zips: "CC0 1.0 Universal (CC0 1.0) Public Domain Dedication".
- **Watch out:** Quaternius now also has a stricter license (QAL) that bars redistributing assets on their own. Each kit states which one applies; these two say CC0. Keep the zips as proof.
- The free Standard files hold 45 and 42 clips (plus a T-pose each), not the advertised 120+ and 130+.
- Nothing says these are motion capture. Treat them as hand-made game loops.

### ACCAD, Ohio State University: ship

- <https://accad.osu.edu/research/motion-lab/system-data>: "Open Motion Project by ACCAD/The Ohio State University is licensed under a Creative Commons Attribution 3.0 Unported License."
- The sentence sits directly under the list of data downloads, so it covers the data.

### CMU: ship, with one check left

Our access: `https://mocap.cs.cmu.edu` failed (503 or no connection), as did http. The Wayback Machine has a 2026-12-07 copy, but it could not be reached from here. Common Crawl refused its index. **So this wording is second-hand.**

Version A, quoted the same way by two independent parties:

> This data is free for use in research projects. You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form.

- EntVista, which says it archived CMU's page on 2026-08-10: <https://huggingface.co/datasets/EntVista/metrixel-cmu-mocap-clean/blob/main/LICENSE.md>. It also quotes: "This dataset of motions is free for all uses."
- 4TU.ResearchData, under "CMU Notice": <https://data.4tu.nl/datasets/0448aab2-3332-449f-a8e2-d208cb58c7df>

Version B, older (2008 and 2010), quoted by the maker of the BVH conversion and included in our zip as `READMEFIRST.txt`:

> Use this data! This data is free for use in research and commercial projects worldwide.

He adds: "CMU places no restrictions on the use of the original dataset, and I (Bruce) place no additional restrictions on the use of this particular BVH conversion."

What this means for us:

- Retargeted clips inside the game are allowed by both versions. Follow version A, the stricter one.
- **Never sell or offer the clips as an animation pack**, even retargeted.
- Neither version says outright whether motion files may sit openly on a web server. We read it as part of the product. Baking clips into our own rig and format, instead of serving raw BVH, keeps us on the safer side.
- Requested credit: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."

Conflicts between mirrors. A mirror's label does not change CMU's terms, but do not take files from a source with stricter terms:

| Mirror | Its label | Use it? |
|---|---|---|
| archive.org `cmu-mocap-master` (ours) | Hahne's text above | Yes |
| 4TU FBX conversion | CC BY-NC 4.0 | No |
| AMASS-packaged CMU | "non-commercial scientific research" only (<https://amass.is.tue.mpg.de/license.html>) | No |
| `fleaven`, `ember-lab-berkeley` AMASS retargets on Hugging Face | CC BY 4.0, over AMASS | No |
| `AmmarkoV/MocapNET-CMUBVH-Dataset` | AFL 3.0 | No need |
| `ckinpdx/CMUMDB` | CC BY 4.0 | No need |

### Smaller CC BY sets: ship

- **CeTI-Locomotion**, <https://doi.org/10.6084/m9.figshare.26880076>: "The dataset is shared under the CC BY 4.0 License" (in `dataset_description.json`; full license text in the zip). 50 people aged 19 to 49. **Only 20 are 25 or older**, listed below.
- **CongreG8**, <https://zenodo.org/records/4537811>: license `cc-by-4.0`. Ages not stated in the files we read.
- **Environment-aware Motion Matching**, <https://zenodo.org/records/17220516>: license `cc-by-4.0`.
- **Full-Body 3D Human Gait**, <https://zenodo.org/records/12818935>: license `cc-by-4.0`. Average age 28.19 ± 7.77, so some people are under 25.

### Unclear: Anderson Rohr free packs

- <https://andersonrohr.gumroad.com/l/mocap_pack7>: "This pack can be used for free in both personal and commercial projects. Attribution is not required [...] You may not redistribute, resell, or repackage this pack as a standalone product."
- Use in a game is clearly allowed. It is not CC-style, and it is unclear whether openly served files count as redistribution. It also needs a store checkout, so nothing was downloaded.
- Worth asking the author: pack 7 lists `19_Seated_Conversation`, `21_Coffee_Conversation`, `15_Walk_And_Wave` and `16_Driving`. Only pack 7's page was read.

### Do not ship

| Set | Why |
|---|---|
| AMASS | Non-commercial research only |
| SFU Motion Capture Database | "cannot be used for commercial products or resale" |
| Virginia Tech Natural Motion | CC BY-NC 3.0 (a pity: it has cart pushing) |
| BEAT / BEAT2 | Project page says non-commercial (seen through search only) |
| GENEA 2023 dataset | Non-commercial. Its "submitted BVH" records say CC BY 4.0 but derive from that data |
| InterAct (HKU) | CC BY-NC-SA 4.0 (seen through search only) |
| Eyes Japan on Hugging Face | CC BY-NC 4.0 |
| Actors expressing emotions (PhysioNet) | Restricted license, needs a signed agreement |
| BONES-SEED | Gated; terms not readable without accepting them |
| LAFAN1, Bandai Namco, Mixamo | Already excluded by the brief |

Not settled: KIT motion database (no data license found), Berkeley MHAD (page returned nothing), HDM05 (refused), Inter-X (license not found). Do not use them without a fresh check.

## CMU frame rates

All 2,548 files declare `Frame Time: .0083333` (120 fps). We tested this with physics: a person in the air cannot fall much faster than 9.8 m/s². Known 120 fps takes gave 11 to 14 with our method.

| Subject | At 120 fps | At 60 fps | Conclusion |
|---|---|---|---|
| 75 | 38 to 51 | 9.4 to 12.8 | 60 fps |
| 77 and 139 | 38 to 41 | 9.4 to 10.1 | 60 fps |
| 106 and 141 | 42 to 62 | 10.5 to 15.4 | 60 fps |
| 143 | 30 to 60 | 7.5 to 15 | 60 fps |
| 88 | 47 to 58 | 12 to 14 | 60 fps |
| 74 (and its copy 84) | 38 on a kick | 9.6 | 60 fps |

- **Import subjects 74, 75, 77, 84, 88, 106, 139, 141 and 143 at 60 fps.**
- Subjects 33, 34, 42, 60, 61, 62, 79, 80, 87 and 89 are labeled 60 fps by a mirror's metadata. We found no jump to test in 79 and 80, which hold our smoking, phone and arguing clips. 60 fps looks right, but **check those by eye**.
- That same mirror (`codepawl/cmu-mocap-glb`) labels 139, 141, 143 and 106 as 120 fps. That is wrong, so its GLB files for those subjects run at double speed. It also splits subject 136 between two rates; stride timing suggests 120.
- Durations below use the corrected rates.

**Duplicates:** 368 of the 2,548 files are exact copies. 91 = 105, 77 = 139, 106 = 141, 78 = 102, 93 = 103, 83 = 122, 90 = 121, 85 = 117, 74 = 84, 63 = 64, 70 = 73 = 123. Casting both numbers adds no variety.

## Skeletons and quality

| Set | Joints | Rate | Fingers | Measured quality |
|---|---|---|---|---|
| 100STYLE | 23 | 60 | None | Very clean. Feet slide 1 to 4 cm/s in contact, no single-frame jumps in 45 takes checked |
| Rocketbox | 121 | 30 | Yes | 14 clips checked, smooth. Fingers move in most; one hand only in `m-trolley-idle` and `f-wave-01`, none in `f-hold-bag-talk`. Clips are in place, with no root travel |
| CMU (cgspeed BVH) | 31 | 120 or 60 | **No.** Finger joints exist but were never captured | Mixed. 2 to 12 cm/s typical; subject 104 walks 13 to 31, so foot locking is needed |
| ACCAD | 22 | 30, some 120 | None | Clean, typically 1 to 5 cm/s |
| UAL 1 / 2 | 53 / 65 | 30 | Yes | Loops, stylized |
| CeTI | 17 tracked points | about 100 | None | Positions plus joint angles in TSV, no BVH |
| CongreG8 | 21 per person | 120 per its description | None | FBX, several people per file. Header checked, motion not measured |
| EMM | 23 | 60 | None | Very clean, mostly under 1 cm/s |

- Frame 1 of every CMU file is an added T-pose. Drop it.
- 100STYLE takes begin and end in a T-pose. Trim them with `Frame_Cuts.csv`.
- Foot-slide figures come from a simple contact test. Use them to rank clips, not as absolute truth. Speeds are scaled to a 1.75 m person.
- Any CMU or 100STYLE clip needs hand poses from us. Rocketbox and UAL are good donors.

## Coverage

CMU names are `subject_take`, found at `data/SSS/SSS_TT.bvh` in the zip. RB = Rocketbox (`f-` female, `m-` male). 100S = 100STYLE.

### Walks

Fourteen distinct walks, all checked:

| # | Character | Best | Second choice | Note |
|---|---|---|---|---|
| 1 | Ordinary adult | 100S `Neutral_FW` (132 s) | ACCAD `Male1_B3_Walk` 6.1 s, `Female1_B03_Walk1` 7.7 s | ACCAD gives a real man and woman |
| 2 | Elderly, stooped | 100S `Old_FW` (267 s) | CMU 137_33 "Old Man Walk" 25.5 s | Both acted by younger adults, as far as we can tell |
| 3 | With a cane | 100S `WalkingStickLeft_FW`, `WalkingStickRight_FW` (145 s each) | none | |
| 4 | Limping | 100S `LimpLeft_FW` 158 s, `LimpRight_FW` 155 s | CMU 91_16 15.8 s, 139_19 16.7 s | |
| 5 | Heavy build | CMU 17_08 "muscular, heavyset person's walk" 51.5 s | 100S `Heavyset_FW` 124 s; CMU 137_42 18.2 s | None is a true obese gait |
| 6 | Sad | 100S `Depressed_FW` 161 s | CMU 91_13 24.7 s, 82_10 4.7 s | |
| 7 | Angry | 100S `Angry_FW` 82 s | CMU 17_01 52.5 s | |
| 8 | Cheerful | CMU 17_06 "whistle, walk jauntily" 51.7 s | 100S `Elated_FW` 87 s | 17_06 has 8 small jumps to clean |
| 9 | In a hurry | 100S `Rushed_FW` 60 s | CMU 91_17 12.7 s, 91_22 17.6 s | |
| 10 | Hands in pockets | 100S `HandsInPockets_FW` 123 s | 100S `ArmsFolded_FW` 131 s | |
| 11 | Swagger | 100S `Strutting_FW` 149 s | CMU 142_04 "Cool" 31.1 s, 104_44 9.1 s | |
| 12 | Drunk | CMU 137_16 12.8 s | 100S `Drunk_FW` 129 s; CMU 91_09 45 s | |
| 13 | Carrying a suitcase | CMU 70_01 (5.5 lb) 6.0 s, 70_13 (12.5 lb) 5.6 s, 70_09 (19.5 lb) 7.0 s | none | Real weights |
| 14 | Feminine, dressed up | CMU 137_24 "Graceful Lady Walk" 9.9 s | CMU 91_30 26.2 s, 137_38 16.8 s | Acted. Shoes unknown |

Also good: 100S `CrowdAvoidance_FW` 137 s, `Followed_FW` 91 s, `ArmsBehindBack_FW` 123 s; CMU 91_35 "TrafficWalk" 25.4 s, 91_18 "CarefulWalk LookingAround" 28 s. Backpack: CeTI `gaitNormalBackpack`.

### Everything else

| Need | Best | Second choice | License | Note |
|---|---|---|---|---|
| Start walking | ACCAD `Male1_B1_StandToWalk` 9.5 s, `Female1_B01_StandToWalk` 6.3 s | CMU 131_01 "Start Walk Stop" 8.3 s | CC BY / CMU | |
| Stop walking | ACCAD `Male1_B2_WalkToStand` 7.6 s, `Female1_B02_WalkToStand` 5.5 s | CMU 133_11 "Walk Stop Walk" 8.8 s, 82_14 7.6 s | CC BY / CMU | |
| Turn while walking | ACCAD `Male1_B9` to `B16`, `Female1_B09` to `B16` (45, 90, 135, 180 degrees, both sides) | CMU 69_20 to 69_33 | CC BY / CMU | Best-organized turn set found |
| Turn on the spot | CMU 69_16 9.4 s, 69_17 8.3 s | EMM `turn_in_place.bvh` | CMU / CC BY | 69_18, 69_19 are labeled as the other direction |
| Slope up | CMU 74_14 7.5 s, 74_16 8.2 s, 74_18 8.2 s (three grades) | CMU 36_xx uneven ground | CMU | **Uphill only.** 60 fps |
| Slope down | Nothing exists | Adapt a flat walk with foot IK | | |
| Stairs up and down | CMU 114_07 13.5 s, 114_08 13.4 s, 14_21 10.1 s | CMU 113_19 6.7 s, 83_34 (up only) 8.1 s | CMU | Only a few steps each. A long flight must be looped |
| Curbs | CMU 83_25 (up) 4.5 s, 83_09 (down) 3.8 s | CMU 111_31 18.7 s, 141_08 5.5 s | CMU | About 18 cm, close to a real curb |
| Jog | 100S `Neutral_FR` 77 s | CMU 143_42 8.9 s, 16_35 1.4 s | CC BY / CMU | `Neutral_FR` is slow, about 1.2 m/s average including turns |
| Run | ACCAD `Male1_C03_Run` 1.5 s, `Female1_C03_Run` 1.2 s | CMU 09_01 1.2 s, 143_01 1.7 s | CC BY / CMU | 4 to 5 m/s |
| Start or stop running | ACCAD `Male1_C01_StandToRun` 3.5 s, `Male1_C02_RunToStand` 3.3 s | CMU 143_03 4.0 s, 143_02 3.5 s, 16_08 2.0 s | CC BY / CMU | |
| Standing idle | RB `m-idle-neutral-01` to `09`, `f-idle-neutral-01` to `09` (8 to 51 s) | CMU 137_28 31 s, 100S `Neutral_ID` | MIT / CMU | 74 idles in all, with cough, yawn, scratch, look around |
| Waiting | RB `f-idle-waiting-01` 47.5 s, `m-idle-waiting-01` 47 s, `-02` 34 s | CMU 40_10 51.8 s, 40_11 50.2 s "wait for bus" | MIT / CMU | Period fit: RB `*-newspaper-*-idle` |
| Talking, standing | RB `*-gestic-talk-*`, 28 clips, 26 to 65 s (neutral, relaxed, nervous, sad, angry, excited) | CMU 18_08 + 19_08 pair 17.4 s; ACCAD `Female1_D3_ConversationGestures` 50.7 s | MIT / CMU / CC BY | RB has fingers |
| Talking, seated | UAL1 `Sitting_Talking_Loop` 2.9 s | CMU 86_15 59 s (hand motions while seated) | CC0 / CMU | **Thin.** Best result: RB standing talk on the upper body over an RB seated idle |
| Listening | RB `*-gestic-listen-*`, 42 clips, 2 to 36 s, including nods and head shakes | RB `*-idle-neutral-*` | MIT | |
| Seated idle | RB `*-sit-chair-*` 36 clips, `*-sit-table-*` 34 clips | CMU 13_04, 14_30 21.4 s (low stool) | MIT / CMU | |
| Sit down, stand up | CMU 143_18 12.5 s (60 fps), 113_15 7.9 s | UAL1 `Sitting_Enter` 1.3 s, `Sitting_Exit` 1.0 s; CMU 13_01 high stool 19.3 s | CMU / CC0 | CeTI `sts` is done as fast as possible, so not natural |
| Leaning on a rail | UAL2 `Idle_Rail_Loop`, `Idle_Rail_Call` 2.5 s | CMU 22_18, 22_19 hands on stool 4.5 s, 4.0 s | CC0 / CMU | |
| Leaning on a wall | Nothing exists | Pose by hand from an RB idle | | |
| Smoking | CMU 80_28 "drinking and smoking" 20.4 s (60 fps) | RB `m-drink-idle` 31.4 s as a base | CMU / MIT | The only smoking clip found. Hand goes to mouth; needs finger pose |
| Phone | RB `m-cell-phone-talk-01` 31.9 s, `m-cell-phone-listen-01` 37.6 s | CMU 79_36, 80_25 answering 8.6 s, 18.4 s; 79_37, 80_26 dialing 10.0 s, 20.6 s | MIT / CMU | **1974: pay phones and desk phones only.** Use the CMU clips for lifting and dialing. Skip texting and headphone clips |
| Hailing, waving | RB `m-wave-01` 2.9 s, `m-wave-02` 6.2 s, `f-wave-01` 5.6 s, `f-wave-02` 8.4 s | CMU 13_26 25.2 s, 14_24 30.9 s "direct traffic, wave"; 141_16 5.0 s | MIT / CMU | No clip is made for hailing a taxi; edit a raised-arm wave |
| Carrying a box | ACCAD `Male1_B20_WalkWithBox` 5.7 s, `Female1_B20` 4.3 s | CMU 111_36 12.2 s, 113_26 11.0 s; CeTI `gaitNormalBottleCrate` | CC BY / CMU | |
| Picking up, putting down | ACCAD `B19_WalkToPickUpBox`, `B21_PutDownBoxToWalk` | CMU 143_10 9.6 s, 137_27 9.7 s | CC BY / CMU | |
| Pushing a cart | Nothing suitable | UAL1 `Push_Loop` 2.7 s; RB `f-trolley-*`, `m-trolley-idle` (standing) | CC0 / MIT | CMU 81_05, 82_06 are bent nearly double. Try 100S `Neutral_FW` legs with arms fixed to the handle |
| Sweeping | CMU 143_28 10.7 s, 80_19 30.4 s | 100S `Sweep_FW` 161 s | CMU / CC BY | |
| Arguing | CMU 18_10 + 19_10 15.0 s, 18_11 + 19_11 15.9 s (two-person pairs) | CMU 80_48 19.2 s; RB `f-gestic-talk-angry-01` 32.8 s, `m-idle-angry-01` 28.4 s | CMU / MIT | Keep the pairs in sync |
| Punches | ACCAD `Male2_E1` to `E10` (jab, cross, hook, uppercut, left and right) 2.4 to 3.4 s | CMU 143_23 13.6 s, 144_20 18.9 s; UAL1 `Punch_Jab`, `Punch_Cross` | CC BY / CMU / CC0 | ACCAD looks trained; 143_23 is more ordinary |
| Blocks, dodges | ACCAD `Male2_E11` to `E22` 2.3 to 3.1 s | CMU 144_07 20.4 s, 144_26 27.9 s | CC BY / CMU | |
| Shoves | Nothing exists | CMU 18_03 + 19_03 pull and resist 4.9 s; 81_10 14.8 s | CMU | Author by hand |
| Taking a hit | UAL1 `Hit_Head` 0.4 s, `Hit_Chest` 0.3 s | UAL2 `Hit_Knockback` 0.8 s | CC0 | No captured reactions found |
| Falling | CMU 90_17 slip 5.0 s, 90_18 rug pull 3.3 s | CMU 90_16 on face 6.0 s; UAL1 `Death01` 2.4 s | CMU / CC0 | Stunt performer. 90_16 flips in mid-air |
| Stumbling | CMU 91_59 2.6 s | CMU 104_13 4.6 s; 22_12 bump into someone 2.5 s | CMU | |
| Getting up | CMU 140_08 from back 7.5 s, 140_01 face down 6.9 s | CMU 111_08 12.8 s, 139_16 10.9 s; ACCAD `A10_LieToCrouch` | CMU / CC BY | Rate of subject 140 not tested |

Extra period material in CMU subjects 79 and 80: sipping coffee, eating, driving, putting on a coat or hat, paying, laughing, crying, teaching (80_14, 28.9 s, a good talking clip). In subject 62: opening and closing an umbrella.

## 100STYLE styles for our city

One adult actor performed all 100 styles, so silhouettes differ less than a real crowd. Vary height, speed and arm offsets.

Every style has these eight takes, as `Style_TAKE.bvh`:

| Take | Content |
|---|---|
| FW, BW | Forward and backward walk, including curves |
| FR, BR | Forward and backward run |
| SW, SR | Sidestep walk and run |
| ID | Idle |
| TR1 | Transitions between the movements above |

Eight styles add a TR2 and two of them a TR3. That makes 810 real files; the archive lists 1,620 because half are macOS stubs in `__MACOSX`. Ignore those.

Seconds below are after trimming with `Frame_Cuts.csv`. 34 styles are worth keeping:

| Style | Use | FW s | FR s | ID s | TR1 s |
|---|---|---|---|---|---|
| Neutral | baseline adult | 119 | 64 | 15 | 108 |
| Old | stooped, very slow | 249 | 126 | 24 | 133 |
| WalkingStickLeft | cane in left hand (a broom handle was used) | 127 | 70 | 16 | 156 |
| WalkingStickRight | cane in right hand | 128 | 74 | 15 | 171 |
| LimpLeft | stiff left leg | 142 | 73 | 12 | 184 |
| LimpRight | stiff right leg | 141 | 76 | 13 | 128 |
| DragLeftLeg | strong disability gait, use rarely | 161 | 91 | 16 | 176 |
| DragRightLeg | same, right leg | 178 | 80 | 11 | 147 |
| Heavyset | "muscle man, tensed biceps"; big man, not an obese gait | 109 | 65 | 16 | 130 |
| Depressed | head bowed | 146 | 79 | 14 | 147 |
| Angry | fists closed, brisk | 64 | 43 | 13 | 112 |
| Elated | springy arms | 75 | 61 | 8 | 144 |
| Proud | straight back | 95 | 66 | 7 | 123 |
| Strutting | swagger, leaning slightly back | 132 | 78 | 11 | 172 |
| Rushed | late for work; shortest takes | 49 | 39 | 8 | 108 |
| Drunk | random stumbling; not a loop | 115 | 60 | 12 | 200 |
| Followed | checks behind; suits night streets | 80 | 54 | 13 | 146 |
| CrowdAvoidance | turns shoulders to pass people; suits sidewalks | 120 | 59 | 12 | 176 |
| HandsInPockets | key everyday style | 109 | 58 | 19 | 102 |
| ArmsFolded | cold or annoyed | 115 | 66 | 17 | 87 |
| ArmsBehindBack | older man strolling | 108 | 65 | 18 | 84 |
| ArmsBySide | reserved | 113 | 59 | 13 | 99 |
| BentForward | into wind, or carrying weight | 106 | 63 | 12 | 117 |
| LeanBack | big belly or heavy front load, use lightly | 131 | 70 | 11 | 105 |
| SwingShoulders | street swagger, blend at part weight | 121 | 63 | 23 | 149 |
| BigSteps | long strides, blend at part weight | 88 | 47 | 14 | 131 |
| SlideFeet | shuffling | 182 | 81 | 14 | 114 |
| Stiff | sore back, blend at part weight | 145 | 77 | 17 | 135 |
| Tiptoe | only a donor for heel height, not a real high-heel walk | 120 | 80 | 20 | 82 |
| Waving | waves at random while walking; hailing donor | 129 | 61 | 13 | 117 |
| Sweep | sweeps with a broom while moving; janitor or shopkeeper | 140 | 69 | 12 | 141 |
| StartStop | pauses after every step; crowd shuffle or line | 287 | 112 | 10 | 239 |
| OnPhoneLeft | ANACHRONISM as a walk in 1974; see phone row | 109 | 56 | 16 | 93 |
| OnPhoneRight | same | 120 | 59 | 17 | 108 |

Skipped as novelty, exercise or child-like: Aeroplane, Cat, Chicken, Dinosaur, FairySteps, Flapping, KarateChop, Kick, LawnMower, LeftHop, RightHop, Morris, Penguin, Quail, Roadrunner, Robot, Rocket, Skip, SpinClock, SpinAntiClock, Star, Superman, Swimming, Teapot, TwoFootJump, WhirlArms, WildArms, WildLegs, Zombie and similar. `Swat` and the `Shielded` styles assume a rifle or a shield.

## Adults only

- CMU, ACCAD, Rocketbox, 100STYLE and EMM pages that we could read do not list performer ages. Nothing we picked is labeled as a child performance.
- Skip CMU 137_17 to 137_20 (Gangly Teen), subject 120 (Mickey), and subjects 1 and 43 (playground).
- CeTI participants aged 25 or over: K0, K10, K18, K22, K29, K31, K32, K33, K36, K39, K44, K49, K50, K55, K61, K67, K74, K94, K99, K101. K101 is 49, the oldest.

## Files

Under `/tmp/claude-0/s/322619331450/scratchpad/mocap`:

| Path | Content |
|---|---|
| `100style/100STYLE.zip` | Full set, MD5 matches Zenodo |
| `cmu-bvh/cmu-mocap-master.zip` | 2,548 BVH files and index, from <https://archive.org/details/cmu-mocap-master> |
| `cmu-meta/metadata.jsonl` | Searchable CMU descriptions. Its rates are unreliable, see above |
| `accad/` | 3 performer packs (299 BVH) and 4 single clips |
| `rocketbox/skeleton/` | 326 GLB clips, skeleton only, from <https://huggingface.co/datasets/codepawl/rocketbox-motions-glb> (MIT) |
| `rocketbox-src/` | 6 original Microsoft FBX files; durations match the GLB versions |
| `quaternius/` | UAL 1 and 2 Standard zips, from OpenGameArt |
| `ceti/`, `congreg8/`, `gait3d/`, `emm/` | The smaller CC BY sets |

The `rocketbox` mirror has 326 of Microsoft's 417 animations. The missing 91 may include walking clips; we could not list the original folder.

Hosts that did not work from here: `mocap.cs.cmu.edu`, `web.archive.org`, `github.com` and its API, `itch.io`, `osf.io`, Common Crawl's index, `resources.mpi-inf.mpg.de`. `raw.githubusercontent.com`, Hugging Face, Zenodo, figshare, archive.org and OpenGameArt worked.

## Credits text

> Motion data: "The 100STYLE Dataset - Ian Mason" (CC BY 4.0). Open Motion Project by ACCAD/The Ohio State University (CC BY 3.0). Microsoft Rocketbox, Copyright (c) 2020 Microsoft (MIT License). Universal Animation Library by Quaternius (CC0). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. All motions were edited and retargeted.

Add CeTI-Locomotion, CongreG8 and Environment-aware Motion Matching (all CC BY 4.0) if we use them. Link each license, and include the full MIT text.
