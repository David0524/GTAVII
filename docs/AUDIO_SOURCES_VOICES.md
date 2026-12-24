# Voice files: provenance, one row per line

> A second set of every line, rendered with **Kokoro-82M** (Apache-2.0 weights; stock voices only, no cloning), ships in `public/audio/voice_kokoro/` behind `?voice=kokoro` until approved. Model hash, licence, training-data note, cast and settings: `docs/AUDIO_SOURCES_VOICES_KOKORO.md` and docs/licenses/ASSETS.md.

Every file in `public/audio/voice/` is rendered by `tools/audio/voices.ts` from the narrative team's text (`content/` on `claude/sharp-maxwell-jnb6hr`) with **eSpeak NG 1.51** (formant synthesis, no recorded voice; the program is GPL-3 but its audio output carries no licence obligation). Licence of the files: the project's own. Edits: silence trim, 90 Hz high-pass, loudness normalised to −20 LUFS, encoded with ffmpeg (Opus 16 kb/s VBR `.webm`; AAC-LC 20 kb/s at 16 kHz `.m4a`). Last render: 2026-12-24. Generated; do not edit by hand.

Totals: 9349 lines in 49 banks (`public/audio/voice/<bank>.{webm,m4a}`), 357.7 min, Opus 44.7 MB, AAC 78.5 MB.

| Key | Bank | Speaker | Emotion | eSpeak voice | Seconds |
|---|---|---|---|---|---|
| 1de46a716fb26d6c | scenes.7-6036dec4 | char.albertine_cho | fond | wasm en-us+f1 p56 s153 ~soft | 6.52 |
| 9173ec672c900cc2 | scenes.7-6036dec4 | char.albertine_cho | whisper | wasm en-us+f1 p56 s153 ~whisper | 1.06 |
| 990c1b6b8724e606 | scenes.7-6036dec4 | char.albertine_cho | steady | wasm en-us+f1 p56 s153 ~dry | 3.25 |
| 994d9f81da04283a | scenes.7-6036dec4 | char.albertine_cho | soft | wasm en-us+f1 p56 s153 | 5.82 |
| aec3d767e45cb202 | scenes.7-6036dec4 | char.albertine_cho | steady | wasm en-us+f1 p56 s153 ~dry | 2.45 |
| db7cbe7feef268a8 | scenes.7-6036dec4 | char.albertine_cho | certain | wasm en-us+f1 p56 s153 ~dry | 5.16 |
| de9a239935263460 | scenes.7-6036dec4 | char.albertine_cho | proud | wasm en-us+f1 p56 s153 | 3.92 |
| 07a9f0ddf63935bc | mission.2-6d1464a5 | char.anna_moretti | loud | wasm en-us+klatt2 p61 s162 ~angry | 5.70 |
| 1130b67f1af4a71a | mission.2-6d1464a5 | char.anna_moretti | angry | wasm en-us+klatt2 p61 s162 | 5.36 |
| 1ae5dc5c5aa5811b | scenes.5-fb9c26c1 | char.anna_moretti | loud | wasm en-us+klatt2 p61 s162 ~angry | 4.65 |
| 27483f9f396c7a7c | scenes.5-fb9c26c1 | char.anna_moretti | proud | wasm en-us+klatt2 p61 s162 | 5.23 |
| 2f3260bc95699293 | mission.2-6d1464a5 | char.anna_moretti | urgent | wasm en-us+klatt2 p61 s162 | 5.05 |
| 3dbbdd562947190d | mission.7-6aa4adab | char.anna_moretti | loud | wasm en-us+klatt2 p61 s162 ~angry | 4.00 |
| 526090089164b3d1 | mission.2-6d1464a5 | char.anna_moretti | cold | wasm en-us+klatt2 p61 s162 | 4.04 |
| 5a84dce47c6c346b | misc.1-d84ec30a | char.anna_moretti | unimpressed | wasm en-us+klatt2 p61 s162 | 3.04 |
| 60cf8fe05d6c9117 | misc.1-d84ec30a | char.anna_moretti | brisk | wasm en-us+klatt2 p61 s162 | 2.70 |
| 6f34459d4bdff054 | misc.1-d84ec30a | char.anna_moretti | brisk | wasm en-us+klatt2 p61 s162 | 2.92 |
| ab8abe943b1cc899 | misc.1-d84ec30a | char.anna_moretti | stern | wasm en-us+klatt2 p61 s162 ~cold | 3.97 |
| b9e1288cce1c6a65 | scenes.5-fb9c26c1 | char.anna_moretti | tired | wasm en-us+klatt2 p61 s162 | 6.43 |
| bc6bdf4142f6f5fe | mission.2-6d1464a5 | char.anna_moretti | angry | wasm en-us+klatt2 p61 s162 | 5.51 |
| c26fd81a02e96381 | scenes.0-d32e4d77 | char.anna_moretti | loud | wasm en-us+klatt2 p61 s162 ~angry | 4.04 |
| dbac710b4120cff0 | mission.2-6d1464a5 | char.anna_moretti | low | wasm en-us+klatt2 p61 s162 | 4.84 |
| ea17496aa88a518f | mission.2-6d1464a5 | char.anna_moretti | surprised | wasm en-us+klatt2 p61 s162 ~startled | 3.69 |
| f0adba21f31fcdd2 | scenes.5-fb9c26c1 | char.anna_moretti | grudging | wasm en-us+klatt2 p61 s162 ~dry | 6.13 |
| 00b13aad6aa63054 | mission.1-0a8f20e0 | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 6.11 |
| 0614ac18303ee559 | mission.0-fd8443ae | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 6.15 |
| 29c6a8862f9ef7cd | mission.1-0a8f20e0 | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 6.40 |
| 2ab61aa4777a8ff3 | mission.6-3a7aec81 | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 5.65 |
| 3bf64fbad52a885d | mission.5-8fc8b10f | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 4.14 |
| 405b27dfe0a9cb0e | mission.6-3a7aec81 | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 4.59 |
| 4064a37228f921dd | mission.1-0a8f20e0 | char.augie_lomax | warning | wasm en-us+m6 p30 s153 ~urgent | 4.47 |
| 4f36cb2fb8f95252 | mission.0-fd8443ae | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 5.15 |
| 5941edd2e56d5e2f | mission.1-0a8f20e0 | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 5.57 |
| 7d7bbeab207037ac | mission.6-3a7aec81 | char.augie_lomax | bitter | wasm en-us+m6 p30 s153 ~sad | 6.13 |
| 84867d02c326ca0f | mission.6-3a7aec81 | char.augie_lomax | stunned | wasm en-us+m6 p30 s153 ~startled | 4.08 |
| 9a28c9ca954ac029 | mission.6-3a7aec81 | char.augie_lomax | tired | wasm en-us+m6 p30 s153 | 6.95 |
| fa4259a950786c4c | mission.4-1a3e2fd0 | char.augie_lomax | gruff | wasm en-us+m6 p30 s153 | 5.53 |
| 3574054b41c1f106 | scenes.5-fb9c26c1 | char.augustus_kitt | rasping | wasm en-us+m1 p30 s152 ~gruff | 5.22 |
| 3dfc701b53ac5b92 | scenes.5-fb9c26c1 | char.augustus_kitt | rasping | wasm en-us+m1 p30 s152 ~gruff | 5.54 |
| 6a8a493a761adb3d | misc.1-d84ec30a | char.augustus_kitt | dry | wasm en-us+m1 p30 s152 | 3.75 |
| 975cd3d9643bbb04 | scenes.5-fb9c26c1 | char.augustus_kitt | wry | wasm en-us+m1 p30 s152 | 4.31 |
| 4f6c74cb6e5b9918 | scenes.6-3923a7e7 | char.axel_lindgren | dry | wasm en-us+m3 p27 s146 | 5.63 |
| 98933c023feac9cd | scenes.6-3923a7e7 | char.axel_lindgren | dry | wasm en-us+m3 p27 s146 | 5.69 |
| e1cd387909d8250a | scenes.6-3923a7e7 | char.axel_lindgren | tender | wasm en-us+m3 p27 s146 ~soft | 5.72 |
| 0778b0e64a4d37bd | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 4.72 |
| 0a0de2e5f56eba34 | mission.5-8fc8b10f | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 3.57 |
| 22529a9008c37f15 | mission.5-8fc8b10f | char.bernard_ostrow | grave | wasm en-us+m6 p31 s151 | 6.46 |
| 2493c3b32e29a5a4 | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 4.57 |
| 30e111ccab1088a7 | mission.5-8fc8b10f | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 6.05 |
| 41a8826a8574db1d | mission.5-8fc8b10f | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 4.65 |
| 45360516502cb513 | scenes.0-d32e4d77 | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 5.64 |
| 4aa83f71d237c422 | mission.7-6aa4adab | char.bernard_ostrow | grave | wasm en-us+m6 p31 s151 | 3.28 |
| 4b178aa300aabbf0 | mission.0-fd8443ae | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 5.05 |
| 51f7bbcc2e0ce7c3 | mission.7-6aa4adab | char.bernard_ostrow | quiet | wasm en-us+m6 p31 s151 | 2.63 |
| 5737ae05160e3118 | mission.1-0a8f20e0 | char.bernard_ostrow | wry | wasm en-us+m6 p31 s151 | 4.20 |
| 625fb667e6921e14 | mission.1-0a8f20e0 | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 6.34 |
| 68b0f63d122a2ea0 | mission.0-fd8443ae | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 6.12 |
| 7294dcf95ccfcc50 | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 3.56 |
| 78acdb3aff2ec375 | mission.5-8fc8b10f | char.bernard_ostrow | grave | wasm en-us+m6 p31 s151 | 6.72 |
| 934786d9a69efc7a | mission.0-fd8443ae | char.bernard_ostrow | wry | wasm en-us+m6 p31 s151 | 5.99 |
| 9794620df44512da | mission.7-6aa4adab | char.bernard_ostrow | grave | wasm en-us+m6 p31 s151 | 5.58 |
| af1c58daa9db5d2d | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 4.62 |
| b25ec771da1790f2 | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 4.22 |
| b572cae74ecb9efa | mission.0-fd8443ae | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 5.02 |
| b59774f8ee7a094d | mission.5-8fc8b10f | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 5.80 |
| bd49b41702cd3418 | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 5.81 |
| d8edf02ffe506814 | mission.5-8fc8b10f | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 4.35 |
| e6f6ab3433861d43 | mission.1-0a8f20e0 | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 5.27 |
| ec34da2760b01c1e | mission.0-fd8443ae | char.bernard_ostrow | grave | wasm en-us+m6 p31 s151 | 6.62 |
| f09fd38cf2958b2d | mission.1-0a8f20e0 | char.bernard_ostrow | grave | wasm en-us+m6 p31 s151 | 3.94 |
| f3ea9274f6703b97 | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 4.67 |
| f501da11c80fc17a | mission.5-8fc8b10f | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 6.32 |
| fdd52dc634def1fb | mission.7-6aa4adab | char.bernard_ostrow | precise | wasm en-us+m6 p31 s151 ~crisp | 6.16 |
| fe9626c013da10cd | mission.7-6aa4adab | char.bernard_ostrow | dry | wasm en-us+m6 p31 s151 | 4.48 |
| 05ded847e14f4b5c | scenes.7-6036dec4 | char.bondsman_rizzo | gruff | wasm en-us+m3 p39 s166 | 5.31 |
| 555981f8ead89337 | scenes.7-6036dec4 | char.bondsman_rizzo | gruff | wasm en-us+m3 p39 s166 | 6.05 |
| 6a5839908cf023ef | scenes.7-6036dec4 | char.bondsman_rizzo | gruff | wasm en-us+m3 p39 s166 | 2.67 |
| 825218a1b583bb9e | scenes.7-6036dec4 | char.bondsman_rizzo | dry | wasm en-us+m3 p39 s166 | 6.19 |
| 84802087103fbd44 | misc.1-d84ec30a | char.bondsman_rizzo | weary | wasm en-us+m3 p39 s166 | 3.77 |
| 01f17d346e06631d | mission.0-fd8443ae | char.carl_mayhew | nostalgic | wasm en-us+m4 p38 s165 ~sad | 5.66 |
| 0bdd1e17ccf58fae | mission.3-89c7fef7 | char.carl_mayhew | cold | wasm en-us+m4 p38 s165 | 4.77 |
| 17c26c3a4ce2b5d1 | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 5.57 |
| 185a6c85170428b4 | mission.6-3a7aec81 | char.carl_mayhew | hollow | wasm en-us+m4 p38 s165 ~sad | 7.22 |
| 1b6e38b095eb8b2b | mission.2-6d1464a5 | char.carl_mayhew | shaken | wasm en-us+m4 p38 s165 ~worried | 4.55 |
| 20413e98b456d191 | mission.0-fd8443ae | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 3.84 |
| 28654f1b1fcc4eda | mission.2-6d1464a5 | char.carl_mayhew | suspicious | wasm en-us+m4 p38 s165 ~worried | 4.00 |
| 2a8d9b77da1f1e28 | mission.6-3a7aec81 | char.carl_mayhew | weeping | wasm en-us+m4 p38 s165 ~sad | 4.32 |
| 2bbd97b9f041c50e | mission.2-6d1464a5 | char.carl_mayhew | pleased | wasm en-us+m4 p38 s165 ~warm | 5.89 |
| 3203f5da326f1357 | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 4.78 |
| 3561e1b2fa3317eb | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 4.72 |
| 3c9f7c58c415b86f | mission.6-3a7aec81 | char.carl_mayhew | hollow | wasm en-us+m4 p38 s165 ~sad | 3.93 |
| 3e5d4bc58ce43646 | mission.1-0a8f20e0 | char.carl_mayhew | shaken | wasm en-us+m4 p38 s165 ~worried | 3.75 |
| 4f4738774e7913ba | mission.0-fd8443ae | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 5.26 |
| 50bbd2287d42b617 | mission.0-fd8443ae | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 5.42 |
| 5dcd669462d37447 | mission.0-fd8443ae | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 2.80 |
| 640175ca66b5001f | mission.2-6d1464a5 | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 6.63 |
| 64107905780943c2 | mission.5-8fc8b10f | char.carl_mayhew | frightened | wasm en-us+m4 p38 s165 ~worried | 5.44 |
| 69c3dec1791c64d8 | mission.0-fd8443ae | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 5.86 |
| 7381d3dfd678280a | mission.1-0a8f20e0 | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 4.91 |
| 75a0554928fdbc88 | mission.3-89c7fef7 | char.carl_mayhew | low | wasm en-us+m4 p38 s165 | 5.23 |
| 790fbab5962284f8 | mission.5-8fc8b10f | char.carl_mayhew | panicked | wasm en-us+m4 p38 s165 | 4.30 |
| 7d111c5cc6fc1ead | mission.1-0a8f20e0 | char.carl_mayhew | relieved | wasm en-us+m4 p38 s165 ~warm | 6.78 |
| 80d64516c01f4965 | mission.0-fd8443ae | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 6.64 |
| 8219052fd9e71d58 | mission.6-3a7aec81 | char.carl_mayhew | breaking | wasm en-us+m4 p38 s165 ~sad | 7.13 |
| 8797969cdfa18891 | mission.1-0a8f20e0 | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 beat0,1 | 2.75 |
| 880fa4b093bece45 | mission.2-6d1464a5 | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 5.32 |
| 896e8ef2cefd8dbf | mission.0-fd8443ae | char.carl_mayhew | uneasy | wasm en-us+m4 p38 s165 ~worried | 3.18 |
| 8a1a0af20c308109 | mission.2-6d1464a5 | char.carl_mayhew | cold | wasm en-us+m4 p38 s165 | 5.30 |
| 954780f2b60c0ddd | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 4.09 |
| 9be24f62569d5b3d | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 5.79 |
| 9d6edbb519f99090 | mission.6-3a7aec81 | char.carl_mayhew | hollow | wasm en-us+m4 p38 s165 ~sad | 4.70 |
| 9dced174b3a49187 | mission.0-fd8443ae | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 4.08 |
| a2c158c6bc175f15 | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 5.02 |
| a2cb58b026baca1d | mission.0-fd8443ae | char.carl_mayhew | nostalgic | wasm en-us+m4 p38 s165 ~sad | 5.66 |
| a7c35f74ade6d28b | mission.3-89c7fef7 | char.carl_mayhew | evasive | wasm en-us+m4 p38 s165 ~quiet | 4.94 |
| b0058a658086e9fa | mission.2-6d1464a5 | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 5.04 |
| b0da5355551a1a88 | mission.5-8fc8b10f | char.carl_mayhew | panicked | wasm en-us+m4 p38 s165 | 3.62 |
| b340f17f1e9e119a | mission.3-89c7fef7 | char.carl_mayhew | shaken | wasm en-us+m4 p38 s165 ~worried | 3.16 |
| b5b43638db02a355 | mission.3-89c7fef7 | char.carl_mayhew | forced | wasm en-us+m4 p38 s165 ~dry | 5.57 |
| b6abd8dd44910f60 | mission.2-6d1464a5 | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 6.48 |
| bc442db0222c3721 | mission.3-89c7fef7 | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 6.13 |
| c0644f6164c16280 | mission.5-8fc8b10f | char.carl_mayhew | panicked | wasm en-us+m4 p38 s165 | 3.81 |
| c16efb1179701a44 | mission.1-0a8f20e0 | char.carl_mayhew | low | wasm en-us+m4 p38 s165 | 5.81 |
| c4e34344202d0237 | mission.2-6d1464a5 | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 4.68 |
| c9abe2911ef30dde | mission.2-6d1464a5 | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 7.20 |
| ca499f5dfe7bd6ac | mission.0-fd8443ae | char.carl_mayhew | wry | wasm en-us+m4 p38 s165 | 3.90 |
| cf89cbfe86354871 | mission.0-fd8443ae | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 5.23 |
| d2c2ba073e94a784 | mission.3-89c7fef7 | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 5.38 |
| da9f5d96964be6b7 | mission.0-fd8443ae | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 3.81 |
| e953d4dd30c3d2a6 | mission.0-fd8443ae | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 5.10 |
| f0bc0c95d78c4ee0 | mission.2-6d1464a5 | char.carl_mayhew | suspicious | wasm en-us+m4 p38 s165 ~worried | 4.75 |
| f2452166f7a38dbf | mission.0-fd8443ae | char.carl_mayhew | serious | wasm en-us+m4 p38 s165 | 5.43 |
| f4c6eafe36faffa5 | mission.0-fd8443ae | char.carl_mayhew | warm | wasm en-us+m4 p38 s165 | 5.27 |
| faee8f135ecc5732 | mission.6-3a7aec81 | char.carl_mayhew | hollow | wasm en-us+m4 p38 s165 ~sad | 7.68 |
| 07ee9eb95815ff86 | mission.7-6aa4adab | char.carmen_arce | proud | wasm en-us+f3 p51 s148 | 5.72 |
| 0b12a53b83a06cc0 | mission.0-fd8443ae | char.carmen_arce | dry | wasm en-us+f3 p51 s148 | 4.39 |
| 29e0a51a1571fe51 | mission.0-fd8443ae | char.carmen_arce | warm | wasm en-us+f3 p51 s148 | 5.24 |
| 2d77829b9ba80566 | mission.1-0a8f20e0 | char.carmen_arce | quiet | wasm en-us+f3 p51 s148 | 3.74 |
| 2e76b1bb18e86e6c | mission.1-0a8f20e0 | char.carmen_arce | sad | wasm en-us+f3 p51 s148 | 6.38 |
| 37b9b0b8a3ce3f11 | mission.1-0a8f20e0 | char.carmen_arce | warm | wasm en-us+f3 p51 s148 +es runs | 5.47 |
| 3aeb58498886ccce | mission.4-1a3e2fd0 | char.carmen_arce | gentle | wasm en-us+f3 p51 s148 +es runs ~soft | 7.03 |
| 46a3c2cf4e71e4dc | scenes.0-d32e4d77 | char.carmen_arce | scolding | wasm en-us+f3 p51 s148 +es runs ~annoyed | 4.59 |
| 49d137e933af5f86 | mission.0-fd8443ae | char.carmen_arce | scolding | wasm en-us+f3 p51 s148 +es runs ~annoyed | 5.04 |
| 51bad59445f8a0f1 | mission.7-6aa4adab | char.carmen_arce | proud | wasm en-us+f3 p51 s148 +es runs | 5.19 |
| 5ce737da46d795b3 | scenes.0-d32e4d77 | char.carmen_arce | warm | wasm en-us+f3 p51 s148 | 3.28 |
| 7119036d5655ab76 | mission.1-0a8f20e0 | char.carmen_arce | triumphant | wasm en-us+f3 p51 s148 ~cheerful | 5.47 |
| 81d9b7dc38b8cc63 | mission.1-0a8f20e0 | char.carmen_arce | firm | wasm en-us+f3 p51 s148 ~serious | 4.49 |
| 84e6ccfbfd7bfdea | mission.1-0a8f20e0 | char.carmen_arce | alarmed | wasm en-us+f3 p51 s148 +es runs | 4.14 |
| a01cdfa458c3dbab | mission.1-0a8f20e0 | char.carmen_arce | probing | wasm en-us+f3 p51 s148 ~dry | 4.48 |
| b60c89d82c79948f | mission.7-6aa4adab | char.carmen_arce | warm | wasm en-us+f3 p51 s148 +es runs | 4.84 |
| b9424f2a09b73f17 | mission.1-0a8f20e0 | char.carmen_arce | proud | wasm en-us+f3 p51 s148 | 4.63 |
| c62e4eb07b33c6f9 | mission.0-fd8443ae | char.carmen_arce | probing | wasm en-us+f3 p51 s148 ~dry | 3.70 |
| e4e4fb362db50591 | mission.1-0a8f20e0 | char.carmen_arce | bright | wasm en-us+f3 p51 s148 ~cheerful | 5.92 |
| 05b04a730c5f23f8 | scenes.6-3923a7e7 | char.claudette_bijou | pleased | wasm en-us+f1 p68 s174 ~warm | 4.14 |
| 2172844b8ffafc4a | scenes.6-3923a7e7 | char.claudette_bijou | gentle | wasm en-us+f1 p68 s174 ~soft | 5.72 |
| 25ba5dd3ba54e152 | tails.0-87e48ebf | char.claudette_bijou | steady | wasm en-us+f1 p68 s174 ~dry | 4.86 |
| 2ae8a4c035264c0f | scenes.6-3923a7e7 | char.claudette_bijou | firm | wasm en-us+f1 p68 s174 ~serious | 4.38 |
| 650c1e1c70cb64af | scenes.0-d32e4d77 | char.claudette_bijou | formal | wasm en-us+f1 p68 s174 | 4.90 |
| 7189526825ae14d7 | mission.7-6aa4adab | char.claudette_bijou | firm | wasm en-us+f1 p68 s174 ~serious | 4.55 |
| 7a9f7b566d4c4d41 | mission.1-0a8f20e0 | char.claudette_bijou | formal | wasm en-us+f1 p68 s174 | 4.67 |
| 7b3226df142f9a5a | mission.7-6aa4adab | char.claudette_bijou | formal | wasm en-us+f1 p68 s174 | 4.45 |
| 86d6ab2cdedb6443 | scenes.6-3923a7e7 | char.claudette_bijou | gentle | wasm en-us+f1 p68 s174 ~soft | 5.26 |
| a26d40615e01223c | mission.1-0a8f20e0 | char.claudette_bijou | formal | wasm en-us+f1 p68 s174 | 3.42 |
| d8cef926384b062b | misc.1-d84ec30a | char.claudette_bijou | dry | wasm en-us+f1 p68 s174 | 2.81 |
| dd25e56756cf8538 | mission.6-3a7aec81 | char.claudette_bijou | radio | wasm en-us+f1 p68 s174 +dir | 4.78 |
| e15ad6187ca571ef | scenes.6-3923a7e7 | char.claudette_bijou | bright | wasm en-us+f1 p68 s174 ~cheerful | 3.87 |
| e359b7dd2cd58e10 | misc.1-d84ec30a | char.claudette_bijou | patient | wasm en-us+f1 p68 s174 ~soft | 3.41 |
| ece80db4278cb94b | mission.1-0a8f20e0 | char.claudette_bijou | formal | wasm en-us+f1 p68 s174 | 3.84 |
| 2b45546cc7ed9a41 | scenes.6-3923a7e7 | char.cornelius_ames | moved | wasm en-us+m1 p31 s151 ~sad | 7.10 |
| 2b55c70451afa501 | scenes.6-3923a7e7 | char.cornelius_ames | dry | wasm en-us+m1 p31 s151 | 5.24 |
| 35e42c2229b6c773 | scenes.6-3923a7e7 | char.cornelius_ames | warm | wasm en-us+m1 p31 s151 | 6.26 |
| 676942abccc156d2 | scenes.6-3923a7e7 | char.cornelius_ames | courtly | wasm en-us+m1 p31 s151 ~formal | 6.27 |
| 99f96f5db545b28e | scenes.6-3923a7e7 | char.cornelius_ames | low | wasm en-us+m1 p31 s151 | 5.93 |
| 007b91fe01d14487 | route.0-2c974b6c | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 1.50 |
| 00b67b847680ed6d | barks.16-8a60d302 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 +dir | 3.19 |
| 00bb261cbb3f2195 | scenes.6-3923a7e7 | char.delphine_moore | low | wasm en-us+f4 p66 s172 | 1.10 |
| 00ec9ec7d44002d6 | tails.0-87e48ebf | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 3.99 |
| 010656fd159bfbb2 | misc.1-d84ec30a | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 3.26 |
| 025e028797650b56 | misc.1-d84ec30a | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.41 |
| 02b5d15fb406f6de | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| 032e9b5188262ce6 | misc.1-d84ec30a | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 2.60 |
| 03d95db93f3d79b8 | misc.2-01910257 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 2.81 |
| 0450200dc51a2124 | tails.0-87e48ebf | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 1.20 |
| 0528368b8efbdce0 | misc.2-01910257 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.77 |
| 07a30bc35e8d96ea | mission.2-6d1464a5 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 0.80 |
| 089a41bbc47f6ec8 | misc.0-e38f8267 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 3.30 |
| 0b2e90108829e17f | misc.2-01910257 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.81 |
| 0b45c4dea29e4163 | misc.2-01910257 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 1.94 |
| 0bb27c7459f59549 | mission.4-1a3e2fd0 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 3.44 |
| 0cce2033a57ace4e | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| 0cd3a61bbf1c7600 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| 0fb0d147484200bc | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 1121cf6cdfae0029 | misc.1-d84ec30a | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.60 |
| 11c5169f9075da1c | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| 11f4cbf3ff476394 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 11f6fb8b2a488820 | barks.16-8a60d302 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 +dir | 3.20 |
| 12857e3a00670acf | misc.0-e38f8267 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 4.27 |
| 1395f8d1f894dbce | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| 1544a65db5ca8a0c | mission.5-8fc8b10f | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 2.44 |
| 166be748e2bbe309 | scenes.6-3923a7e7 | char.delphine_moore | tight | wasm en-us+f4 p66 s172 | 2.97 |
| 176e904f69756f3c | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.79 |
| 17a17a5d0e89f98a | mission.6-3a7aec81 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.41 |
| 17edaff1c08a3fe8 | mission.2-6d1464a5 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 3.96 |
| 194a398c7ee8f493 | mission.4-1a3e2fd0 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.12 |
| 1968568ece3f7c7b | misc.0-e38f8267 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.69 |
| 1ac561df074ee79a | misc.1-d84ec30a | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 2.97 |
| 1c0ecc735a72f718 | mission.4-1a3e2fd0 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 1.78 |
| 1ca35849d5aa0e70 | misc.2-01910257 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 2.23 |
| 1d51d021de604ce8 | scenes.5-fb9c26c1 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 4.02 |
| 1d8642e8c61d602d | tails.0-87e48ebf | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 4.61 |
| 1d9b0f5b9a746732 | tails.0-87e48ebf | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 5.41 |
| 1dbbd1e251190a8b | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| 1dbf53237581c55a | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.90 |
| 1f266e6386354b1e | mission.5-8fc8b10f | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 6.74 |
| 20578e3388e6ce18 | mission.4-1a3e2fd0 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 6.18 |
| 22d2389e82421815 | mission.6-3a7aec81 | char.delphine_moore | radio | wasm en-us+f4 p66 s172 +dir | 5.21 |
| 23eaa9cd0257f8e8 | misc.2-01910257 | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.03 |
| 246304c5765bf668 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 25e71cbf3cc4db1c | mission.2-6d1464a5 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.45 |
| 2602b77dfc901406 | barks.16-8a60d302 | char.delphine_moore | miserable | wasm en-us+f4 p66 s172 ~sad +dir | 5.41 |
| 27ec957b182569b0 | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.77 |
| 2836f2003d655237 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.00 |
| 28c5b667ccd1cb92 | mission.4-1a3e2fd0 | char.delphine_moore | bright | wasm en-us+f4 p66 s172 ~cheerful | 4.71 |
| 2938b30b443681e6 | scenes.5-fb9c26c1 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.53 |
| 2991ec48d8285545 | mission.1-0a8f20e0 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 3.57 |
| 29fec0e7d8175a38 | misc.1-d84ec30a | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 2.91 |
| 2a3ce66e5242b69b | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 2f38b3f1b3bff4c6 | tails.0-87e48ebf | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.52 |
| 2fb84f814e4c2e10 | misc.1-d84ec30a | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.50 |
| 30a983e8b7c7b329 | mission.2-6d1464a5 | char.delphine_moore | low | wasm en-us+f4 p66 s172 | 6.08 |
| 31046d928fc1b74f | mission.7-6aa4adab | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 4.94 |
| 31899ebd39238b30 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.93 |
| 32eb4ad10f4a6262 | mission.6-3a7aec81 | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 2.95 |
| 339d243d90ba8336 | mission.4-1a3e2fd0 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.88 |
| 33e98e22403d1d89 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.60 |
| 35186742dcd8d3f1 | misc.0-e38f8267 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 3.77 |
| 39fe742a6949c093 | mission.2-6d1464a5 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 3.29 |
| 3b3005f4cbaf2da7 | mission.3-89c7fef7 | char.delphine_moore | gentle | wasm en-us+f4 p66 s172 ~soft | 6.04 |
| 3cb0139d1392326e | mission.1-0a8f20e0 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 5.61 |
| 3e6a78f3d977102c | mission.7-6aa4adab | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.82 |
| 4597cfa8191c46bf | mission.2-6d1464a5 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.37 |
| 46faf20fd7129ecc | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| 485028b63d2b560d | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.69 |
| 4889023323cbddf6 | mission.2-6d1464a5 | char.delphine_moore | noticing | wasm en-us+f4 p66 s172 ~dry | 4.23 |
| 48913d868cfb89eb | misc.0-e38f8267 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 3.03 |
| 48f9bc85aab3f994 | misc.2-01910257 | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 2.08 |
| 4a01bdaa3bfb5d0b | tails.0-87e48ebf | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 4.02 |
| 4a1b1b2058d974a7 | mission.2-6d1464a5 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.16 |
| 4a742f7ca7034bd5 | misc.1-d84ec30a | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 2.96 |
| 4b0bf44c990fd087 | misc.2-01910257 | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 1.80 |
| 4c4be2a7d8213dc6 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.79 |
| 4cb8f136d823c575 | mission.2-6d1464a5 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 3.85 |
| 4e0a1980fd06f8f9 | barks.16-8a60d302 | char.delphine_moore | tired | wasm en-us+f4 p66 s172 +dir | 4.44 |
| 4f38e1a914bef8a2 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| 4fcedbdf866d4bba | scenes.7-6036dec4 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 4.20 |
| 5019465d66e6e264 | tails.0-87e48ebf | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 4.67 |
| 519cebf9941153c8 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.00 |
| 51a766de3b7d9141 | misc.2-01910257 | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 3.61 |
| 51f4988a43e670f9 | mission.6-3a7aec81 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.97 |
| 520abdcd57e16a6a | scenes.0-d32e4d77 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.15 |
| 52451bc588c474fe | scenes.0-d32e4d77 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 2.26 |
| 532bc85a95ab3695 | route.0-2c974b6c | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 0.80 |
| 540d6d9db387f9d4 | mission.3-89c7fef7 | char.delphine_moore | careful | wasm en-us+f4 p66 s172 ~soft | 4.68 |
| 54987ad9de4d1fe4 | misc.1-d84ec30a | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 3.28 |
| 54a9e9a2637d2299 | mission.5-8fc8b10f | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.71 |
| 5502b34733249904 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.00 |
| 567c7332ad76e969 | misc.2-01910257 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 1.90 |
| 568801c49748e217 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 573603883945fef9 | misc.2-01910257 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 3.98 |
| 576e90547e8485d5 | misc.2-01910257 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 2.39 |
| 594e43f8400bd0dd | scenes.6-3923a7e7 | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 4.33 |
| 59fdc8600604beb1 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.69 |
| 5ae6c469f62bbc58 | tails.0-87e48ebf | char.delphine_moore | tired | wasm en-us+f4 p66 s172 | 3.65 |
| 5b1f69bd77902436 | mission.3-89c7fef7 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 2.94 |
| 5bc281a8f485a7b5 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 5c6775670323be70 | mission.2-6d1464a5 | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 4.85 |
| 5d0257c7706d866a | mission.1-0a8f20e0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 2.33 |
| 5e33256f78953b48 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.10 |
| 5f6457116b7a06e0 | mission.6-3a7aec81 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.83 |
| 5f6d891eaaa3e8f1 | mission.7-6aa4adab | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 4.83 |
| 5fd1bba9d35e1f2c | mission.4-1a3e2fd0 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.38 |
| 6219adb23c6c630d | misc.2-01910257 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 2.40 |
| 623f7c8f6942da9e | mission.7-6aa4adab | char.delphine_moore | honest | wasm en-us+f4 p66 s172 ~serious | 5.28 |
| 6240a2ca0be7d92d | mission.2-6d1464a5 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.63 |
| 62428b202230847f | tails.0-87e48ebf | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 5.26 |
| 67541b1a7c78f565 | scenes.5-fb9c26c1 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 3.51 |
| 679025332628664a | misc.0-e38f8267 | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.95 |
| 67c05f530cf946f2 | scenes.0-d32e4d77 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.25 |
| 68f45d0820d8cf25 | mission.2-6d1464a5 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 2.89 |
| 69a9dae7e1c6dafc | mission.5-8fc8b10f | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.64 |
| 6a22ff6e8c292ff3 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| 6a53d302528f7a39 | mission.7-6aa4adab | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.56 |
| 6a8a0e58d86e8b53 | tails.0-87e48ebf | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 5.37 |
| 6c0ecbfd703ec616 | mission.1-0a8f20e0 | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 4.17 |
| 6c4692e68d3bf3cb | misc.1-d84ec30a | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 3.15 |
| 6e2b41af64f8e014 | scenes.0-d32e4d77 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 3.78 |
| 6ed9892682bc8a55 | tails.0-87e48ebf | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 5.92 |
| 6f2c367ae826a9fd | mission.3-89c7fef7 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.81 |
| 70676891a249113a | misc.2-01910257 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 2.93 |
| 712d83b622bed7e5 | mission.3-89c7fef7 | char.delphine_moore | tired | wasm en-us+f4 p66 s172 | 5.18 |
| 7185d8c698c4fbd9 | mission.3-89c7fef7 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 3.90 |
| 7318b4a3de75b18c | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.50 |
| 739bbf53472ba86e | mission.6-3a7aec81 | char.delphine_moore | decisive | wasm en-us+f4 p66 s172 ~serious | 5.57 |
| 73ee597d17bbd9ee | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.60 |
| 741d35a76f938882 | scenes.0-d32e4d77 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 3.23 |
| 744e3af608366967 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.69 |
| 75b04999058766f8 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| 766c9fa487b0603b | misc.1-d84ec30a | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 2.42 |
| 7747f40ac4df365d | tails.0-87e48ebf | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 4.53 |
| 77e21aa6b2167375 | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 5.76 |
| 790dcfba69ba6961 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 7a09ce94461597c1 | mission.2-6d1464a5 | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 5.02 |
| 7ccfdc54b9291f77 | mission.4-1a3e2fd0 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.30 |
| 7cf1595a91a4f927 | mission.1-0a8f20e0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.53 |
| 7ea67eab1b36cf34 | misc.0-e38f8267 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.17 |
| 7ee78e7debbdc5a0 | barks.3-8a09841a | char.delphine_moore | cold | wasm en-us+f4 p66 s172 +dir | 4.02 |
| 7f0874159019c57e | scenes.7-6036dec4 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.02 |
| 7f95ac145a246b6f | misc.0-e38f8267 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.00 |
| 8040a9c064902eeb | misc.2-01910257 | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 2.38 |
| 80c9eda7bd504b94 | mission.4-1a3e2fd0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.65 |
| 8149a9d76c172788 | mission.6-3a7aec81 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 6.44 |
| 8191b7110abfdfc0 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.50 |
| 827403cddf4b49c8 | misc.1-d84ec30a | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 4.01 |
| 82f23eec3629f5b5 | mission.4-1a3e2fd0 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 5.38 |
| 832cd06d9260db26 | scenes.6-3923a7e7 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.90 |
| 852eccfb0619fb30 | misc.2-01910257 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.05 |
| 85a4cba6c9fb1ef5 | mission.5-8fc8b10f | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 3.45 |
| 866a81becfb1aadf | tails.0-87e48ebf | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.57 |
| 869b216c3994b571 | misc.1-d84ec30a | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.10 |
| 86d1c553d56a03f6 | tails.0-87e48ebf | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 6.48 |
| 87aee671c54cabd0 | misc.1-d84ec30a | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 1.70 |
| 888a5d15de5276a8 | misc.0-e38f8267 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 3.35 |
| 8ae8a10f796c75e8 | mission.2-6d1464a5 | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 5.79 |
| 8cc35e3990a098f4 | misc.0-e38f8267 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 2.78 |
| 8cdd25c080661739 | mission.3-89c7fef7 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 3.64 |
| 8d7da94e0a6f7a0d | misc.1-d84ec30a | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 3.26 |
| 904aaa46b1082f03 | misc.2-01910257 | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.83 |
| 90de554ff2f156dc | tails.0-87e48ebf | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 3.80 |
| 920006941e790ad1 | mission.1-0a8f20e0 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 5.41 |
| 9203d105c4eab036 | misc.2-01910257 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.77 |
| 920bae4006940987 | tails.0-87e48ebf | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.60 |
| 92b2dc936c01e152 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.10 |
| 93f5e663ae961fe8 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 943dc275b6171450 | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.39 |
| 94dbb53021697819 | mission.7-6aa4adab | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 4.68 |
| 97879a462af6383d | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 97af84c3ba49ea58 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| 97f00274015f70c3 | misc.2-01910257 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 3.03 |
| 97f74d566d16c6e3 | tails.0-87e48ebf | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 7.50 |
| 97ff990c92d761f3 | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 5.57 |
| 9d8f14aefca8860b | mission.6-3a7aec81 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.47 |
| 9e8d4932ad97822b | scenes.6-3923a7e7 | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 4.67 |
| 9eb239ece1143827 | misc.1-d84ec30a | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 3.35 |
| 9f10120fef8c6532 | mission.2-6d1464a5 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 2.96 |
| a0eff3da53c0577d | scenes.0-d32e4d77 | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 3.97 |
| a1c858bd1de87de6 | mission.2-6d1464a5 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 2.77 |
| a1ded33de1b1323e | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.10 |
| a2c3eefa4281c6fd | mission.2-6d1464a5 | char.delphine_moore | shouting | wasm en-us+f4 p66 s172 ~angry | 2.19 |
| a2fff161242aea96 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.50 |
| a301543df06c262a | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.60 |
| a3040ff4c9ee9025 | tails.0-87e48ebf | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 3.45 |
| a421ec2cd3d2d09f | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| a5abd12dc6938948 | mission.5-8fc8b10f | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 3.61 |
| a76042c030fe534f | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 3.97 |
| a7bd9af6eb567a41 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| a7cc2675b720a2e6 | mission.5-8fc8b10f | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.89 |
| a805468ddcf21328 | misc.1-d84ec30a | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 4.48 |
| a889f6edb85c89f0 | mission.3-89c7fef7 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 2.70 |
| ab9b3056d9fb93af | tails.0-87e48ebf | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 5.20 |
| ac8c818dd4a15160 | mission.4-1a3e2fd0 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 5.42 |
| adcd5d8e8dc9cf4d | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| ae0fa1e226e808a3 | misc.0-e38f8267 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 3.02 |
| afc553a940b2c414 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.10 |
| b0ee2d11d7b13efe | mission.5-8fc8b10f | char.delphine_moore | noticing | wasm en-us+f4 p66 s172 ~dry | 5.34 |
| b0feb8985a402169 | mission.1-0a8f20e0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.88 |
| b23b434f912e0a70 | mission.4-1a3e2fd0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.51 |
| b3d2ad16f3983327 | mission.6-3a7aec81 | char.delphine_moore | low | wasm en-us+f4 p66 s172 | 6.49 |
| b3f1c91313355224 | tails.0-87e48ebf | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 2.94 |
| b4390d05bfb2663c | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| b4e087e485f1e71f | misc.1-d84ec30a | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.76 |
| b5240cd0b3b90a25 | misc.2-01910257 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.44 |
| b54c4588f9909f1d | mission.2-6d1464a5 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 3.75 |
| b5afd9097dbeea7c | scenes.0-d32e4d77 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 6.29 |
| b7b01b7f7e8eecb2 | mission.1-0a8f20e0 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 3.11 |
| b8c541ad41fa744a | misc.2-01910257 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 2.55 |
| b93b6d62cd1a9869 | mission.2-6d1464a5 | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 2.40 |
| baf2d7b924cc36b2 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.34 |
| bba9b5cf5b8da53a | mission.6-3a7aec81 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.55 |
| bcb4847ffee26822 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.17 |
| be4c6a49c130bd64 | misc.2-01910257 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.02 |
| c1044fe2068be1d9 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.00 |
| c107417648557a95 | misc.1-d84ec30a | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 4.32 |
| c22d1e15a4099b34 | misc.2-01910257 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.20 |
| c2a84478380e094f | tails.0-87e48ebf | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 2.90 |
| c3e930dbda17dc9a | misc.1-d84ec30a | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 2.66 |
| c79aa9268995bc81 | misc.2-01910257 | char.delphine_moore | furious | wasm en-us+f4 p66 s172 ~angry | 2.25 |
| c8546b38784139a1 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| c86ef3ab8ee3b53c | mission.2-6d1464a5 | char.delphine_moore | surprised | wasm en-us+f4 p66 s172 ~startled | 4.20 |
| c9434e985ecd8311 | mission.4-1a3e2fd0 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 4.14 |
| c9a0bf0a91873b0b | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| c9cf35a7a078e506 | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 5.18 |
| c9e5a1f8d80ca733 | mission.2-6d1464a5 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.74 |
| ca1ea182d4358f73 | mission.1-0a8f20e0 | char.delphine_moore | noticing | wasm en-us+f4 p66 s172 ~dry | 4.82 |
| ca59d25bd06ca24e | mission.5-8fc8b10f | char.delphine_moore | tired | wasm en-us+f4 p66 s172 | 5.48 |
| cac5de059ab77360 | tails.0-87e48ebf | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.42 |
| cb84f19b208eac9e | misc.2-01910257 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.18 |
| ccc311040a346921 | scenes.5-fb9c26c1 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 6.99 |
| d0c15d199a29e932 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| d26adc1de768aec2 | mission.6-3a7aec81 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 6.44 |
| d68e10a212e3d9c9 | mission.1-0a8f20e0 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 2.82 |
| d88c8f5afa699ae7 | misc.2-01910257 | char.delphine_moore | wry | wasm en-us+f4 p66 s172 | 3.16 |
| da80ba272d19acfa | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| db099b540bf1f665 | mission.4-1a3e2fd0 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 3.82 |
| dbfd0abc1d89e8af | misc.0-e38f8267 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 4.00 |
| deeeb1ec648474bb | mission.2-6d1464a5 | char.delphine_moore | moved | wasm en-us+f4 p66 s172 ~sad | 6.36 |
| df04db1a10f1af21 | mission.3-89c7fef7 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 3.94 |
| df78328cc2054397 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| dfc16aa23bd55405 | mission.5-8fc8b10f | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 6.09 |
| dfded45f23faf860 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.90 |
| e111ff86a322d6b1 | scenes.5-fb9c26c1 | char.delphine_moore | steady | wasm en-us+f4 p66 s172 ~dry | 4.97 |
| e13939b9393723e4 | tails.0-87e48ebf | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.33 |
| e6d9acd1d6ad968a | misc.2-01910257 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 1.80 |
| e6e757110989b136 | barks.16-8a60d302 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 +dir | 4.65 |
| e6fbc845ea6217c2 | mission.2-6d1464a5 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.13 |
| e73df1a2c8bf62cf | scenes.0-d32e4d77 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 5.66 |
| e7415fb46f0a747d | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.70 |
| e839e317b3e148e2 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.53 |
| e9abba31a6197bc6 | tails.0-87e48ebf | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 2.51 |
| ea02cf62688120b5 | misc.0-e38f8267 | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 3.74 |
| ea1c7d680f4ecb11 | mission.6-3a7aec81 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 5.22 |
| ec733651082ae818 | misc.0-e38f8267 | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 4.33 |
| ec8912267b217b03 | scenes.7-6036dec4 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.59 |
| ed49175e7b23baaf | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| edeeb9e84de2f43b | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| eeb9f7c98e6097c8 | misc.2-01910257 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 2.66 |
| eee3b9eb6bafbcee | mission.3-89c7fef7 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 4.28 |
| eef5d2987019c4b9 | scenes.0-d32e4d77 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 4.49 |
| efb468bdaef1ef5e | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.79 |
| efde5d12f84a0c5d | misc.1-d84ec30a | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 3.69 |
| f0367de5b51448ca | misc.2-01910257 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 2.41 |
| f07f273ff6316e06 | misc.0-e38f8267 | char.delphine_moore | cold | wasm en-us+f4 p66 s172 | 4.25 |
| f080fe1e4e178b7f | mission.2-6d1464a5 | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 5.56 |
| f084337acc8f77fb | mission.5-8fc8b10f | char.delphine_moore | decisive | wasm en-us+f4 p66 s172 ~serious | 4.60 |
| f19c4663e48603b6 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 1.00 |
| f1d47eace7e4eb5f | mission.1-0a8f20e0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 5.31 |
| f3943f16c94a18c9 | mission.2-6d1464a5 | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 4.56 |
| f5d1bb3a16275589 | mission.4-1a3e2fd0 | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 | 5.74 |
| f64925cb82b5c748 | scenes.5-fb9c26c1 | char.delphine_moore | inner | wasm en-us+f4 p66 s172 | 7.86 |
| f66e1ffb3c830d16 | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| f74b5fe5b99ae31e | route.0-2c974b6c | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 0.80 |
| f95e7224f368331b | misc.0-e38f8267 | char.delphine_moore | breathless | wasm en-us+f4 p66 s172 ~urgent | 2.30 |
| f99722460ed35a35 | misc.1-d84ec30a | char.delphine_moore | cool | wasm en-us+f4 p66 s172 | 3.42 |
| f9bff7340c5b519d | tails.0-87e48ebf | char.delphine_moore | quiet | wasm en-us+f4 p66 s172 beat1,0 | 1.50 |
| f9e62a84373897f9 | scenes.0-d32e4d77 | char.delphine_moore | warm | wasm en-us+f4 p66 s172 | 3.61 |
| fa4a77a67732bae5 | misc.2-01910257 | char.delphine_moore | vexed | wasm en-us+f4 p66 s172 | 2.05 |
| fb2ee6f38d530c22 | mission.2-6d1464a5 | char.delphine_moore | dry | wasm en-us+f4 p66 s172 | 4.22 |
| fe64e4ceb4f294b5 | mission.4-1a3e2fd0 | char.delphine_moore | brisk | wasm en-us+f4 p66 s172 | 4.25 |
| ff7767971a739bf4 | misc.2-01910257 | char.delphine_moore | focused | wasm en-us+f4 p66 s172 ~dry | 2.93 |
| 05ebec6a76de2d99 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.96 |
| 08c6f0b703f76e34 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.84 |
| 093fe130ac1fcd7d | mission.5-8fc8b10f | char.delroy_tate | wry | wasm en-us+m4 p40 s168 | 5.94 |
| 0bcd6ff94dabc198 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.96 |
| 0c5ba4f04447d395 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.96 |
| 1701cda6d40bb5f5 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.92 |
| 1e661cec110ee37b | mission.0-fd8443ae | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 6.41 |
| 1eeaa20b908cf87a | scenes.0-d32e4d77 | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 5.46 |
| 20479e27de9a835c | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.03 |
| 2427a9f4d38cbe45 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.28 |
| 295e04e2f82f5aa3 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.90 |
| 2970f28b13359baa | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.84 |
| 2a2f0e96254afead | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.95 |
| 2f0c2f147ae51927 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.93 |
| 2f3e97185600c6db | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.96 |
| 30304d9b7d0ff7cc | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.84 |
| 30f0ec688fda1091 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.05 |
| 32ed499267c60df7 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.35 |
| 3392308911142a42 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.97 |
| 349ea2c3fade236a | mission.0-fd8443ae | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 5.27 |
| 37e68df0cadfd03d | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.90 |
| 3e319886e3c15f3b | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.92 |
| 42d4c7bd0e36dcd4 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.87 |
| 4b6d03a463614b97 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.36 |
| 56285a1895d249bd | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.23 |
| 5802a44c0162be7d | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 2.00 |
| 5e2392fd4b329b78 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.99 |
| 60a7924ff5e48164 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.06 |
| 63078c4d7af9194a | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.20 |
| 644257253d7ff208 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.03 |
| 66fb0774c63228cd | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.38 |
| 6c86b03130204c94 | mission.0-fd8443ae | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 4.51 |
| 70d3292c14d86a17 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.89 |
| 7195437b2c09050e | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.90 |
| 7d4f6431f12a84a0 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.72 |
| 7e137a9c6d8b598b | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.07 |
| 854e188a379b0369 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.93 |
| 8d0abac087f33d03 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.87 |
| 9145f5c35b4a2da8 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.20 |
| 931017bf749a70aa | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 4.17 |
| 98e526e6c5e5f0bd | mission.0-fd8443ae | char.delroy_tate | teaching | wasm en-us+m4 p40 s168 ~warm | 5.64 |
| 9cab1af6787e10b7 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.28 |
| 9e7b494f2912c27e | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.84 |
| a322789a81ee6201 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.08 |
| a5620bd6d37622e1 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.97 |
| a81e6726274b69dd | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.03 |
| aaacb6167e6ba1e5 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.21 |
| ab04b09fe7429d5e | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.83 |
| ab6dd2451a51cb1e | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.86 |
| ad3818047e11b573 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.59 |
| af08c1c1c9143c2a | mission.0-fd8443ae | char.delroy_tate | wry | wasm en-us+m4 p40 s168 | 6.40 |
| b0f682ab23c81960 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.71 |
| b15d6e82e1f3582d | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.39 |
| b3288b9a3fafdf55 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.19 |
| b329cfc0a97ee951 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.93 |
| b95b2abd92890396 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.41 |
| bc641af4bf4aaf21 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.42 |
| bfa881ee7d2c19cf | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.61 |
| c01ab72692a6272d | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.89 |
| c7f9ef961ccb3a77 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.85 |
| c87cf25f69fb5d9e | route.0-2c974b6c | char.delroy_tate | wry | wasm en-us+m4 p40 s168 | 2.86 |
| cc6dedc53254ac6e | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.96 |
| d1cb3f1d5d978450 | mission.0-fd8443ae | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 5.62 |
| d1d586cd7319dd6c | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.89 |
| d457202edb2b633d | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.26 |
| d6be92f7bf85b664 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.97 |
| db4a7c7498771809 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.00 |
| dfb8540c3c6b02e1 | mission.0-fd8443ae | char.delroy_tate | teaching | wasm en-us+m4 p40 s168 ~warm | 6.46 |
| e482449ab8b8550d | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.04 |
| ea26150e101b20f9 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.58 |
| ec779d83c9047cd8 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.96 |
| ec80ac8a0e320c7b | mission.0-fd8443ae | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 5.30 |
| edb610cdcac716be | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 1.02 |
| f291e93877d5e695 | mission.5-8fc8b10f | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 4.77 |
| f4d0f17893027a2f | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.64 |
| f528afcc984e55b7 | route.0-2c974b6c | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 0.81 |
| fb41144cec593065 | mission.5-8fc8b10f | char.delroy_tate | easy | wasm en-us+m4 p40 s168 | 5.81 |
| 387c11c59211ad20 | mission.7-6aa4adab | char.dennis_wurtz | smug | wasm en-us+klatt3 p31 s154 | 4.32 |
| 408baa3050bb1ae7 | mission.7-6aa4adab | char.dennis_wurtz | cold | wasm en-us+klatt3 p31 s154 | 6.21 |
| 50cce996793e4257 | mission.6-3a7aec81 | char.dennis_wurtz | smug | wasm en-us+klatt3 p31 s154 | 5.02 |
| 6cde462d48af3530 | mission.5-8fc8b10f | char.dennis_wurtz | amused | wasm en-us+klatt3 p31 s154 ~friendly | 5.68 |
| 8beacd25279e7e48 | mission.6-3a7aec81 | char.dennis_wurtz | smug | wasm en-us+klatt3 p31 s154 | 6.59 |
| 94190783edbe9746 | mission.6-3a7aec81 | char.dennis_wurtz | cold | wasm en-us+klatt3 p31 s154 | 3.76 |
| f95ee1aa8ed6ce9f | mission.7-6aa4adab | char.dennis_wurtz | smug | wasm en-us+klatt3 p31 s154 | 6.01 |
| 8bbc64bff6f640a6 | scenes.4-096642da | char.dr_osei | dry | wasm en-us+m6 p40 s167 | 4.07 |
| ab5af1b2090a7e27 | scenes.4-096642da | char.dr_osei | dry | wasm en-us+m6 p40 s167 | 3.46 |
| 0d67321a6e5eac59 | scenes.5-fb9c26c1 | char.dwayne_little | cocky | wasm en-us+m7 p43 s174 | 4.80 |
| 0e03474866779aa3 | mission.1-0a8f20e0 | char.dwayne_little | cocky | wasm en-us+m7 p43 s174 | 3.71 |
| 4ea1c7d387305724 | mission.1-0a8f20e0 | char.dwayne_little | low | wasm en-us+m7 p43 s174 | 4.78 |
| 6f1c7b20db4480fb | mission.7-6aa4adab | char.dwayne_little | cocky | wasm en-us+m7 p43 s174 | 3.44 |
| 78faecf5319d7ac2 | mission.1-0a8f20e0 | char.dwayne_little | cocky | wasm en-us+m7 p43 s174 | 3.26 |
| 90d5a2729bb72d93 | scenes.5-fb9c26c1 | char.dwayne_little | impressed | wasm en-us+m7 p43 s174 ~annoyed | 4.79 |
| 9e54545d5112f108 | mission.1-0a8f20e0 | char.dwayne_little | low | wasm en-us+m7 p43 s174 | 5.69 |
| aa155f95fa1d11e0 | mission.2-6d1464a5 | char.dwayne_little | cocky | wasm en-us+m7 p43 s174 | 4.47 |
| fc599d15d14c2988 | mission.1-0a8f20e0 | char.dwayne_little | cocky | wasm en-us+m7 p43 s174 | 3.06 |
| 0c2101ec9302ad83 | mission.2-6d1464a5 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.19 |
| 130faad8e07f31b9 | mission.2-6d1464a5 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 6.29 |
| 40c5a2af55300f90 | mission.3-89c7fef7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.98 |
| 40e4947cd4c0c899 | mission.3-89c7fef7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 6.32 |
| 5d78766d9e012bd2 | mission.3-89c7fef7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.15 |
| 6c5fd4adcaaa9704 | mission.2-6d1464a5 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.75 |
| 80edeb25ad6e4fe8 | misc.1-d84ec30a | char.earl_poole | calm | wasm en-us+klatt3 p28 s149 ~dry | 3.48 |
| 81961bb93f9552a0 | scenes.6-3923a7e7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 3.94 |
| 97aec5752d6f1306 | mission.3-89c7fef7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 4.44 |
| 9a0ce8345847a54d | mission.3-89c7fef7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.99 |
| bb227bd6a3b079ed | scenes.0-d32e4d77 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.26 |
| d824d271bb914722 | scenes.6-3923a7e7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 7.10 |
| da2006801d8921e5 | scenes.6-3923a7e7 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 6.92 |
| ebb0a836489514d3 | mission.2-6d1464a5 | char.earl_poole | slow | wasm en-us+klatt3 p28 s149 ~serious | 5.31 |
| 09c03ba9503fd1ba | tails.0-87e48ebf | char.eleni_varelas | quiet | wasm en-us+klatt4 p54 s154 | 4.83 |
| 0d14e31994ebd09a | mission.4-1a3e2fd0 | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 3.87 |
| 2c8f917dae6a56f8 | mission.4-1a3e2fd0 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 6.05 |
| 323199045c1542c9 | mission.4-1a3e2fd0 | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 5.59 |
| 3291e3ed5172b0cc | mission.6-3a7aec81 | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 3.22 |
| 33bbe5f1d6256186 | scenes.0-d32e4d77 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 6.01 |
| 37df39439aef8606 | mission.7-6aa4adab | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 3.34 |
| 453f653429a332e7 | mission.7-6aa4adab | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 6.09 |
| 4cd66b3a586d950d | tails.0-87e48ebf | char.eleni_varelas | gentle | wasm en-us+klatt4 p54 s154 ~soft beat0,2 | 4.63 |
| 54cd69cdc7447694 | mission.6-3a7aec81 | char.eleni_varelas | worried | wasm en-us+klatt4 p54 s154 | 1.25 |
| 57d0fb2ba372ddf2 | mission.4-1a3e2fd0 | char.eleni_varelas | quiet | wasm en-us+klatt4 p54 s154 | 4.90 |
| 60fd4536a3c363b9 | mission.6-3a7aec81 | char.eleni_varelas | low | wasm en-us+klatt4 p54 s154 | 5.94 |
| 65d6a997f2c553f0 | scenes.7-6036dec4 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 5.33 |
| 6fc9f6ff7a1a9a50 | mission.4-1a3e2fd0 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.20 |
| 7d45b3039d32a918 | scenes.6-3923a7e7 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 5.23 |
| 814531c979601668 | scenes.4-096642da | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 3.64 |
| 91bb78fc978dc277 | misc.1-d84ec30a | char.eleni_varelas | low | wasm en-us+klatt4 p54 s154 | 3.92 |
| 9aa2be823507d543 | scenes.4-096642da | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.48 |
| 9d13b4c26210d5b9 | scenes.6-3923a7e7 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.65 |
| a2d3b869bdf50dd4 | tails.0-87e48ebf | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.99 |
| ac458f5af71a0bab | mission.4-1a3e2fd0 | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 4.33 |
| aff43f19fd85a68c | mission.7-6aa4adab | char.eleni_varelas | softening | wasm en-us+klatt4 p54 s154 ~soft | 3.89 |
| b1ab6f0dc35ac1f4 | mission.4-1a3e2fd0 | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 6.29 |
| b4a56ee3166c7fb6 | mission.6-3a7aec81 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 5.65 |
| bfe035501232f2c1 | mission.3-89c7fef7 | char.eleni_varelas | cold | wasm en-us+klatt4 p54 s154 | 6.42 |
| c2c119a4d1a7e675 | scenes.6-3923a7e7 | char.eleni_varelas | warm | wasm en-us+klatt4 p54 s154 | 5.70 |
| ce543fe8254c9fdb | scenes.6-3923a7e7 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.50 |
| d3fc43734f86d63e | mission.4-1a3e2fd0 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.32 |
| e8963a4745c78fe6 | mission.4-1a3e2fd0 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 4.04 |
| fe2d800a5692e537 | mission.3-89c7fef7 | char.eleni_varelas | dry | wasm en-us+klatt4 p54 s154 | 7.01 |
| 11d2498a958a828d | scenes.7-6036dec4 | char.ezekiel_barber | impressed | wasm en-us+klatt3 p31 s152 ~annoyed | 4.57 |
| a2015ba5b731fb34 | scenes.6-3923a7e7 | char.ezekiel_barber | kind | wasm en-us+klatt3 p31 s152 ~soft | 4.03 |
| d2aa39acf98f1c69 | scenes.6-3923a7e7 | char.ezekiel_barber | dry | wasm en-us+klatt3 p31 s152 | 4.01 |
| e15ba0c341cf3738 | scenes.7-6036dec4 | char.ezekiel_barber | kind | wasm en-us+klatt3 p31 s152 ~soft | 5.33 |
| e62cc8c887153edd | scenes.7-6036dec4 | char.ezekiel_barber | fair | wasm en-us+klatt3 p31 s152 ~dry | 5.01 |
| 8bf1bbd477cd7177 | mission.4-1a3e2fd0 | char.gordon_whitlock | cool | wasm en-us+m6 p33 s156 | 5.45 |
| c74c4f7fed4cf68a | mission.4-1a3e2fd0 | char.gordon_whitlock | smooth | wasm en-us+m6 p33 s156 ~charming | 4.41 |
| cdd3aa2851347325 | mission.4-1a3e2fd0 | char.gordon_whitlock | smooth | wasm en-us+m6 p33 s156 ~charming | 4.58 |
| 2267eb930f8e278a | mission.6-3a7aec81 | char.gus_wilkie | ashamed | wasm en-us+m6 p36 s160 ~sad | 6.02 |
| 4ace60941298e90f | mission.6-3a7aec81 | char.gus_wilkie | panicked | wasm en-us+m6 p36 s160 | 3.30 |
| 5511f9aba91a671c | mission.7-6aa4adab | char.gus_wilkie | quiet | wasm en-us+m6 p36 s160 | 4.93 |
| 79f238cbf40dac44 | mission.4-1a3e2fd0 | char.gus_wilkie | breaking | wasm en-us+m6 p36 s160 ~sad | 5.86 |
| 9ec047920c93baa7 | mission.4-1a3e2fd0 | char.gus_wilkie | defensive | wasm en-us+m6 p36 s160 ~annoyed | 5.16 |
| be9498eaa7e5e5d3 | mission.4-1a3e2fd0 | char.gus_wilkie | breaking | wasm en-us+m6 p36 s160 ~sad | 6.42 |
| db3a148c8fdd540d | mission.4-1a3e2fd0 | char.gus_wilkie | defensive | wasm en-us+m6 p36 s160 ~annoyed | 3.22 |
| 38bad1477dbf6d1e | scenes.7-6036dec4 | char.harold_cho | bright | wasm en-us+m3 p37 s163 +film1949 ~cheerful | 1.68 |
| 40fe25710c0aae02 | scenes.7-6036dec4 | char.harold_cho | bright | wasm en-us+m3 p37 s163 +film1949 ~cheerful | 3.75 |
| 1d04a4fc84af8a85 | mission.1-0a8f20e0 | char.hector_villalba | radio | wasm en-us+m1 p38 s164 | 4.99 |
| 1f1638c4b54ab0c3 | mission.6-3a7aec81 | char.hector_villalba | radio | wasm en-us+m1 p38 s164 | 4.92 |
| 880d4f0a9e2eed6f | mission.6-3a7aec81 | char.hector_villalba | radio | wasm en-us+m1 p38 s164 | 4.86 |
| 0cc1765fb707e4c6 | mission.3-89c7fef7 | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 5.57 |
| 0ed92d9953fbd16c | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 4.99 |
| 36ff44effe29f07c | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 4.87 |
| 3f284cc34a3718ae | mission.7-6aa4adab | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 6.35 |
| 6cff0f4a60801385 | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 5.83 |
| 920117746e3b1f3d | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 4.94 |
| 957d2c849278f853 | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 5.56 |
| 9d49027fa9522fc6 | mission.5-8fc8b10f | char.howard_lisle | patient | wasm en-us+m3 p30 s153 ~soft | 5.02 |
| a9f57ff6c86d0f09 | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 3.29 |
| dbb52edf4e9f6470 | mission.3-89c7fef7 | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 7.16 |
| e5f72309f3d8d4a6 | mission.5-8fc8b10f | char.howard_lisle | patient | wasm en-us+m3 p30 s153 ~soft | 2.04 |
| f3a39a591f6b5578 | mission.4-1a3e2fd0 | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 5.12 |
| fcde11aa714634dd | mission.4-1a3e2fd0 | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 6.47 |
| fd1e74c00ee8302b | mission.5-8fc8b10f | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 4.99 |
| fffabceed1b7dce5 | mission.7-6aa4adab | char.howard_lisle | soft | wasm en-us+m3 p30 s153 | 6.06 |
| 49544f882e51e455 | tails.0-87e48ebf | char.ida_lorne | dry | wasm en-us+f4 p55 s152 | 5.94 |
| 6149c53000dec91f | tails.0-87e48ebf | char.ida_lorne | softer | wasm en-us+f4 p55 s152 ~soft | 7.03 |
| f2d95066effeb339 | tails.0-87e48ebf | char.ida_lorne | sharp | wasm en-us+f4 p55 s152 ~crisp | 4.82 |
| 04ce25742cf99115 | misc.1-d84ec30a | char.ignatz_hallisey | offended | wasm en-us+klatt p23 s141 | 2.96 |
| 0948a8c704794d0e | scenes.6-3923a7e7 | char.ignatz_hallisey | moved | wasm en-us+klatt p23 s141 ~sad | 9.39 |
| 21db715d26c84172 | misc.1-d84ec30a | char.ignatz_hallisey | pained | wasm en-us+klatt p23 s141 ~weary | 2.25 |
| 35a7011197af0318 | scenes.6-3923a7e7 | char.ignatz_hallisey | wistful | wasm en-us+klatt p23 s141 ~sad | 8.09 |
| 527a8481ab8c99ca | misc.1-d84ec30a | char.ignatz_hallisey | hushed | wasm en-us+klatt p23 s141 | 3.53 |
| 52a506128451f577 | misc.1-d84ec30a | char.ignatz_hallisey | urgent | wasm en-us+klatt p23 s141 | 3.46 |
| 857b14f577fc10d6 | scenes.5-fb9c26c1 | char.ignatz_hallisey | wry | wasm en-us+klatt p23 s141 | 4.68 |
| 88609623ef57e044 | scenes.5-fb9c26c1 | char.ignatz_hallisey | tender | wasm en-us+klatt p23 s141 ~soft | 6.22 |
| 95716e5f75b4635e | misc.1-d84ec30a | char.ignatz_hallisey | coaching | wasm en-us+klatt p23 s141 | 3.96 |
| 990a7ec521634e98 | scenes.6-3923a7e7 | char.ignatz_hallisey | triumphant | wasm en-us+klatt p23 s141 ~cheerful | 6.61 |
| b5c2e44ae80cf92d | misc.1-d84ec30a | char.ignatz_hallisey | urgent | wasm en-us+klatt p23 s141 | 3.57 |
| bce72cf4c2a9f809 | misc.1-d84ec30a | char.ignatz_hallisey | hopeful | wasm en-us+klatt p23 s141 ~soft | 4.05 |
| bf2b1647d8458bb2 | scenes.6-3923a7e7 | char.ignatz_hallisey | conspiratorial | wasm en-us+klatt p23 s141 ~quiet | 6.27 |
| c698aa12a16b3dd3 | misc.1-d84ec30a | char.ignatz_hallisey | pained | wasm en-us+klatt p23 s141 ~weary | 3.31 |
| c6bf8f243eaf7f87 | scenes.5-fb9c26c1 | char.ignatz_hallisey | warm | wasm en-us+klatt p23 s141 | 7.31 |
| d7fe5c97528a4e1c | scenes.6-3923a7e7 | char.ignatz_hallisey | warm | wasm en-us+klatt p23 s141 | 4.63 |
| d87a6bc51bf189be | misc.1-d84ec30a | char.ignatz_hallisey | anguished | wasm en-us+klatt p23 s141 | 2.86 |
| dc0290e01d256213 | scenes.6-3923a7e7 | char.ignatz_hallisey | proud | wasm en-us+klatt p23 s141 | 7.29 |
| 53adecd66f5ac7dd | mission.6-3a7aec81 | char.inez_rivera | urgent | wasm en-us+klatt4 p60 s164 | 4.09 |
| 601e215c74b8dd3d | mission.6-3a7aec81 | char.inez_rivera | firm | wasm en-us+klatt4 p60 s164 ~serious | 4.23 |
| 769984665c5c35bd | mission.4-1a3e2fd0 | char.inez_rivera | angry | wasm en-us+klatt4 p60 s164 | 4.43 |
| ee8bdae1a876a0b0 | scenes.0-d32e4d77 | char.inez_rivera | annoyed | wasm en-us+klatt4 p60 s164 | 4.68 |
| 2400957b9348547c | scenes.5-fb9c26c1 | char.janos_tibor | practical | wasm en-us+m7 p27 s147 ~dry | 5.64 |
| 5eaaac60a8c345e3 | scenes.5-fb9c26c1 | char.janos_tibor | practical | wasm en-us+m7 p27 s147 ~dry | 5.97 |
| a3f914f131edb158 | scenes.5-fb9c26c1 | char.janos_tibor | breathless | wasm en-us+m7 p27 s147 ~urgent | 5.78 |
| 3beb8c93fa89cb54 | mission.2-6d1464a5 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 3.38 |
| 4d1547770048532a | mission.2-6d1464a5 | char.jimmy_brannock | angry | wasm en-us+m1 p35 s163 | 1.72 |
| 6493813047c80f57 | mission.4-1a3e2fd0 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 4.82 |
| 66cffb68bb0006fb | mission.2-6d1464a5 | char.jimmy_brannock | angry | wasm en-us+m1 p35 s163 | 3.00 |
| 6c55a354437d5fb1 | misc.1-d84ec30a | char.jimmy_brannock | tired | wasm en-us+m1 p35 s163 | 2.53 |
| 8680c9a65d3197b7 | misc.1-d84ec30a | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 2.57 |
| 938acce9c7e66614 | mission.6-3a7aec81 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 1.13 |
| 9480bcbe5fec55af | mission.1-0a8f20e0 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 4.00 |
| 961c6ca50e0c716c | mission.1-0a8f20e0 | char.jimmy_brannock | amused | wasm en-us+m1 p35 s163 ~friendly | 4.36 |
| ad58dde86f47c4b5 | mission.6-3a7aec81 | char.jimmy_brannock | shouting | wasm en-us+m1 p35 s163 ~angry | 1.90 |
| c8ae06a466bcaea3 | mission.6-3a7aec81 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 5.03 |
| cb48f44cda7dd787 | mission.1-0a8f20e0 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 5.37 |
| da501f08e6cac965 | misc.0-e38f8267 | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 3.21 |
| de2773ac251582d1 | mission.2-6d1464a5 | char.jimmy_brannock | angry | wasm en-us+m1 p35 s163 | 3.83 |
| f1ede940199c156d | misc.1-d84ec30a | char.jimmy_brannock | flat | wasm en-us+m1 p35 s163 | 2.08 |
| 05377afa936e92f5 | mission.7-6aa4adab | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 5.10 |
| 07a248c245051a79 | scenes.0-d32e4d77 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 4.31 |
| 0a10895cca90e4a7 | mission.1-0a8f20e0 | char.jung_ho_baek | cold | wasm en-us+m4 p40 s168 | 4.94 |
| 10d6a92474e96305 | scenes.6-3923a7e7 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 4.42 |
| 276bfe4f015d7f1a | mission.3-89c7fef7 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 4.78 |
| 2c605e353b87a2b6 | mission.1-0a8f20e0 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 3.33 |
| 3125be2b7836eea0 | mission.1-0a8f20e0 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 3.52 |
| 38d5e82be4292c2e | mission.2-6d1464a5 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 6.46 |
| 4bcd67f861d7559b | mission.3-89c7fef7 | char.jung_ho_baek | formal | wasm en-us+m4 p40 s168 | 4.61 |
| 8314e38b8b504092 | mission.1-0a8f20e0 | char.jung_ho_baek | calm | wasm en-us+m4 p40 s168 ~dry | 5.72 |
| 8d9acf3f43f66aa4 | mission.3-89c7fef7 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 2.78 |
| aeda5d842850ddd5 | mission.7-6aa4adab | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 4.29 |
| b137fde0a8b48413 | mission.1-0a8f20e0 | char.jung_ho_baek | calm | wasm en-us+m4 p40 s168 ~dry | 5.34 |
| d1907360bf0ab6ab | mission.1-0a8f20e0 | char.jung_ho_baek | calm | wasm en-us+m4 p40 s168 ~dry | 2.26 |
| d70dee2951cbebf4 | mission.2-6d1464a5 | char.jung_ho_baek | calm | wasm en-us+m4 p40 s168 ~dry | 4.68 |
| f29e9da459648f99 | mission.2-6d1464a5 | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 5.33 |
| f65c91230cf7b436 | mission.7-6aa4adab | char.jung_ho_baek | dry | wasm en-us+m4 p40 s168 | 3.09 |
| 1ffea52f8429672c | tails.0-87e48ebf | char.lonnie_gage | smug | wasm en-us+klatt3 p45 s175 | 3.83 |
| 2e91a2a9ec3bae8c | mission.1-0a8f20e0 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 4.21 |
| 47c38e7863582ed7 | misc.1-d84ec30a | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 3.10 |
| 530e405c6f968a8f | misc.0-e38f8267 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 2.63 |
| 813967d6d59571f3 | mission.1-0a8f20e0 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 4.00 |
| ad0e41932a65e752 | mission.2-6d1464a5 | char.lonnie_gage | offscreen | wasm en-us+klatt3 p45 s175 ~angry | 3.18 |
| cb3d346e3b3c2dfb | misc.2-01910257 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 2.55 |
| d1cc55db29f86bce | mission.2-6d1464a5 | char.lonnie_gage | alarmed | wasm en-us+klatt3 p45 s175 | 2.06 |
| d83159cab2ce7a31 | mission.1-0a8f20e0 | char.lonnie_gage | cold | wasm en-us+klatt3 p45 s175 | 4.43 |
| d9bb23b195449178 | misc.1-d84ec30a | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 2.54 |
| e6e1f228f9f1d4b5 | misc.0-e38f8267 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 2.96 |
| f1a3411674e3ee03 | mission.2-6d1464a5 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 2.92 |
| fa229e7914de102e | mission.2-6d1464a5 | char.lonnie_gage | smooth | wasm en-us+klatt3 p45 s175 ~charming | 4.11 |
| 06fa769a52103f05 | scenes.7-6036dec4 | char.lou_ferraro | gentle | wasm en-us+klatt3 p31 s152 ~soft | 8.39 |
| 234bf7a3755fee44 | scenes.7-6036dec4 | char.lou_ferraro | gentle | wasm en-us+klatt3 p31 s152 ~soft | 7.96 |
| 2f55a92b8cffdc9a | scenes.7-6036dec4 | char.lou_ferraro | warm | wasm en-us+klatt3 p31 s152 | 4.56 |
| 46f9a0ec75fdab81 | scenes.7-6036dec4 | char.lou_ferraro | wistful | wasm en-us+klatt3 p31 s152 ~sad | 6.98 |
| 4764a515796f8bac | scenes.7-6036dec4 | char.lou_ferraro | warm | wasm en-us+klatt3 p31 s152 | 5.50 |
| 62737af227644efb | scenes.7-6036dec4 | char.lou_ferraro | wistful | wasm en-us+klatt3 p31 s152 ~sad | 3.40 |
| 68cc65a40be5fa0b | scenes.7-6036dec4 | char.lou_ferraro | gentle | wasm en-us+klatt3 p31 s152 ~soft | 2.99 |
| 83c1ba255f26b1a4 | scenes.7-6036dec4 | char.lou_ferraro | wistful | wasm en-us+klatt3 p31 s152 ~sad | 6.79 |
| 85241514fd99378d | scenes.7-6036dec4 | char.lou_ferraro | gentle | wasm en-us+klatt3 p31 s152 ~soft | 6.55 |
| 9c21bcc21a3bb5f7 | scenes.7-6036dec4 | char.lou_ferraro | wry | wasm en-us+klatt3 p31 s152 | 5.18 |
| 9fa60f46fc2162c3 | scenes.7-6036dec4 | char.lou_ferraro | gentle | wasm en-us+klatt3 p31 s152 ~soft | 4.66 |
| fe2ea2940b362e2f | scenes.7-6036dec4 | char.lou_ferraro | warm | wasm en-us+klatt3 p31 s152 | 6.57 |
| 731b0b1bd6bae6dc | mission.0-fd8443ae | char.luis_navarro | earnest | wasm en-us+m6 p48 s180 ~serious | 4.45 |
| 7c72bd1e2bfded2d | mission.0-fd8443ae | char.luis_navarro | surprised | wasm en-us+m6 p48 s180 ~startled | 3.71 |
| 7e31c7f7537e2328 | mission.7-6aa4adab | char.luis_navarro | dry | wasm en-us+m6 p48 s180 | 5.11 |
| cf68ff3a4297f283 | mission.0-fd8443ae | char.luis_navarro | earnest | wasm en-us+m6 p48 s180 ~serious | 3.53 |
| db3da7af97e13c46 | mission.0-fd8443ae | char.luis_navarro | earnest | wasm en-us+m6 p48 s180 ~serious | 3.46 |
| 32c6861b150d135a | mission.4-1a3e2fd0 | char.manny_soto | ashamed | wasm en-us+m1 p31 s153 ~sad | 6.67 |
| 9927a0eb9c5e1036 | mission.6-3a7aec81 | char.manny_soto | ashamed | wasm en-us+m1 p31 s153 ~sad | 7.27 |
| be93637c265d822b | mission.5-8fc8b10f | char.manny_soto | nervous | wasm en-us+m1 p31 s153 ~worried | 4.38 |
| 10eb6e1276eb27d3 | mission.5-8fc8b10f | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 4.19 |
| 22c8ac74b54cc631 | mission.2-6d1464a5 | char.marcus_teague | gentle | wasm en-us+m1 p35 s159 ~soft | 1.72 |
| 23ef90281f601305 | mission.5-8fc8b10f | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 4.80 |
| 2d595f3c7b231d69 | mission.1-0a8f20e0 | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 5.35 |
| 337925b0873acf3b | mission.1-0a8f20e0 | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 4.50 |
| 37a20ab38eff3fca | mission.5-8fc8b10f | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 5.68 |
| 3e6de771be6c7a38 | mission.1-0a8f20e0 | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 5.86 |
| 82db414cdddf95a3 | mission.1-0a8f20e0 | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 4.71 |
| bb922a740d6e2117 | mission.2-6d1464a5 | char.marcus_teague | formal | wasm en-us+m1 p35 s159 | 5.73 |
| bcfdeb6ddfdc801c | mission.2-6d1464a5 | char.marcus_teague | gentle | wasm en-us+m1 p35 s159 ~soft | 2.59 |
| 148d25edf665a08a | mission.4-1a3e2fd0 | char.marjorie_kell | low | wasm en-us+f5 p59 s160 | 5.57 |
| 19023745aaf0f672 | mission.4-1a3e2fd0 | char.marjorie_kell | flat | wasm en-us+f5 p59 s160 | 4.42 |
| 34d091273bb39ac4 | mission.5-8fc8b10f | char.marjorie_kell | low | wasm en-us+f5 p59 s160 | 6.56 |
| 55cb52a4af0a3269 | mission.4-1a3e2fd0 | char.marjorie_kell | low | wasm en-us+f5 p59 s160 | 5.35 |
| 6a5b9af686e35f19 | mission.5-8fc8b10f | char.marjorie_kell | low | wasm en-us+f5 p59 s160 | 6.54 |
| 97ed766cd4d68237 | mission.5-8fc8b10f | char.marjorie_kell | flat | wasm en-us+f5 p59 s160 | 4.27 |
| cecb5018505e116f | mission.5-8fc8b10f | char.marjorie_kell | low | wasm en-us+f5 p59 s160 | 7.68 |
| d8dcf924f007a29d | mission.4-1a3e2fd0 | char.marjorie_kell | flat | wasm en-us+f5 p59 s160 | 2.54 |
| f4fe038a93d995e1 | scenes.7-6036dec4 | char.marjorie_kell | shaken | wasm en-us+f5 p59 s160 ~worried | 5.05 |
| 1fc5a76f60bb1640 | scenes.5-fb9c26c1 | char.marty_fence | flat | wasm en-us+klatt p31 s153 | 4.52 |
| 2978aa1dcf9d22f8 | scenes.5-fb9c26c1 | char.marty_fence | flat | wasm en-us+klatt p31 s153 | 5.06 |
| f16eb6b8fc60de5d | scenes.5-fb9c26c1 | char.marty_fence | dry | wasm en-us+klatt p31 s153 | 6.28 |
| 0e974290e82c8d71 | tails.0-87e48ebf | char.maureen_kehoe | brisk | wasm en-us+f1 p65 s170 | 3.90 |
| 149117edb2131f12 | tails.0-87e48ebf | char.maureen_kehoe | dry | wasm en-us+f1 p65 s170 | 5.23 |
| ded8d2be2492f6b5 | scenes.5-fb9c26c1 | char.maureen_kehoe | brisk | wasm en-us+f1 p65 s170 | 5.45 |
| d19ca7ae6e59b6c3 | mission.4-1a3e2fd0 | char.mei_lin_chow | flat | wasm en-us+klatt4 p66 s170 +respell1 | 5.74 |
| da0f04214b5703ee | mission.7-6aa4adab | char.mei_lin_chow | flat | wasm en-us+klatt4 p66 s170 | 3.70 |
| 08bd603f0548e1c2 | mission.7-6aa4adab | char.mi_sook_baek | dry | wasm en-us+f2 p64 s168 | 5.18 |
| 0ac2e0fa29bb4d55 | mission.5-8fc8b10f | char.mi_sook_baek | dry | wasm en-us+f2 p64 s168 | 3.69 |
| 190f1e426439a65b | mission.5-8fc8b10f | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 4.14 |
| 2aad5ccdf44ba70a | scenes.6-3923a7e7 | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 5.54 |
| 2d55b5a6e0c23e6d | mission.7-6aa4adab | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 3.49 |
| 316dc825aa42a26a | mission.5-8fc8b10f | char.mi_sook_baek | dry | wasm en-us+f2 p64 s168 | 5.34 |
| 3ba79b212a8012d2 | mission.5-8fc8b10f | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 2.31 |
| 5f64b6c4dd1dbbb1 | mission.5-8fc8b10f | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 3.96 |
| 6bbdce4e712d8759 | mission.3-89c7fef7 | char.mi_sook_baek | satisfied | wasm en-us+f2 p64 s168 ~proud | 2.74 |
| 7b2898a716b9bc2a | mission.7-6aa4adab | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 5.03 |
| 7c0377efcc361a80 | mission.2-6d1464a5 | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 3.32 |
| 7ed5e40e01d9ed0b | scenes.0-d32e4d77 | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 5.39 |
| a14f744151bc4ad6 | mission.7-6aa4adab | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 3.62 |
| a99996ab97c771a4 | tails.0-87e48ebf | char.mi_sook_baek | dry | wasm en-us+f2 p64 s168 | 1.80 |
| ac14d202d432390d | scenes.6-3923a7e7 | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 4.85 |
| cdd042b3780bfd18 | mission.3-89c7fef7 | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 4.49 |
| e08a224c904f7543 | mission.2-6d1464a5 | char.mi_sook_baek | sharp | wasm en-us+f2 p64 s168 ~crisp | 3.41 |
| ea2fb8ff27afa272 | tails.0-87e48ebf | char.mi_sook_baek | warm | wasm en-us+f2 p64 s168 | 2.59 |
| 462ae784cca54bb3 | scenes.5-fb9c26c1 | char.myrna_pelletier | pleased | wasm en-us+f1 p56 s155 ~warm | 6.58 |
| 8e670833bb3d88a2 | scenes.5-fb9c26c1 | char.myrna_pelletier | dry | wasm en-us+f1 p56 s155 | 5.38 |
| e3c345881ee6e715 | scenes.5-fb9c26c1 | char.myrna_pelletier | indignant | wasm en-us+f1 p56 s155 ~annoyed | 3.32 |
| 013c322f690476d6 | misc.2-01910257 | char.nick_varelas | wry | wasm en-us+m7 p30 s152 | 4.02 |
| 015a2b098a3d1aea | scenes.6-3923a7e7 | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 6.01 |
| 0304a4a624875d23 | misc.1-d84ec30a | char.nick_varelas | rattled | wasm en-us+m7 p30 s152 | 4.04 |
| 031570a086f8822d | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.90 |
| 031fa5d7deba01d6 | mission.6-3a7aec81 | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 5.41 |
| 050493a3dfafacc2 | mission.7-6aa4adab | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 5.82 |
| 0533e71d95ae0994 | misc.2-01910257 | char.nick_varelas | tense | wasm en-us+m7 p30 s152 +respell1 ~worried | 3.96 |
| 053b5041b7362024 | mission.5-8fc8b10f | char.nick_varelas | smooth | wasm en-us+m7 p30 s152 +respell1 ~charming | 4.33 |
| 05d420783ecd2d4b | route.0-2c974b6c | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 2.30 |
| 065a691c7080b9d5 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.85 |
| 0807f0520c8aaa39 | scenes.0-d32e4d77 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.90 |
| 0c5727b4194c90cf | mission.3-89c7fef7 | char.nick_varelas | alarmed | wasm en-us+m7 p30 s152 | 3.37 |
| 0db086488b3eb179 | misc.2-01910257 | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 3.03 |
| 0e147ac55957e51e | tails.0-87e48ebf | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 6.70 |
| 0f4c4b5a824e0541 | tails.0-87e48ebf | char.nick_varelas | humble | wasm en-us+m7 p30 s152 ~soft | 3.66 |
| 0f5d0e5ee6068633 | scenes.0-d32e4d77 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 3.05 |
| 0f8a44af4613bbb4 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.57 |
| 105539381a8ba74b | mission.3-89c7fef7 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 +respell1 ~cheerful | 4.47 |
| 10cb78fd2ee31c4e | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.85 |
| 118d637d03640794 | mission.6-3a7aec81 | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 5.89 |
| 123fa0e7e0ef3200 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.83 |
| 128d4406723b0c2b | scenes.6-3923a7e7 | char.nick_varelas | wry | wasm en-us+m7 p30 s152 | 3.25 |
| 12cd95f97fef0c02 | misc.2-01910257 | char.nick_varelas | bitter | wasm en-us+m7 p30 s152 ~sad | 3.01 |
| 135c1d917f562d2c | mission.4-1a3e2fd0 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 1.06 |
| 13e7a9a72f577b10 | mission.4-1a3e2fd0 | char.nick_varelas | cold | wasm en-us+m7 p30 s152 | 2.78 |
| 1603654d7ad87c96 | misc.2-01910257 | char.nick_varelas | flat | wasm en-us+m7 p30 s152 | 2.47 |
| 175fdeab0968c9fa | mission.4-1a3e2fd0 | char.nick_varelas | honest | wasm en-us+m7 p30 s152 ~serious | 6.32 |
| 1876c0d7eb60af0e | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.54 |
| 19ddb442c6636f4d | mission.6-3a7aec81 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 6.50 |
| 1a4b8e455569bad2 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.82 |
| 1b002afdcd37ca70 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.25 |
| 1c1ba69c570c99dd | misc.2-01910257 | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 2.60 |
| 1cfa32c03fafa703 | mission.4-1a3e2fd0 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 5.63 |
| 1d94914b97c840f6 | scenes.0-d32e4d77 | char.nick_varelas | proud | wasm en-us+m7 p30 s152 | 4.50 |
| 1dfe2ec9e33f5666 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.84 |
| 1e014676e0472d47 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.75 |
| 1eb762e9f6d0cd6a | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.95 |
| 2012c02c51093779 | misc.1-d84ec30a | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 4.38 |
| 215cce025585d8c5 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.74 |
| 22c5ab3b834eebf4 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.86 |
| 274e5538e7f3f3f3 | mission.3-89c7fef7 | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 5.29 |
| 27f67561c35c8d04 | misc.2-01910257 | char.nick_varelas | focused | wasm en-us+m7 p30 s152 ~dry | 2.03 |
| 2b396dc77065919e | mission.3-89c7fef7 | char.nick_varelas | weary | wasm en-us+m7 p30 s152 | 4.42 |
| 2bd858f85c0010b7 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.83 |
| 2c481b8936e9c6a4 | mission.4-1a3e2fd0 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 5.88 |
| 2ea034e88c2ba901 | mission.5-8fc8b10f | char.nick_varelas | startled | wasm en-us+m7 p30 s152 | 0.81 |
| 2eea18cfa1872a3c | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.51 |
| 2f682163d2a9b7ec | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.20 |
| 31c333ad2debde9a | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.89 |
| 32a1e5cfcc6c3204 | mission.7-6aa4adab | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 6.90 |
| 32b371efa113f3c8 | tails.0-87e48ebf | char.nick_varelas | gentle | wasm en-us+m7 p30 s152 ~soft | 2.72 |
| 32cbd63dd5d6574c | scenes.5-fb9c26c1 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 6.42 |
| 3450b9666c1b57f9 | mission.4-1a3e2fd0 | char.nick_varelas | low | wasm en-us+m7 p30 s152 +respell1 | 6.28 |
| 3479a1eb31d4b234 | mission.5-8fc8b10f | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 6.65 |
| 34a921b3b4f9b398 | route.0-2c974b6c | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 2.45 |
| 34ebb98910ae6f7c | mission.7-6aa4adab | char.nick_varelas | honest | wasm en-us+m7 p30 s152 ~serious | 3.86 |
| 368983abbfdeb056 | misc.1-d84ec30a | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 4.28 |
| 3698be92852f757b | scenes.6-3923a7e7 | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 6.32 |
| 37d3e82eb885efad | tails.0-87e48ebf | char.nick_varelas | surprised | wasm en-us+m7 p30 s152 ~startled | 2.72 |
| 390b70f9a3d0c358 | misc.0-e38f8267 | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 3.66 |
| 396cfd1d584addb6 | scenes.0-d32e4d77 | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 6.52 |
| 3ab79ad45ba23d51 | mission.3-89c7fef7 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 +respell1 | 5.65 |
| 3ae42eaaf3602fe1 | mission.4-1a3e2fd0 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 6.21 |
| 3b31e2e44b103367 | mission.5-8fc8b10f | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 6.18 |
| 3c4e5004b9efe9db | mission.7-6aa4adab | char.nick_varelas | firm | wasm en-us+m7 p30 s152 ~serious | 5.98 |
| 3cc092cd3cabe178 | mission.3-89c7fef7 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 5.36 |
| 3dc107f8796c95e7 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.08 |
| 3f9ee7440f70c061 | mission.6-3a7aec81 | char.nick_varelas | firm | wasm en-us+m7 p30 s152 ~serious | 3.20 |
| 40037f7a4e6caa43 | mission.4-1a3e2fd0 | char.nick_varelas | honest | wasm en-us+m7 p30 s152 ~serious | 4.62 |
| 4022dc29dd84cb56 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.84 |
| 420bf1e4ebf6baa5 | misc.0-e38f8267 | char.nick_varelas | cold | wasm en-us+m7 p30 s152 | 4.22 |
| 4402e6e88fcdda73 | scenes.0-d32e4d77 | char.nick_varelas | awkward | wasm en-us+m7 p30 s152 ~worried | 4.02 |
| 4491fb1a4d38b9fd | misc.2-01910257 | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 1.77 |
| 44ee01fb3b3c05fa | tails.0-87e48ebf | char.nick_varelas | wry | wasm en-us+m7 p30 s152 | 4.15 |
| 462f95088a6a4fd1 | mission.4-1a3e2fd0 | char.nick_varelas | impressed | wasm en-us+m7 p30 s152 ~annoyed | 3.44 |
| 4754fa2f1039e4d6 | mission.7-6aa4adab | char.nick_varelas | calm | wasm en-us+m7 p30 s152 ~dry | 5.18 |
| 4798356a34ae9e61 | mission.4-1a3e2fd0 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.41 |
| 47a5c9f065d98a5f | mission.3-89c7fef7 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 3.07 |
| 47f650b242349535 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.86 |
| 48249f6e73f3663b | mission.6-3a7aec81 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.31 |
| 4866e77ed6a163d3 | barks.3-8a09841a | char.nick_varelas | panicked | wasm en-us+m7 p30 s152 +dir | 2.55 |
| 4b69fd083bfdc227 | mission.5-8fc8b10f | char.nick_varelas | unconvincing | wasm en-us+m7 p30 s152 ~dry | 4.66 |
| 4c1c33d88adbab83 | misc.2-01910257 | char.nick_varelas | rattled | wasm en-us+m7 p30 s152 | 4.80 |
| 4d014fbeae6fb97b | tails.0-87e48ebf | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 3.87 |
| 4e0b837484419b1b | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.62 |
| 4ee8deb9c5979382 | mission.3-89c7fef7 | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 2.03 |
| 51b7d00d812e1f5c | scenes.6-3923a7e7 | char.nick_varelas | shy | wasm en-us+m7 p30 s152 | 1.96 |
| 526cebe7ca180e76 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.78 |
| 54b6f1593e237cf0 | barks.16-8a60d302 | char.nick_varelas | groggy | wasm en-us+m7 p30 s152 ~weary +dir | 4.67 |
| 5630ef40d0930d29 | mission.5-8fc8b10f | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.09 |
| 582220b3bce8b3be | mission.3-89c7fef7 | char.nick_varelas | urgent | wasm en-us+m7 p30 s152 | 2.25 |
| 586cb788eedd5d6b | mission.6-3a7aec81 | char.nick_varelas | proud | wasm en-us+m7 p30 s152 | 4.54 |
| 589910da0ccf1795 | mission.5-8fc8b10f | char.nick_varelas | sheepish | wasm en-us+m7 p30 s152 ~dry | 3.32 |
| 5993a8d46748df9b | misc.1-d84ec30a | char.nick_varelas | rattled | wasm en-us+m7 p30 s152 | 2.13 |
| 59c11635e7965008 | mission.5-8fc8b10f | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 6.40 |
| 5bc5d5bf06605292 | mission.6-3a7aec81 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 4.22 |
| 5c5af8e3cd2dab82 | scenes.4-096642da | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 5.10 |
| 5dc38394ac5807c5 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.77 |
| 5f8cbf9fb1a77af2 | mission.4-1a3e2fd0 | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 2.54 |
| 5f9e782675bd81e3 | mission.3-89c7fef7 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 4.71 |
| 62437b88e93abac1 | misc.0-e38f8267 | char.nick_varelas | focused | wasm en-us+m7 p30 s152 ~dry | 4.33 |
| 63efad0d8b43d8ec | mission.7-6aa4adab | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 4.84 |
| 648d8fc5b1b51150 | mission.4-1a3e2fd0 | char.nick_varelas | honest | wasm en-us+m7 p30 s152 ~serious | 5.57 |
| 64edb6b6ec82f77f | mission.5-8fc8b10f | char.nick_varelas | cold | wasm en-us+m7 p30 s152 | 2.06 |
| 6633446b7e9c8cfc | mission.3-89c7fef7 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 5.52 |
| 69457ed9e178fdbe | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.79 |
| 6cb7ecbe2a78e361 | scenes.0-d32e4d77 | char.nick_varelas | evasive | wasm en-us+m7 p30 s152 ~quiet | 3.83 |
| 6cf6b39be91589a6 | scenes.7-6036dec4 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 1.90 |
| 6fa7fecab42fd0e3 | scenes.0-d32e4d77 | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 2.87 |
| 72c4d21965a1ac02 | misc.2-01910257 | char.nick_varelas | wry | wasm en-us+m7 p30 s152 | 2.52 |
| 730b2f1aae7448c3 | mission.6-3a7aec81 | char.nick_varelas | weary | wasm en-us+m7 p30 s152 | 1.00 |
| 73fd0249509453f4 | mission.3-89c7fef7 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 4.79 |
| 77c175d9ba94e466 | scenes.7-6036dec4 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 6.41 |
| 7948d6832878bbe2 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.12 |
| 79834381671e06d4 | mission.7-6aa4adab | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 5.17 |
| 7bfae23a940b7bcd | barks.16-8a60d302 | char.nick_varelas | miserable | wasm en-us+m7 p30 s152 ~sad +dir | 3.98 |
| 7cf841aee79c04ad | misc.2-01910257 | char.nick_varelas | cold | wasm en-us+m7 p30 s152 | 2.07 |
| 7e418e0279364545 | mission.7-6aa4adab | char.nick_varelas | uncertain | wasm en-us+m7 p30 s152 ~worried | 4.07 |
| 7ffd31bdc9e32bd0 | mission.7-6aa4adab | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 4.32 |
| 806c96c68b3a5bed | mission.4-1a3e2fd0 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 6.59 |
| 81fbd1d2ebb7c11d | mission.4-1a3e2fd0 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 5.65 |
| 83392e95bcc6c02e | misc.2-01910257 | char.nick_varelas | bitter | wasm en-us+m7 p30 s152 ~sad | 2.74 |
| 8557a47e27503d67 | mission.7-6aa4adab | char.nick_varelas | honest | wasm en-us+m7 p30 s152 ~serious | 5.29 |
| 860dc2e1d1955aee | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.13 |
| 88a955eed61474ed | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.09 |
| 8939eb018e271e02 | mission.7-6aa4adab | char.nick_varelas | ashamed | wasm en-us+m7 p30 s152 ~sad | 2.86 |
| 8b1c62e6676a2ca5 | barks.16-8a60d302 | char.nick_varelas | proud | wasm en-us+m7 p30 s152 +dir | 4.60 |
| 8be4fa7672a0469f | misc.2-01910257 | char.nick_varelas | grim | wasm en-us+m7 p30 s152 ~cold | 2.45 |
| 8bfff7d9eaf28cc6 | mission.5-8fc8b10f | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 2.03 |
| 8d345b661333d961 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.93 |
| 8dd0206a104f8277 | mission.7-6aa4adab | char.nick_varelas | humble | wasm en-us+m7 p30 s152 ~soft | 4.72 |
| 8f495d1a41dd9327 | tails.0-87e48ebf | char.nick_varelas | ashamed | wasm en-us+m7 p30 s152 ~sad | 7.14 |
| 9019e8441621d3c3 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 3.01 |
| 972a70b3f6fbc462 | mission.4-1a3e2fd0 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 3.66 |
| 975c4de1b4a72722 | scenes.6-3923a7e7 | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 0.71 |
| 989034d72d43d082 | scenes.4-096642da | char.nick_varelas | cold | wasm en-us+m7 p30 s152 | 4.11 |
| 990927880b94fa69 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.65 |
| 9a28a7f11d3fd9b0 | tails.0-87e48ebf | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 0.80 |
| 9be39d46f31cd93b | mission.4-1a3e2fd0 | char.nick_varelas | shaken | wasm en-us+m7 p30 s152 ~worried | 4.79 |
| 9cd644413ea13da8 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.96 |
| 9cfc8bee03c66b81 | scenes.4-096642da | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 2.88 |
| 9dd57bc3c98aa49a | scenes.0-d32e4d77 | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 4.54 |
| 9e22e595b16b5a68 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.89 |
| 9e938dbaa78c8823 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.71 |
| a1bec1cccafde9e3 | mission.7-6aa4adab | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 6.30 |
| a225d6710f4d310e | scenes.4-096642da | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.62 |
| a2519d77556e679c | mission.5-8fc8b10f | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 4.19 |
| a4a33853e4120680 | scenes.0-d32e4d77 | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 5.27 |
| a5530cb85e87e245 | tails.0-87e48ebf | char.nick_varelas | firm | wasm en-us+m7 p30 s152 ~serious | 4.95 |
| a66faed69e270f7b | misc.2-01910257 | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 4.21 |
| a6b95b0dca54c2ea | tails.0-87e48ebf | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 3.65 |
| aa030fd2649d8e67 | mission.3-89c7fef7 | char.nick_varelas | surprised | wasm en-us+m7 p30 s152 ~startled | 3.68 |
| aabe2c8f704f394e | misc.2-01910257 | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 2.98 |
| aad10c916a0cd004 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.80 |
| ade90068a9b4b867 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.74 |
| b10d3919975addda | mission.3-89c7fef7 | char.nick_varelas | proud | wasm en-us+m7 p30 s152 | 2.74 |
| b1a5fcd90c7a74c4 | scenes.6-3923a7e7 | char.nick_varelas | thoughtful | wasm en-us+m7 p30 s152 | 4.96 |
| b1aaa00d28039fa0 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.14 |
| b1c5e9bd98052ad6 | mission.3-89c7fef7 | char.nick_varelas | deciding | wasm en-us+m7 p30 s152 ~serious | 6.94 |
| b4acd7641a3b7b03 | scenes.0-d32e4d77 | char.nick_varelas | amused | wasm en-us+m7 p30 s152 ~friendly | 2.06 |
| b5302503a84df81e | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.83 |
| b559cb92a7201f2d | mission.3-89c7fef7 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 4.08 |
| b751b6ac941bd14f | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.74 |
| b768a46f1fd605d0 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.75 |
| b807d95d9caab0ea | mission.7-6aa4adab | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 6.10 |
| b89d4877d8b5e1f4 | mission.3-89c7fef7 | char.nick_varelas | grim | wasm en-us+m7 p30 s152 ~cold | 4.63 |
| b995939fa2f425f6 | scenes.5-fb9c26c1 | char.nick_varelas | excited | wasm en-us+m7 p30 s152 ~urgent | 4.61 |
| ba1368d0cbd06aa5 | mission.6-3a7aec81 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 2.42 |
| ba6c8a43ec455bf8 | mission.6-3a7aec81 | char.nick_varelas | direct | wasm en-us+m7 p30 s152 ~serious | 6.66 |
| bd03048ce7dca195 | mission.6-3a7aec81 | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 5.40 |
| bf10ba488300eb6d | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.95 |
| bf150b5cf2c50791 | mission.6-3a7aec81 | char.nick_varelas | proud | wasm en-us+m7 p30 s152 | 1.89 |
| bf7db7587c0e8467 | scenes.5-fb9c26c1 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 7.41 |
| bfae84f7b34bb4b2 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.18 |
| c3b14d13292d9748 | misc.2-01910257 | char.nick_varelas | dry | wasm en-us+m7 p30 s152 | 3.21 |
| c3bf1f18d9d9c687 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.87 |
| c420c3b1371010bc | misc.2-01910257 | char.nick_varelas | rueful | wasm en-us+m7 p30 s152 +respell1 ~sad | 4.94 |
| c4c85b2db6e79ab4 | mission.4-1a3e2fd0 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 11.33 |
| c5358ff7d0baad6e | tails.0-87e48ebf | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 2.27 |
| c728e3c08e5582ef | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.93 |
| c9605aaf7a68fdf8 | mission.3-89c7fef7 | char.nick_varelas | urgent | wasm en-us+m7 p30 s152 | 1.25 |
| ca77692687579021 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.82 |
| cb3c62ba942cc91f | misc.2-01910257 | char.nick_varelas | rueful | wasm en-us+m7 p30 s152 ~sad | 3.29 |
| cb40049c7ea8f1eb | scenes.5-fb9c26c1 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 7.04 |
| ccaacd379236baec | scenes.6-3923a7e7 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 7.03 |
| ccdd3a4cb46beec9 | mission.3-89c7fef7 | char.nick_varelas | joking | wasm en-us+m7 p30 s152 ~cheerful | 3.22 |
| cceb55640df01bb3 | misc.2-01910257 | char.nick_varelas | flat | wasm en-us+m7 p30 s152 | 2.81 |
| ced3362273f04d77 | scenes.7-6036dec4 | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 4.51 |
| cef6142b4c225afa | tails.0-87e48ebf | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 4.13 |
| cf90ace1a0d230c2 | misc.2-01910257 | char.nick_varelas | flat | wasm en-us+m7 p30 s152 | 2.29 |
| cfd93d5ba1befbce | mission.3-89c7fef7 | char.nick_varelas | startled | wasm en-us+m7 p30 s152 | 3.28 |
| d2e61575acb5eaf4 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.83 |
| d32ad701edd41b12 | misc.2-01910257 | char.nick_varelas | flat | wasm en-us+m7 p30 s152 | 3.17 |
| d3b4647bd5bd64ca | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.74 |
| d3eff88ebb79277d | misc.2-01910257 | char.nick_varelas | tense | wasm en-us+m7 p30 s152 ~worried | 1.97 |
| d49ad2b020de5c43 | tails.0-87e48ebf | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 5.76 |
| d4a04456d3e95201 | barks.16-8a60d302 | char.nick_varelas | dry | wasm en-us+m7 p30 s152 +dir | 4.11 |
| d4fc318df39ac872 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.98 |
| d5abacdfab11a950 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.60 |
| d5c2cbc9d7390d7c | mission.3-89c7fef7 | char.nick_varelas | evasive | wasm en-us+m7 p30 s152 ~quiet | 6.92 |
| d6b0b5f026450519 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.77 |
| d6dff17a425f1fc7 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.81 |
| d71133f5078d1f9c | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.21 |
| da81bec7aa83e144 | scenes.6-3923a7e7 | char.nick_varelas | ashamed | wasm en-us+m7 p30 s152 ~sad | 2.74 |
| dab20579729d7386 | misc.2-01910257 | char.nick_varelas | rueful | wasm en-us+m7 p30 s152 ~sad | 4.28 |
| ddf27ed6c84d5c9f | misc.1-d84ec30a | char.nick_varelas | grim | wasm en-us+m7 p30 s152 ~cold | 5.00 |
| df7f25d2260c80f3 | mission.5-8fc8b10f | char.nick_varelas | puzzled | wasm en-us+m7 p30 s152 ~worried | 1.64 |
| e09683b3a3617fd4 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.77 |
| e201cf0de64ccb06 | mission.4-1a3e2fd0 | char.nick_varelas | quiet | wasm en-us+m7 p30 s152 | 1.96 |
| e3f7dd8d217fc7aa | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.85 |
| e480d322baae2f71 | mission.3-89c7fef7 | char.nick_varelas | cold | wasm en-us+m7 p30 s152 | 4.63 |
| e4bd90242052ea65 | scenes.0-d32e4d77 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 6.14 |
| e4e37555dcf2aca6 | misc.2-01910257 | char.nick_varelas | grim | wasm en-us+m7 p30 s152 ~cold | 4.41 |
| e584e56bd4c89f32 | mission.4-1a3e2fd0 | char.nick_varelas | tired | wasm en-us+m7 p30 s152 | 1.84 |
| e6a53c4f39cdd0aa | mission.4-1a3e2fd0 | char.nick_varelas | evasive | wasm en-us+m7 p30 s152 ~quiet | 3.99 |
| e8e214f028f15bdd | misc.2-01910257 | char.nick_varelas | flat | wasm en-us+m7 p30 s152 | 2.75 |
| e9556ed94e033af6 | mission.4-1a3e2fd0 | char.nick_varelas | warm | wasm en-us+m7 p30 s152 | 4.90 |
| e9d206eaf6bfa5e1 | tails.0-87e48ebf | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 5.33 |
| ea77079ad44b1443 | mission.6-3a7aec81 | char.nick_varelas | low | wasm en-us+m7 p30 s152 | 6.35 |
| eb7a1e8bc0961bb8 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.96 |
| ec51af71acd00cb2 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.50 |
| ec58746fede6a3aa | scenes.0-d32e4d77 | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.64 |
| f0d1383efad77e75 | mission.5-8fc8b10f | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 4.24 |
| f2d51ada0bb810eb | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.67 |
| f3493a3d42d20f08 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.85 |
| f629103386c7847c | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 0.64 |
| f66fa3ccc4403ae3 | mission.3-89c7fef7 | char.nick_varelas | incredulous | wasm en-us+m7 p30 s152 ~annoyed | 4.85 |
| f67a41459a7919f6 | tails.1-0e127cb3 | char.nick_varelas | expansive | wasm en-us+m7 p30 s152 ~cheerful | 1.22 |
| f6a44af3b0c63f28 | mission.6-3a7aec81 | char.nick_varelas | honest | wasm en-us+m7 p30 s152 ~serious | 3.12 |
| f7487bdb7b5f177c | scenes.0-d32e4d77 | char.nick_varelas | humble | wasm en-us+m7 p30 s152 ~soft | 2.65 |
| f9ab7186c87f7787 | mission.7-6aa4adab | char.nick_varelas | ashamed | wasm en-us+m7 p30 s152 ~sad | 7.93 |
| fa056184a983740f | scenes.7-6036dec4 | char.nick_varelas | humble | wasm en-us+m7 p30 s152 ~soft | 5.99 |
| fa1cda64b5b541b9 | mission.4-1a3e2fd0 | char.nick_varelas | wry | wasm en-us+m7 p30 s152 | 3.88 |
| fdb3972a35c67727 | scenes.0-d32e4d77 | char.nick_varelas | inner | wasm en-us+m7 p30 s152 | 6.08 |
| fdda8765e5725fb2 | barks.16-8a60d302 | char.nick_varelas | worried | wasm en-us+m7 p30 s152 +dir | 2.97 |
| fdec3e9945ef0fb0 | mission.5-8fc8b10f | char.nick_varelas | charming | wasm en-us+m7 p30 s152 | 4.83 |
| ffc4336916e380e2 | misc.0-e38f8267 | char.nick_varelas | bitter | wasm en-us+m7 p30 s152 ~sad | 4.95 |
| 03015fe7d0105f32 | mission.5-8fc8b10f | char.nora_finch | rapid | wasm en-us+f3 p60 s164 ~urgent | 4.28 |
| 7618e432f3eaa1d5 | mission.7-6aa4adab | char.nora_finch | rapid | wasm en-us+f3 p60 s164 ~urgent | 4.34 |
| aca7f5da8c923f45 | mission.7-6aa4adab | char.nora_finch | rapid | wasm en-us+f3 p60 s164 ~urgent | 3.59 |
| b9e536eb4244c2a8 | scenes.4-096642da | char.nora_finch | rapid | wasm en-us+f3 p60 s164 ~urgent | 2.81 |
| c54c8c6f7bcd64f8 | mission.7-6aa4adab | char.nora_finch | rapid | wasm en-us+f3 p60 s164 ~urgent | 4.05 |
| 6948e9804869542f | tails.0-87e48ebf | char.obadiah_vane | satisfied | wasm en-us+klatt p28 s150 ~proud | 7.46 |
| ce6bc0b52f570ab4 | tails.0-87e48ebf | char.obadiah_vane | conspiratorial | wasm en-us+klatt p28 s150 ~quiet | 5.15 |
| d58ea838a50143c9 | tails.0-87e48ebf | char.obadiah_vane | booming | wasm en-us+klatt p28 s150 ~cheerful | 4.35 |
| 018268690ff1126c | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.98 |
| 069eae36e8d49fd5 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.70 |
| 09283b2a85b5f3eb | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.49 |
| 09b6fc1e2f69f459 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.99 |
| 0b7338d7f38d33f8 | scenes.6-3923a7e7 | char.odessa_pruitt | moved | wasm en-us+f2 p49 s144 ~sad | 7.07 |
| 0c74380004cec0fd | mission.6-3a7aec81 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 5.37 |
| 0cb0476528efb138 | mission.7-6aa4adab | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 6.74 |
| 0ce4b1f459e1bdbb | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.10 |
| 106524801b9dc817 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.98 |
| 1b95eea8d0a2a9d1 | mission.4-1a3e2fd0 | char.odessa_pruitt | grieving | wasm en-us+f2 p49 s144 ~sad | 7.51 |
| 1bee973a663f686d | mission.0-fd8443ae | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 5.41 |
| 1d21da14484296d5 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| 1e39e0e05ac2c86d | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| 21fd0f06d1be9b8d | scenes.0-d32e4d77 | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 2.75 |
| 26bfea70f54ed8d1 | scenes.6-3923a7e7 | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 6.18 |
| 2af18ae9286ab58a | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.95 |
| 2b7777efd539e0d2 | mission.7-6aa4adab | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 4.92 |
| 2d41e9271fad0b46 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 2.86 |
| 2dd7c50c77498cbf | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.46 |
| 2e3fa3a5bbd31886 | scenes.6-3923a7e7 | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 2.14 |
| 2e8a773df5a877ec | mission.4-1a3e2fd0 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 7.00 |
| 34cf77ac958a8a71 | mission.7-6aa4adab | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 5.86 |
| 36ed282e1558928d | scenes.6-3923a7e7 | char.odessa_pruitt | level | wasm en-us+f2 p49 s144 | 2.28 |
| 377c2c6df4cba1ac | mission.4-1a3e2fd0 | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 4.90 |
| 3a184b4e3f3836f3 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| 3bd9978a358be035 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.99 |
| 4066ebf57de024fc | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 4.05 |
| 437c2b25223a674e | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| 471c8c37bceca340 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.08 |
| 472de801a06ed34c | scenes.0-d32e4d77 | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 6.22 |
| 49d900c66402913b | mission.7-6aa4adab | char.odessa_pruitt | proud | wasm en-us+f2 p49 s144 | 2.74 |
| 509e06cc54f10cad | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.38 |
| 53310d764ab67b87 | mission.7-6aa4adab | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 3.51 |
| 573fe4148a9f4d59 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.47 |
| 58422d13153717e4 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| 58b586b3d9a2383a | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| 5aeffc9c92acea5b | scenes.6-3923a7e7 | char.odessa_pruitt | quiet | wasm en-us+f2 p49 s144 | 6.43 |
| 5b3ba4927aca36af | mission.0-fd8443ae | char.odessa_pruitt | proud | wasm en-us+f2 p49 s144 | 4.56 |
| 5c240fb5161a8372 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.07 |
| 5d367d704b38e337 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.18 |
| 5d44ea8ab3bc46e7 | scenes.6-3923a7e7 | char.odessa_pruitt | quiet | wasm en-us+f2 p49 s144 | 9.18 |
| 5fb0af8e3f77dfef | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.20 |
| 623c084d5e9aca82 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.08 |
| 67005d5f5280fda2 | mission.7-6aa4adab | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 3.30 |
| 6f02a85919061266 | scenes.6-3923a7e7 | char.odessa_pruitt | gentle | wasm en-us+f2 p49 s144 ~soft | 5.02 |
| 72fce1b2d046cdbb | mission.7-6aa4adab | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 3.98 |
| 73d1b81302fd4d08 | mission.0-fd8443ae | char.odessa_pruitt | shaken | wasm en-us+f2 p49 s144 ~worried | 5.66 |
| 75178dff002ae07e | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.78 |
| 7a19c63540d15b82 | scenes.6-3923a7e7 | char.odessa_pruitt | suspicious | wasm en-us+f2 p49 s144 ~worried | 6.06 |
| 7a39a7a87198e111 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| 7b10179fc0764a64 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.30 |
| 8032896b13ae056e | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.08 |
| 803eeee6420c8ca7 | mission.7-6aa4adab | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 2.57 |
| 81f3d7bdd3ac5f7a | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.28 |
| 873cd63a79f47cf9 | mission.7-6aa4adab | char.odessa_pruitt | proud | wasm en-us+f2 p49 s144 | 6.08 |
| 87c1a49faf4841ba | scenes.6-3923a7e7 | char.odessa_pruitt | gentle | wasm en-us+f2 p49 s144 ~soft | 6.63 |
| 88ad2f6c2e7ff34b | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.40 |
| 88fb7e7891f6240b | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.20 |
| 8a825d23df4c454e | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.97 |
| 8bdeb536ce840053 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.49 |
| 8cb25f352143299a | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| 8d7353323df1f773 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.98 |
| 8df3fc2ba3e76d8c | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.10 |
| 948695ad0e6e4cd0 | mission.7-6aa4adab | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 5.75 |
| 96db55ca15978549 | mission.7-6aa4adab | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 4.64 |
| 987a3a9939b4b690 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| 98f817b28089c34b | tails.1-0e127cb3 | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 2.57 |
| 9e35c83ea65e317b | mission.4-1a3e2fd0 | char.odessa_pruitt | quiet | wasm en-us+f2 p49 s144 | 2.29 |
| a1ae3b60e4387731 | scenes.0-d32e4d77 | char.odessa_pruitt | quiet | wasm en-us+f2 p49 s144 | 6.59 |
| a3b97e0fddc0638e | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.94 |
| a425970f18c2be10 | mission.5-8fc8b10f | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 4.77 |
| a5ac7967ddfa6e60 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| a5dbe7704cbf74cb | mission.4-1a3e2fd0 | char.odessa_pruitt | urgent | wasm en-us+f2 p49 s144 | 6.23 |
| a6998eb790de0938 | mission.5-8fc8b10f | char.odessa_pruitt | quiet | wasm en-us+f2 p49 s144 | 5.43 |
| a6fc88cc1c5f8f1f | mission.7-6aa4adab | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 5.34 |
| aa8a464d1f1d03c4 | misc.3-3eb9ea71 | char.odessa_pruitt | neutral | wasm en-us+f2 p49 s144 | 4.04 |
| b0571f2e2ced5af1 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.10 |
| b67f9b193f150118 | tails.1-0e127cb3 | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 0.90 |
| b79422db86bf3286 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.10 |
| bafeeb3e50950659 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.46 |
| bb226a0a5dc8b1f1 | scenes.6-3923a7e7 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 6.13 |
| bb3f987ad8f1b249 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.20 |
| c29939c0b68a2873 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.60 |
| c456673673fa6e4f | mission.0-fd8443ae | char.odessa_pruitt | worried | wasm en-us+f2 p49 s144 | 4.31 |
| c49d54ea21ebdf7f | mission.7-6aa4adab | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 6.19 |
| c5225013b2013560 | mission.7-6aa4adab | char.odessa_pruitt | moved | wasm en-us+f2 p49 s144 ~sad | 5.86 |
| c78cec5514d712aa | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| c7c26323653df09a | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.06 |
| c86d1ec69b90b8e9 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| ca3d3fe0239db769 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.70 |
| cae945c2fd95f663 | mission.7-6aa4adab | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 6.33 |
| cbe7b0dce276f31b | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| cc2dc3be75d62cd1 | mission.0-fd8443ae | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 6.51 |
| cdc96eb161188a56 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.80 |
| ce4b66fd8477c7f4 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.88 |
| d1cf96e481d64445 | scenes.0-d32e4d77 | char.odessa_pruitt | formal | wasm en-us+f2 p49 s144 | 5.53 |
| d488646d5b23bed4 | mission.0-fd8443ae | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 5.25 |
| d601bc5af860725f | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| d899ff8cd12a48e9 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.90 |
| d990b69a2b64dee7 | mission.0-fd8443ae | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 5.55 |
| db2d7d888ac50a6d | mission.4-1a3e2fd0 | char.odessa_pruitt | worried | wasm en-us+f2 p49 s144 | 5.19 |
| e0fb1b86d150ef2b | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.10 |
| e189785cb214ee61 | mission.0-fd8443ae | char.odessa_pruitt | worried | wasm en-us+f2 p49 s144 | 4.71 |
| e3c6e3c90fef1e58 | scenes.6-3923a7e7 | char.odessa_pruitt | level | wasm en-us+f2 p49 s144 | 7.02 |
| e49849f621e3854d | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.70 |
| eef24c37adc251c2 | mission.7-6aa4adab | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 4.18 |
| f08b671881accdef | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| f147774804067593 | misc.2-01910257 | char.odessa_pruitt | fierce | wasm en-us+f2 p49 s144 | 4.06 |
| f1be13844f356fdf | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.08 |
| f2a5d9c89ab70093 | mission.7-6aa4adab | char.odessa_pruitt | dry | wasm en-us+f2 p49 s144 | 3.28 |
| f57b02b689fdb5ff | mission.7-6aa4adab | char.odessa_pruitt | cold | wasm en-us+f2 p49 s144 | 5.06 |
| f5883d041082b45b | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.00 |
| f647a5ca9c7b083d | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 0.98 |
| f723b1b093cf94e7 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.08 |
| fc5cdc7ae3a26571 | mission.0-fd8443ae | char.odessa_pruitt | firm | wasm en-us+f2 p49 s144 ~serious | 6.55 |
| fd94e1046e5df839 | mission.6-3a7aec81 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 5.22 |
| fe913feeb91173a3 | tails.1-0e127cb3 | char.odessa_pruitt | steady | wasm en-us+f2 p49 s144 ~dry | 1.40 |
| 205ec73877c84c8d | scenes.5-fb9c26c1 | char.otto_krause | gentle | wasm en-us+m4 p37 s160 ~soft | 5.75 |
| 455cc508f1c7d6f7 | scenes.5-fb9c26c1 | char.otto_krause | gentle | wasm en-us+m4 p37 s160 ~soft | 5.56 |
| 9af4feebf42b6e00 | scenes.5-fb9c26c1 | char.otto_krause | quiet | wasm en-us+m4 p37 s160 | 5.65 |
| fc5eef125fdb28ed | scenes.5-fb9c26c1 | char.otto_krause | gentle | wasm en-us+m4 p37 s160 ~soft | 3.88 |
| 0cc9dcef6c6613d0 | mission.1-0a8f20e0 | char.pat_kearney | contempt | wasm en-us+m6 p28 s150 ~cold | 4.67 |
| 1434c46ef2a34799 | mission.6-3a7aec81 | char.pat_kearney | gruff | wasm en-us+m6 p28 s150 | 4.61 |
| 1803f7eb3d11d7b2 | mission.6-3a7aec81 | char.pat_kearney | quiet | wasm en-us+m6 p28 s150 | 6.33 |
| 2005af16bdc36b89 | scenes.6-3923a7e7 | char.pat_kearney | gruff | wasm en-us+m6 p28 s150 | 5.81 |
| 4bab6d8cfe880819 | mission.1-0a8f20e0 | char.pat_kearney | gruff | wasm en-us+m6 p28 s150 | 6.05 |
| 61ad51267c45cf2f | mission.6-3a7aec81 | char.pat_kearney | gruff | wasm en-us+m6 p28 s150 | 4.86 |
| 79bc016118683744 | mission.6-3a7aec81 | char.pat_kearney | gruff | wasm en-us+m6 p28 s150 | 5.02 |
| 863a5343b9e447a4 | scenes.6-3923a7e7 | char.pat_kearney | low | wasm en-us+m6 p28 s150 | 7.13 |
| 9754460aebfc7c75 | mission.1-0a8f20e0 | char.pat_kearney | gruff | wasm en-us+m6 p28 s150 | 5.69 |
| 98927d7d4c647368 | mission.1-0a8f20e0 | char.pat_kearney | quiet | wasm en-us+m6 p28 s150 | 4.21 |
| b36eebdcd90a09fd | mission.6-3a7aec81 | char.pat_kearney | quiet | wasm en-us+m6 p28 s150 | 7.16 |
| d5221abf12701088 | scenes.6-3923a7e7 | char.pat_kearney | wry | wasm en-us+m6 p28 s150 | 5.53 |
| de572902e60057c9 | scenes.6-3923a7e7 | char.pat_kearney | low | wasm en-us+m6 p28 s150 | 5.93 |
| f822e2ec71b390dd | scenes.6-3923a7e7 | char.pat_kearney | quiet | wasm en-us+m6 p28 s150 | 7.95 |
| 72cf7600823e137d | scenes.7-6036dec4 | char.pier17_detective | hard | wasm en-us+m7 p42 s170 +film1949 ~cold | 1.85 |
| e05f161ca526e7bf | scenes.7-6036dec4 | char.pier17_detective | hard | wasm en-us+m7 p42 s170 +film1949 ~cold | 1.40 |
| 15b2bf77c20b3bfe | mission.2-6d1464a5 | char.ray_bauer | low | wasm en-us+m4 p34 s159 | 5.48 |
| 3e2ab356773e79b1 | scenes.0-d32e4d77 | char.ray_bauer | nervous | wasm en-us+m4 p34 s159 ~worried | 4.25 |
| 9025103cc78baef9 | mission.5-8fc8b10f | char.ray_bauer | nervous | wasm en-us+m4 p34 s159 ~worried | 4.99 |
| b60a5c0242517ff5 | mission.2-6d1464a5 | char.ray_bauer | nervous | wasm en-us+m4 p34 s159 ~worried | 5.57 |
| b88684f6c638d47d | mission.2-6d1464a5 | char.ray_bauer | nervous | wasm en-us+m4 p34 s159 ~worried | 4.56 |
| e3192069aeff30e4 | mission.2-6d1464a5 | char.ray_bauer | nervous | wasm en-us+m4 p34 s159 ~worried | 3.82 |
| e8991503f1924dda | mission.5-8fc8b10f | char.ray_bauer | nervous | wasm en-us+m4 p34 s159 ~worried | 6.92 |
| 1f9782d66539d497 | mission.3-89c7fef7 | char.ricky_vail | ashamed | wasm en-us+klatt p38 s167 ~sad | 7.05 |
| 4cc1f49525758b84 | mission.3-89c7fef7 | char.ricky_vail | jittery | wasm en-us+klatt p38 s167 ~worried | 4.26 |
| 9dc62f1db7af0a32 | mission.3-89c7fef7 | char.ricky_vail | jittery | wasm en-us+klatt p38 s167 ~worried | 5.18 |
| 2ae3149a2fee91c1 | mission.2-6d1464a5 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 5.77 |
| 2d54f2e53547ce48 | scenes.0-d32e4d77 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 6.54 |
| 342b9b3726810b9e | scenes.0-d32e4d77 | char.rita_haines | pleased | wasm en-us+klatt4 p58 s159 ~warm | 5.06 |
| 383067641ed08f4f | scenes.0-d32e4d77 | char.rita_haines | pleased | wasm en-us+klatt4 p58 s159 ~warm | 5.78 |
| 3b63aa3b7b4f9bac | scenes.0-d32e4d77 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 5.47 |
| 4a45c41aeff588bf | scenes.0-d32e4d77 | char.rita_haines | pleased | wasm en-us+klatt4 p58 s159 ~warm | 4.46 |
| 58cf67cc4251709b | scenes.0-d32e4d77 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 5.61 |
| 5dd076c1bd59bab6 | mission.2-6d1464a5 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 5.83 |
| 5e5ea8027646b2a1 | scenes.0-d32e4d77 | char.rita_haines | pleased | wasm en-us+klatt4 p58 s159 ~warm | 4.68 |
| 5eb31053560d2de2 | mission.2-6d1464a5 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 2.86 |
| 61d3052bd41a5252 | misc.1-d84ec30a | char.rita_haines | amused | wasm en-us+klatt4 p58 s159 ~friendly | 2.31 |
| 6635a8eb5f9145f0 | scenes.6-3923a7e7 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 3.27 |
| 6dab5e219964eb02 | scenes.0-d32e4d77 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 6.17 |
| 6e29cbe16f765c6e | scenes.6-3923a7e7 | char.rita_haines | fond | wasm en-us+klatt4 p58 s159 ~soft | 3.68 |
| 6f98cf489224315d | scenes.5-fb9c26c1 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 6.78 |
| 771b41b7b8dea158 | mission.2-6d1464a5 | char.rita_haines | calm | wasm en-us+klatt4 p58 s159 ~dry | 3.32 |
| 853e1919b8bbd934 | mission.5-8fc8b10f | char.rita_haines | grave | wasm en-us+klatt4 p58 s159 | 6.89 |
| 86ae4b6ed94e1fd5 | mission.7-6aa4adab | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 5.29 |
| 87b68041c2938976 | mission.2-6d1464a5 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 4.89 |
| 8941a35e138bf96f | mission.6-3a7aec81 | char.rita_haines | cold | wasm en-us+klatt4 p58 s159 | 5.80 |
| 8bb55a5e12a87013 | scenes.0-d32e4d77 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 6.85 |
| 8bf296e2def67083 | tails.0-87e48ebf | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 3.57 |
| 9202dbf5785fc3b2 | tails.0-87e48ebf | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 3.52 |
| b035f3f2e7367a6b | mission.5-8fc8b10f | char.rita_haines | quiet | wasm en-us+klatt4 p58 s159 | 4.32 |
| b38be6faee126d0d | mission.2-6d1464a5 | char.rita_haines | low | wasm en-us+klatt4 p58 s159 | 5.28 |
| c1477be85c768721 | scenes.6-3923a7e7 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 4.78 |
| c850a0c002900d63 | mission.1-0a8f20e0 | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 4.46 |
| ca3ba18bc3d0cfc4 | mission.3-89c7fef7 | char.rita_haines | low | wasm en-us+klatt4 p58 s159 | 5.73 |
| d4c8f9a8de94c20d | scenes.0-d32e4d77 | char.rita_haines | dry | wasm en-us+klatt4 p58 s159 | 5.83 |
| d64345b6de4a69f1 | tails.0-87e48ebf | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 4.83 |
| d7643d9202c1357f | scenes.0-d32e4d77 | char.rita_haines | low | wasm en-us+klatt4 p58 s159 | 3.52 |
| e8e90f536a82d414 | scenes.0-d32e4d77 | char.rita_haines | pleased | wasm en-us+klatt4 p58 s159 ~warm | 5.45 |
| f53eec075c55e32a | misc.1-d84ec30a | char.rita_haines | warm | wasm en-us+klatt4 p58 s159 | 2.99 |
| f6152d8321884184 | mission.2-6d1464a5 | char.rita_haines | low | wasm en-us+klatt4 p58 s159 | 4.62 |
| fd7a9d65ce940968 | mission.3-89c7fef7 | char.rita_haines | warning | wasm en-us+klatt4 p58 s159 ~urgent | 3.80 |
| 1d7e74f2b9765357 | scenes.7-6036dec4 | char.rizo_147 | moved | wasm en-us+m3 p39 s168 ~sad | 6.14 |
| 3487a765d61c62c6 | scenes.7-6036dec4 | char.rizo_147 | intense | wasm en-us+m3 p39 s168 ~serious | 4.47 |
| 39eb965f8f9265e6 | scenes.7-6036dec4 | char.rizo_147 | intense | wasm en-us+m3 p39 s168 ~serious | 4.34 |
| 6f46e425ae413bba | misc.1-d84ec30a | char.rizo_147 | crushed | wasm en-us+m3 p39 s168 | 2.78 |
| 708cd4e3cbabc1bc | misc.1-d84ec30a | char.rizo_147 | excited | wasm en-us+m3 p39 s168 ~urgent | 3.31 |
| 04bcee79747ee4d8 | mission.6-3a7aec81 | char.ruth_calloway | whisper | wasm en-us+klatt4 p68 s174 ~whisper | 5.30 |
| 079ae2c23dad5b6d | mission.6-3a7aec81 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 5.02 |
| 14fabbd906dfbdce | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 3.76 |
| 286093f6d347f3c7 | scenes.5-fb9c26c1 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 4.40 |
| 378f5e1150902a70 | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 4.48 |
| 3fdd7fa6e289393d | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 4.03 |
| 45cd9966562cf225 | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 3.75 |
| 49887b905addd4df | mission.3-89c7fef7 | char.ruth_calloway | interested | wasm en-us+klatt4 p68 s174 ~cheerful | 3.80 |
| 4bc51aa64d195a49 | mission.3-89c7fef7 | char.ruth_calloway | shaken | wasm en-us+klatt4 p68 s174 ~worried | 4.13 |
| 59f3a36312019ba6 | scenes.5-fb9c26c1 | char.ruth_calloway | satisfied | wasm en-us+klatt4 p68 s174 ~proud | 4.93 |
| 6bb6dfcfdfdbb628 | scenes.5-fb9c26c1 | char.ruth_calloway | dry | wasm en-us+klatt4 p68 s174 | 2.82 |
| 6cd98ed376db3056 | mission.6-3a7aec81 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 2.96 |
| 8a432f9324a59b24 | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 4.69 |
| 92cf771906f40a10 | mission.6-3a7aec81 | char.ruth_calloway | cold | wasm en-us+klatt4 p68 s174 | 3.92 |
| a3426eb0994b5639 | mission.3-89c7fef7 | char.ruth_calloway | relieved | wasm en-us+klatt4 p68 s174 ~warm | 5.90 |
| a9d181c30e6fa526 | mission.6-3a7aec81 | char.ruth_calloway | dry | wasm en-us+klatt4 p68 s174 | 5.35 |
| ab99a03b236711ee | mission.7-6aa4adab | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 3.88 |
| bb431b9793591c68 | mission.3-89c7fef7 | char.ruth_calloway | cold | wasm en-us+klatt4 p68 s174 | 4.36 |
| cc64f11d65837fee | mission.6-3a7aec81 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 3.69 |
| d88aceafbc144840 | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 2.69 |
| dfbc6826142496ab | mission.7-6aa4adab | char.ruth_calloway | dry | wasm en-us+klatt4 p68 s174 | 3.62 |
| ebca34f681fe238b | mission.7-6aa4adab | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 4.26 |
| f19102c947ec0100 | mission.3-89c7fef7 | char.ruth_calloway | evasive | wasm en-us+klatt4 p68 s174 ~quiet | 1.27 |
| f1b7208032c9302b | mission.3-89c7fef7 | char.ruth_calloway | crisp | wasm en-us+klatt4 p68 s174 | 3.68 |
| ff946c09fa8d46aa | mission.3-89c7fef7 | char.ruth_calloway | dry | wasm en-us+klatt4 p68 s174 | 3.65 |
| 6b873b8b282a6da8 | mission.1-0a8f20e0 | char.sam_feld | weary | wasm en-us+m4 p26 s146 | 8.04 |
| 74a2f17f47f6f87c | mission.1-0a8f20e0 | char.sam_feld | weary | wasm en-us+m4 p26 s146 | 6.90 |
| 80dc4be3aca6a386 | scenes.0-d32e4d77 | char.sam_feld | weary | wasm en-us+m4 p26 s146 | 6.79 |
| 8a7f942b197594b6 | mission.1-0a8f20e0 | char.sam_feld | weary | wasm en-us+m4 p26 s146 | 5.65 |
| f54b30a7bc304c8a | scenes.7-6036dec4 | char.sam_feld | relieved | wasm en-us+m4 p26 s146 ~warm | 7.97 |
| 083a22f89a8db64f | mission.3-89c7fef7 | char.stavros_kallis | cutting | wasm en-us+m6 p38 s163 ~cold | 3.85 |
| 2f0b67bf9a1743d2 | mission.3-89c7fef7 | char.stavros_kallis | cutting | wasm en-us+m6 p38 s163 ~cold | 5.05 |
| 35f9da82959e9119 | mission.3-89c7fef7 | char.stavros_kallis | courtly | wasm en-us+m6 p38 s163 ~formal | 3.67 |
| 997c4c2f55131fae | mission.3-89c7fef7 | char.stavros_kallis | courtly | wasm en-us+m6 p38 s163 ~formal | 4.75 |
| a77130bc16e1fccf | mission.3-89c7fef7 | char.stavros_kallis | cutting | wasm en-us+m6 p38 s163 ~cold | 5.10 |
| c47b364624f7bee1 | mission.3-89c7fef7 | char.stavros_kallis | courtly | wasm en-us+m6 p38 s163 ~formal | 4.38 |
| f81319fc94fe0df5 | scenes.0-d32e4d77 | char.stavros_kallis | courtly | wasm en-us+m6 p38 s163 ~formal | 4.49 |
| 00d81e31db8cd3d8 | misc.0-e38f8267 | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 3.52 |
| 0244cdddc08aa614 | scenes.5-fb9c26c1 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 1.80 |
| 03693420d7281e15 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.30 |
| 0481bf494205797a | mission.0-fd8443ae | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 3.72 |
| 04b43e58b8bed215 | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 2.17 |
| 04f480515c0ea332 | misc.1-d84ec30a | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 3.35 |
| 05770179b72f6b5a | misc.2-01910257 | char.teddy_arce | wry | wasm en-us+m2 p44 s168 | 2.10 |
| 06ead6d05708a1b3 | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.71 |
| 08245e4e884e5fa3 | mission.0-fd8443ae | char.teddy_arce | gentle | wasm en-us+m2 p44 s168 ~soft | 4.86 |
| 093ff0d6163a6311 | scenes.6-3923a7e7 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.77 |
| 09c44f0f038f3754 | mission.1-0a8f20e0 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 1.63 |
| 0a5cf87a6a5fc17d | scenes.0-d32e4d77 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 2.79 |
| 0a70a642dee880bf | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 0.60 |
| 0a900b2235cd2869 | mission.4-1a3e2fd0 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.51 |
| 0b54a0d58fd93cc6 | mission.1-0a8f20e0 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.69 |
| 0b823b6465794281 | scenes.5-fb9c26c1 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 1.70 |
| 0e2e4e1c50ca75a1 | mission.0-fd8443ae | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 4.05 |
| 0e621f643a60c5ef | mission.0-fd8443ae | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.23 |
| 0e7aba1c517cdb85 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.00 |
| 0f24d2a67ed2d895 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 5.71 |
| 0fa9ddcba6c59abc | mission.6-3a7aec81 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 6.38 |
| 0fdb4b5fa7feaf96 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.00 |
| 10e96c8810f2d2f3 | mission.6-3a7aec81 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.00 |
| 1114b9b392abb22a | mission.6-3a7aec81 | char.teddy_arce | decisive | wasm en-us+m2 p44 s168 ~serious | 6.59 |
| 12752d23dd845b26 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.89 |
| 134d119a4e81221d | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.14 |
| 13d1f5673b330d68 | mission.1-0a8f20e0 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 2.36 |
| 14e6946bb643843c | mission.7-6aa4adab | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 1.51 |
| 157220c4df4cc31f | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.94 |
| 159f09b2ae1e1497 | tails.0-87e48ebf | char.teddy_arce | decided | wasm en-us+m2 p44 s168 ~serious | 4.77 |
| 15b9ab467405c37b | mission.0-fd8443ae | char.teddy_arce | warm | wasm en-us+m2 p44 s168 +es runs | 1.86 |
| 15d11ce0aaaefe8d | misc.1-d84ec30a | char.teddy_arce | focused | wasm en-us+m2 p44 s168 ~dry | 3.38 |
| 178d9be781110724 | misc.1-d84ec30a | char.teddy_arce | focused | wasm en-us+m2 p44 s168 ~dry | 4.23 |
| 1817adfe8fc51b9f | mission.5-8fc8b10f | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.19 |
| 1a70d7452d0f1248 | mission.6-3a7aec81 | char.teddy_arce | moved | wasm en-us+m2 p44 s168 ~sad | 1.61 |
| 1aa32d83cce8c136 | scenes.7-6036dec4 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.45 |
| 1c728a0367fee920 | misc.2-01910257 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.69 |
| 1cd0a9d876b1aeff | scenes.0-d32e4d77 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 4.39 |
| 1cf5b3f96ce20200 | misc.2-01910257 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.31 |
| 1d4a6aaf24c959e8 | barks.16-8a60d302 | char.teddy_arce | miserable | wasm en-us+m2 p44 s168 ~sad +dir | 5.79 |
| 1ec15b20f3e701a1 | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 3.00 |
| 1ee449074ff64658 | tails.0-87e48ebf | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.42 |
| 1ee9410740dd4d8a | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.58 |
| 200d687189c26420 | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.00 |
| 21411719fb1d517a | mission.4-1a3e2fd0 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.81 |
| 216ae325d758adf0 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.50 |
| 227e5a8158e4fe46 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.32 |
| 2374416b2c793fd0 | misc.2-01910257 | char.teddy_arce | firm | wasm en-us+m2 p44 s168 ~serious | 4.06 |
| 23bbba933c56f964 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.41 |
| 2537a2683de6da81 | mission.7-6aa4adab | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 5.72 |
| 2658712feedbedbc | misc.2-01910257 | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 3.87 |
| 26e48fcfd1945db2 | scenes.6-3923a7e7 | char.teddy_arce | gentle | wasm en-us+m2 p44 s168 ~soft | 3.98 |
| 2705eba3e3ca0fae | mission.0-fd8443ae | char.teddy_arce | probing | wasm en-us+m2 p44 s168 ~dry | 2.35 |
| 276425b41823ba25 | scenes.0-d32e4d77 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 3.60 |
| 27bff2e3e40fa830 | mission.5-8fc8b10f | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 2.50 |
| 28e87e7f04cb177c | mission.3-89c7fef7 | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 0.80 |
| 29dd6851ba4c4744 | misc.1-d84ec30a | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 3.63 |
| 29f5e4bcb3aead9d | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.93 |
| 2a2856eba1c87616 | misc.2-01910257 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.36 |
| 2b87b08aee13f7fd | scenes.5-fb9c26c1 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.20 |
| 2c5d3bbcea5f7611 | scenes.5-fb9c26c1 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 2.08 |
| 2dcefedf22eb87ca | mission.7-6aa4adab | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.51 |
| 2e4fa19d217f327c | mission.1-0a8f20e0 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.60 |
| 2e76ebd9f3b1e976 | mission.5-8fc8b10f | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.91 |
| 2e7cfa7d8a78cb68 | misc.0-e38f8267 | char.teddy_arce | focused | wasm en-us+m2 p44 s168 ~dry | 2.67 |
| 2efd4ab57dc0e4e8 | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.10 |
| 30f314b34eef095c | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.73 |
| 31a8efe7694c3848 | mission.3-89c7fef7 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.99 |
| 3337a6ab6817fd08 | misc.0-e38f8267 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.14 |
| 33e8a20f9e2b6d44 | misc.1-d84ec30a | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 2.80 |
| 34ab8deeeb62d2c5 | mission.6-3a7aec81 | char.teddy_arce | decisive | wasm en-us+m2 p44 s168 ~serious | 4.72 |
| 34cae3d72ff1ab7e | mission.4-1a3e2fd0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.42 |
| 35d85d646c4a0047 | barks.3-8a09841a | char.teddy_arce | hollow | wasm en-us+m2 p44 s168 ~sad +dir | 4.96 |
| 3653c0d002f99c83 | barks.16-8a60d302 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 +dir | 4.65 |
| 370e79fddd53c27e | misc.2-01910257 | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 1.90 |
| 3aa2fbcf902487e8 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.07 |
| 3b3aaf47c9bb943e | mission.5-8fc8b10f | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.02 |
| 3b5e9868214f3951 | scenes.6-3923a7e7 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.09 |
| 3fa0509c9b404db9 | scenes.0-d32e4d77 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.00 |
| 41691a46cba04dd7 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.61 |
| 418f1dbb84440dba | misc.1-d84ec30a | char.teddy_arce | rueful | wasm en-us+m2 p44 s168 ~sad | 3.52 |
| 4194c631517b3ffc | misc.1-d84ec30a | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 3.80 |
| 420e95a58cad177c | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.09 |
| 44ce0e349dd27471 | mission.5-8fc8b10f | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.46 |
| 45b3ab5858c427cb | misc.2-01910257 | char.teddy_arce | embarrassed | wasm en-us+m2 p44 s168 | 3.22 |
| 460243cbdfb00908 | mission.0-fd8443ae | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 3.85 |
| 466c7238cb94663d | mission.0-fd8443ae | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 3.94 |
| 471712cb85170276 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.43 |
| 48054e72464ff5bb | misc.2-01910257 | char.teddy_arce | rueful | wasm en-us+m2 p44 s168 ~sad | 3.10 |
| 4a90b74be2567452 | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.30 |
| 4b68cf4839326b41 | misc.1-d84ec30a | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.53 |
| 4b9ba1132b125958 | misc.1-d84ec30a | char.teddy_arce | focused | wasm en-us+m2 p44 s168 ~dry | 4.26 |
| 4bf9b074ce177727 | misc.1-d84ec30a | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 4.09 |
| 4c3ed1a923a81e9e | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.73 |
| 4cc3b8bffe315804 | scenes.0-d32e4d77 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 3.90 |
| 4d7ddcdde14ef4ca | mission.7-6aa4adab | char.teddy_arce | warm | wasm en-us+m2 p44 s168 +es runs | 6.12 |
| 4ecc61ccc8ccd4bf | scenes.7-6036dec4 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 8.55 |
| 4ee2cd087cb0f82d | barks.3-8a09841a | char.teddy_arce | dry | wasm en-us+m2 p44 s168 +dir | 3.75 |
| 4f7eb227eb7e4390 | tails.0-87e48ebf | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 1.70 |
| 5093aa4a28978969 | scenes.6-3923a7e7 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.54 |
| 526909cd7ca75cae | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.30 |
| 537af5c6d0d00089 | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.86 |
| 549695501042bfe5 | mission.3-89c7fef7 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.65 |
| 55907253430a333a | mission.1-0a8f20e0 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.95 |
| 5627ae080d51314b | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.19 |
| 5761ee2c023b7bf3 | mission.6-3a7aec81 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.62 |
| 57961350494ac3e9 | scenes.5-fb9c26c1 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.54 |
| 5886e4b9e965bdc4 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.11 |
| 59ee58b741df970e | scenes.4-096642da | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 1.60 |
| 5b1d1c071be263fe | misc.1-d84ec30a | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 2.88 |
| 5b63b187d2dc0c84 | mission.1-0a8f20e0 | char.teddy_arce | deadpan | wasm en-us+m2 p44 s168 ~dry | 4.07 |
| 5bb17a976dad1f42 | misc.2-01910257 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.92 |
| 5d4f7a5c71e0210f | scenes.5-fb9c26c1 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 2.92 |
| 5d96003415b48f31 | tails.0-87e48ebf | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.80 |
| 5e03066bb7b07f40 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.89 |
| 5f17ab9e82ba5253 | mission.4-1a3e2fd0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.06 |
| 5f40db853cf9d6c0 | tails.0-87e48ebf | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.03 |
| 602d9faa5dbe218f | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.86 |
| 606634bde922eb04 | scenes.6-3923a7e7 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.84 |
| 6392ec75e4fe1bbe | tails.0-87e48ebf | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 4.46 |
| 63dd5b8c6ecb67c3 | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.56 |
| 64e48cfd1003a22c | tails.0-87e48ebf | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 3.49 |
| 666bd3a9ed8dc4cc | mission.2-6d1464a5 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 2.35 |
| 66be68e3936f1f44 | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 0.70 |
| 670471193d5c4c4e | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.00 |
| 68271b0f5f8c2b7c | misc.2-01910257 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 2.69 |
| 69dbc3489b987e43 | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 3.52 |
| 69e73bae0eb52689 | barks.3-8a09841a | char.teddy_arce | shaken | wasm en-us+m2 p44 s168 ~worried +dir | 3.19 |
| 6a586701e0f26bcc | misc.2-01910257 | char.teddy_arce | rueful | wasm en-us+m2 p44 s168 ~sad | 4.32 |
| 6a8fad385857f26f | scenes.6-3923a7e7 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.28 |
| 6b5d732f8039fa92 | mission.0-fd8443ae | char.teddy_arce | honest | wasm en-us+m2 p44 s168 ~serious | 3.26 |
| 6d31f6ae34f0ef09 | misc.2-01910257 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 3.91 |
| 6de5181da8690c26 | misc.0-e38f8267 | char.teddy_arce | rueful | wasm en-us+m2 p44 s168 ~sad | 3.82 |
| 6f021e3501b72b32 | mission.5-8fc8b10f | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 5.48 |
| 703fb9a2dc3d8b71 | scenes.0-d32e4d77 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 5.23 |
| 70f5e956373bb53d | mission.0-fd8443ae | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.76 |
| 7131aaf40fe30c83 | mission.6-3a7aec81 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 5.40 |
| 71cbce51f0ba6552 | mission.0-fd8443ae | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.56 |
| 7225f36b01f360c2 | barks.3-8a09841a | char.teddy_arce | cold | wasm en-us+m2 p44 s168 +dir | 2.69 |
| 7324623a2b106a77 | scenes.7-6036dec4 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.29 |
| 7338c2f7647a95fe | misc.3-3eb9ea71 | char.teddy_arce | neutral | wasm en-us+m2 p44 s168 | 3.31 |
| 73713581fc842da6 | misc.2-01910257 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.85 |
| 7401ed7dc562cd62 | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 3.27 |
| 74b0a7778fb01508 | mission.1-0a8f20e0 | char.teddy_arce | firm | wasm en-us+m2 p44 s168 ~serious | 4.61 |
| 757baa11dc6ba430 | mission.3-89c7fef7 | char.teddy_arce | curious | wasm en-us+m2 p44 s168 ~friendly | 1.70 |
| 758ba55adae55301 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.86 |
| 7679bb6f4d05e08a | mission.0-fd8443ae | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 4.24 |
| 767f9bd0e0498e27 | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.24 |
| 76d13a810c58d976 | misc.1-d84ec30a | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 3.38 |
| 7857bfbf5f85cf02 | misc.0-e38f8267 | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 2.37 |
| 78e7592da2c85f38 | misc.2-01910257 | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 2.53 |
| 79d90667e7eae220 | misc.1-d84ec30a | char.teddy_arce | disgusted | wasm en-us+m2 p44 s168 ~cold | 4.33 |
| 7abd3ff1d472f786 | tails.0-87e48ebf | char.teddy_arce | low | wasm en-us+m2 p44 s168 | 3.94 |
| 7ae66202d9b4f4a5 | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.68 |
| 7b65c025ef73138a | tails.0-87e48ebf | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 4.79 |
| 7bf910ed48ce1f76 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.36 |
| 7c6fa66f660c2ffc | mission.5-8fc8b10f | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.60 |
| 7da0d5d36c7a28e8 | misc.1-d84ec30a | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 2.55 |
| 7e38bbad09daf95a | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.33 |
| 7e9c2d4fccda780a | tails.0-87e48ebf | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.61 |
| 8074f62360248e9c | tails.0-87e48ebf | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 5.67 |
| 80902e9f0e115976 | mission.7-6aa4adab | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.31 |
| 80b6454e3d1827bd | mission.6-3a7aec81 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.56 |
| 829765850051b7dc | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.02 |
| 8357e0d461639a7b | misc.2-01910257 | char.teddy_arce | focused | wasm en-us+m2 p44 s168 ~dry | 2.48 |
| 838692b04207be1f | mission.1-0a8f20e0 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.50 |
| 83d84b9938722ada | mission.1-0a8f20e0 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.47 |
| 83e1ab8ca19e0177 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.06 |
| 8563d0f5148bc412 | mission.2-6d1464a5 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 2.56 |
| 86614640d195884b | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.33 |
| 881f9053f32c8f04 | tails.0-87e48ebf | char.teddy_arce | low | wasm en-us+m2 p44 s168 | 5.02 |
| 8b572ab67e8fea4d | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.98 |
| 8c37b6fdcf4b4b80 | misc.3-3eb9ea71 | char.teddy_arce | neutral | wasm en-us+m2 p44 s168 | 4.06 |
| 8e474a32d08484f5 | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.91 |
| 8e6b1092c66683a3 | misc.2-01910257 | char.teddy_arce | wry | wasm en-us+m2 p44 s168 | 3.63 |
| 8feac01336edfa74 | misc.2-01910257 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 3.18 |
| 92fe8cf318c656da | mission.1-0a8f20e0 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 1.70 |
| 93838ce9e587a9c8 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.65 |
| 9528a407d2fca31e | mission.0-fd8443ae | char.teddy_arce | breathless | wasm en-us+m2 p44 s168 ~urgent | 2.56 |
| 96b1220c9c1dc805 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.68 |
| 990411af7a4720de | mission.4-1a3e2fd0 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.91 |
| 995e83db9efa18f4 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.96 |
| 996126590727f98e | mission.0-fd8443ae | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 2.37 |
| 99a9107035a8e703 | mission.4-1a3e2fd0 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 1.67 |
| 9ac96a90ee6e500f | mission.0-fd8443ae | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 1.28 |
| 9af871117c342270 | tails.0-87e48ebf | char.teddy_arce | low | wasm en-us+m2 p44 s168 | 5.03 |
| 9c2c082779cf5b3a | mission.4-1a3e2fd0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.68 |
| 9f2828fad69bf015 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.19 |
| 9f2843bc2f2a8a4d | scenes.6-3923a7e7 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 1.30 |
| 9fa4b87e4de2b693 | mission.1-0a8f20e0 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 5.89 |
| a20438d368b0daa8 | misc.2-01910257 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 2.58 |
| a37210010ef60812 | misc.1-d84ec30a | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 3.81 |
| a4621613f023d3d6 | mission.6-3a7aec81 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 3.96 |
| a4e2f019f73c78ca | mission.3-89c7fef7 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.70 |
| a5950bc21f776b49 | mission.0-fd8443ae | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 3.11 |
| a6c12cc1642e9aaa | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 5.43 |
| a6d9748130a05600 | mission.5-8fc8b10f | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 4.61 |
| a6dfed33b273d28c | mission.7-6aa4adab | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 5.47 |
| aa66b512f3aa177f | mission.3-89c7fef7 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.40 |
| aa98e545eaca1c10 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.20 |
| aaca95a9d8f838ea | mission.5-8fc8b10f | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.08 |
| ac130e86c5673d1d | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.50 |
| ac7e1235e361c03a | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 2.30 |
| add47dbbb45544b6 | mission.5-8fc8b10f | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.82 |
| ae112d9396ae3128 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.66 |
| ae4853dca5bd8c0d | misc.2-01910257 | char.teddy_arce | rueful | wasm en-us+m2 p44 s168 ~sad | 2.70 |
| aeaeb9c182113682 | mission.2-6d1464a5 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.61 |
| aeaf9607913d004e | mission.0-fd8443ae | char.teddy_arce | evasive | wasm en-us+m2 p44 s168 ~quiet | 2.73 |
| aecef2531b3816b8 | scenes.5-fb9c26c1 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.02 |
| aeed49498ba48576 | misc.2-01910257 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.90 |
| afd231c8bf44b1ab | scenes.0-d32e4d77 | char.teddy_arce | earnest | wasm en-us+m2 p44 s168 ~serious | 4.21 |
| b089cb84baa0f3a5 | mission.0-fd8443ae | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 3.05 |
| b1153ef40e421075 | mission.1-0a8f20e0 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.94 |
| b22f75ef9b954506 | mission.0-fd8443ae | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 3.02 |
| b29eb8fa5cb185bf | misc.0-e38f8267 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.00 |
| b390da984ec44c3b | mission.3-89c7fef7 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.55 |
| b3eb4582aa594cf5 | mission.0-fd8443ae | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.66 |
| b491242bfa273004 | mission.2-6d1464a5 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.83 |
| b686b40ebff6a0b5 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.42 |
| b75b2dc6707ae60f | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.60 |
| b83a53da8a490777 | misc.2-01910257 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.57 |
| b8b85a2848975491 | barks.3-8a09841a | char.teddy_arce | relieved | wasm en-us+m2 p44 s168 ~warm +dir | 4.62 |
| b948edbbffa2bdae | misc.2-01910257 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 4.11 |
| bdbb028c90f2c4eb | barks.16-8a60d302 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 +dir | 3.15 |
| be961623e4d252f4 | tails.0-87e48ebf | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 1.67 |
| bf3c394e7aed510b | misc.2-01910257 | char.teddy_arce | focused | wasm en-us+m2 p44 s168 ~dry | 2.52 |
| bf7f05dce91feca5 | tails.0-87e48ebf | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 1.79 |
| c088ea86db4691a3 | misc.1-d84ec30a | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.60 |
| c118319432155e27 | mission.4-1a3e2fd0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.00 |
| c2ad6c27857eed74 | mission.2-6d1464a5 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.93 |
| c3dbd8a756269e00 | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.21 |
| c472e43b4b277806 | mission.5-8fc8b10f | char.teddy_arce | grateful | wasm en-us+m2 p44 s168 ~soft | 1.62 |
| c4e151efadec0dce | mission.0-fd8443ae | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.46 |
| c53538235316ce54 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.75 |
| c5ff4387a9de2528 | mission.7-6aa4adab | char.teddy_arce | decided | wasm en-us+m2 p44 s168 ~serious | 4.31 |
| c664feb2b06b0cbd | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.80 |
| c6a17136ff8115c1 | barks.16-8a60d302 | char.teddy_arce | groggy | wasm en-us+m2 p44 s168 ~weary +dir | 5.03 |
| c751c1e0792777dd | mission.0-fd8443ae | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.90 |
| c8fa08b6f95cfa65 | misc.2-01910257 | char.teddy_arce | wry | wasm en-us+m2 p44 s168 | 2.81 |
| ca294d6df427cbb4 | mission.4-1a3e2fd0 | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 1.72 |
| cb970c303c49125d | mission.2-6d1464a5 | char.teddy_arce | startled | wasm en-us+m2 p44 s168 | 2.52 |
| cced454769c09184 | mission.0-fd8443ae | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 4.02 |
| d00d6cadadbbbc08 | mission.1-0a8f20e0 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 3.51 |
| d04b02157a23b13c | misc.0-e38f8267 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 2.90 |
| d052ac628bf50383 | mission.2-6d1464a5 | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 4.14 |
| d09ab24a53a7d121 | tails.0-87e48ebf | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 4.95 |
| d16be4ecd4f697cb | mission.3-89c7fef7 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.68 |
| d2f435e3bf4e898a | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.82 |
| d32e63d90f4bd72c | scenes.4-096642da | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.90 |
| d37456fd4c1aee86 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.32 |
| d5fa87889bedb7eb | misc.1-d84ec30a | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 4.74 |
| d6b04af876a8fcb1 | mission.7-6aa4adab | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 5.40 |
| d8ef582b89ade00a | mission.7-6aa4adab | char.teddy_arce | decided | wasm en-us+m2 p44 s168 ~serious | 3.95 |
| d8ffea0e71dccc0f | mission.1-0a8f20e0 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 1.79 |
| d933dd37e153ecaa | mission.0-fd8443ae | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.34 |
| db829c1cb9598773 | tails.0-87e48ebf | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 6.08 |
| dc03ff6f12f35254 | mission.5-8fc8b10f | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 7.29 |
| dd1dd843b1dc0bf2 | mission.2-6d1464a5 | char.teddy_arce | breathless | wasm en-us+m2 p44 s168 ~urgent | 2.49 |
| ddf61733d4e9e88e | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.16 |
| de16a9fbb75aeef2 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.30 |
| df0f7ade472085e1 | misc.1-d84ec30a | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 3.65 |
| e0ad25d04d404f5f | misc.1-d84ec30a | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 3.03 |
| e13a7a9362b09988 | misc.1-d84ec30a | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 5.07 |
| e20a03dc227f4333 | mission.6-3a7aec81 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.95 |
| e3e9184c3367557d | mission.2-6d1464a5 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 5.28 |
| e41583fedb43f09f | mission.5-8fc8b10f | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.48 |
| e44c1da7fbfe6fe0 | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 2.20 |
| e491dc5552785e8e | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.56 |
| e849a880f5a71011 | mission.6-3a7aec81 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.66 |
| e8544bf89bc5d181 | tails.0-87e48ebf | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 4.52 |
| e86e88cfe111e56a | misc.0-e38f8267 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 3.49 |
| e8ea500bf8d12d12 | misc.2-01910257 | char.teddy_arce | grim | wasm en-us+m2 p44 s168 ~cold | 4.24 |
| e904314e701587e5 | mission.1-0a8f20e0 | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 1.10 |
| e998041a120f2585 | mission.4-1a3e2fd0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.98 |
| ea3fe014602412c1 | mission.2-6d1464a5 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 2.25 |
| ea946d6bdb75b868 | mission.6-3a7aec81 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.46 |
| ecdbc88faaf82da6 | misc.1-d84ec30a | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 3.10 |
| ecf5bbf9c8717168 | mission.6-3a7aec81 | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 5.42 |
| eee8feec82d9f7bb | mission.4-1a3e2fd0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.97 |
| ef4518b1dbca4fbe | mission.5-8fc8b10f | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 0.60 |
| ef474a20433d29d5 | mission.7-6aa4adab | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 6.59 |
| ef7e7e87e0982c84 | tails.0-87e48ebf | char.teddy_arce | decided | wasm en-us+m2 p44 s168 ~serious | 4.42 |
| f024d9f149c9aeb0 | mission.3-89c7fef7 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 4.31 |
| f0f074c54249cf3a | mission.5-8fc8b10f | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 1.60 |
| f1a36c62d8a8b58d | mission.6-3a7aec81 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.09 |
| f1ac7144e8111099 | scenes.0-d32e4d77 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.03 |
| f24ee17bfe95e052 | misc.1-d84ec30a | char.teddy_arce | winded | wasm en-us+m2 p44 s168 ~urgent | 2.30 |
| f32d31f97a669e50 | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 4.11 |
| f4457b0068772f69 | mission.7-6aa4adab | char.teddy_arce | flat | wasm en-us+m2 p44 s168 | 2.77 |
| f6a6b44ba20c325c | misc.1-d84ec30a | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 3.82 |
| f728189ba676cf76 | scenes.0-d32e4d77 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 4.25 |
| f7b2ad45063b7e9a | mission.2-6d1464a5 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 6.01 |
| f84a3536dd8bdeb7 | tails.0-87e48ebf | char.teddy_arce | cold | wasm en-us+m2 p44 s168 | 4.92 |
| f968df6325e3dd14 | tails.0-87e48ebf | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 5.66 |
| f976eb328de6a391 | scenes.0-d32e4d77 | char.teddy_arce | warm | wasm en-us+m2 p44 s168 | 3.57 |
| f9a1a6a69ab46b99 | barks.16-8a60d302 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 +dir | 4.67 |
| f9e46efae1aac7e5 | tails.0-87e48ebf | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 5.34 |
| feea02d359188558 | mission.1-0a8f20e0 | char.teddy_arce | tired | wasm en-us+m2 p44 s168 | 5.03 |
| fefa43669c8e3c49 | mission.1-0a8f20e0 | char.teddy_arce | inner | wasm en-us+m2 p44 s168 | 5.14 |
| ff3851a01bda9cd7 | mission.0-fd8443ae | char.teddy_arce | dry | wasm en-us+m2 p44 s168 | 1.80 |
| ff5957e5342f6a6a | mission.4-1a3e2fd0 | char.teddy_arce | quiet | wasm en-us+m2 p44 s168 | 3.75 |
| 04cc6e56c6f34e5b | mission.5-8fc8b10f | char.tina_mercado | breaking | wasm en-us+f2 p65 s171 ~sad | 5.46 |
| 106fab64872f70ad | mission.5-8fc8b10f | char.tina_mercado | quiet | wasm en-us+f2 p65 s171 | 5.18 |
| 1205e698626698f5 | mission.6-3a7aec81 | char.tina_mercado | warm | wasm en-us+f2 p65 s171 | 3.66 |
| 133df4b3f39e5a8e | mission.4-1a3e2fd0 | char.tina_mercado | worried | wasm en-us+f2 p65 s171 | 0.60 |
| 1584ab937e8f4d0c | mission.6-3a7aec81 | char.tina_mercado | sad | wasm en-us+f2 p65 s171 | 5.39 |
| 16f75784f9e88c0d | mission.5-8fc8b10f | char.tina_mercado | low | wasm en-us+f2 p65 s171 | 5.24 |
| 26541644f49daf97 | mission.6-3a7aec81 | char.tina_mercado | warm | wasm en-us+f2 p65 s171 | 5.57 |
| 2778819c80f13753 | scenes.0-d32e4d77 | char.tina_mercado | funny | wasm en-us+f2 p65 s171 ~friendly | 3.78 |
| 279381e7194f8a68 | mission.5-8fc8b10f | char.tina_mercado | breaking | wasm en-us+f2 p65 s171 ~sad | 6.16 |
| 2a8d4bc38fbbb8ec | mission.2-6d1464a5 | char.tina_mercado | low | wasm en-us+f2 p65 s171 | 5.62 |
| 38b4a54b8abfdc54 | mission.5-8fc8b10f | char.tina_mercado | breaking | wasm en-us+f2 p65 s171 ~sad | 5.69 |
| 57e106a858edcca1 | mission.1-0a8f20e0 | char.tina_mercado | awed | wasm en-us+f2 p65 s171 ~worried | 3.08 |
| 5c56ec9f36932996 | scenes.0-d32e4d77 | char.tina_mercado | funny | wasm en-us+f2 p65 s171 ~friendly | 4.03 |
| 63f37c534b59b7ae | scenes.0-d32e4d77 | char.tina_mercado | friendly | wasm en-us+f2 p65 s171 | 4.93 |
| 65943b2d39665c5a | mission.2-6d1464a5 | char.tina_mercado | deflecting | wasm en-us+f2 p65 s171 ~dry | 4.32 |
| 6dd350812e0d6584 | mission.6-3a7aec81 | char.tina_mercado | sad | wasm en-us+f2 p65 s171 | 5.65 |
| 8127116d3cd66b4e | mission.6-3a7aec81 | char.tina_mercado | sad | wasm en-us+f2 p65 s171 | 5.69 |
| 8e3daf6100cd3990 | mission.2-6d1464a5 | char.tina_mercado | scared | wasm en-us+f2 p65 s171 ~panicked | 1.00 |
| 98c8606f0b4477aa | scenes.7-6036dec4 | char.tina_mercado | determined | wasm en-us+f2 p65 s171 ~serious | 4.24 |
| 9a45ea7e6e6dac6f | mission.1-0a8f20e0 | char.tina_mercado | deflecting | wasm en-us+f2 p65 s171 ~dry | 4.26 |
| ac1515dda7dbe6b6 | mission.7-6aa4adab | char.tina_mercado | brave | wasm en-us+f2 p65 s171 ~serious | 5.44 |
| ad1bcea16b5caa8a | scenes.6-3923a7e7 | char.tina_mercado | excited | wasm en-us+f2 p65 s171 ~urgent | 4.13 |
| b4756900d45068bb | mission.4-1a3e2fd0 | char.tina_mercado | teasing | wasm en-us+f2 p65 s171 ~friendly | 1.54 |
| b70fdb77375eecdc | mission.2-6d1464a5 | char.tina_mercado | funny | wasm en-us+f2 p65 s171 ~friendly | 4.27 |
| c36946994b5540fc | mission.6-3a7aec81 | char.tina_mercado | sad | wasm en-us+f2 p65 s171 | 5.58 |
| cf4080f2f4c38407 | scenes.7-6036dec4 | char.tina_mercado | glowing | wasm en-us+f2 p65 s171 ~warm | 3.83 |
| e0d1bcb2b361cb83 | mission.1-0a8f20e0 | char.tina_mercado | funny | wasm en-us+f2 p65 s171 ~friendly | 4.57 |
| 0223aa2153bdf7e4 | mission.0-fd8443ae | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 4.20 |
| 39363def49dccc7e | mission.0-fd8443ae | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 5.49 |
| 42fd484b9cef46c2 | mission.6-3a7aec81 | char.vic_prentiss | broken | wasm en-us+m1 p37 s164 ~sad | 4.26 |
| 57bb82844341f351 | mission.6-3a7aec81 | char.vic_prentiss | sweating | wasm en-us+m1 p37 s164 ~worried | 4.90 |
| 7e133163af190290 | mission.0-fd8443ae | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 5.12 |
| 993590521e8dc601 | mission.1-0a8f20e0 | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 4.43 |
| aa921b22b7d06bb3 | mission.1-0a8f20e0 | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 5.29 |
| c92e7b573fb6f0e8 | mission.0-fd8443ae | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 6.39 |
| e5211390ee09d449 | mission.0-fd8443ae | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 4.21 |
| ebd937a55bde26c0 | mission.1-0a8f20e0 | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 4.41 |
| f898f5b98269ea78 | mission.6-3a7aec81 | char.vic_prentiss | startled | wasm en-us+m1 p37 s164 | 5.29 |
| fdefe6ef5a9496ae | mission.4-1a3e2fd0 | char.vic_prentiss | friendly | wasm en-us+m1 p37 s164 | 5.58 |
| 5589652533f03f14 | tails.0-87e48ebf | char.walter_feeney | whisper | wasm en-us+klatt3 p27 s147 ~whisper | 6.63 |
| 59b292318274490a | tails.0-87e48ebf | char.walter_feeney | low | wasm en-us+klatt3 p27 s147 | 7.04 |
| 7155f6309c4c3fcb | tails.0-87e48ebf | char.walter_feeney | low | wasm en-us+klatt3 p27 s147 | 6.50 |
| 875a45ae9cbb69b9 | tails.0-87e48ebf | char.walter_feeney | precise | wasm en-us+klatt3 p27 s147 ~crisp | 4.80 |
| abe81f28b22add11 | tails.0-87e48ebf | char.walter_feeney | whisper | wasm en-us+klatt3 p27 s147 ~whisper | 5.12 |
| c8974c5b4c4147d2 | tails.0-87e48ebf | char.walter_feeney | precise | wasm en-us+klatt3 p27 s147 ~crisp | 4.87 |
| f30ac34d4c82b4c0 | tails.0-87e48ebf | char.walter_feeney | whisper | wasm en-us+klatt3 p27 s147 ~whisper | 4.45 |
| 073923e43e617c11 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.28 |
| 0db11daec06cfb25 | mission.1-0a8f20e0 | char.walter_hollis | angry | wasm en-us+m3 p33 s154 | 4.76 |
| 11306d3e603cdc81 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.19 |
| 14a68cc5156a3062 | mission.0-fd8443ae | char.walter_hollis | serious | wasm en-us+m3 p33 s154 | 3.35 |
| 1502b3ca3b52e211 | scenes.0-d32e4d77 | char.walter_hollis | cheerful | wasm en-us+m3 p33 s154 | 4.49 |
| 1a04d2c968770a68 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 7.17 |
| 1a6fdf3cc43891cf | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.91 |
| 3af45297e8883152 | mission.0-fd8443ae | char.walter_hollis | cheerful | wasm en-us+m3 p33 s154 | 3.60 |
| 3bc33d4251078eb7 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.58 |
| 3bd135b915c523f4 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.14 |
| 3ca746dd5e7c503a | mission.0-fd8443ae | char.walter_hollis | cheerful | wasm en-us+m3 p33 s154 | 4.28 |
| 51227f0c22db22b1 | mission.0-fd8443ae | char.walter_hollis | cheerful | wasm en-us+m3 p33 s154 | 3.72 |
| 5a884542794b2ad7 | mission.0-fd8443ae | char.walter_hollis | puzzled | wasm en-us+m3 p33 s154 ~worried | 3.69 |
| 5dd7866ca0cce317 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.27 |
| 611a0a5aeac2e4ff | mission.0-fd8443ae | char.walter_hollis | cheerful | wasm en-us+m3 p33 s154 | 3.36 |
| 6d964d3bbb751290 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.06 |
| 712424df473d3624 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.22 |
| 75d1e68bf7d06dac | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 7.01 |
| 91d6bfc26c267ca5 | mission.0-fd8443ae | char.walter_hollis | cheerful | wasm en-us+m3 p33 s154 | 3.23 |
| 94cb83a197381382 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.52 |
| 9b8371d1fb5fd750 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 4.93 |
| a100ec9278289b25 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.61 |
| abaddeaf3018ee60 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.19 |
| b4dfa7d0302ae97d | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.71 |
| c0eff2a6229a000b | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.49 |
| d34f14994ca9c530 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 4.85 |
| da617d3bcc9df638 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 4.86 |
| e1fcbcbe868250dd | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 5.12 |
| fedce76fdbb83e24 | misc.3-3eb9ea71 | char.walter_hollis | warm | wasm en-us+m3 p33 s154 | 6.58 |
| 00c21b7e23ccfe1d | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 2.42 |
| 0bb6d38047ff4387 | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 3.98 |
| 1de4ce116bd4be1c | mission.4-1a3e2fd0 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 2.68 |
| 2c0cfce95ea845e6 | mission.4-1a3e2fd0 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 4.39 |
| 337d6d89120cfb22 | mission.4-1a3e2fd0 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 4.43 |
| 4161fe0574223d52 | mission.3-89c7fef7 | char.yiannis_doukas | low | wasm en-us+m3 p40 s168 | 5.67 |
| ad22972ce8087065 | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 4.71 |
| aef08b0a5760d91f | mission.4-1a3e2fd0 | char.yiannis_doukas | low | wasm en-us+m3 p40 s168 | 4.34 |
| c482b4e917b0ba14 | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 3.21 |
| dac420aa8f9132bb | mission.3-89c7fef7 | char.yiannis_doukas | urgent | wasm en-us+m3 p40 s168 | 3.87 |
| e22aae7d05b34b42 | mission.4-1a3e2fd0 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 1.82 |
| e32d3976bf654533 | mission.3-89c7fef7 | char.yiannis_doukas | low | wasm en-us+m3 p40 s168 | 5.34 |
| ed5a280188b713e6 | mission.4-1a3e2fd0 | char.yiannis_doukas | flat | wasm en-us+m3 p40 s168 | 3.87 |
| f3ae940deeb23832 | mission.4-1a3e2fd0 | char.yiannis_doukas | honest | wasm en-us+m3 p40 s168 ~serious | 5.57 |
| f5f84c12c7ff73cb | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 4.09 |
| f66c1316f79f4b2b | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 4.92 |
| fb8c0d8295043a99 | mission.3-89c7fef7 | char.yiannis_doukas | blunt | wasm en-us+m3 p40 s168 ~crisp | 4.97 |
| fed4b639cab246f6 | mission.4-1a3e2fd0 | char.yiannis_doukas | honest | wasm en-us+m3 p40 s168 ~serious | 6.52 |
| 0027cbdf594578a2 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| 006220f340641050 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.74 |
| 00da71cd2bafb2b8 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 00deba4a80631f5d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 00eb98d2fbec7441 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| 01128978d8344409 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| 013326c7c488d4f6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 0162fa29016cbd6a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 01d1b387e70e6658 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.00 |
| 02129cf40fa6580b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 02289afedb56093b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 024b809f7321fc32 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.89 |
| 02532b3daaaa5a72 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 026ad689d83746a4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 02b6add89e2f0ce3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 02d4c6fe67ae3e9b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 02d96e0d90f6fbde | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.97 |
| 0300c3e6768db749 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| 032e76a1d077a0b6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| 0332f3cf0b2fd500 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 03748d9bb5b58b3a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 037afcfcb547b173 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| 03adebfbca4bdae4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| 03bc210433a52a3d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.01 |
| 03d7eec1c4c4b772 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 0468ea73ad20e0b2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.90 |
| 04757c3d719c8c84 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| 048e62587ed653c7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| 049b10e19d193186 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.14 |
| 04a728b51641dfb2 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 05199f6070974765 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 05561c416067c23e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.70 |
| 05566029beb9d832 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| 057ad564827ea207 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.70 |
| 0585016a6555f261 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 05c2cecc099ba98f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 0619a0f3eaab7cee | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.26 |
| 0631fbf7802ed6c8 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| 0649d50649f22891 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| 0673d8ff0ef4834e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.07 |
| 069653705f2e977d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| 06a2958fc32ff3de | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 06cd82d0c8723b4f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 06cf2aeb71c3087e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| 06d94a7832911d1d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 0719a28664bfb277 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.24 |
| 0719b7b4a727e0a5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 073417a904cd94a6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| 075e8a1e2c14e221 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 07702a52929ba8f9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 0788ff56f634a68d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| 078af945b394eb22 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 07a474514d7e6052 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 07f1fc597c98c750 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.08 |
| 081963c80a18618f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 0819a419ded3e800 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.22 |
| 086bbb3d926d599a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| 086da6840d570d71 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| 0870e8cb1e0f69f6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 08732a6f63fe24ec | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 088649ffc6436826 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 089f6d52a4746e91 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.97 |
| 08d74e58eb958fad | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 0916838fe665c414 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 0919a5ac88467141 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.27 |
| 0923e2f6130fbde1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 09969babd4c06000 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 09a4c6d842d276cd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.10 |
| 09c894b496cc7f99 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 09ef61a9c7736f16 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| 0a0471f113490ce4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| 0a19a73f025aa6ca | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 0a35e2b96db33760 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.88 |
| 0a4826b59fac3c84 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 0a8fa7e97f8d773c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 0ac3e3f0d888a9c1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 0adaebd24cf0381f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 0af2e8aac3f3c8a7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 0afcc9b8c938e08b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 0b364128e402a5b3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 0b430b2a38e79117 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 0ba5d06f0b8bd456 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 0ba8609b428834aa | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 0bad0fcb6d57062a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 0bc4b8dce8fa1b0b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 0bf2ea3d3e07fe30 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 0c19aa65f68311dc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.25 |
| 0c63d1ae4526c2bf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 0cb3b68f368cc400 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 0cba688aca96b75f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| 0cc284dfcd71d764 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 0cd4d6bccdbbae85 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 0ce9091b103eb628 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| 0d19abf89ff59b1d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 0d2b3687c6d33970 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.87 |
| 0d7ad1a677b746c3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| 0d8996d38c4ae612 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.10 |
| 0dd88c70bfa7a8e3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.90 |
| 0dffece31cdd9c96 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.12 |
| 0e19ad8b1a09d0a6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.25 |
| 0e23dde96479bb68 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 0e4140b87606d5b7 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 0ea61ae51de24916 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 0ea8eb232ca06a1e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.40 |
| 0ebc6942a0f2934b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.94 |
| 0f19af1e941e062f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| 0f2ad063276eaa18 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| 0f4703696b33c300 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.00 |
| 0f6aafc1f500c87c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 0f7f561429f68903 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 0f87b828a3d19b99 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| 0f9e21d1034db6e4 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 0fb808f8b47c2ce3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 0fc27deb89262330 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 1019b0b10e323bb8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 101b31f16cf3b06a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 103ff67ba6b42cb4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 10803c323528656d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 10a5a1aabf264341 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.00 |
| 10b1d68907a1aa2a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 10c6640cd969e3fd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 10eb4856bc87bf63 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.86 |
| 1110d7886da92f31 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.05 |
| 1119b244b7a4c4f9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 1122c45e56a601f7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| 1124700fe4b16c26 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.64 |
| 116a9bed082ed58a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.97 |
| 119293980137385b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| 1194654d9019c882 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 11bb442024074085 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 11d291e34e388e96 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 120b7d6cb588d96f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.83 |
| 120d50734003ee6e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 1219b3d731b8fa82 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 121ac1d0a399e117 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 1228c4ca9f6c61f3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 1232e3ebf1e550ce | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| 128390ccda365469 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 129b7d13bc03143c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| 12a7f2ffa67807b6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 12c5e9af372c759c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| 12d527c4c812c381 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.98 |
| 12ea4dc1fbb1f6e8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 1319b56aabcd300b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.31 |
| 1328b5c1f6ad9754 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 13dd215de841b486 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 13ddd24b0f65edbc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 13e2492ae85346dd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| 13f195e81bd22379 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 13ffbeb8da7e049b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.82 |
| 14002ab63659e1a1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 1419b6fd25e16594 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.25 |
| 1437a5f2737c24c3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 143e54a05b83f2df | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 14a2a909b7fe7b7e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 14ad900b75f46384 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| 14bf68a8f7329251 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| 14ce12ded55b3e49 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.07 |
| 14e3c614b802424d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| 15086af4810aa2b3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 1519b890cf53eed5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 153b74cd53db2b7c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 1555097c314457d9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| 15a30a3029680309 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| 15c92e7dbce86992 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 15f00db1ecd50c32 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.84 |
| 1600d300d34563a3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 1619ba234968245e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 16325d4d8c28b57a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| 163661de769d29d1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 16abfe8182ac6226 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 16e86f8198780258 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.81 |
| 17029473a55142f6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.20 |
| 1719bbb6c37c59e7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| 1733d03a1ccb7ff3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 1766af51bb49adbe | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 176c2d6a947d9119 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 176cbf7f68e5dcf8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 176de43d0a14f98c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 1773b7de11051e11 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.34 |
| 17f51d7168639c1c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 1819bd493d908f70 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 182d1fd7c24cfd3e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.77 |
| 186446b952a5b7c0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 18a34b459cc8abb6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 18d56110dc21e497 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 18d7d4066f271c4b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 1919bedce70318b1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 192d0fe21fddee5b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 1941f8679410a196 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.11 |
| 195143390d7018fa | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 195452a6520bb355 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| 196ad5d2ac126521 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 19862de2dbae2c63 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| 1996e92b7d433150 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.31 |
| 19a34cd8ff2db763 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 19ac81561dec677b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 1a0adc4be5f95d5e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 1a19c06f61174e3a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 1a3009b152316800 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 1a564d7edc0e33bf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 1a59ef9e1862553f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 1ac65762b4de07d9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 1acbedc1ec020f50 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.76 |
| 1b032da785c33a28 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 1b19c202db2b83c3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.27 |
| 1b2022adc2fb4960 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 1b43c5d3c4c3dd46 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 1b60e4f4a6108d11 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| 1bb383c3c60d347c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 1bbba9f744e00662 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| 1bbe9ac27d72605f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| 1bcc4709af0bf384 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 1be9005533725d9a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 1c19c395553fb94c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 1c4fb0452c8bdd8e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 1c5ffb6b7e10ffbc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.27 |
| 1c6d07d2ed38081d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.37 |
| 1cc93e0b8ebf3182 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.76 |
| 1ce10f80d8a150a5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 1cedf00292131df3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 1d0504a6402fe48d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.31 |
| 1d10fdd26059a93d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| 1d4ecfdf2172c800 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 1d56b5bd0cd74134 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.71 |
| 1d66b8c38013c518 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.26 |
| 1dc716e7d9a7cd04 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 1dd0f6c2414d1797 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| 1e00a0b33b1adc50 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| 1e03a36e368b88b7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 1e197ead3b86bb72 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 1e344c2e0d915c4d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 1e6faec52b35f4aa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 1e8131490154637c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.20 |
| 1e9714283ec21e03 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| 1e99d6ce947349bd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 1ec55f1f0cf1b5da | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| 1f1dfd758999f290 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 1f5d760d99eaa716 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.09 |
| 1f69ac3e638fe383 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| 1f6ccc1739878940 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 1fce3a64744c9dc3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 1fe0499d1145033e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 1fe82571b6ee8c06 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 20002f9e93aa6e03 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.73 |
| 2025fa3bbe67d68c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 205eb54f1696ff22 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| 2078069d5f924f22 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| 20a4e132de655f97 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 20ead88cb1a66637 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 2113ed52dbc83f73 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 2119cb7416616c69 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 2122a196043bd069 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.79 |
| 21230efa26a141e1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 21251977e095aad6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 215baff279eb7239 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.14 |
| 216239fee33d3783 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.83 |
| 216dd08280190881 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 217cd68c0781d27f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.89 |
| 21964b3b1e31efbe | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 219ee9fa8c0aac29 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| 21c67ecfb23ac0f6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 222d97d3ed7e20da | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.77 |
| 2266c0a229864e59 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 2282bae6696779bf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 2288153800ad247f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 229d69aee98733f1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 22f2290002a20323 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| 2309a7d093668c91 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| 2319ce9a0a89d77b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 2351127c0ea9d463 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 2354706fb842b032 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 2369520811a177af | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| 237085f11f01b864 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 2370e29ceb905509 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.98 |
| 23a565ef3a6b3754 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 23dced9ebf8fc3f5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.89 |
| 24006a534e243e2e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 2419d02d849e0d04 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 24380f288e14ad9f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 2455de2c20b1c675 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.64 |
| 246beb511f9b62b0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 24990335532a4012 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.05 |
| 250d0638b5ebb06f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.02 |
| 2518fb1113b8f930 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.44 |
| 252f2e8d0ad59520 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 254537f2dcb4df0b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 25b9bbb63f05c013 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| 2624072b1633f124 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.75 |
| 2673f49167e0b3a0 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 2694fc2f3593ccb8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 26a0badd05ae326a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.11 |
| 26ed0f7ef5194ee1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 2729d7757def4618 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 272ee322aa6da00d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.83 |
| 273a36f7914447de | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.50 |
| 273b3726aaff9d6f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.25 |
| 27552774f8844b71 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 2769b1600d6a0e47 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 27801cafc7853adc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 2785d858db160f2b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 27c46773ff23ea8c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 27f84d3fc9c9f27e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.01 |
| 282e932edb3de20d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 2838c08c0173760f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| 28600e4ff47cd108 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.31 |
| 286de4a07ff536a9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 289adc40d338d1e1 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 28a3b7980e31cd85 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 28c3ff055e02e64a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 2939934588b5dd8e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 294a3d7adcbe4ef7 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.05 |
| 296c5b5629a94fc1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 297f595b92101a40 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 2984e0bbf4087900 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| 2992904a05ab6b35 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 29ad3d2c92a08a61 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.66 |
| 29c25eb93ab864a6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| 29f9ef3f51cee2da | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.09 |
| 29fc4c29d6e9e3da | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.64 |
| 2a236e7f1fa8a422 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| 2a84e24e85cbd865 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.26 |
| 2a9cd5055b69f718 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| 2aba066d5ab04de6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.87 |
| 2af160ebb7ba54b2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.89 |
| 2b27feb19c280b4c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 2b4ee5e9a3b62e3a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 2b5bd5c292021455 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.22 |
| 2b6cdefbaff35a8c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.26 |
| 2c0d587f4a30c78e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 2c0dab6ae2bd8007 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.18 |
| 2c0f58338f4e31c2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 2c150194e58709a7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 2c4dd0a928cfbce6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.10 |
| 2c4f5806d6d5270f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| 2c6bd2248683997f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 2c715dbc017535bb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 2c8e8a2baffb8ac2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 2cb79629d8f3995a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| 2cedf53af1c5fc59 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.27 |
| 2cfe169d13456ee6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 2d0c33821947a759 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 2d1c6bcbdd7a0d12 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 2d3b2e97d8f6bc58 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| 2d7a59ab5ac91b20 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.23 |
| 2deb76ebad790a1a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.95 |
| 2deda64708d6385a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 2e477bdf942ff512 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.41 |
| 2e8263b278b04c0d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.39 |
| 2eea28c5d7315dde | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 2efdb84fc192c7e6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 2effbcf1cbecbb34 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.91 |
| 2f03be18da2fbdf9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 2f1b1c2d385ebe98 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.73 |
| 2f4d9c0f0999e44e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 2fad097d130ee1ea | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.97 |
| 2fc6d0d5c2657c76 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| 2ffe49dbfc940f64 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 302b453b559ff46e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 30ac83f29685707f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 30b1de4dfd57f39a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 30bdf7a06c9f6253 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.83 |
| 30e26a48a2777b15 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| 3103c13ece58290b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 3113456ea8f410cf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 314a72dee3a0b8b1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| 31692d6655aaa901 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 31b6eadf02ab93be | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 31b8a7c4a3df74eb | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 31bf2b39608dd390 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.87 |
| 324e3dfb9ce4686c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.84 |
| 3250999799ee6088 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.57 |
| 325b7b0cdfa2dc29 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 325f3e41bd52ccc6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.86 |
| 32756d3d39efb5f4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| 327a618a043ba461 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| 328ca30a17f7fbf5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.94 |
| 329451cc003a9f43 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 32a0dc93e8fcb3ee | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| 32ab968ce5a7663b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.25 |
| 32c339b98d597a2e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 33423e8efad65ce9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.23 |
| 3345dad6a0be2d65 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 33857bc8a83fa0a7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 339886fa7d9bbe69 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| 33a8671a938a18a9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 33c33d9fbf580536 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 33d1990cb3103a43 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 33dc9bd7ef71d524 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.80 |
| 33fdfdd3d6d071fa | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| 340d7e6554df7906 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| 341d7f2894b956c7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 342c78247c77f4c9 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.25 |
| 342d418cf2880e69 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| 34638c91bc242f12 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 347a64b06ecfe0bf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 348558639bd82c92 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 349bd879ed5139ec | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.84 |
| 34a96ee0b7c66893 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 34c6b2fa53f70eff | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 34d1e177d3214948 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 34ec0140af51d823 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| 35060bf0d72bd829 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| 35187c4b1514ddaa | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| 35595c69f7aa32f8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| 358565a923d27770 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| 358eb83dc8b50008 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| 35b24b64080714eb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 35b7d983934bc7ac | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| 35b85d34aec57a37 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 35c8b792ba748a17 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 35d353520c8cedb5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 35d3734791727e40 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 35f3965b14c86616 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 36411103a7b1d8ce | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 364fbed4c2e5dfe7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 3657d594b55fa9f7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 36691eb5137935fe | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 3682b69bd54aee38 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 36b8359d299f95c8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| 37154bfbdbc0da66 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.85 |
| 377a6969f4bbab36 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.27 |
| 3790a1045c07e293 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.10 |
| 37a79a8a785f2a9b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| 37c453af2349dcd4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.83 |
| 386dad17142223f0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 3873cff4bc95409f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 38789e7ef373b095 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 389beb6e69f87e01 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 38d78b0de468e608 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 390749fd72a6721c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 3927674299c9139d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 3933ce89cc591050 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.36 |
| 3938cfb574c25a7a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 3956cb623a9f92c1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 396e5ab7b987348e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 3976da5ea0973a57 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 39803b581d3868cd | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 3981f09fd43bc92a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 39c77f8e9c99a619 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 39dd77b972bae040 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.57 |
| 39fd716778898c9c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.17 |
| 3a2c785ae06c1a13 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.90 |
| 3a315bc471f841e1 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.13 |
| 3a49429fdd4b0a18 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 3a908adb11bb43b2 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.71 |
| 3afc51e3c70d042c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| 3b03d0fcf1dee7d5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 3b04c624dc8e1519 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| 3b5b68d04d173f67 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.84 |
| 3b6b35495c99ac48 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| 3b990db6d8bf14f5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 3bb64606e8a8de49 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| 3bfbce76aa4be5c9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| 3c152af84f1b3d77 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 3c1977b95bc4cbce | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 3c56dc5264f375e1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 3ca6a863f6eb082c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 3cb79de3552bb636 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 3cca9886871c8f59 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.80 |
| 3cd205da57bb98b3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.42 |
| 3d1a1e95f02a33fe | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 3d1b6340465871ab | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.41 |
| 3d2b3244e52e76e7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 3d2ea45da9ec19ca | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| 3d4f755cdbaafccf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 3d57db45f441b0da | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 3d7226acfed1797d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| 3d7708c415ce8e1b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 3d8ea4ee88cc67bb | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 3dc1020085649fcb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| 3dd12ed2cb22197f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 3df50498c4f12c9d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.76 |
| 3e11a6c9561f7afe | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.43 |
| 3e2c2e95eadbde20 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 3e42c25387a3c806 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 3e772999082ea4e6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.85 |
| 3e85d622935ddb6f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.93 |
| 3e9129deebde83c5 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 3e9f067776c078a4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 3ef8b1333ac56678 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 3f03d74838ec6569 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 3f0dee525a35c895 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 3f578f9f2013e026 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 3f7a7601c55d577e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.26 |
| 3f8a267df7d6a30e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.26 |
| 3f911a56f9ff4eb7 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 3fd3da606e9421b9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 400d38c047e71223 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 4062ae998c628a8a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 406edfd6e691cec7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 408be88f69573ef2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.44 |
| 40c8c8e3b6cc25da | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 40d3942d744777d6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.21 |
| 40ec172c5ce7240d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 410097fa6e0298bb | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| 41175b50f0dd4985 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.96 |
| 412d1dac9ec9a9cf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 4147e4940420a1ed | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.00 |
| 4173d11e19feabe7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| 419978c1882014c8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 41d2958b90e32aa6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 41d6b1a32161175a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.10 |
| 41dd66e8e1718857 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 41e701a70e99798e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 41f18f032f59c9b2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 4245d19ffd4df478 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.05 |
| 4261c79e6f75c263 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 426513c943b0bd0e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| 42794b68a6fea23d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 42ad2c4cb0ddd0b3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.18 |
| 42ca2265e8c8f066 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 42d4598f6b7557f6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 42dc312ced894d3d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.27 |
| 42face2c65bdc8dd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.19 |
| 430764b5cb995002 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 43096b3dbe86cc94 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.20 |
| 430bd8ceda85e53f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 43270bfa0024c27d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 4328a3c7518d2a1c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 4341b51129d0f9ea | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.77 |
| 439c10c5401b17ac | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| 43fae23879aa2ea9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.97 |
| 448f93e7662b817a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| 450889471c4defa0 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 4535c95a4f9163ab | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.17 |
| 455162ae297df94b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.28 |
| 45a948f9c3f103e2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.27 |
| 45b1f928ea792c81 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| 45bbea8646e18865 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| 45c04299aae013f2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.18 |
| 45ce740474a0a1b3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 45ee61e43e3c3dcf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 46fe702c933c195f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 47062c539c59be02 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| 4729f5abb111d58e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 475e0a977184011e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.05 |
| 476d561705341efa | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.84 |
| 47739049c7efb19e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.28 |
| 47c0b29be39d08d8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 47ea692f596bfa48 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 480657b5b3053cac | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 484d621117aa5e6e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| 485090be550575d5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.85 |
| 4867435248b08efd | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 48898e2a2f9e3d8b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.81 |
| 48b0f4bba8f1c94e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| 4998806e2754a2e9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 49a7846b06b8d8a0 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 4a498976209ec225 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 4a76eba402f63d37 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.88 |
| 4a7dd803a01d766e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 4a8337a9372a9838 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 4a919fb94d1de9ac | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 4a92d1f0e7df9ff7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 4aa6e5ca15db6c29 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| 4af479f1bf1c6cb6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 4b530f6dc0669670 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.97 |
| 4b7ee675762b7c60 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| 4b89d442182f04c9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 4bb69073cadf09f2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 4bf5c8a890d854e1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.32 |
| 4c235b7197d98a18 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.98 |
| 4c24974088102231 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 4c2f247294b15c77 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.80 |
| 4c82fbc1b3522cb8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 4c890f1fe44d3fec | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 4cd346060f8b414d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 4cd4694d303f6f50 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 4d154fc46f6e5169 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 4d486c740ba7dc27 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.81 |
| 4d8cf16d0b278eee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.78 |
| 4dbf22767afd086d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 4dddd73c80ba263d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| 4de69b91f9f9684c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.87 |
| 4deed966caf04ba9 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.26 |
| 4dfd05a4c32a94b1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.98 |
| 4e036cfc55679ab3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.15 |
| 4e3ff472553b21ab | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| 4e750ed79216f6c8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| 4ea04a48ff57ab8b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 4eb941fae7944b35 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 4f27fa6b54c0542a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 4f5cb46668a0acaf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 4f72e95d5496c504 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 4f900ff2f33a0d01 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 4fdcf19652859455 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| 5019ad912b4f7d2a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 504c5b54d9df4d1d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.99 |
| 50544c474b571018 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 50c332daad7d40f9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 510fa9fc8184cebf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 51ab28be4e87a5bf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 51afab02beff5d9f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 51f9e521ff84dd9c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| 522b590ed914cdab | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 5261449bc1232df4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 52761be59fcbe0b8 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.28 |
| 529014ab7925d778 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 52cfe52f0c8528f0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 53512cdd78fc9286 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 53587f287bddb4d5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 5358ce2ed80ed3ed | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 5365dd66018c69db | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| 538637187ff42df5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| 5387daca067dc957 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.97 |
| 53903f541fc01b43 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 5390df0e8f33b283 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 53d44beb72795024 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 53df7a19c6eeac0c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 53f0f73eab41d229 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 5405b770d220c279 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 5407155ddf93e580 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| 5414e19fc289c6d4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 54165eb9bba6e492 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 5423826eae6af6db | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| 544d12c8712d4681 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| 547b7577d144c2a4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 54bc0cfd6bf8d6fa | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| 54d7aac4300031cf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 54e594498ac18e7c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.27 |
| 54f96727e6c2f5ba | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.80 |
| 5521614015c446c1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 554a9035462905e2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 5554bd60a434163d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 5572ba8cfa42f6ff | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 55858e848915ddef | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 55ae665e461cd1bb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| 55f35f1a8a455725 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 55faa68f6290de22 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| 5628d0d0321b8599 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 562d3ebb5feb5cec | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 56411f53dab06054 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 56602ad6ba99b041 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.02 |
| 566f4213f6cf8da4 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.08 |
| 5697c926113890b3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| 569c5beddd684160 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 56cc836996254d68 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.04 |
| 570befc69b7809c9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 570f2b3aa29d440d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 5754fedc97d103df | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.35 |
| 578a43876fba3d9c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.02 |
| 578e444bb3d0fad8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.90 |
| 57a11f39ceb02292 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| 57b56872f03b376f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 5823150d69195ac2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 583586e6f9f6e3f5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.74 |
| 587b68fbeedfc52a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 58c5dacbf63c900e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 2.20 |
| 59386620da03268f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.01 |
| 59787f6345c579ea | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 598d1b7cf9af2bb9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 5991b756744d0cb3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| 59a42aad6c919974 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| 59e94a3ece7cb3c3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 59ec3d7544b24fec | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 5a4fae073aa68e26 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| 5a82fb450581fc18 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| 5a8d8c2508d6de6c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 5a8e625e2a172085 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.60 |
| 5abb40976421cbfa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 5ad851871d3902e0 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 5ae19b6f14a5056e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| 5b0736cab1220c9d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 5b0809f2b7c94a81 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 5b2028bab7e6b967 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| 5b2b263b89d47624 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| 5b316b2b30bb0506 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 5b3aaabd034e762a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 5bb25e120fb8c9eb | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 5bc118fcd22b1e5f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.84 |
| 5bddbfbe7ab018b9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.94 |
| 5be350aec92152f3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 5c2ddbcf200eb070 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| 5c9f04b0c0ed2ee5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| 5ca9ed11984d938a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| 5cb25411b179c84a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 5cc91aed576f9c24 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 5ccb68a18da4555c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 5d021cb8266aab0b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 5d289305549b6dac | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 5d9005bee556fecf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| 5dc9d8693e390f14 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.64 |
| 5dd3372980b12372 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 5df1c6f9ec17ed54 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 5dfc256e831645d3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 5e47e73061085b55 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.77 |
| 5e71551ec9f735b1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| 5e8ae13d2518a584 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| 5eaea8fe5941b15b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 5ee4190e7074a447 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 5f575586ee9a776b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 5f7fc010d1f263a1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 5fc315aefa35ef7d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 5fe5f452dc946a0f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.01 |
| 60215bd02ae06487 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 6043cf74b96d3729 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 604d6e1af7190ded | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.31 |
| 6057e851026cc886 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| 605cce4855de2b2f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| 605d41f57b68f462 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 608f448171e6fcac | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| 6095ccf8d5a97893 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 61276af5d9be7546 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| 61328a1fb524682a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| 61415bfe8f27be4f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.01 |
| 614bbe9b2b66e898 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 618d834727bc2b2a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.01 |
| 6203fc39042913ca | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| 62066908c5b4c94d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 626a50dc7a82c871 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.88 |
| 62a911e033c81bb1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 62cf44762abd766b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 62eb13b684eed475 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 62ec87abfb948f40 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 62f919161ada73df | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 62ff5b2dbbea9eba | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 634789acec8ad815 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| 63942c53ecdff714 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| 6397540a95478f47 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 63b0720ae9223c19 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.88 |
| 63dbd9606b04cffd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| 6462cc50854b794f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.00 |
| 646f9e3a488471d5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 6474fbb1d3a868b4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 648dc7db0c2ccfac | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.37 |
| 64a271940434ee55 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 65236fb1c6dfc026 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 652b8af5cb18f6da | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| 6534824fa6addf96 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.88 |
| 657bce182d1e78f3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 65cee0b03b295623 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 663079f37a3dffc0 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 663467bdc37e16f2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.20 |
| 66cb97bad2d58837 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.04 |
| 66cf9babb701259e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 66d7e13246a2a861 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.99 |
| 66df351cc17e4c8d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 66e55c94f4d2b46f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.20 |
| 67212b27556d03c8 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.16 |
| 675220f7b3007694 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.73 |
| 67a671f9577d289e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| 67b4d0fea7614901 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| 67e958077d8f3394 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 68141510ae47c395 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 6837feaf8a3536c4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| 68448197be99b66e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| 68527a0fee76cb32 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 687b69d38944c726 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 68857b963d9df00f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| 68864ccb5d8292da | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.81 |
| 6892dbaf429fe938 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.19 |
| 6894f34b3f328b56 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 68b5785c8835cdcd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.89 |
| 69153be9a40526e4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| 6928ace6fed9989f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 694532ef36bc52a2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.16 |
| 694def2e564a93a3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 697b6b660358fcaf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 69a5d2254648ef8a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 69abe3fa1d0fd529 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 69b226d95c618f7e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 2.01 |
| 69d20a34e692ee57 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.40 |
| 6a1134c54f04e00c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| 6a1c4a959404ea9e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.17 |
| 6a5e99a4696f3e19 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 6a9143cd7991586e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| 6a9ebb754e4dc47a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 6b08cb1184c8ffcc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 6b4ae32083273b9d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 6b547157406692ec | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 6b555630fb3b84fb | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 6b63efc6985d1341 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 6b9c3b3812fff00d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 6ba9154cce14b2b1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| 6bd4885a114f67bb | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 6be7ac7b0f040f6e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| 6c16357aa26671db | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.69 |
| 6c39bcd619621253 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.82 |
| 6c45afa0757a29e5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.31 |
| 6c4c06c3029523b6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 6c9343e897ccda77 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.99 |
| 6cc4240c09a1b0ed | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| 6cd316bc18ed0f6b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 6cdf9abfb2cfd22e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| 6cfc0c4432228937 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 6d29f1fef8038687 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| 6d4fffea0069dfbd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 6d6d547229ec125d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 6d77953725af850c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 6dae26d1f8309928 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 6dc8a44ad9bffb3d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 6de4c271c76dff26 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 6e475b4befc76192 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 6e4ae7d9f163dc38 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| 6e590ec0f01c10af | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 6e6ee6e3d4da32c4 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 6e7104b5133642d2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.10 |
| 6e787fd35c8fe2cc | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 6eafb3c3e6360156 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.70 |
| 6ec27c7f2e68c714 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| 6edc9348aeb5dd65 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 6f2dd0d0871c30db | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.79 |
| 6f4c24fb82be2e44 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 6f5527210b2f767e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.44 |
| 6f724e1da09f81c8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 2.36 |
| 6f85463f2173881e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| 6f9b6f08173c3195 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 6fb75bea92133a71 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 700592e80982bd99 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.49 |
| 702e0fc941ad15ea | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 7070cb338c545c28 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| 707574954c1bfbc6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 707834ad2ca7d676 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 70830e431d5c28d2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 70f9e6aee5b764c5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| 70fe06c073b13975 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| 710b0100cfc58707 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 71da26e4a0dddfcd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 71ee4526d4a70841 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| 7218555f0d5585d2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.26 |
| 7232e8adb63053b0 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 727a7f7c24ca7a29 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 72a43aa0ecf88d6d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.40 |
| 72b630cb2164f2b6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 72e397835d08e842 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 72ea56a157462818 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.04 |
| 72eb6867f3d27a1e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 730280254e8a9828 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 73180c82e72813c7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 731be5aea3ee72b5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.86 |
| 73260f2750e664b2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| 73549687cebba90c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.47 |
| 738f5725de074098 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| 73b3a1140efe4c69 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| 73cae207c75e4a38 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.91 |
| 742395001f920ba9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 744ae82e0194d79b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 74be724be128a07c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.37 |
| 74d2ff46c04a1fe3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 750e10d1add4b3ec | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| 7553bae959fc21d2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| 759def87f55741fa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| 75bee1fa985582b9 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| 75c68cac47576d51 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.14 |
| 75ede6b435552807 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 767e1081bf0b2966 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.74 |
| 76983a6d0fa0fb8c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.31 |
| 76c123b41d291131 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 76cb5344ac83dfed | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 76cb652890985657 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 76d9e96bb0effb62 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 77926db6e5194dff | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.02 |
| 77a8e140e190ecc9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| 77bead94a7cb7a2b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 77e623dd625f339a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 77f12706986ef5cb | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| 7815a30f30659348 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 784ae4687322bcc5 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 787d70b330b75ae6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| 7886f3947c31f08d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.75 |
| 78b42e8394c172c4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 78bae609d0c68b9a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| 78bb408ea3081f1f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.21 |
| 78e410c2d6b89c8f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.75 |
| 78f0bfe286025b87 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 78f7b0c129e5794a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 78ff96ec3eba2acb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.23 |
| 790289972b03d95e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 7916e74470db4e67 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 7955102085ce2f4b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| 7976f1b094999cdd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.26 |
| 79b7844bee6f08be | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| 79d78757739dc204 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 79e9d81181a5fcf8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| 7a2a9fe59cbd9cd2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 7a2ecf2999fe6d48 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 7a4799079a1fc3fa | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.96 |
| 7a63dad70cc90b7e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| 7a643c37b22c7c52 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| 7a6e45442be9eb9b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| 7a700a009d40a8b9 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| 7a751f19d2884b7a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 7ab6c2d35473af00 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 7af3c1f45fb5a4af | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 7b101704c3a5b065 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.02 |
| 7b174e14cd847c59 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 7b9f7ce28b5af829 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 7bb45e101f2342c7 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 7bf5fa804ccf1529 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 7c024f172265bb16 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 7c041066067779e7 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| 7c1dbb027c56a75d | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 7c2cbc700cf11bad | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| 7c92947d89ad1678 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 7ca9b597e9b6cfa2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 7cdf04fc4bf6a8db | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.15 |
| 7d08b5156156a34a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 7d196e3990fbc3b0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 7d977b1100f308f0 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 7d9dc561c209e170 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 7dde5c8529d539a0 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 7ded25ab37f515c2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| 7def0b7ff7779470 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.19 |
| 7e12e5ec75408bc3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.71 |
| 7e18d6fdf0fc9222 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.29 |
| 7e3bc026e2361f3d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| 7e4989c6cc645c37 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.88 |
| 7e4f77c546da6afc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| 7e68f153f4f77f4a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.43 |
| 7e8d8a120019fafb | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| 7e91b0b0261fd0a1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 7ec26804f1703c2b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.48 |
| 7ed1e6a101624b9c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| 7f09540928a22ca0 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 7f239802e97503df | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 7f3ff403d24ad8a6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 7f415435bde8db94 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 7f9756a9bb0d09e6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.99 |
| 7fa08c61d085ae38 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 2.57 |
| 7fe4dec732023b84 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 8009e06e0f84d24f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| 800b0705469fb74a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| 8037b503d3fb6806 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.20 |
| 80462c266b3658bd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 80b6c2ad9b20e778 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| 80bccf70dfab810b | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| 80d3122ad7f949bf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 80e675dbf7bd200a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.07 |
| 810df1718983055e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 812cf446f0de92cf | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| 812e3e50d72cf409 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 812ea77ff1a5317c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.11 |
| 81329d0b372715b8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.89 |
| 81e2998de2372f82 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 822356c61ac892e3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 824542c724958514 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| 825766633a1d2934 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.73 |
| 8257df12f664e0d1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 825def87f94669f0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 8261b7d3006ae088 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 827ce3b3a8857e92 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.85 |
| 82a68d7ac459e8f7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| 82b0977e14aeee51 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.04 |
| 82d315506d650d61 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 83980e555f4067ac | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 83ac2e3956cec13c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.20 |
| 83bffde6ebba1cc3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 83c3e791edec3b26 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 83ca93c4b7e427c3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| 83d05ff1cd7c724c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.00 |
| 83d5c59cc03bd56b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.44 |
| 840e830934805d44 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.91 |
| 8418a9ba1125efe9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| 8478ad54603db501 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.05 |
| 8497b083cf83b6ac | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| 8498018b4b634122 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 84d31876618d7873 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 8502293fd5c18644 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.80 |
| 851fa70be69cb1e6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| 8523afc33ae999c2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 860151a4fb55da6b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| 860e2b94c92c4205 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 863c745131e22576 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.95 |
| 870e83e1229d0600 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.92 |
| 8731304624dde155 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| 879b435e94871dd5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| 87c17970be40e115 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| 87d5205906c9544e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 87da4d864f9648c5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.93 |
| 87f8519515539700 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 88085c41b95c1ce4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 887247456c64e330 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 88b8a21fb986a7ca | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| 89021fd40d5b0439 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| 890766a6cfc1bcf1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 890f9c84b42f85c9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| 894b81a93de792c4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| 896ef18d9199148e | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.42 |
| 8995cfd6cdd331d5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| 89b203c5e022535c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 89cdd5e4aa658539 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 8a0409e63a0dd471 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 8a7a0ea1000899a6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| 8a928bf447053f4b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.28 |
| 8ab637e42f67c9a1 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 8b33146c284ce5a5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| 8b826d29313f3dd4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| 8b9681cdd6da77b4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 8bb3c4e90e8db4a2 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| 8bf3ad11b22b438e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| 8c1985d6b82ae6b7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 8c4080d34ab34208 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| 8c447353d03928b2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 8c5e3d991dd9db44 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 8ca5b71727209aaa | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| 8d03d12ed5f0a41f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| 8d449c2252f67669 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.80 |
| 8d54d0b671f957a5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.73 |
| 8db04446d58e7143 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 8dd4b41cdaacc961 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.77 |
| 8df182667450ec4f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| 8e0fb31ccf221bfb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| 8e450441f38ee3ec | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.90 |
| 8e5b5cd7d9e11a28 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 8e71e6447e8ad131 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| 8e76829175485a3c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 8ea6ae38abf1ba77 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 8ec99d81e8ef7d36 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| 8eefd3de02f3045f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.81 |
| 8f2049acd87633d1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| 8f2e7d7cf02e27b7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| 8f52bdbe0bd7deab | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 8f57e86dfbd1e996 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.09 |
| 8f6fe8289fffee81 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| 905e126f1113dd82 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| 9086ec725b166797 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 908c66d3fbe78cb4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 90a466413c269412 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 911e1ff4e936e7db | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 913fb2a5b15fe010 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| 919162d38a4ce7c2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| 9197485875907eb1 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 91a115be7e8a14b1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.67 |
| 91ccb1471ad4bbb8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| 91e108d0c0b41387 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.94 |
| 91e2a7d045e4634d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.56 |
| 92154b239ec23cd6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| 924446881a795d05 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| 92eb630f2b73c4b8 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.87 |
| 92ef651561760364 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| 932ba4af2c643f8a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| 933cce1a4015c61f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.20 |
| 935346d105a95170 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| 93a6c36b6cc3dda6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| 93b42e101a0b1331 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 93c567c0e7a8251d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 93dc262ac67fe07b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 93eafd0de8f0f4dc | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| 93fe30eb810a1fae | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| 940f254c8c98c341 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| 944b1ac7dd589704 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| 9467c39176aeaf84 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| 94725c82a905a5cd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| 94caef28fd344f73 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| 94db24fd827d262c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| 9534ddd007fd87d1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 9560cd8ba6c1e7b2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.09 |
| 95a3c612721bfdc9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 95efc586e1561395 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 962ee30a0469e4a7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 96667080124a46e5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| 9676cc417ea6b900 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| 968bc55171be9794 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| 9690a746c0ea71bb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| 969c5154b75ef511 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 96a6bc08193e10ff | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 96aec26a3fce641f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| 96f5c70e3dd13bcf | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 9708c98da9cf8896 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| 970d5b9a92c7672f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.91 |
| 9762a32080b4cd95 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| 976fbc3c1304d5c7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| 9772c9998dde415c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.50 |
| 9779b7e740538dca | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| 97b800484ea92127 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.13 |
| 97b8b9bc9e2f19b1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| 97e109a11515af90 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 97e86c2c98190b7d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| 97fb45363f2445df | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 98611d72c7aea8ab | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 98899c376548ca90 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| 98e9187b41454306 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| 9909f187e9d3260e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| 9932388349e10b0a | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 2.01 |
| 9996e35efd17ecbf | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.38 |
| 99b20f532a1fd566 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| 99c5347f437344b2 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| 99f355f7bb0ae998 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| 99ff31614329fae2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 9a46f45bef475dd0 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| 9a47964a24b22acd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.64 |
| 9b231118ea824c65 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| 9b36156d28a23f84 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| 9b50aa1b2e343904 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.22 |
| 9b78be6312ff94cc | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| 9c1d2010624bc261 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| 9c34768ad4d96f59 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| 9c349982cebfb1a9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.85 |
| 9c6558b25aa88593 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 9ca5f5837ceb20ce | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| 9cd459a6c22faef9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| 9cd850a0bb4eea91 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| 9cec2235c9bf2c20 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| 9cfa01178ea6cf2c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| 9d092cac42632e73 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 9d20dc1c9198f187 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| 9d7ac17504f42f8e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.96 |
| 9d9659971000db5c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| 9ded3b4eed789999 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| 9e0480da0d030cab | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| 9e389f387172c15d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| 9e54d66444698c67 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.40 |
| 9e5e7d45c4dbeb7c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| 9e5fc7e98500fe04 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| 9ede6daa7e32fc97 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| 9ee7f2756c214902 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| 9ef78dec127b00f3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.08 |
| 9f0e3207baade542 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| 9f0ea09980abf330 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| 9f27324bbf2580cc | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.87 |
| 9f2e25c02185b84f | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| 9f37f8a66f875cff | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.87 |
| 9f6df50e61d45c29 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| 9f7ab8c1908c096e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| 9fa625f37152c9de | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| 9feb924447353f2b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.29 |
| 9ffd859515e16b8c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.35 |
| a022c45f802e9d40 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| a027ffe229c4098d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| a034e620da561e85 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| a036ac7aa43295d3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| a062d1ed0f44737e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| a07879e05f36e4cf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| a08ff0bb53da8400 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.93 |
| a0e39bc6c12743c7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| a11e79e9f3031d72 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.11 |
| a12bf3be114ae61b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.89 |
| a14f010f3a5f6686 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| a170d24a23fb71b3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| a1fbf129eeefd4fc | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| a217a06151ac2ee4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.01 |
| a217a8a5ae630e18 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.76 |
| a22a13d51dd9add6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| a23b2775033e6ad6 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| a28ae736daf44d1d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| a299e7472a96b40e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| a2f0c1f5c2b5623c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| a2f2fd2849040e61 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| a2fc9b330ff7e924 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.34 |
| a318865e405dd80f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| a32a9d2303c6c2e8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| a353d4c550580492 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| a35a6985cc7101f2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| a3b999078fe8878a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| a3ee6d6b2eac2db6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| a3f007f2a3347cb9 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| a3fd7ae678738299 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| a4543e1c0e366c63 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| a48832638f8cbc5e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| a4b6c6c59447d900 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| a4e020d400832e53 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| a4f8f697bfc6cfce | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| a50a17915a45e95c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| a50de9277cc717e8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| a5326886b1a22dbb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.64 |
| a545f1ee07ba4115 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| a5b2650cafaaf5d7 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.94 |
| a61826f324568fa8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| a62fc24b4eb0f63e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.94 |
| a63a0d3f7d163e22 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| a63afa76e6cdebff | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| a652bae828f1ce45 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.80 |
| a69810dfcc89d49c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| a6c06dfdcac88eee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| a6def6c07bd5639b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| a6e027a1603daafa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.20 |
| a7184d482742e307 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| a73cea8e77a18703 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.15 |
| a750ba8c2de77f77 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| a7cbd6cc9c29854f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| a7e59c8de18a19d8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| a80ba75aa500f8b5 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| a8428bba6be0fac9 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| a85b15c49f8afeed | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| a8dd4a7c48716d47 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| a9141f0b8b765d90 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| a934d508083bc601 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.21 |
| a93f1344b2df09a3 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| a949ec6ad74422df | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| a95b5f972029399c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.02 |
| a9668e0f80fbc130 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| a96f8dafcaad16c4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| a979c3c351c97ffc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| a98673cc685ef6f7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| a9ef5e389eb5dfd1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| aa18a6ec6831e25d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.88 |
| aa3a838b4b9485d8 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| aa55f8b895950491 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| aa6330beb1f240c1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.06 |
| aa828c0f83a77e98 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.19 |
| aaafd517d19a5e4a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| aab9b6ac7ffc56bb | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| aad3141950e79a48 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| aae23c723f321413 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.95 |
| ab1dbcf174c99b1e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.14 |
| ab32b5d29a36b685 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| ab3adf63a861ff1c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| ab68a720e08e6821 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| aba98b75a7851802 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| abf1a34d789a5720 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.24 |
| ac06e76b86a34114 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| ac645431433e4412 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| acb4a9882c7ec9b3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| ad11cc3e1d560547 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| ad8accf3ced6b9c2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| ad9c96763352fc79 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| adb760ed6efc1b6c | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.68 |
| add987756bb503bc | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.06 |
| adde0827b12e2cf8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| ae0933b676b14c8d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.97 |
| ae5f9d4634363877 | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| ae613afa8ef38b3d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.03 |
| ae6506b2002f66bd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| aeac32ff9312b866 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.01 |
| aecc289af99a0f7b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| aef89cefc2e4011a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| af191c12252468fb | dispatch.car.1-562760f4 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| af3e7f52e98f3643 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| afa579db3193fea4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| b03d7d5a1c24e079 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| b055ace1fad0bb20 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| b06094fdd437c30e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| b0706c835035da8e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.30 |
| b07cd24a47eed931 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| b0ab9a11262fe556 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| b0af0c693abcdbfc | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| b0b0f65793d31240 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| b10452b15a88dd68 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| b10be22118c8401e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| b114e7e9c174574a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.07 |
| b11d906a55f20fa9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| b145afa444dc16ff | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| b14c6b69698732ee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| b15ad7d664fa95e1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| b1684db926698e8c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| b16d15affa06e842 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| b18b64928aca8371 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.77 |
| b20114478a5c9296 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| b2380af65014911d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| b27a0f1a1e2cf4c1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.70 |
| b30bd45e308c4edf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.92 |
| b3177f8abfceed17 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| b32fe1ab3db8aede | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| b33ab09bc7eeba14 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| b3430dc1c6f28f28 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| b36c032bdfa2662a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| b39ea04832da9551 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| b3a524fc0f0d98d5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| b3b24481f2c6a5f6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.41 |
| b3e9f0f8700b3457 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| b40548f3d953e480 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.08 |
| b42eda6c0d9f07b5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| b43030eb34822120 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| b4359631c869197c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| b4eec7f16a199340 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.14 |
| b53ee4a9b79afdc0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.89 |
| b588b66ea2c17dbf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| b5adec2f05cc381c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| b60607bbd7097d28 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.22 |
| b60fc45083183a73 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| b614804ff82f54ae | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| b638d6c6116d32bf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.62 |
| b65a876eac92a765 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| b6636585da638d30 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| b6666de77ec96c9a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| b68175a7c069415e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.61 |
| b7068431ad5c9780 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.96 |
| b71ee0823ad8bcdf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| b75c48c4f3a9628f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| b76ca84158adf2e0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| b7e30711f46efe22 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| b7f3f4f73b01e6ce | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| b805bd46e4658441 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| b8554ad05303d105 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| b8567f33a9cbb61a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.89 |
| b86aef5fcbe047a4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.01 |
| b88cc667a5f002c4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.91 |
| b8adc53e1ecbd9cb | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| b8c4988cc38bc389 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| b913a1f94f1396f4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.57 |
| b91b3fb32159cec2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| b929334b84a72b68 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.51 |
| b933cbf0dd7c97eb | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| b9612c283c77961d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| b96e4da9aa987bba | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| b97db29e4d41714b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| b996fbaad624b9a7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| b9faad473cf7cc6e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| ba092e13a4f86816 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| ba0cab683e141129 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.99 |
| ba0eb642c32ef3e3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| ba22c5f9bcdd0fcc | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| ba269182d93b04e5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| ba2c356679c1bde3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| ba35b3123ed404e9 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| ba42a6b598f2b78a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| ba5fbb23d6d811e4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| ba6ed263e7dfda08 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| ba914d79f11bee88 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.64 |
| bac5f3f169f19378 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| bb78251a3ae9db0d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| bb844fb7b8ecce74 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.71 |
| bbc9cd9e459931a1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.34 |
| bc51cb991bf76276 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.96 |
| bc6e2d0bcf2dc068 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| bca3bf85c618c770 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| bcbf6960f7e37dc9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| bcd841e53512e27a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.67 |
| bcfbbbb3f75237f8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| bd3fbe6c2e4cf9a3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| bdb8dbd0d85ba1e1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| be1be27fc269b416 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| be7bdf0c1948bb03 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| be87119c58921963 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.16 |
| becf0bbffcf4ce94 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| bf028524fccd5bb3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| bf35a782c4c0b53f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| bf41887913c568ee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| bf5b92a5d0208348 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| bf7d49770fa1ab72 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| bf83cf135885ca34 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.06 |
| bfab82535157f5b4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.80 |
| bfd6521600ebd821 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.53 |
| bffb35fedbeea979 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| bfffdd96d2b305e9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| c0158473edc49eee | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.04 |
| c024f9926a5aad85 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.21 |
| c05251b4a280d2bb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.57 |
| c06001be5590933d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.98 |
| c0c3e527cbdcebec | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| c0ef146357b31f86 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| c1bf2d13ce2cc658 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| c1c8683e71b2e937 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.20 |
| c236dac4b8c021b1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| c25560fdbb27a86c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.57 |
| c268114da270510e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| c27889a218c205e5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| c2a7815e34e83c15 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| c2ba2f023bcf004d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| c2c056ec11710771 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| c313f5da27ed95f1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| c340e938e8dec329 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| c3439ab1dcbb8cb6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.13 |
| c35259efdd4f603e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| c3717121e89a0b26 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| c37aec91cd48e0c8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.71 |
| c389d7f49069f6e9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| c38f6bbc8d31e8a3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| c3c6021c42c27071 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| c3d261ce32adf609 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.82 |
| c408dc2740fc4168 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| c414e10721d9a0d0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| c4590b11c5625590 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.09 |
| c46040d4aadcee89 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| c46822039414368e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| c4a435991e3863ec | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.07 |
| c4af4d553b44dccc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| c4bff3813100d7bc | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| c4d4897b44b2226a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.88 |
| c51237c4957edb0b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| c51a015e1c7bccd9 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| c53d1579d8fca7d2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| c5637d220192b037 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| c577f00fd5b7e7e2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| c57ef00be2e4b114 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| c589279577dba368 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| c5bc4facaa4b80a1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| c5c4a2e6af12cd1f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.51 |
| c5dab72bccb6836e | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.76 |
| c5ea7b697b3aa5e4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| c60a048f0f338f1c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| c624f68c8d334015 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| c62c2fc93722b194 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| c62da5a9f0a379f6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| c64cbac8de0df83b | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| c65fe18ead1f4903 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.11 |
| c6682ff30a70d34c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| c680c0d5a6d98d0e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| c6a93ef221e390f5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| c6c1c0cdd43b6d14 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| c6ca327f5b67fa92 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.85 |
| c6d27ed02261dd25 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| c722da70efe3c7c1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| c773653c66f4669f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| c780402b02476806 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| c79feeac414e1ccf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| c7a5062470911ad3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| c7d7ccbad32791cd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.05 |
| c7f2d9015b31246e | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.17 |
| c80a07d4dcf7e159 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| c83a32dbf2089f6e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| c84d82964617d765 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| c85010bfc13fee8a | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.64 |
| c86c243aa0c41947 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| c87b5289541f43f0 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.96 |
| c8ac40c9fadebeba | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| c8cba08f9d8807f2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| c8e8efa9a19c6386 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| c9016372a0088035 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| c919690da7dfbb22 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.12 |
| c9395b9e7d64476f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| c95006cfcdf18658 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.13 |
| c975c64054c9b2b1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| c994053b1ada477c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.40 |
| c99bf8a5d5a50fec | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| c9ae6158f4952591 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| ca4d81f6bac26933 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| ca5fd88405e64305 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| ca8c605b1d1c520c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.88 |
| cad90bd8ccb99aeb | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| cb09f08b3489c560 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.00 |
| cb272695c630cc0a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| cb6fd4b0532b34f9 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.64 |
| cb912d77dfe6092e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| cb97eee1943842d8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| cb9d4794607c6cdf | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| cbc42457e056b600 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.72 |
| cbea664a44300d49 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.42 |
| cbedd1dde0ad622c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| cbf837f093437aa3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| cc09baa4b2c0fa47 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| cc391ffd5b757612 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| cc3c536776c05d18 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.70 |
| cc6f13eda6854556 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| cc8c76c5f1e052aa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| cc8c8c723590b3b9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.16 |
| cca90b54b632922d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| ccc072e03365d90d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| cd014e8069c21ce1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| cd38a4e3a7592730 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| cd4f7980bcd06837 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| cd846d8a9d060211 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| cda5546c4a9e5de7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| cda825df0f2a0064 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| cdbf12a46183557b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.29 |
| cdc07473ad7a0e96 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| cdc40bf10c67555a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| cdce0a4aed7aaeb3 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.13 |
| cdcf4f257e6d3112 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| cdd14acd4cc27604 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.25 |
| cdd92f7a88c8bc9b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| ce09163a0ba59471 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| ce1021551178bc06 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| ce1447e011668fe7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| ce6a8664fd628317 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| ce6e63785fb7dbbd | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.09 |
| ce8774655b06d3ec | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| ce9ee747a0fa9ca2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| ceba8cc805fbe173 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| cec07606278e441f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| ced9b24b4c0646d8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| cee61a7ccd4155c5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| cf21c0fd6cd00586 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| cf617f2290ce646d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| cf6d6586764e441d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.08 |
| cf811e64420d1643 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.29 |
| cf81b2b872ddd0fd | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.52 |
| cfd4a0ed859e7672 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| cfdbb370bedb4445 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| cfe3655fdc03c060 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| cfe7016027bfb59d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.01 |
| d0092eb71f1cf01a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| d04a2dba8ca26945 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| d09d34d054932493 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| d09df10642333eb3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| d0a566749ed2a217 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.51 |
| d0b7352eee704431 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.03 |
| d0da925ce547aff9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| d10079577d533700 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| d13d584995346658 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| d165ce78d73a9a05 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.64 |
| d1a5ee1a08ef7133 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| d1e0560b5033a60e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| d1f42a18fbb9aa0d | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.35 |
| d200e21a046d5e2b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.36 |
| d233808724a6d23e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| d233fd8dd650533e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| d252a81e053baa6b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.77 |
| d259d65dae481762 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.95 |
| d29784612129fca2 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| d29e2eb45769f5b1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.01 |
| d2bc044a336146d3 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.93 |
| d2e22516844aadf3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| d35fc94183835d48 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.32 |
| d3724c3163b94932 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| d395a88f03cd6524 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.69 |
| d3caba0e282809e5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| d3d16b652789ee4a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| d3e83c6d20f5e87e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| d40f78a457245ce5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.13 |
| d42b1a25e50ed7ea | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| d446fa35c345bbd6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.75 |
| d452ffabddcba364 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.18 |
| d46e23f2b32b0edf | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.85 |
| d4aa2ffab103f075 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| d4c07f7804078555 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| d4cf2e69cd92a0c0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| d4d25f982caa9545 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.45 |
| d4d4c3e9cdb44818 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.19 |
| d4e2283c78731905 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| d4eba042458ddafb | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| d4f537bf7ae675e2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.43 |
| d4f7de569552bff7 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| d50dd9f3b9ddc940 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.01 |
| d51774a8b10d8633 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| d5193a1074f6d175 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.04 |
| d5220a0bc1ff43f0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| d53ac79d1e86994c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| d54cc8e31a9cff32 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| d54d6d74cbcdc7cb | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| d5684790319ff653 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| d56f30f772af4a5e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| d5c0810b7e1bbade | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| d5d7b0133dbc9582 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.10 |
| d60018b6404b3d49 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.57 |
| d628196d6f63ac64 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| d62dfa78717d82e5 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.16 |
| d64bcf986380a985 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| d659cb94d814439b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.96 |
| d65b93e15ba7ff78 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| d69808bedd5b6ac3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| d6c0829ef82ff067 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| d6f9de2c87caea07 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.99 |
| d704c68927fab3e8 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.80 |
| d70f6be8458bbb89 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.33 |
| d71747ae9a28afc7 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| d73665dfd58efdd8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.93 |
| d7434ba014147b8f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| d789ce56ca63f107 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.88 |
| d7a25638bcadfbb9 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| d7c08431724425f0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| d7f6d15cc2116aa5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.55 |
| d816027d98430ff6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| d830e8f49f772f65 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.49 |
| d84ad139a1c95e6a | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| d853cb3ff52503a8 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| d854d45ece64ae43 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| d85ed50e80382817 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| d8c085c41bb6af31 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| d8cc6611a01db008 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| d8d3423cd1ef884f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| d923fcc62b47bc0f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| d94124ad9d303430 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| d953c637f6385f34 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.04 |
| d988e4d6feeb7bcf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| d9c0875795cae4ba | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| da0377dafed63f65 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| da07a734d01f88af | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.69 |
| da15aa84e436c53b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| da8d039da2ba30a6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| da8f48d25e4aff9f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.74 |
| daa2f9ae72029579 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.53 |
| daae7c1b0fecb3aa | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| dac088ea0fdf1a43 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| db1f2d1f15437ec0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.21 |
| db34767cc473ab89 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.22 |
| db784a4c375c246d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| dbc08a7d89f34fcc | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| dbe0bea81cf103af | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.64 |
| dc0c7881fb22e906 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| dc2733c817cb1ee1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.07 |
| dc6f01dfb83bc514 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| dcc08c10d4a9319d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| dd3f5be0c3e0f737 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| dd47fed397ff6200 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.68 |
| dd7fe3839245f8ee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| dd94345177c64612 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| dda43079e42fad3c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| ddc08da34ebd6726 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.20 |
| de355d70ed78566d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.97 |
| de43bac150435a00 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.84 |
| de6e95d492332323 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.39 |
| de729a3df0ae4e7c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.37 |
| deb75f6755d1e7de | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| debb4e5a8c84f04b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| dec08f36c8d19caf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| df0f071ef01a746b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.87 |
| df21a8207a474b2d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.32 |
| df4c49c6947e8471 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.60 |
| dfc090c942e5d238 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| dfd64a7f1dcb80e4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| dfdf508720e4fcb8 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| dffe062a37545a65 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.19 |
| e0293fcdb9147db8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.02 |
| e06898bb3a68d274 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| e07e51abbf041a24 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.69 |
| e0c0925cec585b79 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| e0c8fcb56b3d9130 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| e1143a3e2d8d813f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| e138564dbadf4fc6 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.91 |
| e1459048bfec6087 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.22 |
| e1c093ef666c9102 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| e1d387d5c800ed44 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.65 |
| e1d623d18662acee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| e1ef6b815194961e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| e2126c31d995b0b2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| e21dcd2a9ed099c3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.07 |
| e22c041700185bfc | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| e241ca661cf16db5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| e24280f738f83d8a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| e2480218931dc2f5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.47 |
| e2610a1954af6d40 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.48 |
| e2656239bd387450 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.19 |
| e2683ef420fd2b3f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| e2c09582e080c68b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| e2d1f410167b6b23 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| e312d1c414031569 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.40 |
| e31a62f7e2fbffca | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| e31f39b744a1d278 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| e326b46b6a4328f6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.83 |
| e339f15d685b5a42 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| e365f61692f10e8f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| e36f1a78930265e1 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| e3aa0b4527f73c48 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.68 |
| e3af835a78256cf5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| e3c097155a94fc14 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.20 |
| e3c22026f1b4d45d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.26 |
| e3c4248111693230 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| e3c88a41d291529c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| e3f7a688d6404fbd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| e415eed57b005106 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.39 |
| e418ada9d3750bf0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| e41f3b4ad66531dd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| e431cbbd65c426a8 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| e43ababf9903af88 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.33 |
| e44289c6217fc9a7 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.02 |
| e451324edaf1260d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.33 |
| e479f10bf1bd6822 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| e49f5fa195072f28 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.05 |
| e4bdff143f763e2d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.33 |
| e4d0177bce64a68c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.44 |
| e5050f05c9e54ed0 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.27 |
| e50f7a3f032f813e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| e514b675500a60f2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.09 |
| e5388c77d483d908 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.99 |
| e546904a50f49ad9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| e55028b1c7135c86 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.40 |
| e55b0f82da29b021 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.19 |
| e55d52630116354c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.64 |
| e5718c7b2ed08b3e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.83 |
| e5908511fd9ccace | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| e5a226887d8940c9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| e5c09a3b1f5f136e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.19 |
| e5c454e9d5579f34 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.77 |
| e5c569c079ec59a1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| e5c5d68be2e61d40 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| e60a74402970e083 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.05 |
| e61007a51539e572 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.43 |
| e61f3e70119b1a83 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| e621f07be661a4e0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| e66b227b07fc695c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| e68df727db823b84 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| e6aa012a62269bc9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| e6c09bce997348f7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| e6cf2c547f6c3303 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.11 |
| e6f76daee609d179 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| e6f99cb0ee293e3f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.37 |
| e71f9a3b798e9dd8 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| e7321f801c747c4f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.52 |
| e758ac67ba7ed13a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| e76f46af531373ce | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| e7b11057f50351f4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| e7b29ebd5a9c76a4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.70 |
| e7c09d6113877e80 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| e7ec9134fba92cbd | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.25 |
| e817232879b57c53 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.41 |
| e84aa33d5b299cdc | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.99 |
| e8828561e4af75ee | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.90 |
| e89f112e620f9879 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.42 |
| e8a3657f5df3af82 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.56 |
| e8a9850f29d10cfe | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| e8c09ef4bcfa07c1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.20 |
| e8cee17a1ad4e341 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| e8da990488cba16b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| e8fb4c2f3c6a7a12 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.48 |
| e92ab726ee153b8f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| e96f23ea6f7ba717 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.29 |
| e97b240552bbb040 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| e9988cfd18dc5d80 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.64 |
| e99be7a136755998 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| e9c0a087370e3d4a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.17 |
| e9dc929839fac469 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| e9f007a3b3e80fca | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.47 |
| ea06be14ae8d4ce9 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.85 |
| ea18f122e8d4358d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| ea33c33516da07f0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| ea542c9f165d4d54 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| ea649e93264647da | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.22 |
| eaa9d95d3e86d06c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.39 |
| eabd1b6084cf8c57 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.29 |
| eac0a21ab12272d3 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| eaccd419c18d70fe | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.40 |
| eaf2566864a0f1db | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| eb2a43cb105e39ee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| eb4f14a4ebe89bd9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| eb5fdba40eecf035 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| ebc0a3ad2b36a85c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.21 |
| ebc6415719e1a9ca | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.58 |
| ebfa4b7c934ea5f3 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| ec1c1f49cdc2e802 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| ec28423e43bfdce1 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| ec350e31c3dfefde | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| ec3b8f7b1728f8b2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| ec63b6b30b0d2a12 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.67 |
| ec7486f89d366867 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| ec77220418f90d29 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| eca4ffb6b844017f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| ece75ef7b6e3c654 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| ed1f49757fd7bb1e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.19 |
| ed212737f6aa01b0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.92 |
| ed59a0ee52323957 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| ed6962c3135634c2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| ed9d57073592b544 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| edbc494845073415 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.36 |
| edeba36e53ef1b2f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| ee07b815c7ed0556 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.31 |
| ee14bdac2b59f36f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.21 |
| ee20fb3f4ae81762 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.14 |
| ee3342c6438714f5 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| ee424d6ae525fecf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| ee609299c71b4474 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.96 |
| ee611b9737e0cf7c | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.92 |
| ee63cad1c020fe98 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.79 |
| ee74ec1942dcee1c | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| ee873326bfadff55 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| ee8cc855a406b640 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.76 |
| eed594d859aa0f8f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.66 |
| eee706128dc5d323 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| ef1763bbde5bb00e | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| ef192cacf89a255f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.31 |
| ef2e57255a0bcf6a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| ef42b38bd215fdbe | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.52 |
| ef64a5642129134f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| efdf82618b119f28 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| eff2dd8ef045c643 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| f016a2ddf022e6aa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.27 |
| f0273acd6972f93c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.63 |
| f03838338b5d015a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| f0567b5e17ce7cdf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| f05e439affded0db | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.82 |
| f06a03ed7f4a8bf6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| f0f1798e79c22349 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.96 |
| f0f8e61d2f6649f4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| f10daba53fcd63a8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.78 |
| f114a42d2f1bd4be | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| f114c265b145bde6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.23 |
| f11f81e27abf6e9f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.82 |
| f12acbd9a10c03be | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.78 |
| f16a2f1a6ecf30db | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.03 |
| f17fe00ac12e4973 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| f185c7ca0c65dd4b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| f18e60620afefe19 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| f19930f01c968961 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.72 |
| f1a2e2bfb730fdfa | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.54 |
| f1b573e649ba2c57 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.30 |
| f1d3a4d4a7556f6d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| f22dedb55a85b300 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.29 |
| f244f671ec946420 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.58 |
| f246689927c22dec | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| f284a525459144fe | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| f2d3a6672169a4f6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| f2e7a1b29effecc9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.65 |
| f3351820e11104cd | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.49 |
| f36abeecf38ed4bd | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.31 |
| f3c70ca731c745d4 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.51 |
| f3cbba089a0ae4f7 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| f440426acf97ccfb | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.31 |
| f4487262fe1fc8f5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.59 |
| f46eae45db1736ee | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.03 |
| f479d10b6e7ea0b8 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.53 |
| f492965ff6ff52de | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.28 |
| f4c23ae9ca85b156 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| f4da61869495e683 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.54 |
| f4e8d4c05e93319b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| f4f7ad00230b7ab1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.31 |
| f4ff13a2620b0e3b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| f518d200c704b023 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| f52420a1cc270bb0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.90 |
| f52a10509d445f0b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.81 |
| f5e4f6bd9433ee6e | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.71 |
| f5e83a3fc4d5be3e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.35 |
| f5f8d7eb5fab0af6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.78 |
| f601404ea720e7d5 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.13 |
| f602239ddde6841e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.56 |
| f61dfabed9465a2b | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| f62192e336e06420 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.62 |
| f632df5836e5c47b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.27 |
| f640baf8620c7ad9 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| f66d7b684eddf7ef | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| f68515b0860d9a6d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| f6bd69f24f232483 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.36 |
| f6e5c7c286eff1d9 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| f74592df8a81cca6 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.92 |
| f7a133c5f621d764 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| f7b93e483a26c495 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.63 |
| f7dca8a288590a77 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| f7ff9e03a3fe0c14 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.73 |
| f81d1c2f12bbea48 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| f826015d22ec2694 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.83 |
| f8352115ac30c602 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.25 |
| f845457220d19b4b | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.74 |
| f8bebcb15ccc4782 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.86 |
| f8d0e5fd210a3150 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.05 |
| f8d6fa04a00e3ab3 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.47 |
| f8d7f09ce4557cff | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.33 |
| f8fc0ad2a006d9bf | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.97 |
| f90b25defc8e5683 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.10 |
| f910db2d49975cdc | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| f91e664630a81e97 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.31 |
| f932c76487540275 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.42 |
| f9ab67f941ad773a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.44 |
| f9d7914f9b50e3a2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.13 |
| f9e5882154b64c34 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.35 |
| f9fa10bbef3a36fc | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.39 |
| fa12ca7bb95279c2 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.66 |
| fa1c34f7f9b2cbba | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| fa30d5ee380c6efb | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.34 |
| fa360c84fca1bd51 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| fa628049a7cfb302 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.86 |
| fa6a5712d518f189 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.45 |
| fa6cbac6288e7e5f | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.38 |
| fab7d6a73465cd08 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.41 |
| fab879efcbf1e700 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.53 |
| face073b9faba514 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.18 |
| facf4cf7f09705b4 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| fb1fe24b16e4307c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.85 |
| fb2e6a09a1194cfe | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.24 |
| fb4341455e127500 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.61 |
| fb83cd90455e2e3b | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.05 |
| fbaa72f3866225a6 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| fbab281bd3a4fe16 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.29 |
| fbccd8c615926403 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.85 |
| fbf91604e536fce1 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.08 |
| fc029bb658ccc6b1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.55 |
| fc2936c0da0f9c11 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.30 |
| fc4f7f12adfe456d | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.45 |
| fc55b2d58d3bf5c0 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.73 |
| fc5fa72f57d9f8b0 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.37 |
| fcccedbe0f6840b1 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.30 |
| fd14c15bca77bf4e | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.09 |
| fd207188287c2d2f | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.14 |
| fd32ea5da5226516 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.22 |
| fd6343a920efa1a2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.56 |
| fd85a1efaf5a58cc | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.50 |
| fdc1c48df9b8d58c | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.82 |
| fdefb079eeabecb0 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.32 |
| fe200e1db70b57f4 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.33 |
| fe2df5e40975a80f | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.38 |
| fe45ac4cda5faf0b | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.90 |
| fe61fca82170c08d | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.30 |
| fe653483bf99dd54 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.55 |
| fe87c75c34db8717 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.60 |
| fea5bbf81b0bcd81 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| feb9a12aa1a08687 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.57 |
| fee1775229777341 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.59 |
| feefbe0bfef52abe | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.34 |
| fef23a3d3e1efe4c | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| ff02aafa16f2c117 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 1.06 |
| ff0a8ff6b8c2d237 | dispatch.car.1-562760f4 | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.10 |
| ff1b5192b2274d83 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.46 |
| ff412793f4dfd2b2 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 1.06 |
| ff7349993f1a920a | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.50 |
| ff7547b348232f60 | dispatch.car.2-bb17706c | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.46 |
| ffa7fc226bee1aa7 | dispatch.car.0-9e6bf5ed | dispatch.car | flat | wasm en-us+m3 p36 s178 | 0.28 |
| ffe3c1fe7ff65e33 | tails.1-0e127cb3 | dispatch.car | urgent | wasm en-us+m3 p36 s178 | 0.58 |
| 0003af2425d96ce7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 002b71928989f771 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 002d642a1863daf3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 003651af1e5c6d52 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 0081db7929ebdbd4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 00c196730571f642 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 0141d5719880b5ee | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 014a190eca6b11eb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 014c6dd3429fe0ae | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 0176462361fd5dc4 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 0196e96217b8f0f3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 01d5576bc3bd0bcc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 023300b7e71939e2 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 0246bd90213ba0cb | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.80 |
| 025895066f4043f9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 02e1225c2ce7546b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 02e3a00042d333b3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 02faf4b567f557e8 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.88 |
| 0307dad232b49a0b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 032583a67f3ece53 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 032f5b4bf1ee9688 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 03b01cba0c2d3365 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 03ca483f76f8824c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 03e1361fd2bfb95e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 0405ddb2fec02933 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 042ed05bfc7cc7b2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 049e34d871cb1db1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 04e446dc2db46833 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 04f3942fe438a642 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 0514095e21fc1925 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 05317aa8249d33b9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 055820bcd2b1001d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 05a33a4d8e60dfce | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 05c1a891aca5586a | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 05c6588965be611a | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 05cc1d96b2c7153d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 05cf541fe17d42ba | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 05d500305ab7b0d1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 2.80 |
| 05e4b31bb9ea7224 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 05f2e8d318da3bbc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 060ba842952ed903 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 06330703fec863be | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 0639bab1ec9cf46c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 065fbcf80fffc5c5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 069c1ce2edcad0b9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 06d833a3dae39400 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.47 |
| 07225d2b777764d4 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 07260cd63b29a7b5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 077e1c0fcd3f9726 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 0787922c6d8d1ee5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 07881e236d99c5e0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 07ae30df377097b8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 07eb08f8037a1e71 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 07f520621ba08179 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 08330a29f2f0ced0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 084b258224ad5c73 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 08908675d9c522d0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 089abff26b6b9905 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 08a47acaac856015 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 08bd5393254d401c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 08d15d8de2329fc2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| 08f7f0999b913f30 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 090e604ba0c5a29a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| 0915ac95525d616a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.77 |
| 0940c4d3825a9560 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 09441f7ba4c19e20 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 0961909ccd24aca5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 099188a8bf84a99d | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.47 |
| 09931f0a612bbe37 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.68 |
| 0a05792f3ad7f270 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 0a1ec6fff780b0c0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 0a1fc54f86f4baa4 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 0a251c8807f552bf | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 0a2b9ed9a428c470 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 0a47eb7db2d43fb2 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 0a7849551268eb4a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 0a792309f51bf80c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 0a7efeea1d641311 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 0acc510810aff533 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 0b19da48475a7041 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 0b6777ce8b2e1aa9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 0b824d2f46317a34 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 0c033dfb4dc9a6b8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 0c19d9c7daeec9a6 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 0c681ca6474e8df5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 0c6c922ebb230ea3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 0c9e6eec6c2251c7 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 0cfe30da659affe3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 0d3187d8abacb909 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 0d39173eb164124b | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 0d4692e7bdc19d54 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 0d74669617a77485 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 0d766855d6204d52 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 0dbdbf967d677415 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 0dc95be5f5381cec | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 0de6d3842c55cbe3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 0e01546906489a62 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 0e20d3df7be273b4 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.44 |
| 0e29dd5ac453e17d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.49 |
| 0e45c11d815f5556 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 0ecb7430a7680589 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 0ee64650f16401c9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| 0ee964a85315f0b9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 0ef14aaafe3983ad | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 0f0166ff4692157a | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 0f091c45a9596026 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 0f45e8d5ecc8dbbe | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 0f598596e50f1e43 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 0f775d9e50c5caff | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 0f7c4facd1d945cd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 0fe2e16e7d166867 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 0feddde8201bf35b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 0ffc866a0d6ccd6f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.48 |
| 104c7b2fe4bcae68 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 105f2c68e37444a1 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 1093eec04db05ad5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 10b5b665fb46601c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 10da0c21c950db1c | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.88 |
| 10e987a921569374 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 11107f7a98169da9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 1113b2e4658a77f7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 11b1ed1d7f3ab188 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 11cdd48551a21774 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 12138e9494d31595 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 1213f2c2255b4d31 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 1220b83dc4cc4f36 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 123f6c4ae5001377 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 12418a33bbe2570e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 127a5a00c71818a1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 128dd728b8e0600f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 1295fc11cf4a29a6 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 1297bc1e95f36e3b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 129a9ab177878b2a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 12b3ad8a2757dcc3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 12ed45d903b73ad4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 12f7caae73473c79 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 131d5d0b48452a14 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 132e0d38d5fdc5d5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 1358806a901d6947 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 13c4f5da6e762131 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 1401d59533a9e19a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 1418b0771c603594 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 14269af53d498b28 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 143d033d11100ff0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 145538222b7e816f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 146744743564faeb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 14b5d0ecebfc756f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 14bbbcffc8ab06fa | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 1532d7b1bd5540f8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 154c830e5ed0e3f1 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 1560b17f589bd5da | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 15758dba5abeb133 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 15cdb157b743c5de | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 1626f68be7e6bed4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 1691bd86cd12c279 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 16a1d0276e0d2ffa | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 16c0e4a029195c95 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.59 |
| 16d599e18d8501d2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 1728f71ab75b0af1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.26 |
| 172e9a4c3948084f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 177508758e4b7d5a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 17b1b50cc556cbe7 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 17d570ef90f05dce | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 18257dbe0c33a509 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 183101513a6bb95c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 18c16b7aaea9fa41 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 18ebdde0d67bddb5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 18f44583b42137ac | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 192c945afba7f0d1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 1946b059e0368030 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 196170601591ed69 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 1979ce43dec2bc3e | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 197eafcf2d46e3b4 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 1982c573ad7bc8cc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.65 |
| 1984ace46f99c319 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 19a7645c5406fda5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.49 |
| 19f5e2dde2a8279c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 1a0547d2b485f04b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 1a0e66eb86501670 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 1a15e638a5a6f29b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 1a4a64ca90010367 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 1a743bf74939f85a | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 1a9c45e4e155c7c9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 1aa76740ff9c9299 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.47 |
| 1abc4a878eb27f24 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 1b0f73bcc3f5e07f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 1b2bd9aabbef41d7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 1b6bc3ba09ea31a1 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 1b7e00612b1f2222 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 1b93ef3b1fffdb26 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 1b982372fefe4739 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 1b9d6b0411c5e6a5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 1baf980c9f36cfbb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 1c048ce947c596e2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 1c34bc0dfa1defd4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.67 |
| 1c45845c585d62a5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 1c4b2638ff2cfadd | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 1c55bbe7c35cfd3e | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 1c7bfa75baea502c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 1cb3b0120e5a5475 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 1cb582e419ea45af | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 1ced185482e2b681 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 1cedbd11dffd1ef0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 1d0143aa499b0db1 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.56 |
| 1d0314934ee6d72a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 1d26b38f5b3015d6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 1d2a480392ea5030 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 1d700fa7b3adf54a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 1d97ba4b470979a0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 1da262628b71da03 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 1db676839f7cb3d6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 1e0f33f6684eb1d3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 1e16b78f3ecd3760 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 1e7cc4183ec7ca7f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 1e9ffefb1d558418 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 1f2d809c0f147db7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 1f39c5cdf51a17d2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 1f4a8b1593f4fa82 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 1fbad2d75c85cda4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 1fbaf2716ee35610 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 1ff0219c3a8d613b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 20070e16d9726557 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 201ef932acb860f7 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 203865db5cdf6d94 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 2059c0abd8fb1fd0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 206d3c69c3f1b5d0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.56 |
| 208d49916db47ef6 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2091290ab2461887 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.47 |
| 20af84a0302d6fd3 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 20b2f60e627e4117 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 216fe173fd799a66 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 218027fe9d45b349 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 219dc75863dd4caf | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 21a716e776816ae0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.78 |
| 21b641f860815d4f | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 21f0440250827fbd | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 2204159436d1badd | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 226e940856ddd965 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 22983ede2e6d2be3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 22a9bb75b4fff302 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 22afa311de151c9e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 22c8aa45e0b534be | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 2343db8cca92dc75 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 2358f1eb8cf0dbde | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 235e8d40576bd321 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 2365de4c5c3ce6a1 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 23671a2932bb5aec | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 23af8959b6193a4a | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 244776b1ee42191e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 2480b96062058053 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.57 |
| 249f9da512643276 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 24b47e1f8ae39238 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 252b1cb6cf14a7b3 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2535862fee97ac60 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 25454ac70339a6ee | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 254bcd7f230b712c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 257defb38e0821ac | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 2592f849b3b9eea8 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 25dbffcd5f20f456 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 25f987897b8ac6b6 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 26518f0f9e57a79a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 267df1461fcb8111 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 268f0476ea18e913 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 26acd713bccc92b0 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 26ae5211126f3f50 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 26f9d747a7eaf54a | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 271785ecf2cae893 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 273b76ba9c68e02d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 276feae509512f54 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 2777e2ab979a89b0 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 278bc4302d6462b9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.30 |
| 279ac86f64c36876 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 27a7280c7640b1f7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.44 |
| 27ccf0f09a84a0c7 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 27d57502be89a805 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.76 |
| 27d7e9e444bab0c7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 27eafc3dafeb7e20 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 2812d5406f76d1c1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 282718eedb03fa19 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 2854a592fefa38cd | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 28a153572cfc0e9e | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 28a48d5bf43e6b9a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 28af91385f8bc38b | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 28dc31affc01ccd2 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 28e3f1481a3e699d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 28f2a3c363dd94ba | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 292c0159d2f2a5fe | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 29c4fed53b4f6fec | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.88 |
| 29d9eed2c89d601d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 29eca79cd3a39e05 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 29f2a556ddf1ca43 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 2a46c3966999a033 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 2a4b929ba1b330a6 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 2a635c0a67a0798b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 2a6de12ced18061b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 2a823ffc8c97814b | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 2a85e51aa9335651 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 2a87d43bfc2f53ea | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 2a8b963ff943169a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 2a8ce1a07495aaa3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 2a9a79a61dbbd201 | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 2a9e9e3983b0bbac | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.46 |
| 2aa8920af1d2c39f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.59 |
| 2ad0d8c7252ff666 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 2af1a3c13904f2d0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 2af77e93c65b50b4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 2b346e640ec3e12f | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 2b461c107801ecbb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.68 |
| 2b4a97d6f10490eb | dispatch.central.1-6988a808 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2bd514e3cb55caee | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 2c20a841c52020ae | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2c51bcaec5745771 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 2c6f7308fce92ec9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 2ca6106ab68c074b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2cb09dc619d3088f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2cb414b2079b1579 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 2ccf436ef20ef1e1 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 2ce2f51df71c7902 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2ceda98719f0da1a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 2d27612192af6806 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.65 |
| 2d3ebcd68e99de93 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 2d46dd81ec78fae6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 2d4965f9db43c1dc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 2d5aeb1266bd2b45 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 2d6ffc39e38af066 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.55 |
| 2d9a7e5f744948c0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.39 |
| 2d9c0844056e8e51 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 2d9c63cdf0d5c0f4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 2defa273e690e010 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.45 |
| 2e0c332795b3f046 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 2e1b2539aaae57ac | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 2e2a2c5b81fed5d2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 2e80983d2fe39b14 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 2eb5cac984269090 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.29 |
| 2eee7f5d2d7af7b8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 2f0ccd4871f88bb7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 2f30cc8ab0d11275 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 2f4c1e87f731f5ce | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 2f75417a8f546519 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 2f9842ee16ad7115 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 2fd510cf521f9616 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 2fea4131587520ec | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.36 |
| 3030942dc0686260 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 309d1b7cea695991 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 30ea6a645207a81d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 3103606172ba9ecc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 31121e7239839025 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 311685828339cd43 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3153a1435d92b7a2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 31670315808194f0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| 31710cf20fcefaf5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 317a8acdabc08a88 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| 31b8a4b264e42643 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 31c4021fecb6f274 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 31c89faafeb1db53 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 31f66649fd16b56c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 322c284d509c1be8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 3254b550ac15264b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 32854484f9a75a5b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 328da779867f0c92 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 32ba7bb8d670964f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 32f0ce65df8c5d98 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 335852520b100c6f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 33926881246d74fe | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 33cbf06081b1e831 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 33d438d0e44ef4f9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 33fdb6b9ad7c1e0c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 3429cff96060a764 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 3431bef3be60870c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.07 |
| 3444585daa099ba8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 3448096ddca606aa | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 34785efe13226d99 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 348c758bf6c6772c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 34a1d0ee75118e81 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.88 |
| 34e5ac455bc04f56 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 34eb9a0c75181925 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 3508ca4b44816736 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 352d389c2f009dff | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 3531335b58d58708 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 3552f89ec33a6bbd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 356eaea41919cc49 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 35ab601865b2beef | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 35b207571bca7e1a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 35d622eb25424ef8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 3612156cfcda6139 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 3642be748796a19f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 36442b1b645be8c6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 367251379f85bfa8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3680effba37770f2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.54 |
| 368cb0662c02530f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 36d23cddbc6c732a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 36d6e2623c145ed9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 36e27d7e69263eff | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 36e938a841576835 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 36f821fa7a743c4d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 36fbfc3a34f59797 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 370cdf3000fbe3e1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 371dc930432d3edd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 373d286eead46f7f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 378d50bd45367fb8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 378f311d51be94b4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 37e34c6dcb3b66e6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 2.10 |
| 3816caed8eb9d006 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 382286f996af5358 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 3842b125e8eaab88 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 386e4da17c78a936 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 38a742cf4f118ef0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| 38b427964ea8930d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 38ccaa711a4ffe40 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 38eafe174aa4ce0a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 38f659ba9340c201 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 394222a815dc7467 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 396c274a4c42cd57 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 397c14323e2b1ce1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 397e44aa5de02d65 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 39954e36a30f99bd | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 3997b2e43ced1413 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 39c375b1e8395d7e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| 3a24355483fb6c13 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 3aafad8eca1fffe9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 3ac382acb6bd71c3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 3ac68640e95f7623 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 3b029de9e491ad72 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3b22456286d14315 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 3b60e49d60ba7402 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 3b65da2c24576361 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3b81d25a7596b563 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 3b8c9928b8733cad | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 3b979abcaa6d8b71 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.18 |
| 3b98a0fc14fd528f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 3c518fcafae24305 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.67 |
| 3c6659fb57e8e7c2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 3c6acd72d0bec5d5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 3c8961ef89133b84 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.50 |
| 3c9f570723115d9c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3cac3dfe586199e5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 3cbd0ad4214eac89 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.16 |
| 3ccf14c1df2a80a6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 3cf1194a29969df9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 3d1c98a0f05351c5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 3d2bb7c81b1f72a3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3d59a8416072dbba | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 3d71e4d34fcdcada | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 3dafb24720ad76a8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 3db748de21d9fe79 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 3dcebd337dd9c8fa | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.28 |
| 3e28e60f7bef2a56 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 3e3a9e53b961bd7e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 3e635bd5319c53d8 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 3e64f465cd39a6ba | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 3ee981ed82557616 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 3f3219a21ceb2b61 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 3f7b69ece94d3d1f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.29 |
| 3f990dfabbdac5c9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 3fa4750efb21752f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3fd2c8c02c10f5db | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 3ff3ca3798195182 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 4028a38343e89154 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 403dfff8b81cfa3d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 4042993a78fb0da9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 409a9c489fff383b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 40a4e2460cd197e1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 40b4342e1f4a3f55 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 40c52efc0b33c973 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 40d001f4f7249e39 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 40ffa3a0be02a991 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 412a628b60feba26 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 4153a2a9cfd829c0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 41596e0821675d83 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 4167fc5b1d64b5b8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 41a0ae098e3d9f86 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 41b92acb79efeafc | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 41c3d7514864eb0e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 41ffa5333816df1a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4220c91b1afb5898 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 423899190e18c22c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 42796ce9f7eab450 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 428c0aa11b04e544 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 429f53c3f226d144 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 42ffa6c6b22b14a3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4315aaa54ebaa2ae | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 43313c2a498f7fed | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 4386e14848747651 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 4398b511466e28d2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.48 |
| 43b4791496369013 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 43bc2ac57dd53074 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 43d75bb57ceeee56 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 43f87432be30d437 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 43ffa8592c3f4a2c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4428acf19000ed26 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 4436a305ac53cc80 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 44566c5f44a7b4ba | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 44599ae5a338c928 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 446396e35f0fe56a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 4489761a63bcb003 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.65 |
| 44a7a39786b3856a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 44ded0c40de49887 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 44ed6eb0a209ba77 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| 44ffa9eca6537fb5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 452822749cd5f39d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 45320173415d0496 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4539dfe9b28b8994 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 45aa09cfc6251738 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 45abe6c73026c306 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.88 |
| 45ffab7f2067b53e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 46d807f9be210e8c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 46ffad129a7beac7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 470f2c26a392a39f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 472bae49765880d6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.59 |
| 474a32678a1af686 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 47703f648c3f0929 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 47830a1953dffbe0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 47c68e9689b1baab | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 47d512b0b2ea8387 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 47e8eda03cde828f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 47eb063c160a4ff7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 47ffaea514902050 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4817a5f72e74237e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4854da0085603149 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 485a7894ffb985ef | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 48b7084438f662d5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 48c7d76141e1718c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 48f0b131c6a16d3a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 49810f8ab43d9953 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 49aa37c5ae628c94 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 49bb938afcfc0e71 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 49c1edca6238b991 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 49e874c773273048 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 49ffb1cb677532d2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4a1623a1161a3182 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 4a2f05d41f651e1b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 4a726913c054a656 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 4aa2a67eaf96398f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4abe448a3d24497f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4affb35ee189685b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4b01ebf9520367d0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 4bb8c2ad34890646 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4bdc051ac7ebe1ef | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.96 |
| 4bffb4f15b9d9de4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.38 |
| 4c286f2c018cb4e9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 4c33d6c6c6ca6f51 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.66 |
| 4ca1cd4db626bbce | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| 4d1fc35a77562e9d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4d4ecfa3c6eb72a8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4d6e9a744ae7efb3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 4d75ac5c63c52591 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 4d784f5cb847cb4b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 4d79057037cb74ed | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 4d7abbf58043ef22 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 4d81bd20fd57b6a5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 4da40ca4bec11c37 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 4dbe49434ca442aa | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4dd363fb77e33842 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 4dffb557c6932666 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 4e050c11542b416e | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 4e50dbc7fe99462a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 4e531b616105cf1e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 4e57a9dc58e34251 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 2.60 |
| 4e708571a23f3328 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4f6b0e52d7f35091 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 4f937f315444b5da | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.69 |
| 4f9b4f3481740ac7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 4fa8c2d48a395d41 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 4fab560e5b4a3713 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 5019a2ecfb909757 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 5032eddff297b958 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 505d939552f4cfa0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.85 |
| 50715ec5368e737a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 507f809eefe5653f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 508e6149f3786bb4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 508f83208e6ef5cd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 50ffbcd05f460221 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 51088f884d8f4d9f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 510964742efd7a8d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 511d1868c93997e7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 5122e24934b0958c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 512d8a5e6e493375 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 514347caac7a8e85 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 514ad42822a569a5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 5166bd86d5797f1f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5166e93a20905b5b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 51ffbe63d95a37aa | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 520b862deb4dbc88 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 52897034812e9e15 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 52b4a85c20828cf3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 52baf78b6e4c8122 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.96 |
| 52d60cabed842f24 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 52ed3f1e6035d07f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 52ffbff6536e6d33 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 530e3251794b4a88 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.98 |
| 532f5c880b869edf | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.94 |
| 536eb783eb3c8172 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.46 |
| 537437019b883d8a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 539deb2ddbe2df8c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 53b30bacdeb3ee6d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 53cba5089af9a161 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 53ec332a84f24a91 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 54244e5bc2fafc32 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.96 |
| 5428d5a7db8db7fc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 54321910688c279d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 5441d92e50273311 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.50 |
| 54b9ee510a018036 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 54d5ee56bb0c6bdf | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 54db9cd7afcc4aac | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 54ffc31c4796d845 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 5550ec66bc34bebb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 55ffc4afc1ab0dce | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 56107859740bc362 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 56521e1ab19e9ac7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 56525b96446aa2fd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 567e802fba14e2b0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 56aba7ce9583be73 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 56b370db0b1d5d12 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 56ffc6423bbf4357 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.20 |
| 570c27d9c814ce42 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.48 |
| 5755cbc069be4af1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 576906a6de8084fb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.47 |
| 5782dd4478d51f7d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 578de7f1370352f4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 57aebe3ab45454c9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 57d21ac49cd3eda9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 57d9357f8b86810a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 57ffc7d5b5d378e0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 581384198fe56dae | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 582d40f0326b1a27 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.97 |
| 5854734d9d12f9ca | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 5874b7fd5ef5fd08 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 588de42e252d69c1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 58ac72d9bb8f8234 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 58bb24220a83ff3f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 58c5da6556320c0e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 58e4a411a74ba026 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 58e520a71edbebe4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 58f0827f543fbee2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 58ffc9688ea455d9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 591704fb8d56010c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5922a41d60d9195a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 59460032c339a7e7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 59761fd79d5fd7ce | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 59775287a27e0d56 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 597fbd5482f291c7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 5992ca5c7bafcbfb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 59eb064c21c29dc3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 59fb0f236e484010 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 59ffcafb08b88b62 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 5a052c84f8e6f369 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.88 |
| 5a07782315dbc2a4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5a4476c34374cb3c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5a94a3ff30c67ac6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5a9772f7afd6d290 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 5a9dfc511b7af020 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 5affcc8e82ccc0eb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 5bb1ca1d621ae798 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 5bffce21fce0f674 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.36 |
| 5c259e59c94a9f2c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5c51679f066ec876 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 5c9812ccb2b5f6e7 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 5caf008ff49a1cb8 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.97 |
| 5ccbe6df0c17329c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 5ce239a405f87abd | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 5cffcfb476f52bfd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 5d14b2c029f25619 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 5d25d4b0275aaf2f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.49 |
| 5d27abe5db92d2e4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 5d483b0f5fcfc1c6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.05 |
| 5d6ef9ddb27d9f94 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 5d709d0ec96e562f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 5d94b59fce5c759a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 5de0eff0c95b1c51 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 5de96d8058c2a1b1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 5dffd147f1096186 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 5e006d9fc41b61b8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 5e658b88f393538d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 5e77c86f5ad7fe36 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 5e956dab83d79188 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 5ead96654de62874 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 5ed14278a16ebfcb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 5ed39d56b96e6dab | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.73 |
| 5effd2da6b1d970f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 5f0de245230d1b22 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 5f14139e6a80a44b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 5f48168ec2fe57c3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 5f4fa958b5498745 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 5f5050249f4efdb9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 5f70083f17ebdb5c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 5f8c81fe3ded984b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 5f8ee547d8ed5496 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 5f8eed290062fdba | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 5fbbdcecc3fa90e5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 5fc482c45d7f5281 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 5fd1d872c9eb5bc3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 5ff77f9173fefbd8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 5ffb1056b5ce1411 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 5fff5b08280245b3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 5fffd46de531cc98 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 6028cac2e06c9129 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 60336921a261b266 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 609ce0524aa34e8f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 60a20389f776d3b6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 6157ffda8b517fd9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 615f7c226accd9c9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 6173be2621ebdf53 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 617d78d32f3d4f4c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 6186a53e065c50f7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 61b3ac56d0e453b3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.28 |
| 61b5c710cd711963 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 61c3d7199db3ff52 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 621672aef5f4f063 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 6226d6b298c018a7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.49 |
| 622a1b23fba89c30 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 6246b26895e1f037 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 6269e0ff0b842a7e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 62dda67de7abdf0e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 62e777adc91cbcc6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 62f2351d40bf02ca | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 62f5e90fea74c226 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.49 |
| 6308442ee7e6dc57 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 631a135b3a3b9206 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 634fc3a43f91be89 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.74 |
| 6377713c7d0b62f9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.46 |
| 63a00f1d75a6c6e0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 63b3f520c402272d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 63ee3dbafe1ab0bf | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.56 |
| 641d19e2fa6898e1 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 64408cca859fae3d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 64494f47c98a01be | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 6458feb0f7ac3775 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 64729a604352347b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 649e47581aa44e6f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 649ea1d88f2ab5d3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.64 |
| 64e2b29939a40122 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.38 |
| 64f9213ad89d865d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 65384f7364704bbc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.55 |
| 654e4f454ce38532 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 655e916938755f86 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 65747ac4ea401087 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 65760d53e91459f6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 6588d6d7f759d25e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 65ac74dcc7a29b71 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 65f6dc9f646b097e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 662ba71f3d6e17bc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 6635e06c3b82d5a3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| 6647d5f88adc95ed | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.86 |
| 666c615c669f2b67 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 666f083bc12c741a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.47 |
| 6693bca3281e76ca | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 6693e69f9378e334 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 669ff5393c9a6560 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 66a32a03e5b7ca92 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 66afc6ff4e7638c4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 66bc39e9f4e71d76 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 66d7b993adaa3b88 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 66f43032e259ae75 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.79 |
| 66f4d6b45bd84db1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 670691226697e053 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 6715c5c2d7ef480b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 6729c7b44130b19b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.04 |
| 672ba8b2cf317721 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 67561834e37323d7 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 6804e960da50ea91 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 68272d179088a818 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 683cf36662cc65e1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 688d53f5fba88d58 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 68980e08774388f3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 68d9b1ff51c38e14 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 68f7ab4a74a26f9f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 691f60af618f6b2c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 69274635b0577aa4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 69432a7cf1df1abd | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 697619b619917ce1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 69beebeb81c6ae0a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.60 |
| 69c59c73305f54bc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| 69c969f0c78b605d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 69dfc705c9878878 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.18 |
| 6a60acb2f07480d7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 6a8ab04c0dd7978d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 6a97d535889058d8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 6af9dfdeca6aa1ff | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 6afb2e168637f2b3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 6b267ce0de62c629 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.50 |
| 6b27d75e2a022475 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 6b96857b84748c98 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 6ba927e15af43202 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 6bb89e452091f6fa | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 6bc01d36b15ff3ed | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 6be8eab6acc4ce3f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.69 |
| 6bf6665439927109 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 6bfd49909709d481 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 6c1828d9134d500e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.45 |
| 6c35ccba7f8ace65 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 6c54f9a0c88e3cb3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 6cbced1fd5162846 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 6ccc8be5c4d533de | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 6cfdc1179b9abc5e | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 6d00d5e06bf2d10b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.70 |
| 6d032c42507bdfe7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 6d04048713b2bf84 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 6d182a6ca510af73 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 6d43dd8b6eb89a30 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 6d5b1a62ff36048f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.68 |
| 6d5d2e15c524696c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 6d82b7ec3d2453eb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 6db5b17b1df1e744 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 6e1ee7c4e99a25ef | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 6e342b0d5ce3c39c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 6e7039871b69acb4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 6ec49a6112c970b0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 6ee4901941ce5d90 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 6f2bb54afe8fcad9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.30 |
| 6f5bf7348ed89f8f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 6f66511fb6b2b8a0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 6f93a1968982204f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 6fb3eef324057b30 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 6fb453d68401d889 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 700b6dce7fc0d311 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 7023fe4af377eb33 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 703d85a4cbbf65e7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 7072a58940bd741a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 7072ec0e751f62a9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 707cb6ba08f22437 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 70b4a4b6defa21a7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 70b8d1192f79d3ce | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 70ca9d5d8d22668c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 70d95d22f851f023 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 711dd8a9b9778c2a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 712a4d64fbf3f507 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 7136e1bd6801d8a8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 713ac06450a91efd | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 71a5a43cc8b83a01 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 71a6dc144d9889db | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 71a7bd03967b0b56 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.39 |
| 71ec271041cdfb49 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 71ec2a7016ed7cf3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 721eee1030a7a383 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 722f48240378bf25 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 722fa78c9c3756eb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 723eb19f052a6064 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 72922ca39ff2d016 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 72a39c1cba62e91b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 72d6c9384d8babff | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 731310c6dc15d913 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 735fad0647dd1a09 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 739fddae2f7a5d77 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 74305e85021ef826 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7440730d37b05da2 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 744aa752e173eb4d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 7458bb87d45f8286 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 745f752a22bd0353 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 746b6e4b8e38124a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.56 |
| 74b8c2caa4ad5669 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 74cd0c016ffade4e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 75181384da5494d7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7548282353a456c2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 7548e3332fedbfba | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 757cb4567d65d821 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 757dc40e04cf70c3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 757fa879ec8ad512 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.55 |
| 759f931ec5d6eea1 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| 75c279fcb31db235 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7618b00f59b5a746 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 761a47243cc67fd5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 761be0e92069a528 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.08 |
| 7628a3747aef2855 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 76762816046be80f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 767d32d7378c847c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 76d9514f81a01a2c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7763f354ff2b5739 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 777cf85e334c3907 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 7781e35cb909a7cb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 778653d67faca8db | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 779a1adb4b01f030 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 77d29c543fd757ed | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 780e4c835275c88c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 781eae8c67eb42d5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 7847be20a5046237 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 785ac61c101d55c5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 78618c5147fc3b0c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 787c97f46c89d2f9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 78945263b298b710 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.45 |
| 794fda729382a323 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 797da0fe00cdb6e9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 79929f2bcb1df0e6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 2.08 |
| 79b158313a649614 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 79c764f8924e6881 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 79cee8e85bb381cd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 7a16765a34166eed | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.68 |
| 7a27b9e5fa2d341c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 7a3b39a4a96ed6eb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 7a3ffcbd90a9cd4a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 7a4346d518c04910 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7a6bb91941a9e1dc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.70 |
| 7abc70589c9ccb3d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 7ac2c2817bf5fd18 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 7ad1c95d61e739c8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 7adb6ed346450bfa | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 7b185c0c5d0e3f99 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 7b32ef57c70ef50c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 7b3ad2b809e61e0b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 7b5708fa76c39923 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| 7b577e4ab012d239 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 7b8f1427a21f7e6e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7c262d357b7dfafe | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 7c2bc9c1bfb17df6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 7c7d60896e8c14fc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7cbe397110962d76 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 7cce8c06163e7dc5 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 7cf662216606f358 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 7d2bcb545174dd5b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.30 |
| 7d33042462f7fe97 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 7d63eaca73122ef5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 7d7e18aab2fbbc67 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 7da82962626d2b5f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 7e0b40f976fc255a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 7e34c743d0136cb8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 7e7f67ae9f302373 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 7e8015e064998be7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 7e8e399455c28d3d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 7e96a7a93d24d416 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 7eb2353618803585 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 7f0e6011c1d70b08 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 7f1e196e87253577 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.46 |
| 7f5c440c17db531f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 7f6bade7a4a4a0be | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 7f72b538b1fd41b9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 7f75952f55840c0c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 7fc6b4eca87acf4d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.09 |
| 7fcab4fab4518993 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 7ffdf2985b40db5d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 80020a40cd8241c7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 8025e95ddb7cfdd2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 80350f9c41f82f15 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 803b61793f76e028 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| 80ec689a9fce93ab | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.16 |
| 80ecd93c82ecd607 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 80fa34d498ed56a3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.36 |
| 8102bfa666a5ca99 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 8121b8ea933dcb2b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 8124122e0e6537f1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 816a11f12ebaa61a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 81abbd59e7a8b7cc | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 81feb395a361b43e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 826fc2ca05f982e1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.45 |
| 8272469d77e802c6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 8275cdd646729939 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 82ab45d0aca93749 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 82fac6daad954ee1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 830542673312ea34 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 8335ac6a452e7b69 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 834885ff5a6b8e80 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 83489117fd1d9f96 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 83754f9ff9c5cb5e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 8379ba59cce4f436 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 83a0e52c0a1a9b8f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 83de4ad34fea0230 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 83fa398d1ed9211a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 842f49a09d5fec01 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 8457ab9ebcc0d26b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 845f88de53697ecf | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.29 |
| 848523fac7c6f4e3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 84e2c37c108a0255 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 84eed1518d05170c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 84f3d42cbf72fa01 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 84fac442dfe00f41 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.89 |
| 850b5d052b630d5a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 8519cfaf7fd44502 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 853766d2af154141 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 853bdc85a8dc3e0a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 856bdbb8fe7a645f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 859c7b0deb6cc152 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 85a89a1821a932e1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 85ad2d76e962c4d5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 85b1999ec7f0f0d9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 85c4a29655ff8ad5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 85cb48e6bf9978e9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 85ccad8ba0110d98 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 860ad84304e61b30 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 860c22603ca12717 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.07 |
| 8614f3fc621618cb | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 861f0e6133128298 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 8627dfc750f4cb58 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 865c9c5e592b859d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 866d54a6bccf4a8f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 866d67c65bf0ebcb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 869b20297e6348ac | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 869cb4c8b0064233 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 86b3b1d18205f2fe | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 86cd300dd107e56c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 86f3d71aef1f81b9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 8718535a3f033f89 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 872a7693a3e2167a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 873ae59c219547e7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 87d3f63b2b9fd9a8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.49 |
| 87eaa290d8327e05 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 87fc7e70709d63d7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| 8815c538fc5e8711 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 881d3d2defaa4810 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 8846edd022ce028b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 88d0ad1082e9245b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 88e6cfcdd5d18848 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 89285797b8531b20 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 892a98a830855c91 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.69 |
| 892d19227bbfe2f5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 893545433da3758a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 89403f3818660941 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 897b58f01d62b7ff | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 8a0439b5ca63c448 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 8a20512b27a7ffa0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 8a5e21053eceb53a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 8a9ff5a86767b727 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 8aa7bb0d453ceda0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 8ab667bfb70a79fc | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 8ada961bd7b15ef6 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 8afa4df2a0088f35 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 8b0d52a3fb0b196e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 8b2e6c90420afb85 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.60 |
| 8b4ac18edb946a6f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 8b8e47c6d4a0089b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 8b9e68b5111dcde6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 8bae0ad2ced6ca21 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| 8bbe007aeeec2a5f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 8bc6367ed1da7c7b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 8bf2d37a3a981491 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 8c1fb2bfe8473c74 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 8c241725d74c76fa | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 8c53c43dfd2b6eb4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.75 |
| 8c5fdce1de3b7e64 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 8caa746e86cac167 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 8cafc4c75f99ff82 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| 8cfefbecf33f430d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 8d92918e9f56a28f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 8de64cb4a07778a9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 8e05b9441d9ee4e9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 8e12f9cceb160779 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 8e166927c1064af8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 8e1d0f5de2d6f79c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 8e63b55870169e29 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 8e7b79db782391f0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 8eb9fc2f31b8e8fc | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 8ebb2e955fc1b64c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 8f271484fa9bc44d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 8f3af23450f39b9f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 8f4af427ebf1d094 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 8f6207b6e043aa1b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 8fbd8b8c17aa2acf | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 8fccb2688daae131 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| 8fe266e43ebce73d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 90383aef7b54bf3a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 90e9c08009decd71 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 90fe7f9c03077557 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 910389caf00f1c8f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 91138aca35340a79 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 912650ab14c99234 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 913255b9832689c0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9133c1cf8592ce9c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 913656784edfdb11 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 913bcf02ed9dde45 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 916bac8147c87b9c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 916d9900226323a7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9178c149d3f3a3aa | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 91908780bf40c51f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 919326cac18961a1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.88 |
| 9199316778328af4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 91a955231bc4adf8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 91ae2ff175101d24 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 91e6fe01a247a9b2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 91eab24efbb93ccf | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 91ff2064ac2282f3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 922505f5c2ec9232 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 922e2afa7c09fd11 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 9240e0ba7fef389b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| 9266ca6a23852383 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.47 |
| 92a2ed563eb3152f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 92b04e78dfeb6b5d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 92e474d167c0ae1e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 92e8e99b221a3c6e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 92efe8fe1e4891a5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 92ffe992d24b75c9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 9306c893f0888716 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 934d1cc0fde3fbf1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 935345b5e910fd94 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 9361ddb0d39d33af | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 9369b912143730e1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 936a3909d76bcbda | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 937e2d99a867b9ba | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 939adffe96abbb11 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 93b8936406494939 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| 93bf2ec423cfddd1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| 93f57d55415abed4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 940b74a252923061 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.37 |
| 94137adaf6b27147 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 942e0d8efeb6feab | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 943880912000dd8e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 943d8f2a039c9111 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.74 |
| 948aaeb52a5dd02e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 950f0a98e615b08f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 951a72ae6fdd08d5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 95403c0a5f1615ff | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 95474f112d63eea8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.54 |
| 954c956955dd237a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| 95751b954095ab50 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 957e4465e6e948be | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9589e09b7f36dd2e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 959cc10fa725a172 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.99 |
| 95ad106a4972ec3f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 95b02ea33ad05010 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 95b1074af8e19037 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 95d76cc4568e271f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| 95d7e12aeaee9399 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 95ec846b84a32b2a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 960a0fef70ee7ec6 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.50 |
| 96425bc0b17f8e4d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 967b008af618fff9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 96abeacc6eaa0d97 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| 96c7b597a9ec2326 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 96cd0428c7e46891 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 96ee1d92ece690a1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 96f1be00a3453fff | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 96f4a8de1d8e05ef | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.99 |
| 97297b50d61885c3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| 97314bf4bfd10e89 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| 977e2f8c9ffb3377 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| 97cf37c2e84804c5 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| 9821dcbe2f76660f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 9842e34b561fdc3c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.65 |
| 9881c20abd94e8b3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.99 |
| 98f7e89144d62f0a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.79 |
| 98f90389b89aa314 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.50 |
| 9920a6fbc4e98d70 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 99245fc270841867 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 993aaa2f3c19557a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| 99513b72ca5c4aab | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9968b37e3c9a57ed | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 9996d7da3ac25401 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 999c793db6864086 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 99aa3227027c5e7c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.80 |
| 99bba892cb32473b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 99c114de9f52ab01 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 99c924ab933290da | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 99e4896e83f0fe4d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| 9a7fa27e0ee445e7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 9a8737e1a51cf562 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9a8a11e146218ea0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 9aed70ba67e9d54f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.85 |
| 9b285be16eef961e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| 9b64a439099098e2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.70 |
| 9b82cd1768a0807c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| 9bf7b1349f57ac27 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9c081daf0d271dac | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 9c26b3a3ab7916e8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| 9c5c2b708e639607 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| 9c83265d4438cb1a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.09 |
| 9cba1427d06a7880 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.18 |
| 9ce8a6b63890aea3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.08 |
| 9d3284659d5edc7e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.39 |
| 9d7d259f97b77470 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 9d9615facdf07bbb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 2.20 |
| 9da086ff4d5afeb4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 9dae8d824e714a83 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| 9de92f642bdbe46d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| 9e061e672c41388c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 9e5860e4f852153d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.39 |
| 9e725b8536581c8a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| 9ea5fda85ba24b1d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| 9eb645e0fc651e21 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| 9ec9af0c9047d7ad | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| 9f1acc1531b646da | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| 9f24350e162ac3dd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| 9f2b070d7cef17f6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| 9f2cc5484c034acf | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.88 |
| 9f9066ff4c939f72 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.47 |
| 9fb64773767953aa | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| 9fb7cb322fbae471 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.58 |
| 9fbb2acbfe67dd08 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| 9fc363048838bd3d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| 9fd2dbd3ad8f70b4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| 9fe3122d9694d2ea | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.78 |
| a01b5083f804f71c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| a07b927b7ba4793e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| a0b64906f08d8933 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a0b74b429171eb5f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.80 |
| a0d820fcbf4d3281 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| a0e5fa5744038c70 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| a0e9341d9a188508 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| a10ea8e125f39950 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| a161564be4f8fa6e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| a1979c396eb66b40 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| a1b64a996aa1bebc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a1bea39901241126 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| a1c85c71b57b0a8a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| a23b00fcecac9db7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| a25a515239489f4f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a26ebb2c8ab10449 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| a26fda7bac58b7ec | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| a2a7c35776d72fe4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| a2b64c2ce4b5f445 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a2c03b25c71f9db2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| a30c3b9a7c88ee03 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| a33ad19e5eb55e6d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| a35f2b306cb2b8df | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| a366e52d3edcb19c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a3b64dbf5eca29ce | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| a3c7495b872722c2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| a3cf87128097b947 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.48 |
| a3d15fa9147d2b84 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| a3d2bbc57fd2407e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| a3fb9ea107a29f42 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a44d3783193b8a0a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| a4514c3e4b2bf305 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| a4591b5f5df5a9b2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.48 |
| a47cf2c399126aec | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| a493d9074b013e16 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| a4b3ee9ebbb484ed | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| a4b64f52d8de5f57 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a5053bfe87e66497 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| a57bf97bcf900232 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| a58625d1d8a4aa5a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| a5a25e32de63b813 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| a5b650e552f294e0 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a5def68ae289b2a3 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| a621144d92e5b2f0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| a6453565d3c1d7ba | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| a6591e85521e14c4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| a6838ec879c2b09f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| a695b33d03437f3c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.68 |
| a6acf4189375e705 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a6b652782bc371d9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a6c4f50cf0589a35 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| a6de16f588269b48 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| a7023aa681dccb7d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| a703c56517a45bdc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.19 |
| a7380b1df51a2cd6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.36 |
| a76b6f164112ee99 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| a773f97f56e2c03a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| a7a4315eb060990d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| a7a89329c6cbb9bc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a7acf5ab0d8a1c8e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.47 |
| a7b23192dddb4cbd | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.89 |
| a7b6540ba5d7a762 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a7c94fb91c6a6eaa | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a7fbe0fc9136570f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| a80f8c9dd6a33f18 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| a834b64f790ba25e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| a84d9f7a38dbba11 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| a905566396bc4b26 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| a935adc3996ac696 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.88 |
| a9613084aefd3231 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| a965750ebcad8e75 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| a98604abec28efae | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| a9969547b1142800 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| a9b657319a001274 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| a9eb24aa8e250217 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| aa0a6f4194109124 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| aa1dde898e7b6cda | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| aa503b16355c2e75 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| aa5da0bce275d73d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| aa791de587d72b04 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| aa86e2989bda24cb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| aa87cf7e9ac178b9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| aa903282b95c4e1d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| aae9283865f1c809 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| aaf04c59bfdeea2a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.48 |
| ab0e84648627aefd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ab72284bffee77d4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| ab8097410cba192c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| ab94f7110340f4f4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| abdd60f97376636a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| abe42fd1d66dda46 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.47 |
| ac0b9d8d4771ebb0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| ac247979978dab90 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| ac345de53ced10cc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.79 |
| ac7e2b74b8b2c2eb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| ac90e47e026626fb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.39 |
| aca4032e02947d37 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| acbd2058c3bb4b19 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| acc68d7d4a6a58a2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.80 |
| acc764eb59b30afc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ace1f87a1be9ff65 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| ad2dddb5f9b972fe | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ad3e43e41ce6d2a1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ad78b047a52a6a86 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ad8f2b1a0b65a6f1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| ad9993fda0a0b7a6 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| add74b80a0dfff5b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| ade26a863f519297 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| adeea6987aabc413 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.48 |
| ae1188c2aedd67d1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ae19ecab29fa7ad2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| ae327d98d21eefa5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| ae54dacaf9d5da25 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.70 |
| aeb61aca2bcdb757 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| aeb65f105b21c591 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| aedb96ca6c3ca499 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| af38592f6476a310 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| af53c35b8b75e4bc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| af7033bce9aa3dfb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| af9dbca69bdf1c95 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| afa18e93bc433a24 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.87 |
| afb3fc0d3dd9eb6a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.48 |
| afb494d1c8cf8794 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| aff7c8748f85ea7b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| b00d5bc08714a4e1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b011d2315362144a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.95 |
| b05f3e71038dde3c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| b06159879bfa4e1c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b0b662364f4a30a3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b0c211185d9d3ee9 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| b0fa10dac9eccbdd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| b1014c2f202163a6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| b12308ed9e6072ba | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| b18555f0374f7001 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| b197d408e7951855 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b1b663c9c95e662c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b220e4094844c6e6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.06 |
| b23e33c0e8d9cda5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| b28a5be6c36a2ca9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.57 |
| b2a08d109e2eeba1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| b2b6655c43729bb5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.30 |
| b2d62206ab2781b7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| b2e610ff90db12d0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b30496a6654ac67b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| b345747322d03436 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| b352009ce9f7de4f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| b3b666efbd86d13e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.30 |
| b3d2c473e17eaf5a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| b3d899a47983685d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.66 |
| b3da0d8af85042a5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| b3e5b03d2b5f5c26 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b3f0ee0a1ab90d3f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.56 |
| b3fb4de0ed2199cb | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| b400ac46215604b3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b440c9bbf9537f54 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| b48010c0b36b2657 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.87 |
| b48f0c16aa79de49 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.67 |
| b4b6055c13a49e11 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| b4b66882379b06c7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b4b7bd81c4876890 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| b4c91683df6852cc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| b4f797c12e939ca6 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| b5187a1624f4cdcb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| b5336f26e260f2d1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| b5355c1c54dc0331 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b54d2887d2ac287e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| b5741180bea023e9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| b5760860b512dd09 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| b57744faa7671237 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.67 |
| b59089a19af1e580 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| b592d2d916f3fa10 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| b5952f2ab988c5c5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b5b66a15b1af3c50 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.38 |
| b5f90549f1832bd8 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| b624725875ca3f89 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| b6577b805dc40d1f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| b65937b5f3616d54 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| b67b8a9e07ba0fcb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| b68f83c9d712487e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b69b5f538a9e38be | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| b6b66ba88a801949 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b6d8f43f4d8ebad2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| b6efb163e11127a6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| b7592f2081b8924b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| b7766d0728b4b2fc | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| b7b66d3b04944ed2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b7c9be79fec804f2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| b7fdec5c47c367c7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.99 |
| b85ab173e77bfd18 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| b863ad808db12435 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| b873733314d56470 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| b8b5795e344ec13d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| b8b66ece7ea8845b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.39 |
| b8da7b966822c4cb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.15 |
| b8deb434282051ed | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| b8e59ea61cfacddb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.77 |
| b939d65467be5329 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| b94c88cf5fcf12ae | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| b95b1ae1b22c6b6e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.66 |
| b97a5b02fd9351c5 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| b9aff42d2cce6f0a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| b9b67061f8bcb9e4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| b9ceb0cf464d1460 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| b9d302abf4e5a2f2 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| b9d670dc189b94c9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| ba059c1954603e20 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| ba1db8a39e6e7944 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.50 |
| ba593e01ac53efc0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| ba60ea9717efc518 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.77 |
| ba9130ee1f5d6511 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| bab671f472d0ef6d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| baf9385070bf9765 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| bb29307b8816bf48 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| bb4a5675dfc9d75a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| bb8aea7072c992a5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| bb920acd5a289fac | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| bba4f0c50f39d188 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| bbb67387ece524f6 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| bbe62bfbc0f146b2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| bc35ecfb25aa6072 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.04 |
| bcb6751a66f95a7f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| bcbb124e3b7c2e21 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| bcdb9b2b0684aa36 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| bce72aa3f78efa20 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| bd0bedc522b76a6e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| bd15220ebf80fe71 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| bd31b961216201f4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| bd4bfea0f45268bf | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| bd7489d747d5e426 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| bd7aad369d60a5cf | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| bdb676ade10d9008 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| bdd5b9e3c84bca6a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| bdf8b2b9f3f3c9b0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| be2fe709ff5f1f64 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| be4b9aa07d0da0d7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| be529680e9d79c7f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| beb95ed3bfc0b820 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| bebd06cd0ddc7776 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| bee275cc89c79583 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| bf0234b8b4cb8647 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| bf0ba514d124c11b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.75 |
| bf32985baaefcc9e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| bf3e99bd287cb620 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| bf8b9f3f359b3210 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| bfadc50f2c7d8fc2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| bff03013fe28d5be | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| bfffd56c32502057 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| c01d8bb107e8977c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.68 |
| c041a85a90d94e8d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| c04cda8f340beb0e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| c0acc2753deb68c8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| c0b8daacb9bfd92b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| c1021faff12a9566 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| c1032731485caf4c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| c129c33976e1448c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| c156ce4c88e5df1d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| c1a1ac32bb504d79 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| c1a94cb00edb095f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| c1b362db89f57ed8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| c1b3c1bfce9ccb1a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.65 |
| c1d0523106eb77c4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| c1e82a11c381c1e4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| c22eb0a3a7a21cf4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| c2445a0c7f1baf01 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| c24d7f32433d3245 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| c28c72746da851eb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| c30afe76872a7765 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| c339c6cf89e9ec28 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| c35607e3e069c418 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| c37558e75380115a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| c3764287324ff300 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.79 |
| c38c98c95c4f2992 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| c39b3c0066bca127 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| c3ba161a7823f359 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| c3c9a4b1169642b8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| c3d0aa75c7a860e0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| c3d908b651371f0f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| c415c630b04afe53 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| c4408e885677af29 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| c494889e38e4926b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| c49895e8c359ee6b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| c4ac03b007094001 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| c4b404cc8fb362eb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.15 |
| c4e5e7eb8dba27cc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| c51a3f42140283c7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| c5305cf6df103f43 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| c548fa32e0af85e3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| c56d2fa3a715f1c6 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| c5aa0d4b65cfb4da | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| c5ddbe73eee0e87c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| c6519a89d57b417c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| c6647bd26413cd21 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| c66e322ca61f66c9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| c6908b8c0bfbd697 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| c6921378105e2855 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| c6c88546153b1e81 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| c6ccd2a4f02b4817 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.45 |
| c6e7eeaccd13df05 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| c71bc45e595b066b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| c721a0d986e4dcf2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| c7717e998d349f80 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| c7abf53eae1dafad | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| c7b7a5e967b16068 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| c7d8b5874bb36436 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| c7f8f6b8084eddab | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| c8487f30c2581fe9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| c8b7966a86d354f5 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| c8edf5882d8b8ccd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| c9478cd376c31dfe | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| c94e349056ec1223 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| c9c673ac617528b5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| c9c6d710303bd7b9 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.57 |
| c9fc76cdd443bb46 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| ca480b49068c2a60 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| ca58baec338fed4f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ca5a53e154d00070 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| ca702ac33946a384 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| cac0b55a82c33443 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| caf3a47e401f323d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| cb3bf7e649a4ee0b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| cb3eef6eaa6cf1cd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| cb5d66b26f1b360f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| cb614d6e4becdfc1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| cb63ed3abb48f7a1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| cbab236b877e679e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| cbc0b6edfcd769cc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| cbd7cd28b36441ab | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| cc0defbe8f24c337 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.39 |
| cc1dba58472ca793 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| cc7d10a99a542584 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| cc936db6ed7e987d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| ccc37bdcb50a5a99 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ccc54f642010aa43 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| ccf2aec74c004d7e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| cd132688dae82329 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| cd15fe2c0494bf53 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| cd24bc38f418d43f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| cd3c929784843efe | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| cd520d954c78c2ae | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| cd54f7b14aa0d4ca | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| cd9c720b62156afc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| cdb152d411aed2d9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| cdc9aab01f9d52c1 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| cdc9b46f697b553a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| cdca3fca4c23e84f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| cddb56b0023dd4e7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| cdefac2a0d422adf | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ce11e6d607073ee3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| ce15fb705edf5edf | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.59 |
| ce1fbe017488a82c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.62 |
| ce3f4d7af0044bd3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| ce4ae0193c461890 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| ce63075c9fb8980b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| ce723c4c0a28fb29 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| cea95feec31b71ff | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| cee07f1e26bbb203 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| cefe580be6198614 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.79 |
| cf0424ebcf3e703a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.69 |
| cf4a555e94bfcd69 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| cf6ed693ed2065d4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| cf9645cbe689b9cc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.48 |
| cf9ac29bff7b9896 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| cf9fdde1f39ee990 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| cfd4e057fced3c86 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| d0033ece6f8bd253 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d02c727ac471418d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d05d2a07eb409fb2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d06590153b597f82 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| d06fcf013079afd2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d0ddc5cda154e9c2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| d10ec18a4175bd5b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d11ad68988f18b7a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| d14cc55ea80570a1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d15a39ff9cd593e0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d1839d41e5870b1c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d18a6152de861bab | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| d19afd1afe8c6c87 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| d1a28cda9687fccb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| d1ab2cdd9355fc8c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| d1c09293d374f3c2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d1c8984b62630c04 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.46 |
| d1ee95c4816261c5 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d1f459287456196f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| d21f3b08bfd404a3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| d2264385af36156c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| d22c2025adf6d310 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| d22d45313cafe882 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d247867eaa150169 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| d2893b01da717ebe | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d29512ddc596c0aa | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d349dde227839f75 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.27 |
| d359ffa7f0e8dade | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d38d781654ccb9cf | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| d391c00aa55972af | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| d3a57dbab66b3c73 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| d3c631191ec6fe94 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| d41c510b4f254376 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d44bbd42ff510711 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| d4888325bbdd20f2 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| d4900ba2bbf705bb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| d4d95fdf79c0ea82 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| d4fac243dc5a4580 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| d52545ca49d24807 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| d53e1f2b1f4c78f6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| d5410c7636806db3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| d5847d343527ba6d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d59ec45d9f0e4398 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| d5fb5e191cb13bc0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| d60945524328e7bb | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.58 |
| d61ce48f5d12ccae | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.09 |
| d678aa1dc430b31a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d682162c1722c377 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| d6b5a724c184db59 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| d6e3bbdd2a8eea8a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d6f8016df802712e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| d72b88c5c0fb3558 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d7669b78506470dd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| d7ecbde97c729fac | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| d7eda474a5a9e1fb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| d802b28455924b65 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| d80376535a01fffa | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d8424561ae642932 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d8bf9c1dbede4ad8 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| d8d0a11dce190a7e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| d8ec2af753d6a524 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| d9c0b3b85d0e90b1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| d9e219cfd115c4f8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| d9f19fdb7422eb5e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| da201933c0137236 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| da3f541a76b92ef3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.57 |
| da6835dc01f37f1d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.99 |
| da6e24d2a0c5bf41 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| da72bca799868a68 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| da7cab12eab628df | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 2.40 |
| dab806fb9526d16e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| daccd4689263bfa3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| dafde14fb8e190d2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| db1b82149230d705 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| db2a59b6957b279b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| db408de2e0f34e6f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| db4679b43cb4d931 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| db4b850e8f8eed8d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| db5ec8dac8264453 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.94 |
| db685026a628dd13 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| dbaaac6356bbccda | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| dc17d8ce14fd763f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| dc42073e2dfad9b1 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| dca06fd53ddf05ae | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| dcc657852f61faa0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| dcf80262f9582fa5 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| dd467a8881f05ed1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| dd70dc61e69a33f6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ddb28ccdb7809ad4 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| de0d0485e54d2864 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| de3b4e006a797edb | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| de9aa3a9c68a6196 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| dea1111f10b0e0e2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| ded0f4907d8aa53b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| def33a13e8bb850e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| df124e3e2e2ca169 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| df1f88571d486f46 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| df23a3f3e2fc53fe | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| df491342124df2a1 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| df63d944dc532a29 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| df96cdfe75a3426b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| df9be822080dd4ed | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| dfa3022f155ca84e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.48 |
| dfb8a430e81f93eb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| e0323e0b8630af1e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| e065ce1780c8bbe4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| e0a76e7bf24c5f64 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| e0b8d00a1769a6ab | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| e0d0c947d7ac624c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| e1003c993f22750a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| e11277966313132d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| e133a33a631f5ee3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| e161f74f6f78885a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.20 |
| e177061bfaa20fd2 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| e188f6972eb15a82 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| e191a600f2a21dff | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| e28302578ba70c02 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| e294b860dfda1d9b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| e2a40b28f6572535 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| e315886ccb98bb63 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| e325296edba00abd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| e3603d172cf83dc2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| e3a3f923f307421c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| e3cbdc41f56ffbec | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| e3f44539acda1c7e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| e42c7fa5ba719bec | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| e44cc3c50dc1d4fc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| e4517d1f03e280cc | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| e463e123b09d3aae | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| e47d621f29bf151c | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.49 |
| e506908176880432 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| e55dcb5160446112 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| e570682b1cf6a544 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| e5892c1998fd6670 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| e592c1661542f44b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.77 |
| e5bee56ad4f4d619 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| e5ebcdbdbb4bc02a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| e65619203e75a165 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| e679252f248d232a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| e69d3aab9f2cafb4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| e6eb243334f1d52c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| e6ffa2f72468661a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| e705c7230048977e | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| e7b7cb9c26c45d8f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| e7ed2a889bb054c3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| e7feaebd6f34b6c0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| e829423e794b6c85 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| e83626bfc339ccd4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| e83bbad5f535925a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| e857b0a49feb1a89 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.49 |
| e85fcc8f947ceef0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| e86519b1c174bdb2 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| e89d537f968a166c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| e8a01165a05fe99e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| e8d8ea8f8e7a600e | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| e90806a42f547421 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.57 |
| e92dac063b84281f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| e93ca94911e378e0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| e94b0a9aaa82b92b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| e9a10736f791a66d | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| e9b99471fb532d62 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| e9ee364c2632c1f3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| ea32787b63eac5fa | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| ea362596d78d28b3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| ea46e4a67e46cecb | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| eaaf812be195717c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| eab4f1697c04ebd8 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| eac7c3e8742d651b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| ead55f7c4ffffc67 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ead9b1045a23a489 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.49 |
| eb0c50fb1b779906 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.75 |
| eb69dd4affe61305 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.30 |
| eb776e159b11ca2e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| eb795fd3deb0151e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| eb7bc74bc09f5ba8 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| eb7c55c18ed2f590 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| eb987f616b280ccc | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| eba80cafc4c163b6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| ebb6e782c60a75b7 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| ebc3041323c23088 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ec0a1bfeb160cf35 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 2.10 |
| ec201846fb5a7d43 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| ec53de573780ee42 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| ec9169b53f0937b4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| ecaab1880b4852bd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| ed092371bdce3486 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ed23861b925a0bec | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ed6c0a9b7004db08 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ed8f6fdd5c6b032c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| ed9961f83b5fd091 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| eda5fd2f996fb09a | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| edb04e7754ba0180 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.89 |
| edb5f2e3fee02a78 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| edcfd2a59ebd7464 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| edf7c79fafb99fa2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| ee5b145521feb94c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ee6ab1d5cd86cc10 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.69 |
| ee9dc239bd905884 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| eebd03a87b928ce7 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| eedce4cc3cf4d93f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| ef203a42f31a2a2b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ef2a51dd767e6cda | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| ef327a709e80c523 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| ef3f3a02b95b81d9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| ef480c3a8041c65f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ef74768508692b68 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| ef7d43bde2e1d0bc | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| ef7d745c75207cad | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.49 |
| ef8ea268b06dfd8f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| ef929fa65ce2c89f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| efae4e65bcbaf246 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| efeac92fe18b6252 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| efeb2c9146fbce9a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| efedea9c3087e8dd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| f03c57ff3a801066 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f079a12f41664594 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.59 |
| f094500d8b512016 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f096fc545af98e95 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| f0a6fde82750a601 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| f0c5d5908a85a781 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| f0d340065a9ddbab | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| f104f5a65c9a12a7 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.20 |
| f10a78382912b7f3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| f110c8db6a0c1c5a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.79 |
| f11a69bf83fcc4e8 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| f13296f16e520b66 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f1515552ca2d25bd | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| f159ae4c119bdd07 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| f17bd513293b11ea | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| f18319f4704f7de9 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| f186aee08956081b | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| f1c01fda4b3ed9cd | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f1c307cc595ee189 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f22701c3f6c2e17e | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| f33ada4c566c8361 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| f35579c46cdc1b13 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.80 |
| f3c43696d36d4473 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f3ea43d62a993b2b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| f414e39abc7edf9f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| f470a76b86cfc084 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| f47203ff000cf542 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f4a96d15a42abe98 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| f5641fce76ba8eaf | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| f58370da529f3769 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| f598f7ce6688547b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| f59f812b5b496d8c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| f5a9bec5a16b0cfc | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| f5af927cdded0d3f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f5c26454b881484b | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.49 |
| f5d9dba6ec73c56b | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| f5fc1e10a5f9cc1d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| f60f8873dd97563c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| f632edd3a00bbc4e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f64a536d693aa492 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f65854ca719a940f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| f6cf2af670fa9a31 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| f6d00b9d95fe6b54 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f707539eb1c875f9 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.28 |
| f731bb6fac76b6c0 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f7350c1147d910f4 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| f76cbf99d0a8c2d6 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f775482de94f1c3c | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| f775b11063e08b8d | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| f78fae196fc794d2 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| f7963efdb67b7cc2 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| f7ab225497ecc80f | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| f7ae7c8cdb072751 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.96 |
| f7ca05e01f37706d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f7dfb1914440b61c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.46 |
| f7e6d3c911b77d7a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| f7f912f1aec1e820 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f822c9e8272f8fd3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| f87623f43e970259 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| f88449ffaf5e035e | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| f887653fea30cc2a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.60 |
| f893152190c00e0a | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f8e1691ca8a534ff | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| f8f732abf56ad55a | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.90 |
| f914ed40d7bd8e67 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| f91cbbae4f055905 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 2.00 |
| f93f168c34237adf | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.69 |
| f94c9dd669410fbd | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| f95a95831d4d194c | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| f976df2caa18eca3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| f97d73dd54a064a6 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.10 |
| f984d981d47cdf16 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.47 |
| f9badd44d00c4c9f | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| fa124672bac785b3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.85 |
| fab4d074873e2651 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| fb42223f65748060 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.90 |
| fb4a3b1aa9fc8f9f | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| fbc3178a1e28f8e3 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.30 |
| fbf066acb4cc780f | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| fc0e4d93f5e43dd2 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| fc4636f7c7f619e0 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.56 |
| fc5618f6d0292de3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.10 |
| fc7c9cc7056ee22e | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.29 |
| fc88fb108e65c119 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.30 |
| fc8aa35fe8056b8c | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| fc8bb967ec2107ee | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.50 |
| fc9c7eb6f7974bf1 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.70 |
| fca27d34b75aee07 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| fccaae4741824c88 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| fcea1b809e531c51 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.40 |
| fcf46da9884887f4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| fd2717a539b13516 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| fd401afc117afd93 | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| fd4254d64c3ff05d | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.60 |
| fd88908501eae1ec | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.40 |
| fdeb4d8e7698ea77 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| fdebcca07f9b92ef | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| fe0bd87c82a91e45 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 1.00 |
| fe1f040f27f8d488 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.50 |
| fe2aebfa075e65af | dispatch.central.2-0b4b198b | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| fe2f78e461ece477 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.00 |
| fe51caa2f7a34247 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| fe84d2e777759274 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.60 |
| fe9a2a3df52e8720 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 1.40 |
| fece5d5b83b890ac | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.94 |
| ff035250696fbce3 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.70 |
| ff520a7ffd4279c4 | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.80 |
| ff532737788fa80a | dispatch.central.0-80616896 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ff768e8273e42c8b | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ffce92425fc7d2c3 | dispatch.central.1-6988a808 | dispatch.central | flat | wasm en-us+f2 p50 s172 | 0.50 |
| ffd019c86ecf484d | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.40 |
| ffe2cdf9efb1caf0 | tails.1-0e127cb3 | dispatch.central | urgent | wasm en-us+f2 p50 s172 | 0.80 |
| 06ac7f87578612a6 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 1.23 |
| 2a2956d2045416cf | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.49 |
| 43243768fd89ee43 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.41 |
| 471246c8831f0151 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.44 |
| 4d8479fd1c9c6740 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.45 |
| 627022fd2f273320 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.65 |
| 6edde697a904c99e | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.39 |
| 6fdde82a2318ff27 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.38 |
| 71007bffced0b552 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.44 |
| 71254cd8122c7255 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.41 |
| 74ddf009857e0ad4 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.41 |
| 75ddf19cff92405d | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.32 |
| 76e6ed8b751c1c12 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.45 |
| 7ad3ea9c3a48a7a3 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 1.32 |
| 82bc925c50559013 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.41 |
| 836cccbabcefdc57 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.63 |
| 8a23360dd3a6ca94 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.49 |
| 9f20855609db2955 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 1.33 |
| a359b29bcdfd98c2 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 1.70 |
| a55fcfe4299e15dd | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 1.06 |
| b3823cc0587893e3 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.59 |
| bc995ced4a491552 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.50 |
| cb5588c3e0be3730 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.39 |
| cc02bdeecd0b62c7 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.53 |
| ce2a5a59092f3ff6 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.47 |
| dac916a84f448c8f | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.35 |
| db6561542a5ecc03 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 1.32 |
| e302d256d03a823d | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.91 |
| e35dfd5050fd9d27 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.39 |
| e90ecac8ad465de7 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.52 |
| f033173e7a164ebf | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.71 |
| f59c38d17a7ab662 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.78 |
| f70671f079dcd005 | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.77 |
| fc2b5cbea54c431b | tails.0-87e48ebf | dispatch.sergeant | flat | wasm en-us+m1 p26 s140 | 0.69 |
| 0f9897ff013a8f10 | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 +es runs | 3.85 |
| 37a5584e01cba2f7 | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 | 4.01 |
| 4f856d71925d60c6 | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 | 4.39 |
| 554a82534b90d22c | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 +es runs | 3.88 |
| 7294380fd412ae64 | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 +es runs | 4.95 |
| 97de499e8ffc3c11 | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 | 4.13 |
| a1769b9f37bf63fe | misc.3-3eb9ea71 | dj.radio.caribe | radio | wasm en-us+m3 p48 s178 +es runs | 4.04 |
| 6348ce7e17ecbd23 | misc.3-3eb9ea71 | dj.radio.easy | radio | wasm en-us+m7 p57 s178 | 3.73 |
| 853f76f75147e844 | misc.3-3eb9ea71 | dj.radio.easy | radio | wasm en-us+m7 p57 s178 | 3.22 |
| 8b33d80342085cbc | misc.3-3eb9ea71 | dj.radio.easy | radio | wasm en-us+m7 p57 s178 | 3.78 |
| 98fe41aa61923dbb | misc.3-3eb9ea71 | dj.radio.easy | radio | wasm en-us+m7 p57 s178 | 3.86 |
| ea6fb6c062fc996b | misc.3-3eb9ea71 | dj.radio.easy | radio | wasm en-us+m7 p57 s178 | 3.47 |
| 0448b47ca184c43b | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.81 |
| 611fa46a9aeb3b97 | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.70 |
| 787feca50f552604 | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.04 |
| b42d78dd6c615950 | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.74 |
| cb1ec7e934dbd75a | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.46 |
| cc16aec5be5616e6 | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.57 |
| f0e34218a8089bab | misc.3-3eb9ea71 | dj.radio.hourly | radio | wasm en-us+f2 p53 s178 | 4.14 |
| 33371a9eb6f23837 | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 4.45 |
| 4aa65cb8d406bd25 | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 4.18 |
| 4e491147f24c4ac0 | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 4.21 |
| 88eff56df0ee9a38 | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 4.89 |
| aca57a0c5a2aac8d | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 4.07 |
| b5e2bd6fb529b56c | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 2.45 |
| dba02268360a8bff | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 4.59 |
| fc842a4ebb06c8a7 | misc.3-3eb9ea71 | dj.radio.night_owl | radio | wasm en-us+klatt3 p51 s178 | 3.83 |
| 292ef0d3bd0f44bc | misc.2-01910257 | Mr. Fink, who owns the building | neutral | wasm en-us+m6 p42 s171 | 4.27 |
| 61019ff7fb901f5e | misc.2-01910257 | Mr. Fink, who owns the building | neutral | wasm en-us+m6 p42 s171 | 4.33 |
| 757631881a9a40a5 | misc.2-01910257 | Mr. Fink, who owns the building | neutral | wasm en-us+m6 p42 s171 | 3.85 |
| ad097e85301d1694 | misc.2-01910257 | Mr. Fink, who owns the building | neutral | wasm en-us+m6 p42 s171 | 4.07 |
| 10de681bb0efe396 | misc.2-01910257 | Mrs. Oberholt, the landlady | neutral | wasm en-us+klatt4 p63 s166 | 4.09 |
| 33c0c24099854159 | misc.2-01910257 | Mrs. Oberholt, the landlady | neutral | wasm en-us+klatt4 p63 s166 | 4.06 |
| 3b02967d1d5685d4 | misc.2-01910257 | Mrs. Oberholt, the landlady | neutral | wasm en-us+klatt4 p63 s166 | 4.16 |
| 7b1eec36009f4545 | misc.2-01910257 | Mrs. Oberholt, the landlady | neutral | wasm en-us+klatt4 p63 s166 | 4.26 |
| 02f2f68c39d637e3 | barks.0-7fb85e7c | npc.ambulance | weary | wasm en-us+f4 p59 s170 | 4.56 |
| 217fcf07d8035334 | barks.0-7fb85e7c | npc.ambulance | calm | wasm en-us+f4 p59 s170 ~dry | 3.03 |
| 3dd2ba3fa4b36ea0 | barks.0-7fb85e7c | npc.ambulance | urgent | wasm en-us+f4 p59 s170 | 1.82 |
| 64c25be5c87023d8 | barks.0-7fb85e7c | npc.ambulance | weary | wasm en-us+f4 p59 s170 | 4.92 |
| 89b0e3c12cfbd9c0 | barks.0-7fb85e7c | npc.ambulance | brisk | wasm en-us+f4 p59 s170 | 1.76 |
| 9cd09ed116565b14 | barks.0-7fb85e7c | npc.ambulance | dry | wasm en-us+f4 p59 s170 | 5.33 |
| b01cb924a6be2679 | barks.0-7fb85e7c | npc.ambulance | calm | wasm en-us+f4 p59 s170 ~dry | 4.22 |
| b131adce1a34a895 | barks.0-7fb85e7c | npc.ambulance | urgent | wasm en-us+f4 p59 s170 | 2.91 |
| d5f0e3d4dc86f271 | barks.0-7fb85e7c | npc.ambulance | brisk | wasm en-us+f4 p59 s170 | 2.28 |
| f60c6ef9691ccc50 | barks.0-7fb85e7c | npc.ambulance | brisk | wasm en-us+f4 p59 s170 | 2.30 |
| 2461c73d653275ae | scenes.5-fb9c26c1 | npc.arcade_patron | smooth | wasm en-us+klatt4 p68 s173 ~charming | 4.12 |
| 420d9bdad222877d | scenes.5-fb9c26c1 | npc.arcade_patron | sour | wasm en-us+f5 p67 s172 ~annoyed | 4.73 |
| 5caa29868e2dd4dd | scenes.1-b22ba48f | npc.arcade_patron | curious | wasm en-us+m3 p44 s175 ~friendly | 0.59 |
| 9492b6ef6b7d977c | scenes.1-b22ba48f | npc.arcade_patron | dry | wasm en-us+m3 p44 s175 | 2.38 |
| 9aa3e9484b275233 | scenes.1-b22ba48f | npc.arcade_patron | sour | wasm en-us+klatt3 p44 s175 ~annoyed | 3.69 |
| d7b992198009e388 | scenes.1-b22ba48f | npc.arcade_patron | curious | wasm en-us+m3 p44 s175 ~friendly | 0.61 |
| e43f950abe66ac39 | scenes.1-b22ba48f | npc.arcade_patron | tired | wasm en-us+klatt3 p44 s175 | 1.71 |
| 17f007daaed9996d | scenes.3-73b7f21e | npc.atlas_thief | rueful | wasm en-us+m3 p22 s139 ~sad | 5.68 |
| 503ca5692f570fc0 | misc.1-d84ec30a | npc.atlas_thief | winded | wasm en-us+m3 p22 s139 ~urgent | 2.51 |
| 8fa5aa1fd88ded02 | scenes.3-73b7f21e | npc.atlas_thief | grateful | wasm en-us+m3 p22 s139 ~soft | 5.31 |
| a210e8e41ee4a7c5 | scenes.3-73b7f21e | npc.atlas_thief | quiet | wasm en-us+m3 p22 s139 | 6.27 |
| 1c7e6ee0e13f4d4f | scenes.2-2104109d | npc.bank_teller | dry | wasm en-us+m6 p36 s162 | 3.22 |
| 402a9815f318ea26 | scenes.2-2104109d | npc.bank_teller | dry | wasm en-us+f5 p63 s168 | 3.73 |
| 59c3c8dc442fc7ad | scenes.5-fb9c26c1 | npc.bank_teller | flat | wasm en-us+f1 p66 s170 | 2.57 |
| 839f24a1ee50f514 | scenes.7-6036dec4 | npc.bank_teller | brisk | wasm en-us+m4 p42 s170 | 2.91 |
| 9a879f77ec924f74 | scenes.7-6036dec4 | npc.bank_teller | brisk | wasm en-us+m4 p42 s170 | 5.71 |
| a58c9e2fcb314af2 | scenes.6-3923a7e7 | npc.bank_teller | flat | wasm en-us+klatt3 p42 s171 | 4.69 |
| adfdaee22afb8c67 | scenes.7-6036dec4 | npc.bank_teller | brisk | wasm en-us+f4 p66 s171 | 4.95 |
| af3c415f7bc088e4 | scenes.5-fb9c26c1 | npc.bank_teller | flat | wasm en-us+m4 p42 s170 | 6.65 |
| f9d122274b9c970a | scenes.2-2104109d | npc.bank_teller | wry | wasm en-us+klatt2 p52 s148 | 4.66 |
| fbfe96ee4ce10557 | scenes.2-2104109d | npc.bank_teller | breathless | wasm en-us+klatt2 p60 s162 ~urgent | 3.33 |
| 002e8b53cc1f8a06 | misc.0-e38f8267 | npc.barricade_cop | wry | wasm en-us+m3 p58 s169 | 2.54 |
| 04caa607f5afbb4c | misc.0-e38f8267 | npc.barricade_cop | weary | wasm en-us+m3 p58 s169 | 4.13 |
| 0c70455984a84c8c | misc.0-e38f8267 | npc.barricade_cop | alarmed | wasm en-us+m3 p58 s169 | 2.86 |
| 0d1a54c0efe5e60d | misc.0-e38f8267 | npc.barricade_cop | weary | wasm en-us+m3 p58 s169 | 3.38 |
| 1262989e609f5467 | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.14 |
| 1311fd966c3faacd | misc.0-e38f8267 | npc.barricade_cop | grave | wasm en-us+m3 p58 s169 | 4.44 |
| 1635747ed6264487 | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.86 |
| 1f70371fd5ba4340 | misc.0-e38f8267 | npc.barricade_cop | weary | wasm en-us+m3 p58 s169 | 3.84 |
| 254c20e50c138ad8 | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.39 |
| 385ab603a4109106 | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 2.38 |
| 391c5a2322c87adc | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 2.93 |
| 39e42958cecba8fd | misc.0-e38f8267 | npc.barricade_cop | wry | wasm en-us+m3 p58 s169 | 2.87 |
| 44513a57aa06fc5c | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.73 |
| 4b5c266230c23f33 | misc.0-e38f8267 | npc.barricade_cop | wry | wasm en-us+m3 p58 s169 | 3.60 |
| 54eeefbba486f624 | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.09 |
| 59769e119343a944 | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.35 |
| 6fbc0760009255e5 | misc.0-e38f8267 | npc.barricade_cop | weary | wasm en-us+m3 p58 s169 | 3.24 |
| 74de1c5ac4560c6d | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 2.81 |
| 7e70b7e996c0daf6 | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 3.23 |
| 875743d4e9399d9f | misc.0-e38f8267 | npc.barricade_cop | weary | wasm en-us+m3 p58 s169 | 3.20 |
| 9c00d6ad80c442cc | misc.0-e38f8267 | npc.barricade_cop | weary | wasm en-us+m3 p58 s169 | 4.17 |
| 9fd58cb1dd1dc27a | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 1.91 |
| a348bb2d0b5d8234 | misc.0-e38f8267 | npc.barricade_cop | wry | wasm en-us+m3 p58 s169 | 2.56 |
| b3b8b0c0fbf4781b | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.40 |
| b8740368f72c4de5 | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 2.65 |
| bedf8d2317aa1742 | misc.0-e38f8267 | npc.barricade_cop | alarmed | wasm en-us+m3 p58 s169 | 2.51 |
| c8812b24db22e865 | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 2.59 |
| d587d36bb902522c | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.41 |
| dd1583a80f242d4b | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.05 |
| e02ac295f0a3e6c2 | misc.0-e38f8267 | npc.barricade_cop | alarmed | wasm en-us+m3 p58 s169 | 1.82 |
| eefa7f713c15a0fc | misc.0-e38f8267 | npc.barricade_cop | annoyed | wasm en-us+m3 p58 s169 | 2.76 |
| ff0b86e14114fbe6 | misc.0-e38f8267 | npc.barricade_cop | flat | wasm en-us+m3 p58 s169 | 2.06 |
| 000675efdce5ac12 | barks.0-7fb85e7c | npc.beat_cop | easy | wasm en-us+f1 p57 s159 | 4.06 |
| 01fb61bbbab963a6 | barks.0-7fb85e7c | npc.beat_cop | gruff | wasm en-us+f4 p57 s159 | 2.13 |
| 04a4fd25a3451fd2 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+m7 p34 s159 | 1.68 |
| 050cf860f93b2153 | barks.0-7fb85e7c | npc.beat_cop | dry | wasm en-us+f4 p57 s159 | 3.33 |
| 0a49706228f36301 | misc.2-01910257 | npc.beat_cop | amused | wasm en-us+f4 p57 s159 ~friendly | 3.10 |
| 0efce63524d63dac | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+m7 p34 s159 | 3.53 |
| 1631527443baf081 | scenes.5-fb9c26c1 | npc.beat_cop | relenting | wasm en-us+klatt3 p33 s159 ~soft | 5.79 |
| 19b704b9abd0ab50 | barks.0-7fb85e7c | npc.beat_cop | softening | wasm en-us+m7 p34 s159 ~soft | 4.01 |
| 1a6cd2930ecd1dd6 | barks.0-7fb85e7c | npc.beat_cop | stern | wasm en-us+f4 p57 s159 ~cold | 4.91 |
| 1ad2af2161b2dd8e | misc.2-01910257 | npc.beat_cop | dry | wasm en-us+m7 p34 s159 | 3.31 |
| 1bd2ddc242422c43 | barks.0-7fb85e7c | npc.beat_cop | annoyed | wasm en-us+m7 p34 s159 | 2.31 |
| 2002e790932de7f5 | barks.0-7fb85e7c | npc.beat_cop | respectful | wasm en-us+f1 p57 s159 | 4.18 |
| 212c14bdb0735e46 | misc.1-d84ec30a | npc.beat_cop | flat | wasm en-us+m7 p34 s159 | 3.67 |
| 2e1eaccfff8e7846 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+m2 p33 s159 | 3.63 |
| 2f5860f3d310e060 | barks.0-7fb85e7c | npc.beat_cop | tense | wasm en-us+m7 p34 s159 ~worried | 3.46 |
| 2f978024a67492bb | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+klatt3 p33 s159 | 3.86 |
| 2f9c5cd72ba07a06 | barks.0-7fb85e7c | npc.beat_cop | dry | wasm en-us+m7 p34 s159 | 3.54 |
| 310aa0beeac37d7f | barks.0-7fb85e7c | npc.beat_cop | contemptuous | wasm en-us+m7 p34 s159 ~cold | 3.38 |
| 314a128b42b102f8 | barks.0-7fb85e7c | npc.beat_cop | tired | wasm en-us+f1 p57 s159 | 7.07 |
| 3a6b7dfa632d13dd | barks.0-7fb85e7c | npc.beat_cop | alert | wasm en-us+m7 p34 s159 | 2.48 |
| 3b37ed372847bcd4 | barks.0-7fb85e7c | npc.beat_cop | dry | wasm en-us+m2 p33 s159 | 5.43 |
| 3b3b2c0557299578 | barks.0-7fb85e7c | npc.beat_cop | nervous | wasm en-us+f4 p57 s159 ~worried | 2.86 |
| 3e8f55eb8b198ade | barks.0-7fb85e7c | npc.beat_cop | stern | wasm en-us+f4 p57 s159 ~cold | 3.78 |
| 3fa479fb1a31b70a | misc.2-01910257 | npc.beat_cop | flat | wasm en-us+klatt3 p33 s159 | 3.05 |
| 40e84d4bf32a622e | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+f5 p57 s159 | 4.06 |
| 40f8edb7c7fb40f4 | barks.0-7fb85e7c | npc.beat_cop | warm | wasm en-us+m2 p33 s159 | 4.44 |
| 45693b823313723b | barks.0-7fb85e7c | npc.beat_cop | provoking | wasm en-us+f4 p57 s159 ~angry | 2.99 |
| 4901c4151e8a5744 | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+f5 p57 s159 | 4.43 |
| 4a37dcfcc7a8be79 | barks.0-7fb85e7c | npc.beat_cop | wry | wasm en-us+klatt3 p33 s159 | 4.41 |
| 4d30e41894d68715 | barks.0-7fb85e7c | npc.beat_cop | friendly | wasm en-us+f1 p57 s159 | 2.61 |
| 4e6da46d8e78f5fa | barks.0-7fb85e7c | npc.beat_cop | annoyed | wasm en-us+f5 p57 s159 | 3.98 |
| 51b2a4ab202f88a4 | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+f5 p57 s159 | 3.60 |
| 54a5f1c41c4e4ef9 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+f5 p57 s159 | 2.33 |
| 5a98c2e94670bfa4 | barks.0-7fb85e7c | npc.beat_cop | warning | wasm en-us+f1 p57 s159 ~urgent | 3.13 |
| 63189c7970610648 | misc.2-01910257 | npc.beat_cop | dry | wasm en-us+m2 p33 s159 | 3.47 |
| 6344f33b1b4e06d0 | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+f4 p57 s159 | 5.22 |
| 68c831df86979dec | barks.0-7fb85e7c | npc.beat_cop | sour | wasm en-us+m7 p34 s159 ~annoyed | 2.97 |
| 6d3b34814b4dace4 | barks.0-7fb85e7c | npc.beat_cop | gruff | wasm en-us+f4 p57 s159 | 3.61 |
| 6e2bf877702e64dc | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+f1 p57 s159 | 3.51 |
| 6e97f37277feed59 | barks.0-7fb85e7c | npc.beat_cop | tense | wasm en-us+f5 p57 s159 ~worried | 3.47 |
| 746441e8d861592b | barks.0-7fb85e7c | npc.beat_cop | wry | wasm en-us+m7 p34 s159 | 2.11 |
| 7deb275ccef9cb67 | barks.0-7fb85e7c | npc.beat_cop | alert | wasm en-us+klatt3 p33 s159 | 3.88 |
| 80e721d336435a24 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+m7 p34 s159 | 2.73 |
| 8b6fcec75e28c456 | barks.0-7fb85e7c | npc.beat_cop | wry | wasm en-us+f4 p57 s159 | 4.17 |
| 8d75d45b145911fa | misc.2-01910257 | npc.beat_cop | bored | wasm en-us+f4 p57 s159 ~weary | 3.51 |
| 91c866f7f7b750c0 | barks.0-7fb85e7c | npc.beat_cop | cold | wasm en-us+f4 p57 s159 | 3.72 |
| 95cf9511e20244c6 | barks.0-7fb85e7c | npc.beat_cop | low | wasm en-us+f1 p57 s159 | 4.68 |
| 960922addf30c49e | barks.0-7fb85e7c | npc.beat_cop | grudging | wasm en-us+m2 p33 s159 ~dry | 2.44 |
| 979d30f0de50ab4d | barks.0-7fb85e7c | npc.beat_cop | steady | wasm en-us+m2 p33 s159 ~dry | 3.62 |
| 9c3cfae856de8991 | barks.0-7fb85e7c | npc.beat_cop | stern | wasm en-us+m7 p34 s159 ~cold | 3.77 |
| a672ed0f955ddf18 | barks.0-7fb85e7c | npc.beat_cop | low | wasm en-us+f5 p57 s159 | 4.76 |
| a94216fc46447801 | barks.0-7fb85e7c | npc.beat_cop | friendly | wasm en-us+f1 p57 s159 | 2.68 |
| aa8ff61c37f06f17 | scenes.1-b22ba48f | npc.beat_cop | indignant | wasm en-us+m4 p44 s173 ~annoyed | 3.73 |
| ad2a8ad2082146f3 | barks.0-7fb85e7c | npc.beat_cop | wry | wasm en-us+m7 p34 s159 | 3.84 |
| b1841710dc16e585 | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+m2 p33 s159 | 2.64 |
| b2062e06d95c471f | misc.3-3eb9ea71 | npc.beat_cop | neutral | wasm en-us+f5 p57 s159 | 3.63 |
| b3642810487380bd | barks.0-7fb85e7c | npc.beat_cop | tired | wasm en-us+m7 p34 s159 | 4.36 |
| b591011b2908074a | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+klatt3 p33 s159 | 3.45 |
| bc13fa43e2b53a48 | barks.0-7fb85e7c | npc.beat_cop | tense | wasm en-us+m7 p34 s159 ~worried | 5.02 |
| bc38fbe7801b6d28 | barks.0-7fb85e7c | npc.beat_cop | friendly | wasm en-us+m7 p34 s159 | 2.15 |
| bdfb3a67033f90a2 | misc.2-01910257 | npc.beat_cop | flat | wasm en-us+m7 p34 s159 | 2.45 |
| be113c7e51088c49 | barks.0-7fb85e7c | npc.beat_cop | friendly | wasm en-us+f1 p57 s159 | 3.90 |
| be58ca4b39cca262 | barks.0-7fb85e7c | npc.beat_cop | furious | wasm en-us+m7 p34 s159 ~angry | 2.86 |
| beb29f22ac87df15 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+f4 p57 s159 | 2.69 |
| c35dcc843e038509 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+f5 p57 s159 | 2.70 |
| c40433209d1119c1 | barks.0-7fb85e7c | npc.beat_cop | dry | wasm en-us+f5 p57 s159 | 3.29 |
| c458058df70c657c | barks.0-7fb85e7c | npc.beat_cop | cold | wasm en-us+f4 p57 s159 | 3.81 |
| c68b939b982a6e02 | misc.2-01910257 | npc.beat_cop | bored | wasm en-us+f4 p57 s159 ~weary | 3.38 |
| ca8c5b8dbbe02590 | scenes.1-b22ba48f | npc.beat_cop | dry | wasm en-us+klatt p44 s173 | 3.10 |
| cba518ab0b4b5358 | barks.0-7fb85e7c | npc.beat_cop | suspicious | wasm en-us+m7 p34 s159 ~worried | 1.34 |
| ce2184fdb4d79906 | barks.0-7fb85e7c | npc.beat_cop | hard | wasm en-us+klatt3 p33 s159 ~cold | 4.14 |
| ce90e966345ec8e5 | barks.0-7fb85e7c | npc.beat_cop | alert | wasm en-us+m7 p34 s159 | 2.76 |
| d74e81f0352e5d67 | barks.0-7fb85e7c | npc.beat_cop | wry | wasm en-us+m2 p33 s159 | 4.11 |
| d9a724d1d9479dfe | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+klatt3 p33 s159 | 3.61 |
| db57be06f608c39f | barks.0-7fb85e7c | npc.beat_cop | wry | wasm en-us+m2 p33 s159 | 3.71 |
| df4a4734432ed3d7 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+f1 p57 s159 | 0.53 |
| e036668f4c84477e | barks.0-7fb85e7c | npc.beat_cop | gruff | wasm en-us+f1 p57 s159 | 3.09 |
| e7944ed2287e1743 | barks.0-7fb85e7c | npc.beat_cop | barking | wasm en-us+klatt3 p33 s159 | 2.58 |
| eee00a577e6a0bca | barks.0-7fb85e7c | npc.beat_cop | angry | wasm en-us+m2 p33 s159 | 2.66 |
| ef994b90e985ac17 | barks.0-7fb85e7c | npc.beat_cop | gruff | wasm en-us+klatt3 p33 s159 | 3.37 |
| efde5b1a52f4553d | barks.0-7fb85e7c | npc.beat_cop | tired | wasm en-us+m2 p33 s159 | 3.65 |
| f1ed6ddfacedafb4 | barks.0-7fb85e7c | npc.beat_cop | gruff | wasm en-us+f4 p57 s159 | 2.97 |
| f283e7e506ca4358 | barks.0-7fb85e7c | npc.beat_cop | weary | wasm en-us+f5 p57 s159 | 5.02 |
| f5bd07cc59372115 | barks.0-7fb85e7c | npc.beat_cop | hard | wasm en-us+f4 p57 s159 ~cold | 5.43 |
| f7c46d1900e91700 | misc.2-01910257 | npc.beat_cop | weary | wasm en-us+f5 p57 s159 | 3.92 |
| f9312506743aeb97 | barks.0-7fb85e7c | npc.beat_cop | stern | wasm en-us+m2 p33 s159 ~cold | 5.18 |
| f9ab5e0d6f30c302 | scenes.5-fb9c26c1 | npc.beat_cop | weary | wasm en-us+f5 p57 s159 | 5.86 |
| fefbb48e44d511d1 | barks.0-7fb85e7c | npc.beat_cop | flat | wasm en-us+f5 p57 s159 | 4.51 |
| ffb46f5f63bcd854 | barks.0-7fb85e7c | npc.beat_cop | dry | wasm en-us+klatt3 p33 s159 | 2.94 |
| 300776084b5ab6df | misc.1-d84ec30a | npc.bike_snatcher | cocky | wasm en-us+m3 p40 s165 | 2.48 |
| 83bfcfed2d78a8b2 | misc.3-3eb9ea71 | npc.bike_snatcher | neutral | wasm en-us+m3 p40 s165 | 4.56 |
| fb92350dedbbf62c | misc.1-d84ec30a | npc.bike_snatcher | giddy | wasm en-us+m3 p40 s165 ~cheerful | 1.91 |
| 1e706e06190e8ddd | misc.0-e38f8267 | npc.block_party | happy | wasm en-us+f4 p45 s162 ~cheerful | 3.42 |
| 2d0d3830b90e693d | misc.0-e38f8267 | npc.block_party | friendly | wasm en-us+f4 p45 s162 | 4.44 |
| 51a3ba87019e7406 | misc.0-e38f8267 | npc.block_party | happy | wasm en-us+f4 p45 s162 ~cheerful | 3.55 |
| 55adbd3d874ef954 | misc.0-e38f8267 | npc.block_party | friendly | wasm en-us+f4 p45 s162 | 4.82 |
| 72e75e8ccbc27931 | misc.0-e38f8267 | npc.block_party | happy | wasm en-us+f4 p45 s162 ~cheerful | 3.14 |
| 73a22be2053ec9ed | misc.0-e38f8267 | npc.block_party | friendly | wasm en-us+f4 p45 s162 | 3.44 |
| 73c29dc33a81d9d8 | misc.0-e38f8267 | npc.block_party | happy | wasm en-us+f4 p45 s162 ~cheerful | 3.71 |
| 78f2838bc6ccea76 | misc.0-e38f8267 | npc.block_party | friendly | wasm en-us+f4 p45 s162 | 3.79 |
| 8ac12b450cbc2b4e | misc.0-e38f8267 | npc.block_party | wry | wasm en-us+f4 p45 s162 | 4.44 |
| a41474a9449ca8ce | misc.0-e38f8267 | npc.block_party | happy | wasm en-us+f4 p45 s162 ~cheerful | 3.29 |
| c7d35b67beeb38ba | misc.0-e38f8267 | npc.block_party | happy | wasm en-us+f4 p45 s162 ~cheerful | 4.58 |
| d32a25ad2aefabc6 | misc.0-e38f8267 | npc.block_party | annoyed | wasm en-us+f4 p45 s162 | 3.71 |
| 055779446994c635 | scenes.1-b22ba48f | npc.bookie_runner | sure | wasm en-us+m1 p46 s178 | 2.72 |
| 134cb0cc138ca661 | scenes.3-73b7f21e | npc.bookie_runner | low | wasm en-us+m1 p46 s178 | 2.45 |
| 2c4d80b20148c089 | scenes.1-b22ba48f | npc.bookie_runner | sure | wasm en-us+m1 p46 s178 | 2.63 |
| a84ff7df18cceb32 | scenes.3-73b7f21e | npc.bookie_runner | low | wasm en-us+m1 p46 s178 | 3.36 |
| 040e09966060497f | scenes.4-096642da | npc.brownout_crowd | tired | wasm en-us+f5 p64 s168 | 6.14 |
| 785346cb2c48fd1e | scenes.4-096642da | npc.brownout_crowd | wry | wasm en-us+m6 p40 s168 | 4.33 |
| 870334e002d58599 | scenes.4-096642da | npc.brownout_crowd | warm | wasm en-us+m6 p40 s168 | 5.73 |
| 8982572940ca03da | misc.1-d84ec30a | npc.brownout_crowd | worried | wasm en-us+m3 p40 s168 | 3.01 |
| 25e58857b2e9fcea | misc.0-e38f8267 | npc.brownout_edge | flat | wasm en-us+klatt5 p47 s163 | 4.02 |
| 8060170338f6d454 | misc.0-e38f8267 | npc.brownout_edge | weary | wasm en-us+klatt5 p47 s163 | 5.01 |
| cc46a3f3a7cbec9e | misc.0-e38f8267 | npc.brownout_edge | alarmed | wasm en-us+klatt5 p47 s163 | 2.97 |
| cd450e533421df0a | misc.0-e38f8267 | npc.brownout_edge | wry | wasm en-us+klatt5 p47 s163 | 4.25 |
| 84998d2de9f9a052 | misc.0-e38f8267 | npc.brownout_looter | giddy | wasm en-us+klatt5 p38 s159 ~cheerful | 2.45 |
| 87e29870ab3bc34b | misc.1-d84ec30a | npc.brownout_looter | giddy | wasm en-us+klatt5 p38 s159 ~cheerful | 2.67 |
| 9d97392024099a51 | misc.0-e38f8267 | npc.brownout_looter | flat | wasm en-us+klatt5 p38 s159 | 2.87 |
| 0cf3eec55b4575e0 | barks.0-7fb85e7c | npc.brownout_street | low | wasm en-us+m3 p45 s162 | 3.72 |
| 141649a923debdd4 | barks.0-7fb85e7c | npc.brownout_street | worried | wasm en-us+m3 p45 s162 | 2.72 |
| 2f9e60536658a63a | barks.0-7fb85e7c | npc.brownout_street | friendly | wasm en-us+m3 p45 s162 | 3.18 |
| 35ab1d4fb5e745b0 | barks.0-7fb85e7c | npc.brownout_street | wry | wasm en-us+m3 p45 s162 | 4.38 |
| 42748f2be65f55e6 | barks.0-7fb85e7c | npc.brownout_street | low | wasm en-us+m3 p45 s162 | 4.57 |
| 64177b0aa66f1dfb | barks.0-7fb85e7c | npc.brownout_street | worried | wasm en-us+m3 p45 s162 | 2.34 |
| 78ba7fc9555e0874 | barks.0-7fb85e7c | npc.brownout_street | alarmed | wasm en-us+m3 p45 s162 | 2.85 |
| 8540f05b8b168a10 | barks.0-7fb85e7c | npc.brownout_street | grave | wasm en-us+m3 p45 s162 | 3.57 |
| 8925a5d990513658 | barks.0-7fb85e7c | npc.brownout_street | warm | wasm en-us+m3 p45 s162 | 3.69 |
| b7cca2a864820fd7 | barks.0-7fb85e7c | npc.brownout_street | wry | wasm en-us+m3 p45 s162 | 4.16 |
| ce54ca4defca83f4 | barks.0-7fb85e7c | npc.brownout_street | wry | wasm en-us+m3 p45 s162 | 3.36 |
| ea7256214ce47444 | barks.0-7fb85e7c | npc.brownout_street | tired | wasm en-us+m3 p45 s162 | 3.24 |
| 0ddb3a5491547849 | scenes.3-73b7f21e | npc.bus_terminal_crowd | warm | wasm en-us+f5 p51 s147 | 4.17 |
| 44bf72feaeea2b93 | scenes.3-73b7f21e | npc.bus_terminal_crowd | sour | wasm en-us+m4 p35 s161 ~annoyed | 4.09 |
| 63fa1990a6c49ed9 | scenes.3-73b7f21e | npc.bus_terminal_crowd | dry | wasm en-us+f5 p59 s161 | 3.23 |
| 8ec9db9586b59dd4 | scenes.3-73b7f21e | npc.bus_terminal_crowd | tired | wasm en-us+klatt4 p59 s161 | 5.48 |
| 2b0b8405dcb7bdd6 | scenes.4-096642da | npc.butcher | urgent | wasm en-us+m7 p36 s160 | 4.39 |
| a7a69ee3d5c84f74 | scenes.4-096642da | npc.butcher | impressed | wasm en-us+m7 p36 s160 ~annoyed | 4.92 |
| ce5180b25bdb097f | scenes.2-2104109d | npc.butcher | apologetic | wasm en-us+m2 p33 s159 ~worried | 3.56 |
| 01595715fbeee6e8 | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+klatt p37 s163 | 1.26 |
| 017d02b5606f0178 | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+m7 p40 s168 | 2.89 |
| 05ccad95065ef1ba | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+m4 p37 s163 | 2.23 |
| 05f2748b9d93ceac | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 1.17 |
| 07d128da5cbcaf65 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 0.60 |
| 0810ddacc6a52165 | barks.0-7fb85e7c | npc.cab_driver | wry | wasm en-us+klatt3 p40 s168 | 3.07 |
| 0b2e77490822218e | barks.1-83241110 | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 3.69 |
| 0d6bf4a7020b3d78 | barks.0-7fb85e7c | npc.cab_driver | wry | wasm en-us+f1 p64 s168 | 2.80 |
| 0d6f458a142f4e79 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 1.00 |
| 0d85ccdaa72812bb | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.88 |
| 0f3a9b89f9aa9f7a | scenes.1-b22ba48f | npc.cab_driver | dry | wasm en-us+klatt p37 s163 | 3.83 |
| 10b59c9e9e6b200f | barks.1-83241110 | npc.cab_driver | annoyed | wasm en-us+m2 p40 s168 | 2.25 |
| 171f1f2e87706ea1 | scenes.5-fb9c26c1 | npc.cab_driver | cocky | wasm en-us+f1 p64 s168 | 4.76 |
| 172d2328234b4d0b | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 1.07 |
| 17488e7b024c9df8 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.82 |
| 1c632ec1535ec6da | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f5 p64 s168 | 0.99 |
| 1c99b8c79be8afe8 | scenes.2-2104109d | npc.cab_driver | flat | wasm en-us+klatt p37 s163 | 3.38 |
| 1e1335c4e494bcb7 | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+f4 p64 s168 | 1.40 |
| 1faa3feea37aed7d | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+m4 p37 s163 | 1.72 |
| 204cd907d845fc72 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f5 p64 s168 | 0.90 |
| 212159393031561a | barks.1-83241110 | npc.cab_driver | dry | wasm en-us+m2 p40 s168 | 4.11 |
| 2359f09a06e52241 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 1.30 |
| 2456778a789fa9dd | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.59 |
| 24bb155a4563cd21 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.80 |
| 2600a70e46603505 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.88 |
| 280a5fdfe4f5ec92 | barks.1-83241110 | npc.cab_driver | wry | wasm en-us+f4 p64 s168 | 2.67 |
| 288f3a91cd48374a | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.93 |
| 2912eede5d647db7 | barks.1-83241110 | npc.cab_driver | busy | wasm en-us+f1 p64 s168 ~urgent | 3.02 |
| 2fba1e18a047c727 | barks.0-7fb85e7c | npc.cab_driver | weary | wasm en-us+klatt3 p40 s168 | 3.91 |
| 32bd4efff9af3bce | barks.0-7fb85e7c | npc.cab_driver | softening | wasm en-us+m2 p40 s168 ~soft | 4.04 |
| 34349cb637406973 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 1.90 |
| 3438fb90efbee403 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 0.90 |
| 353897564b1b8eab | scenes.2-2104109d | npc.cab_driver | wise | wasm en-us+klatt p37 s163 ~warm | 3.46 |
| 37f8829291a218f3 | barks.0-7fb85e7c | npc.cab_driver | flat | wasm en-us+f4 p64 s168 | 2.43 |
| 38490511b296898e | barks.0-7fb85e7c | npc.cab_driver | weary | wasm en-us+f4 p64 s168 | 3.82 |
| 397a308d99a90c6e | barks.1-83241110 | npc.cab_driver | annoyed | wasm en-us+f4 p64 s168 | 3.19 |
| 3c6ababd7e3653f4 | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+klatt3 p40 s168 | 2.53 |
| 3ebbe6d1d0fb5142 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.81 |
| 4119210b212a7f4a | barks.0-7fb85e7c | npc.cab_driver | annoyed | wasm en-us+f5 p64 s168 | 2.59 |
| 422c71678050509e | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.96 |
| 46b16348399424e9 | barks.0-7fb85e7c | npc.cab_driver | warm | wasm en-us+f4 p64 s168 | 5.13 |
| 494611b79378f864 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.99 |
| 4a39a781ba8b86c2 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 1.19 |
| 4d78dff7190daa90 | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+klatt3 p40 s168 | 2.96 |
| 4dcd2634aae4d153 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.98 |
| 4ef5588f736dcc6c | barks.0-7fb85e7c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 1.27 |
| 4fd0cef260a99bf3 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.97 |
| 515ead0e5a869fdb | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.83 |
| 517a0a7c09bd1515 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.87 |
| 5582462b781633c6 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 0.89 |
| 5a07a76bb5bfa890 | scenes.5-fb9c26c1 | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 5.27 |
| 5a4dcbcd03dce18e | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 1.01 |
| 5b8e83e2ebede4ef | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 1.22 |
| 5ed98c0a6088342f | barks.0-7fb85e7c | npc.cab_driver | wry | wasm en-us+m7 p40 s168 | 3.01 |
| 5fba57a0aace2d23 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 0.90 |
| 601c8d2131e9e412 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.92 |
| 6072e36109c124c8 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 4.04 |
| 60cc2037c912d6dc | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 1.00 |
| 61b481f7f59f1d56 | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+m2 p40 s168 | 2.88 |
| 650af5bf849293be | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+klatt p37 s163 | 2.19 |
| 654503572eae88f2 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 0.99 |
| 6792ef9481a693f3 | barks.0-7fb85e7c | npc.cab_driver | low | wasm en-us+klatt3 p40 s168 | 4.58 |
| 6961b84e40422611 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 1.00 |
| 6cc6bf6c67757f59 | barks.1-83241110 | npc.cab_driver | bored | wasm en-us+m2 p40 s168 ~weary | 3.37 |
| 70a2b2c0b082f5df | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 1.03 |
| 71bce9ee506cc63d | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.79 |
| 7203ecb425625ccb | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 0.60 |
| 725554ca68263b0b | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 1.19 |
| 7447b926140bd34b | barks.0-7fb85e7c | npc.cab_driver | furious | wasm en-us+f5 p64 s168 ~angry | 2.72 |
| 76c0a140ebfbed7d | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.77 |
| 777bfddd7d989312 | barks.1-83241110 | npc.cab_driver | annoyed | wasm en-us+f5 p64 s168 | 1.87 |
| 783ebbc67bbc7b65 | barks.1-83241110 | npc.cab_driver | dry | wasm en-us+f4 p64 s168 | 3.74 |
| 793670032deaf864 | misc.3-3eb9ea71 | npc.cab_driver | neutral | wasm en-us+klatt3 p40 s168 | 3.77 |
| 79c1573b4afb3d4e | barks.0-7fb85e7c | npc.cab_driver | annoyed | wasm en-us+f5 p64 s168 | 3.38 |
| 7af2b2e374370bd8 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 0.99 |
| 7c0b26531bef9c06 | scenes.2-2104109d | npc.cab_driver | sour | wasm en-us+m4 p37 s163 ~annoyed | 5.16 |
| 7c378dc1b9f81fcc | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f5 p64 s168 | 0.80 |
| 7dac169db1d028d0 | route.0-2c974b6c | npc.cab_driver | wry | wasm en-us+f5 p64 s168 | 2.69 |
| 7f00a98d9ba48aac | barks.0-7fb85e7c | npc.cab_driver | dry | wasm en-us+m7 p40 s168 | 1.78 |
| 81575b0898587127 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 1.29 |
| 828d927648c2f64d | barks.0-7fb85e7c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 3.96 |
| 85f44713fbdaabda | barks.1-83241110 | npc.cab_driver | wry | wasm en-us+f5 p64 s168 | 2.77 |
| 86aa768fdb226ae6 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f5 p64 s168 | 0.99 |
| 892628980cf82521 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 1.23 |
| 8a6fbae0e4d00f33 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 1.19 |
| 8aa6bf5590b86a54 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.88 |
| 8b355ea692a7fcdf | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+f1 p64 s168 | 3.29 |
| 8bd5ebc4ba5c742f | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 0.99 |
| 8d14da559c8c6dae | barks.1-83241110 | npc.cab_driver | angry | wasm en-us+m2 p40 s168 | 2.37 |
| 8f1137f95c551fa6 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.83 |
| 92cabef3b8064bd8 | barks.1-83241110 | npc.cab_driver | wry | wasm en-us+f5 p64 s168 | 2.89 |
| 940e2590ceab1301 | barks.1-83241110 | npc.cab_driver | wry | wasm en-us+klatt3 p40 s168 | 2.93 |
| 993bebe1fc954e3c | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.78 |
| 9b1a1260c371e1a3 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.86 |
| a05ec5ff9a64b572 | scenes.5-fb9c26c1 | npc.cab_driver | sour | wasm en-us+m7 p40 s168 ~annoyed | 2.75 |
| a198b1307c28e395 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 1.18 |
| a82a8e871617745e | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+m2 p40 s168 | 2.85 |
| ae17104c2453f583 | barks.1-83241110 | npc.cab_driver | contemptuous | wasm en-us+m7 p40 s168 ~cold | 2.05 |
| af748b5eb671d0ad | barks.0-7fb85e7c | npc.cab_driver | wry | wasm en-us+m7 p40 s168 | 3.07 |
| afa9cbd03f03c46d | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+klatt p37 s163 | 1.55 |
| b2e4d82bada155fc | barks.0-7fb85e7c | npc.cab_driver | wry | wasm en-us+f1 p64 s168 | 3.28 |
| b4be39f0506956b5 | barks.0-7fb85e7c | npc.cab_driver | yelling | wasm en-us+m2 p40 s168 | 2.66 |
| b7582737e3dec574 | barks.0-7fb85e7c | npc.cab_driver | impressed | wasm en-us+f5 p64 s168 ~annoyed | 2.83 |
| b98d0deaf01ac3c3 | barks.1-83241110 | npc.cab_driver | nervous | wasm en-us+m2 p40 s168 ~worried | 2.30 |
| ba189dcd9a4fa1be | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f5 p64 s168 | 0.70 |
| ba656074e0a76671 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.55 |
| bd94d99dbac774aa | barks.1-83241110 | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 2.70 |
| bee0b0c71dc5a232 | barks.0-7fb85e7c | npc.cab_driver | provoking | wasm en-us+klatt3 p40 s168 ~angry | 2.69 |
| c34c897bff31a864 | barks.1-83241110 | npc.cab_driver | angry | wasm en-us+m7 p40 s168 | 1.73 |
| c4cb4f14625a0c5f | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.97 |
| c542c501e6c6cc6a | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+klatt p37 s163 | 0.64 |
| c5bf25b03252e607 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.89 |
| cd2d569497a467b7 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.86 |
| cdd524f575948e0e | barks.1-83241110 | npc.cab_driver | furious | wasm en-us+klatt3 p40 s168 ~angry | 2.78 |
| cfa22703896eb630 | barks.0-7fb85e7c | npc.cab_driver | scared | wasm en-us+f5 p64 s168 ~panicked | 3.23 |
| d28ff4cbb22b554a | barks.1-83241110 | npc.cab_driver | wry | wasm en-us+f4 p64 s168 | 4.02 |
| d30f5982c178509f | barks.0-7fb85e7c | npc.cab_driver | scared | wasm en-us+klatt3 p40 s168 ~panicked | 3.16 |
| d9362a2ae7b3bf6b | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 1.29 |
| dceb2a02dba55a61 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.68 |
| dd2f847c04aea9b9 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m2 p40 s168 | 0.90 |
| deefc29b2b751096 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f1 p64 s168 | 0.69 |
| e17aabb2b9668271 | barks.0-7fb85e7c | npc.cab_driver | tired | wasm en-us+m7 p40 s168 | 4.97 |
| e30d9eca9fb33bbb | barks.0-7fb85e7c | npc.cab_driver | impatient | wasm en-us+f4 p64 s168 | 2.14 |
| e3ed05b310f89b42 | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+m4 p37 s163 | 1.56 |
| e43d37338f2a36e4 | barks.1-83241110 | npc.cab_driver | hopeful | wasm en-us+m7 p40 s168 ~soft | 3.53 |
| e699eb1e65894227 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 0.86 |
| e889c682207094d7 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.99 |
| ead7aee8cc966135 | barks.0-7fb85e7c | npc.cab_driver | alert | wasm en-us+m7 p40 s168 | 3.59 |
| eb04a202ab2ba749 | barks.1-83241110 | npc.cab_driver | easy | wasm en-us+klatt3 p40 s168 | 4.46 |
| f15f3816bf4e64e5 | scenes.2-2104109d | npc.cab_driver | sour | wasm en-us+klatt p37 s163 ~annoyed | 1.60 |
| f2edf6e4395c67ff | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 0.89 |
| f41db65e95d191c3 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+m7 p40 s168 | 1.24 |
| f4c3b9b17a3c1420 | barks.0-7fb85e7c | npc.cab_driver | angry | wasm en-us+klatt3 p40 s168 | 2.78 |
| faad5aa56ba5a818 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f5 p64 s168 | 0.80 |
| faed75b97433926c | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+m4 p37 s163 | 2.05 |
| fb9d6ab598ab102c | barks.0-7fb85e7c | npc.cab_driver | grudging | wasm en-us+klatt3 p40 s168 ~dry | 2.67 |
| fc5c2bc3d96a4110 | route.0-2c974b6c | npc.cab_driver | easy | wasm en-us+f4 p64 s168 | 0.49 |
| ff2b3664ff9ff6cb | barks.0-7fb85e7c | npc.cab_driver | cold | wasm en-us+klatt3 p40 s168 | 3.77 |
| ff97d223051b439e | scenes.1-b22ba48f | npc.cab_driver | plain | wasm en-us+m4 p37 s163 | 3.50 |
| 028c09d0bce7a90d | scenes.5-fb9c26c1 | npc.cab_fare_businessman | quiet | wasm en-us+m1 p44 s173 | 5.24 |
| 0313816a989ef94f | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.68 |
| 04a4c62558ab798c | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.62 |
| 0bc540a4a1daa7f9 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.43 |
| 0e8413077d0f176e | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.81 |
| 11d038252dfaac50 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.69 |
| 124e4f4baf3fe3ea | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.53 |
| 1400277a92a9f3e3 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.83 |
| 186b837696804093 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| 1a75ffe38e8bbfc6 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| 1b5b0518ad035ab1 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.48 |
| 1c209cd0d9afea1b | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.66 |
| 21cd12698964c234 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.75 |
| 23add024878a8e79 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.66 |
| 260fa778c98074f7 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.96 |
| 2c94bb480d8e44fb | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.79 |
| 2cf8715414357b2f | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| 2fbd4df8ce1afdd5 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| 2fd62dfcfb14e375 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.79 |
| 342ad136b5dae4a7 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.85 |
| 34f9d159c9197736 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| 391602ecdd91ec4d | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.52 |
| 406f1406f328c317 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.64 |
| 4323715d38347b0a | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.75 |
| 46298f59c73ebcee | route.0-2c974b6c | npc.cab_fare_businessman | annoyed | wasm en-us+m1 p44 s173 | 0.69 |
| 4ce3d1a24dd779f3 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 1.06 |
| 4de8d7208f1c7851 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.64 |
| 585c7f66ff300115 | scenes.5-fb9c26c1 | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 4.70 |
| 5b420e5349f64880 | route.0-2c974b6c | npc.cab_fare_businessman | annoyed | wasm en-us+m1 p44 s173 | 1.83 |
| 5c0a6096f04eef6d | scenes.4-096642da | npc.cab_fare_businessman | weak | wasm en-us+m1 p44 s173 ~soft | 3.66 |
| 60118a664bd74731 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.71 |
| 6341b7ce2a53b8c7 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.94 |
| 6dd80757a421802e | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.68 |
| 7320ce94b97d4d0f | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 1.06 |
| 859eb2ade2459c08 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.91 |
| 8d6d25852d0ebd0a | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.81 |
| 8e3995b248fe2065 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.98 |
| 8fb29afff52e6854 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.60 |
| 912417b64bcefb33 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| 9528ea2d4a1aac66 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.65 |
| 97287351821d7f02 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.55 |
| 97c06e63d6b0a4d6 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.91 |
| 9a7991ab1e9836e0 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.55 |
| 9b551c4a51ee3305 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.65 |
| a15c3aae9648976f | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.41 |
| afa791062b283cf3 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.77 |
| b0172020590fbce7 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.70 |
| b25ca316945f22e9 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.93 |
| bd762b0ec38c1f95 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.45 |
| bde300fa9fe6f8af | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.80 |
| c05b3b2fcdab21a0 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.60 |
| c2ecc042c1f334fd | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.67 |
| c480bb794f88b1de | route.0-2c974b6c | npc.cab_fare_businessman | relieved | wasm en-us+m1 p44 s173 ~warm | 2.49 |
| c9a50d17757632ce | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.62 |
| cc84860c2e90ce3d | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.65 |
| d0a9034ad083f0ff | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.70 |
| d1d567dba878def0 | scenes.2-2104109d | npc.cab_fare_businessman | dry | wasm en-us+m2 p26 s145 | 3.76 |
| da579b4446b0918d | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 1.00 |
| dc61f01d4281c002 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.66 |
| df4d35c7489255cc | scenes.6-3923a7e7 | npc.cab_fare_businessman | low | wasm en-us+m1 p44 s173 | 5.90 |
| e3dfccdb7cdf1230 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.68 |
| e7460f74595da499 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.69 |
| e8fbbd50f027e477 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.73 |
| ec544a76ca92fe99 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.62 |
| ecf3330503ca1846 | scenes.2-2104109d | npc.cab_fare_businessman | outraged | wasm en-us+m1 p34 s159 ~angry | 3.59 |
| ee866494630735c7 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 1.00 |
| f10e69fbf725cf7a | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.62 |
| f1947a3ced2fa21f | scenes.2-2104109d | npc.cab_fare_businessman | hopeful | wasm en-us+m1 p34 s159 ~soft | 4.98 |
| f3a7080670f15733 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.70 |
| fdb86d07dca3dec6 | scenes.5-fb9c26c1 | npc.cab_fare_businessman | wry | wasm en-us+m1 p44 s173 | 3.70 |
| fea82e2def9955e0 | route.0-2c974b6c | npc.cab_fare_businessman | brisk | wasm en-us+m1 p44 s173 | 0.76 |
| 01cabd4e630108f3 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f5 p68 s174 | 0.90 |
| 0244d213ac22c170 | scenes.4-096642da | npc.cab_fare_night_worker | laughing | wasm en-us+m2 p44 s173 ~cheerful | 3.09 |
| 02c1969fc77e5122 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 1.10 |
| 09fcc1d0277ee871 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.78 |
| 0c5979b7814e4cee | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.80 |
| 106ccc87aef916c6 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.75 |
| 155a8c5ac734603f | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 1.09 |
| 15c38b9886db42a1 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f5 p68 s174 | 0.70 |
| 186966425fb3138b | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f5 p68 s174 | 0.70 |
| 1baaa5a173b1c0ca | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+klatt2 p68 s173 ~worried | 0.69 |
| 1cddb2ca695b27d1 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.73 |
| 1e2f939569957d9e | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+klatt2 p68 s173 ~worried | 0.75 |
| 2142f91dd0af087c | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+klatt2 p68 s173 ~worried | 0.76 |
| 240ae9c3464a4ee8 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.69 |
| 243028f2a283dd4b | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.79 |
| 29dd5da273d88feb | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.79 |
| 2a0863903a99ecb7 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 1.20 |
| 31283c7ffad6aee8 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.79 |
| 353462146487bbc9 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 1.80 |
| 37b5f38403b40bc9 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.54 |
| 37e93a27dff62fbc | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.70 |
| 39c6fcf931de1832 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.72 |
| 3a1d8cee257dfe4d | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f5 p68 s174 | 0.90 |
| 3bf641166503a267 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.60 |
| 3cde748f86317a48 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 1.05 |
| 3d565afe650ce15d | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 1.10 |
| 3f3603f9dc5f3ff8 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.68 |
| 4057f9152c1922ee | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.70 |
| 411aaeaf2cbff58e | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+klatt2 p68 s173 ~worried | 1.02 |
| 41d0aa96d4df850d | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.65 |
| 4b33cc89ac7327a2 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.70 |
| 4b4e983bf97df216 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.69 |
| 4d55cd92ae13750f | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.73 |
| 50710c8c0de64609 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.73 |
| 548114808eced54f | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 1.10 |
| 588c32ce291a8f9b | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.80 |
| 5a9b2dc7bf0a4fa8 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.60 |
| 5b32de9d46a61e5e | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.70 |
| 609e7ec5514f121e | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.72 |
| 6221b1d4f32bdd7d | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.60 |
| 62624002142820d9 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+klatt2 p68 s173 | 0.96 |
| 636c9d48e597233b | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+klatt2 p68 s173 | 0.72 |
| 6ccc0943d16c7cb6 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.98 |
| 6f796e6ed470992f | scenes.4-096642da | npc.cab_fare_night_worker | exhausted | wasm en-us+f3 p68 s173 ~weary | 4.33 |
| 716829e740c0d804 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 1.01 |
| 71fce63e51fb93af | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+klatt2 p68 s173 | 0.71 |
| 735dd8b18f0173a0 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 1.00 |
| 74838aa470fc230f | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.81 |
| 74eb0d7f282a091c | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.68 |
| 75130f6bc168cfa8 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 0.68 |
| 75ae0bd80d557225 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 1.06 |
| 79fa402351fe1958 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.69 |
| 7ca920b3de592a52 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 1.09 |
| 7cbd3d2cfc3c5b8d | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.78 |
| 7d4305cb3fd29a52 | scenes.4-096642da | npc.cab_fare_night_worker | strained | wasm en-us+klatt2 p68 s173 ~worried | 4.24 |
| 7df2e6c9b30a0d14 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 1.00 |
| 7dfcac5cf42beb2f | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 1.05 |
| 7faeb070a2a01135 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.60 |
| 85a86e78a2dc1fc7 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.83 |
| 8719b43f868ad760 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.80 |
| 8774425396fb9294 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.80 |
| 8a739daf01299e3c | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.77 |
| 8cb769cfad5961c0 | scenes.4-096642da | npc.cab_fare_night_worker | warm | wasm en-us+m2 p44 s173 | 4.56 |
| 8d72c11a3657eead | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.51 |
| 90771df9b02ab34c | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 1.30 |
| 90c3749acc4a4861 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.78 |
| 93b076fe94668e55 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.69 |
| 94a62d61b1eca192 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.80 |
| 94ef178ae6bbc837 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.44 |
| 9513eb6ef2504527 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.90 |
| 9599ec65ce4c6f3c | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.66 |
| 95c4f2072f3faa04 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.90 |
| 95d4334c828eead3 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.74 |
| 96453b137c52a74e | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.68 |
| 96df5392a4ae5581 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 1.07 |
| 97aaeb254d33cf68 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.70 |
| 97d0c4b65f9ad8db | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.93 |
| 97dfceb75ee36d22 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.70 |
| 99936dd0a19ab023 | scenes.4-096642da | npc.cab_fare_night_worker | warm | wasm en-us+f5 p68 s174 | 3.18 |
| 9c28dc014f8cb996 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.43 |
| 9e821bb1be437a14 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.69 |
| 9e96b831678d18c0 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.49 |
| a17d8e6a6215accb | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.79 |
| a44e0a751efffaea | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.59 |
| aa24a39f49478fc0 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 1.83 |
| ab019e6aa021440b | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+klatt2 p68 s173 | 0.65 |
| abd3ba749e505f13 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.90 |
| ae103fbdc61e8c00 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 1.03 |
| aeea965df6f7514c | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.69 |
| afc29b0703f185fa | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.77 |
| b0ed463a683c5169 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.80 |
| b15d116c59b97297 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.80 |
| b39beb70fffe98f5 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.70 |
| b4a5cca42efd1117 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+klatt2 p68 s173 | 0.67 |
| b512eae6fa7de26b | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 1.11 |
| b53b379b253f1d76 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.79 |
| b5d5d72ece890a97 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.72 |
| b8d3b1f17a287a72 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 0.89 |
| bb64492a357d134b | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.80 |
| bc7a686f6ec6cdcc | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.76 |
| bd03a7d6830aa941 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.69 |
| bd1fafc2a59c9c89 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f5 p68 s174 | 0.60 |
| bd74b4533e0b6756 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 0.89 |
| bfc00326c2aa673d | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.70 |
| c03da61ea4b94c87 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.72 |
| c0dc67bfbfdd9fde | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.80 |
| c2743f1d431da8ee | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.60 |
| c4ec64604287e137 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 1.00 |
| c8694fdd1bcdf52a | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.52 |
| cb459f11aae25ee8 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f3 p68 s173 ~worried | 0.90 |
| d1c4d288031fb0b5 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.70 |
| d247c4b41eeb05df | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m4 p44 s173 ~worried | 0.81 |
| d2dc86514af7ed98 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+klatt2 p68 s173 ~worried | 0.71 |
| d790feddef4d713e | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.99 |
| d7cd6c5b4b1d1616 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.77 |
| db98fb708e65fe21 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 0.46 |
| dbc569a90014b66e | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 0.80 |
| dce670861a465873 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m7 p44 s174 ~worried | 1.71 |
| de6f36315b24bace | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m2 p44 s173 | 0.80 |
| e362e40c6b86ff9f | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f3 p68 s173 | 0.65 |
| e69263c0dcdc97b1 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+f5 p68 s174 | 0.64 |
| e6a95ab07b6151e5 | route.0-2c974b6c | npc.cab_fare_night_worker | annoyed | wasm en-us+m7 p44 s174 | 1.81 |
| e8a399f8458fe6ed | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 0.90 |
| e9e3f27b21ac5500 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.88 |
| ea3f312651af4665 | scenes.4-096642da | npc.cab_fare_night_worker | strained | wasm en-us+m2 p44 s173 ~worried | 4.71 |
| edae82725ced7c8f | route.0-2c974b6c | npc.cab_fare_night_worker | relieved | wasm en-us+m4 p44 s173 ~warm | 2.72 |
| ef3ea59980f7ccc8 | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m4 p44 s173 | 0.99 |
| f952314343d5308c | route.0-2c974b6c | npc.cab_fare_night_worker | brisk | wasm en-us+m7 p44 s174 | 0.43 |
| fa100453c9a52c2c | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 0.70 |
| fa403d0f70364d42 | route.0-2c974b6c | npc.cab_fare_night_worker | strained | wasm en-us+f5 p68 s174 ~worried | 0.60 |
| fc61386a325b35df | route.0-2c974b6c | npc.cab_fare_night_worker | annoyed | wasm en-us+m2 p44 s173 | 0.80 |
| 04dedd98569d6d0b | scenes.5-fb9c26c1 | npc.cab_fare_tourist | warm | wasm en-us+klatt p40 s169 | 2.86 |
| 0ac849c797575e7c | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.71 |
| 0cbda73379aa9136 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.70 |
| 0d50f2dc8a2f53e5 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 1.00 |
| 14450f5c61f6b549 | misc.1-d84ec30a | npc.cab_fare_tourist | cheerful | wasm en-us+klatt4 p65 s169 | 2.76 |
| 144ba3023cc51171 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.59 |
| 1ee4fe078f8ec342 | scenes.5-fb9c26c1 | npc.cab_fare_tourist | doubtful | wasm en-us+f3 p65 s169 ~worried | 3.10 |
| 1f64c5f40943533d | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt2 p65 s169 ~worried | 0.77 |
| 204fb173eac07112 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.81 |
| 25e9b0cba8089086 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 1.03 |
| 2eda9a3482d15a7f | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.79 |
| 327e1b8d038c14dc | route.0-2c974b6c | npc.cab_fare_tourist | excited | wasm en-us+m3 p41 s169 ~urgent | 0.47 |
| 3285b17413db3aeb | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 0.65 |
| 3ccd2013dbcc1520 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.78 |
| 3dc3f957d2d91840 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.77 |
| 4143daa79d3e159a | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.44 |
| 418bdd9dcb1cdea0 | scenes.2-2104109d | npc.cab_fare_tourist | content | wasm en-us+m7 p31 s152 | 3.39 |
| 452607bba379ee42 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.83 |
| 4b6282d3f4a00678 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 1.11 |
| 4bec8b2abd96df17 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.70 |
| 4e4713c92e2312b8 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.76 |
| 57f6ab4b4321d78e | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 1.17 |
| 58b08286a320c061 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt2 p65 s169 ~worried | 0.70 |
| 5a50481c80ed0791 | scenes.5-fb9c26c1 | npc.cab_fare_tourist | startled | wasm en-us+m6 p41 s169 | 4.27 |
| 5a98a6f98bc83324 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.53 |
| 5dd9666617fcdf2d | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 0.71 |
| 624cf1e50a889ae6 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 2.25 |
| 68f330f771a5c820 | scenes.1-b22ba48f | npc.cab_fare_tourist | loyal | wasm en-us+f5 p63 s166 | 2.00 |
| 6ba141e35ff5aacc | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.76 |
| 6baea8d51edc16c4 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.48 |
| 6ecfb508348484eb | route.0-2c974b6c | npc.cab_fare_tourist | excited | wasm en-us+klatt2 p65 s169 ~urgent | 1.40 |
| 72f73e372b097684 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 1.06 |
| 751add06709ce3e7 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 2.05 |
| 753bffa7c53752fe | route.0-2c974b6c | npc.cab_fare_tourist | unsure | wasm en-us+m6 p41 s169 ~worried | 1.52 |
| 7ad47a130fb3e14a | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.72 |
| 7b30ee88639faba9 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.90 |
| 7e6f135579ea26c2 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.67 |
| 8767bc9389d1de42 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.75 |
| 94820242083a7509 | route.0-2c974b6c | npc.cab_fare_tourist | happy | wasm en-us+klatt4 p65 s169 ~cheerful | 2.20 |
| 9803e3ff6426394e | scenes.1-b22ba48f | npc.cab_fare_tourist | awed | wasm en-us+m6 p39 s166 ~worried | 4.06 |
| 9c0eb9dded3b0e8a | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 1.03 |
| a19da4af152baca6 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.75 |
| a420080fa2f712da | scenes.5-fb9c26c1 | npc.cab_fare_tourist | lost | wasm en-us+m6 p41 s169 ~sad | 6.68 |
| a8d235159424b610 | route.0-2c974b6c | npc.cab_fare_tourist | unsure | wasm en-us+m3 p41 s169 ~worried | 0.64 |
| ad44571291f9787d | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt2 p65 s169 ~worried | 0.76 |
| ad938e35d638094c | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.78 |
| b1f9de6f34b7e18e | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.78 |
| b2bff4169959387f | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt2 p65 s169 ~worried | 1.04 |
| b4a056fe92684393 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 0.55 |
| b6b73e9015da81cd | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.70 |
| b91cda32507af4b7 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 0.83 |
| c0ccbb8a7ac2f115 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.86 |
| c89574430ceacbc0 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.84 |
| c8b14fb5140cbe46 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.49 |
| cbf4422fb872367e | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.78 |
| d900a448f39e6021 | scenes.3-73b7f21e | npc.cab_fare_tourist | anxious | wasm en-us+m6 p39 s166 | 3.18 |
| dd0565ef9ed1d44a | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.89 |
| de448e764e3b3b0f | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.80 |
| dea451dd7205af08 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.68 |
| e40beab271fa2c6f | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.69 |
| e49e6e79823a734e | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 0.71 |
| e73eb662ea26cc1f | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+f3 p65 s169 ~worried | 0.80 |
| e894b6e1daf58ccc | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 0.50 |
| e918a06516432c2c | scenes.5-fb9c26c1 | npc.cab_fare_tourist | warm | wasm en-us+f3 p65 s169 | 5.11 |
| eac3a902afbaa015 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 0.84 |
| ebf94dedd9d1f2ba | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 1.01 |
| ecb6f18845ebfa33 | scenes.1-b22ba48f | npc.cab_fare_tourist | hopeful | wasm en-us+f4 p54 s151 ~soft | 1.84 |
| ecc7deb88e997d69 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt2 p65 s169 ~worried | 0.72 |
| ecd28db1db3c23b6 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.74 |
| ee08233181b51df8 | misc.1-d84ec30a | npc.cab_fare_tourist | sheepish | wasm en-us+f3 p65 s169 ~dry | 2.65 |
| f00ec9e3fd5dd164 | scenes.3-73b7f21e | npc.cab_fare_tourist | firm | wasm en-us+f5 p63 s166 ~serious | 2.67 |
| f0868ef8b13dd0d1 | scenes.2-2104109d | npc.cab_fare_tourist | disappointed | wasm en-us+f4 p54 s151 | 4.43 |
| f0c58c149e3ff61f | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt4 p65 s169 ~worried | 0.70 |
| f48dbe894bdefe6c | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.67 |
| f53749a28fc2cc09 | scenes.5-fb9c26c1 | npc.cab_fare_tourist | happy | wasm en-us+klatt4 p65 s169 ~cheerful | 4.16 |
| fbb48a551796e190 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m3 p41 s169 ~worried | 0.85 |
| fe5987c92bbafe04 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+klatt p40 s169 ~worried | 1.11 |
| ffe0cf2f8f8c8998 | route.0-2c974b6c | npc.cab_fare_tourist | nervous | wasm en-us+m6 p41 s169 ~worried | 1.03 |
| 1fe4d53bfeed0068 | barks.1-83241110 | npc.cab_fare | brisk | wasm en-us+klatt6 p58 s169 | 3.31 |
| 4290369aef0edabf | barks.1-83241110 | npc.cab_fare | grateful | wasm en-us+klatt6 p58 s169 ~soft | 4.88 |
| 4ad6781a2e8c7fe5 | barks.1-83241110 | npc.cab_fare | chatty | wasm en-us+klatt6 p58 s169 ~friendly | 4.75 |
| 4d47fd8f23466076 | barks.1-83241110 | npc.cab_fare | grudging | wasm en-us+klatt6 p58 s169 ~dry | 2.14 |
| 512ff914f7e29caf | barks.1-83241110 | npc.cab_fare | low | wasm en-us+klatt6 p58 s169 | 4.79 |
| 654fb150eb4ca925 | barks.1-83241110 | npc.cab_fare | wry | wasm en-us+klatt6 p58 s169 | 3.30 |
| 691eaa881ab824e3 | barks.1-83241110 | npc.cab_fare | chatty | wasm en-us+klatt6 p58 s169 ~friendly | 3.31 |
| 71b68f425ce478f3 | barks.1-83241110 | npc.cab_fare | annoyed | wasm en-us+klatt6 p58 s169 | 2.89 |
| 734e8289bc227ad2 | barks.1-83241110 | npc.cab_fare | relieved | wasm en-us+klatt6 p58 s169 ~warm | 3.54 |
| 7f5899a1c40c2126 | barks.1-83241110 | npc.cab_fare | angry | wasm en-us+klatt6 p58 s169 | 3.04 |
| 87676536b331791f | barks.1-83241110 | npc.cab_fare | cold | wasm en-us+klatt6 p58 s169 | 2.79 |
| 877b9c2120fcc2d0 | barks.1-83241110 | npc.cab_fare | tourist | wasm en-us+klatt6 p58 s169 | 4.10 |
| 8e754544b798f489 | barks.1-83241110 | npc.cab_fare | scared | wasm en-us+klatt6 p58 s169 ~panicked | 3.39 |
| a1023d9c9f9a12a9 | barks.1-83241110 | npc.cab_fare | furious | wasm en-us+klatt6 p58 s169 ~angry | 2.05 |
| aba76f67cb285aae | barks.1-83241110 | npc.cab_fare | friendly | wasm en-us+klatt6 p58 s169 | 2.77 |
| acc520884fdd8d79 | barks.1-83241110 | npc.cab_fare | scared | wasm en-us+klatt6 p58 s169 ~panicked | 2.99 |
| b7978e42118c5163 | barks.1-83241110 | npc.cab_fare | brisk | wasm en-us+klatt6 p58 s169 | 3.38 |
| c5069f85852d2bac | barks.1-83241110 | npc.cab_fare | low | wasm en-us+klatt6 p58 s169 | 3.37 |
| d488d956e23f4cb9 | barks.1-83241110 | npc.cab_fare | chatty | wasm en-us+klatt6 p58 s169 ~friendly | 3.99 |
| d5191f5ba9d6a6dc | barks.1-83241110 | npc.cab_fare | provoking | wasm en-us+klatt6 p58 s169 ~angry | 2.32 |
| db3c9bc29b99d1a5 | barks.1-83241110 | npc.cab_fare | wry | wasm en-us+klatt6 p58 s169 | 4.38 |
| e814ac13d7a6dac4 | barks.1-83241110 | npc.cab_fare | softening | wasm en-us+klatt6 p58 s169 ~soft | 4.08 |
| e9642c926776790d | barks.1-83241110 | npc.cab_fare | annoyed | wasm en-us+klatt6 p58 s169 | 2.89 |
| ec5969a974972490 | barks.1-83241110 | npc.cab_fare | contemptuous | wasm en-us+klatt6 p58 s169 ~cold | 2.09 |
| ed8a3f3218560b21 | barks.1-83241110 | npc.cab_fare | chatty | wasm en-us+klatt6 p58 s169 ~friendly | 4.28 |
| fe4d850e223bfef3 | barks.1-83241110 | npc.cab_fare | warm | wasm en-us+klatt6 p58 s169 | 3.85 |
| 048a96609c062d69 | misc.3-3eb9ea71 | npc.cab_mechanic | neutral | wasm en-us+m4 p32 s156 | 2.73 |
| af11c808bb105761 | scenes.3-73b7f21e | npc.cab_mechanic | sly | wasm en-us+m4 p32 s156 ~quiet | 7.56 |
| b67005146d741ed3 | scenes.3-73b7f21e | npc.cab_mechanic | winded | wasm en-us+m4 p32 s156 ~urgent | 5.30 |
| 18012286fe046a33 | misc.2-01910257 | npc.carrier_muscle | amused | wasm en-us+f4 p47 s163 ~friendly | 3.66 |
| 33ad28f80244f81b | misc.1-d84ec30a | npc.carrier_muscle | smug | wasm en-us+f4 p47 s163 | 2.78 |
| 5549ed1a2b3c8725 | misc.1-d84ec30a | npc.carrier_muscle | bored | wasm en-us+f4 p47 s163 ~weary | 2.78 |
| 88b12b4227bc1ead | misc.1-d84ec30a | npc.carrier_muscle | flat | wasm en-us+f4 p47 s163 | 3.21 |
| 8b90bd416b62f60a | misc.0-e38f8267 | npc.carrier_muscle | smug | wasm en-us+f4 p47 s163 | 2.39 |
| 9be6b486b9d38b0b | misc.1-d84ec30a | npc.carrier_muscle | flat | wasm en-us+f4 p47 s163 | 1.68 |
| c45547d323c80796 | misc.2-01910257 | npc.carrier_muscle | flat | wasm en-us+f4 p47 s163 | 2.45 |
| fdb58378cd3e1dfb | misc.0-e38f8267 | npc.carrier_muscle | flat | wasm en-us+f4 p47 s163 | 3.48 |
| 00c639fc618adeeb | misc.1-d84ec30a | npc.cart_vendor | urgent | wasm en-us+f4 p60 s162 | 4.03 |
| 07f27510e67a1129 | scenes.1-b22ba48f | npc.cart_vendor | plain | wasm en-us+m4 p35 s161 | 3.04 |
| 09ecaac557acfc72 | scenes.0-d32e4d77 | npc.cart_vendor | cheerful | wasm en-us+f4 p60 s162 | 5.96 |
| 0e3881481a417613 | scenes.6-3923a7e7 | npc.cart_vendor | triumphant | wasm en-us+m7 p36 s162 ~cheerful | 2.66 |
| 13ff89d8f858a3e1 | scenes.0-d32e4d77 | npc.cart_vendor | gruff | wasm en-us+klatt3 p36 s162 | 4.25 |
| 1c1e2323a879f6ba | scenes.3-73b7f21e | npc.cart_vendor | tired | wasm en-us+m4 p35 s161 | 6.75 |
| 2159eab3d63deaf0 | scenes.1-b22ba48f | npc.cart_vendor | plain | wasm en-us+m4 p35 s161 | 1.14 |
| 23914ceda336a776 | scenes.1-b22ba48f | npc.cart_vendor | plain | wasm en-us+klatt p35 s161 | 3.28 |
| 2608b4e88f9dc689 | scenes.6-3923a7e7 | npc.cart_vendor | bitter | wasm en-us+m7 p36 s162 ~sad | 6.22 |
| 26c9f117c204b548 | scenes.7-6036dec4 | npc.cart_vendor | brisk | wasm en-us+m2 p35 s162 | 3.89 |
| 36f554b0d73503a7 | scenes.4-096642da | npc.cart_vendor | low | wasm en-us+m2 p35 s162 | 5.78 |
| 38dcf317f061ab56 | scenes.6-3923a7e7 | npc.cart_vendor | bitter | wasm en-us+klatt4 p60 s162 ~sad | 7.42 |
| 4047f89a5b06bb55 | misc.3-3eb9ea71 | npc.cart_vendor | neutral | wasm en-us+klatt4 p60 s162 | 3.78 |
| 4191c15e3467f76d | scenes.7-6036dec4 | npc.cart_vendor | wry | wasm en-us+m2 p35 s162 | 4.19 |
| 53838b0b200194d4 | scenes.6-3923a7e7 | npc.cart_vendor | wry | wasm en-us+f1 p59 s162 | 3.56 |
| 55870218589506a9 | misc.1-d84ec30a | npc.cart_vendor | scared | wasm en-us+klatt3 p36 s162 ~panicked | 2.22 |
| 57155e896037165e | scenes.7-6036dec4 | npc.cart_vendor | easy | wasm en-us+f4 p60 s162 | 4.69 |
| 7b2440e30588eabe | scenes.1-b22ba48f | npc.cart_vendor | plain | wasm en-us+m4 p35 s161 | 1.68 |
| 7b982aed269442d0 | scenes.5-fb9c26c1 | npc.cart_vendor | softer | wasm en-us+m7 p36 s162 ~soft | 7.48 |
| 843c2b875085b32a | scenes.7-6036dec4 | npc.cart_vendor | easy | wasm en-us+f4 p60 s162 | 4.52 |
| 8910f9de0f334b07 | scenes.6-3923a7e7 | npc.cart_vendor | grudging | wasm en-us+f4 p60 s162 ~dry | 3.89 |
| 8961d6458da884f6 | scenes.5-fb9c26c1 | npc.cart_vendor | tired | wasm en-us+f4 p60 s162 | 4.14 |
| 8cd466a9da44e354 | scenes.1-b22ba48f | npc.cart_vendor | plain | wasm en-us+klatt p35 s161 | 3.79 |
| 93933aca528a8acf | scenes.4-096642da | npc.cart_vendor | relieved | wasm en-us+m2 p35 s162 ~warm | 6.38 |
| 9be1135ba1074b6a | scenes.6-3923a7e7 | npc.cart_vendor | disgusted | wasm en-us+f4 p60 s162 ~cold | 2.80 |
| a2b706ae0755d555 | misc.3-3eb9ea71 | npc.cart_vendor | neutral | wasm en-us+klatt4 p60 s162 | 3.91 |
| a2b896fb6c4c286e | scenes.3-73b7f21e | npc.cart_vendor | tired | wasm en-us+m4 p35 s161 | 2.72 |
| a5aa770f45676cb2 | scenes.6-3923a7e7 | npc.cart_vendor | gruff | wasm en-us+klatt4 p60 s162 | 6.14 |
| a7f2e1d738037a0e | scenes.3-73b7f21e | npc.cart_vendor | calm | wasm en-us+klatt p27 s146 ~dry | 0.79 |
| a87edd05325dd15e | scenes.3-73b7f21e | npc.cart_vendor | deadpan | wasm en-us+klatt3 p36 s162 ~dry | 2.81 |
| aa9c634d57694586 | scenes.7-6036dec4 | npc.cart_vendor | low | wasm en-us+klatt4 p60 s162 | 4.77 |
| b606c76af1bf1973 | misc.1-d84ec30a | npc.cart_vendor | disappointed | wasm en-us+m7 p36 s162 | 4.06 |
| ba346b817cf6fea0 | scenes.6-3923a7e7 | npc.cart_vendor | furious | wasm en-us+klatt3 p36 s162 ~angry | 3.15 |
| c7d4335319493c20 | scenes.7-6036dec4 | npc.cart_vendor | low | wasm en-us+f1 p59 s162 | 5.77 |
| e5df2e568f10be59 | scenes.6-3923a7e7 | npc.cart_vendor | satisfied | wasm en-us+m7 p36 s162 ~proud | 4.60 |
| f238222de9cbcf58 | scenes.6-3923a7e7 | npc.cart_vendor | furious | wasm en-us+klatt3 p36 s162 ~angry | 3.02 |
| f244e9868fa72f03 | scenes.4-096642da | npc.cart_vendor | tired | wasm en-us+m2 p35 s162 | 5.76 |
| f5a4a8072eae08bc | scenes.6-3923a7e7 | npc.cart_vendor | quiet | wasm en-us+klatt4 p60 s162 | 6.08 |
| fe827f0700e1d42a | scenes.3-73b7f21e | npc.cart_vendor | deadpan | wasm en-us+klatt3 p36 s162 ~dry | 3.81 |
| 1be15ac501750568 | scenes.3-73b7f21e | npc.cartoonist | hopeful | wasm en-us+m6 p30 s152 ~soft | 2.52 |
| 6a33f8d7359ac924 | scenes.3-73b7f21e | npc.cartoonist | stuck | wasm en-us+m6 p30 s152 ~worried | 4.46 |
| 7e508ce86f6bd8c1 | scenes.3-73b7f21e | npc.cartoonist | delighted | wasm en-us+m6 p30 s152 ~cheerful | 4.40 |
| ae3212c83e38b1a1 | scenes.3-73b7f21e | npc.cartoonist | delighted | wasm en-us+m6 p30 s152 ~cheerful | 4.19 |
| ba23f6aa0798f62f | scenes.3-73b7f21e | npc.cartoonist | delighted | wasm en-us+m6 p30 s152 ~cheerful | 3.77 |
| d923155560134b24 | scenes.3-73b7f21e | npc.cartoonist | stuck | wasm en-us+m6 p30 s152 ~worried | 4.96 |
| e9e3e2ae1607d9b3 | scenes.3-73b7f21e | npc.cartoonist | warm | wasm en-us+m6 p30 s152 | 4.11 |
| 03ededcfdafea59c | barks.1-83241110 | npc.chase_bystander | startled | wasm en-us+f5 p58 s169 | 2.89 |
| 04a4d20f3fd71b86 | barks.1-83241110 | npc.chase_bystander | irritated | wasm en-us+f5 p58 s169 ~annoyed | 2.29 |
| 1e1a91d8eab89e3b | barks.1-83241110 | npc.chase_bystander | outraged | wasm en-us+f5 p58 s169 ~angry | 2.61 |
| 236c5758a5bd5207 | barks.1-83241110 | npc.chase_bystander | amused | wasm en-us+f5 p58 s169 ~friendly | 3.31 |
| 39b4f9b90ca881fa | barks.1-83241110 | npc.chase_bystander | furious | wasm en-us+f5 p58 s169 ~angry | 2.96 |
| 40d72f806752b95f | barks.1-83241110 | npc.chase_bystander | amused | wasm en-us+f5 p58 s169 ~friendly | 2.86 |
| 4c2aaf6fd77dc70a | barks.1-83241110 | npc.chase_bystander | irritated | wasm en-us+f5 p58 s169 ~annoyed | 2.48 |
| 58e591a8a4e559d1 | barks.1-83241110 | npc.chase_bystander | furious | wasm en-us+f5 p58 s169 ~angry | 2.33 |
| 61dadfdb7be61fc0 | barks.1-83241110 | npc.chase_bystander | irritated | wasm en-us+f5 p58 s169 ~annoyed | 2.48 |
| 7738e4b94c50d5cc | barks.1-83241110 | npc.chase_bystander | startled | wasm en-us+f5 p58 s169 | 3.80 |
| 7b41704383f0fe38 | barks.1-83241110 | npc.chase_bystander | outraged | wasm en-us+f5 p58 s169 ~angry | 2.09 |
| 7d01613b4d6243e6 | barks.1-83241110 | npc.chase_bystander | wry | wasm en-us+f5 p58 s169 | 3.04 |
| 82202511153ba6d0 | barks.1-83241110 | npc.chase_bystander | excited | wasm en-us+f5 p58 s169 ~urgent | 1.80 |
| 912e090e8ea641a9 | barks.1-83241110 | npc.chase_bystander | alarmed | wasm en-us+f5 p58 s169 | 1.99 |
| 990f0f2e1bf3a291 | barks.1-83241110 | npc.chase_bystander | outraged | wasm en-us+f5 p58 s169 ~angry | 2.66 |
| c7aafc26ff225bb7 | barks.1-83241110 | npc.chase_bystander | warning | wasm en-us+f5 p58 s169 ~urgent | 2.09 |
| e102ebf9dd1cc7aa | barks.1-83241110 | npc.chase_bystander | startled | wasm en-us+f5 p58 s169 | 2.55 |
| ed3c1c0e2512c1e7 | barks.1-83241110 | npc.chase_bystander | wry | wasm en-us+f5 p58 s169 | 3.58 |
| 04ac3c1e5c57ff43 | scenes.2-2104109d | npc.chelsea_resident | fond | wasm en-us+f1 p60 s159 ~soft | 4.36 |
| 1b4aa7b602f9fc53 | scenes.2-2104109d | npc.chelsea_resident | nostalgic | wasm en-us+m1 p36 s159 ~sad | 5.16 |
| 2b26c4cb700dbfa0 | scenes.2-2104109d | npc.chelsea_resident | agreeable | wasm en-us+m2 p32 s157 | 4.16 |
| 4073db22f3555809 | scenes.2-2104109d | npc.chelsea_resident | dry | wasm en-us+f2 p48 s143 | 3.66 |
| a0a2b09a2b9b1793 | scenes.2-2104109d | npc.chelsea_resident | dry | wasm en-us+f1 p60 s159 | 1.85 |
| e5bae8a2bc23cb13 | scenes.2-2104109d | npc.chelsea_resident | wry | wasm en-us+f2 p48 s143 | 3.30 |
| f11f5c3703a84492 | scenes.2-2104109d | npc.chelsea_resident | content | wasm en-us+f1 p68 s173 | 4.13 |
| 2013a8f82d234157 | scenes.1-b22ba48f | npc.chelsea_stoop | dry | wasm en-us+f5 p62 s165 | 0.99 |
| 903e46e1689ec8fa | scenes.1-b22ba48f | npc.chelsea_stoop | amused | wasm en-us+klatt4 p62 s165 ~friendly | 1.47 |
| c5bd6bed13e4e5ee | scenes.1-b22ba48f | npc.chelsea_stoop | amused | wasm en-us+klatt4 p62 s165 ~friendly | 3.14 |
| 01ea6a91cf357c0a | barks.2-6132b937 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 4.85 |
| 047ceab779ee8a82 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.96 |
| 04863ec84cff24b5 | barks.1-83241110 | npc.chelsea | easy | wasm en-us+f5 p39 s159 | 4.78 |
| 0af19b855c89c008 | barks.1-83241110 | npc.chelsea | cold | wasm en-us+f5 p39 s159 | 4.77 |
| 0c8d768426e09fff | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 3.47 |
| 0d6649ba9d7251e7 | barks.1-83241110 | npc.chelsea | scared | wasm en-us+f5 p39 s159 ~panicked | 2.63 |
| 12896351de395b9a | barks.2-6132b937 | npc.chelsea | helpful | wasm en-us+f5 p39 s159 ~friendly | 4.42 |
| 131b697551c06eec | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 3.26 |
| 13d11b85bf5b3a90 | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.78 |
| 15ee0464da2d1f85 | barks.2-6132b937 | npc.chelsea | anxious | wasm en-us+f5 p39 s159 | 4.44 |
| 168ac2051ed6d6a0 | barks.1-83241110 | npc.chelsea | warm | wasm en-us+f5 p39 s159 +es runs | 4.38 |
| 196fc87ce0805d93 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.22 |
| 19d870fb75d7d880 | barks.1-83241110 | npc.chelsea | startled | wasm en-us+f5 p39 s159 | 3.04 |
| 211098b0e9ea1af7 | barks.1-83241110 | npc.chelsea | friendly | wasm en-us+f5 p39 s159 | 3.80 |
| 214aa9ecd409d2c1 | barks.2-6132b937 | npc.chelsea | impressed | wasm en-us+f5 p39 s159 ~annoyed | 3.42 |
| 221ef8db94752ee4 | barks.1-83241110 | npc.chelsea | scared | wasm en-us+f5 p39 s159 ~panicked | 2.49 |
| 22f6a091dec58942 | barks.2-6132b937 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 4.54 |
| 237d5e78c04dd831 | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 4.96 |
| 266606fdad20b8f8 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.71 |
| 27a6216383d2f76e | barks.1-83241110 | npc.chelsea | scared | wasm en-us+f5 p39 s159 ~panicked | 3.35 |
| 27ed06d7dd4f0784 | barks.1-83241110 | npc.chelsea | hushed | wasm en-us+f5 p39 s159 | 3.10 |
| 2ddbd3a5a4b943c4 | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 2.90 |
| 30046bec2b19432d | barks.1-83241110 | npc.chelsea | grudging | wasm en-us+f5 p39 s159 ~dry | 3.55 |
| 30e8fe6f2beab1d6 | barks.2-6132b937 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 4.04 |
| 3307d93903a21202 | barks.1-83241110 | npc.chelsea | softening | wasm en-us+f5 p39 s159 ~soft | 4.28 |
| 38ce90618433e57e | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 4.67 |
| 38fa24d48336ef3b | barks.1-83241110 | npc.chelsea | furious | wasm en-us+f5 p39 s159 ~angry | 1.30 |
| 391e25ec22107b5b | barks.1-83241110 | npc.chelsea | hurt | wasm en-us+f5 p39 s159 ~sad | 4.72 |
| 3a6cfd3e480f38f1 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 3.95 |
| 3bcc470f11bccca4 | barks.2-6132b937 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 3.46 |
| 40d881778edfb704 | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 3.20 |
| 43fb2fec541f4821 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 3.60 |
| 4576799f45da4aa2 | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 2.20 |
| 47622b4dc41828f4 | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 3.98 |
| 481af5d1f46cf084 | barks.2-6132b937 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 3.40 |
| 4922f007898c7272 | barks.1-83241110 | npc.chelsea | scared | wasm en-us+f5 p39 s159 ~panicked | 3.19 |
| 4b962d866d1ebce9 | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 5.78 |
| 4d71f5be1f2a557b | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.50 |
| 4dbdce2e2e15ec5d | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.10 |
| 4fc94e47d63bcf6a | barks.1-83241110 | npc.chelsea | friendly | wasm en-us+f5 p39 s159 | 3.05 |
| 5269055a510d66c1 | barks.2-6132b937 | npc.chelsea | warm | wasm en-us+f5 p39 s159 +es runs | 4.26 |
| 528fd64e11a646c7 | barks.1-83241110 | npc.chelsea | sly | wasm en-us+f5 p39 s159 ~quiet | 4.96 |
| 52b1057c2c7a1d51 | barks.1-83241110 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 3.95 |
| 53f1690b3eb13efe | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 3.08 |
| 57b5484a02fce9bb | barks.2-6132b937 | npc.chelsea | low | wasm en-us+f5 p39 s159 | 4.82 |
| 5b1729d3dfbd9a1c | barks.1-83241110 | npc.chelsea | proud | wasm en-us+f5 p39 s159 | 3.76 |
| 6a24078cca269a39 | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 4.40 |
| 6b7aeb3c5764eb95 | barks.2-6132b937 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 3.97 |
| 6e8b3f70f4605499 | barks.2-6132b937 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 3.14 |
| 7048e86dcdfdb4e2 | barks.2-6132b937 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 5.25 |
| 70fc370c17adca49 | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 2.78 |
| 730150fcadc3db8b | barks.1-83241110 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 +es runs | 3.00 |
| 732d44df1d5d5ed6 | barks.2-6132b937 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 3.81 |
| 755ffbb9ff6a32fa | barks.2-6132b937 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 5.72 |
| 791c96062e5d0e23 | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 2.19 |
| 7dd868860073925f | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.83 |
| 7e70bb8fccd7d81a | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 3.61 |
| 813293e9f4037858 | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 2.69 |
| 88f77a5c0439fca9 | barks.1-83241110 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 2.28 |
| 8b0aaeb7a1fb1154 | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 3.94 |
| 8be9da3e8f97232b | barks.1-83241110 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 3.39 |
| 8c9e21ea45ddc093 | barks.2-6132b937 | npc.chelsea | furious | wasm en-us+f5 p39 s159 ~angry | 4.86 |
| 8fa6c40453eaf921 | barks.2-6132b937 | npc.chelsea | admiring | wasm en-us+f5 p39 s159 | 3.43 |
| 90c6c463d59a0f30 | barks.1-83241110 | npc.chelsea | concerned | wasm en-us+f5 p39 s159 | 3.14 |
| 93424ccf704bb550 | barks.1-83241110 | npc.chelsea | tense | wasm en-us+f5 p39 s159 ~worried | 3.04 |
| a18722b1f8b80528 | barks.2-6132b937 | npc.chelsea | startled | wasm en-us+f5 p39 s159 | 4.35 |
| a359667a72fe2bdb | barks.1-83241110 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 4.69 |
| a4a5ab240660792d | barks.1-83241110 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 4.82 |
| a5607d7ac4918107 | barks.2-6132b937 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 3.39 |
| ab5661d9478a3264 | barks.1-83241110 | npc.chelsea | friendly | wasm en-us+f5 p39 s159 | 4.96 |
| b02794e90188e688 | barks.1-83241110 | npc.chelsea | furious | wasm en-us+f5 p39 s159 ~angry | 2.94 |
| b5398df44e2e4641 | barks.1-83241110 | npc.chelsea | tired | wasm en-us+f5 p39 s159 | 4.45 |
| bb2e50ef48863806 | barks.2-6132b937 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 4.56 |
| bc0877f2001c8bbb | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 4.56 |
| c1d2f13e732213e1 | barks.1-83241110 | npc.chelsea | nervous | wasm en-us+f5 p39 s159 ~worried | 3.29 |
| c42b226bd6c0f9b0 | barks.2-6132b937 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 2.92 |
| c4958b51be39ba38 | barks.1-83241110 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 3.33 |
| c60c9d1fe590213e | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 5.23 |
| c7206908f981ee5d | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 3.06 |
| d1e6d58d7df3e12c | barks.1-83241110 | npc.chelsea | angry | wasm en-us+f5 p39 s159 | 2.00 |
| d2924010d2ade26d | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 3.48 |
| d75ba9d34db1b63e | barks.2-6132b937 | npc.chelsea | cheerful | wasm en-us+f5 p39 s159 | 3.11 |
| d988b4fed590516f | barks.1-83241110 | npc.chelsea | provoking | wasm en-us+f5 p39 s159 ~angry | 3.38 |
| da9717b7f3d2be0a | barks.2-6132b937 | npc.chelsea | contemptuous | wasm en-us+f5 p39 s159 ~cold | 4.85 |
| ded6f266f9eed2a5 | barks.1-83241110 | npc.chelsea | cold | wasm en-us+f5 p39 s159 | 3.67 |
| e1c0cd0291a53d5f | barks.1-83241110 | npc.chelsea | cold | wasm en-us+f5 p39 s159 | 3.81 |
| e2434d090e8a6114 | barks.2-6132b937 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 3.78 |
| e2e0cbe1eafae776 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 5.23 |
| e39d8b59f4ed16cc | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 3.31 |
| e486542c4fa82ec1 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 5.06 |
| e7214b143b0c845f | barks.1-83241110 | npc.chelsea | tired | wasm en-us+f5 p39 s159 | 6.20 |
| e7709396dc6fa3fd | barks.1-83241110 | npc.chelsea | whispering | wasm en-us+f5 p39 s159 | 2.72 |
| eae7b2bfe6622026 | barks.1-83241110 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 4.27 |
| ebe27c94a511ad9f | barks.1-83241110 | npc.chelsea | annoyed | wasm en-us+f5 p39 s159 | 3.11 |
| ee118e3c9218f4a7 | barks.1-83241110 | npc.chelsea | scared | wasm en-us+f5 p39 s159 ~panicked | 2.90 |
| efedfd856a31cda0 | barks.1-83241110 | npc.chelsea | angry | wasm en-us+f5 p39 s159 | 2.81 |
| f1dde9d0b5c89d89 | barks.1-83241110 | npc.chelsea | alarmed | wasm en-us+f5 p39 s159 | 3.01 |
| f366809c745a2da5 | barks.1-83241110 | npc.chelsea | angry | wasm en-us+f5 p39 s159 | 3.80 |
| f424544ddfcf2706 | barks.1-83241110 | npc.chelsea | tired | wasm en-us+f5 p39 s159 | 4.85 |
| fb62c23d39a28bb4 | barks.2-6132b937 | npc.chelsea | warm | wasm en-us+f5 p39 s159 | 4.95 |
| fbd320ab0dcba590 | barks.1-83241110 | npc.chelsea | scared | wasm en-us+f5 p39 s159 ~panicked | 2.61 |
| fc36c24582686c7c | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 6.20 |
| fcd29f0d536ac744 | barks.2-6132b937 | npc.chelsea | wry | wasm en-us+f5 p39 s159 | 5.85 |
| fdf8b42e346a31f3 | barks.1-83241110 | npc.chelsea | startled | wasm en-us+f5 p39 s159 | 1.86 |
| fee423df2cee0ddc | barks.1-83241110 | npc.chelsea | dry | wasm en-us+f5 p39 s159 | 4.23 |
| 12d0350d7d41e7e8 | scenes.1-b22ba48f | npc.chess_hustler | smooth | wasm en-us+klatt p24 s143 ~charming | 3.97 |
| 6618163af9c9ae29 | scenes.3-73b7f21e | npc.chess_hustler | indignant | wasm en-us+m3 p27 s147 ~annoyed | 5.85 |
| 67b1ba4682e954a9 | misc.1-d84ec30a | npc.chess_hustler | hopeful | wasm en-us+m3 p27 s147 ~soft | 4.12 |
| 7654eb24750e895f | scenes.3-73b7f21e | npc.chess_hustler | triumphant | wasm en-us+m3 p27 s147 ~cheerful | 4.20 |
| a7c79345ba8ea4be | scenes.3-73b7f21e | npc.chess_hustler | low | wasm en-us+m3 p27 s147 | 6.46 |
| ea9f8c69fd3f9934 | misc.1-d84ec30a | npc.chess_hustler | weary | wasm en-us+m3 p27 s147 | 4.54 |
| fe4af2caa46b788b | scenes.3-73b7f21e | npc.chess_hustler | warm | wasm en-us+m3 p27 s147 | 4.61 |
| 4be27ab330d5db3a | scenes.1-b22ba48f | npc.chess_shill | loud | wasm en-us+m3 p34 s159 ~angry | 3.99 |
| f8bece7a8d3a5771 | scenes.3-73b7f21e | npc.chess_shill | innocent | wasm en-us+f3 p66 s170 ~friendly | 3.83 |
| 37f292af7809daac | mission.5-8fc8b10f | npc.chop_house_waiter | polite | wasm en-us+m1 p31 s154 ~friendly | 5.35 |
| 3c442e289470e049 | mission.5-8fc8b10f | npc.chop_house_waiter | polite | wasm en-us+m1 p31 s154 ~friendly | 5.15 |
| 0d95fcb5f6360228 | scenes.3-73b7f21e | npc.club_hatcheck | wry | wasm en-us+f1 p63 s166 | 5.27 |
| 35a037ce586d7b21 | scenes.0-d32e4d77 | npc.club_hatcheck | friendly | wasm en-us+f2 p67 s172 | 4.42 |
| 3b656f65e3bdf534 | scenes.4-096642da | npc.club_hatcheck | amused | wasm en-us+f2 p63 s166 ~friendly | 2.10 |
| 70823c3319aab758 | scenes.4-096642da | npc.club_hatcheck | amused | wasm en-us+f2 p63 s166 ~friendly | 2.73 |
| 94ef561ebfa9441b | scenes.2-2104109d | npc.club_hatcheck | flat | wasm en-us+f1 p67 s173 | 4.16 |
| 9687653e0e04472b | scenes.4-096642da | npc.club_hatcheck | dry | wasm en-us+f2 p63 s166 | 2.54 |
| ce0922372640e02e | scenes.4-096642da | npc.club_hatcheck | low | wasm en-us+f1 p63 s166 | 0.92 |
| eca62ed4e867d7fd | scenes.3-73b7f21e | npc.club_hatcheck | wry | wasm en-us+f1 p63 s166 | 3.01 |
| 1012e44918fe337e | scenes.4-096642da | npc.club_maid | wry | wasm en-us+f4 p64 s167 | 4.53 |
| 95de0034ee9427df | scenes.4-096642da | npc.club_maid | dry | wasm en-us+f4 p64 s167 | 1.10 |
| ca23b7638b44f0f4 | scenes.0-d32e4d77 | npc.club_maid | friendly | wasm en-us+f1 p62 s165 | 4.96 |
| e97d106c483a44e1 | scenes.4-096642da | npc.club_maid | tired | wasm en-us+f3 p64 s167 | 4.42 |
| fd93d1a4a7f48931 | scenes.4-096642da | npc.club_maid | dry | wasm en-us+f3 p64 s167 | 2.10 |
| 11c94df4eaf3a705 | scenes.0-d32e4d77 | npc.club_newcomer | nervous | wasm en-us+f4 p66 s171 ~worried | 3.53 |
| 09d27100e8e59049 | scenes.3-73b7f21e | npc.club_waitress | tired | wasm en-us+f1 p62 s165 | 0.79 |
| 11965a67be158124 | scenes.4-096642da | npc.club_waitress | pleased | wasm en-us+f1 p62 s165 ~warm | 2.49 |
| 328063442e6e2b49 | scenes.2-2104109d | npc.club_waitress | tired | wasm en-us+klatt4 p65 s171 | 4.56 |
| 5109d657ab4c4b98 | scenes.3-73b7f21e | npc.club_waitress | curious | wasm en-us+klatt4 p62 s165 ~friendly | 0.97 |
| 5c03953440e63333 | scenes.3-73b7f21e | npc.club_waitress | dry | wasm en-us+f1 p62 s165 | 2.89 |
| 67cec35288050d59 | scenes.0-d32e4d77 | npc.club_waitress | tired | wasm en-us+f2 p67 s173 | 3.05 |
| 9224668193afb308 | scenes.4-096642da | npc.club_waitress | low | wasm en-us+klatt4 p62 s165 | 3.58 |
| bb30a3e74a28878a | scenes.5-fb9c26c1 | npc.club_waitress | panicked | wasm en-us+f2 p67 s173 | 4.84 |
| bd291b31a2fdaebc | scenes.4-096642da | npc.club_waitress | tired | wasm en-us+f1 p62 s165 | 3.96 |
| e7bbd31415b77111 | scenes.4-096642da | npc.club_waitress | tired | wasm en-us+f1 p62 s165 | 3.83 |
| f40f6338528889fd | scenes.0-d32e4d77 | npc.club_waitress | friendly | wasm en-us+f2 p67 s173 | 5.10 |
| fefbaf62f29b27a5 | scenes.5-fb9c26c1 | npc.club_waitress | relieved | wasm en-us+f2 p67 s173 ~warm | 5.50 |
| 03c302f28203411b | barks.2-6132b937 | npc.combat | cocky | wasm en-us+m7 p48 s164 | 1.72 |
| 0613e496f34e6b85 | barks.2-6132b937 | npc.combat | urgent | wasm en-us+m7 p48 s164 | 1.35 |
| 0ebd9ea88841a23d | barks.2-6132b937 | npc.combat | urgent | wasm en-us+m7 p48 s164 | 1.62 |
| 10673a4c3bc74f17 | barks.2-6132b937 | npc.combat | urgent | wasm en-us+m7 p48 s164 | 1.41 |
| 11d8585f3be34cb8 | barks.2-6132b937 | npc.combat | cold | wasm en-us+m7 p48 s164 | 1.76 |
| 1215db0746e0f8ae | barks.2-6132b937 | npc.combat | panicked | wasm en-us+m7 p48 s164 | 2.13 |
| 17415e75fee52bac | barks.2-6132b937 | npc.combat | pained | wasm en-us+m7 p48 s164 ~weary | 1.63 |
| 1f5fc285dc4f8c14 | barks.2-6132b937 | npc.combat | angry | wasm en-us+m7 p48 s164 | 1.56 |
| 2d599e28969121ed | barks.2-6132b937 | npc.combat | panicked | wasm en-us+m7 p48 s164 | 1.70 |
| 3e38b18bc4acab52 | barks.2-6132b937 | npc.combat | panicked | wasm en-us+m7 p48 s164 | 1.45 |
| 403f99ace11b9455 | barks.2-6132b937 | npc.combat | cold | wasm en-us+m7 p48 s164 | 2.24 |
| 5977c3a3bd9bda1c | barks.2-6132b937 | npc.combat | urgent | wasm en-us+m7 p48 s164 | 1.43 |
| 59c93ccaf417cad1 | barks.2-6132b937 | npc.combat | cocky | wasm en-us+m7 p48 s164 | 2.75 |
| 614e95f982a3142c | barks.2-6132b937 | npc.combat | flat | wasm en-us+m7 p48 s164 | 2.33 |
| 8bbde6a8d9ee3585 | barks.2-6132b937 | npc.combat | pained | wasm en-us+m7 p48 s164 ~weary | 2.22 |
| dafc40459ff8e010 | barks.2-6132b937 | npc.combat | alert | wasm en-us+m7 p48 s164 | 1.35 |
| e583e855a2d17c22 | barks.2-6132b937 | npc.combat | groaning | wasm en-us+m7 p48 s164 ~weary | 2.70 |
| ff9dd6f705fbd204 | barks.2-6132b937 | npc.combat | shocked | wasm en-us+m7 p48 s164 ~startled | 2.47 |
| 040a1c79c22fbcdc | barks.3-8a09841a | npc.commuter | angry | wasm en-us+m3 p57 s168 | 2.57 |
| 0514f5021f589e81 | barks.2-6132b937 | npc.commuter | hushed | wasm en-us+m3 p57 s168 | 3.46 |
| 05dbf24ca2266b71 | barks.3-8a09841a | npc.commuter | envious | wasm en-us+m3 p57 s168 | 3.35 |
| 0770bd124cac11d3 | barks.3-8a09841a | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 2.31 |
| 09973e76993edc1d | barks.2-6132b937 | npc.commuter | provoking | wasm en-us+m3 p57 s168 ~angry | 2.31 |
| 0a8980ab11f40510 | barks.3-8a09841a | npc.commuter | dry | wasm en-us+m3 p57 s168 | 2.78 |
| 0af4bc008458df1d | barks.3-8a09841a | npc.commuter | dry | wasm en-us+m3 p57 s168 | 3.79 |
| 0c0d94d48b3ac14d | barks.2-6132b937 | npc.commuter | weary | wasm en-us+m3 p57 s168 | 4.61 |
| 1082a614edb2a04f | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.21 |
| 13bff20280c15129 | barks.2-6132b937 | npc.commuter | alarmed | wasm en-us+m3 p57 s168 | 2.24 |
| 14a2eef0e2c535f5 | barks.3-8a09841a | npc.commuter | excited | wasm en-us+m3 p57 s168 ~urgent | 2.83 |
| 18f17793de0af7dc | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 2.65 |
| 1a85be605973fd6d | barks.2-6132b937 | npc.commuter | shaken | wasm en-us+m3 p57 s168 ~worried | 2.62 |
| 1d5e40e0c675db4f | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 5.29 |
| 1d77fae302db896e | barks.3-8a09841a | npc.commuter | hushed | wasm en-us+m3 p57 s168 | 4.13 |
| 1e17e10836f71c45 | barks.2-6132b937 | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 3.69 |
| 1f25c931f73db220 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 3.07 |
| 1f7b2b2f16088ffe | barks.3-8a09841a | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 1.91 |
| 20ad33a293fc468d | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 5.82 |
| 29e60dc853af8dd5 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 3.12 |
| 2e06db73478a957a | barks.2-6132b937 | npc.commuter | grateful | wasm en-us+m3 p57 s168 ~soft | 4.50 |
| 31b1600df59f75a0 | barks.2-6132b937 | npc.commuter | startled | wasm en-us+m3 p57 s168 | 1.83 |
| 3305fe2c81fe2457 | barks.2-6132b937 | npc.commuter | shaken | wasm en-us+m3 p57 s168 ~worried | 2.68 |
| 37a7bb863d85ab07 | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 4.38 |
| 389dea7f9e77901c | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 4.18 |
| 39705261f181e946 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.68 |
| 403df2f863ee00d3 | barks.2-6132b937 | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 3.61 |
| 4171d3a89a09af1f | barks.3-8a09841a | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 2.90 |
| 43ecac1e5a36feed | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.45 |
| 46e00ad3f72c1060 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.70 |
| 4946918ef9ffb60f | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 2.13 |
| 4b51f2ec990a7f8d | barks.2-6132b937 | npc.commuter | scared | wasm en-us+m3 p57 s168 ~panicked | 1.74 |
| 4c1b7fa8b02b8a77 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 2.87 |
| 4f561046f1f0b511 | barks.2-6132b937 | npc.commuter | scared | wasm en-us+m3 p57 s168 ~panicked | 1.88 |
| 55ef1a976fcb08b8 | barks.2-6132b937 | npc.commuter | angry | wasm en-us+m3 p57 s168 | 2.24 |
| 56dd960fdfbe9f4e | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 4.71 |
| 58cfab230a6d8e1e | barks.2-6132b937 | npc.commuter | low | wasm en-us+m3 p57 s168 | 3.29 |
| 5b640b5c4e660fb1 | barks.2-6132b937 | npc.commuter | tense | wasm en-us+m3 p57 s168 ~worried | 3.33 |
| 5c5c77395edd05a6 | barks.2-6132b937 | npc.commuter | dry | wasm en-us+m3 p57 s168 | 2.98 |
| 5d72677057354289 | barks.2-6132b937 | npc.commuter | scared | wasm en-us+m3 p57 s168 ~panicked | 2.60 |
| 5e7ed457b6df7cb4 | barks.2-6132b937 | npc.commuter | furious | wasm en-us+m3 p57 s168 ~angry | 2.85 |
| 65be14592fe55400 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 4.58 |
| 6727ef1c14ef0027 | barks.3-8a09841a | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 2.93 |
| 6e19115f27852680 | barks.2-6132b937 | npc.commuter | friendly | wasm en-us+m3 p57 s168 | 2.80 |
| 6e1ee7cd6351ee54 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.51 |
| 6eee0feb7ba0bd6e | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 2.41 |
| 6f959a5cc2857bc7 | barks.2-6132b937 | npc.commuter | dry | wasm en-us+m3 p57 s168 | 1.97 |
| 6fb58535db591228 | barks.3-8a09841a | npc.commuter | tired | wasm en-us+m3 p57 s168 | 4.63 |
| 7029076ae5af6fb7 | barks.2-6132b937 | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 1.66 |
| 707f5795bc0c91f4 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 3.23 |
| 7120b4f76c40c05a | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 2.87 |
| 72b130ecebb2b8cd | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 2.91 |
| 734ffdf660fcedf9 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.47 |
| 7411606e37ddf6c3 | barks.2-6132b937 | npc.commuter | dry | wasm en-us+m3 p57 s168 | 1.26 |
| 74fb8e5d75ac524e | barks.3-8a09841a | npc.commuter | wistful | wasm en-us+m3 p57 s168 ~sad | 3.79 |
| 75896dea44f513c7 | barks.3-8a09841a | npc.commuter | contemptuous | wasm en-us+m3 p57 s168 ~cold | 2.52 |
| 7764b9cde1dc9950 | barks.2-6132b937 | npc.commuter | weary | wasm en-us+m3 p57 s168 | 3.60 |
| 77976cd194daa34a | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.58 |
| 7c9d4f0519163dae | barks.2-6132b937 | npc.commuter | weary | wasm en-us+m3 p57 s168 | 3.72 |
| 7d8d6b155c8c501e | barks.2-6132b937 | npc.commuter | dry | wasm en-us+m3 p57 s168 | 3.64 |
| 7fc5a46854f39555 | barks.3-8a09841a | npc.commuter | low | wasm en-us+m3 p57 s168 | 3.70 |
| 8137c6a50d4de484 | barks.2-6132b937 | npc.commuter | whispering | wasm en-us+m3 p57 s168 | 4.04 |
| 81f49b2cf36187e3 | barks.3-8a09841a | npc.commuter | friendly | wasm en-us+m3 p57 s168 | 2.45 |
| 88c189a3249e6546 | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 3.42 |
| 903e3b1e62c3b0b5 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 1.96 |
| 937a9ae81eb43fbd | barks.2-6132b937 | npc.commuter | hurt | wasm en-us+m3 p57 s168 ~sad | 4.41 |
| 95e007bce9286197 | barks.2-6132b937 | npc.commuter | startled | wasm en-us+m3 p57 s168 | 2.16 |
| 973aea9e3045d199 | barks.2-6132b937 | npc.commuter | concerned | wasm en-us+m3 p57 s168 | 2.77 |
| 9817f133329caf52 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 3.10 |
| 993a89814a2a0d06 | barks.2-6132b937 | npc.commuter | alarmed | wasm en-us+m3 p57 s168 | 2.48 |
| 99cfb06bb82417f2 | barks.2-6132b937 | npc.commuter | indignant | wasm en-us+m3 p57 s168 ~annoyed | 1.77 |
| 9ad1fea137409c9c | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.00 |
| 9b5ea26d77e31244 | barks.2-6132b937 | npc.commuter | weary | wasm en-us+m3 p57 s168 | 3.18 |
| 9c3912d09c885357 | barks.2-6132b937 | npc.commuter | sympathetic | wasm en-us+m3 p57 s168 | 3.59 |
| 9d985f22a514f05b | barks.2-6132b937 | npc.commuter | nervous | wasm en-us+m3 p57 s168 ~worried | 2.88 |
| 9ebcf57669806711 | barks.3-8a09841a | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 3.33 |
| a1318222a9104ca3 | barks.2-6132b937 | npc.commuter | cold | wasm en-us+m3 p57 s168 | 3.89 |
| a8ad21494c323868 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.73 |
| abbdefe0adc8006b | barks.3-8a09841a | npc.commuter | dry | wasm en-us+m3 p57 s168 | 1.53 |
| ad3b24f10d278b56 | barks.2-6132b937 | npc.commuter | dry | wasm en-us+m3 p57 s168 | 2.82 |
| af13e4358fdf7f0e | barks.2-6132b937 | npc.commuter | scared | wasm en-us+m3 p57 s168 ~panicked | 2.39 |
| b523accf8d5d1a7a | barks.2-6132b937 | npc.commuter | weary | wasm en-us+m3 p57 s168 | 4.37 |
| b54b795ba83edcc0 | barks.2-6132b937 | npc.commuter | angry | wasm en-us+m3 p57 s168 | 2.66 |
| b7a9fe742e60b38d | barks.2-6132b937 | npc.commuter | worried | wasm en-us+m3 p57 s168 | 3.05 |
| b8cc96827bdbea77 | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 4.26 |
| baab0ee3045fe08e | barks.3-8a09841a | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 3.32 |
| bc3baf6f40a8b716 | barks.3-8a09841a | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.61 |
| bceac8eb8d318260 | barks.2-6132b937 | npc.commuter | friendly | wasm en-us+m3 p57 s168 | 0.44 |
| bf81b2c6bca9baeb | barks.2-6132b937 | npc.commuter | furious | wasm en-us+m3 p57 s168 ~angry | 2.54 |
| c013f4123e5c75b3 | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 3.72 |
| c1e80469f2d11738 | barks.2-6132b937 | npc.commuter | scared | wasm en-us+m3 p57 s168 ~panicked | 2.56 |
| c3b730046b302b67 | barks.2-6132b937 | npc.commuter | cold | wasm en-us+m3 p57 s168 | 3.47 |
| c684edd916b63196 | barks.2-6132b937 | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 2.63 |
| c6ee8fba2da9669d | barks.2-6132b937 | npc.commuter | angry | wasm en-us+m3 p57 s168 | 2.86 |
| cc0c2f5ec156a63b | barks.3-8a09841a | npc.commuter | dry | wasm en-us+m3 p57 s168 | 3.37 |
| d07bfc6d8ef5050c | barks.3-8a09841a | npc.commuter | excited | wasm en-us+m3 p57 s168 ~urgent | 2.97 |
| d0f340a33b06305e | barks.2-6132b937 | npc.commuter | angry | wasm en-us+m3 p57 s168 | 2.01 |
| d2784a142549283f | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 4.32 |
| d2f85e4c043e1ab7 | barks.2-6132b937 | npc.commuter | low | wasm en-us+m3 p57 s168 | 4.08 |
| d5a2f5621330f841 | barks.2-6132b937 | npc.commuter | startled | wasm en-us+m3 p57 s168 | 3.49 |
| d6584a0b6852a900 | barks.3-8a09841a | npc.commuter | tired | wasm en-us+m3 p57 s168 | 4.88 |
| d83e7337a36946aa | barks.2-6132b937 | npc.commuter | weary | wasm en-us+m3 p57 s168 | 4.15 |
| d9057820da1eff25 | barks.2-6132b937 | npc.commuter | polite | wasm en-us+m3 p57 s168 ~friendly | 3.18 |
| dade8f56f36d4ec5 | barks.3-8a09841a | npc.commuter | nervous | wasm en-us+m3 p57 s168 ~worried | 2.79 |
| dbcb7b03008f23fe | barks.2-6132b937 | npc.commuter | scared | wasm en-us+m3 p57 s168 ~panicked | 3.55 |
| dc2f5014219849e5 | barks.3-8a09841a | npc.commuter | dry | wasm en-us+m3 p57 s168 | 2.09 |
| dc4aa1af6af53ab6 | barks.3-8a09841a | npc.commuter | excited | wasm en-us+m3 p57 s168 ~urgent | 3.21 |
| dd603b74141f7f27 | barks.2-6132b937 | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 2.76 |
| df27cea6e39e3fdd | barks.2-6132b937 | npc.commuter | alarmed | wasm en-us+m3 p57 s168 | 3.44 |
| e1e7c17f1de065ec | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 5.01 |
| e922fade7f6a7955 | barks.2-6132b937 | npc.commuter | wry | wasm en-us+m3 p57 s168 | 4.20 |
| eb41a64c1ab2c74b | barks.3-8a09841a | npc.commuter | weary | wasm en-us+m3 p57 s168 | 3.48 |
| eb50e8de11f027a5 | barks.2-6132b937 | npc.commuter | angry | wasm en-us+m3 p57 s168 | 2.05 |
| ec14fed14fb1d86a | barks.2-6132b937 | npc.commuter | brisk | wasm en-us+m3 p57 s168 | 3.67 |
| ecab7d2c54b77581 | barks.2-6132b937 | npc.commuter | hurt | wasm en-us+m3 p57 s168 ~sad | 3.26 |
| f1cc80d40e9e3783 | barks.2-6132b937 | npc.commuter | grudging | wasm en-us+m3 p57 s168 ~dry | 1.93 |
| f35f62163f84c94d | barks.2-6132b937 | npc.commuter | worried | wasm en-us+m3 p57 s168 | 2.81 |
| fb5bce1fb308a668 | barks.2-6132b937 | npc.commuter | tired | wasm en-us+m3 p57 s168 | 3.54 |
| fc339a9e0e99c849 | barks.2-6132b937 | npc.commuter | softening | wasm en-us+m3 p57 s168 ~soft | 3.24 |
| ffad1642d6ff116f | barks.3-8a09841a | npc.commuter | annoyed | wasm en-us+m3 p57 s168 | 2.93 |
| 02e8bde8480abb8f | barks.3-8a09841a | npc.cop_killed | grave | wasm en-us+f4 p64 s172 | 4.55 |
| 14c68897db264c58 | barks.3-8a09841a | npc.cop_killed | shocked | wasm en-us+f4 p64 s172 ~startled | 3.03 |
| 18c977dae0e80f47 | barks.3-8a09841a | npc.cop_killed | cold | wasm en-us+f4 p64 s172 | 6.28 |
| 25c941edd2d2df26 | barks.3-8a09841a | npc.cop_killed | low | wasm en-us+f4 p64 s172 | 3.50 |
| 9d7d4fa78442704e | barks.3-8a09841a | npc.cop_killed | grave | wasm en-us+f4 p64 s172 | 6.20 |
| 00911bfbc0f2cc3c | scenes.6-3923a7e7 | npc.deuce_crowd | wry | wasm en-us+m1 p40 s168 | 5.80 |
| 01d9ad0b6bbc1d88 | scenes.1-b22ba48f | npc.deuce_crowd | flat | wasm en-us+f2 p60 s163 | 0.90 |
| 02fd45ab37b337dc | scenes.1-b22ba48f | npc.deuce_crowd | amused | wasm en-us+klatt p36 s163 ~friendly | 2.55 |
| 0c83216ef2bc4765 | scenes.5-fb9c26c1 | npc.deuce_crowd | angry | wasm en-us+m1 p40 s168 | 4.39 |
| 1a365c91e408dc04 | scenes.1-b22ba48f | npc.deuce_crowd | annoyed | wasm en-us+klatt p36 s163 | 3.35 |
| 20e471d52d695a64 | scenes.1-b22ba48f | npc.deuce_crowd | let down | wasm en-us+klatt p36 s163 | 4.30 |
| 311100adbf2a60b0 | scenes.1-b22ba48f | npc.deuce_crowd | wry | wasm en-us+m1 p40 s168 | 3.08 |
| 336d89145fd12807 | scenes.1-b22ba48f | npc.deuce_crowd | curious | wasm en-us+klatt p36 s163 ~friendly | 2.18 |
| 3b56a7d3b914af5a | scenes.1-b22ba48f | npc.deuce_crowd | sleepy | wasm en-us+m4 p36 s163 | 3.52 |
| 4819bfa63e147b19 | scenes.2-2104109d | npc.deuce_crowd | wry | wasm en-us+klatt p36 s163 | 3.85 |
| 4f04eba15911a9ea | scenes.1-b22ba48f | npc.deuce_crowd | annoyed | wasm en-us+klatt p36 s163 | 0.87 |
| 62185787a069488e | scenes.1-b22ba48f | npc.deuce_crowd | proud | wasm en-us+klatt p36 s163 | 2.77 |
| 64815c8c6b0458a1 | scenes.1-b22ba48f | npc.deuce_crowd | grave | wasm en-us+klatt p36 s163 | 1.87 |
| 68d176842229462f | scenes.1-b22ba48f | npc.deuce_crowd | plain | wasm en-us+klatt p36 s163 | 0.81 |
| 748003d8200b9ae7 | scenes.5-fb9c26c1 | npc.deuce_crowd | fast | wasm en-us+klatt4 p65 s169 ~urgent | 3.97 |
| 7572ead5f8c7667a | scenes.1-b22ba48f | npc.deuce_crowd | dry | wasm en-us+m4 p36 s163 | 3.00 |
| 7c988c9184374838 | scenes.1-b22ba48f | npc.deuce_crowd | flat | wasm en-us+klatt p36 s163 | 2.52 |
| 86403b85d53bc26c | scenes.1-b22ba48f | npc.deuce_crowd | dry | wasm en-us+f2 p52 s148 | 3.26 |
| 8b5699980a7578db | scenes.1-b22ba48f | npc.deuce_crowd | curious | wasm en-us+klatt p36 s163 ~friendly | 0.69 |
| 9ea2a36d6f72f8e8 | scenes.5-fb9c26c1 | npc.deuce_crowd | smug | wasm en-us+m1 p40 s168 | 4.36 |
| 9eab84fc2f017909 | scenes.1-b22ba48f | npc.deuce_crowd | dry | wasm en-us+m5 p48 s164 | 1.36 |
| ac880527def1da58 | scenes.5-fb9c26c1 | npc.deuce_crowd | fast | wasm en-us+m6 p41 s169 ~urgent | 3.05 |
| ba003f0c00a6c1f3 | scenes.1-b22ba48f | npc.deuce_crowd | dry | wasm en-us+m4 p28 s148 | 3.07 |
| c85c0b6337839cce | scenes.1-b22ba48f | npc.deuce_crowd | doubtful | wasm en-us+m4 p36 s163 ~worried | 2.10 |
| e55e2b2c48dc8a71 | scenes.1-b22ba48f | npc.deuce_crowd | wry | wasm en-us+klatt p36 s163 | 4.41 |
| f20d16abc2fd037a | scenes.1-b22ba48f | npc.deuce_crowd | loyal | wasm en-us+f2 p60 s163 | 0.90 |
| f21a73e35755a8b2 | scenes.1-b22ba48f | npc.deuce_crowd | hurried | wasm en-us+klatt p36 s163 ~urgent | 1.97 |
| f384bebca4421ef9 | scenes.5-fb9c26c1 | npc.deuce_crowd | dry | wasm en-us+m3 p41 s169 | 2.25 |
| 002399a2848f296b | barks.5-c1c4e0a3 | npc.deuce | angry | wasm en-us+f4 p67 s174 | 2.09 |
| 01ec50e6c362269f | barks.5-c1c4e0a3 | npc.deuce | nervous | wasm en-us+f4 p67 s174 ~worried | 3.14 |
| 03cb9d5ee371a835 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.65 |
| 07a98abef1a80c47 | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 1.70 |
| 0827d93fd315b416 | barks.4-e5561161 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.75 |
| 0a0fec1b592853b8 | barks.5-c1c4e0a3 | npc.deuce | warm | wasm en-us+f4 p67 s174 | 3.75 |
| 0bab601e77dfa225 | barks.5-c1c4e0a3 | npc.deuce | low | wasm en-us+f4 p67 s174 | 3.65 |
| 0da1e3f06933f0bb | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 2.40 |
| 125ff2ef8790cabe | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 3.49 |
| 14ed86c449d0b017 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.00 |
| 17ff7231bfc5001a | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.97 |
| 18d379a228c676ab | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 3.85 |
| 1aa556b1da8a0c4c | barks.4-e5561161 | npc.deuce | menacing | wasm en-us+f4 p67 s174 ~cold | 3.29 |
| 1b8db885748129fa | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.05 |
| 1d7cff7411a46d6d | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 5.52 |
| 23a55b0fda903ade | barks.5-c1c4e0a3 | npc.deuce | tired | wasm en-us+f4 p67 s174 | 3.24 |
| 24ade031fcf21dda | barks.4-e5561161 | npc.deuce | amused | wasm en-us+f4 p67 s174 ~friendly | 2.98 |
| 25c2b7e992ccc4ee | barks.5-c1c4e0a3 | npc.deuce | angry | wasm en-us+f4 p67 s174 | 2.57 |
| 274a893e91f93241 | barks.5-c1c4e0a3 | npc.deuce | weary | wasm en-us+f4 p67 s174 | 3.33 |
| 279dd624fecb8975 | barks.5-c1c4e0a3 | npc.deuce | startled | wasm en-us+f4 p67 s174 | 2.50 |
| 29979b55855e7f12 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.68 |
| 2a145e4274e79d75 | barks.5-c1c4e0a3 | npc.deuce | whispering | wasm en-us+f4 p67 s174 | 3.44 |
| 2a4ba89b0c0a2d38 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 2.77 |
| 2c36a1c9f2ac1cb4 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.12 |
| 308cff86451028b9 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.97 |
| 31840f738890ab28 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.09 |
| 32705e322951aebd | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 4.48 |
| 35a8c7b7947e0f68 | barks.5-c1c4e0a3 | npc.deuce | alert | wasm en-us+f4 p67 s174 | 3.34 |
| 3ba7780724c21ca2 | barks.5-c1c4e0a3 | npc.deuce | cheerful | wasm en-us+f4 p67 s174 | 3.34 |
| 3bf430d775182e22 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.49 |
| 3ddc4e33ddd45598 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.13 |
| 3f73742db4e40d88 | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 3.96 |
| 3f75baba205b1fd5 | barks.5-c1c4e0a3 | npc.deuce | hushed | wasm en-us+f4 p67 s174 | 2.85 |
| 4032627771c0e034 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 2.80 |
| 408d686728f39c34 | barks.5-c1c4e0a3 | npc.deuce | weary | wasm en-us+f4 p67 s174 | 3.94 |
| 415763b33755b5e0 | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 3.87 |
| 448bacc18700aa96 | barks.5-c1c4e0a3 | npc.deuce | low | wasm en-us+f4 p67 s174 | 3.84 |
| 44ab29a5c5b8a40e | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.71 |
| 47ecce6ac8ae43dd | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.72 |
| 496d0419231c148c | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 2.70 |
| 4a7fb01aaacb5be1 | barks.5-c1c4e0a3 | npc.deuce | angry | wasm en-us+f4 p67 s174 | 3.17 |
| 4a91cd05020d0136 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.47 |
| 4c8be1eb9acfd55e | barks.6-422842ae | npc.deuce | tense | wasm en-us+f4 p67 s174 ~worried | 3.54 |
| 4eaaee9de42fda7a | barks.5-c1c4e0a3 | npc.deuce | furious | wasm en-us+f4 p67 s174 ~angry | 2.62 |
| 517f8407649a44a8 | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 6.47 |
| 529c09013f66bf62 | barks.5-c1c4e0a3 | npc.deuce | scared | wasm en-us+f4 p67 s174 ~panicked | 3.51 |
| 579d0eb50004e0ca | barks.5-c1c4e0a3 | npc.deuce | alarmed | wasm en-us+f4 p67 s174 | 2.61 |
| 582119fd700ea412 | barks.5-c1c4e0a3 | npc.deuce | softening | wasm en-us+f4 p67 s174 ~soft | 4.15 |
| 58edce8fd723faf4 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.58 |
| 58f1b0dc802fbffb | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.04 |
| 597e6bce6f61826f | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.64 |
| 5992af4a60a52b65 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.03 |
| 5bc5e0b501af5f82 | barks.4-e5561161 | npc.deuce | alarmed | wasm en-us+f4 p67 s174 | 2.51 |
| 5e15e22b7f8b5696 | barks.5-c1c4e0a3 | npc.deuce | angry | wasm en-us+f4 p67 s174 | 2.69 |
| 6079e04f5e0b1370 | barks.5-c1c4e0a3 | npc.deuce | angry | wasm en-us+f4 p67 s174 | 1.63 |
| 645dafc391256b76 | barks.5-c1c4e0a3 | npc.deuce | excited | wasm en-us+f4 p67 s174 ~urgent | 3.10 |
| 662c2d2f664c99d0 | barks.5-c1c4e0a3 | npc.deuce | alarmed | wasm en-us+f4 p67 s174 | 2.89 |
| 66c7b079a7361afc | barks.4-e5561161 | npc.deuce | grudging | wasm en-us+f4 p67 s174 ~dry | 3.43 |
| 67ca6121ca8b968c | barks.5-c1c4e0a3 | npc.deuce | low | wasm en-us+f4 p67 s174 | 3.43 |
| 6804b5ca3036c95d | barks.5-c1c4e0a3 | npc.deuce | moved | wasm en-us+f4 p67 s174 ~sad | 4.80 |
| 6a88f3019a20c6bc | barks.5-c1c4e0a3 | npc.deuce | amused | wasm en-us+f4 p67 s174 ~friendly | 2.10 |
| 6cc4549a7d556413 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 3.09 |
| 6e0718f6f85c7079 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 2.71 |
| 6fb61199317d6800 | barks.5-c1c4e0a3 | npc.deuce | slick | wasm en-us+f4 p67 s174 ~dry | 3.07 |
| 756664dca38d1e73 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 2.50 |
| 77624c70858e55a1 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.10 |
| 787317cd3a0ccf8a | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.55 |
| 7a6e39d2be328bd7 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.83 |
| 7a7876504232ef11 | barks.5-c1c4e0a3 | npc.deuce | alarmed | wasm en-us+f4 p67 s174 | 3.50 |
| 7ba44c6f3202456a | barks.5-c1c4e0a3 | npc.deuce | alarmed | wasm en-us+f4 p67 s174 | 3.91 |
| 80ce4ca8dd2e6653 | barks.5-c1c4e0a3 | npc.deuce | helpful | wasm en-us+f4 p67 s174 ~friendly | 2.70 |
| 82ba88657ae79f72 | barks.5-c1c4e0a3 | npc.deuce | shaken | wasm en-us+f4 p67 s174 ~worried | 2.65 |
| 84c09359add63648 | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 5.13 |
| 877607a733fc65b6 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 2.79 |
| 8e285fa6bd7ea1e7 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.87 |
| 92dddddd86632e18 | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 3.89 |
| 92f5b4805ed3f7b9 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.14 |
| 94040162c003f7bd | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 4.73 |
| 94375d396ac43454 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.18 |
| 9444a3af5f0f5ce0 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 1.90 |
| 9476f8619f712d30 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 2.87 |
| 98a9ab531a37708e | barks.6-422842ae | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.68 |
| 9c52562c8e94ae37 | barks.5-c1c4e0a3 | npc.deuce | scared | wasm en-us+f4 p67 s174 ~panicked | 2.41 |
| 9f7448835d9e12c4 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 5.29 |
| a161c0a4d81f9bab | barks.5-c1c4e0a3 | npc.deuce | sour | wasm en-us+f4 p67 s174 ~annoyed | 2.20 |
| a20b9edec7d305ff | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.69 |
| a2f74bb2ce5cb7d7 | barks.5-c1c4e0a3 | npc.deuce | pleased | wasm en-us+f4 p67 s174 ~warm | 2.86 |
| a4a24fd55c65ba46 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 1.90 |
| a903fb05606df366 | barks.4-e5561161 | npc.deuce | provoking | wasm en-us+f4 p67 s174 ~angry | 2.91 |
| aabc3536eb271a9f | barks.6-422842ae | npc.deuce | hushed | wasm en-us+f4 p67 s174 | 3.08 |
| ae3352ac110253ed | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.17 |
| b05f0497aa09696c | barks.5-c1c4e0a3 | npc.deuce | angry | wasm en-us+f4 p67 s174 | 3.39 |
| b1b061e6cd3284d7 | barks.5-c1c4e0a3 | npc.deuce | menacing | wasm en-us+f4 p67 s174 ~cold | 4.43 |
| b58062c4f8b3fda7 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 5.17 |
| bc263564c35e3a5f | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 2.45 |
| bf1181206b0dbf75 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 2.78 |
| c00a12675696368a | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.29 |
| c0ff804c4731ae5b | barks.5-c1c4e0a3 | npc.deuce | cocky | wasm en-us+f4 p67 s174 | 3.41 |
| c1a0fa390b1713a6 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 1.59 |
| c22bc4e41d06ba5b | barks.5-c1c4e0a3 | npc.deuce | excited | wasm en-us+f4 p67 s174 ~urgent | 2.70 |
| c2dc1769bd24875a | barks.6-422842ae | npc.deuce | amused | wasm en-us+f4 p67 s174 ~friendly | 1.78 |
| c4e5d417796375fa | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 2.28 |
| c50f193d55111fa2 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.74 |
| c6058d034e185d5c | barks.6-422842ae | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.59 |
| c865ea59e768a696 | barks.5-c1c4e0a3 | npc.deuce | tense | wasm en-us+f4 p67 s174 ~worried | 2.37 |
| c9ca78cb7029e36c | barks.5-c1c4e0a3 | npc.deuce | scared | wasm en-us+f4 p67 s174 ~panicked | 2.65 |
| cb56a1992cd1a56a | barks.5-c1c4e0a3 | npc.deuce | proud | wasm en-us+f4 p67 s174 | 3.17 |
| cee43a8ade6729f7 | barks.5-c1c4e0a3 | npc.deuce | furious | wasm en-us+f4 p67 s174 ~angry | 2.11 |
| cfba8d2a564f3321 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 3.59 |
| d24c0f3da82d4c7a | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.38 |
| d33ac399b914e4d8 | barks.5-c1c4e0a3 | npc.deuce | weary | wasm en-us+f4 p67 s174 | 3.43 |
| d3f4d1d1e065c6c6 | barks.5-c1c4e0a3 | npc.deuce | impressed | wasm en-us+f4 p67 s174 ~annoyed | 3.02 |
| d51625b864f42b7f | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.87 |
| d702d226398eabef | barks.5-c1c4e0a3 | npc.deuce | amused | wasm en-us+f4 p67 s174 ~friendly | 4.20 |
| d8b1b3592aaf8806 | barks.5-c1c4e0a3 | npc.deuce | sly | wasm en-us+f4 p67 s174 ~quiet | 4.05 |
| da01ccca2339db95 | barks.5-c1c4e0a3 | npc.deuce | weary | wasm en-us+f4 p67 s174 | 4.48 |
| dc1275f38676c2a6 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 3.03 |
| ddcc8143ebaf0a08 | barks.5-c1c4e0a3 | npc.deuce | scared | wasm en-us+f4 p67 s174 ~panicked | 3.23 |
| de94682823f3353f | barks.5-c1c4e0a3 | npc.deuce | contemptuous | wasm en-us+f4 p67 s174 ~cold | 2.77 |
| ded72deca3ebe4d1 | barks.6-422842ae | npc.deuce | low | wasm en-us+f4 p67 s174 | 3.44 |
| e10d6b9e378f6407 | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 3.72 |
| e13e32417f7e64d0 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 3.42 |
| e2d09e8feed83838 | barks.5-c1c4e0a3 | npc.deuce | cocky | wasm en-us+f4 p67 s174 | 3.00 |
| e3a66c1224862a4d | barks.5-c1c4e0a3 | npc.deuce | startled | wasm en-us+f4 p67 s174 | 2.09 |
| e4171150933f4bd5 | barks.4-e5561161 | npc.deuce | mocking | wasm en-us+f4 p67 s174 ~dry | 4.17 |
| e455575a6e391797 | barks.5-c1c4e0a3 | npc.deuce | cocky | wasm en-us+f4 p67 s174 | 3.82 |
| e50b5b855789cf82 | barks.5-c1c4e0a3 | npc.deuce | hurt | wasm en-us+f4 p67 s174 ~sad | 4.04 |
| e61465903359455f | barks.5-c1c4e0a3 | npc.deuce | helpful | wasm en-us+f4 p67 s174 ~friendly | 3.43 |
| e660e612a1abb1f7 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.63 |
| e77662ccfa4abae9 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.01 |
| e8007e50054c2225 | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 3.17 |
| e9d6f60eaf7f8f13 | barks.5-c1c4e0a3 | npc.deuce | startled | wasm en-us+f4 p67 s174 | 2.09 |
| eac4b975afce3838 | barks.5-c1c4e0a3 | npc.deuce | excited | wasm en-us+f4 p67 s174 ~urgent | 2.51 |
| ed788a8a09264629 | barks.5-c1c4e0a3 | npc.deuce | friendly | wasm en-us+f4 p67 s174 | 1.09 |
| ee16bf92b9187ddb | barks.5-c1c4e0a3 | npc.deuce | scared | wasm en-us+f4 p67 s174 ~panicked | 2.28 |
| eef377bcea40e461 | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 3.20 |
| f0ec74aa1c98afd7 | barks.5-c1c4e0a3 | npc.deuce | startled | wasm en-us+f4 p67 s174 | 1.66 |
| f5c3fe94c0ce86b1 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.37 |
| f7d1898f8c6a8db0 | barks.5-c1c4e0a3 | npc.deuce | annoyed | wasm en-us+f4 p67 s174 | 3.23 |
| fa696913dd053e5e | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 3.09 |
| fba1d7ce33e1d6bb | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 5.24 |
| fc0259a2d5528ab7 | barks.5-c1c4e0a3 | npc.deuce | knowing | wasm en-us+f4 p67 s174 | 2.92 |
| fc1fef479d751836 | barks.5-c1c4e0a3 | npc.deuce | cold | wasm en-us+f4 p67 s174 | 2.81 |
| fd6771c54e491300 | barks.5-c1c4e0a3 | npc.deuce | alarmed | wasm en-us+f4 p67 s174 | 2.98 |
| fead60b8954b9901 | barks.5-c1c4e0a3 | npc.deuce | wry | wasm en-us+f4 p67 s174 | 4.36 |
| fee810349c636081 | barks.5-c1c4e0a3 | npc.deuce | tired | wasm en-us+f4 p67 s174 | 4.46 |
| ffaa7a76fb98ef9d | barks.5-c1c4e0a3 | npc.deuce | dry | wasm en-us+f4 p67 s174 | 2.92 |
| 1f35b4e7b83feb26 | scenes.3-73b7f21e | npc.doorman | resigned | wasm en-us+m3 p29 s150 ~sad | 3.72 |
| a2ba0c0298146f7f | scenes.3-73b7f21e | npc.doorman | pleading | wasm en-us+m3 p29 s150 ~worried | 4.73 |
| ab70b105bbdf5438 | scenes.3-73b7f21e | npc.doorman | rueful | wasm en-us+m3 p29 s150 ~sad | 5.42 |
| e56ec4f6c6df1711 | scenes.3-73b7f21e | npc.doorman | pleading | wasm en-us+m3 p29 s150 ~worried | 4.69 |
| ef74978ddf46c5e2 | scenes.3-73b7f21e | npc.doorman | dawning | wasm en-us+m3 p29 s150 ~serious | 6.33 |
| 1c3e452d612b7f46 | barks.6-422842ae | npc.emergency | flat | wasm en-us+m5 p49 s164 | 2.93 |
| 367f090439e24c4f | barks.6-422842ae | npc.emergency | brisk | wasm en-us+m5 p49 s164 | 3.16 |
| 419f3760dc976d99 | barks.6-422842ae | npc.emergency | brisk | wasm en-us+m5 p49 s164 | 2.78 |
| 7889034102bbe8e2 | barks.6-422842ae | npc.emergency | weary | wasm en-us+m5 p49 s164 | 3.57 |
| a4c3e6a29398e1bd | barks.6-422842ae | npc.emergency | flat | wasm en-us+m5 p49 s164 | 3.32 |
| c9411316f9c5af39 | barks.6-422842ae | npc.emergency | brisk | wasm en-us+m5 p49 s164 | 1.93 |
| e8899e5be916fc46 | barks.6-422842ae | npc.emergency | alert | wasm en-us+m5 p49 s164 | 2.38 |
| f88c121ea96662b9 | barks.6-422842ae | npc.emergency | annoyed | wasm en-us+m5 p49 s164 | 2.76 |
| 036f8d72c989f01f | misc.3-3eb9ea71 | npc.evening_commuter | neutral | wasm en-us+f5 p66 s171 | 3.29 |
| 13e8a05d8ace3bb2 | scenes.2-2104109d | npc.evening_commuter | weary | wasm en-us+f5 p67 s172 | 4.84 |
| 17f45cb700f599f2 | scenes.1-b22ba48f | npc.evening_commuter | sour | wasm en-us+m2 p43 s172 ~annoyed | 3.64 |
| 2346fcdfcc8f1c68 | scenes.1-b22ba48f | npc.evening_commuter | pleased | wasm en-us+f5 p67 s172 ~warm | 1.90 |
| 36d49b75dc9059f4 | scenes.2-2104109d | npc.evening_commuter | dry | wasm en-us+m1 p43 s171 | 2.29 |
| 3a4ddf625bf8f377 | scenes.2-2104109d | npc.evening_commuter | dry | wasm en-us+f4 p67 s171 | 2.29 |
| 3e04fa3d7af05798 | scenes.1-b22ba48f | npc.evening_commuter | wry | wasm en-us+m3 p64 s172 | 0.68 |
| 3e222a318fc3633e | scenes.1-b22ba48f | npc.evening_commuter | delighted | wasm en-us+f4 p67 s171 ~cheerful | 0.90 |
| 433cddf2bed8ffaf | scenes.1-b22ba48f | npc.evening_commuter | plain | wasm en-us+m1 p43 s171 | 0.44 |
| 4bc96f3117455cb0 | scenes.2-2104109d | npc.evening_commuter | dry | wasm en-us+m2 p43 s172 | 2.40 |
| 50dd09ddf587fd7e | scenes.1-b22ba48f | npc.evening_commuter | pleased | wasm en-us+f5 p67 s172 ~warm | 3.95 |
| 5ded64e5c93d4782 | scenes.2-2104109d | npc.evening_commuter | disgusted | wasm en-us+m2 p43 s172 ~cold | 4.01 |
| 62ef92eeba1282f3 | scenes.3-73b7f21e | npc.evening_commuter | wry | wasm en-us+m2 p43 s172 | 1.70 |
| 6b69e0d1ece55066 | scenes.3-73b7f21e | npc.evening_commuter | pleased | wasm en-us+m2 p43 s172 ~warm | 4.04 |
| 76475dfdaa2dc2da | scenes.1-b22ba48f | npc.evening_commuter | plain | wasm en-us+m2 p43 s172 | 2.90 |
| 8011d599f0a0ce60 | scenes.1-b22ba48f | npc.evening_commuter | weary | wasm en-us+f4 p66 s171 | 4.45 |
| 8496210c751ff045 | scenes.1-b22ba48f | npc.evening_commuter | weary | wasm en-us+f4 p66 s171 | 2.04 |
| 95259cba8cfd123d | scenes.2-2104109d | npc.evening_commuter | breathless | wasm en-us+m2 p43 s172 ~urgent | 1.40 |
| bd2311d9d558df54 | scenes.3-73b7f21e | npc.evening_commuter | curious | wasm en-us+m1 p43 s171 ~friendly | 1.23 |
| dd9e169a7883914f | scenes.2-2104109d | npc.evening_commuter | breathless | wasm en-us+m2 p43 s172 ~urgent | 3.17 |
| e181b2be3bcf43bb | scenes.2-2104109d | npc.evening_commuter | sour | wasm en-us+m2 p43 s172 ~annoyed | 3.58 |
| e77c213d9801eb4a | scenes.2-2104109d | npc.evening_commuter | wry | wasm en-us+m1 p43 s171 | 3.03 |
| eda61c33a5ede59c | misc.3-3eb9ea71 | npc.evening_commuter | neutral | wasm en-us+m2 p42 s171 | 3.23 |
| f03eb2c06925b01d | scenes.1-b22ba48f | npc.evening_commuter | dry | wasm en-us+m1 p43 s171 | 3.23 |
| faac124a47526181 | scenes.2-2104109d | npc.evening_commuter | wry | wasm en-us+m1 p43 s171 | 3.09 |
| 6b7a239ae49e6637 | mission.0-fd8443ae | npc.fare_runner | sly | wasm en-us+m2 p43 s172 ~quiet | 4.55 |
| c4a55e34ff80b521 | mission.0-fd8443ae | npc.fare_runner | friendly | wasm en-us+m2 p43 s172 | 1.42 |
| e3914115655ec92c | mission.0-fd8443ae | npc.fare_runner | panicked | wasm en-us+m2 p43 s172 | 3.49 |
| 39b17ccfce01a570 | scenes.4-096642da | npc.fashion_photographer | imperious | wasm en-us+m1 p32 s156 ~cold | 6.28 |
| 0a05613bc183990c | barks.6-422842ae | npc.fender_bender.b | furious | wasm en-us+f3 p62 s178 ~angry | 2.76 |
| 2af8934234dd8adb | barks.6-422842ae | npc.fender_bender.b | sarcastic | wasm en-us+f3 p62 s178 ~dry | 3.52 |
| 4e0956945addfc25 | barks.6-422842ae | npc.fender_bender.b | indignant | wasm en-us+f3 p62 s178 ~annoyed | 3.63 |
| 585d4c2ae27da325 | barks.6-422842ae | npc.fender_bender.b | annoyed | wasm en-us+f3 p62 s178 | 2.48 |
| 6178c963d9671a42 | barks.6-422842ae | npc.fender_bender.b | wry | wasm en-us+f3 p62 s178 | 1.70 |
| 631540389421f169 | barks.6-422842ae | npc.fender_bender.b | tired | wasm en-us+f3 p62 s178 | 4.47 |
| 65dbbeb84c61b5e1 | barks.6-422842ae | npc.fender_bender.b | dry | wasm en-us+f3 p62 s178 | 2.71 |
| 72d101968b70bbcb | barks.6-422842ae | npc.fender_bender.b | grudging | wasm en-us+f3 p62 s178 ~dry | 4.65 |
| 755e71ffa8fd6d24 | barks.6-422842ae | npc.fender_bender.b | weary | wasm en-us+f3 p62 s178 | 2.59 |
| 8351f4daa328ff75 | barks.6-422842ae | npc.fender_bender.b | worried | wasm en-us+f3 p62 s178 | 2.50 |
| 9325eeeb1e995ada | barks.6-422842ae | npc.fender_bender.b | furious | wasm en-us+f3 p62 s178 ~angry | 3.29 |
| 93d7748115417c76 | barks.6-422842ae | npc.fender_bender.b | amused | wasm en-us+f3 p62 s178 ~friendly | 2.40 |
| 9adcb38743640452 | barks.6-422842ae | npc.fender_bender.b | weary | wasm en-us+f3 p62 s178 | 4.31 |
| a1f79ba1c151fc8e | barks.6-422842ae | npc.fender_bender.b | groaning | wasm en-us+f3 p62 s178 ~weary | 4.04 |
| c820aa0adfac6a89 | barks.6-422842ae | npc.fender_bender.b | disgusted | wasm en-us+f3 p62 s178 ~cold | 3.47 |
| db42b591e80ea1e0 | barks.6-422842ae | npc.fender_bender.b | furious | wasm en-us+f3 p62 s178 ~angry | 3.18 |
| e5a8fee556b482fe | barks.6-422842ae | npc.fender_bender.b | furious | wasm en-us+f3 p62 s178 ~angry | 2.81 |
| e7335c6f19d2b47c | barks.6-422842ae | npc.fender_bender.b | suspicious | wasm en-us+f3 p62 s178 ~worried | 2.72 |
| 0ec7701c7881cdf9 | barks.6-422842ae | npc.fender_bender | tired | wasm en-us+m3 p40 s175 | 4.46 |
| 1c5a7559ce9f650e | barks.6-422842ae | npc.fender_bender | furious | wasm en-us+m3 p40 s175 ~angry | 2.82 |
| 1c985c9be01745f4 | barks.6-422842ae | npc.fender_bender | weary | wasm en-us+m3 p40 s175 | 2.52 |
| 285edd3685e952d5 | barks.6-422842ae | npc.fender_bender | annoyed | wasm en-us+m3 p40 s175 | 2.37 |
| 31690ea0b3df4d95 | barks.6-422842ae | npc.fender_bender | indignant | wasm en-us+m3 p40 s175 ~annoyed | 3.55 |
| 4b6547f53e464ee6 | barks.6-422842ae | npc.fender_bender | amused | wasm en-us+m3 p40 s175 ~friendly | 2.36 |
| 4b668c1fddba6b52 | barks.6-422842ae | npc.fender_bender | wry | wasm en-us+m3 p40 s175 | 1.69 |
| 52db6736612212c5 | barks.6-422842ae | npc.fender_bender | worried | wasm en-us+m3 p40 s175 | 2.46 |
| 6a64826addcd12fb | barks.6-422842ae | npc.fender_bender | grudging | wasm en-us+m3 p40 s175 ~dry | 4.67 |
| 7e37b2fcfb92d171 | barks.6-422842ae | npc.fender_bender | dry | wasm en-us+m3 p40 s175 | 2.64 |
| b4761b33eeb02042 | barks.6-422842ae | npc.fender_bender | weary | wasm en-us+m3 p40 s175 | 4.31 |
| b5ba0a5609214deb | barks.6-422842ae | npc.fender_bender | sarcastic | wasm en-us+m3 p40 s175 ~dry | 3.48 |
| be624be55e585a30 | barks.6-422842ae | npc.fender_bender | furious | wasm en-us+m3 p40 s175 ~angry | 3.22 |
| c5f3832bca83650c | barks.6-422842ae | npc.fender_bender | suspicious | wasm en-us+m3 p40 s175 ~worried | 2.70 |
| ced723cfb48aab0a | barks.6-422842ae | npc.fender_bender | furious | wasm en-us+m3 p40 s175 ~angry | 3.29 |
| d909a8ae4c4dbaf9 | barks.6-422842ae | npc.fender_bender | disgusted | wasm en-us+m3 p40 s175 ~cold | 3.46 |
| dafde9df9da6a6dc | barks.6-422842ae | npc.fender_bender | furious | wasm en-us+m3 p40 s175 ~angry | 2.79 |
| feb265753fecf77e | barks.6-422842ae | npc.fender_bender | groaning | wasm en-us+m3 p40 s175 ~weary | 3.97 |
| 182b240791ee43f0 | scenes.7-6036dec4 | npc.film_ad | bullhorn | wasm en-us+klatt4 p62 s165 ~angry | 4.20 |
| 8f9abdc70730adc6 | scenes.7-6036dec4 | npc.film_ad | bullhorn | wasm en-us+klatt4 p62 s165 ~angry | 5.01 |
| eccfa636c49cb18d | scenes.7-6036dec4 | npc.film_ad | bullhorn | wasm en-us+klatt4 p62 s165 ~angry | 5.17 |
| 06b70271915be60c | misc.0-e38f8267 | npc.film_pa | wry | wasm en-us+m7 p56 s168 | 4.62 |
| 0c7ad933a8d6b61c | misc.0-e38f8267 | npc.film_pa | urgent | wasm en-us+m7 p56 s168 | 2.73 |
| 417208883ec6966d | misc.0-e38f8267 | npc.film_pa | friendly | wasm en-us+m7 p56 s168 | 3.67 |
| 659f795be85297a4 | misc.0-e38f8267 | npc.film_pa | weary | wasm en-us+m7 p56 s168 | 5.34 |
| 7296a0a6286aefe1 | misc.0-e38f8267 | npc.film_pa | urgent | wasm en-us+m7 p56 s168 | 2.81 |
| 795cdd2a1f3c8bf7 | misc.0-e38f8267 | npc.film_pa | friendly | wasm en-us+m7 p56 s168 | 4.41 |
| 7f26b7e8ff950487 | misc.0-e38f8267 | npc.film_pa | urgent | wasm en-us+m7 p56 s168 | 2.28 |
| 94e285cf761f7fbc | misc.0-e38f8267 | npc.film_pa | urgent | wasm en-us+m7 p56 s168 | 3.85 |
| 99200528fc6b99b7 | misc.0-e38f8267 | npc.film_pa | wry | wasm en-us+m7 p56 s168 | 3.96 |
| cda22544c0456525 | misc.0-e38f8267 | npc.film_pa | weary | wasm en-us+m7 p56 s168 | 5.37 |
| d1320cada40eb1ee | misc.0-e38f8267 | npc.film_pa | urgent | wasm en-us+m7 p56 s168 | 2.35 |
| d7a1657eeb91c44b | misc.0-e38f8267 | npc.film_pa | weary | wasm en-us+m7 p56 s168 | 3.55 |
| d7ca733ab1f0e0ab | misc.0-e38f8267 | npc.film_pa | weary | wasm en-us+m7 p56 s168 | 4.75 |
| e5eeb9708a63977b | misc.0-e38f8267 | npc.film_pa | wry | wasm en-us+m7 p56 s168 | 4.63 |
| e9950e040a26fd7d | misc.0-e38f8267 | npc.film_pa | urgent | wasm en-us+m7 p56 s168 | 3.78 |
| f49c78205a6b2939 | misc.0-e38f8267 | npc.film_pa | angry | wasm en-us+m7 p56 s168 | 3.64 |
| f6cd17370a8ad022 | misc.0-e38f8267 | npc.film_pa | friendly | wasm en-us+m7 p56 s168 | 3.13 |
| fe3f47e6feee7bf1 | misc.0-e38f8267 | npc.film_pa | weary | wasm en-us+m7 p56 s168 | 4.24 |
| 4dc24e9e53ec6bcb | mission.6-3a7aec81 | npc.firefighter | annoyed | wasm en-us+klatt3 p44 s173 | 3.65 |
| 2c4c102b9d3e9862 | scenes.3-73b7f21e | npc.first_ad | relieved | wasm en-us+m1 p40 s167 ~warm | 4.66 |
| d4ead4c0c415fd71 | scenes.3-73b7f21e | npc.first_ad | firm | wasm en-us+m1 p40 s167 ~serious | 1.19 |
| 32311703c4fe622a | scenes.3-73b7f21e | npc.fit_model | panicked | wasm en-us+f3 p60 s165 | 3.87 |
| b4f2323427bf7dbd | scenes.3-73b7f21e | npc.fit_model | breathless | wasm en-us+f3 p60 s165 ~urgent | 4.01 |
| d9f7114cb56caf1b | scenes.3-73b7f21e | npc.fit_model | panicked | wasm en-us+f3 p60 s165 | 3.81 |
| dd32cc7e30d5b09f | scenes.4-096642da | npc.fit_model | still | wasm en-us+f4 p66 s170 | 0.80 |
| 096ad15f95c87d6c | scenes.1-b22ba48f | npc.florist_wholesaler | plain | wasm en-us+klatt p34 s159 | 2.21 |
| 6d9384fda37c6600 | scenes.1-b22ba48f | npc.florist_wholesaler | plain | wasm en-us+klatt p34 s159 | 2.41 |
| 7ddf604cbff49dbb | scenes.1-b22ba48f | npc.florist_wholesaler | wry | wasm en-us+m4 p34 s159 | 2.86 |
| 8a0d6f8056457497 | scenes.1-b22ba48f | npc.florist_wholesaler | plain | wasm en-us+m4 p34 s159 | 1.20 |
| 9ee5ca6974ed57ca | scenes.1-b22ba48f | npc.florist_wholesaler | brisk | wasm en-us+klatt p34 s159 | 4.25 |
| e4e181b8c10361a5 | scenes.3-73b7f21e | npc.florist_wholesaler | brisk | wasm en-us+klatt2 p58 s159 | 4.44 |
| 2b5e333d8365a0f6 | scenes.3-73b7f21e | npc.flower_truck_driver | cheerful | wasm en-us+m2 p36 s163 | 0.70 |
| 7a56449045e42569 | misc.1-d84ec30a | npc.flower_truck_driver | smug | wasm en-us+m3 p63 s172 | 2.16 |
| 888d24da4930ba77 | scenes.2-2104109d | npc.flower_truck_driver | alarmed | wasm en-us+m1 p36 s162 | 3.30 |
| c082a445575d7b7c | scenes.2-2104109d | npc.flower_truck_driver | dry | wasm en-us+m2 p36 s163 | 3.28 |
| da7ca91e34d75705 | scenes.3-73b7f21e | npc.flower_truck_driver | admiring | wasm en-us+m2 p36 s163 | 3.19 |
| 0bfbd63d55c35382 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 3.69 |
| 15cd301eab0b3d57 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.99 |
| 16b7a4c455017ced | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.23 |
| 1b88f14bd18719ca | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.96 |
| 2f0c2378003936b5 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.45 |
| 4f0922df67094010 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 3.69 |
| 642153d231f5b0e5 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 3.68 |
| 66320d7d1377a294 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 3.64 |
| 676503d89fc27dff | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.18 |
| 6a1945872294997a | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.81 |
| 6f053aebc6ade9ac | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.74 |
| 70edda3b4b4046ea | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.12 |
| 77bd09df2f99489a | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.24 |
| 7c7cbc583dd8a625 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.65 |
| 7f8046095883fd16 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.80 |
| 88239c139f53f970 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.48 |
| a138963ad1702c73 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.45 |
| a925924c0a86ad49 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.90 |
| ae15fdcae5994153 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.36 |
| ae2e068a7bd92a9d | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 5.13 |
| b114ead3a4280e06 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.55 |
| c5442f08b212f625 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.10 |
| dea9b24c7705e5a7 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.79 |
| e50960ae4f6d31f7 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.30 |
| e6f9775b6160d56e | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 3.28 |
| f12b246a0c8be701 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.61 |
| f2530e2f4a1fe800 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 3.79 |
| fbd37f118ae1b0ba | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.85 |
| fd073944e1dbf673 | barks.6-422842ae | npc.foreshadow | overheard | wasm en-us+m3 p42 s160 | 4.72 |
| 630184131699b378 | scenes.3-73b7f21e | npc.fur_worker | worried | wasm en-us+m4 p45 s177 | 4.41 |
| 7744b0342c120d03 | scenes.1-b22ba48f | npc.fur_worker | dry | wasm en-us+m4 p42 s170 | 2.65 |
| 93b9d31fe5af1a12 | scenes.1-b22ba48f | npc.fur_worker | plain | wasm en-us+klatt p42 s170 | 2.28 |
| 99bed1fba2a52b68 | scenes.3-73b7f21e | npc.fur_worker | calm | wasm en-us+klatt p34 s156 ~dry | 4.08 |
| efc1dea68979d6c9 | scenes.1-b22ba48f | npc.fur_worker | plain | wasm en-us+m4 p42 s170 | 3.14 |
| fed979bb3f98d3b0 | scenes.1-b22ba48f | npc.fur_worker | weary | wasm en-us+klatt p42 s170 | 4.39 |
| 04570585528af364 | scenes.4-096642da | npc.garment_cutter | low | wasm en-us+klatt2 p55 s152 | 2.64 |
| 0dd0bf7aef20cd0b | scenes.2-2104109d | npc.garment_cutter | proud | wasm en-us+f4 p55 s152 | 5.02 |
| 0e04b4c0d7b2b85f | scenes.4-096642da | npc.garment_cutter | dry | wasm en-us+klatt2 p55 s152 | 3.75 |
| 0e70501052c576bb | scenes.1-b22ba48f | npc.garment_cutter | low | wasm en-us+m5 p55 s168 | 1.63 |
| 17e46e9065629949 | scenes.2-2104109d | npc.garment_cutter | gleeful | wasm en-us+f4 p63 s167 | 4.82 |
| 1ed8174014cf2a81 | scenes.3-73b7f21e | npc.garment_cutter | low | wasm en-us+m4 p31 s152 | 4.86 |
| 2055218ae4fc647b | scenes.2-2104109d | npc.garment_cutter | grim | wasm en-us+klatt p31 s152 ~cold | 5.08 |
| 271ece3d1babc76e | scenes.1-b22ba48f | npc.garment_cutter | weary | wasm en-us+m6 p39 s166 | 5.14 |
| 301f8a163fcd9439 | scenes.4-096642da | npc.garment_cutter | proud | wasm en-us+klatt p31 s152 | 3.82 |
| 5efcb11300f95562 | scenes.4-096642da | npc.garment_cutter | firm | wasm en-us+f4 p55 s152 ~serious | 1.40 |
| 6beb37d4ba90c131 | scenes.1-b22ba48f | npc.garment_cutter | proud | wasm en-us+klatt2 p55 s152 | 5.50 |
| 70af4c97ffaa90c6 | scenes.1-b22ba48f | npc.garment_cutter | bitter | wasm en-us+f4 p63 s167 +respell1 ~sad | 6.26 |
| 83f34894f5ef9721 | scenes.2-2104109d | npc.garment_cutter | dry | wasm en-us+klatt2 p67 s173 | 3.34 |
| 84c06dc9dec71182 | scenes.4-096642da | npc.garment_cutter | suspicious | wasm en-us+f4 p63 s167 ~worried | 1.90 |
| 9381ceb0dea041fd | scenes.2-2104109d | npc.garment_cutter | amused | wasm en-us+klatt2 p63 s167 ~friendly | 3.13 |
| 98b2614ede90ce79 | scenes.4-096642da | npc.garment_cutter | teasing | wasm en-us+klatt2 p63 s167 ~friendly | 3.32 |
| b3c0a6c011a57b2d | scenes.4-096642da | npc.garment_cutter | low | wasm en-us+f4 p63 s167 | 5.57 |
| cfe30ea4cc67a38f | scenes.4-096642da | npc.garment_cutter | gentle | wasm en-us+m4 p31 s152 ~soft | 3.04 |
| d132348b746667d0 | scenes.2-2104109d | npc.garment_cutter | weary | wasm en-us+m4 p31 s152 | 4.73 |
| e5a981d2282d360b | scenes.2-2104109d | npc.garment_cutter | low | wasm en-us+m4 p39 s167 | 3.89 |
| e9d471b554922a54 | scenes.4-096642da | npc.garment_cutter | dry | wasm en-us+klatt2 p55 s152 | 2.62 |
| f53d2bc33746a852 | scenes.4-096642da | npc.garment_cutter | annoyed | wasm en-us+f4 p63 s167 | 2.84 |
| 04170292933445e5 | misc.1-d84ec30a | npc.garment_pushboy | shouting | wasm en-us+f2 p58 s160 ~angry | 2.97 |
| 14da8bcf4954608e | scenes.2-2104109d | npc.garment_pushboy | impatient | wasm en-us+m7 p45 s176 | 1.70 |
| 1e0330452d15a810 | misc.1-d84ec30a | npc.garment_pushboy | horrified | wasm en-us+f4 p58 s161 | 3.60 |
| 3ff84112734df55b | scenes.2-2104109d | npc.garment_pushboy | picky | wasm en-us+m7 p42 s170 | 3.47 |
| 40ec826ee03f89cf | misc.2-01910257 | npc.garment_pushboy | cocky | wasm en-us+f4 p58 s161 | 3.46 |
| 41c4f8c3e636f25e | misc.3-3eb9ea71 | npc.garment_pushboy | neutral | wasm en-us+m4 p34 s160 | 3.70 |
| 7791ede61726fc57 | scenes.2-2104109d | npc.garment_pushboy | worried | wasm en-us+m7 p45 s176 | 2.98 |
| d2ebb90d56d507a6 | scenes.1-b22ba48f | npc.garment_pushboy | annoyed | wasm en-us+m7 p45 s176 | 2.95 |
| da4e049e5ad5f825 | scenes.4-096642da | npc.garment_pushboy | cheerful | wasm en-us+m6 p41 s169 | 1.14 |
| deb837685989b5c1 | scenes.2-2104109d | npc.garment_pushboy | amused | wasm en-us+m6 p41 s169 ~friendly | 2.17 |
| ded0b33553ac6cfa | scenes.2-2104109d | npc.garment_pushboy | wise | wasm en-us+m6 p33 s155 ~warm | 4.76 |
| e6d8bfbca8067929 | scenes.1-b22ba48f | npc.garment_pushboy | dry | wasm en-us+m6 p41 s169 | 2.80 |
| 077776d8c4956b1b | barks.6-422842ae | npc.garment | angry | wasm en-us+f4 p59 s169 | 2.90 |
| 0a5e5e1bea2bba60 | barks.7-7072186f | npc.garment | scared | wasm en-us+f4 p59 s169 ~panicked | 2.11 |
| 0ad113f0fdb295dd | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 3.18 |
| 0b3f92f92ad6dcd8 | barks.6-422842ae | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.46 |
| 16998d3456e0ad83 | barks.7-7072186f | npc.garment | cocky | wasm en-us+f4 p59 s169 | 2.31 |
| 18ec6bfe0faaa8d9 | barks.7-7072186f | npc.garment | scared | wasm en-us+f4 p59 s169 ~panicked | 2.63 |
| 19b5c5e368bccd96 | barks.6-422842ae | npc.garment | hurt | wasm en-us+f4 p59 s169 ~sad | 4.45 |
| 1f0ad95bfcbf09f6 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 2.90 |
| 1f0bfc1531858814 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.36 |
| 1f6fb1c26c8f90dd | barks.6-422842ae | npc.garment | angry | wasm en-us+f4 p59 s169 | 3.12 |
| 1ffd198401c8dfeb | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.64 |
| 239d33f191489760 | barks.6-422842ae | npc.garment | alarmed | wasm en-us+f4 p59 s169 | 2.01 |
| 2408e211874257de | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 2.50 |
| 266f982d7e4bda42 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.12 |
| 26bdd11fcad3ea6c | barks.7-7072186f | npc.garment | tired | wasm en-us+f4 p59 s169 | 2.80 |
| 27b8f0f378766458 | barks.7-7072186f | npc.garment | appraising | wasm en-us+f4 p59 s169 | 3.76 |
| 295698257521807c | barks.7-7072186f | npc.garment | cocky | wasm en-us+f4 p59 s169 | 2.30 |
| 2a3790cec18f2543 | barks.7-7072186f | npc.garment | tired | wasm en-us+f4 p59 s169 | 3.07 |
| 2acda7a7b5bab782 | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 4.48 |
| 345a7f83a34e5066 | barks.6-422842ae | npc.garment | nervous | wasm en-us+f4 p59 s169 ~worried | 3.71 |
| 36582fb27d65d8f3 | barks.7-7072186f | npc.garment | weary | wasm en-us+f4 p59 s169 | 3.97 |
| 3bdbed792b593b10 | barks.7-7072186f | npc.garment | furious | wasm en-us+f4 p59 s169 ~angry | 3.06 |
| 3f87e5c79511e40c | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.21 |
| 41084fc5fd1412fc | barks.7-7072186f | npc.garment | dry | wasm en-us+f4 p59 s169 | 2.03 |
| 41b71cf38193023c | barks.7-7072186f | npc.garment | cold | wasm en-us+f4 p59 s169 | 3.91 |
| 41f7e8f93b7c002c | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.84 |
| 43b33fe4dc1f33df | barks.6-422842ae | npc.garment | scared | wasm en-us+f4 p59 s169 ~panicked | 3.28 |
| 48d295fbc8d3dcaa | barks.6-422842ae | npc.garment | angry | wasm en-us+f4 p59 s169 | 3.03 |
| 4b08dd59d080f67c | barks.7-7072186f | npc.garment | cocky | wasm en-us+f4 p59 s169 | 2.12 |
| 4c364f9ed3decb2b | barks.7-7072186f | npc.garment | weary | wasm en-us+f4 p59 s169 | 5.15 |
| 4eeffccd06e2de7c | barks.6-422842ae | npc.garment | sly | wasm en-us+f4 p59 s169 ~quiet | 3.33 |
| 5177b9aff6361356 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.31 |
| 522438acbe94fdb7 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.12 |
| 5607c033140d1874 | barks.6-422842ae | npc.garment | cocky | wasm en-us+f4 p59 s169 | 2.42 |
| 5a779b1c35ee2411 | barks.7-7072186f | npc.garment | tired | wasm en-us+f4 p59 s169 | 4.34 |
| 5bda2e27f77f65b4 | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 3.60 |
| 5c0c495a6ff99c39 | barks.6-422842ae | npc.garment | friendly | wasm en-us+f4 p59 s169 | 2.32 |
| 5e61c2952e398054 | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.66 |
| 5ea738012514a846 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.51 |
| 5f82e8ea9ec8ca15 | barks.6-422842ae | npc.garment | friendly | wasm en-us+f4 p59 s169 | 4.23 |
| 63e80fa15064c714 | barks.6-422842ae | npc.garment | wry | wasm en-us+f4 p59 s169 | 2.80 |
| 6442ccd028af9ddb | barks.7-7072186f | npc.garment | tired | wasm en-us+m3 p41 s169 | 4.61 |
| 6611bd1edad909cd | barks.7-7072186f | npc.garment | scared | wasm en-us+f4 p59 s169 ~panicked | 2.11 |
| 6907f8d026d55721 | barks.6-422842ae | npc.garment | softening | wasm en-us+f4 p59 s169 ~soft | 3.47 |
| 6b20bc116645eb12 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.89 |
| 70845e32426ed1e3 | barks.6-422842ae | npc.garment | dry | wasm en-us+f4 p59 s169 | 3.38 |
| 70bb346c95600d81 | barks.6-422842ae | npc.garment | cold | wasm en-us+f4 p59 s169 | 3.87 |
| 76e1103e6e5c4a4d | barks.6-422842ae | npc.garment | friendly | wasm en-us+f4 p59 s169 | 3.90 |
| 79fede58eef0406b | barks.6-422842ae | npc.garment | concerned | wasm en-us+f4 p59 s169 | 1.20 |
| 7cf256fedc34baa1 | barks.6-422842ae | npc.garment | alarmed | wasm en-us+f4 p59 s169 | 3.64 |
| 7d13461606d5813b | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 3.03 |
| 82c213a29fb3ee8d | barks.7-7072186f | npc.garment | dry | wasm en-us+f4 p59 s169 | 4.06 |
| 841b2a41304f1bd8 | barks.7-7072186f | npc.garment | impressed | wasm en-us+f4 p59 s169 ~annoyed | 2.82 |
| 87571b6809925c6d | barks.6-422842ae | npc.garment | sly | wasm en-us+f4 p59 s169 ~quiet | 6.08 |
| 89d5194e99b4e2b7 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 2.00 |
| 8aae3deb57b2c946 | barks.6-422842ae | npc.garment | alarmed | wasm en-us+f4 p59 s169 | 2.91 |
| 8c30bbc383bddb30 | barks.7-7072186f | npc.garment | tired | wasm en-us+f4 p59 s169 | 6.14 |
| 8ce0de8542346fb4 | barks.6-422842ae | npc.garment | hushed | wasm en-us+f4 p59 s169 | 2.31 |
| 91d7d0d68f32881d | barks.6-422842ae | npc.garment | furious | wasm en-us+f4 p59 s169 ~angry | 3.54 |
| 91ef9653841e4e1a | barks.7-7072186f | npc.garment | grateful | wasm en-us+f4 p59 s169 ~soft | 4.10 |
| 92c5968541378b26 | barks.6-422842ae | npc.garment | provoking | wasm en-us+f4 p59 s169 ~angry | 2.40 |
| 9881c7042ca409ff | barks.6-422842ae | npc.garment | weary | wasm en-us+f4 p59 s169 | 5.34 |
| 998e8ee17e8b7298 | barks.7-7072186f | npc.garment | angry | wasm en-us+f4 p59 s169 | 2.73 |
| 9f35a69da27cd91e | barks.7-7072186f | npc.garment | alarmed | wasm en-us+f4 p59 s169 | 3.27 |
| 9fc78c4da4e17a58 | barks.6-422842ae | npc.garment | grudging | wasm en-us+f4 p59 s169 ~dry | 2.57 |
| a7d5e892564a1eed | barks.7-7072186f | npc.garment | dry | wasm en-us+f4 p59 s169 | 3.73 |
| aac644a773283c76 | barks.6-422842ae | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.53 |
| ac097580b0b4291f | barks.6-422842ae | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.44 |
| ad5b2bcb9c5e4400 | barks.7-7072186f | npc.garment | cocky | wasm en-us+f4 p59 s169 | 2.88 |
| add1092554d476d2 | barks.6-422842ae | npc.garment | tired | wasm en-us+f4 p59 s169 | 4.47 |
| afcb48dae92cfc2b | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.58 |
| b07f967729904762 | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.22 |
| b5ee4670d407b925 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.74 |
| bc0c5bc757a53610 | barks.7-7072186f | npc.garment | low | wasm en-us+f4 p59 s169 | 4.60 |
| be04fcf4b7d21381 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.63 |
| c70e5ba5bba0bd04 | barks.6-422842ae | npc.garment | hurt | wasm en-us+f4 p59 s169 ~sad | 2.89 |
| c74e56da847a8ab9 | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 3.35 |
| c835102132729504 | barks.6-422842ae | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.78 |
| cde4d11460b69be3 | barks.6-422842ae | npc.garment | scared | wasm en-us+f4 p59 s169 ~panicked | 3.38 |
| d4b1b986dd32eefd | barks.7-7072186f | npc.garment | angry | wasm en-us+f4 p59 s169 | 3.90 |
| d9b9d0e886b57d3f | barks.6-422842ae | npc.garment | wry | wasm en-us+f4 p59 s169 | 2.65 |
| da207c02b233677f | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.07 |
| db3c6186823989a5 | barks.6-422842ae | npc.garment | startled | wasm en-us+f4 p59 s169 | 2.78 |
| dba1f938a837aceb | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.76 |
| dc3193a153c94c80 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 2.95 |
| de0705f33f046e6e | barks.7-7072186f | npc.garment | proud | wasm en-us+f4 p59 s169 | 3.87 |
| e34b31d4fca9d63b | barks.6-422842ae | npc.garment | worried | wasm en-us+f4 p59 s169 | 3.22 |
| e39cd729199c83bc | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.87 |
| e3d4069fb055e494 | barks.7-7072186f | npc.garment | scared | wasm en-us+f4 p59 s169 ~panicked | 2.75 |
| e639e3cac1adf985 | barks.6-422842ae | npc.garment | dry | wasm en-us+f4 p59 s169 | 3.27 |
| ea6c3b090b5b17d0 | barks.7-7072186f | npc.garment | urgent | wasm en-us+f4 p59 s169 | 3.05 |
| ed12530d6879b98c | barks.7-7072186f | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 2.36 |
| ed25862e10d560ef | barks.7-7072186f | npc.garment | proud | wasm en-us+f4 p59 s169 | 4.15 |
| edcf35d037a7247f | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.75 |
| ee9eb91056ca6ee7 | barks.7-7072186f | npc.garment | tired | wasm en-us+f4 p59 s169 | 3.83 |
| ef98f14d860c1cd2 | barks.7-7072186f | npc.garment | whispering | wasm en-us+f4 p59 s169 | 2.08 |
| efca921297efe59f | barks.7-7072186f | npc.garment | weary | wasm en-us+f4 p59 s169 | 3.48 |
| f10b2b4ecb3ae29f | barks.6-422842ae | npc.garment | angry | wasm en-us+f4 p59 s169 | 2.20 |
| f1a376a2d56ec9d1 | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 3.99 |
| f1b3ff4537c860e0 | barks.6-422842ae | npc.garment | furious | wasm en-us+f4 p59 s169 ~angry | 3.20 |
| f24771a1cc17d5da | barks.6-422842ae | npc.garment | dry | wasm en-us+f4 p59 s169 | 2.01 |
| f2f8e8ddb9fdd88c | barks.6-422842ae | npc.garment | dry | wasm en-us+f4 p59 s169 | 3.88 |
| f5118f5e481ec883 | barks.6-422842ae | npc.garment | alarmed | wasm en-us+f4 p59 s169 | 2.66 |
| f5a26ea30c947e04 | barks.6-422842ae | npc.garment | weary | wasm en-us+f4 p59 s169 | 4.43 |
| f61987616cc03cb8 | barks.6-422842ae | npc.garment | annoyed | wasm en-us+f4 p59 s169 | 3.51 |
| f94eb273a3cebe0e | barks.7-7072186f | npc.garment | angry | wasm en-us+f4 p59 s169 | 1.60 |
| f9a186d86741ec65 | barks.7-7072186f | npc.garment | low | wasm en-us+f4 p59 s169 | 4.80 |
| f9a54207bc101898 | barks.7-7072186f | npc.garment | contemptuous | wasm en-us+f4 p59 s169 ~cold | 3.01 |
| feffa4adec9035ae | barks.7-7072186f | npc.garment | wry | wasm en-us+f4 p59 s169 | 4.11 |
| 793a4dac12a3f359 | scenes.2-2104109d | npc.gc_commuter | weary | wasm en-us+m4 p36 s162 | 5.51 |
| cd30385abcf7f02b | scenes.2-2104109d | npc.gc_commuter | dry | wasm en-us+klatt p36 s162 | 2.95 |
| 0cc03c80edd41241 | barks.7-7072186f | npc.grand_central | annoyed | wasm en-us+klatt5 p53 s166 | 3.19 |
| 112749bea4c4694f | barks.7-7072186f | npc.grand_central | dry | wasm en-us+klatt5 p53 s166 | 4.63 |
| 140bfdc7777ad674 | barks.7-7072186f | npc.grand_central | cheerful | wasm en-us+klatt5 p53 s166 | 3.29 |
| 2b3cf904f4ef2765 | barks.7-7072186f | npc.grand_central | precise | wasm en-us+klatt5 p53 s166 ~crisp | 3.73 |
| 41fce30f706e4f74 | barks.7-7072186f | npc.grand_central | hurried | wasm en-us+klatt5 p53 s166 ~urgent | 3.12 |
| 5833ec9da2ff3b70 | barks.7-7072186f | npc.grand_central | precise | wasm en-us+klatt5 p53 s166 ~crisp | 3.49 |
| 6c56585604e1bae9 | barks.7-7072186f | npc.grand_central | wry | wasm en-us+klatt5 p53 s166 | 4.30 |
| 991eca531c1a37e0 | barks.7-7072186f | npc.grand_central | amused | wasm en-us+klatt5 p53 s166 ~friendly | 3.54 |
| b75f4fdb87819582 | barks.7-7072186f | npc.grand_central | patient | wasm en-us+klatt5 p53 s166 ~soft | 4.30 |
| bcb4deb5e1d42480 | barks.7-7072186f | npc.grand_central | gloomy | wasm en-us+klatt5 p53 s166 ~sad | 3.50 |
| be342ffefcaa66cb | barks.7-7072186f | npc.grand_central | awed | wasm en-us+klatt5 p53 s166 ~worried | 4.02 |
| cc5f576a7bf2afbb | barks.7-7072186f | npc.grand_central | hurried | wasm en-us+m1 p36 s162 ~urgent | 3.12 |
| d093343544acb044 | barks.7-7072186f | npc.grand_central | easy | wasm en-us+klatt5 p53 s166 | 4.14 |
| d3d19bf9a5f10148 | barks.7-7072186f | npc.grand_central | tired | wasm en-us+klatt5 p53 s166 | 4.09 |
| e04130afa1dda9b6 | barks.7-7072186f | npc.grand_central | warning | wasm en-us+klatt5 p53 s166 ~urgent | 3.15 |
| e556341aaec7332f | barks.7-7072186f | npc.grand_central | wry | wasm en-us+klatt5 p53 s166 | 4.59 |
| fc8b5e67afd52132 | barks.7-7072186f | npc.grand_central | wry | wasm en-us+klatt5 p53 s166 | 2.92 |
| 0170ed082848f4b7 | barks.8-290940f8 | npc.hells_kitchen | proud | wasm en-us+klatt6 p39 s159 | 5.63 |
| 07f4a166f58e8025 | barks.7-7072186f | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 3.42 |
| 08ad0ebbef476d3a | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 2.92 |
| 0c02f5a6f65b993d | barks.8-290940f8 | npc.hells_kitchen | cold | wasm en-us+klatt6 p39 s159 | 3.96 |
| 0c7c4506c2c1fb77 | barks.8-290940f8 | npc.hells_kitchen | wary | wasm en-us+klatt6 p39 s159 ~worried | 3.92 |
| 0e99bdfcd337d3e3 | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 1.66 |
| 0ef8614214718ea7 | barks.7-7072186f | npc.hells_kitchen | softening | wasm en-us+klatt6 p39 s159 ~soft | 4.27 |
| 0f687872bd780c41 | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 4.95 |
| 0fb2fdf1a8fe6f9a | barks.7-7072186f | npc.hells_kitchen | grudging | wasm en-us+klatt6 p39 s159 ~dry | 2.86 |
| 0fe300cbeaedfefe | barks.8-290940f8 | npc.hells_kitchen | easy | wasm en-us+klatt6 p39 s159 | 4.47 |
| 11159816f4c50b19 | barks.7-7072186f | npc.hells_kitchen | hushed | wasm en-us+klatt6 p39 s159 | 3.05 |
| 1533f51930d81898 | barks.7-7072186f | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 2.83 |
| 184b7ea5525983b4 | barks.8-290940f8 | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 3.53 |
| 1907e8a7b91a48fa | barks.8-290940f8 | npc.hells_kitchen | warm | wasm en-us+klatt6 p39 s159 | 4.19 |
| 1ac0a6234d7204ac | barks.8-290940f8 | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 3.95 |
| 1c6fb383372eb47e | barks.8-290940f8 | npc.hells_kitchen | suspicious | wasm en-us+klatt6 p39 s159 ~worried | 2.23 |
| 1fbef68193553faa | barks.7-7072186f | npc.hells_kitchen | hurt | wasm en-us+klatt6 p39 s159 ~sad | 4.40 |
| 218c12498962fb8a | barks.7-7072186f | npc.hells_kitchen | furious | wasm en-us+klatt6 p39 s159 ~angry | 3.23 |
| 22cc9c10d2109445 | barks.7-7072186f | npc.hells_kitchen | wary | wasm en-us+klatt6 p39 s159 ~worried | 2.70 |
| 230cba643ff6bb81 | barks.8-290940f8 | npc.hells_kitchen | scared | wasm en-us+klatt6 p39 s159 ~panicked | 2.75 |
| 2a1f705153a992e2 | barks.8-290940f8 | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 3.33 |
| 2a7065e847652d35 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.42 |
| 2a75545f66a53642 | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 3.51 |
| 32dd31a77eb692e6 | barks.7-7072186f | npc.hells_kitchen | hurt | wasm en-us+klatt6 p39 s159 ~sad | 4.27 |
| 35114a3bb4852f28 | barks.8-290940f8 | npc.hells_kitchen | low | wasm en-us+klatt6 p39 s159 | 4.78 |
| 3b9c80f2df7dd1fd | barks.8-290940f8 | npc.hells_kitchen | low | wasm en-us+klatt6 p39 s159 | 6.58 |
| 3da8a6b9e096173e | barks.8-290940f8 | npc.hells_kitchen | contemptuous | wasm en-us+klatt6 p39 s159 ~cold | 3.03 |
| 40f21e5ed4b8c757 | barks.7-7072186f | npc.hells_kitchen | hard | wasm en-us+klatt6 p39 s159 ~cold | 3.98 |
| 43356e12e70cc5f5 | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 4.41 |
| 441ffd95e7370108 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.46 |
| 4c3d4624bdc1b997 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.74 |
| 4d5929243cd45fef | barks.7-7072186f | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 4.30 |
| 4f2310a8c926a9eb | barks.8-290940f8 | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 3.21 |
| 532b40264093b407 | barks.7-7072186f | npc.hells_kitchen | warm | wasm en-us+klatt6 p39 s159 | 5.31 |
| 59cf45bbe110b9c4 | barks.8-290940f8 | npc.hells_kitchen | whispering | wasm en-us+klatt6 p39 s159 | 2.72 |
| 59e8e131d9500490 | barks.8-290940f8 | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 3.75 |
| 5f059b7dd90582ac | barks.8-290940f8 | npc.hells_kitchen | excited | wasm en-us+klatt6 p39 s159 ~urgent | 2.89 |
| 63cc329f69972b10 | barks.7-7072186f | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 3.69 |
| 66dd227f3e7f0cc0 | barks.7-7072186f | npc.hells_kitchen | warm | wasm en-us+klatt6 p39 s159 +es runs | 4.91 |
| 680364857865d2a0 | barks.7-7072186f | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 3.77 |
| 6c77125ae3f828d3 | barks.7-7072186f | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 3.84 |
| 6e312075c5f7f71a | barks.7-7072186f | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 3.01 |
| 6eb8f062a94845fb | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.06 |
| 70d8d2aea885b4a3 | barks.7-7072186f | npc.hells_kitchen | wary | wasm en-us+klatt6 p39 s159 ~worried | 4.46 |
| 7297354077684fbb | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.71 |
| 77f669357531d54e | barks.8-290940f8 | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 2.31 |
| 7903b4257d817b58 | barks.8-290940f8 | npc.hells_kitchen | low | wasm en-us+klatt6 p39 s159 | 3.56 |
| 7f97f2980f8cc3eb | barks.8-290940f8 | npc.hells_kitchen | excited | wasm en-us+klatt6 p39 s159 ~urgent | 2.50 |
| 8c6c3238d52306af | barks.7-7072186f | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.55 |
| 906a2d742d592a51 | barks.7-7072186f | npc.hells_kitchen | angry | wasm en-us+klatt6 p39 s159 | 2.37 |
| 92e87c1ba9739928 | barks.8-290940f8 | npc.hells_kitchen | angry | wasm en-us+klatt6 p39 s159 | 3.52 |
| 94bbd5cfb34f0d66 | barks.7-7072186f | npc.hells_kitchen | scared | wasm en-us+klatt6 p39 s159 ~panicked | 3.35 |
| 950010e97353a9e2 | barks.8-290940f8 | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 3.72 |
| 9592cbb4619b7209 | barks.7-7072186f | npc.hells_kitchen | provoking | wasm en-us+klatt6 p39 s159 ~angry | 3.06 |
| 9a850c7fd9c2a074 | barks.8-290940f8 | npc.hells_kitchen | tired | wasm en-us+klatt6 p39 s159 | 5.30 |
| 9e430105a3807dec | barks.7-7072186f | npc.hells_kitchen | furious | wasm en-us+klatt6 p39 s159 ~angry | 2.06 |
| 9e68a404cce9fe93 | barks.7-7072186f | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.88 |
| a1858848c980c8cf | barks.8-290940f8 | npc.hells_kitchen | scared | wasm en-us+klatt6 p39 s159 ~panicked | 2.36 |
| a1f159fd4ec0e9b0 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.19 |
| a377faf7cf02368e | barks.7-7072186f | npc.hells_kitchen | low | wasm en-us+klatt6 p39 s159 | 3.96 |
| a410f6bf2cc0de9a | barks.7-7072186f | npc.hells_kitchen | friendly | wasm en-us+klatt6 p39 s159 | 4.66 |
| a6b10d41cf707e6c | barks.7-7072186f | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 1.77 |
| a76b9ac2e0c2d09d | barks.7-7072186f | npc.hells_kitchen | scared | wasm en-us+klatt6 p39 s159 ~panicked | 3.71 |
| aa2fba9e81c7521b | barks.7-7072186f | npc.hells_kitchen | approving | wasm en-us+klatt6 p39 s159 | 2.93 |
| aa759a7127366d4e | barks.8-290940f8 | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 4.25 |
| abd183b136735426 | barks.7-7072186f | npc.hells_kitchen | tired | wasm en-us+klatt6 p39 s159 | 4.41 |
| aeacd2416ade2a2a | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.88 |
| b017ca4e632d0269 | barks.7-7072186f | npc.hells_kitchen | friendly | wasm en-us+klatt6 p39 s159 | 3.85 |
| b0cebc1729c60560 | barks.7-7072186f | npc.hells_kitchen | tense | wasm en-us+klatt6 p39 s159 ~worried | 2.91 |
| b2c917ef3de075fa | barks.7-7072186f | npc.hells_kitchen | startled | wasm en-us+klatt6 p39 s159 | 1.99 |
| b2f313b8846efaf7 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.22 |
| b3aa3625e216d874 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.67 |
| b54c3ecce27dd78f | barks.7-7072186f | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.82 |
| b96b361f456d5f06 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.86 |
| bce848ae163c370d | barks.7-7072186f | npc.hells_kitchen | angry | wasm en-us+klatt6 p39 s159 | 2.23 |
| bd1ed6674e0483b6 | barks.7-7072186f | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 2.58 |
| bfc59e12d8e6d989 | barks.8-290940f8 | npc.hells_kitchen | cold | wasm en-us+klatt6 p39 s159 | 3.54 |
| c3a452694d377a0c | barks.8-290940f8 | npc.hells_kitchen | angry | wasm en-us+klatt6 p39 s159 | 3.67 |
| c440970ff63cb4f4 | barks.7-7072186f | npc.hells_kitchen | hard | wasm en-us+klatt6 p39 s159 ~cold | 3.20 |
| c5ed2cfc134619ab | barks.8-290940f8 | npc.hells_kitchen | gruff | wasm en-us+klatt6 p39 s159 | 3.01 |
| c6de70525d2e6915 | barks.8-290940f8 | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 3.42 |
| ca3e284e1bd4bee1 | barks.8-290940f8 | npc.hells_kitchen | flat | wasm en-us+klatt6 p39 s159 | 4.45 |
| cada85f086afee73 | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 2.89 |
| cb39d4fd527dfa10 | barks.7-7072186f | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 2.25 |
| cf1858c0febc0397 | barks.8-290940f8 | npc.hells_kitchen | scared | wasm en-us+klatt6 p39 s159 ~panicked | 2.07 |
| d900c95e2fb1c899 | barks.7-7072186f | npc.hells_kitchen | wary | wasm en-us+klatt6 p39 s159 ~worried | 3.01 |
| db6c564931a13e42 | barks.8-290940f8 | npc.hells_kitchen | cheerful | wasm en-us+klatt6 p39 s159 | 2.55 |
| dc4d0f5d1bb55f70 | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 4.06 |
| de3338eaf79cec71 | barks.8-290940f8 | npc.hells_kitchen | excited | wasm en-us+klatt6 p39 s159 ~urgent | 2.88 |
| de96159c48c8d675 | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.83 |
| e3e2034a9e24524f | barks.8-290940f8 | npc.hells_kitchen | furious | wasm en-us+klatt6 p39 s159 ~angry | 2.57 |
| e489a7d8183eb02f | barks.7-7072186f | npc.hells_kitchen | dry | wasm en-us+klatt6 p39 s159 | 4.10 |
| e74e9bb1a99eb056 | barks.7-7072186f | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.52 |
| eae01000c17e8289 | barks.8-290940f8 | npc.hells_kitchen | warm | wasm en-us+klatt6 p39 s159 | 4.99 |
| eeae22004a926b99 | barks.7-7072186f | npc.hells_kitchen | gruff | wasm en-us+klatt6 p39 s159 | 3.34 |
| ef0fa36094d6d4db | barks.7-7072186f | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.15 |
| ef3369c5f708bcda | barks.7-7072186f | npc.hells_kitchen | angry | wasm en-us+klatt6 p39 s159 | 3.82 |
| f543cdaa0f49cd0f | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 4.85 |
| f960c86d3a1928c6 | barks.8-290940f8 | npc.hells_kitchen | tired | wasm en-us+klatt6 p39 s159 | 4.38 |
| fa6f21333f5247fc | barks.8-290940f8 | npc.hells_kitchen | wry | wasm en-us+klatt6 p39 s159 | 3.59 |
| fb87c3d504b4a994 | barks.7-7072186f | npc.hells_kitchen | gruff | wasm en-us+klatt6 p39 s159 | 3.25 |
| fdd4be396c150e06 | barks.8-290940f8 | npc.hells_kitchen | alarmed | wasm en-us+klatt6 p39 s159 | 2.87 |
| fe3d3004d69a36bd | barks.7-7072186f | npc.hells_kitchen | annoyed | wasm en-us+klatt6 p39 s159 | 2.68 |
| fff5299bdaa52368 | barks.8-290940f8 | npc.hells_kitchen | sly | wasm en-us+klatt6 p39 s159 ~quiet | 6.14 |
| 1f618c8c1930ad57 | misc.1-d84ec30a | npc.hired_firebug | flat | wasm en-us+klatt6 p59 s170 | 2.55 |
| 5da692063a683bd7 | misc.1-d84ec30a | npc.hired_firebug | winded | wasm en-us+klatt6 p59 s170 ~urgent | 1.40 |
| 893fea8c9e33138b | scenes.2-2104109d | npc.hk_market | dry | wasm en-us+klatt2 p56 s153 | 3.60 |
| c318728276370a21 | scenes.2-2104109d | npc.hk_market | firm | wasm en-us+klatt2 p56 s153 ~serious | 3.07 |
| 69f2be16d4aadb77 | scenes.2-2104109d | npc.hk_tenant | angry | wasm en-us+m1 p33 s158 | 4.21 |
| 2570f079f8f38b1c | misc.1-d84ec30a | npc.holiday_stroller | triumphant | wasm en-us+m3 p42 s171 ~cheerful | 2.10 |
| 42301fbd115e6fa6 | scenes.5-fb9c26c1 | npc.holiday_stroller | drunk | wasm en-us+m3 p42 s171 ~weary | 3.56 |
| 5c6921f473abef49 | scenes.1-b22ba48f | npc.holiday_stroller | peaceful | wasm en-us+klatt4 p50 s146 | 3.79 |
| 60ff24873ccf3634 | scenes.1-b22ba48f | npc.holiday_stroller | content | wasm en-us+m7 p27 s146 | 3.09 |
| 647bbfadb0a3779a | scenes.2-2104109d | npc.holiday_stroller | amused | wasm en-us+m7 p35 s161 ~friendly | 1.61 |
| 887006edc821643a | scenes.2-2104109d | npc.holiday_stroller | warm | wasm en-us+klatt4 p58 s160 | 4.45 |
| c77322ba77634bcd | misc.3-3eb9ea71 | npc.holiday_stroller | neutral | wasm en-us+klatt p42 s170 | 3.61 |
| cd18169e8e2c5a77 | scenes.5-fb9c26c1 | npc.holiday_stroller | drunk | wasm en-us+f5 p66 s171 ~weary | 5.74 |
| 00e1f1203523dc65 | scenes.7-6036dec4 | npc.hotel_bar_regular | rueful | wasm en-us+f4 p62 s166 ~sad | 3.67 |
| 0d59dfa534e88324 | scenes.7-6036dec4 | npc.hotel_bar_regular | cagey | wasm en-us+m4 p38 s166 ~quiet | 6.56 |
| 0e51dcfb757fe534 | scenes.3-73b7f21e | npc.hotel_bar_regular | weary | wasm en-us+m2 p39 s167 | 4.89 |
| 16d32e6fd6b0c90c | scenes.5-fb9c26c1 | npc.hotel_bar_regular | low | wasm en-us+f3 p63 s166 | 3.67 |
| 43eb5faed427b2a3 | scenes.6-3923a7e7 | npc.hotel_bar_regular | chatty | wasm en-us+f3 p63 s166 ~friendly | 5.64 |
| 48c9db07a0097e2a | scenes.2-2104109d | npc.hotel_bar_regular | dry | wasm en-us+m1 p31 s152 | 3.43 |
| 4ad2477c3ed3ff0f | scenes.4-096642da | npc.hotel_bar_regular | dry | wasm en-us+klatt4 p55 s152 | 3.42 |
| 51d974020d46a22f | scenes.3-73b7f21e | npc.hotel_bar_regular | sheepish | wasm en-us+m2 p39 s167 ~dry | 4.84 |
| 64bf6b902406b321 | scenes.3-73b7f21e | npc.hotel_bar_regular | thoughtful | wasm en-us+m1 p31 s152 | 4.01 |
| 6b2c4513dfee0178 | scenes.7-6036dec4 | npc.hotel_bar_regular | outraged | wasm en-us+m2 p39 s166 ~angry | 4.80 |
| 7d1bbefbd1a46e82 | scenes.4-096642da | npc.hotel_bar_regular | content | wasm en-us+m1 p31 s152 | 2.72 |
| 7d59762c146d0a97 | misc.1-d84ec30a | npc.hotel_bar_regular | outraged | wasm en-us+f3 p63 s166 ~angry | 3.62 |
| 823445c93875e624 | scenes.6-3923a7e7 | npc.hotel_bar_regular | low | wasm en-us+f4 p62 s166 | 6.82 |
| 88ac8a42a48c00ed | scenes.3-73b7f21e | npc.hotel_bar_regular | wry | wasm en-us+klatt4 p63 s166 | 4.26 |
| 8bf190122f1589d5 | scenes.4-096642da | npc.hotel_bar_regular | annoyed | wasm en-us+f1 p55 s152 | 2.29 |
| b5d2470fb3377380 | scenes.7-6036dec4 | npc.hotel_bar_regular | delighted | wasm en-us+f4 p62 s166 ~cheerful | 5.58 |
| b6dde4ff0c36b0cc | scenes.4-096642da | npc.hotel_bar_regular | dry | wasm en-us+m2 p31 s152 | 1.60 |
| e2613f6af3d5a129 | scenes.2-2104109d | npc.hotel_bar_regular | wry | wasm en-us+m2 p31 s152 | 5.96 |
| 1ddd268561422a92 | scenes.4-096642da | npc.hotel_bellhop | wistful | wasm en-us+m4 p39 s166 ~sad | 3.57 |
| 322fa5411806d5da | scenes.1-b22ba48f | npc.hotel_bellhop | discreet | wasm en-us+m4 p31 s152 | 2.74 |
| 3892249920b1068a | scenes.3-73b7f21e | npc.hotel_bellhop | wise | wasm en-us+f5 p55 s152 ~warm | 4.01 |
| 4732bb402fd1c34b | misc.1-d84ec30a | npc.hotel_bellhop | smug | wasm en-us+m4 p43 s172 | 3.09 |
| 5cca31dd07a9fe2e | scenes.1-b22ba48f | npc.hotel_bellhop | discreet | wasm en-us+m4 p31 s152 | 6.39 |
| 5ea114477958262c | scenes.4-096642da | npc.hotel_bellhop | annoyed | wasm en-us+m4 p39 s166 | 1.53 |
| 672549ec6405b909 | scenes.7-6036dec4 | npc.hotel_bellhop | frantic | wasm en-us+m4 p43 s172 ~panicked | 4.30 |
| 6dbae8d85243fdd1 | scenes.3-73b7f21e | npc.hotel_bellhop | amused | wasm en-us+m4 p43 s173 ~friendly | 4.21 |
| 741562667ad95a4d | scenes.1-b22ba48f | npc.hotel_bellhop | low | wasm en-us+klatt p39 s166 | 0.83 |
| bd8efdde3f54a0cb | scenes.4-096642da | npc.hotel_bellhop | curious | wasm en-us+klatt p39 s166 ~friendly | 1.15 |
| d97b00bfce2e1e96 | scenes.4-096642da | npc.hotel_bellhop | caught | wasm en-us+m4 p43 s172 ~worried | 5.59 |
| 1714fd06aa1d234d | scenes.4-096642da | npc.importer | relieved | wasm en-us+f1 p64 s165 ~warm | 6.29 |
| 259bee3dd411f0f0 | scenes.4-096642da | npc.importer | frantic | wasm en-us+f1 p64 s165 ~panicked | 3.77 |
| 52ab9aac9840ce4d | scenes.4-096642da | npc.importer | frantic | wasm en-us+f1 p64 s165 ~panicked | 3.96 |
| 5433ed935b87af30 | scenes.4-096642da | npc.importer | low | wasm en-us+klatt2 p67 s172 | 3.74 |
| 6d09a937f8ec87a8 | scenes.4-096642da | npc.importer | amused | wasm en-us+f5 p67 s171 ~friendly | 1.50 |
| b1bac8203e90a1b1 | scenes.4-096642da | npc.importer | dry | wasm en-us+klatt2 p67 s172 | 2.70 |
| bb2ca0315934a3de | scenes.4-096642da | npc.importer | dry | wasm en-us+klatt2 p67 s172 | 4.70 |
| bd6c2e5f4a8ba9bc | scenes.0-d32e4d77 | npc.kafeneio_widow | proud | wasm en-us+f5 p64 s168 | 4.88 |
| d83f762a6e6c74e1 | scenes.0-d32e4d77 | npc.kafeneio_widow | dry | wasm en-us+f5 p64 s168 +respell1 | 3.45 |
| 4696d94cb4e1c14b | misc.1-d84ec30a | npc.kallis_driver | flat | wasm en-us+klatt6 p68 s174 | 2.59 |
| 05e63fddaeb52ce8 | scenes.4-096642da | npc.laundry_customer | pleading | wasm en-us+m1 p34 s160 ~worried | 4.95 |
| 224c91278923de7e | scenes.4-096642da | npc.laundry_customer | aggrieved | wasm en-us+m1 p34 s160 ~annoyed | 4.63 |
| 24dc1c4e7db6aa5d | scenes.4-096642da | npc.laundry_customer | touched | wasm en-us+m1 p34 s160 | 4.22 |
| 3f7632123be72f6b | scenes.4-096642da | npc.laundry_customer | proud | wasm en-us+m1 p34 s160 | 4.02 |
| a3b3aaff64655a0c | scenes.2-2104109d | npc.laundry_customer | annoyed | wasm en-us+f2 p64 s169 | 3.54 |
| b856d21e4decfa5d | scenes.2-2104109d | npc.laundry_customer | helpful | wasm en-us+f3 p64 s169 ~friendly | 2.96 |
| 3adbc34c455a799b | scenes.4-096642da | npc.laundry_swapper | amused | wasm en-us+f2 p62 s167 ~friendly | 4.58 |
| 4f4a747019ac978f | scenes.4-096642da | npc.laundry_swapper | amused | wasm en-us+f2 p62 s167 ~friendly | 4.42 |
| 363649e1477830ca | scenes.3-73b7f21e | npc.librarian | pleading | wasm en-us+klatt4 p64 s167 ~worried | 4.01 |
| 739c1996f4044657 | scenes.3-73b7f21e | npc.librarian | relieved | wasm en-us+klatt4 p64 s167 ~warm | 5.10 |
| 97975319968e8868 | scenes.3-73b7f21e | npc.librarian | aghast | wasm en-us+klatt4 p64 s167 ~worried | 5.48 |
| a7fc4bfbd93dabe4 | misc.1-d84ec30a | npc.librarian | mortified | wasm en-us+klatt4 p64 s167 | 3.29 |
| 6707898c5362f293 | misc.0-e38f8267 | npc.lisle_driver | flat | wasm en-us+m6 p42 s170 | 3.63 |
| 8cf494cc66a40207 | misc.1-d84ec30a | npc.lisle_driver | cold | wasm en-us+m6 p42 s170 | 2.52 |
| 8fa7b167b860b308 | misc.0-e38f8267 | npc.lisle_driver | cold | wasm en-us+m6 p42 s170 | 2.88 |
| d744a31dd6e82efa | misc.2-01910257 | npc.lisle_driver | cold | wasm en-us+m6 p42 s170 | 1.84 |
| 017ccdef45f83cd6 | tails.0-87e48ebf | npc.lonnie_crew | nervous | wasm en-us+m5 p63 s172 ~worried | 3.49 |
| 0ebe35bc413b513f | misc.1-d84ec30a | npc.lonnie_crew | flat | wasm en-us+m5 p63 s172 | 1.40 |
| 5d816a65c56a6234 | misc.2-01910257 | npc.lonnie_crew | bored | wasm en-us+m5 p63 s172 ~weary | 2.70 |
| 8055287614b2b6f1 | misc.2-01910257 | npc.lonnie_crew | amused | wasm en-us+m5 p63 s172 ~friendly | 2.07 |
| 98022b262dc19b0d | misc.2-01910257 | npc.lonnie_crew | smug | wasm en-us+m5 p63 s172 | 3.03 |
| 9bd72ebd3fca207a | misc.1-d84ec30a | npc.lonnie_crew | amused | wasm en-us+m5 p63 s172 ~friendly | 2.89 |
| ba7a56449c0b3929 | misc.1-d84ec30a | npc.lonnie_crew | winded | wasm en-us+m5 p63 s172 ~urgent | 1.85 |
| ec732cbb79971302 | misc.2-01910257 | npc.lonnie_crew | amused | wasm en-us+m5 p63 s172 ~friendly | 1.95 |
| 05ea48aaab9714db | scenes.1-b22ba48f | npc.lunch_counter_regular | plain | wasm en-us+m3 p32 s153 | 2.22 |
| 3bab4a51f62ae1d6 | scenes.1-b22ba48f | npc.lunch_counter_regular | dry | wasm en-us+klatt3 p32 s153 | 2.78 |
| 95fed7cfeb5c41fe | scenes.1-b22ba48f | npc.lunch_counter_regular | plain | wasm en-us+m3 p32 s153 | 2.36 |
| c6484f47ac65a226 | scenes.1-b22ba48f | npc.lunch_counter_regular | plain | wasm en-us+m3 p32 s153 | 2.23 |
| fcd0922425ce244f | scenes.1-b22ba48f | npc.lunch_counter_regular | grumbling | wasm en-us+m3 p32 s153 ~annoyed | 5.12 |
| 013bf2d29c76ba87 | barks.8-290940f8 | npc.marcher | friendly | wasm en-us+m3 p38 s165 | 2.87 |
| 230db1a4115ae427 | barks.8-290940f8 | npc.marcher | softening | wasm en-us+m3 p38 s165 ~soft | 2.84 |
| 2c448e3271b992dd | barks.8-290940f8 | npc.marcher | proud | wasm en-us+f1 p61 s164 | 3.34 |
| 2f6160994f7af400 | barks.8-290940f8 | npc.marcher | friendly | wasm en-us+f1 p61 s164 | 2.89 |
| 449f45a3ccd54864 | barks.8-290940f8 | npc.marcher | warm | wasm en-us+klatt4 p62 s165 | 3.45 |
| 5d27bac0b3336eb1 | barks.8-290940f8 | npc.marcher | low | wasm en-us+klatt4 p62 s165 | 4.36 |
| 620de95e7cf6cd09 | barks.8-290940f8 | npc.marcher | contemptuous | wasm en-us+f3 p62 s165 ~cold | 2.56 |
| 6a766046fbde2331 | barks.8-290940f8 | npc.marcher | cold | wasm en-us+f1 p61 s164 | 2.83 |
| 7c9d5df954536134 | barks.8-290940f8 | npc.marcher | warm | wasm en-us+f3 p62 s165 | 4.41 |
| 8045cda3cbb67768 | barks.8-290940f8 | npc.marcher | wry | wasm en-us+m3 p38 s165 | 3.02 |
| 87f35226f7e9b869 | barks.8-290940f8 | npc.marcher | provoking | wasm en-us+m1 p37 s164 ~angry | 2.43 |
| 9194e14064e0b521 | barks.8-290940f8 | npc.marcher | warm | wasm en-us+m6 p37 s164 | 3.49 |
| a228d692d4479d0d | barks.8-290940f8 | npc.marcher | grudging | wasm en-us+m1 p37 s164 ~dry | 2.82 |
| ae0d5486e3be5bab | barks.8-290940f8 | npc.marcher | furious | wasm en-us+m3 p38 s165 ~angry | 2.42 |
| b8db828b28c64672 | barks.8-290940f8 | npc.marcher | proud | wasm en-us+m6 p37 s164 | 2.00 |
| bb09219733357a2e | barks.8-290940f8 | npc.marcher | warm | wasm en-us+f1 p61 s164 | 2.04 |
| c71865fc1e33dcbf | barks.8-290940f8 | npc.marcher | annoyed | wasm en-us+klatt4 p62 s165 | 2.76 |
| d551a23d5a12afc0 | mission.7-6aa4adab | npc.marcher | proud | wasm en-us+m6 p37 s164 | 2.19 |
| e6d4df312a3e91a4 | barks.8-290940f8 | npc.marcher | defiant | wasm en-us+f1 p61 s164 ~annoyed | 2.76 |
| fa18f9af98c436b6 | barks.8-290940f8 | npc.marcher | scared | wasm en-us+m6 p37 s164 ~panicked | 3.32 |
| 29c2fe66baf4a6b7 | barks.8-290940f8 | npc.marjorie_cover | dry | wasm en-us+f5 p57 s169 | 3.71 |
| 689a8360bda696a9 | barks.8-290940f8 | npc.marjorie_cover | brisk | wasm en-us+f5 p57 s169 | 3.52 |
| 6ce0aee1100458ac | barks.8-290940f8 | npc.marjorie_cover | low | wasm en-us+f5 p57 s169 | 4.28 |
| d59b703bc109e5da | barks.8-290940f8 | npc.marjorie_cover | brisk | wasm en-us+f5 p57 s169 | 4.93 |
| 89825374d0f9620f | scenes.3-73b7f21e | npc.milliner | relieved | wasm en-us+f5 p54 s151 ~warm | 6.17 |
| 8c0b2bc09fe9672b | scenes.3-73b7f21e | npc.milliner | shrieking | wasm en-us+f5 p54 s151 ~panicked | 4.37 |
| 04486c3bc6717640 | scenes.4-096642da | npc.mug_victim | shaken | wasm en-us+klatt p42 s171 ~worried | 3.20 |
| 0d768195a2b150a0 | misc.1-d84ec30a | npc.mug_victim | pleading | wasm en-us+klatt p42 s171 ~worried | 2.89 |
| 550c2a423ec11799 | scenes.4-096642da | npc.mug_victim | shaken | wasm en-us+klatt p42 s171 ~worried | 5.19 |
| 5703c3d73e1f2696 | misc.3-3eb9ea71 | npc.mug_victim | neutral | wasm en-us+klatt p42 s171 | 2.87 |
| b6b21dbc8e2c2f2d | misc.3-3eb9ea71 | npc.mug_victim | neutral | wasm en-us+klatt p42 s171 | 2.85 |
| 06ff6a94d09d0bcb | misc.1-d84ec30a | npc.mugger | flat | wasm en-us+f2 p46 s168 | 1.95 |
| 2011a7835d8d8f28 | misc.3-3eb9ea71 | npc.mugger | neutral | wasm en-us+f2 p46 s168 | 3.91 |
| 001f24e46a15c735 | barks.9-8190f059 | npc.neighbor | wry | wasm en-us+f2 p65 s170 | 3.68 |
| 0a8c6a62f2a280c1 | barks.8-290940f8 | npc.neighbor | nervous | wasm en-us+m3 p47 s163 ~worried | 2.68 |
| 0b0ba1a407d29787 | barks.9-8190f059 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 3.04 |
| 0c55c5329ec85993 | barks.8-290940f8 | npc.neighbor | scared | wasm en-us+m3 p47 s163 ~panicked | 3.54 |
| 0c8c9ccd3dd77fd8 | barks.8-290940f8 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 3.85 |
| 0db30278f4a21f1b | barks.9-8190f059 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 3.64 |
| 0ea6507c0a4642f7 | barks.8-290940f8 | npc.neighbor | angry | wasm en-us+m3 p47 s163 | 1.19 |
| 10e611b0ac42c63f | barks.8-290940f8 | npc.neighbor | softening | wasm en-us+m3 p47 s163 ~soft | 5.65 |
| 12dee869d43d4ad2 | barks.8-290940f8 | npc.neighbor | scared | wasm en-us+m3 p47 s163 ~panicked | 2.53 |
| 21f7c029ac046d12 | barks.8-290940f8 | npc.neighbor | furious | wasm en-us+m3 p47 s163 ~angry | 3.46 |
| 2260f5b622e1c0bf | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 2.80 |
| 23f75941246dcf6c | barks.8-290940f8 | npc.neighbor | alarmed | wasm en-us+m3 p47 s163 | 2.46 |
| 25096c3477d07f6f | barks.8-290940f8 | npc.neighbor | tense | wasm en-us+m3 p47 s163 ~worried | 3.39 |
| 26877efd63fc2cb6 | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 2.10 |
| 26d6cf99f8badad0 | barks.8-290940f8 | npc.neighbor | sour | wasm en-us+m3 p47 s163 ~annoyed | 3.13 |
| 28f30d8bd5af72d8 | barks.9-8190f059 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 3.31 |
| 2b451efb41993d9a | barks.8-290940f8 | npc.neighbor | furious | wasm en-us+m3 p47 s163 ~angry | 3.41 |
| 2bc0282e2b895bd1 | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 2.83 |
| 2c506bcf420d3ac8 | barks.9-8190f059 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 4.69 |
| 2f21250a85ccbb0b | barks.8-290940f8 | npc.neighbor | friendly | wasm en-us+m3 p47 s163 | 4.13 |
| 2f96788e2120bb13 | barks.8-290940f8 | npc.neighbor | startled | wasm en-us+m3 p47 s163 | 1.89 |
| 3076419381069ca0 | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 2.22 |
| 32b87ba633e6cceb | barks.8-290940f8 | npc.neighbor | furious | wasm en-us+m3 p47 s163 ~angry | 2.07 |
| 36e1729c4c4bb933 | barks.8-290940f8 | npc.neighbor | startled | wasm en-us+m3 p47 s163 | 2.15 |
| 46b6ecf357c5e89e | barks.8-290940f8 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 2.67 |
| 4c3ddf67931c30b4 | barks.8-290940f8 | npc.neighbor | whispering | wasm en-us+m3 p47 s163 | 2.58 |
| 4cbdb9c9fb5eb030 | barks.9-8190f059 | npc.neighbor | worried | wasm en-us+m3 p47 s163 | 2.20 |
| 4d023dc51aacf9c2 | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 3.25 |
| 4dd82af27c4c01ed | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 2.59 |
| 521c6e4d47d3637e | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 +es runs | 2.50 |
| 5b56c0e0442021a3 | barks.8-290940f8 | npc.neighbor | scared | wasm en-us+m3 p47 s163 ~panicked | 2.63 |
| 5c4bdc5b20b57ab4 | barks.8-290940f8 | npc.neighbor | alarmed | wasm en-us+m3 p47 s163 +es runs | 2.52 |
| 5d7aeb8507ef6a64 | barks.8-290940f8 | npc.neighbor | hushed | wasm en-us+m3 p47 s163 | 2.37 |
| 636a37f0088775ef | barks.9-8190f059 | npc.neighbor | dry | wasm en-us+m3 p47 s163 | 2.59 |
| 65d916d63394a783 | barks.8-290940f8 | npc.neighbor | wry | wasm en-us+m3 p47 s163 +respell1 | 3.44 |
| 6660696d56e9325c | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 3.21 |
| 6f1adf4978c92756 | barks.9-8190f059 | npc.neighbor | friendly | wasm en-us+m3 p47 s163 | 3.22 |
| 71cedbfe8f75ad3d | barks.8-290940f8 | npc.neighbor | cold | wasm en-us+m3 p47 s163 | 3.56 |
| 74ab50434b3f308a | barks.9-8190f059 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 3.60 |
| 75135ada8bfed1c3 | barks.8-290940f8 | npc.neighbor | dry | wasm en-us+m3 p47 s163 | 3.38 |
| 758a83945d051d63 | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 3.84 |
| 768e16a08d852329 | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 2.54 |
| 7b8df0b57ba45472 | barks.8-290940f8 | npc.neighbor | scared | wasm en-us+m3 p47 s163 ~panicked | 1.90 |
| 7e426904d4e4ca77 | barks.8-290940f8 | npc.neighbor | provoking | wasm en-us+m3 p47 s163 ~angry | 2.74 |
| 8266bf9ce8112a65 | barks.8-290940f8 | npc.neighbor | annoyed | wasm en-us+m3 p47 s163 | 2.98 |
| 87a3409ddea4b724 | barks.9-8190f059 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 3.99 |
| 884c582fbf8556f4 | barks.9-8190f059 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 4.61 |
| 8c781a8f0aafacd6 | barks.8-290940f8 | npc.neighbor | alarmed | wasm en-us+m3 p47 s163 | 2.27 |
| 90cb5a43827d3dbe | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 +es runs | 3.56 |
| 92e28febc46cab7c | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 4.20 |
| 96d6696ce545d321 | barks.9-8190f059 | npc.neighbor | alarmed | wasm en-us+m3 p47 s163 +es runs | 2.60 |
| 97616f7f1d105408 | barks.8-290940f8 | npc.neighbor | friendly | wasm en-us+m3 p47 s163 +es runs | 1.65 |
| a31ac026166884db | barks.8-290940f8 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 4.04 |
| a378eccd00c2bcfa | barks.8-290940f8 | npc.neighbor | tired | wasm en-us+m3 p47 s163 +es runs | 3.35 |
| a495a8292e6b2734 | barks.9-8190f059 | npc.neighbor | contemptuous | wasm en-us+m3 p47 s163 ~cold | 2.78 |
| a5deccc2de719225 | barks.9-8190f059 | npc.neighbor | stern | wasm en-us+m3 p47 s163 ~cold | 3.08 |
| a9197be31a9fbfaa | barks.9-8190f059 | npc.neighbor | teasing | wasm en-us+m3 p47 s163 ~friendly | 3.14 |
| aad4c61fe95ab926 | barks.8-290940f8 | npc.neighbor | angry | wasm en-us+m3 p47 s163 | 1.04 |
| ab02053cc5f79717 | barks.9-8190f059 | npc.neighbor | worried | wasm en-us+m3 p47 s163 | 2.97 |
| ae2aec3ee1189b51 | barks.8-290940f8 | npc.neighbor | scared | wasm en-us+m3 p47 s163 ~panicked | 2.35 |
| afcf3676b126f1f5 | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 +es runs | 4.28 |
| b40dff243cef8413 | barks.8-290940f8 | npc.neighbor | angry | wasm en-us+m3 p47 s163 | 2.73 |
| bfbb1d87924e7d56 | barks.8-290940f8 | npc.neighbor | cold | wasm en-us+m3 p47 s163 | 3.44 |
| c0d37c525debd9db | barks.9-8190f059 | npc.neighbor | nosy | wasm en-us+m3 p47 s163 | 4.26 |
| c6b4a005abd1bdd8 | barks.8-290940f8 | npc.neighbor | startled | wasm en-us+m3 p47 s163 | 2.64 |
| cc4d387eb6e2c0c7 | barks.8-290940f8 | npc.neighbor | friendly | wasm en-us+m3 p47 s163 | 2.51 |
| cd27454b352dc590 | barks.8-290940f8 | npc.neighbor | weary | wasm en-us+m3 p47 s163 | 4.24 |
| d117599b1accd5a4 | barks.8-290940f8 | npc.neighbor | dry | wasm en-us+m3 p47 s163 | 2.76 |
| d1d9bf9e3dd83c6d | barks.8-290940f8 | npc.neighbor | kind | wasm en-us+m3 p47 s163 ~soft | 3.45 |
| d398ed2af352e283 | barks.9-8190f059 | npc.neighbor | wry | wasm en-us+m3 p47 s163 | 2.36 |
| d419ed8c633bbe45 | barks.8-290940f8 | npc.neighbor | fussing | wasm en-us+m3 p47 s163 +es runs | 2.49 |
| d62ca023a51f8ec0 | barks.9-8190f059 | npc.neighbor | approving | wasm en-us+m3 p47 s163 | 2.42 |
| d6e3e31325450b48 | barks.8-290940f8 | npc.neighbor | dry | wasm en-us+m3 p47 s163 | 2.63 |
| d8c200d3eb105f02 | barks.8-290940f8 | npc.neighbor | grudging | wasm en-us+m3 p47 s163 ~dry | 2.34 |
| e280b12722ee0daa | barks.9-8190f059 | npc.neighbor | dry | wasm en-us+m3 p47 s163 | 2.79 |
| e3614d8c4835c709 | barks.8-290940f8 | npc.neighbor | tired | wasm en-us+m3 p47 s163 | 4.24 |
| e8848e6a13a7b69f | barks.8-290940f8 | npc.neighbor | alarmed | wasm en-us+m3 p47 s163 | 2.54 |
| e9cac678d4046c0f | barks.8-290940f8 | npc.neighbor | concerned | wasm en-us+m3 p47 s163 | 3.04 |
| eb654d8b94862142 | barks.9-8190f059 | npc.neighbor | dry | wasm en-us+m3 p47 s163 | 2.88 |
| ef54da82938540c7 | barks.9-8190f059 | npc.neighbor | friendly | wasm en-us+m3 p47 s163 | 4.47 |
| f148565a3a80b2e9 | barks.8-290940f8 | npc.neighbor | proud | wasm en-us+m3 p47 s163 | 3.41 |
| f5a763456f77fd88 | barks.8-290940f8 | npc.neighbor | low | wasm en-us+m3 p47 s163 | 4.68 |
| fd58ba2046c0e6b5 | barks.8-290940f8 | npc.neighbor | warm | wasm en-us+m3 p47 s163 | 4.21 |
| 0b8883a2e04556bb | scenes.1-b22ba48f | npc.night_reader | protective | wasm en-us+f4 p58 s156 | 3.57 |
| 10f6565e03556401 | scenes.7-6036dec4 | npc.night_reader | curious | wasm en-us+f5 p65 s169 ~friendly | 5.47 |
| 3adb3abb4c367aec | scenes.2-2104109d | npc.night_reader | dry | wasm en-us+klatt2 p66 s170 | 3.50 |
| 3c2e602a6c5db72b | scenes.1-b22ba48f | npc.night_reader | quiet | wasm en-us+m1 p40 s168 | 3.56 |
| 6b420face5c56767 | scenes.4-096642da | npc.night_reader | dry | wasm en-us+m6 p40 s169 | 5.03 |
| 78b8dbabce8df176 | scenes.1-b22ba48f | npc.night_reader | quiet | wasm en-us+m5 p62 s171 | 0.85 |
| 8af1be6a736dd99b | scenes.4-096642da | npc.night_reader | surprised | wasm en-us+f4 p66 s170 ~startled | 0.67 |
| 8e990fa0c3e8fe4b | scenes.4-096642da | npc.night_reader | brisk | wasm en-us+f4 p66 s170 | 2.82 |
| 969b46d0813e0a09 | misc.1-d84ec30a | npc.night_reader | dry | wasm en-us+m6 p40 s169 | 2.32 |
| 9757e4fb55710b28 | scenes.4-096642da | npc.night_reader | firm | wasm en-us+klatt2 p66 s170 ~serious | 2.37 |
| 9bdb4438d2cd7959 | scenes.1-b22ba48f | npc.night_reader | dry | wasm en-us+m4 p42 s170 | 2.39 |
| acc8ac4309af6442 | scenes.2-2104109d | npc.night_reader | respectful | wasm en-us+klatt2 p58 s156 | 1.69 |
| dd4511bced3d5499 | scenes.4-096642da | npc.night_reader | quiet | wasm en-us+f4 p66 s170 | 3.71 |
| 0f69637979c6569a | scenes.2-2104109d | npc.night_watchman | dry | wasm en-us+m2 p30 s151 | 3.85 |
| 26c1716385940eae | misc.0-e38f8267 | npc.night_watchman | apologetic | wasm en-us+m3 p58 s169 ~worried | 2.88 |
| 43990bfc3595b457 | scenes.1-b22ba48f | npc.night_watchman | plain | wasm en-us+m2 p30 s151 | 2.59 |
| 500c08265a38e069 | scenes.2-2104109d | npc.night_watchman | calm | wasm en-us+m2 p30 s151 ~dry | 3.74 |
| 5f1c7a469880e24f | scenes.3-73b7f21e | npc.night_watchman | wry | wasm en-us+m1 p30 s151 | 4.58 |
| 74fc2b543538c849 | scenes.1-b22ba48f | npc.night_watchman | plain | wasm en-us+m2 p30 s151 | 4.47 |
| 8a104cdd156105ac | scenes.2-2104109d | npc.night_watchman | peaceful | wasm en-us+m1 p30 s151 | 4.44 |
| 9231c917ffb44854 | scenes.2-2104109d | npc.night_watchman | dry | wasm en-us+m2 p30 s151 | 1.64 |
| adcae91c5b83149b | scenes.2-2104109d | npc.night_watchman | low | wasm en-us+m1 p30 s151 | 4.63 |
| ae5f2e1c09bfbbc5 | scenes.2-2104109d | npc.night_watchman | soft | wasm en-us+m1 p30 s151 | 5.69 |
| e9ccc3aebab1af4d | scenes.2-2104109d | npc.night_watchman | low | wasm en-us+m1 p30 s151 | 1.78 |
| f222c500eaa04549 | scenes.2-2104109d | npc.night_watchman | kind | wasm en-us+m2 p30 s151 ~soft | 4.46 |
| 0286ed9e5c87ec9f | barks.14-cc2a6dd0 | npc.occupant.attendant | weary | wasm en-us+klatt5 p52 s166 | 4.73 |
| 21b27e5fbcc32c5c | barks.14-cc2a6dd0 | npc.occupant.attendant | dry | wasm en-us+klatt5 p52 s166 | 3.97 |
| 28ee491226359105 | barks.14-cc2a6dd0 | npc.occupant.attendant | flat | wasm en-us+klatt5 p52 s166 | 2.79 |
| 2fa2db283862b485 | barks.14-cc2a6dd0 | npc.occupant.attendant | flat | wasm en-us+klatt5 p52 s166 | 3.62 |
| 32e32c3759ad3166 | barks.14-cc2a6dd0 | npc.occupant.attendant | flat | wasm en-us+klatt5 p52 s166 | 2.55 |
| 73c9d2f08a65246d | barks.14-cc2a6dd0 | npc.occupant.attendant | low | wasm en-us+klatt5 p52 s166 | 5.45 |
| ad6a2c2d9ed4de1e | barks.14-cc2a6dd0 | npc.occupant.attendant | dry | wasm en-us+klatt5 p52 s166 | 2.78 |
| ba0cbc004678470b | barks.14-cc2a6dd0 | npc.occupant.attendant | dry | wasm en-us+klatt5 p52 s166 | 3.51 |
| fd9285bf88fdacae | barks.14-cc2a6dd0 | npc.occupant.attendant | dry | wasm en-us+klatt5 p52 s166 | 5.20 |
| 002fd67dac22270a | barks.3-8a09841a | npc.occupant.beautician | wry | wasm en-us+klatt2 p62 s166 | 4.05 |
| 22831bc3fc786526 | barks.3-8a09841a | npc.occupant.beautician | calling | wasm en-us+klatt2 p62 s166 ~proud | 3.44 |
| 22dfa499492d7eec | barks.14-cc2a6dd0 | npc.occupant.beautician | alarmed | wasm en-us+klatt2 p62 s166 | 2.43 |
| 276c522101b3d144 | barks.3-8a09841a | npc.occupant.beautician | brisk | wasm en-us+klatt2 p62 s166 | 2.51 |
| 28006c02c82d4355 | barks.14-cc2a6dd0 | npc.occupant.beautician | brisk | wasm en-us+klatt2 p62 s166 | 2.86 |
| 399d46d6fd19d89f | barks.14-cc2a6dd0 | npc.occupant.beautician | dry | wasm en-us+klatt2 p62 s166 | 3.05 |
| 3a1bc73a96e6b591 | barks.14-cc2a6dd0 | npc.occupant.beautician | concerned | wasm en-us+klatt2 p62 s166 | 4.25 |
| 5b2c61124886b457 | barks.14-cc2a6dd0 | npc.occupant.beautician | low | wasm en-us+klatt2 p62 s166 | 5.02 |
| 6505a982ed386c03 | barks.3-8a09841a | npc.occupant.beautician | wry | wasm en-us+klatt2 p62 s166 | 3.02 |
| 7e7b2f855ad00aba | barks.3-8a09841a | npc.occupant.beautician | low | wasm en-us+klatt2 p62 s166 | 3.82 |
| 7f7e085cf6838bdd | barks.14-cc2a6dd0 | npc.occupant.beautician | weary | wasm en-us+klatt2 p62 s166 | 4.14 |
| 9a454e45ccecaec8 | barks.14-cc2a6dd0 | npc.occupant.beautician | warm | wasm en-us+klatt2 p62 s166 | 4.62 |
| b2b29854f8f2ca61 | barks.14-cc2a6dd0 | npc.occupant.beautician | delighted | wasm en-us+klatt2 p62 s166 ~cheerful | 2.59 |
| b7b5a12dbb5f4620 | barks.3-8a09841a | npc.occupant.beautician | calling | wasm en-us+klatt2 p62 s166 ~proud | 2.84 |
| b9d0e8e5cc592560 | barks.14-cc2a6dd0 | npc.occupant.beautician | gossipy | wasm en-us+klatt2 p62 s166 | 3.79 |
| d9c1270931b67a7a | barks.3-8a09841a | npc.occupant.beautician | brisk | wasm en-us+klatt2 p62 s166 | 2.35 |
| ee9082411beff6d4 | barks.3-8a09841a | npc.occupant.beautician | low | wasm en-us+klatt2 p62 s166 | 3.63 |
| 3debfc76dba39f85 | barks.14-cc2a6dd0 | npc.occupant.boxer | cocky | wasm en-us+m7 p37 s164 | 3.00 |
| 67ffa64d393c5092 | barks.14-cc2a6dd0 | npc.occupant.boxer | admiring | wasm en-us+m7 p37 s164 | 2.04 |
| 7a063d65a298b5f4 | barks.14-cc2a6dd0 | npc.occupant.boxer | amused | wasm en-us+m7 p37 s164 ~friendly | 3.64 |
| 7f24534dfab5d4ec | barks.14-cc2a6dd0 | npc.occupant.boxer | impressed | wasm en-us+m7 p37 s164 ~annoyed | 2.79 |
| 80ad1c371f102e66 | barks.14-cc2a6dd0 | npc.occupant.boxer | winded | wasm en-us+m7 p37 s164 ~urgent | 2.62 |
| 8c22c29c689d10b5 | barks.14-cc2a6dd0 | npc.occupant.boxer | winded | wasm en-us+m7 p37 s164 ~urgent | 3.87 |
| 03a107982ff733bb | barks.3-8a09841a | npc.occupant.cashier | calling | wasm en-us+klatt5 p41 s160 ~proud | 3.11 |
| 6bceda4bc7aed85e | barks.14-cc2a6dd0 | npc.occupant.cashier | low | wasm en-us+klatt5 p41 s160 | 5.21 |
| 6f0d30b99bfb5d72 | barks.14-cc2a6dd0 | npc.occupant.cashier | dry | wasm en-us+klatt5 p41 s160 | 3.67 |
| 828a08f40e1a9aa9 | barks.14-cc2a6dd0 | npc.occupant.cashier | flat | wasm en-us+klatt5 p41 s160 | 3.52 |
| 84231067941bb80e | barks.3-8a09841a | npc.occupant.cashier | brisk | wasm en-us+klatt5 p41 s160 | 3.33 |
| 9472f8c1c8b4e004 | barks.3-8a09841a | npc.occupant.cashier | calling | wasm en-us+klatt5 p41 s160 ~proud | 3.99 |
| 9585a188a1f4a399 | barks.14-cc2a6dd0 | npc.occupant.cashier | flat | wasm en-us+klatt5 p41 s160 | 2.53 |
| 9a37116ce5a992f3 | barks.14-cc2a6dd0 | npc.occupant.cashier | dry | wasm en-us+klatt5 p41 s160 | 3.04 |
| 9cd705671f6dfbd8 | barks.3-8a09841a | npc.occupant.cashier | wry | wasm en-us+klatt5 p41 s160 | 4.81 |
| a0b6b79531913fe8 | barks.14-cc2a6dd0 | npc.occupant.cashier | flat | wasm en-us+klatt5 p41 s160 | 2.14 |
| afd652f76d08d7fe | barks.3-8a09841a | npc.occupant.cashier | low | wasm en-us+klatt5 p41 s160 | 3.69 |
| c5418381ae86c922 | barks.14-cc2a6dd0 | npc.occupant.cashier | flat | wasm en-us+klatt5 p41 s160 | 3.91 |
| c674a9b137018d6c | barks.3-8a09841a | npc.occupant.cashier | brisk | wasm en-us+klatt5 p41 s160 | 2.74 |
| d63cade3a49bd1e0 | barks.14-cc2a6dd0 | npc.occupant.cashier | weary | wasm en-us+klatt5 p41 s160 | 2.83 |
| e53608c0ab5c4f41 | barks.3-8a09841a | npc.occupant.cashier | wry | wasm en-us+klatt5 p41 s160 | 3.91 |
| fa4a16a96968a32c | barks.3-8a09841a | npc.occupant.cashier | low | wasm en-us+klatt5 p41 s160 | 3.97 |
| fcba9f5a94914a89 | barks.14-cc2a6dd0 | npc.occupant.cashier | bored | wasm en-us+klatt5 p41 s160 ~weary | 4.65 |
| 184314a6857e47f9 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | dry | wasm en-us+m7 p55 s167 | 2.98 |
| 1a5a8d97c743c484 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | gravelly | wasm en-us+m7 p55 s167 | 4.16 |
| 2b46588f151fbd70 | barks.3-8a09841a | npc.occupant.cigar_stand | low | wasm en-us+m7 p55 s167 | 4.03 |
| 34bd5b53ed3deb14 | barks.3-8a09841a | npc.occupant.cigar_stand | brisk | wasm en-us+m7 p55 s167 | 2.37 |
| 3deec767651439d2 | barks.3-8a09841a | npc.occupant.cigar_stand | wry | wasm en-us+m7 p55 s167 | 3.18 |
| 47d494819b648408 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | dry | wasm en-us+m7 p55 s167 | 3.29 |
| 5397982399ef44d0 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | gravelly | wasm en-us+m7 p55 s167 | 2.07 |
| 875d144048f45f63 | barks.3-8a09841a | npc.occupant.cigar_stand | calling | wasm en-us+m7 p55 s167 ~proud | 2.63 |
| 8a8136f246955c15 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | sly | wasm en-us+m7 p55 s167 ~quiet | 4.73 |
| a480d8965fbddd7b | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | dry | wasm en-us+m7 p55 s167 | 3.72 |
| ab18133044074627 | barks.3-8a09841a | npc.occupant.cigar_stand | brisk | wasm en-us+m7 p55 s167 | 2.62 |
| af2971bbc800f880 | barks.3-8a09841a | npc.occupant.cigar_stand | calling | wasm en-us+m7 p55 s167 ~proud | 3.62 |
| bb9d8bff727c77aa | barks.3-8a09841a | npc.occupant.cigar_stand | low | wasm en-us+m7 p55 s167 | 2.52 |
| cb6d5fb62c96f38d | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | gravelly | wasm en-us+m7 p55 s167 | 4.10 |
| e4a5ec23f73086b6 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | sly | wasm en-us+m7 p55 s167 ~quiet | 4.64 |
| f3788f9a5d7eb1e7 | barks.14-cc2a6dd0 | npc.occupant.cigar_stand | gravelly | wasm en-us+m7 p55 s167 | 4.91 |
| ff609d7ff59c252e | barks.3-8a09841a | npc.occupant.cigar_stand | wry | wasm en-us+m7 p55 s167 | 3.71 |
| 24373419cb314c22 | barks.3-8a09841a | npc.occupant.cobbler | wry | wasm en-us+klatt5 p51 s165 | 2.86 |
| 24cd48d4ae948507 | barks.3-8a09841a | npc.occupant.cobbler | brisk | wasm en-us+klatt5 p51 s165 | 2.66 |
| 2531b559f0e66d36 | barks.3-8a09841a | npc.occupant.cobbler | low | wasm en-us+klatt5 p51 s165 | 3.51 |
| 2bffcb24be95c26b | barks.14-cc2a6dd0 | npc.occupant.cobbler | gruff | wasm en-us+klatt5 p51 s165 | 4.73 |
| 35741eb08fd283e1 | barks.14-cc2a6dd0 | npc.occupant.cobbler | dry | wasm en-us+klatt5 p51 s165 | 3.38 |
| 3e3ca91d9875e738 | barks.14-cc2a6dd0 | npc.occupant.cobbler | calm | wasm en-us+klatt5 p51 s165 ~dry | 3.62 |
| 3f8f048a4405db03 | barks.14-cc2a6dd0 | npc.occupant.cobbler | proud | wasm en-us+klatt5 p51 s165 | 3.44 |
| 4d5d81752451ea28 | barks.3-8a09841a | npc.occupant.cobbler | calling | wasm en-us+klatt5 p51 s165 ~proud | 3.01 |
| 4e05831f5f5f27a0 | barks.14-cc2a6dd0 | npc.occupant.cobbler | thoughtful | wasm en-us+klatt5 p51 s165 | 3.27 |
| 7fbf07bbfcd055c6 | barks.14-cc2a6dd0 | npc.occupant.cobbler | gruff | wasm en-us+klatt5 p51 s165 | 3.40 |
| 8a3b96f4a89e369d | barks.14-cc2a6dd0 | npc.occupant.cobbler | gruff | wasm en-us+klatt5 p51 s165 | 3.40 |
| c520bc30bf55887b | barks.3-8a09841a | npc.occupant.cobbler | calling | wasm en-us+klatt5 p51 s165 ~proud | 3.00 |
| c8e93ac44a012e43 | barks.3-8a09841a | npc.occupant.cobbler | brisk | wasm en-us+klatt5 p51 s165 | 1.56 |
| cb1d884e54734bfd | barks.3-8a09841a | npc.occupant.cobbler | low | wasm en-us+klatt5 p51 s165 | 3.95 |
| d1448b69a39f25ac | barks.3-8a09841a | npc.occupant.cobbler | wry | wasm en-us+klatt5 p51 s165 | 3.67 |
| eceaf2432defa59e | barks.14-cc2a6dd0 | npc.occupant.cobbler | dry | wasm en-us+klatt5 p51 s165 | 4.26 |
| f9e883ceea6f07bb | barks.14-cc2a6dd0 | npc.occupant.cobbler | approving | wasm en-us+klatt5 p51 s165 | 3.90 |
| 121ac2bcd87355f7 | barks.3-8a09841a | npc.occupant.concession | calling | wasm en-us+klatt6 p67 s174 ~proud | 2.86 |
| 139cd707a1c68744 | barks.14-cc2a6dd0 | npc.occupant.concession | dry | wasm en-us+klatt6 p67 s174 | 2.92 |
| 2074665b6b8df810 | barks.14-cc2a6dd0 | npc.occupant.concession | weary | wasm en-us+klatt6 p67 s174 | 4.55 |
| 324fd04b1c9c3c4e | barks.3-8a09841a | npc.occupant.concession | wry | wasm en-us+klatt6 p67 s174 | 3.47 |
| 345fc647d5356ffa | barks.3-8a09841a | npc.occupant.concession | brisk | wasm en-us+klatt6 p67 s174 | 2.00 |
| 3a1a7e3258763d8f | barks.3-8a09841a | npc.occupant.concession | brisk | wasm en-us+klatt6 p67 s174 | 3.60 |
| 3cf5948e8ded16a5 | barks.3-8a09841a | npc.occupant.concession | low | wasm en-us+klatt6 p67 s174 | 3.83 |
| 7be39e6d741148a8 | barks.3-8a09841a | npc.occupant.concession | calling | wasm en-us+klatt6 p67 s174 ~proud | 2.92 |
| 98b37b266186985b | barks.14-cc2a6dd0 | npc.occupant.concession | wry | wasm en-us+klatt6 p67 s174 | 3.01 |
| 9bf070f39a16110e | barks.14-cc2a6dd0 | npc.occupant.concession | wry | wasm en-us+klatt6 p67 s174 | 2.41 |
| 9dded5c3e25c2de0 | barks.14-cc2a6dd0 | npc.occupant.concession | dry | wasm en-us+klatt6 p67 s174 | 3.08 |
| 9e2ab9995e7898aa | barks.14-cc2a6dd0 | npc.occupant.concession | dry | wasm en-us+klatt6 p67 s174 | 3.93 |
| a9a14d9d68bd6040 | barks.3-8a09841a | npc.occupant.concession | wry | wasm en-us+klatt6 p67 s174 | 1.90 |
| c24b8328cc827095 | barks.14-cc2a6dd0 | npc.occupant.concession | low | wasm en-us+klatt6 p67 s174 | 4.26 |
| c4eb8c085c0bb837 | barks.14-cc2a6dd0 | npc.occupant.concession | flat | wasm en-us+klatt6 p67 s174 | 1.79 |
| da4123f953b2a2f6 | barks.14-cc2a6dd0 | npc.occupant.concession | bored | wasm en-us+klatt6 p67 s174 ~weary | 4.86 |
| f01dcdc632ec4553 | barks.3-8a09841a | npc.occupant.concession | low | wasm en-us+klatt6 p67 s174 | 3.13 |
| 14f12c333d15e798 | barks.14-cc2a6dd0 | npc.occupant.counterman | dry | wasm en-us+m7 p43 s171 | 4.94 |
| 38ed7759337c9872 | barks.3-8a09841a | npc.occupant.counterman | low | wasm en-us+m7 p43 s171 | 3.98 |
| 45cdd7dac65b18ff | barks.3-8a09841a | npc.occupant.counterman | brisk | wasm en-us+m7 p43 s171 | 2.83 |
| 54bd9985263324f4 | barks.14-cc2a6dd0 | npc.occupant.counterman | dry | wasm en-us+m7 p43 s171 | 3.06 |
| 584f4afaea8ee4d1 | barks.14-cc2a6dd0 | npc.occupant.counterman | dry | wasm en-us+m7 p43 s171 | 3.31 |
| 5dcc5618405a735d | barks.14-cc2a6dd0 | npc.occupant.counterman | weary | wasm en-us+m7 p43 s171 | 4.93 |
| 89071d3f7b4f2b76 | barks.14-cc2a6dd0 | npc.occupant.counterman | wary | wasm en-us+m7 p43 s171 ~worried | 2.56 |
| a12a80c90f00ff3c | barks.3-8a09841a | npc.occupant.counterman | calling | wasm en-us+m7 p43 s171 ~proud | 3.00 |
| ae81b2514e44f5a2 | barks.14-cc2a6dd0 | npc.occupant.counterman | brisk | wasm en-us+m7 p43 s171 | 3.24 |
| ba843210af87abad | barks.3-8a09841a | npc.occupant.counterman | low | wasm en-us+m7 p43 s171 | 3.68 |
| c2d81bd0431d0063 | barks.3-8a09841a | npc.occupant.counterman | wry | wasm en-us+m7 p43 s171 | 4.20 |
| dc91c4be6cc5c237 | barks.14-cc2a6dd0 | npc.occupant.counterman | low | wasm en-us+m7 p43 s171 | 3.81 |
| dffc06a726cbdc00 | barks.3-8a09841a | npc.occupant.counterman | calling | wasm en-us+m7 p43 s171 ~proud | 3.88 |
| e350f6508a335501 | barks.3-8a09841a | npc.occupant.counterman | wry | wasm en-us+m7 p43 s171 | 2.76 |
| e3cde9da14240be7 | barks.3-8a09841a | npc.occupant.counterman | brisk | wasm en-us+m7 p43 s171 | 3.00 |
| f36e045cb6344bb1 | barks.14-cc2a6dd0 | npc.occupant.counterman | gruff | wasm en-us+m7 p43 s171 | 4.50 |
| fe7dfef0d1f85fd9 | barks.14-cc2a6dd0 | npc.occupant.counterman | gruff | wasm en-us+m7 p43 s171 | 4.74 |
| 20fab038e972800d | barks.15-f1b51ea9 | npc.occupant.customer_booth | whispering | wasm en-us+klatt5 p46 s163 | 4.84 |
| 264e01c1225e384e | barks.15-f1b51ea9 | npc.occupant.customer_booth | nosy | wasm en-us+klatt5 p46 s163 | 4.28 |
| 6bcce0d7fa4a3920 | barks.14-cc2a6dd0 | npc.occupant.customer_booth | wry | wasm en-us+klatt5 p46 s163 | 4.31 |
| 7678b9cd12d92544 | barks.15-f1b51ea9 | npc.occupant.customer_booth | low | wasm en-us+klatt5 p46 s163 | 5.02 |
| 9dbaefdf6b491714 | barks.14-cc2a6dd0 | npc.occupant.customer_booth | alarmed | wasm en-us+klatt5 p46 s163 | 2.78 |
| e6f4e772d6552127 | barks.14-cc2a6dd0 | npc.occupant.customer_booth | whispering | wasm en-us+klatt5 p46 s163 | 2.67 |
| 3359d195cfe98164 | barks.15-f1b51ea9 | npc.occupant.customer_counter | dry | wasm en-us+klatt5 p52 s166 | 3.54 |
| 38cb89a4544f75eb | barks.15-f1b51ea9 | npc.occupant.customer_counter | dry | wasm en-us+klatt5 p52 s166 | 2.45 |
| 7689e9d2ff07bf3f | barks.15-f1b51ea9 | npc.occupant.customer_counter | dry | wasm en-us+klatt5 p52 s166 | 1.35 |
| c261a1c98fead7b0 | barks.15-f1b51ea9 | npc.occupant.customer_counter | nervous | wasm en-us+klatt5 p52 s166 ~worried | 3.24 |
| e122d8ef1e9b83f8 | barks.15-f1b51ea9 | npc.occupant.customer_counter | wry | wasm en-us+klatt5 p52 s166 | 3.63 |
| eb82cb44f8968131 | barks.15-f1b51ea9 | npc.occupant.customer_counter | weary | wasm en-us+klatt5 p52 s166 | 3.53 |
| 1a5642ace6349047 | barks.15-f1b51ea9 | npc.occupant.desk_clerk | flat | wasm en-us+klatt5 p44 s162 | 2.07 |
| 1d46337058c15fa5 | barks.3-8a09841a | npc.occupant.desk_clerk | low | wasm en-us+klatt5 p44 s162 | 3.94 |
| 20e4e86952cf73b2 | barks.3-8a09841a | npc.occupant.desk_clerk | brisk | wasm en-us+klatt5 p44 s162 | 3.31 |
| 55e193e077ca08ff | barks.15-f1b51ea9 | npc.occupant.desk_clerk | dry | wasm en-us+klatt5 p44 s162 | 2.94 |
| 6c1388f33e3861da | barks.15-f1b51ea9 | npc.occupant.desk_clerk | flat | wasm en-us+klatt5 p44 s162 | 3.88 |
| 6cfa50ddde2bee82 | barks.15-f1b51ea9 | npc.occupant.desk_clerk | flat | wasm en-us+klatt5 p44 s162 | 4.44 |
| 790e5a0b1c8c40fe | barks.15-f1b51ea9 | npc.occupant.desk_clerk | dry | wasm en-us+klatt5 p44 s162 | 3.15 |
| 79e0073655791ed5 | barks.3-8a09841a | npc.occupant.desk_clerk | wry | wasm en-us+klatt5 p44 s162 | 2.97 |
| 96642fddac4e7950 | barks.3-8a09841a | npc.occupant.desk_clerk | wry | wasm en-us+klatt5 p44 s162 | 3.22 |
| a1073dbe9272ea07 | barks.15-f1b51ea9 | npc.occupant.desk_clerk | weary | wasm en-us+klatt5 p44 s162 | 6.16 |
| a5ee84b11dd96996 | barks.15-f1b51ea9 | npc.occupant.desk_clerk | suspicious | wasm en-us+klatt5 p44 s162 ~worried | 1.52 |
| b5c228104654b985 | barks.3-8a09841a | npc.occupant.desk_clerk | brisk | wasm en-us+klatt5 p44 s162 | 1.23 |
| b63c587beaa84d80 | barks.3-8a09841a | npc.occupant.desk_clerk | low | wasm en-us+klatt5 p44 s162 | 3.43 |
| dc6b8ec86ae1c269 | barks.15-f1b51ea9 | npc.occupant.desk_clerk | flat | wasm en-us+klatt5 p44 s162 | 4.59 |
| e62b2a1badf04bf6 | barks.3-8a09841a | npc.occupant.desk_clerk | calling | wasm en-us+klatt5 p44 s162 ~proud | 2.97 |
| ed6ee3834128569e | barks.15-f1b51ea9 | npc.occupant.desk_clerk | dry | wasm en-us+klatt5 p44 s162 | 4.02 |
| fa3f08cb65b0dcf2 | barks.3-8a09841a | npc.occupant.desk_clerk | calling | wasm en-us+klatt5 p44 s162 ~proud | 2.79 |
| 133ba5eddd016362 | barks.15-f1b51ea9 | npc.occupant.dispatcher | barking | wasm en-us+m3 p50 s165 | 3.34 |
| 2bacb291af2b577c | barks.15-f1b51ea9 | npc.occupant.dispatcher | weary | wasm en-us+m3 p50 s165 | 4.88 |
| 41953a58f4445faf | barks.15-f1b51ea9 | npc.occupant.dispatcher | dry | wasm en-us+m3 p50 s165 | 3.81 |
| 66ae7c46a6bc5fa3 | barks.15-f1b51ea9 | npc.occupant.dispatcher | gruff | wasm en-us+m3 p50 s165 | 3.52 |
| 67bf948ba843a6f0 | barks.15-f1b51ea9 | npc.occupant.dispatcher | impressed | wasm en-us+m3 p50 s165 ~annoyed | 2.36 |
| 81c6c1f1b6f2f984 | barks.15-f1b51ea9 | npc.occupant.dispatcher | gruff | wasm en-us+m3 p50 s165 | 3.21 |
| 912a8cd9e001dcf6 | barks.15-f1b51ea9 | npc.occupant.dispatcher | flat | wasm en-us+m3 p50 s165 | 4.01 |
| 9596d845be2364a6 | barks.15-f1b51ea9 | npc.occupant.dispatcher | suspicious | wasm en-us+m3 p50 s165 ~worried | 3.25 |
| b13d548e32984c49 | barks.15-f1b51ea9 | npc.occupant.dispatcher | gruff | wasm en-us+m3 p50 s165 | 3.97 |
| 0d93e83007ede34d | barks.15-f1b51ea9 | npc.occupant.doorman | approving | wasm en-us+m4 p38 s165 | 2.75 |
| 0e8c983c0dc7af81 | barks.3-8a09841a | npc.occupant.doorman | brisk | wasm en-us+m4 p38 s165 | 3.26 |
| 2ac83d2b362e6488 | barks.3-8a09841a | npc.occupant.doorman | low | wasm en-us+m4 p38 s165 | 3.78 |
| 2d7d3a2405991cd1 | barks.15-f1b51ea9 | npc.occupant.doorman | dry | wasm en-us+m4 p38 s165 | 2.34 |
| 30db8ee666d1ebe9 | barks.3-8a09841a | npc.occupant.doorman | low | wasm en-us+m4 p38 s165 | 4.26 |
| 3942f3f1666da0de | barks.15-f1b51ea9 | npc.occupant.doorman | pained | wasm en-us+m4 p38 s165 ~weary | 3.79 |
| 530642707633db25 | barks.3-8a09841a | npc.occupant.doorman | calling | wasm en-us+m4 p38 s165 ~proud | 3.45 |
| 626daa45fc4438ae | barks.3-8a09841a | npc.occupant.doorman | wry | wasm en-us+m4 p38 s165 | 3.56 |
| 81b985bb99eb70a0 | barks.15-f1b51ea9 | npc.occupant.doorman | formal | wasm en-us+m4 p38 s165 | 3.93 |
| 963a8ce34b240866 | barks.15-f1b51ea9 | npc.occupant.doorman | tactful | wasm en-us+m4 p38 s165 | 3.44 |
| a66bb3f6c14b510f | barks.3-8a09841a | npc.occupant.doorman | wry | wasm en-us+m4 p38 s165 | 4.19 |
| af6724c3613ece78 | barks.3-8a09841a | npc.occupant.doorman | brisk | wasm en-us+m4 p38 s165 | 1.74 |
| b2ad2c98be601109 | barks.3-8a09841a | npc.occupant.doorman | calling | wasm en-us+m4 p38 s165 ~proud | 2.77 |
| b42d99e2d6383fb1 | barks.15-f1b51ea9 | npc.occupant.doorman | dry | wasm en-us+m4 p38 s165 | 5.34 |
| dec826dae189a683 | barks.15-f1b51ea9 | npc.occupant.doorman | proud | wasm en-us+m4 p38 s165 | 5.04 |
| ec613adf3954e172 | barks.15-f1b51ea9 | npc.occupant.doorman | formal | wasm en-us+m4 p38 s165 | 4.10 |
| f1e79ed8f6370c7f | barks.15-f1b51ea9 | npc.occupant.doorman | weary | wasm en-us+m4 p38 s165 | 4.32 |
| 0b9ee70a123d98bb | barks.3-8a09841a | npc.occupant.drugstore | brisk | wasm en-us+m3 p62 s171 | 2.25 |
| 6be5fab8ae0cfdf7 | barks.3-8a09841a | npc.occupant.drugstore | wry | wasm en-us+m3 p62 s171 | 2.66 |
| 72a9851187cad0ae | barks.3-8a09841a | npc.occupant.drugstore | wry | wasm en-us+m3 p62 s171 | 3.41 |
| 881c1b10ce993de7 | barks.3-8a09841a | npc.occupant.drugstore | low | wasm en-us+m3 p62 s171 | 4.01 |
| d2ea944991931f6a | barks.3-8a09841a | npc.occupant.drugstore | calling | wasm en-us+m3 p62 s171 ~proud | 3.28 |
| dbe17123291c19c4 | barks.3-8a09841a | npc.occupant.drugstore | brisk | wasm en-us+m3 p62 s171 | 1.91 |
| dd98695bc65a4582 | barks.3-8a09841a | npc.occupant.drugstore | low | wasm en-us+m3 p62 s171 | 3.68 |
| ef272c5bf699dbc0 | barks.3-8a09841a | npc.occupant.drugstore | calling | wasm en-us+m3 p62 s171 ~proud | 4.67 |
| 527573b1c075c10a | barks.15-f1b51ea9 | npc.occupant.guest_lounge | alarmed | wasm en-us+m7 p50 s165 | 2.14 |
| 89043ac7cb45a9b0 | barks.15-f1b51ea9 | npc.occupant.guest_lounge | weary | wasm en-us+m7 p50 s165 | 2.97 |
| a00429ff85000756 | barks.15-f1b51ea9 | npc.occupant.guest_lounge | whispering | wasm en-us+m7 p50 s165 | 2.73 |
| a780bbe0e84938e3 | barks.15-f1b51ea9 | npc.occupant.guest_lounge | confiding | wasm en-us+m7 p50 s165 ~quiet | 4.42 |
| ad6f831c3648c7d3 | barks.15-f1b51ea9 | npc.occupant.guest_lounge | thrilled | wasm en-us+m7 p50 s165 | 4.21 |
| c629ed32bb8a28cf | barks.15-f1b51ea9 | npc.occupant.guest_lounge | faint | wasm en-us+m7 p50 s165 | 4.14 |
| 0cea8bcab426736f | barks.4-e5561161 | npc.occupant.hardware | calling | wasm en-us+f2 p44 s162 ~proud | 3.91 |
| 21c8ee5e917b152d | barks.4-e5561161 | npc.occupant.hardware | brisk | wasm en-us+f2 p44 s162 | 3.81 |
| 73a3f679da68a572 | barks.4-e5561161 | npc.occupant.hardware | calling | wasm en-us+f2 p44 s162 ~proud | 3.52 |
| 8f4874bcd5bfe513 | barks.4-e5561161 | npc.occupant.hardware | wry | wasm en-us+f2 p44 s162 | 5.02 |
| 9c8ce24e877f22a7 | barks.4-e5561161 | npc.occupant.hardware | low | wasm en-us+f2 p44 s162 | 3.17 |
| b5f91782dadd1291 | barks.4-e5561161 | npc.occupant.hardware | low | wasm en-us+f2 p44 s162 | 5.18 |
| b776645af7a2d2db | barks.4-e5561161 | npc.occupant.hardware | wry | wasm en-us+f2 p44 s162 | 3.73 |
| da619ecdc0a947fa | barks.4-e5561161 | npc.occupant.hardware | brisk | wasm en-us+f2 p44 s162 | 1.19 |
| 04b89129bd6ede42 | barks.4-e5561161 | npc.occupant.liquor | low | wasm en-us+klatt6 p44 s162 | 2.75 |
| 2289305f50999f3c | barks.4-e5561161 | npc.occupant.liquor | calling | wasm en-us+klatt6 p44 s162 ~proud | 2.84 |
| 4e71f798b29713b7 | barks.4-e5561161 | npc.occupant.liquor | wry | wasm en-us+klatt6 p44 s162 | 2.60 |
| 57a1579172322970 | barks.4-e5561161 | npc.occupant.liquor | brisk | wasm en-us+klatt6 p44 s162 | 2.73 |
| 7077949377f8c746 | barks.4-e5561161 | npc.occupant.liquor | calling | wasm en-us+klatt6 p44 s162 ~proud | 2.53 |
| 824d55d4ce59ecd3 | barks.4-e5561161 | npc.occupant.liquor | brisk | wasm en-us+klatt6 p44 s162 | 1.58 |
| be030c5b1c84286a | barks.4-e5561161 | npc.occupant.liquor | wry | wasm en-us+klatt6 p44 s162 | 3.28 |
| d42e07823dd7aefb | barks.4-e5561161 | npc.occupant.liquor | low | wasm en-us+klatt6 p44 s162 | 2.57 |
| 30d497ad56e17594 | barks.15-f1b51ea9 | npc.occupant.lobby_wait | envious | wasm en-us+klatt6 p64 s172 | 4.24 |
| 87b43cc685117039 | barks.15-f1b51ea9 | npc.occupant.lobby_wait | dry | wasm en-us+klatt6 p64 s172 | 2.41 |
| b28f570eca05050b | barks.15-f1b51ea9 | npc.occupant.lobby_wait | tactful | wasm en-us+klatt6 p64 s172 | 2.65 |
| cccacca0ca379877 | barks.15-f1b51ea9 | npc.occupant.lobby_wait | weary | wasm en-us+klatt6 p64 s172 | 3.11 |
| d109057387f60488 | barks.15-f1b51ea9 | npc.occupant.lobby_wait | nervous | wasm en-us+klatt6 p64 s172 ~worried | 3.38 |
| ec7890b602c792d9 | barks.15-f1b51ea9 | npc.occupant.lobby_wait | dry | wasm en-us+klatt6 p64 s172 | 3.24 |
| 2e615ad9c0d1658e | barks.15-f1b51ea9 | npc.occupant.mechanic | dry | wasm en-us+f5 p49 s165 | 2.44 |
| 369b95bd80c7db72 | barks.15-f1b51ea9 | npc.occupant.mechanic | gruff | wasm en-us+f5 p49 s165 | 4.16 |
| 3ba3e16817e628ed | barks.15-f1b51ea9 | npc.occupant.mechanic | gruff | wasm en-us+f5 p49 s165 | 3.50 |
| 3de411fde4aacf9c | barks.15-f1b51ea9 | npc.occupant.mechanic | delighted | wasm en-us+f5 p49 s165 ~cheerful | 2.99 |
| 6f86158578cab7e6 | barks.15-f1b51ea9 | npc.occupant.mechanic | dry | wasm en-us+f5 p49 s165 | 2.67 |
| 9523b3f534e8b82c | barks.15-f1b51ea9 | npc.occupant.mechanic | dry | wasm en-us+f5 p49 s165 | 4.70 |
| ab663d2d59eea102 | barks.15-f1b51ea9 | npc.occupant.mechanic | low | wasm en-us+f5 p49 s165 | 3.50 |
| b65f36398db32ce8 | barks.15-f1b51ea9 | npc.occupant.mechanic | weary | wasm en-us+f5 p49 s165 | 4.03 |
| b731d2988ce3f1d7 | barks.15-f1b51ea9 | npc.occupant.mechanic | wary | wasm en-us+f5 p49 s165 ~worried | 4.05 |
| 524f232843d93d63 | barks.15-f1b51ea9 | npc.occupant.member | weary | wasm en-us+m5 p65 s173 | 3.80 |
| 55367777065b5e68 | barks.15-f1b51ea9 | npc.occupant.member | gruff | wasm en-us+m5 p65 s173 | 3.53 |
| 744bf31d18d057d8 | barks.15-f1b51ea9 | npc.occupant.member | suspicious | wasm en-us+m5 p65 s173 ~worried | 3.26 |
| b68e65ba29646453 | barks.15-f1b51ea9 | npc.occupant.member | indignant | wasm en-us+m5 p65 s173 ~annoyed | 2.36 |
| d8baa8ac9a81c14d | barks.15-f1b51ea9 | npc.occupant.member | gruff | wasm en-us+m5 p65 s173 | 3.99 |
| f25bbbce58977219 | barks.15-f1b51ea9 | npc.occupant.member | respectful | wasm en-us+m5 p65 s173 | 1.19 |
| 1f43d456aa53733d | barks.15-f1b51ea9 | npc.occupant.moviegoer | whispering | wasm en-us+m7 p65 s173 | 2.76 |
| 1fd623e625612c89 | barks.15-f1b51ea9 | npc.occupant.moviegoer | whispering | wasm en-us+m7 p65 s173 | 2.21 |
| 5e471d38e680a323 | barks.15-f1b51ea9 | npc.occupant.moviegoer | whispering | wasm en-us+m7 p65 s173 | 2.68 |
| e12e509ee36c6dd5 | barks.15-f1b51ea9 | npc.occupant.moviegoer | whispering | wasm en-us+m7 p65 s173 | 2.82 |
| eba04fa77dbbd856 | barks.15-f1b51ea9 | npc.occupant.moviegoer | dry | wasm en-us+m7 p65 s173 | 3.32 |
| ef556f1d6f455712 | barks.15-f1b51ea9 | npc.occupant.moviegoer | dry | wasm en-us+m7 p65 s173 | 4.39 |
| 01f25f2c248a5527 | barks.15-f1b51ea9 | npc.occupant.parishioner | tart | wasm en-us+f2 p60 s170 | 4.00 |
| 46e50d41ea5dd498 | barks.15-f1b51ea9 | npc.occupant.parishioner | whispering | wasm en-us+f2 p60 s170 | 4.15 |
| 6078332b69042ee6 | barks.15-f1b51ea9 | npc.occupant.parishioner | whispering | wasm en-us+f2 p60 s170 | 2.71 |
| 6c0c8156a1f40f89 | barks.15-f1b51ea9 | npc.occupant.parishioner | whispering | wasm en-us+f2 p60 s170 | 2.98 |
| 8ec88fa044b81e7f | barks.15-f1b51ea9 | npc.occupant.parishioner | muttering | wasm en-us+f2 p60 s170 | 2.00 |
| d23dbaa212df9aed | barks.15-f1b51ea9 | npc.occupant.parishioner | whispering | wasm en-us+f2 p60 s170 | 4.05 |
| 20fc206b78982360 | barks.4-e5561161 | npc.occupant.pawn | wry | wasm en-us+m5 p63 s172 | 2.54 |
| 40a7f98d12c409c2 | barks.4-e5561161 | npc.occupant.pawn | calling | wasm en-us+m5 p63 s172 ~proud | 2.86 |
| 45f7d19ad5eb5f2d | barks.4-e5561161 | npc.occupant.pawn | wry | wasm en-us+m5 p63 s172 | 3.81 |
| 57b819c0d0b609a3 | barks.4-e5561161 | npc.occupant.pawn | low | wasm en-us+m5 p63 s172 | 3.95 |
| 62c976559f7e3d5a | barks.4-e5561161 | npc.occupant.pawn | low | wasm en-us+m5 p63 s172 | 2.49 |
| 8455c98b5b1c4a64 | barks.4-e5561161 | npc.occupant.pawn | brisk | wasm en-us+m5 p63 s172 | 3.15 |
| b2d21f1f2052966a | barks.4-e5561161 | npc.occupant.pawn | brisk | wasm en-us+m5 p63 s172 | 2.86 |
| d499e0e2d5ba005b | barks.4-e5561161 | npc.occupant.pawn | calling | wasm en-us+m5 p63 s172 ~proud | 2.08 |
| 157130288d8578cd | barks.15-f1b51ea9 | npc.occupant.pool_player | dry | wasm en-us+f2 p59 s170 | 3.03 |
| 7ca25df366c28732 | barks.15-f1b51ea9 | npc.occupant.pool_player | sly | wasm en-us+f2 p59 s170 ~quiet | 4.70 |
| 808a232c2b6726a1 | barks.15-f1b51ea9 | npc.occupant.pool_player | dry | wasm en-us+f2 p59 s170 | 2.20 |
| 86c7a3e13715bc58 | barks.15-f1b51ea9 | npc.occupant.pool_player | flat | wasm en-us+f2 p59 s170 | 3.64 |
| 9c86966bcf073766 | barks.15-f1b51ea9 | npc.occupant.pool_player | cocky | wasm en-us+f2 p59 s170 | 4.54 |
| f00b8907bd7ccfee | barks.15-f1b51ea9 | npc.occupant.pool_player | sympathetic | wasm en-us+f2 p59 s170 | 2.81 |
| 06c06b9073e17233 | barks.15-f1b51ea9 | npc.occupant.priest | calm | wasm en-us+m3 p44 s174 ~dry | 5.96 |
| 0d9ae3392a484632 | barks.15-f1b51ea9 | npc.occupant.priest | gentle | wasm en-us+m3 p44 s174 ~soft | 3.39 |
| 12432d58896b530d | barks.15-f1b51ea9 | npc.occupant.priest | wry | wasm en-us+m3 p44 s174 | 3.34 |
| 618a1ffafc18098d | barks.15-f1b51ea9 | npc.occupant.priest | stern | wasm en-us+m3 p44 s174 ~cold | 3.65 |
| 6deee83ef7cda11d | barks.15-f1b51ea9 | npc.occupant.priest | wry | wasm en-us+m3 p44 s174 | 3.28 |
| 7ebe199d97f808c6 | barks.15-f1b51ea9 | npc.occupant.priest | weary | wasm en-us+m3 p44 s174 | 4.97 |
| 93fe267b842fd0aa | barks.15-f1b51ea9 | npc.occupant.priest | gentle | wasm en-us+m3 p44 s174 ~soft | 3.88 |
| 98ebc90f7a96c090 | barks.15-f1b51ea9 | npc.occupant.priest | wry | wasm en-us+m3 p44 s174 | 3.24 |
| f37f29d0aa987729 | barks.15-f1b51ea9 | npc.occupant.priest | dry | wasm en-us+m3 p44 s174 | 3.77 |
| 0ffd01bb610f7020 | barks.15-f1b51ea9 | npc.occupant.rack_man | amused | wasm en-us+m2 p33 s159 ~friendly | 2.91 |
| 1992f6de8dc1b09b | barks.15-f1b51ea9 | npc.occupant.rack_man | weary | wasm en-us+m2 p33 s159 | 3.58 |
| 30ebf134b223e26f | barks.15-f1b51ea9 | npc.occupant.rack_man | dry | wasm en-us+m2 p33 s159 | 1.70 |
| 5c890eebc78c75a0 | barks.15-f1b51ea9 | npc.occupant.rack_man | dry | wasm en-us+m2 p33 s159 | 5.16 |
| 9665769f77c3b02e | barks.15-f1b51ea9 | npc.occupant.rack_man | flat | wasm en-us+m2 p33 s159 | 4.01 |
| 99a81e7c57941d17 | barks.15-f1b51ea9 | npc.occupant.rack_man | dry | wasm en-us+m2 p33 s159 | 2.80 |
| b5902832c32259a5 | barks.15-f1b51ea9 | npc.occupant.rack_man | low | wasm en-us+m2 p33 s159 | 5.67 |
| c5e564f203b59a6d | barks.15-f1b51ea9 | npc.occupant.rack_man | flat | wasm en-us+m2 p33 s159 | 3.89 |
| dba5b6eea7498049 | barks.15-f1b51ea9 | npc.occupant.rack_man | dry | wasm en-us+m2 p33 s159 | 2.00 |
| 00a0e71a398d4a77 | barks.15-f1b51ea9 | npc.occupant.salesman | eager | wasm en-us+m2 p42 s170 | 4.91 |
| 08d68ddf0b425660 | barks.4-e5561161 | npc.occupant.salesman | calling | wasm en-us+m2 p42 s170 ~proud | 2.56 |
| 12cb74433ef3ac74 | barks.4-e5561161 | npc.occupant.salesman | wry | wasm en-us+m2 p42 s170 | 3.08 |
| 188d5356bbf5e187 | barks.15-f1b51ea9 | npc.occupant.salesman | tactful | wasm en-us+m2 p42 s170 | 3.68 |
| 1eca5802b07cdd35 | barks.4-e5561161 | npc.occupant.salesman | calling | wasm en-us+m2 p42 s170 ~proud | 2.53 |
| 5ee73443faebd3e2 | barks.15-f1b51ea9 | npc.occupant.salesman | alarmed | wasm en-us+m2 p42 s170 | 2.56 |
| 88cbaccc3d25335d | barks.4-e5561161 | npc.occupant.salesman | wry | wasm en-us+m2 p42 s170 | 3.41 |
| a6fbed8c46af7c29 | barks.4-e5561161 | npc.occupant.salesman | low | wasm en-us+m2 p42 s170 | 3.74 |
| aa73f53e4fc962ab | barks.4-e5561161 | npc.occupant.salesman | brisk | wasm en-us+m2 p42 s170 | 2.99 |
| ae8205a140ca3728 | barks.4-e5561161 | npc.occupant.salesman | low | wasm en-us+m2 p42 s170 | 4.17 |
| b1d7abd049d9cc2d | barks.15-f1b51ea9 | npc.occupant.salesman | nervous | wasm en-us+m2 p42 s170 ~worried | 3.64 |
| b61946418ccab7a4 | barks.15-f1b51ea9 | npc.occupant.salesman | deflated | wasm en-us+m2 p42 s170 | 2.85 |
| b8a0cf53bdd0911a | barks.15-f1b51ea9 | npc.occupant.salesman | weary | wasm en-us+m2 p42 s170 | 5.01 |
| bf1924701cea2c71 | barks.15-f1b51ea9 | npc.occupant.salesman | confiding | wasm en-us+m2 p42 s170 ~quiet | 4.83 |
| d164095884ff55df | barks.15-f1b51ea9 | npc.occupant.salesman | smooth | wasm en-us+m2 p42 s170 ~charming | 3.93 |
| e4aa060702fb741c | barks.15-f1b51ea9 | npc.occupant.salesman | dry | wasm en-us+m2 p42 s170 | 3.83 |
| e96c701c34335ad1 | barks.4-e5561161 | npc.occupant.salesman | brisk | wasm en-us+m2 p42 s170 | 2.98 |
| 06c811f2e4074cdf | barks.15-f1b51ea9 | npc.occupant.speaker | booming | wasm en-us+klatt5 p59 s170 ~cheerful | 3.80 |
| 3a92a87f7982f270 | barks.15-f1b51ea9 | npc.occupant.speaker | fierce | wasm en-us+klatt5 p59 s170 | 4.02 |
| 463f8368713131f9 | barks.15-f1b51ea9 | npc.occupant.speaker | booming | wasm en-us+klatt5 p59 s170 ~cheerful | 4.36 |
| 773b8a498716f6f2 | barks.15-f1b51ea9 | npc.occupant.speaker | gruff | wasm en-us+klatt5 p59 s170 | 4.28 |
| 8ffcc3f17de4c198 | barks.15-f1b51ea9 | npc.occupant.speaker | respectful | wasm en-us+klatt5 p59 s170 | 3.62 |
| b32bd2fa0884845b | barks.15-f1b51ea9 | npc.occupant.speaker | weary | wasm en-us+klatt5 p59 s170 | 4.74 |
| c74a60d1870fc23a | barks.15-f1b51ea9 | npc.occupant.speaker | booming | wasm en-us+klatt5 p59 s170 ~cheerful | 2.11 |
| e8b3834a3306868f | barks.15-f1b51ea9 | npc.occupant.speaker | booming | wasm en-us+klatt5 p59 s170 ~cheerful | 2.69 |
| e8cadffd1db14d18 | barks.15-f1b51ea9 | npc.occupant.speaker | suspicious | wasm en-us+klatt5 p59 s170 ~worried | 3.17 |
| 00354810c2d188e9 | barks.15-f1b51ea9 | npc.occupant.starter | brisk | wasm en-us+f4 p68 s174 | 3.68 |
| 3b00f4d0051322e5 | barks.15-f1b51ea9 | npc.occupant.starter | weary | wasm en-us+f4 p68 s174 | 5.03 |
| 5e8465620f57f38b | barks.15-f1b51ea9 | npc.occupant.starter | dry | wasm en-us+f4 p68 s174 | 2.42 |
| b3ab9a2af4d591f9 | barks.15-f1b51ea9 | npc.occupant.starter | dry | wasm en-us+f4 p68 s174 | 4.03 |
| c38785cd1e7186e8 | barks.15-f1b51ea9 | npc.occupant.starter | brisk | wasm en-us+f4 p68 s174 | 3.09 |
| c6a34d01848759e6 | barks.15-f1b51ea9 | npc.occupant.starter | barking | wasm en-us+f4 p68 s174 | 3.81 |
| c9b539df6c351e26 | barks.15-f1b51ea9 | npc.occupant.starter | proud | wasm en-us+f4 p68 s174 | 5.65 |
| d6ae14bf95863250 | barks.15-f1b51ea9 | npc.occupant.starter | brisk | wasm en-us+f4 p68 s174 | 3.77 |
| e2d028b351837712 | barks.15-f1b51ea9 | npc.occupant.starter | impressed | wasm en-us+f4 p68 s174 ~annoyed | 2.85 |
| 0e55b6c446b2ed7d | barks.16-8a60d302 | npc.occupant.tailor | dry | wasm en-us+klatt5 p56 s168 | 3.13 |
| 15e2f81a41497151 | barks.4-e5561161 | npc.occupant.tailor | wry | wasm en-us+klatt5 p56 s168 | 3.90 |
| 1a3b233bf6abcfea | barks.16-8a60d302 | npc.occupant.tailor | proud | wasm en-us+klatt5 p56 s168 | 3.72 |
| 33a6670654583031 | barks.4-e5561161 | npc.occupant.tailor | wry | wasm en-us+klatt5 p56 s168 | 3.20 |
| 370f9896decab459 | barks.16-8a60d302 | npc.occupant.tailor | low | wasm en-us+klatt5 p56 s168 | 4.94 |
| 57b63560b03c9a89 | barks.16-8a60d302 | npc.occupant.tailor | dry | wasm en-us+klatt5 p56 s168 | 4.19 |
| 5b0954471e0254c0 | barks.16-8a60d302 | npc.occupant.tailor | precise | wasm en-us+klatt5 p56 s168 ~crisp | 2.85 |
| 61d8a08ad4aaee69 | barks.4-e5561161 | npc.occupant.tailor | low | wasm en-us+klatt5 p56 s168 | 5.23 |
| 682090ab99e4d03e | barks.16-8a60d302 | npc.occupant.tailor | precise | wasm en-us+klatt5 p56 s168 ~crisp | 3.86 |
| 8b47218b98b7c1da | barks.16-8a60d302 | npc.occupant.tailor | reverent | wasm en-us+klatt5 p56 s168 | 4.13 |
| 9ff3c24c85a72063 | barks.16-8a60d302 | npc.occupant.tailor | dry | wasm en-us+klatt5 p56 s168 | 2.07 |
| a0b07884855509b5 | barks.4-e5561161 | npc.occupant.tailor | brisk | wasm en-us+klatt5 p56 s168 | 2.32 |
| a1457933b8bc9d12 | barks.16-8a60d302 | npc.occupant.tailor | weary | wasm en-us+klatt5 p56 s168 | 4.15 |
| b34960907cd13239 | barks.4-e5561161 | npc.occupant.tailor | calling | wasm en-us+klatt5 p56 s168 ~proud | 2.12 |
| b4634cb16d3e9936 | barks.4-e5561161 | npc.occupant.tailor | brisk | wasm en-us+klatt5 p56 s168 | 2.81 |
| be51994c564a476b | barks.4-e5561161 | npc.occupant.tailor | low | wasm en-us+klatt5 p56 s168 | 2.56 |
| c856a1da34215173 | barks.4-e5561161 | npc.occupant.tailor | calling | wasm en-us+klatt5 p56 s168 ~proud | 3.54 |
| 63ed0a278ef09f62 | barks.4-e5561161 | npc.occupant.token_booth | brisk | wasm en-us+f2 p50 s165 | 3.21 |
| 72c4e6b09fe70bdd | barks.4-e5561161 | npc.occupant.token_booth | calling | wasm en-us+f2 p50 s165 ~proud | 2.56 |
| 84302b3b6a43613e | barks.4-e5561161 | npc.occupant.token_booth | wry | wasm en-us+f2 p50 s165 | 3.33 |
| acaa9f619d52ba72 | barks.4-e5561161 | npc.occupant.token_booth | low | wasm en-us+f2 p50 s165 | 4.64 |
| ad8743fe1a917f91 | barks.4-e5561161 | npc.occupant.token_booth | wry | wasm en-us+f2 p50 s165 | 3.52 |
| c6953fb3b8cbbb28 | barks.4-e5561161 | npc.occupant.token_booth | calling | wasm en-us+f2 p50 s165 ~proud | 2.89 |
| e38e7a7dbff45dba | barks.4-e5561161 | npc.occupant.token_booth | low | wasm en-us+f2 p50 s165 | 4.44 |
| f93ce4cf186bdd4e | barks.4-e5561161 | npc.occupant.token_booth | brisk | wasm en-us+f2 p50 s165 | 3.54 |
| 1b34c823232575e0 | barks.16-8a60d302 | npc.occupant.trainer | barking | wasm en-us+m3 p34 s159 | 5.05 |
| 520bbd26fb54da2b | barks.16-8a60d302 | npc.occupant.trainer | weary | wasm en-us+m3 p34 s159 | 4.71 |
| 5e43a6b67dc741b5 | barks.16-8a60d302 | npc.occupant.trainer | dry | wasm en-us+m3 p34 s159 | 3.80 |
| 868e190b225dddcc | barks.16-8a60d302 | npc.occupant.trainer | appraising | wasm en-us+m3 p34 s159 | 3.48 |
| 92881f65bf01adcc | barks.16-8a60d302 | npc.occupant.trainer | gruff | wasm en-us+m3 p34 s159 | 3.75 |
| a9ddeb717d74085e | barks.16-8a60d302 | npc.occupant.trainer | barking | wasm en-us+m3 p34 s159 | 2.30 |
| d0a49041d2b16734 | barks.16-8a60d302 | npc.occupant.trainer | gruff | wasm en-us+m3 p34 s159 | 3.26 |
| e10b0da8d419e889 | barks.16-8a60d302 | npc.occupant.trainer | gruff | wasm en-us+m3 p34 s159 | 4.38 |
| f3630538f5a10c7f | barks.16-8a60d302 | npc.occupant.trainer | barking | wasm en-us+m3 p34 s159 | 4.09 |
| 0e505069179974ec | barks.4-e5561161 | npc.occupant.waitress | calling | wasm en-us+f4 p68 s173 ~proud | 3.37 |
| 35f1e2636ecb55e2 | barks.4-e5561161 | npc.occupant.waitress | calling | wasm en-us+f4 p68 s173 ~proud | 3.20 |
| 37c0f8f9ff7bc952 | barks.16-8a60d302 | npc.occupant.waitress | weary | wasm en-us+f4 p68 s173 | 4.44 |
| 58f09c3a9453cbe3 | barks.4-e5561161 | npc.occupant.waitress | low | wasm en-us+f4 p68 s173 | 3.47 |
| 5b5454efcb7c9730 | barks.4-e5561161 | npc.occupant.waitress | brisk | wasm en-us+f4 p68 s173 | 2.70 |
| 5d411899fe0689a8 | barks.16-8a60d302 | npc.occupant.waitress | wry | wasm en-us+f4 p68 s173 | 2.03 |
| 5e13c826446b65a9 | barks.16-8a60d302 | npc.occupant.waitress | wry | wasm en-us+f4 p68 s173 | 3.29 |
| 86816dfbf0000b20 | barks.4-e5561161 | npc.occupant.waitress | brisk | wasm en-us+f4 p68 s173 | 2.80 |
| 9606941beb39245e | barks.16-8a60d302 | npc.occupant.waitress | dry | wasm en-us+f4 p68 s173 | 1.60 |
| 9ef09bef657f2bce | barks.16-8a60d302 | npc.occupant.waitress | brisk | wasm en-us+f4 p68 s173 | 3.06 |
| b4a990e14eac1486 | barks.16-8a60d302 | npc.occupant.waitress | teasing | wasm en-us+f4 p68 s173 ~friendly | 3.12 |
| b6020912aba8e257 | barks.4-e5561161 | npc.occupant.waitress | wry | wasm en-us+f4 p68 s173 | 2.60 |
| c5b79eb6141cb7b5 | barks.16-8a60d302 | npc.occupant.waitress | calm | wasm en-us+f4 p68 s173 ~dry | 4.34 |
| c80783986a23c263 | barks.4-e5561161 | npc.occupant.waitress | low | wasm en-us+f4 p68 s173 | 3.76 |
| cb4afa53a17e1668 | barks.16-8a60d302 | npc.occupant.waitress | dry | wasm en-us+f4 p68 s173 | 2.69 |
| d75adceaa02df199 | barks.4-e5561161 | npc.occupant.waitress | wry | wasm en-us+f4 p68 s173 | 3.52 |
| e3dbafc82862e837 | barks.16-8a60d302 | npc.occupant.waitress | kind | wasm en-us+f4 p68 s173 ~soft | 3.72 |
| 0d2b69d41bd04027 | scenes.7-6036dec4 | npc.off_duty_cop | low | wasm en-us+m2 p41 s169 | 5.57 |
| 13ff95ad8bc212f2 | scenes.7-6036dec4 | npc.off_duty_cop | low | wasm en-us+m2 p41 s169 | 5.02 |
| 173813d62dc9d747 | scenes.0-d32e4d77 | npc.off_duty_cop | friendly | wasm en-us+m2 p41 s169 | 4.73 |
| 7521e6e57eb2b07e | scenes.2-2104109d | npc.off_duty_cop | bitter | wasm en-us+m7 p35 s161 ~sad | 4.45 |
| 78b7a19dae2d5120 | scenes.2-2104109d | npc.off_duty_cop | tired | wasm en-us+m6 p35 s160 | 4.24 |
| 8d97f8f9d87b2104 | scenes.7-6036dec4 | npc.off_duty_cop | proud | wasm en-us+m2 p41 s169 | 6.58 |
| a86e13562dbd96f5 | scenes.7-6036dec4 | npc.off_duty_cop | low | wasm en-us+m2 p41 s169 | 6.33 |
| b2bd42c8df5de9ef | scenes.7-6036dec4 | npc.off_duty_cop | dry | wasm en-us+m2 p41 s169 | 5.01 |
| b526b5122c8474af | scenes.7-6036dec4 | npc.off_duty_cop | dry | wasm en-us+m2 p41 s169 | 5.40 |
| c766764de0e803f4 | scenes.7-6036dec4 | npc.off_duty_cop | low | wasm en-us+m2 p41 s169 | 4.89 |
| dd305912eac0761f | scenes.7-6036dec4 | npc.off_duty_cop | dry | wasm en-us+m2 p41 s169 | 4.11 |
| ea9ba231e2b92c48 | scenes.7-6036dec4 | npc.off_duty_cop | wistful | wasm en-us+m2 p41 s169 ~sad | 6.56 |
| fec3d851471f8994 | scenes.7-6036dec4 | npc.off_duty_cop | dry | wasm en-us+m2 p41 s169 | 5.14 |
| 01a9985d59793f68 | scenes.1-b22ba48f | npc.office_cleaner | gentle | wasm en-us+klatt4 p57 s159 ~soft | 2.67 |
| 1a9c10553f96b02a | scenes.3-73b7f21e | npc.office_cleaner | wry | wasm en-us+klatt p33 s159 | 2.82 |
| 2564e6813bfe7a32 | scenes.2-2104109d | npc.office_cleaner | teasing | wasm en-us+f2 p57 s159 ~friendly | 3.93 |
| 3a2ca6fe8cd1f363 | scenes.7-6036dec4 | npc.office_cleaner | whisper | wasm en-us+klatt3 p37 s164 ~whisper +dir | 6.24 |
| 44421f2f35cf8094 | scenes.1-b22ba48f | npc.office_cleaner | amused | wasm en-us+f2 p49 s144 ~friendly | 4.09 |
| 53cfc700e0a4589f | scenes.1-b22ba48f | npc.office_cleaner | weary | wasm en-us+f2 p57 s159 | 5.74 |
| 71f4904d99171c5a | misc.1-d84ec30a | npc.office_cleaner | whispering | wasm en-us+f4 p61 s163 +dir | 3.38 |
| 75a1a63438d27541 | misc.1-d84ec30a | npc.office_cleaner | whispering | wasm en-us+m2 p37 s163 +dir | 3.07 |
| 76237bd643abefb9 | scenes.3-73b7f21e | npc.office_cleaner | dry | wasm en-us+m4 p25 s144 | 4.72 |
| 7d4b9d2c619a1377 | scenes.3-73b7f21e | npc.office_cleaner | dry | wasm en-us+klatt4 p57 s159 | 3.14 |
| 842438dd1b70ec64 | scenes.2-2104109d | npc.office_cleaner | dry | wasm en-us+klatt4 p49 s144 | 4.07 |
| 8c8b3e0209792ca7 | scenes.2-2104109d | npc.office_cleaner | practical | wasm en-us+klatt4 p49 s144 ~dry | 2.59 |
| 9a9d16040ac10707 | scenes.7-6036dec4 | npc.office_cleaner | tired | wasm en-us+m2 p37 s163 +dir | 2.38 |
| 9c247e88f79d79fd | scenes.1-b22ba48f | npc.office_cleaner | plain | wasm en-us+f2 p57 s159 | 2.00 |
| a15323b355001334 | scenes.1-b22ba48f | npc.office_cleaner | plain | wasm en-us+klatt4 p57 s159 | 3.00 |
| a5c3abee232245e3 | scenes.1-b22ba48f | npc.office_cleaner | dry | wasm en-us+klatt4 p57 s159 | 2.54 |
| bf9f83407fed95cb | scenes.7-6036dec4 | npc.office_cleaner | whisper | wasm en-us+m2 p37 s163 ~whisper +dir | 6.18 |
| cabe73d5935a3600 | scenes.2-2104109d | npc.office_cleaner | weary | wasm en-us+f2 p57 s159 | 3.86 |
| 059a329eae5d6917 | scenes.1-b22ba48f | npc.office_lunch_crowd | curious | wasm en-us+klatt2 p61 s164 ~friendly | 0.94 |
| 14e9d1361da06c71 | scenes.2-2104109d | npc.office_lunch_crowd | factual | wasm en-us+m4 p37 s164 | 4.24 |
| 2d256a07118312cc | mission.5-8fc8b10f | npc.office_lunch_crowd | cold | wasm en-us+f4 p69 s174 | 3.77 |
| 342307fda2381704 | scenes.1-b22ba48f | npc.office_lunch_crowd | pained | wasm en-us+m4 p37 s164 ~weary | 5.19 |
| 47c7b04d80521c3c | scenes.3-73b7f21e | npc.office_lunch_crowd | wistful | wasm en-us+f1 p61 s164 ~sad | 5.11 |
| 54ad521ea476780d | mission.5-8fc8b10f | npc.office_lunch_crowd | relenting | wasm en-us+m2 p45 s174 ~soft | 3.74 |
| 5e340ba8b35f92ef | scenes.1-b22ba48f | npc.office_lunch_crowd | pained | wasm en-us+m4 p37 s164 ~weary | 2.38 |
| 66b87b827da0d721 | scenes.1-b22ba48f | npc.office_lunch_crowd | worried | wasm en-us+f4 p69 s174 | 3.07 |
| 7e024df0a7552e8d | scenes.3-73b7f21e | npc.office_lunch_crowd | dry | wasm en-us+klatt p37 s164 | 2.02 |
| 8098643ba3e47e22 | scenes.1-b22ba48f | npc.office_lunch_crowd | dry | wasm en-us+m7 p50 s165 | 3.45 |
| 869f8279f2084408 | scenes.1-b22ba48f | npc.office_lunch_crowd | content | wasm en-us+f1 p61 s164 | 3.69 |
| 931961a15a70bc6a | scenes.2-2104109d | npc.office_lunch_crowd | sour | wasm en-us+f1 p65 s170 ~annoyed | 4.07 |
| 9db076933f877502 | scenes.2-2104109d | npc.office_lunch_crowd | factual | wasm en-us+m4 p37 s164 | 1.63 |
| a32424421a7ed7cb | scenes.1-b22ba48f | npc.office_lunch_crowd | grave | wasm en-us+klatt p37 s164 | 4.87 |
| b0513b102188b76d | scenes.2-2104109d | npc.office_lunch_crowd | dry | wasm en-us+klatt2 p65 s171 | 2.74 |
| b1990e8554364374 | mission.5-8fc8b10f | npc.office_lunch_crowd | suspicious | wasm en-us+m2 p45 s174 ~worried | 4.05 |
| caf0210c0eb7505f | scenes.2-2104109d | npc.office_lunch_crowd | alarmed | wasm en-us+klatt p37 s164 | 1.68 |
| 02aa1fbc8034a48f | barks.9-8190f059 | npc.office | friendly | wasm en-us+klatt5 p51 s165 | 3.20 |
| 06c74158f97e40ef | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 2.93 |
| 074c8db693d231c1 | barks.9-8190f059 | npc.office | friendly | wasm en-us+klatt5 p51 s165 | 3.48 |
| 0a86608e6e6c4373 | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 2.09 |
| 0b1a5179f86ec11e | barks.9-8190f059 | npc.office | tense | wasm en-us+klatt5 p51 s165 ~worried | 3.46 |
| 0c1c15003f2f3871 | barks.9-8190f059 | npc.office | concerned | wasm en-us+klatt5 p51 s165 | 3.27 |
| 0cc5c1046f6aaf21 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.34 |
| 0e5d2b3799fc45fc | barks.9-8190f059 | npc.office | scared | wasm en-us+klatt5 p51 s165 ~panicked | 1.53 |
| 13620617ae4a7992 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 4.30 |
| 1539f11e1b64b997 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.41 |
| 15f05a5e06fa5fc9 | barks.10-f3bee39c | npc.office | impressed | wasm en-us+klatt5 p51 s165 ~annoyed | 1.94 |
| 16bb2e8eda69f761 | barks.10-f3bee39c | npc.office | suspicious | wasm en-us+klatt5 p51 s165 ~worried | 2.51 |
| 1ad9ef983f8f29ab | barks.10-f3bee39c | npc.office | contemptuous | wasm en-us+klatt5 p51 s165 ~cold | 2.27 |
| 1ba2f6dd9ac30b6e | barks.9-8190f059 | npc.office | scared | wasm en-us+klatt5 p51 s165 ~panicked | 3.26 |
| 1db2aa83ada38822 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 2.66 |
| 1f03ed456fce1614 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.47 |
| 1f413a3936267808 | barks.9-8190f059 | npc.office | indignant | wasm en-us+klatt5 p51 s165 ~annoyed | 3.50 |
| 293c1db8f1f1b1ab | barks.10-f3bee39c | npc.office | dry | wasm en-us+klatt5 p51 s165 | 3.74 |
| 29d611fcc3e76627 | barks.10-f3bee39c | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.63 |
| 2abd0503973704ca | barks.9-8190f059 | npc.office | alarmed | wasm en-us+klatt5 p51 s165 | 2.40 |
| 2d70546d503d9754 | barks.9-8190f059 | npc.office | scared | wasm en-us+klatt5 p51 s165 ~panicked | 2.71 |
| 2e3dead9b784ac80 | barks.9-8190f059 | npc.office | brisk | wasm en-us+klatt5 p51 s165 | 1.97 |
| 30a657ff17869eaa | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 4.39 |
| 35b1223383d4bca0 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.97 |
| 36242d6ee4676a75 | barks.9-8190f059 | npc.office | softening | wasm en-us+klatt5 p51 s165 ~soft | 4.18 |
| 3627ca0e5fc940d5 | barks.10-f3bee39c | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 3.54 |
| 36da195198d8227e | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.33 |
| 38b0eed0616d32e3 | barks.10-f3bee39c | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.25 |
| 38be5cc414813055 | barks.9-8190f059 | npc.office | alarmed | wasm en-us+klatt5 p51 s165 | 1.85 |
| 398e0d1c733c02d7 | barks.9-8190f059 | npc.office | tired | wasm en-us+klatt5 p51 s165 | 5.54 |
| 3a2629414047c01a | barks.9-8190f059 | npc.office | alarmed | wasm en-us+klatt5 p51 s165 | 2.37 |
| 3a44c6154d225e68 | barks.9-8190f059 | npc.office | hurt | wasm en-us+klatt5 p51 s165 ~sad | 4.72 |
| 3c9542f12bd4cf2e | barks.9-8190f059 | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 3.35 |
| 3da88f7c3d20a021 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.19 |
| 43db4bd5f3284b08 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 2.79 |
| 44c8a93fa00a9a7c | barks.9-8190f059 | npc.office | angry | wasm en-us+klatt5 p51 s165 | 2.54 |
| 4a872e1807d08a3f | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 2.68 |
| 4afe08dc8129d13b | barks.9-8190f059 | npc.office | provoking | wasm en-us+klatt5 p51 s165 ~angry | 3.01 |
| 4f983b757a19a714 | barks.10-f3bee39c | npc.office | appraising | wasm en-us+klatt5 p51 s165 | 3.73 |
| 53662b75ccac4696 | barks.9-8190f059 | npc.office | angry | wasm en-us+klatt5 p51 s165 | 1.97 |
| 53d11a276bdd6730 | barks.9-8190f059 | npc.office | low | wasm en-us+klatt5 p51 s165 | 5.16 |
| 550c853498d63675 | barks.9-8190f059 | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 3.48 |
| 562458e07e94f33d | barks.9-8190f059 | npc.office | whispering | wasm en-us+klatt5 p51 s165 | 3.38 |
| 56dafb4e8ce80e57 | barks.10-f3bee39c | npc.office | envious | wasm en-us+klatt5 p51 s165 | 2.65 |
| 58ac0f4563efb570 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 2.35 |
| 5b63a067a0de6296 | barks.9-8190f059 | npc.office | scared | wasm en-us+klatt5 p51 s165 ~panicked | 2.25 |
| 5df7397ccd5515a1 | barks.9-8190f059 | npc.office | brisk | wasm en-us+klatt5 p51 s165 | 3.66 |
| 5f6a0aa176a78b7a | barks.9-8190f059 | npc.office | formal | wasm en-us+klatt5 p51 s165 | 2.58 |
| 5fcf210ba59e5758 | barks.9-8190f059 | npc.office | sympathetic | wasm en-us+klatt5 p51 s165 | 3.63 |
| 6022ad2f95892f82 | barks.9-8190f059 | npc.office | hushed | wasm en-us+klatt5 p51 s165 | 3.86 |
| 62e13da9adb4067c | barks.9-8190f059 | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 3.13 |
| 65ae893bee84ff38 | barks.10-f3bee39c | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 2.79 |
| 66e2c1c27793a805 | barks.9-8190f059 | npc.office | weary | wasm en-us+klatt5 p51 s165 | 4.10 |
| 699e2af8f9354c89 | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 3.66 |
| 6b5cfd50466c5a6f | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 2.93 |
| 6fc254b90bdafaaa | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 3.07 |
| 7008b5e57d09c59c | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 3.14 |
| 7144906f1ac448e8 | barks.9-8190f059 | npc.office | startled | wasm en-us+klatt5 p51 s165 | 3.55 |
| 71ac705b2b5f0022 | barks.9-8190f059 | npc.office | shaken | wasm en-us+klatt5 p51 s165 ~worried | 3.30 |
| 71b228a99e8f4a60 | barks.9-8190f059 | npc.office | smug | wasm en-us+klatt5 p51 s165 | 5.08 |
| 72fccf66b534efef | barks.9-8190f059 | npc.office | brisk | wasm en-us+klatt5 p51 s165 | 2.08 |
| 733c54486e858c67 | barks.10-f3bee39c | npc.office | whispering | wasm en-us+klatt5 p51 s165 | 2.56 |
| 734ed64fac20e94c | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 2.97 |
| 787c5e03e83e5774 | barks.9-8190f059 | npc.office | scared | wasm en-us+klatt5 p51 s165 ~panicked | 2.42 |
| 7ec75d00f17ab293 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.96 |
| 804836e498864d1b | barks.10-f3bee39c | npc.office | envious | wasm en-us+klatt5 p51 s165 | 3.58 |
| 81a5199bca42a680 | barks.9-8190f059 | npc.office | worried | wasm en-us+klatt5 p51 s165 | 2.67 |
| 836854c3d15c067c | barks.9-8190f059 | npc.office | startled | wasm en-us+klatt5 p51 s165 | 2.54 |
| 8612d97244e3e3ed | barks.9-8190f059 | npc.office | brisk | wasm en-us+klatt5 p51 s165 | 3.16 |
| 888f43b0306986f7 | barks.10-f3bee39c | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 2.91 |
| 8ac0c70e445ae3a7 | barks.9-8190f059 | npc.office | weary | wasm en-us+klatt5 p51 s165 | 3.28 |
| 8f93d7e9f3f2a578 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 1.32 |
| 905a2acacf927013 | barks.9-8190f059 | npc.office | sour | wasm en-us+klatt5 p51 s165 ~annoyed | 2.61 |
| 909ee032c2a45a01 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 2.47 |
| 90a79fe6f229ce79 | barks.9-8190f059 | npc.office | grateful | wasm en-us+klatt5 p51 s165 ~soft | 3.93 |
| 921538f58fa23244 | barks.9-8190f059 | npc.office | weary | wasm en-us+klatt5 p51 s165 | 3.94 |
| 934cca97555005c0 | barks.9-8190f059 | npc.office | cold | wasm en-us+klatt5 p51 s165 | 3.35 |
| 94b6e1135c545f7a | barks.10-f3bee39c | npc.office | hushed | wasm en-us+klatt5 p51 s165 | 2.31 |
| 9b197b6820562095 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.21 |
| 9bdc83845358b181 | barks.9-8190f059 | npc.office | startled | wasm en-us+klatt5 p51 s165 | 1.91 |
| 9c4383fb44da1962 | barks.9-8190f059 | npc.office | scared | wasm en-us+klatt5 p51 s165 ~panicked | 2.16 |
| 9f3641843fcf0367 | barks.9-8190f059 | npc.office | low | wasm en-us+klatt5 p51 s165 | 3.65 |
| 9ff0f2f8872e6a2d | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 5.49 |
| a15a46bded68f5cc | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 3.51 |
| a1762f879c583592 | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 2.34 |
| a3f4329a82c11d97 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 3.55 |
| a88f01872647a7ca | barks.9-8190f059 | npc.office | grudging | wasm en-us+klatt5 p51 s165 ~dry | 2.60 |
| ae8d6e802baea035 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 0.70 |
| b10be1c0d3465035 | barks.9-8190f059 | npc.office | angry | wasm en-us+klatt5 p51 s165 | 3.07 |
| b2f2a95d3d079638 | barks.9-8190f059 | npc.office | furious | wasm en-us+klatt5 p51 s165 ~angry | 2.25 |
| b559ddac082c29c1 | barks.9-8190f059 | npc.office | sly | wasm en-us+klatt5 p51 s165 ~quiet | 3.53 |
| b97b506ae1f2d729 | barks.9-8190f059 | npc.office | shaken | wasm en-us+klatt5 p51 s165 ~worried | 2.49 |
| bd611744ef1b3843 | barks.9-8190f059 | npc.office | tired | wasm en-us+klatt5 p51 s165 | 4.21 |
| c04917e4afa5e091 | barks.9-8190f059 | npc.office | smug | wasm en-us+klatt5 p51 s165 | 3.97 |
| c1256a8a419fa791 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.49 |
| c1f521e0a2e2053f | barks.9-8190f059 | npc.office | concerned | wasm en-us+klatt5 p51 s165 | 3.50 |
| c221003cecad56d5 | barks.9-8190f059 | npc.office | polite | wasm en-us+klatt5 p51 s165 ~friendly | 3.46 |
| c4581e0270956f89 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 4.59 |
| c6b4f4ad891430f6 | barks.10-f3bee39c | npc.office | nervous | wasm en-us+klatt5 p51 s165 ~worried | 2.86 |
| cb9ad6db4f1c3efc | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.17 |
| cd12455787892704 | barks.9-8190f059 | npc.office | hushed | wasm en-us+klatt5 p51 s165 | 3.07 |
| cd8dd667ff3cad68 | barks.10-f3bee39c | npc.office | dry | wasm en-us+klatt5 p51 s165 | 1.88 |
| cec8b9596714a9b2 | barks.9-8190f059 | npc.office | weary | wasm en-us+klatt5 p51 s165 | 3.85 |
| d1190fb786d50904 | barks.9-8190f059 | npc.office | low | wasm en-us+klatt5 p51 s165 | 4.65 |
| d24cd92f0b52f64e | barks.9-8190f059 | npc.office | tired | wasm en-us+klatt5 p51 s165 | 4.81 |
| d29531bf5413ad6e | barks.9-8190f059 | npc.office | tense | wasm en-us+klatt5 p51 s165 ~worried | 2.99 |
| d37770e0fe511a6d | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 2.49 |
| d3d5e65a315a5bb9 | barks.9-8190f059 | npc.office | worried | wasm en-us+klatt5 p51 s165 | 3.55 |
| d42581e50d3bcbc4 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 4.54 |
| d478becc06e57ce3 | barks.9-8190f059 | npc.office | brisk | wasm en-us+klatt5 p51 s165 | 4.49 |
| d747765c634737d3 | barks.10-f3bee39c | npc.office | wry | wasm en-us+klatt5 p51 s165 | 3.67 |
| d7691cb719634a20 | barks.9-8190f059 | npc.office | indignant | wasm en-us+klatt5 p51 s165 ~annoyed | 2.52 |
| d7dfffc8eefae6f3 | barks.9-8190f059 | npc.office | cold | wasm en-us+klatt5 p51 s165 | 2.78 |
| d8146688effb8091 | barks.10-f3bee39c | npc.office | puzzled | wasm en-us+klatt5 p51 s165 ~worried | 3.99 |
| d91c1f202c8f38b7 | barks.10-f3bee39c | npc.office | tense | wasm en-us+klatt5 p51 s165 ~worried | 3.07 |
| dc54cee5c2ff6842 | barks.9-8190f059 | npc.office | alarmed | wasm en-us+klatt5 p51 s165 | 3.09 |
| dec7e06533d9b740 | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 3.41 |
| df82cdd80ee5a985 | barks.9-8190f059 | npc.office | friendly | wasm en-us+klatt5 p51 s165 | 2.02 |
| e154306ee2870a97 | barks.10-f3bee39c | npc.office | puzzled | wasm en-us+klatt5 p51 s165 ~worried | 3.52 |
| e183f4935be3b740 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 2.47 |
| e2012b2f6e63a506 | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 3.70 |
| e63649ff5984da76 | barks.9-8190f059 | npc.office | alarmed | wasm en-us+klatt5 p51 s165 | 2.61 |
| e9dc415c43ae0393 | barks.9-8190f059 | npc.office | dry | wasm en-us+klatt5 p51 s165 | 3.88 |
| f10884734ff04e4c | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 3.46 |
| f219af5ae5c8c11d | barks.9-8190f059 | npc.office | friendly | wasm en-us+klatt5 p51 s165 | 3.80 |
| f2c079da05440d11 | barks.9-8190f059 | npc.office | cold | wasm en-us+klatt5 p51 s165 | 2.89 |
| f3b5cb3d0262c320 | barks.9-8190f059 | npc.office | angry | wasm en-us+klatt5 p51 s165 | 2.97 |
| f3fc352298e1b221 | barks.9-8190f059 | npc.office | wry | wasm en-us+klatt5 p51 s165 | 4.28 |
| f625fd078c3c9176 | barks.10-f3bee39c | npc.office | dry | wasm en-us+klatt5 p51 s165 | 2.17 |
| f7bdb7b57911658a | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 2.64 |
| f89a1f64fa0074b3 | barks.9-8190f059 | npc.office | startled | wasm en-us+klatt5 p51 s165 | 3.10 |
| f930059b14e9501a | barks.9-8190f059 | npc.office | startled | wasm en-us+klatt5 p51 s165 | 1.47 |
| f969983ea489678b | barks.9-8190f059 | npc.office | startled | wasm en-us+klatt5 p51 s165 | 2.52 |
| fbd5e6e834ed22ed | barks.9-8190f059 | npc.office | tired | wasm en-us+klatt5 p51 s165 | 3.93 |
| fcc766d3884485ea | barks.9-8190f059 | npc.office | annoyed | wasm en-us+klatt5 p51 s165 | 3.96 |
| fe4e7d79173bd2ce | barks.9-8190f059 | npc.office | tired | wasm en-us+m1 p42 s171 | 6.00 |
| ff3f1a843b8310ff | barks.9-8190f059 | npc.office | furious | wasm en-us+klatt5 p51 s165 ~angry | 2.40 |
| 68d03de09f860709 | scenes.0-d32e4d77 | npc.parish_priest | hopeful | wasm en-us+klatt3 p37 s164 ~soft | 5.67 |
| d25e0910ad1e1fab | scenes.0-d32e4d77 | npc.parish_priest | dry | wasm en-us+klatt3 p37 s164 | 4.61 |
| 2132376ded2c7f74 | misc.1-d84ec30a | npc.park_dealer | winded | wasm en-us+klatt4 p66 s171 ~urgent | 2.52 |
| 65e94d110ef09d3c | scenes.7-6036dec4 | npc.park_dealer | wounded | wasm en-us+m1 p42 s170 | 1.49 |
| 2125b14ce9e896f5 | scenes.2-2104109d | npc.park_sleeper | precise | wasm en-us+m2 p36 s158 ~crisp | 4.07 |
| 406283ed8eb8aef2 | misc.1-d84ec30a | npc.park_sleeper | proud | wasm en-us+klatt2 p67 s172 | 2.18 |
| 437cdbf1734a8424 | tails.0-87e48ebf | npc.park_sleeper | serene | wasm en-us+klatt4 p67 s171 ~soft | 6.22 |
| 62b92cc2e1e29123 | scenes.2-2104109d | npc.park_sleeper | precise | wasm en-us+m2 p36 s158 ~crisp | 1.96 |
| a7681a75d38783dc | tails.0-87e48ebf | npc.park_sleeper | serene | wasm en-us+klatt4 p67 s171 ~soft | 6.57 |
| aa5e36bcfcf70ddf | scenes.4-096642da | npc.park_sleeper | angry | wasm en-us+klatt2 p67 s172 | 2.18 |
| d93d2cbf45746088 | scenes.4-096642da | npc.park_sleeper | angry | wasm en-us+m4 p43 s172 | 2.70 |
| de25d82c3ae6320d | scenes.2-2104109d | npc.park_sleeper | grumpy | wasm en-us+m2 p36 s158 ~annoyed | 3.17 |
| 07491945fd68020a | barks.10-f3bee39c | npc.park | angry | wasm en-us+klatt5 p39 s159 | 2.73 |
| 08c70377182e5dda | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.30 |
| 0b27bbf39c8a9dc0 | barks.10-f3bee39c | npc.park | low | wasm en-us+klatt5 p39 s159 | 3.36 |
| 0e00ee02fed76693 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 4.11 |
| 10d069b1928a5eb6 | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 1.99 |
| 13448553c76e235a | barks.10-f3bee39c | npc.park | tired | wasm en-us+klatt5 p39 s159 | 3.71 |
| 13e100c75a900e78 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.11 |
| 153495f28117cb2d | barks.11-f31f44da | npc.park | hushed | wasm en-us+klatt5 p39 s159 | 3.20 |
| 170947f04f53f273 | barks.10-f3bee39c | npc.park | tired | wasm en-us+klatt5 p39 s159 | 3.73 |
| 1752803770bd649c | barks.10-f3bee39c | npc.park | grateful | wasm en-us+klatt5 p39 s159 ~soft | 3.98 |
| 1cebd9ce7596220f | barks.10-f3bee39c | npc.park | alarmed | wasm en-us+klatt5 p39 s159 | 2.38 |
| 1d3f4108112da273 | barks.10-f3bee39c | npc.park | weary | wasm en-us+klatt5 p39 s159 | 4.49 |
| 1f172180210c36fb | barks.10-f3bee39c | npc.park | hushed | wasm en-us+klatt5 p39 s159 | 2.74 |
| 219e3054a79d236b | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.45 |
| 2c462be5fdb8fe96 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 2.05 |
| 2ea7325ff3c51ed8 | barks.10-f3bee39c | npc.park | angry | wasm en-us+klatt5 p39 s159 | 2.00 |
| 3391358e13a73e23 | barks.10-f3bee39c | npc.park | friendly | wasm en-us+klatt5 p39 s159 | 2.52 |
| 353434b6a88fd379 | barks.10-f3bee39c | npc.park | sour | wasm en-us+klatt5 p39 s159 ~annoyed | 1.92 |
| 35adaee450b96d15 | barks.10-f3bee39c | npc.park | tired | wasm en-us+klatt5 p39 s159 | 3.36 |
| 35c32f462b91a75d | barks.10-f3bee39c | npc.park | weary | wasm en-us+klatt5 p39 s159 | 5.83 |
| 39df568916d87288 | barks.10-f3bee39c | npc.park | furious | wasm en-us+klatt5 p39 s159 ~angry | 3.26 |
| 3c7fef512de010ee | barks.10-f3bee39c | npc.park | hurt | wasm en-us+klatt5 p39 s159 ~sad | 3.30 |
| 3d4b8132b3c8d0bd | barks.10-f3bee39c | npc.park | scared | wasm en-us+klatt5 p39 s159 ~panicked | 1.96 |
| 425dad8aa87d67cd | barks.10-f3bee39c | npc.park | weary | wasm en-us+klatt5 p39 s159 | 3.43 |
| 47cc41dfefcc1176 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 4.75 |
| 4bd51184ee879813 | barks.10-f3bee39c | npc.park | nervous | wasm en-us+klatt5 p39 s159 ~worried | 3.94 |
| 4dadaab166e32aea | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.46 |
| 53f13cca0cb7eed9 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.29 |
| 5700751477765e57 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.21 |
| 57a5837ddc056de6 | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.17 |
| 57e3fb1a4b1a6093 | barks.10-f3bee39c | npc.park | low | wasm en-us+klatt5 p39 s159 | 4.00 |
| 5acf090885c4a98b | barks.11-f31f44da | npc.park | weary | wasm en-us+klatt5 p39 s159 | 3.35 |
| 5f14143d201b2066 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 4.58 |
| 5fd3be133ac07334 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 2.92 |
| 614f42a726b49e0c | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 4.50 |
| 643da4d60f870233 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.01 |
| 64cd1bc7476689b4 | barks.10-f3bee39c | npc.park | softening | wasm en-us+klatt5 p39 s159 ~soft | 4.80 |
| 66e8f01fbedf2daa | barks.10-f3bee39c | npc.park | scared | wasm en-us+klatt5 p39 s159 ~panicked | 2.98 |
| 6a69a5271ea78642 | barks.10-f3bee39c | npc.park | scared | wasm en-us+klatt5 p39 s159 ~panicked | 2.74 |
| 6b06d12d692ee40a | barks.11-f31f44da | npc.park | dry | wasm en-us+klatt5 p39 s159 | 4.24 |
| 6b0bf69d791725f0 | barks.11-f31f44da | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.68 |
| 6f1d9997927bb532 | barks.10-f3bee39c | npc.park | low | wasm en-us+klatt5 p39 s159 | 4.44 |
| 71f00f713b4b4f90 | barks.10-f3bee39c | npc.park | grudging | wasm en-us+klatt5 p39 s159 ~dry | 2.92 |
| 764b501f2205fe42 | barks.10-f3bee39c | npc.park | whispering | wasm en-us+klatt5 p39 s159 | 2.01 |
| 7b8b5ea98be1ee3e | barks.11-f31f44da | npc.park | contemptuous | wasm en-us+klatt5 p39 s159 ~cold | 1.69 |
| 7f9e33bc41aaef8b | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 2.17 |
| 804793d6a975f7cf | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.62 |
| 80ae4236c808b8cd | barks.10-f3bee39c | npc.park | concerned | wasm en-us+klatt5 p39 s159 | 2.77 |
| 813c716c52407e5f | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.82 |
| 85091f23d2fc6462 | barks.10-f3bee39c | npc.park | provoking | wasm en-us+klatt5 p39 s159 ~angry | 3.00 |
| 85878a201f8bbc0f | barks.11-f31f44da | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.28 |
| 88a4f293f3ede8ca | barks.10-f3bee39c | npc.park | shaken | wasm en-us+klatt5 p39 s159 ~worried | 3.28 |
| 8a3bf6438fc3a18a | barks.10-f3bee39c | npc.park | friendly | wasm en-us+klatt5 p39 s159 | 2.78 |
| 8ba8c91c122355a5 | barks.10-f3bee39c | npc.park | nervous | wasm en-us+klatt5 p39 s159 ~worried | 3.17 |
| 8d3d1f19a611ba40 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.90 |
| 8e2484d5c41934c0 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.44 |
| 8e992ce6746fb19f | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 2.85 |
| 966894126d803d3f | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.83 |
| 96c46b2b4edb3a48 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.83 |
| 972625dd92b394e8 | barks.11-f31f44da | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.91 |
| 9c22a2c0f552a817 | barks.10-f3bee39c | npc.park | cheerful | wasm en-us+klatt5 p39 s159 | 2.06 |
| a135cc43428a5454 | barks.10-f3bee39c | npc.park | sour | wasm en-us+klatt5 p39 s159 ~annoyed | 2.84 |
| a1e04a1eaf4a72db | barks.10-f3bee39c | npc.park | tired | wasm en-us+klatt5 p39 s159 | 3.30 |
| a284c8ec4e72b26f | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.00 |
| a68b20a2b0fdc769 | barks.10-f3bee39c | npc.park | easy | wasm en-us+klatt5 p39 s159 | 4.65 |
| a6ae1782c0223115 | barks.11-f31f44da | npc.park | dry | wasm en-us+klatt5 p39 s159 | 2.98 |
| a7e1d5c1bf30edf8 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.76 |
| aa834d3ff5e29f6a | barks.10-f3bee39c | npc.park | nervous | wasm en-us+klatt5 p39 s159 ~worried | 3.04 |
| acee30d25a8552b5 | barks.10-f3bee39c | npc.park | tense | wasm en-us+klatt5 p39 s159 ~worried | 3.24 |
| adc6678c5f35b199 | barks.10-f3bee39c | npc.park | tired | wasm en-us+klatt5 p39 s159 | 4.20 |
| ae407759dd90db66 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.82 |
| b22bfae517669a2c | barks.10-f3bee39c | npc.park | low | wasm en-us+klatt5 p39 s159 | 4.24 |
| b4a73241411995fe | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.34 |
| b530c017cbbb712e | barks.10-f3bee39c | npc.park | furious | wasm en-us+klatt5 p39 s159 ~angry | 2.24 |
| b5b0a503a2c2b2ec | barks.10-f3bee39c | npc.park | angry | wasm en-us+klatt5 p39 s159 | 2.62 |
| b9f0b0dae908bf6b | barks.10-f3bee39c | npc.park | startled | wasm en-us+klatt5 p39 s159 | 2.85 |
| bec44544ad1aa8b1 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.91 |
| bf9df92c91f77073 | barks.10-f3bee39c | npc.park | friendly | wasm en-us+klatt5 p39 s159 | 3.65 |
| bfe1dd18f66d04f9 | barks.10-f3bee39c | npc.park | weary | wasm en-us+klatt5 p39 s159 | 4.65 |
| c161ce62dcf1d5c7 | barks.10-f3bee39c | npc.park | alarmed | wasm en-us+klatt5 p39 s159 | 1.87 |
| c2a848cc4d764ab9 | barks.10-f3bee39c | npc.park | tense | wasm en-us+klatt5 p39 s159 ~worried | 3.22 |
| c3c66961d67edad4 | barks.10-f3bee39c | npc.park | startled | wasm en-us+klatt5 p39 s159 | 2.79 |
| c47f52986ab423e1 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 4.24 |
| c5c8b38db0167748 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 1.68 |
| c8021c4b87ffd0a8 | barks.10-f3bee39c | npc.park | wry | wasm en-us+klatt5 p39 s159 | 3.78 |
| c920c724855f1a4d | barks.10-f3bee39c | npc.park | tired | wasm en-us+klatt5 p39 s159 | 5.92 |
| caa0943fc582ddd2 | barks.11-f31f44da | npc.park | tense | wasm en-us+klatt5 p39 s159 ~worried | 3.12 |
| ce7bf0c88bf18c4f | barks.10-f3bee39c | npc.park | cold | wasm en-us+klatt5 p39 s159 | 3.64 |
| d0fbd087647ca3b0 | barks.10-f3bee39c | npc.park | hurt | wasm en-us+klatt5 p39 s159 ~sad | 4.63 |
| d1e3e0dd598d93de | barks.11-f31f44da | npc.park | impressed | wasm en-us+klatt5 p39 s159 ~annoyed | 2.77 |
| d272ea8c6afa8d6f | barks.10-f3bee39c | npc.park | hushed | wasm en-us+klatt5 p39 s159 | 3.53 |
| d3c6f21c29572fdb | barks.11-f31f44da | npc.park | suspicious | wasm en-us+klatt5 p39 s159 ~worried | 3.08 |
| d418814f02cd157e | barks.10-f3bee39c | npc.park | low | wasm en-us+klatt5 p39 s159 | 5.96 |
| d4b0a586fba72cab | barks.10-f3bee39c | npc.park | furious | wasm en-us+klatt5 p39 s159 ~angry | 3.75 |
| d60d8a58687499bb | barks.10-f3bee39c | npc.park | kind | wasm en-us+klatt5 p39 s159 ~soft | 4.27 |
| d6abce0ac251605b | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.30 |
| d708d510a2616f99 | barks.11-f31f44da | npc.park | dry | wasm en-us+klatt5 p39 s159 | 2.53 |
| da6a61257cb69c26 | barks.10-f3bee39c | npc.park | scared | wasm en-us+klatt5 p39 s159 ~panicked | 3.40 |
| dd373cd906f038f2 | barks.10-f3bee39c | npc.park | annoyed | wasm en-us+klatt5 p39 s159 | 2.47 |
| dd7b8a6fe0b12d02 | barks.10-f3bee39c | npc.park | hushed | wasm en-us+klatt5 p39 s159 | 1.43 |
| df2a5d565937efaf | barks.10-f3bee39c | npc.park | worried | wasm en-us+klatt5 p39 s159 | 2.38 |
| e2ac1a750c453490 | barks.10-f3bee39c | npc.park | grumbling | wasm en-us+klatt5 p39 s159 ~annoyed | 3.75 |
| e850d7646e9448d1 | barks.10-f3bee39c | npc.park | low | wasm en-us+klatt5 p39 s159 | 5.06 |
| e87ad843ba418c16 | barks.11-f31f44da | npc.park | low | wasm en-us+klatt5 p39 s159 | 4.59 |
| ea909836b1f9fb93 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 4.02 |
| ebe4e7377356fe24 | barks.10-f3bee39c | npc.park | dry | wasm en-us+klatt5 p39 s159 | 3.98 |
| ee284fedd4dcb598 | barks.10-f3bee39c | npc.park | startled | wasm en-us+klatt5 p39 s159 | 2.73 |
| f16cbffc94f89c27 | barks.10-f3bee39c | npc.park | startled | wasm en-us+klatt5 p39 s159 | 2.24 |
| f17a2d69a17755e4 | barks.10-f3bee39c | npc.park | shaken | wasm en-us+klatt5 p39 s159 ~worried | 1.94 |
| f70caca0dbe97679 | barks.10-f3bee39c | npc.park | scared | wasm en-us+klatt5 p39 s159 ~panicked | 2.60 |
| 051954b67e719c41 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m1 p40 s168 | 0.64 |
| 2030dfda39d479bb | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m1 p40 s168 | 1.23 |
| 3079008a88978745 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m2 p41 s168 | 1.68 |
| 44e7246f789e5356 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m1 p40 s168 | 0.33 |
| 464a287934aa6ed4 | misc.2-01910257 | npc.passerby_witness | dry | wasm en-us+klatt6 p49 s164 | 2.90 |
| 4ea3bc45175f46ae | misc.2-01910257 | npc.passerby_witness | weary | wasm en-us+klatt6 p49 s164 | 2.59 |
| 76d13f7652bde4bd | misc.2-01910257 | npc.passerby_witness | alarmed | wasm en-us+klatt6 p49 s164 | 1.20 |
| 7d68c27be66fcab4 | misc.3-3eb9ea71 | npc.passerby_witness | neutral | wasm en-us+klatt6 p49 s164 | 3.57 |
| 923d9e66b45b6fb7 | misc.2-01910257 | npc.passerby_witness | helpful | wasm en-us+klatt6 p49 s164 ~friendly | 4.11 |
| 9e661f5f6b94e0d2 | scenes.3-73b7f21e | npc.passerby_witness | curious | wasm en-us+m1 p40 s168 ~friendly | 0.59 |
| 9eeb076366faccd0 | misc.2-01910257 | npc.passerby_witness | scared | wasm en-us+klatt6 p49 s164 ~panicked | 2.33 |
| a1db885afb24d66f | scenes.3-73b7f21e | npc.passerby_witness | curious | wasm en-us+m2 p41 s168 ~friendly | 2.90 |
| abb3a5385ec76691 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m1 p40 s168 | 0.76 |
| bab0c231ba88ad38 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m2 p41 s168 | 1.68 |
| d82bbccfe92a5e34 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m2 p41 s168 | 1.83 |
| dd539baca5445687 | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m1 p40 s168 | 2.73 |
| e9a18721cbc858bc | misc.2-01910257 | npc.passerby_witness | flat | wasm en-us+klatt6 p49 s164 | 2.15 |
| f44d37390dca3be2 | misc.2-01910257 | npc.passerby_witness | worried | wasm en-us+klatt6 p49 s164 | 2.87 |
| fd98b600fe068a85 | misc.2-01910257 | npc.passerby_witness | concerned | wasm en-us+klatt6 p49 s164 | 3.04 |
| fdced0ee6fbae2cf | scenes.1-b22ba48f | npc.passerby_witness | plain | wasm en-us+m1 p40 s168 | 1.85 |
| 05091b34b95351f1 | barks.11-f31f44da | npc.passerby | neutral | wasm en-us+klatt6 p53 s167 | 0.48 |
| 0c4e548023ce347f | barks.11-f31f44da | npc.passerby | contemptuous | wasm en-us+klatt6 p53 s167 ~cold | 1.86 |
| 10fbc30e43a610ff | barks.11-f31f44da | npc.passerby | tense | wasm en-us+klatt6 p53 s167 ~worried | 2.53 |
| 111daebc6d339ab9 | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 2.44 |
| 15807a92103497af | barks.11-f31f44da | npc.passerby | hushed | wasm en-us+klatt6 p53 s167 | 3.39 |
| 15aff40165af79a4 | barks.11-f31f44da | npc.passerby | nervous | wasm en-us+klatt6 p53 s167 ~worried | 3.19 |
| 20e5c886d840cc37 | barks.11-f31f44da | npc.passerby | wistful | wasm en-us+klatt6 p53 s167 ~sad | 2.91 |
| 2322ce16793c2645 | barks.11-f31f44da | npc.passerby | alarmed | wasm en-us+klatt6 p53 s167 | 2.95 |
| 247aadbd6cf1e1b0 | barks.11-f31f44da | npc.passerby | brisk | wasm en-us+klatt6 p53 s167 | 3.65 |
| 24e83a20d22d1189 | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 1.17 |
| 25b2821383323ea0 | barks.11-f31f44da | npc.passerby | sour | wasm en-us+klatt6 p53 s167 ~annoyed | 2.47 |
| 2a48397c2bcfb5f1 | barks.11-f31f44da | npc.passerby | easy | wasm en-us+klatt6 p53 s167 | 2.38 |
| 3049d71dd6b29b3c | barks.11-f31f44da | npc.passerby | whispering | wasm en-us+klatt6 p53 s167 | 2.46 |
| 33fee43738a29a08 | barks.11-f31f44da | npc.passerby | nervous | wasm en-us+klatt6 p53 s167 ~worried | 2.13 |
| 3ca75c18d67d30eb | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 3.10 |
| 47cc1355409cf780 | barks.11-f31f44da | npc.passerby | impressed | wasm en-us+klatt6 p53 s167 ~annoyed | 2.54 |
| 47f34f1a88703151 | barks.11-f31f44da | npc.passerby | wry | wasm en-us+klatt6 p53 s167 | 3.39 |
| 49f3aecc73c25d63 | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 3.19 |
| 4d93f43ffb30c1fe | barks.11-f31f44da | npc.passerby | shaken | wasm en-us+klatt6 p53 s167 ~worried | 2.09 |
| 545987acb231a57f | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 1.97 |
| 6150c80ce7275061 | barks.11-f31f44da | npc.passerby | curious | wasm en-us+klatt6 p53 s167 ~friendly | 2.70 |
| 685ed3add4ff90bc | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 2.75 |
| 768c30269f4d9911 | barks.11-f31f44da | npc.passerby | contemptuous | wasm en-us+klatt6 p53 s167 ~cold | 2.61 |
| 7b1015c1043626b8 | barks.11-f31f44da | npc.passerby | hushed | wasm en-us+klatt6 p53 s167 | 2.40 |
| 85067649e1695402 | barks.11-f31f44da | npc.passerby | tense | wasm en-us+klatt6 p53 s167 ~worried | 1.77 |
| 8cc6338a1d0676d3 | barks.11-f31f44da | npc.passerby | sour | wasm en-us+klatt6 p53 s167 ~annoyed | 2.72 |
| 8db76ca03d588ff5 | barks.11-f31f44da | npc.passerby | weary | wasm en-us+klatt6 p53 s167 | 2.59 |
| 90b684f50944d810 | barks.11-f31f44da | npc.passerby | weary | wasm en-us+klatt6 p53 s167 | 3.45 |
| 96a784c069e58fd7 | barks.11-f31f44da | npc.passerby | nervous | wasm en-us+klatt6 p53 s167 ~worried | 2.49 |
| 9a2db9c5e74a9570 | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 1.90 |
| b7ca9b9efa4ae00f | barks.11-f31f44da | npc.passerby | shaken | wasm en-us+klatt6 p53 s167 ~worried | 2.07 |
| bc7755d0e2d0ba31 | barks.11-f31f44da | npc.passerby | concerned | wasm en-us+klatt6 p53 s167 | 2.16 |
| bec4611c34a7a34b | barks.11-f31f44da | npc.passerby | furious | wasm en-us+klatt6 p53 s167 ~angry | 2.05 |
| c09311be3152869d | barks.11-f31f44da | npc.passerby | sour | wasm en-us+klatt6 p53 s167 ~annoyed | 1.97 |
| c11d6ffefe85bae5 | barks.11-f31f44da | npc.passerby | nosy | wasm en-us+klatt6 p53 s167 | 2.78 |
| c3e63f5d39ba736e | barks.11-f31f44da | npc.passerby | alarmed | wasm en-us+klatt6 p53 s167 | 3.18 |
| c889e42957572328 | barks.11-f31f44da | npc.passerby | weary | wasm en-us+klatt6 p53 s167 | 4.29 |
| cdf4cab6541ebd27 | barks.11-f31f44da | npc.passerby | sympathetic | wasm en-us+klatt6 p53 s167 | 2.87 |
| d4217c275c158224 | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 2.32 |
| e4b8f022ae269f13 | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 1.51 |
| e88a6bd40e696953 | barks.11-f31f44da | npc.passerby | grudging | wasm en-us+klatt6 p53 s167 ~dry | 3.07 |
| eadd85d912b8a296 | barks.11-f31f44da | npc.passerby | admiring | wasm en-us+klatt6 p53 s167 | 2.93 |
| f0b8cd0496d04ce3 | barks.11-f31f44da | npc.passerby | tense | wasm en-us+klatt6 p53 s167 ~worried | 1.59 |
| f1d4bc32953f289d | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 2.54 |
| f2a1d593844bced0 | barks.11-f31f44da | npc.passerby | wry | wasm en-us+klatt6 p53 s167 | 3.19 |
| f313858fc27de242 | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 2.52 |
| f4a1195768c6a5e4 | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 1.95 |
| f4d96bf23f5a4c65 | barks.11-f31f44da | npc.passerby | yelling | wasm en-us+klatt6 p53 s167 | 2.95 |
| f67a9557377fd06e | barks.11-f31f44da | npc.passerby | angry | wasm en-us+klatt6 p53 s167 | 2.50 |
| f7148eec2a64a9af | barks.11-f31f44da | npc.passerby | grudging | wasm en-us+klatt6 p53 s167 ~dry | 2.83 |
| f8265096153101f5 | barks.11-f31f44da | npc.passerby | startled | wasm en-us+klatt6 p53 s167 | 2.79 |
| f93ee4775b8972e6 | barks.11-f31f44da | npc.passerby | furious | wasm en-us+klatt6 p53 s167 ~angry | 2.63 |
| f96dfc9765be461c | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 2.67 |
| f9dde0ece08e54a3 | barks.11-f31f44da | npc.passerby | alarmed | wasm en-us+klatt6 p53 s167 | 2.26 |
| fa1ad30953e37d06 | barks.11-f31f44da | npc.passerby | nervous | wasm en-us+klatt6 p53 s167 ~worried | 2.05 |
| fa9061beb3757e3b | barks.11-f31f44da | npc.passerby | low | wasm en-us+klatt6 p53 s167 | 3.80 |
| fbcb14d69c525bcb | barks.11-f31f44da | npc.passerby | dry | wasm en-us+klatt6 p53 s167 | 2.59 |
| fd7b7d0b4edcb878 | barks.11-f31f44da | npc.passerby | scared | wasm en-us+klatt6 p53 s167 ~panicked | 2.62 |
| ff6cb5e9147ef8dc | barks.11-f31f44da | npc.passerby | wry | wasm en-us+klatt6 p53 s167 | 1.64 |
| ffa2ba2716ffe8dc | barks.11-f31f44da | npc.passerby | hushed | wasm en-us+klatt6 p53 s167 | 3.72 |
| 0289496752a301d4 | scenes.1-b22ba48f | npc.penn_porter | plain | wasm en-us+m3 p27 s147 | 2.91 |
| 22e423a9c02cda2c | scenes.4-096642da | npc.penn_porter | wise | wasm en-us+klatt3 p27 s147 ~warm | 4.09 |
| 4375b9e454635151 | scenes.4-096642da | npc.penn_porter | uneasy | wasm en-us+m3 p27 s147 ~worried | 1.30 |
| 454813fca55bbbf7 | scenes.1-b22ba48f | npc.penn_porter | low | wasm en-us+klatt p39 s166 | 4.09 |
| 64437187886efa64 | scenes.1-b22ba48f | npc.penn_porter | wry | wasm en-us+klatt3 p36 s163 | 3.52 |
| 66a52c6e1833e6b3 | scenes.2-2104109d | npc.penn_porter | wry | wasm en-us+klatt3 p27 s147 | 3.02 |
| 8944c68aab6a23cd | scenes.2-2104109d | npc.penn_porter | weary | wasm en-us+m3 p27 s147 | 4.72 |
| bc87ae959c3b18d6 | scenes.2-2104109d | npc.penn_porter | wry | wasm en-us+m3 p27 s147 | 4.60 |
| e5bfa9fbf1f9c5de | scenes.2-2104109d | npc.penn_porter | dry | wasm en-us+klatt3 p36 s162 | 3.25 |
| fa9e5b93cd0ae2b6 | scenes.1-b22ba48f | npc.penn_porter | plain | wasm en-us+m3 p27 s147 | 3.18 |
| 38f6d9dcc0142f0d | scenes.5-fb9c26c1 | npc.penn_south_neighbor | pleading | wasm en-us+klatt2 p62 s165 ~worried | 4.75 |
| 3bc02c58952673df | mission.1-0a8f20e0 | npc.penn_south_neighbor | polite | wasm en-us+m1 p37 s164 ~friendly | 4.07 |
| e8ff093b4a807e6a | mission.1-0a8f20e0 | npc.penn_south_neighbor | amused | wasm en-us+f4 p61 s164 ~friendly | 4.93 |
| 48848f245e56e3fd | barks.11-f31f44da | npc.permit_desk | flat | wasm en-us+m5 p56 s168 | 4.37 |
| 4d4ebc59b14cbb80 | barks.11-f31f44da | npc.permit_desk | flat | wasm en-us+m5 p56 s168 | 4.61 |
| 533d8704ecd53731 | barks.11-f31f44da | npc.permit_desk | dry | wasm en-us+m5 p56 s168 | 4.43 |
| 79f107911168130c | barks.11-f31f44da | npc.permit_desk | dry | wasm en-us+m5 p56 s168 | 3.43 |
| c6b2375bea651806 | barks.11-f31f44da | npc.permit_desk | bored | wasm en-us+m5 p56 s168 ~weary | 4.21 |
| d5ba7af18695ae2a | barks.11-f31f44da | npc.permit_desk | wry | wasm en-us+m5 p56 s168 | 4.06 |
| 33c44d8543dd4712 | scenes.4-096642da | npc.photo_assistant | grinning | wasm en-us+f1 p68 s175 ~warm | 4.73 |
| 9ef12ab477724003 | scenes.4-096642da | npc.photo_assistant | desperate | wasm en-us+f1 p68 s175 ~panicked | 4.16 |
| a810d774322d0d99 | scenes.3-73b7f21e | npc.photo_assistant | dry | wasm en-us+f5 p61 s165 | 2.02 |
| 4c13db4051de3145 | misc.1-d84ec30a | npc.pickpocket_partner | giddy | wasm en-us+f4 p48 s167 ~cheerful | 2.26 |
| 86d6abdc27878257 | misc.1-d84ec30a | npc.pickpocket_partner | alarmed | wasm en-us+f4 p48 s167 | 3.09 |
| ecf0e4c2fbebc431 | misc.3-3eb9ea71 | npc.pickpocket_partner | neutral | wasm en-us+f4 p48 s167 | 4.05 |
| 8e011a5eee84a6fd | misc.1-d84ec30a | npc.pickpocket | smooth | wasm en-us+f2 p64 s170 ~charming | 2.90 |
| d9c9ace9254518b2 | misc.1-d84ec30a | npc.pickpocket | amused | wasm en-us+f2 p64 s170 ~friendly | 2.70 |
| e5c89ff12b0aa1e2 | misc.3-3eb9ea71 | npc.pickpocket | neutral | wasm en-us+f2 p64 s170 | 3.79 |
| 03eaf015ce44f656 | misc.1-d84ec30a | npc.plainclothes | bored | wasm en-us+m7 p40 s159 ~weary | 3.41 |
| 06c60088219bf2b1 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 2.72 |
| 0768b0b94f479262 | barks.11-f31f44da | npc.plainclothes | annoyed | wasm en-us+m7 p40 s159 | 3.20 |
| 0c50fd8a0af60ab3 | misc.1-d84ec30a | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 2.94 |
| 114d30a1ec76338e | barks.11-f31f44da | npc.plainclothes | dry | wasm en-us+m7 p40 s159 | 2.33 |
| 15bf92e53405f458 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.21 |
| 16f41eb1d07df32e | barks.11-f31f44da | npc.plainclothes | low | wasm en-us+m7 p40 s159 | 4.23 |
| 17f8fdbc9e2c97e7 | barks.11-f31f44da | npc.plainclothes | tired | wasm en-us+m7 p40 s159 | 5.33 |
| 1a3ab23794281d98 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 4.13 |
| 1ab904a23a812c53 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 2.23 |
| 1e793ad83fc79e27 | misc.2-01910257 | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 2.20 |
| 29bcdab7264d31cc | barks.11-f31f44da | npc.plainclothes | smooth | wasm en-us+m7 p40 s159 ~charming | 3.23 |
| 2df29153bb9d9fa6 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 2.49 |
| 32805ae6b6743845 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.73 |
| 33a0dd21b42afb3a | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 2.99 |
| 36a321de6597ed91 | barks.11-f31f44da | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 2.64 |
| 37dee6db517b8f9c | barks.11-f31f44da | npc.plainclothes | contemptuous | wasm en-us+m7 p40 s159 ~cold | 2.11 |
| 3efbcc6672aa9f37 | barks.11-f31f44da | npc.plainclothes | nervous | wasm en-us+m7 p40 s159 ~worried | 3.52 |
| 406727ddd5aaac4c | barks.11-f31f44da | npc.plainclothes | hard | wasm en-us+m7 p40 s159 ~cold | 3.84 |
| 42ac16d9e0331630 | barks.11-f31f44da | npc.plainclothes | alert | wasm en-us+m7 p40 s159 | 3.17 |
| 4aba81f0e446af5f | barks.11-f31f44da | npc.plainclothes | grudging | wasm en-us+m7 p40 s159 ~dry | 1.69 |
| 4bfc8dc807fd8595 | barks.11-f31f44da | npc.plainclothes | dry | wasm en-us+m7 p40 s159 | 4.14 |
| 54b44d6c7bbabfdb | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.35 |
| 55ebb9f4ede0dcd7 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.25 |
| 5c2846c211c8ae23 | barks.11-f31f44da | npc.plainclothes | hard | wasm en-us+m7 p40 s159 ~cold | 3.12 |
| 5e75d02c750d5cd5 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.40 |
| 603202ac158ebb29 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.08 |
| 60e6a7b15dc0207a | misc.0-e38f8267 | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 2.15 |
| 65c1e696e6924d6d | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.79 |
| 6808c017843833cc | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 1.85 |
| 694945d01b590713 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.79 |
| 6ac59f47ea7805e2 | barks.11-f31f44da | npc.plainclothes | dry | wasm en-us+m7 p40 s159 | 3.85 |
| 6e7056d977df70bc | barks.11-f31f44da | npc.plainclothes | dry | wasm en-us+m7 p40 s159 | 2.85 |
| 6fa37226cf22589f | barks.11-f31f44da | npc.plainclothes | furious | wasm en-us+m7 p40 s159 ~angry | 2.20 |
| 741e961c21d61b53 | misc.1-d84ec30a | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 4.01 |
| 779c8b1ee2f86293 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 2.69 |
| 7804af98660c38cf | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.78 |
| 79cb23ad819ca61e | barks.11-f31f44da | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 3.36 |
| 80896861c125d36e | barks.11-f31f44da | npc.plainclothes | provoking | wasm en-us+m7 p40 s159 ~angry | 2.73 |
| 83691fa5423c58e8 | barks.11-f31f44da | npc.plainclothes | tired | wasm en-us+m7 p40 s159 | 4.29 |
| 839fe0689aec0a11 | misc.0-e38f8267 | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.96 |
| 8e20555f183289ac | barks.11-f31f44da | npc.plainclothes | tense | wasm en-us+m7 p40 s159 ~worried | 4.13 |
| 8f3debdb37e567f6 | barks.11-f31f44da | npc.plainclothes | tense | wasm en-us+m7 p40 s159 ~worried | 3.30 |
| 906686ea33b83dc3 | barks.11-f31f44da | npc.plainclothes | smooth | wasm en-us+m7 p40 s159 ~charming | 2.63 |
| 95542363affb2832 | misc.1-d84ec30a | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.12 |
| 96284696bfb85861 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.60 |
| 980629e4b59af479 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.61 |
| 98253c7b41b86b24 | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 4.50 |
| 9a47af6be4583254 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.22 |
| 9e5e878dad41f74e | barks.11-f31f44da | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 2.75 |
| a3709545a964f88a | barks.11-f31f44da | npc.plainclothes | wry | wasm en-us+m7 p40 s159 | 3.82 |
| a38d75fce05d50bb | barks.11-f31f44da | npc.plainclothes | hard | wasm en-us+m7 p40 s159 ~cold | 3.47 |
| a68000c3b7c31134 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 4.12 |
| a863c7ecf4b344ab | barks.11-f31f44da | npc.plainclothes | hard | wasm en-us+m7 p40 s159 ~cold | 3.92 |
| a8a5bbd3d87c39c6 | barks.11-f31f44da | npc.plainclothes | softening | wasm en-us+m7 p40 s159 ~soft | 3.26 |
| accaf799517aa1be | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.11 |
| ace8c43f6ffc6dd2 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.36 |
| b1277bf594c8d448 | misc.1-d84ec30a | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 2.88 |
| b1ebf818220e7cb5 | barks.11-f31f44da | npc.plainclothes | smooth | wasm en-us+m7 p40 s159 ~charming | 3.35 |
| b37e01f322c91972 | barks.11-f31f44da | npc.plainclothes | annoyed | wasm en-us+m7 p40 s159 | 3.17 |
| b9fc99d208be85d3 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 3.38 |
| baf26267e9f6c4ca | misc.1-d84ec30a | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 2.14 |
| c57f7ef03abeab0f | barks.11-f31f44da | npc.plainclothes | low | wasm en-us+m7 p40 s159 | 3.98 |
| ccc709d03e83b2e1 | barks.11-f31f44da | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 3.87 |
| d00e5a747deb1813 | barks.11-f31f44da | npc.plainclothes | wry | wasm en-us+m7 p40 s159 | 4.16 |
| d65daa957e39a7de | barks.11-f31f44da | npc.plainclothes | smug | wasm en-us+m7 p40 s159 | 3.75 |
| df2981b56e45e624 | misc.1-d84ec30a | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 1.79 |
| e9ea1c993f356ab6 | barks.11-f31f44da | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 2.78 |
| f0a56fc8ad3b6ef5 | barks.11-f31f44da | npc.plainclothes | cold | wasm en-us+m7 p40 s159 | 4.53 |
| f20837b41d59b279 | barks.11-f31f44da | npc.plainclothes | hard | wasm en-us+m7 p40 s159 ~cold | 3.19 |
| f2bcad923ac73ba5 | barks.11-f31f44da | npc.plainclothes | amused | wasm en-us+m7 p40 s159 ~friendly | 3.25 |
| f4271ff729c6d6fc | barks.11-f31f44da | npc.plainclothes | amused | wasm en-us+m7 p40 s159 ~friendly | 2.82 |
| fec06a5017e34601 | barks.11-f31f44da | npc.plainclothes | flat | wasm en-us+m7 p40 s159 | 4.69 |
| 0241b20444428b0d | barks.12-7739f0c1 | npc.player_antagonize | hard | wasm en-us+m7 p65 s173 ~cold | 2.94 |
| 299c4d5f2e62ccc0 | barks.11-f31f44da | npc.player_antagonize | cold | wasm en-us+m7 p65 s173 | 3.94 |
| 30f35d8388cd63a6 | barks.11-f31f44da | npc.player_antagonize | hard | wasm en-us+m7 p65 s173 ~cold | 2.48 |
| 466b202f2d010528 | barks.12-7739f0c1 | npc.player_antagonize | irritated | wasm en-us+m7 p65 s173 ~annoyed | 1.53 |
| 4bde337bfd277098 | barks.11-f31f44da | npc.player_antagonize | furious | wasm en-us+m7 p65 s173 +respell1 ~angry | 2.87 |
| 5e8a3a1cde2d60a7 | barks.12-7739f0c1 | npc.player_antagonize | haughty | wasm en-us+m7 p65 s173 ~cold | 3.97 |
| 6e1e68eabda7eefd | barks.12-7739f0c1 | npc.player_antagonize | cold | wasm en-us+m7 p65 s173 | 2.85 |
| 807c72fdac23e566 | barks.12-7739f0c1 | npc.player_antagonize | haughty | wasm en-us+m7 p65 s173 ~cold | 2.71 |
| 95fd032a1569668f | barks.12-7739f0c1 | npc.player_antagonize | dry | wasm en-us+m7 p65 s173 | 2.96 |
| 9e7935ac8c55e353 | barks.11-f31f44da | npc.player_antagonize | hard | wasm en-us+m7 p65 s173 ~cold | 2.69 |
| a4724f74f4f44dbf | barks.12-7739f0c1 | npc.player_antagonize | furious | wasm en-us+m7 p65 s173 ~angry | 3.12 |
| a6d3eef9b31d4654 | barks.12-7739f0c1 | npc.player_antagonize | cool | wasm en-us+m7 p65 s173 | 3.51 |
| abf43bbb9bbfc246 | barks.12-7739f0c1 | npc.player_antagonize | cold | wasm en-us+m7 p65 s173 | 3.68 |
| d82a6213d290c6ba | barks.12-7739f0c1 | npc.player_antagonize | hard | wasm en-us+m7 p65 s173 ~cold | 1.96 |
| ff09e71c411c0d15 | barks.12-7739f0c1 | npc.player_antagonize | cold | wasm en-us+m7 p65 s173 | 2.64 |
| 38fd8c13a168f3a4 | barks.12-7739f0c1 | npc.player_apologise | tired | wasm en-us+m5 p55 s168 | 3.85 |
| 45e15b57be5bea0c | barks.12-7739f0c1 | npc.player_apologise | stiff | wasm en-us+m5 p55 s168 ~formal | 3.80 |
| 690d19415eccb392 | barks.12-7739f0c1 | npc.player_apologise | cool | wasm en-us+m5 p55 s168 | 4.19 |
| 771a1243441563ca | barks.12-7739f0c1 | npc.player_apologise | breathless | wasm en-us+m5 p55 s168 ~urgent | 2.49 |
| a2bd57cb73edc580 | barks.12-7739f0c1 | npc.player_apologise | dry | wasm en-us+m5 p55 s168 | 2.87 |
| bc84b86ed0a1327f | barks.12-7739f0c1 | npc.player_apologise | breathless | wasm en-us+m5 p55 s168 ~urgent | 2.64 |
| c3e07e9c817f6a87 | barks.12-7739f0c1 | npc.player_apologise | breathless | wasm en-us+m5 p55 s168 ~urgent | 3.85 |
| e712129fe9e3eaae | barks.12-7739f0c1 | npc.player_apologise | tired | wasm en-us+m5 p55 s168 | 3.31 |
| effff483a7e95e34 | barks.12-7739f0c1 | npc.player_apologise | flat | wasm en-us+m5 p55 s168 | 2.35 |
| 08706889bb410a92 | barks.12-7739f0c1 | npc.player_greet | easy | wasm en-us+klatt6 p44 s162 | 2.78 |
| 0973980143cbb5bc | barks.12-7739f0c1 | npc.player_greet | easy | wasm en-us+klatt6 p44 s162 | 2.81 |
| 35c887e732d62512 | barks.12-7739f0c1 | npc.player_greet | dry | wasm en-us+klatt6 p44 s162 | 2.59 |
| 487a9c481f053293 | barks.12-7739f0c1 | npc.player_greet | warm | wasm en-us+klatt6 p44 s162 | 3.21 |
| 53b079d528590f24 | barks.12-7739f0c1 | npc.player_greet | dry | wasm en-us+klatt6 p44 s162 | 2.40 |
| 600ca00363866b7e | barks.12-7739f0c1 | npc.player_greet | warm | wasm en-us+klatt6 p44 s162 | 3.07 |
| 76ec198f76f9d0ca | barks.12-7739f0c1 | npc.player_greet | expansive | wasm en-us+klatt6 p44 s162 ~cheerful | 2.79 |
| 926254e0b91ae863 | barks.12-7739f0c1 | npc.player_greet | cool | wasm en-us+klatt6 p44 s162 | 0.51 |
| 99d64c5b7862d268 | barks.12-7739f0c1 | npc.player_greet | expansive | wasm en-us+klatt6 p44 s162 ~cheerful | 3.11 |
| 9c0d113e1b7aec75 | barks.12-7739f0c1 | npc.player_greet | flat | wasm en-us+klatt6 p44 s162 | 0.49 |
| a0011230b38b11b3 | barks.12-7739f0c1 | npc.player_greet | warm | wasm en-us+klatt6 p44 s162 | 2.98 |
| b359efbc0681d021 | barks.12-7739f0c1 | npc.player_greet | expansive | wasm en-us+klatt6 p44 s162 ~cheerful | 2.81 |
| c8809b2e8d6b0253 | barks.12-7739f0c1 | npc.player_greet | cool | wasm en-us+klatt6 p44 s162 | 2.02 |
| d29751f372cfedfe | barks.12-7739f0c1 | npc.player_greet | flat | wasm en-us+klatt6 p44 s162 | 0.74 |
| dbf0764c892e3f15 | barks.12-7739f0c1 | npc.player_greet | polite | wasm en-us+klatt6 p44 s162 ~friendly | 1.06 |
| e07a54cd99ebcb0e | barks.12-7739f0c1 | npc.player_greet | easy | wasm en-us+klatt6 p44 s162 | 2.26 |
| eda71b927b8f1e49 | barks.12-7739f0c1 | npc.player_greet | dry | wasm en-us+klatt6 p44 s162 | 1.04 |
| ffcf430bced679a2 | barks.12-7739f0c1 | npc.player_greet | polite | wasm en-us+klatt6 p44 s162 ~friendly | 0.85 |
| 08d9dead06ce8d20 | scenes.3-73b7f21e | npc.plumber_visitor | breezy | wasm en-us+m6 p37 s165 ~friendly | 1.10 |
| 3768879fe7619964 | scenes.3-73b7f21e | npc.plumber_visitor | caught | wasm en-us+m6 p37 s165 ~worried | 3.30 |
| ebdd853b1ff35af4 | scenes.3-73b7f21e | npc.plumber_visitor | breezy | wasm en-us+m6 p37 s165 ~friendly | 4.34 |
| 052f1d8e6642457f | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 2.23 |
| 08f03a8a8e2691c9 | barks.12-7739f0c1 | npc.police_radio | grave | wasm en-us+f4 p60 s170 | 5.65 |
| 0bfd586d58155e18 | barks.12-7739f0c1 | npc.police_radio | weary | wasm en-us+f4 p60 s170 | 3.83 |
| 13740801ea7e0f1c | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 5.07 |
| 1ecfcc4b5623797e | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 5.69 |
| 20eaf61ee4df82d3 | barks.12-7739f0c1 | npc.police_radio | grave | wasm en-us+f4 p60 s170 | 6.82 |
| 2324ab69e57c4e44 | barks.12-7739f0c1 | npc.police_radio | urgent | wasm en-us+f4 p60 s170 | 5.08 |
| 290295b1210f6cd2 | barks.12-7739f0c1 | npc.police_radio | urgent | wasm en-us+f4 p60 s170 | 3.02 |
| 2c20bb0e19821ecf | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 5.03 |
| 443ae3325cba0037 | barks.12-7739f0c1 | npc.police_radio | urgent | wasm en-us+f4 p60 s170 | 4.83 |
| 4f9a8c83896b9532 | barks.12-7739f0c1 | npc.police_radio | wry | wasm en-us+f4 p60 s170 | 4.52 |
| 5af47733920f2c42 | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 4.26 |
| 61e0870626736b9b | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 2.65 |
| 6349508499812e99 | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 5.26 |
| 63dd0035baf0a94e | barks.12-7739f0c1 | npc.police_radio | urgent | wasm en-us+f4 p60 s170 | 4.59 |
| 65b2426824596ae3 | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 4.07 |
| 798e9bffe5f49f2e | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 4.69 |
| 7a1a1697fc47f6ca | barks.12-7739f0c1 | npc.police_radio | weary | wasm en-us+f4 p60 s170 | 4.12 |
| 9a7d9de14b4b45b0 | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 4.24 |
| a4492333d9e31790 | barks.12-7739f0c1 | npc.police_radio | grave | wasm en-us+f4 p60 s170 | 5.53 |
| b40d6228f5699e83 | barks.12-7739f0c1 | npc.police_radio | wry | wasm en-us+f4 p60 s170 | 3.21 |
| b8b4de3da2920732 | barks.12-7739f0c1 | npc.police_radio | urgent | wasm en-us+f4 p60 s170 | 5.00 |
| c48700be20ae3cc5 | barks.12-7739f0c1 | npc.police_radio | wry | wasm en-us+f4 p60 s170 | 3.40 |
| d7c09276c32d0add | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 4.22 |
| e6526a92d1082869 | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 1.44 |
| f720b33e608630cb | barks.12-7739f0c1 | npc.police_radio | low | wasm en-us+f4 p60 s170 | 4.80 |
| fe4220b824f1c94b | barks.12-7739f0c1 | npc.police_radio | flat | wasm en-us+f4 p60 s170 | 3.43 |
| 60b6df90a4235837 | misc.1-d84ec30a | npc.prentiss_mover | bored | wasm en-us+m3 p41 s160 ~weary | 2.77 |
| a3265cf844e8c1a7 | misc.2-01910257 | npc.prentiss_mover | smug | wasm en-us+m3 p41 s160 | 3.99 |
| d32f47c7f0e64d2c | misc.1-d84ec30a | npc.prentiss_mover | smug | wasm en-us+m3 p41 s160 | 3.16 |
| 1cca04129d76ee63 | scenes.3-73b7f21e | npc.process_server | fed up | wasm en-us+f2 p62 s164 ~annoyed | 4.61 |
| 6f56185957d43a9c | scenes.4-096642da | npc.process_server | brisk | wasm en-us+f2 p62 s164 | 5.26 |
| 56aaf7a1ef82c178 | scenes.3-73b7f21e | npc.proposer | giddy | wasm en-us+klatt p39 s167 ~cheerful | 5.76 |
| 6256ff269a45f681 | scenes.3-73b7f21e | npc.proposer | stricken | wasm en-us+klatt p39 s167 ~sad | 5.85 |
| 6f8a56f0e6e0daa9 | scenes.3-73b7f21e | npc.proposer | stricken | wasm en-us+klatt p39 s167 ~sad | 5.32 |
| 23e7828da9fd1676 | barks.12-7739f0c1 | npc.radio_crowd | stunned | wasm en-us+m7 p38 s165 ~startled | 2.21 |
| 28d937045ce2f563 | mission.5-8fc8b10f | npc.radio_crowd | radio | wasm en-us+f5 p62 s165 +dir | 3.21 |
| 367ba49ee728663f | barks.12-7739f0c1 | npc.radio_crowd | angry | wasm en-us+klatt2 p61 s164 | 1.82 |
| 8be185857bb604c4 | barks.12-7739f0c1 | npc.radio_crowd | grave | wasm en-us+m2 p37 s164 | 2.52 |
| 8e6aed29a857addc | barks.12-7739f0c1 | npc.radio_crowd | wry | wasm en-us+f5 p62 s165 | 3.65 |
| a88e6b5cdbe37799 | barks.12-7739f0c1 | npc.radio_crowd | wry | wasm en-us+m7 p38 s165 | 4.22 |
| ab2bc66597efa89a | barks.12-7739f0c1 | npc.radio_crowd | wry | wasm en-us+f5 p62 s165 | 4.05 |
| b570b0d2ac43dea9 | barks.12-7739f0c1 | npc.radio_crowd | cynical | wasm en-us+klatt2 p61 s164 ~dry | 1.77 |
| ba152bd6026c0e15 | barks.12-7739f0c1 | npc.radio_crowd | sad | wasm en-us+m7 p38 s165 | 3.82 |
| c7e16694a3a57ae9 | barks.12-7739f0c1 | npc.radio_crowd | grave | wasm en-us+klatt2 p61 s164 | 3.90 |
| c7e8a6af99656152 | mission.5-8fc8b10f | npc.radio_crowd | radio | wasm en-us+m2 p37 s164 +dir | 3.77 |
| d5937d1344040766 | barks.12-7739f0c1 | npc.radio_crowd | low | wasm en-us+klatt2 p61 s164 | 4.14 |
| 48c2a12a7e5c827b | scenes.3-73b7f21e | npc.rail_buff | wistful | wasm en-us+klatt p27 s145 ~sad | 6.09 |
| 644889f64dd381f9 | scenes.3-73b7f21e | npc.rail_buff | moved | wasm en-us+klatt p27 s145 ~sad | 7.68 |
| 87dc8efd9de8d0b4 | misc.1-d84ec30a | npc.rail_buff | heartbroken | wasm en-us+klatt p27 s145 | 2.69 |
| a7d75a60b8ec0a99 | scenes.3-73b7f21e | npc.rail_buff | wistful | wasm en-us+klatt p27 s145 ~sad | 7.40 |
| f2d16fb7e42d27c0 | misc.1-d84ec30a | npc.rail_buff | excited | wasm en-us+klatt p27 s145 ~urgent | 3.30 |
| 20d46c383b18cb3b | scenes.2-2104109d | npc.rain_pedestrian | resigned | wasm en-us+f1 p66 s170 ~sad | 3.96 |
| 3fb0952dd9094b28 | scenes.2-2104109d | npc.rain_pedestrian | wistful | wasm en-us+m7 p34 s156 ~sad | 4.95 |
| 84468e71c3d07618 | scenes.2-2104109d | npc.rain_pedestrian | dry | wasm en-us+f2 p66 s170 | 2.86 |
| 97a98c354f8cbc58 | scenes.2-2104109d | npc.rain_pedestrian | gallant | wasm en-us+m6 p42 s170 | 3.80 |
| ae4e838f8a82d706 | scenes.3-73b7f21e | npc.rain_pedestrian | defensive | wasm en-us+m6 p42 s170 ~annoyed | 2.46 |
| e8f70bdc732eadd7 | scenes.3-73b7f21e | npc.rain_pedestrian | dry | wasm en-us+f2 p58 s156 | 3.94 |
| 5bb4b068deb8d897 | mission.4-1a3e2fd0 | npc.rental_agent | smooth | wasm en-us+klatt p42 s171 ~charming | 3.72 |
| 92e727915131ac8c | mission.4-1a3e2fd0 | npc.rental_agent | smooth | wasm en-us+klatt p42 s171 ~charming | 3.09 |
| 065edc41ae5c38de | barks.12-7739f0c1 | npc.road_rage.b | mocking | wasm en-us+m6 p58 s182 ~dry | 2.54 |
| 15bba5b614904311 | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.90 |
| 15c14b26799d7fdb | barks.13-31bbccd5 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.83 |
| 1613ff62b830f793 | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.29 |
| 1b06ad382b52098b | barks.12-7739f0c1 | npc.road_rage.b | pushy | wasm en-us+m6 p58 s182 ~annoyed | 2.84 |
| 1f0d55d0935c6d6d | barks.12-7739f0c1 | npc.road_rage.b | wry | wasm en-us+m6 p58 s182 | 3.84 |
| 288defd003d116e9 | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 3.17 |
| 2a907e1e39615035 | barks.12-7739f0c1 | npc.road_rage.b | smug | wasm en-us+m6 p58 s182 | 2.89 |
| 2f3f0ce2e20936b9 | barks.12-7739f0c1 | npc.road_rage.b | suspicious | wasm en-us+m6 p58 s182 ~worried | 2.64 |
| 333fcc331117c9c2 | barks.12-7739f0c1 | npc.road_rage.b | dry | wasm en-us+m6 p58 s182 | 2.57 |
| 3cf720c8841d69f3 | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.75 |
| 410c7445d7572404 | barks.13-31bbccd5 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.29 |
| 4b243003e6615fce | barks.12-7739f0c1 | npc.road_rage.b | dismissive | wasm en-us+m6 p58 s182 ~cold | 1.01 |
| 54b3693323efb404 | barks.12-7739f0c1 | npc.road_rage.b | worried | wasm en-us+m6 p58 s182 | 2.41 |
| 564281c12629e9c0 | barks.12-7739f0c1 | npc.road_rage.b | sarcastic | wasm en-us+m6 p58 s182 ~dry | 3.40 |
| 5f5ee5b944e65f5a | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.47 |
| 6269291b1209b54a | barks.12-7739f0c1 | npc.road_rage.b | pushy | wasm en-us+m6 p58 s182 ~annoyed | 2.64 |
| 717cba27a2dfbbd6 | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.43 |
| 739d1f1836f6b9eb | barks.12-7739f0c1 | npc.road_rage.b | indignant | wasm en-us+m6 p58 s182 ~annoyed | 2.75 |
| 73f8e47c20dfb08b | barks.12-7739f0c1 | npc.road_rage.b | weary | wasm en-us+m6 p58 s182 | 3.29 |
| 747b20f0c52e37bf | barks.12-7739f0c1 | npc.road_rage.b | amused | wasm en-us+m6 p58 s182 ~friendly | 2.38 |
| 76a23f92e20a33c9 | barks.13-31bbccd5 | npc.road_rage.b | sarcastic | wasm en-us+m6 p58 s182 ~dry | 2.25 |
| 777d1fd504aaea4e | barks.12-7739f0c1 | npc.road_rage.b | indignant | wasm en-us+m6 p58 s182 ~annoyed | 2.50 |
| 8452e074f723fef5 | barks.12-7739f0c1 | npc.road_rage.b | mocking | wasm en-us+m6 p58 s182 ~dry | 2.33 |
| 885128f7a64f402c | barks.12-7739f0c1 | npc.road_rage.b | disgusted | wasm en-us+m6 p58 s182 ~cold | 3.36 |
| 8b628bd1e7468714 | barks.12-7739f0c1 | npc.road_rage.b | sarcastic | wasm en-us+m6 p58 s182 ~dry | 2.89 |
| 97ee80e1dffaa644 | barks.12-7739f0c1 | npc.road_rage.b | grudging | wasm en-us+m6 p58 s182 ~dry | 4.58 |
| a15a284aaae64b7d | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.37 |
| a7255e5844e80427 | barks.13-31bbccd5 | npc.road_rage.b | groaning | wasm en-us+m6 p58 s182 ~weary | 3.92 |
| aa42d340af0a05a5 | barks.12-7739f0c1 | npc.road_rage.b | weary | wasm en-us+m6 p58 s182 | 4.23 |
| ab8ca4520f7b010b | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 3.12 |
| afc87819c123af52 | barks.13-31bbccd5 | npc.road_rage.b | impatient | wasm en-us+m6 p58 s182 | 2.71 |
| b40ccf37cf2ddc96 | barks.12-7739f0c1 | npc.road_rage.b | indignant | wasm en-us+m6 p58 s182 ~annoyed | 3.46 |
| ba04fff4e4fdd5dd | barks.13-31bbccd5 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.16 |
| c09eebd26dfce8ed | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.70 |
| c0acf0075425a38e | barks.13-31bbccd5 | npc.road_rage.b | hard | wasm en-us+m6 p58 s182 ~cold | 3.32 |
| d13bd38bcd7c04f0 | barks.12-7739f0c1 | npc.road_rage.b | impatient | wasm en-us+m6 p58 s182 | 1.66 |
| d28b519217678277 | barks.12-7739f0c1 | npc.road_rage.b | exasperated | wasm en-us+m6 p58 s182 ~annoyed | 2.85 |
| d4df8337320ecd04 | barks.12-7739f0c1 | npc.road_rage.b | exasperated | wasm en-us+m6 p58 s182 ~annoyed | 2.61 |
| d72f05a3c102bc92 | barks.12-7739f0c1 | npc.road_rage.b | tired | wasm en-us+m6 p58 s182 | 4.39 |
| d75b516b925e6a76 | barks.12-7739f0c1 | npc.road_rage.b | weary | wasm en-us+m6 p58 s182 | 2.87 |
| e4c0b96d5db9ca50 | barks.13-31bbccd5 | npc.road_rage.b | sarcastic | wasm en-us+m6 p58 s182 ~dry | 2.82 |
| fda31d9f22b2e67e | barks.13-31bbccd5 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.12 |
| fef5c28fd6edd572 | barks.12-7739f0c1 | npc.road_rage.b | furious | wasm en-us+m6 p58 s182 ~angry | 2.03 |
| 00fca1970fb3aec0 | barks.12-7739f0c1 | npc.road_rage | disgusted | wasm en-us+m3 p40 s175 ~cold | 3.46 |
| 0822d1b265e2b551 | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.79 |
| 12c623a12c3916a2 | barks.12-7739f0c1 | npc.road_rage | mocking | wasm en-us+m3 p40 s175 ~dry | 2.58 |
| 12df54b21597fadd | barks.13-31bbccd5 | npc.road_rage | sarcastic | wasm en-us+m3 p40 s175 ~dry | 2.31 |
| 12e1e2102371f333 | barks.12-7739f0c1 | npc.road_rage | amused | wasm en-us+m3 p40 s175 ~friendly | 2.36 |
| 1ea71ed4a1963329 | barks.12-7739f0c1 | npc.road_rage | mocking | wasm en-us+m3 p40 s175 ~dry | 2.37 |
| 204d2cd42e60d391 | barks.13-31bbccd5 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.20 |
| 2a83de4ba3b9780a | barks.12-7739f0c1 | npc.road_rage | weary | wasm en-us+m3 p40 s175 | 2.94 |
| 314e0971817f89d0 | barks.12-7739f0c1 | npc.road_rage | sarcastic | wasm en-us+m3 p40 s175 ~dry | 2.92 |
| 33e58b7e8977d781 | barks.12-7739f0c1 | npc.road_rage | smug | wasm en-us+m3 p40 s175 | 2.92 |
| 39f2944ddf1c9ecc | barks.13-31bbccd5 | npc.road_rage | sarcastic | wasm en-us+m3 p40 s175 ~dry | 2.89 |
| 3af3b1e361bd3ee2 | barks.12-7739f0c1 | npc.road_rage | dismissive | wasm en-us+m3 p40 s175 ~cold | 1.02 |
| 3c0a41b5ab586072 | barks.12-7739f0c1 | npc.road_rage | indignant | wasm en-us+m3 p40 s175 ~annoyed | 2.56 |
| 47b6a4efd56f53ce | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.09 |
| 51d5d86860b008e7 | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.82 |
| 549ccc9378ccda00 | barks.12-7739f0c1 | npc.road_rage | worried | wasm en-us+m3 p40 s175 | 2.46 |
| 594c1272c0584a7f | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 3.21 |
| 642284e1aedf71a4 | barks.12-7739f0c1 | npc.road_rage | sarcastic | wasm en-us+m3 p40 s175 ~dry | 3.48 |
| 647c0c1387f67696 | barks.12-7739f0c1 | npc.road_rage | dry | wasm en-us+m3 p40 s175 | 2.64 |
| 660fb82b2be0326c | barks.12-7739f0c1 | npc.road_rage | impatient | wasm en-us+m3 p40 s175 | 1.65 |
| 67b034f8b5a88fcf | barks.12-7739f0c1 | npc.road_rage | indignant | wasm en-us+m3 p40 s175 ~annoyed | 2.82 |
| 697016075bf66baa | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.49 |
| 6b13885cd365ffd7 | barks.12-7739f0c1 | npc.road_rage | weary | wasm en-us+m3 p40 s175 | 3.32 |
| 757d84b97f8b4996 | barks.13-31bbccd5 | npc.road_rage | impatient | wasm en-us+m3 p40 s175 | 2.80 |
| 7ae855720c672803 | barks.12-7739f0c1 | npc.road_rage | exasperated | wasm en-us+m3 p40 s175 ~annoyed | 2.90 |
| 7cd8353068c26a59 | barks.12-7739f0c1 | npc.road_rage | wry | wasm en-us+m3 p40 s175 | 3.95 |
| 8140c7d705611068 | barks.12-7739f0c1 | npc.road_rage | exasperated | wasm en-us+m3 p40 s175 ~annoyed | 2.70 |
| 8ed3b367249f614a | barks.13-31bbccd5 | npc.road_rage | hard | wasm en-us+m3 p40 s175 ~cold | 3.34 |
| 9a43e618b1d34937 | barks.12-7739f0c1 | npc.road_rage | pushy | wasm en-us+m3 p40 s175 ~annoyed | 2.87 |
| 9e6f6f3b891dd8d6 | barks.12-7739f0c1 | npc.road_rage | pushy | wasm en-us+m3 p40 s175 ~annoyed | 2.68 |
| a9cf5ad64eb03015 | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 3.04 |
| ad39802ac2222f39 | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.42 |
| c9597241937bf6b8 | barks.12-7739f0c1 | npc.road_rage | grudging | wasm en-us+m3 p40 s175 ~dry | 4.67 |
| ce9afbff6e4d82da | barks.13-31bbccd5 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.18 |
| d03a8d42aecf5c2f | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.35 |
| d24799c2f73f90f5 | barks.12-7739f0c1 | npc.road_rage | suspicious | wasm en-us+m3 p40 s175 ~worried | 2.70 |
| d2f40ad920b5944e | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.57 |
| d48f23a526f9c738 | barks.13-31bbccd5 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.34 |
| d8618bc3aada4e46 | barks.12-7739f0c1 | npc.road_rage | tired | wasm en-us+m3 p40 s175 | 4.45 |
| e1167e974a041942 | barks.12-7739f0c1 | npc.road_rage | indignant | wasm en-us+m3 p40 s175 ~annoyed | 3.55 |
| e4749e86a873ea4f | barks.13-31bbccd5 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 2.94 |
| faa9bd60567b08c1 | barks.12-7739f0c1 | npc.road_rage | weary | wasm en-us+m3 p40 s175 | 4.31 |
| fb310a70dd56aded | barks.12-7739f0c1 | npc.road_rage | furious | wasm en-us+m3 p40 s175 ~angry | 3.29 |
| ff5aad78fc5dadbb | barks.13-31bbccd5 | npc.road_rage | groaning | wasm en-us+m3 p40 s175 ~weary | 3.98 |
| 2b8102b89a55f6bd | barks.13-31bbccd5 | npc.route_calls | relieved | wasm en-us+klatt6 p42 s160 ~warm | 2.70 |
| 51fe1a73dc4955a8 | barks.13-31bbccd5 | npc.route_calls | easy | wasm en-us+klatt6 p42 s160 | 4.10 |
| 591c57432b32330e | barks.13-31bbccd5 | npc.route_calls | happy | wasm en-us+klatt6 p42 s160 ~cheerful | 2.32 |
| 7666b7f1b0f8db7c | scenes.4-096642da | npc.served_man | muffled | wasm en-us+m1 p29 s151 ~soft | 7.28 |
| c3f07ed1615d81f6 | scenes.4-096642da | npc.served_man | resigned | wasm en-us+m1 p29 s151 ~sad | 5.52 |
| 0ecdfbfbba623c10 | barks.13-31bbccd5 | npc.service | angry | wasm en-us+f2 p55 s168 | 2.14 |
| 1cc52cdbf82fed80 | barks.13-31bbccd5 | npc.service | tired | wasm en-us+f2 p55 s168 | 6.03 |
| 1d366461db1ad03c | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 3.07 |
| 1fcddb1a27a88d55 | barks.13-31bbccd5 | npc.service | tired | wasm en-us+f2 p55 s168 | 3.69 |
| 261d533d235656da | barks.13-31bbccd5 | npc.service | nervous | wasm en-us+f2 p55 s168 ~worried | 3.26 |
| 26d9c65642009489 | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 3.15 |
| 28a52047a8b15b04 | barks.13-31bbccd5 | npc.service | scared | wasm en-us+f2 p55 s168 ~panicked | 2.28 |
| 2c08c9081ff8f8f7 | barks.13-31bbccd5 | npc.service | tired | wasm en-us+f2 p55 s168 | 2.60 |
| 2d5a31869783c509 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 3.23 |
| 3458d2a6ed42ba9b | barks.13-31bbccd5 | npc.service | scared | wasm en-us+f2 p55 s168 ~panicked | 2.62 |
| 3466c7fc7ab6de8b | barks.13-31bbccd5 | npc.service | alarmed | wasm en-us+f2 p55 s168 | 2.50 |
| 349f857697a48f23 | barks.13-31bbccd5 | npc.service | softening | wasm en-us+f2 p55 s168 ~soft | 2.84 |
| 34da2dd0592aefcb | barks.13-31bbccd5 | npc.service | friendly | wasm en-us+f2 p55 s168 | 2.96 |
| 3d248a33bba283fc | barks.13-31bbccd5 | npc.service | dry | wasm en-us+f2 p55 s168 | 2.88 |
| 3de2447e6ae6d0a5 | barks.13-31bbccd5 | npc.service | worried | wasm en-us+f2 p55 s168 | 3.70 |
| 3f6e612cf6ba93c7 | barks.13-31bbccd5 | npc.service | tense | wasm en-us+f2 p55 s168 ~worried | 1.88 |
| 4216fd2fe20073ca | barks.13-31bbccd5 | npc.service | scared | wasm en-us+f2 p55 s168 ~panicked | 3.06 |
| 4373ac4157f1ed88 | barks.13-31bbccd5 | npc.service | formal | wasm en-us+f2 p55 s168 | 1.70 |
| 4761ee81248660d0 | barks.13-31bbccd5 | npc.service | angry | wasm en-us+f2 p55 s168 | 2.68 |
| 4a1aa7227f2dabb3 | barks.13-31bbccd5 | npc.service | friendly | wasm en-us+f2 p55 s168 | 3.89 |
| 4a365afeb5655b29 | barks.13-31bbccd5 | npc.service | weary | wasm en-us+f2 p55 s168 | 3.77 |
| 4fbc91ae02129b89 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 3.64 |
| 527c7388be7db39b | barks.13-31bbccd5 | npc.service | weary | wasm en-us+f2 p55 s168 | 3.14 |
| 54c0f7554c52a172 | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 4.82 |
| 5911367b8d306bb6 | barks.13-31bbccd5 | npc.service | contemptuous | wasm en-us+f2 p55 s168 ~cold | 3.38 |
| 62d22caf91ee63d8 | barks.13-31bbccd5 | npc.service | alarmed | wasm en-us+f2 p55 s168 | 1.84 |
| 728a5404226bf3f1 | barks.13-31bbccd5 | npc.service | alarmed | wasm en-us+f2 p55 s168 | 2.85 |
| 72a5206f01a1c906 | barks.13-31bbccd5 | npc.service | weary | wasm en-us+f2 p55 s168 | 2.41 |
| 75d4e2e2ca6e180b | barks.13-31bbccd5 | npc.service | firm | wasm en-us+f2 p55 s168 ~serious | 3.85 |
| 78f0af13f3707cd6 | barks.13-31bbccd5 | npc.service | scared | wasm en-us+f2 p55 s168 ~panicked | 2.72 |
| 79fd73e2729b72ab | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 4.28 |
| 7ab90b72ec587619 | barks.13-31bbccd5 | npc.service | formal | wasm en-us+f2 p55 s168 | 4.66 |
| 7b8785818907bda4 | barks.13-31bbccd5 | npc.service | cold | wasm en-us+f2 p55 s168 | 3.30 |
| 7ca33f4e7bf5a2ef | barks.13-31bbccd5 | npc.service | tired | wasm en-us+f2 p55 s168 | 4.38 |
| 7ce244a546336406 | barks.13-31bbccd5 | npc.service | formal | wasm en-us+f2 p55 s168 | 2.09 |
| 810686fd8f4101e2 | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 3.03 |
| 878eec367c278563 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 2.70 |
| 8d5cf78816e8a2df | barks.13-31bbccd5 | npc.service | hushed | wasm en-us+f2 p55 s168 | 3.50 |
| 8edf60007e5497a3 | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 4.03 |
| 8fb468ac16d5e94d | barks.13-31bbccd5 | npc.service | dry | wasm en-us+f2 p55 s168 | 2.87 |
| 91557ecd4af12f44 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 2.61 |
| 94fb661c14d84641 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 2.45 |
| 96f2fba78825543e | barks.13-31bbccd5 | npc.service | scared | wasm en-us+f2 p55 s168 ~panicked | 2.96 |
| 98dba4349992493d | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 3.70 |
| a001c871523b0596 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 2.80 |
| a7beb7fd2fa6ac6c | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 4.73 |
| a8398351f053ac9a | barks.13-31bbccd5 | npc.service | sour | wasm en-us+f2 p55 s168 ~annoyed | 3.57 |
| ab75a952c30fd071 | barks.13-31bbccd5 | npc.service | suspicious | wasm en-us+f2 p55 s168 ~worried | 3.34 |
| aef0d4a8e7aec4bd | barks.13-31bbccd5 | npc.service | low | wasm en-us+f2 p55 s168 | 4.23 |
| af13f28ddeb52fb6 | barks.13-31bbccd5 | npc.service | proud | wasm en-us+f2 p55 s168 | 3.00 |
| bbef28a5db19de56 | barks.13-31bbccd5 | npc.service | gruff | wasm en-us+f2 p55 s168 | 4.27 |
| bcdf0d38590ea3d1 | barks.13-31bbccd5 | npc.service | low | wasm en-us+f2 p55 s168 | 4.72 |
| bdd3756592705f5c | barks.13-31bbccd5 | npc.service | friendly | wasm en-us+f2 p55 s168 | 3.94 |
| c08c3956536b69fd | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 4.45 |
| c66e3682b46eaea5 | barks.13-31bbccd5 | npc.service | calm | wasm en-us+f2 p55 s168 ~dry | 3.67 |
| c74fc2a3c7e7d1c2 | barks.13-31bbccd5 | npc.service | startled | wasm en-us+f2 p55 s168 | 3.09 |
| c7ecca5af3d704cd | barks.13-31bbccd5 | npc.service | startled | wasm en-us+f2 p55 s168 | 1.67 |
| c872ae263b9bff61 | barks.13-31bbccd5 | npc.service | furious | wasm en-us+f2 p55 s168 ~angry | 2.47 |
| c98775c15da1ff34 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 3.01 |
| c9d0ccad5d2c941a | barks.13-31bbccd5 | npc.service | grudging | wasm en-us+f2 p55 s168 ~dry | 3.65 |
| ca21d0b7b4bd2684 | barks.13-31bbccd5 | npc.service | firm | wasm en-us+f2 p55 s168 ~serious | 3.73 |
| ca52ab3ad4a34e99 | barks.13-31bbccd5 | npc.service | nervous | wasm en-us+f2 p55 s168 ~worried | 2.84 |
| cc5e598e2c493a37 | barks.13-31bbccd5 | npc.service | worried | wasm en-us+f2 p55 s168 | 3.68 |
| cd8c7f9f3e851d58 | barks.13-31bbccd5 | npc.service | tired | wasm en-us+f2 p55 s168 | 3.09 |
| dc94f033f6b3a820 | barks.13-31bbccd5 | npc.service | provoking | wasm en-us+f2 p55 s168 ~angry | 2.79 |
| e246bae95a5d2512 | barks.13-31bbccd5 | npc.service | annoyed | wasm en-us+f2 p55 s168 | 1.19 |
| e2add0e25d2bcdb1 | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 3.89 |
| e2c395ce0e80d477 | barks.13-31bbccd5 | npc.service | wry | wasm en-us+f2 p55 s168 | 3.64 |
| e8827cdfdbacc83a | barks.13-31bbccd5 | npc.service | cold | wasm en-us+f2 p55 s168 | 4.17 |
| ee29c7ad93740234 | barks.13-31bbccd5 | npc.service | dry | wasm en-us+f2 p55 s168 | 3.48 |
| ef6ec281a221136e | barks.13-31bbccd5 | npc.service | angry | wasm en-us+f2 p55 s168 | 3.03 |
| f431509ce52a6547 | barks.13-31bbccd5 | npc.service | tired | wasm en-us+f2 p55 s168 | 5.93 |
| f67be0111f8b066c | barks.13-31bbccd5 | npc.service | friendly | wasm en-us+f2 p55 s168 | 1.77 |
| fc0295d07932ec8b | barks.13-31bbccd5 | npc.service | warm | wasm en-us+f2 p55 s168 | 3.92 |
| ff852c581ed05e15 | barks.13-31bbccd5 | npc.service | whispering | wasm en-us+f2 p55 s168 | 3.54 |
| 00b7c19034849ad3 | barks.14-cc2a6dd0 | npc.shopper | annoyed | wasm en-us+m2 p39 s166 | 1.83 |
| 046aac0b54ec2ef8 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt2 p63 s166 | 4.83 |
| 04807eefe09bc084 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+f3 p63 s166 | 2.89 |
| 053ebc7c48a7ef17 | barks.13-31bbccd5 | npc.shopper | alarmed | wasm en-us+klatt3 p39 s167 | 2.33 |
| 05b01ec3f9d97da4 | barks.13-31bbccd5 | npc.shopper | worried | wasm en-us+f3 p63 s166 | 2.27 |
| 06e49baf2f8f5410 | barks.14-cc2a6dd0 | npc.shopper | tired | wasm en-us+klatt4 p63 s166 | 3.51 |
| 09dedd0a049aa111 | barks.14-cc2a6dd0 | npc.shopper | tourist | wasm en-us+m4 p39 s166 | 4.50 |
| 0a75e32e0b171edf | barks.13-31bbccd5 | npc.shopper | scared | wasm en-us+m2 p39 s166 ~panicked | 3.21 |
| 0e6d4a6d3e086f0e | scenes.7-6036dec4 | npc.shopper | kind | wasm en-us+f3 p63 s166 ~soft | 5.15 |
| 0f937a3f3ab6a718 | barks.14-cc2a6dd0 | npc.shopper | grateful | wasm en-us+klatt2 p63 s166 ~soft | 3.66 |
| 11dcb910450e4891 | barks.13-31bbccd5 | npc.shopper | angry | wasm en-us+f3 p63 s166 | 3.04 |
| 122db35f661e3882 | barks.13-31bbccd5 | npc.shopper | dry | wasm en-us+m4 p39 s166 | 2.44 |
| 14270b87c141bc18 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt2 p63 s166 | 3.85 |
| 1725e60d7dc77b0e | barks.14-cc2a6dd0 | npc.shopper | scared | wasm en-us+klatt2 p63 s166 ~panicked | 2.40 |
| 179d9fe3289e0436 | barks.13-31bbccd5 | npc.shopper | tired | wasm en-us+klatt2 p63 s166 | 4.13 |
| 18582d82da1134f3 | barks.14-cc2a6dd0 | npc.shopper | excited | wasm en-us+m4 p39 s166 ~urgent | 3.82 |
| 1a1a5a7893c755a9 | barks.13-31bbccd5 | npc.shopper | friendly | wasm en-us+f3 p63 s166 | 3.28 |
| 1a48c757c5d61632 | misc.3-3eb9ea71 | npc.shopper | neutral | wasm en-us+m2 p39 s166 | 4.07 |
| 1b1a830dd0b4266e | barks.14-cc2a6dd0 | npc.shopper | chatty | wasm en-us+m2 p39 s166 ~friendly | 3.37 |
| 217cba0a3e59505d | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt3 p39 s167 | 3.56 |
| 289c05d8710ebee5 | barks.13-31bbccd5 | npc.shopper | weary | wasm en-us+klatt2 p63 s166 | 3.45 |
| 28a51f872d9220e6 | barks.13-31bbccd5 | npc.shopper | annoyed | wasm en-us+klatt4 p63 s166 | 3.49 |
| 2acbe792f0b68417 | barks.13-31bbccd5 | npc.shopper | softening | wasm en-us+klatt2 p63 s166 ~soft | 4.05 |
| 2bcf8bee9f308acb | barks.14-cc2a6dd0 | npc.shopper | startled | wasm en-us+klatt2 p63 s166 | 1.45 |
| 2fe378bad785c7c9 | barks.13-31bbccd5 | npc.shopper | wry | wasm en-us+klatt3 p39 s167 | 3.72 |
| 2ff25fd61192cdff | misc.3-3eb9ea71 | npc.shopper | neutral | wasm en-us+klatt2 p63 s166 | 3.92 |
| 30467e272109763c | barks.14-cc2a6dd0 | npc.shopper | nosy | wasm en-us+klatt3 p39 s167 | 3.93 |
| 30e7e023d1419abc | barks.14-cc2a6dd0 | npc.shopper | tired | wasm en-us+klatt4 p63 s166 | 3.62 |
| 3774b9e68333475d | barks.13-31bbccd5 | npc.shopper | alarmed | wasm en-us+m4 p39 s166 | 3.70 |
| 393088c49a607ec7 | scenes.1-b22ba48f | npc.shopper | confiding | wasm en-us+f5 p65 s169 ~quiet | 4.03 |
| 4225cfe10982dec6 | scenes.2-2104109d | npc.shopper | pleased | wasm en-us+f5 p57 s155 ~warm | 5.02 |
| 4298eb315cd2f784 | barks.13-31bbccd5 | npc.shopper | grudging | wasm en-us+klatt3 p39 s167 ~dry | 3.46 |
| 44e9c69a01a88739 | scenes.7-6036dec4 | npc.shopper | matter-of-fact | wasm en-us+klatt3 p39 s167 | 4.46 |
| 467e0811505968f6 | scenes.3-73b7f21e | npc.shopper | dry | wasm en-us+m1 p41 s169 | 0.76 |
| 47b46d1548b04f3a | barks.14-cc2a6dd0 | npc.shopper | worried | wasm en-us+klatt4 p63 s166 | 3.26 |
| 4c496734c7e6b7d7 | barks.13-31bbccd5 | npc.shopper | brisk | wasm en-us+klatt2 p63 s166 | 2.06 |
| 4ead1a8b50213310 | barks.14-cc2a6dd0 | npc.shopper | furious | wasm en-us+klatt3 p39 s167 ~angry | 3.22 |
| 50ac459c3b001705 | barks.13-31bbccd5 | npc.shopper | tourist | wasm en-us+m2 p39 s166 | 4.30 |
| 5174db5d336f5af0 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt2 p63 s166 | 3.97 |
| 523a38965da34b99 | scenes.7-6036dec4 | npc.shopper | brisk | wasm en-us+klatt4 p63 s166 | 3.76 |
| 565ca32413effc8d | barks.13-31bbccd5 | npc.shopper | excited | wasm en-us+m4 p39 s166 ~urgent | 3.48 |
| 56778da3a05ef9f2 | barks.14-cc2a6dd0 | npc.shopper | alarmed | wasm en-us+klatt2 p63 s166 | 1.99 |
| 5b2cee6f68b0ef4e | scenes.1-b22ba48f | npc.shopper | plain | wasm en-us+f5 p65 s169 | 1.94 |
| 5bc1e8cd31b4059c | barks.14-cc2a6dd0 | npc.shopper | friendly | wasm en-us+klatt3 p39 s167 | 2.91 |
| 5be1ac950a8d64c8 | barks.13-31bbccd5 | npc.shopper | scared | wasm en-us+klatt2 p63 s166 ~panicked | 2.85 |
| 5c605dc97f4d064a | barks.13-31bbccd5 | npc.shopper | annoyed | wasm en-us+f3 p63 s166 | 2.64 |
| 5dbe13ec7a1e281f | scenes.2-2104109d | npc.shopper | outraged | wasm en-us+f5 p65 s169 ~angry | 3.61 |
| 617d80232bc378e2 | barks.14-cc2a6dd0 | npc.shopper | tourist | wasm en-us+f3 p63 s166 | 3.30 |
| 61b5e55cc9e5e3bf | barks.14-cc2a6dd0 | npc.shopper | worried | wasm en-us+m4 p39 s166 | 4.71 |
| 63db912c5294cc6d | barks.14-cc2a6dd0 | npc.shopper | tourist | wasm en-us+m4 p39 s166 | 3.17 |
| 63e153b824885f8f | barks.14-cc2a6dd0 | npc.shopper | worried | wasm en-us+m4 p39 s166 | 3.00 |
| 65ab783bf0401c7c | barks.13-31bbccd5 | npc.shopper | annoyed | wasm en-us+klatt2 p63 s166 | 3.22 |
| 66109e7af0de49ab | barks.14-cc2a6dd0 | npc.shopper | annoyed | wasm en-us+m4 p39 s166 | 4.14 |
| 665a627b4fddc8be | scenes.2-2104109d | npc.shopper | sour | wasm en-us+f5 p65 s169 ~annoyed | 3.49 |
| 6a1d8750a0d2971b | barks.14-cc2a6dd0 | npc.shopper | excited | wasm en-us+m4 p39 s166 ~urgent | 2.36 |
| 6bc316c020e3ac05 | barks.13-31bbccd5 | npc.shopper | alarmed | wasm en-us+klatt3 p39 s167 | 3.11 |
| 6c2f6d2870f5ecc3 | barks.14-cc2a6dd0 | npc.shopper | worried | wasm en-us+m4 p39 s166 | 2.43 |
| 6cc25d8c8516e6ff | barks.14-cc2a6dd0 | npc.shopper | startled | wasm en-us+klatt4 p63 s166 | 2.86 |
| 6e8283844d835209 | barks.13-31bbccd5 | npc.shopper | furious | wasm en-us+f3 p63 s166 ~angry | 2.49 |
| 701ffa0519ab1c22 | barks.13-31bbccd5 | npc.shopper | tense | wasm en-us+klatt3 p39 s167 ~worried | 3.38 |
| 70e5a1f299f2d6cd | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+m4 p39 s166 | 3.49 |
| 71efb5b5357827ce | barks.14-cc2a6dd0 | npc.shopper | whispering | wasm en-us+f3 p63 s166 | 2.66 |
| 734f5d2236e600ed | barks.13-31bbccd5 | npc.shopper | friendly | wasm en-us+klatt2 p63 s166 | 3.21 |
| 7426302ab942316d | barks.14-cc2a6dd0 | npc.shopper | dry | wasm en-us+klatt4 p63 s166 | 2.66 |
| 7517b773f4d33d4c | barks.13-31bbccd5 | npc.shopper | nervous | wasm en-us+klatt2 p63 s166 ~worried | 2.08 |
| 76f2f8c5168b4cc6 | barks.13-31bbccd5 | npc.shopper | dry | wasm en-us+m2 p39 s166 | 3.35 |
| 77fc9fb7ff2cfe58 | barks.13-31bbccd5 | npc.shopper | wry | wasm en-us+f3 p63 s166 | 3.15 |
| 7b0083f3bc63e66c | barks.14-cc2a6dd0 | npc.shopper | scared | wasm en-us+klatt2 p63 s166 ~panicked | 2.74 |
| 7d3cbba6366180ed | scenes.3-73b7f21e | npc.shopper | cheerful | wasm en-us+f5 p65 s169 | 3.51 |
| 7d759772292fe44f | barks.13-31bbccd5 | npc.shopper | friendly | wasm en-us+klatt4 p63 s166 | 3.79 |
| 7ffaf8b532db83b8 | barks.14-cc2a6dd0 | npc.shopper | dry | wasm en-us+klatt3 p39 s167 | 3.09 |
| 801358852639df56 | barks.14-cc2a6dd0 | npc.shopper | scared | wasm en-us+f3 p63 s166 ~panicked | 1.82 |
| 804ecd27a2fd33f4 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+f3 p63 s166 | 3.31 |
| 809717072e4a7efa | barks.14-cc2a6dd0 | npc.shopper | tired | wasm en-us+klatt2 p63 s166 | 3.64 |
| 829e23d570e19066 | barks.13-31bbccd5 | npc.shopper | dry | wasm en-us+m2 p39 s166 | 3.03 |
| 849fb8a1d13062e0 | barks.13-31bbccd5 | npc.shopper | alarmed | wasm en-us+klatt4 p63 s166 | 3.01 |
| 873e2ffba5b0f0be | barks.13-31bbccd5 | npc.shopper | annoyed | wasm en-us+klatt2 p63 s166 | 1.67 |
| 8760749d33256b22 | barks.13-31bbccd5 | npc.shopper | startled | wasm en-us+klatt3 p39 s167 | 1.82 |
| 8784430b0ead2762 | scenes.1-b22ba48f | npc.shopper | approving | wasm en-us+f4 p57 s154 | 2.80 |
| 8a162a67e4104a38 | barks.13-31bbccd5 | npc.shopper | hushed | wasm en-us+klatt3 p39 s167 | 2.88 |
| 8a3c55cf1731dd6a | barks.13-31bbccd5 | npc.shopper | worried | wasm en-us+klatt4 p63 s166 | 3.80 |
| 8b385903b1d68268 | barks.14-cc2a6dd0 | npc.shopper | cold | wasm en-us+klatt2 p63 s166 | 4.16 |
| 8bde3def28455cb8 | scenes.1-b22ba48f | npc.shopper | plain | wasm en-us+f5 p65 s169 | 3.09 |
| 8cf4a39be8e78958 | barks.13-31bbccd5 | npc.shopper | startled | wasm en-us+m2 p39 s166 | 3.84 |
| 962d15049eb8f40d | barks.14-cc2a6dd0 | npc.shopper | friendly | wasm en-us+klatt4 p63 s166 | 2.57 |
| 97e3f2dc825ddb6d | barks.14-cc2a6dd0 | npc.shopper | tired | wasm en-us+m4 p39 s166 | 5.31 |
| 9cf76c7842469d5f | barks.13-31bbccd5 | npc.shopper | angry | wasm en-us+klatt2 p63 s166 | 2.42 |
| 9dbb81e340f20e74 | misc.1-d84ec30a | npc.shopper | helpful | wasm en-us+klatt4 p63 s166 ~friendly | 2.48 |
| 9f39476d47cdc6a6 | barks.14-cc2a6dd0 | npc.shopper | friendly | wasm en-us+klatt3 p39 s167 | 3.52 |
| 9f442cf14aedf224 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt2 p63 s166 | 4.04 |
| a349e4108a93f027 | barks.13-31bbccd5 | npc.shopper | startled | wasm en-us+klatt2 p63 s166 | 2.01 |
| a5143a657f667c2c | barks.13-31bbccd5 | npc.shopper | angry | wasm en-us+klatt3 p39 s167 | 2.21 |
| a55a2b6171d309d4 | barks.13-31bbccd5 | npc.shopper | annoyed | wasm en-us+klatt2 p63 s166 | 3.17 |
| a5c69719664d5aae | barks.14-cc2a6dd0 | npc.shopper | alarmed | wasm en-us+klatt4 p63 s166 | 2.82 |
| ab2d11c8d5cfbf13 | barks.13-31bbccd5 | npc.shopper | indignant | wasm en-us+m4 p39 s166 ~annoyed | 3.96 |
| acb2eee3dd0278d2 | barks.13-31bbccd5 | npc.shopper | annoyed | wasm en-us+klatt4 p63 s166 | 2.50 |
| adbff62fa7da1f40 | barks.14-cc2a6dd0 | npc.shopper | worried | wasm en-us+klatt2 p63 s166 | 3.16 |
| afe367d11cd2e332 | barks.14-cc2a6dd0 | npc.shopper | annoyed | wasm en-us+klatt2 p63 s166 | 1.66 |
| b1fb8e971deb26fa | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+f3 p63 s166 | 4.00 |
| b207e34811023713 | scenes.1-b22ba48f | npc.shopper | plain | wasm en-us+f4 p65 s169 | 3.23 |
| b497adc7b73ff072 | misc.1-d84ec30a | npc.shopper | furious | wasm en-us+m2 p39 s166 ~angry | 2.55 |
| b52d110c2b3e8489 | scenes.1-b22ba48f | npc.shopper | plain | wasm en-us+f5 p65 s169 | 1.70 |
| b8b6d6b84680aaa5 | scenes.2-2104109d | npc.shopper | dry | wasm en-us+f4 p65 s169 | 1.70 |
| b8ba84c3622491c2 | barks.13-31bbccd5 | npc.shopper | furious | wasm en-us+klatt3 p39 s167 ~angry | 2.67 |
| bbf496202d1e62d5 | barks.14-cc2a6dd0 | npc.shopper | excited | wasm en-us+m2 p39 s166 ~urgent | 2.40 |
| bc8486c163c0f2e0 | barks.14-cc2a6dd0 | npc.shopper | excited | wasm en-us+f3 p63 s166 ~urgent | 2.53 |
| bf94b812364db599 | barks.14-cc2a6dd0 | npc.shopper | impressed | wasm en-us+m2 p39 s166 ~annoyed | 2.97 |
| bfa9b110be3d2ab1 | scenes.2-2104109d | npc.shopper | dry | wasm en-us+f4 p65 s169 | 3.63 |
| c409b40b43ab5eec | barks.14-cc2a6dd0 | npc.shopper | brisk | wasm en-us+m2 p39 s166 | 3.95 |
| c66b875a4c5298ab | barks.13-31bbccd5 | npc.shopper | cold | wasm en-us+m4 p39 s166 | 2.96 |
| ca6ff9db57b6516a | misc.1-d84ec30a | npc.shopper | irritated | wasm en-us+f3 p63 s166 ~annoyed | 3.53 |
| d10d2fdce339375d | barks.14-cc2a6dd0 | npc.shopper | friendly | wasm en-us+klatt2 p63 s166 | 2.91 |
| d14d0e2634eaa719 | barks.13-31bbccd5 | npc.shopper | weary | wasm en-us+klatt3 p39 s167 | 4.30 |
| d41ebd01cbcab2d6 | scenes.1-b22ba48f | npc.shopper | plain | wasm en-us+f5 p65 s169 | 2.44 |
| d43d1a6adc6224ad | barks.14-cc2a6dd0 | npc.shopper | scared | wasm en-us+m2 p39 s166 ~panicked | 1.74 |
| d482db3c4d69a98f | scenes.2-2104109d | npc.shopper | amused | wasm en-us+f4 p65 s169 ~friendly | 1.80 |
| d8bc8d55c4ad4adc | barks.14-cc2a6dd0 | npc.shopper | friendly | wasm en-us+m2 p39 s166 | 2.65 |
| da0b0783b0ec9278 | misc.3-3eb9ea71 | npc.shopper | neutral | wasm en-us+m2 p39 s166 | 4.06 |
| e164139f3a923d42 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt4 p63 s166 | 3.44 |
| e1a6bf8cfe917bdf | scenes.1-b22ba48f | npc.shopper | plain | wasm en-us+f4 p65 s169 | 1.40 |
| e3d01697c4e3a4ac | scenes.3-73b7f21e | npc.shopper | dry | wasm en-us+f5 p65 s169 | 1.40 |
| e53c93ddf32875a4 | barks.14-cc2a6dd0 | npc.shopper | wry | wasm en-us+klatt2 p63 s166 | 3.53 |
| e679a732f118b03f | scenes.2-2104109d | npc.shopper | outraged | wasm en-us+f5 p65 s169 ~angry | 3.01 |
| e91a0eb4d1b77223 | scenes.2-2104109d | npc.shopper | dry | wasm en-us+m1 p33 s154 | 5.21 |
| ec2850a5c2164e4e | barks.14-cc2a6dd0 | npc.shopper | contemptuous | wasm en-us+f3 p63 s166 ~cold | 2.70 |
| ee72d092d81b8281 | barks.14-cc2a6dd0 | npc.shopper | curious | wasm en-us+klatt3 p39 s167 ~friendly | 3.67 |
| f289b138ebab9c2b | barks.13-31bbccd5 | npc.shopper | sympathetic | wasm en-us+f3 p63 s166 | 4.18 |
| f32fd84c75286faf | barks.14-cc2a6dd0 | npc.shopper | dry | wasm en-us+f3 p63 s166 | 2.60 |
| f5d222e9ace328da | barks.13-31bbccd5 | npc.shopper | startled | wasm en-us+m2 p39 s166 | 2.65 |
| f7bff90910e4bf64 | scenes.1-b22ba48f | npc.shopper | dry | wasm en-us+f4 p65 s169 | 1.58 |
| fb9147ca512d0c13 | barks.13-31bbccd5 | npc.shopper | provoking | wasm en-us+klatt2 p63 s166 ~angry | 2.65 |
| fdb9f5a8df56ce29 | barks.14-cc2a6dd0 | npc.shopper | wistful | wasm en-us+m2 p39 s166 ~sad | 3.40 |
| fdcede284e5abc21 | barks.14-cc2a6dd0 | npc.shopper | angry | wasm en-us+f3 p63 s166 | 3.10 |
| fe84ef6382d6366a | scenes.1-b22ba48f | npc.shopper | cheerful | wasm en-us+m2 p41 s169 | 3.22 |
| ff2060124acf6fb5 | barks.14-cc2a6dd0 | npc.shopper | tired | wasm en-us+m2 p39 s166 | 5.09 |
| 0572f47dfb141b0a | misc.3-3eb9ea71 | npc.show_groom | neutral | wasm en-us+m3 p29 s152 | 4.15 |
| 0db6eb91415b7bd2 | scenes.5-fb9c26c1 | npc.show_groom | panicked | wasm en-us+m3 p29 s152 | 4.00 |
| 3259a024a9bd17d3 | scenes.5-fb9c26c1 | npc.show_groom | wry | wasm en-us+m3 p29 s152 | 5.43 |
| 418aec2042be8ef7 | misc.3-3eb9ea71 | npc.show_groom | neutral | wasm en-us+m3 p29 s152 | 3.51 |
| 425806d740b2560c | scenes.5-fb9c26c1 | npc.show_groom | urgent | wasm en-us+m3 p29 s152 | 4.44 |
| 49f7a7e36483fac6 | misc.3-3eb9ea71 | npc.show_groom | neutral | wasm en-us+m3 p29 s152 | 3.85 |
| 50218b90cf45aea7 | misc.3-3eb9ea71 | npc.show_groom | neutral | wasm en-us+m3 p29 s152 | 3.67 |
| 709ec58690cc6229 | scenes.5-fb9c26c1 | npc.show_groom | panicked | wasm en-us+m3 p29 s152 | 3.93 |
| b51033bcc79db873 | scenes.5-fb9c26c1 | npc.show_groom | urgent | wasm en-us+m3 p29 s152 | 4.88 |
| bf5f45c4cd0ef133 | scenes.5-fb9c26c1 | npc.show_groom | relieved | wasm en-us+m3 p29 s152 ~warm | 5.44 |
| 128b4a7b773feafc | scenes.1-b22ba48f | npc.sign_painter | dry | wasm en-us+klatt p27 s147 | 4.67 |
| 339f32a48806e8ad | scenes.1-b22ba48f | npc.sign_painter | annoyed | wasm en-us+m4 p35 s162 | 4.03 |
| 6c93895ae8b6ecfb | scenes.3-73b7f21e | npc.sign_painter | fond | wasm en-us+m4 p31 s151 ~soft | 7.02 |
| b28e4d1dd6e8e908 | scenes.3-73b7f21e | npc.sign_painter | satisfied | wasm en-us+m4 p31 s151 ~proud | 6.77 |
| bc63b94f065c599e | scenes.3-73b7f21e | npc.sign_painter | conspiratorial | wasm en-us+m4 p31 s151 ~quiet | 6.75 |
| beecedf8c4fde4e1 | scenes.1-b22ba48f | npc.sign_painter | annoyed | wasm en-us+m4 p35 s162 | 2.53 |
| dcb6fbe549d0fb1a | scenes.1-b22ba48f | npc.sign_painter | dry | wasm en-us+klatt p36 s162 | 3.37 |
| 1b7be7e2bf3d1a0b | barks.16-8a60d302 | npc.sleep | flat | wasm en-us+klatt6 p64 s172 | 3.70 |
| 288ebd3c2ca8c117 | barks.16-8a60d302 | npc.sleep | wry | wasm en-us+klatt6 p64 s172 | 4.65 |
| 2db6afdc1c70729b | barks.16-8a60d302 | npc.sleep | weary | wasm en-us+klatt6 p64 s172 | 3.90 |
| 352c2013de3e45b6 | barks.16-8a60d302 | npc.sleep | uneasy | wasm en-us+klatt6 p64 s172 ~worried | 4.02 |
| 57a9a201239aee74 | barks.16-8a60d302 | npc.sleep | flat | wasm en-us+klatt6 p64 s172 | 4.32 |
| 5e5d46831abb2540 | barks.16-8a60d302 | npc.sleep | tired | wasm en-us+klatt6 p64 s172 | 4.69 |
| 663e1a684256c6e9 | barks.16-8a60d302 | npc.sleep | wry | wasm en-us+klatt6 p64 s172 | 4.09 |
| 8dbc026e3c2c9311 | barks.16-8a60d302 | npc.sleep | tired | wasm en-us+klatt6 p64 s172 | 5.16 |
| 8eb5130517c3dca8 | barks.16-8a60d302 | npc.sleep | flat | wasm en-us+klatt6 p64 s172 | 3.97 |
| b6008fe427b00861 | barks.16-8a60d302 | npc.sleep | friendly | wasm en-us+klatt6 p64 s172 | 4.69 |
| c6aaca6bc99b665a | barks.16-8a60d302 | npc.sleep | suspicious | wasm en-us+klatt6 p64 s172 ~worried | 4.26 |
| 001708d8e905407f | scenes.4-096642da | npc.sro_resident | innocent | wasm en-us+m1 p28 s148 ~friendly | 3.64 |
| 01119ef2e6b41469 | scenes.3-73b7f21e | npc.sro_resident | firm | wasm en-us+f2 p52 s148 ~serious | 5.44 |
| 068556a3207ede2a | scenes.4-096642da | npc.sro_resident | innocent | wasm en-us+m1 p28 s148 ~friendly | 1.15 |
| 0a58fdbab2eecddf | scenes.3-73b7f21e | npc.sro_resident | firm | wasm en-us+m2 p28 s148 ~serious | 3.96 |
| 0b5813ce0faab691 | misc.2-01910257 | npc.sro_resident | neutral | wasm en-us+m1 p30 s150 | 4.50 |
| 0ede3942cf3b0a6b | scenes.4-096642da | npc.sro_resident | dry | wasm en-us+f3 p52 s148 | 2.30 |
| 11c6a508c09374c5 | scenes.4-096642da | npc.sro_resident | gentle | wasm en-us+m1 p28 s148 ~soft | 4.59 |
| 17a1590ced15da23 | scenes.4-096642da | npc.sro_resident | wry | wasm en-us+f2 p52 s148 | 4.82 |
| 197669f8090c1bf1 | scenes.4-096642da | npc.sro_resident | wary | wasm en-us+f3 p52 s148 ~worried | 1.10 |
| 1fd4194435c6cfff | scenes.2-2104109d | npc.sro_resident | complaining | wasm en-us+f3 p52 s148 ~annoyed | 4.50 |
| 20a6f0d82effb487 | scenes.4-096642da | npc.sro_resident | dry | wasm en-us+m1 p28 s148 | 0.57 |
| 2b61670e6a011d17 | scenes.4-096642da | npc.sro_resident | dry | wasm en-us+m2 p28 s148 | 0.58 |
| 308519906b9e4199 | scenes.2-2104109d | npc.sro_resident | amused | wasm en-us+f3 p52 s148 ~friendly | 3.80 |
| 3282001e101d04dd | scenes.1-b22ba48f | npc.sro_resident | uneasy | wasm en-us+f3 p52 s148 ~worried | 4.59 |
| 364b21bbd8eaf1e2 | scenes.2-2104109d | npc.sro_resident | sad | wasm en-us+f3 p52 s148 | 6.63 |
| 3ce363eb9882a576 | scenes.4-096642da | npc.sro_resident | low | wasm en-us+f3 p52 s148 | 4.85 |
| 4a320a1ef13c5543 | scenes.4-096642da | npc.sro_resident | steady | wasm en-us+m1 p28 s148 ~dry | 2.92 |
| 4ab9ec7a0fe081e5 | scenes.3-73b7f21e | npc.sro_resident | dry | wasm en-us+m1 p28 s148 | 0.84 |
| 4d88c302bfea1c51 | scenes.1-b22ba48f | npc.sro_resident | plain | wasm en-us+f3 p52 s148 | 2.96 |
| 4da5788f77bae7d0 | scenes.3-73b7f21e | npc.sro_resident | hot | wasm en-us+m2 p28 s148 | 4.53 |
| 51e4d854b5bbfe6d | scenes.4-096642da | npc.sro_resident | hopeful | wasm en-us+m2 p28 s148 ~soft | 0.80 |
| 541f4ab8295ac58f | scenes.2-2104109d | npc.sro_resident | wry | wasm en-us+f2 p52 s148 | 3.87 |
| 54fb698b108a0a66 | scenes.2-2104109d | npc.sro_resident | soft | wasm en-us+m1 p28 s148 | 3.57 |
| 593fc96a62982f85 | scenes.3-73b7f21e | npc.sro_resident | sly | wasm en-us+m1 p28 s148 ~quiet | 4.51 |
| 5a617469b4a69550 | scenes.4-096642da | npc.sro_resident | dry | wasm en-us+f2 p52 s148 | 4.22 |
| 5aa1607d95233d88 | scenes.2-2104109d | npc.sro_resident | curious | wasm en-us+m1 p28 s148 ~friendly | 1.14 |
| 5bc5f32c424ac6fd | misc.3-3eb9ea71 | npc.sro_resident | neutral | wasm en-us+m1 p30 s150 | 3.61 |
| 5e7d1f3b3947eea2 | scenes.0-d32e4d77 | npc.sro_resident | proud | wasm en-us+m1 p30 s150 | 4.91 |
| 6117bd74120d9755 | scenes.4-096642da | npc.sro_resident | soft | wasm en-us+f3 p52 s148 | 2.00 |
| 613a538775640ea6 | scenes.0-d32e4d77 | npc.sro_resident | proud | wasm en-us+m1 p30 s150 | 4.68 |
| 659155361cfd0d4b | scenes.1-b22ba48f | npc.sro_resident | plain | wasm en-us+f3 p52 s148 | 2.94 |
| 6c88065aa991f27b | scenes.0-d32e4d77 | npc.sro_resident | worried | wasm en-us+m1 p30 s150 | 4.85 |
| 6dae1d88cf1afa65 | scenes.3-73b7f21e | npc.sro_resident | practical | wasm en-us+f2 p52 s148 ~dry | 1.20 |
| 76c5ee7b71f1b466 | scenes.5-fb9c26c1 | npc.sro_resident | grateful | wasm en-us+m1 p30 s150 ~soft | 4.49 |
| 8053cb01e73000e4 | scenes.7-6036dec4 | npc.sro_resident | friendly | wasm en-us+m1 p30 s150 | 3.82 |
| 855ee3c5a03c8260 | scenes.4-096642da | npc.sro_resident | uneasy | wasm en-us+m2 p28 s148 ~worried | 4.45 |
| 8a72966cda1a1bb9 | scenes.4-096642da | npc.sro_resident | patient | wasm en-us+m1 p28 s148 ~soft | 3.16 |
| 8b5e913ca9251269 | scenes.3-73b7f21e | npc.sro_resident | bright | wasm en-us+f3 p52 s148 ~cheerful | 3.86 |
| 8d03b39ef4534219 | scenes.1-b22ba48f | npc.sro_resident | plain | wasm en-us+f3 p52 s148 | 2.70 |
| 8dd159e203d1bebb | scenes.3-73b7f21e | npc.sro_resident | worried | wasm en-us+m2 p28 s148 | 5.00 |
| 8e85ef53a989583c | scenes.0-d32e4d77 | npc.sro_resident | worried | wasm en-us+m1 p30 s150 | 4.95 |
| 931acf4c7a662d8b | scenes.3-73b7f21e | npc.sro_resident | grim | wasm en-us+f2 p52 s148 ~cold | 4.74 |
| 93f7f91674e33d9b | scenes.2-2104109d | npc.sro_resident | tired | wasm en-us+f3 p52 s148 | 5.86 |
| 9ee159059306f95a | scenes.1-b22ba48f | npc.sro_resident | plain | wasm en-us+f3 p52 s148 | 1.40 |
| a0088ef019ba2e91 | scenes.4-096642da | npc.sro_resident | hopeful | wasm en-us+m2 p28 s148 ~soft | 1.70 |
| a1224362d191778b | scenes.5-fb9c26c1 | npc.sro_resident | apologetic | wasm en-us+m1 p30 s150 ~worried | 5.13 |
| a3c208df40a11324 | scenes.3-73b7f21e | npc.sro_resident | bright | wasm en-us+f3 p52 s148 ~cheerful | 1.70 |
| a9879e6c4cc2f855 | scenes.0-d32e4d77 | npc.sro_resident | suspicious | wasm en-us+m1 p30 s150 ~worried | 4.62 |
| addad8510a208406 | scenes.2-2104109d | npc.sro_resident | amused | wasm en-us+f3 p52 s148 ~friendly | 2.80 |
| af844beef3dae471 | scenes.0-d32e4d77 | npc.sro_resident | wary | wasm en-us+m1 p30 s150 ~worried | 4.21 |
| b6b81856a0362ba7 | scenes.0-d32e4d77 | npc.sro_resident | sad | wasm en-us+m1 p30 s150 | 4.90 |
| c1c3e8af165cb058 | scenes.1-b22ba48f | npc.sro_resident | sharp | wasm en-us+f2 p52 s148 ~crisp | 2.88 |
| c2391ecd2938533c | scenes.4-096642da | npc.sro_resident | suspicious | wasm en-us+f3 p52 s148 ~worried | 2.53 |
| c244dc39c8a31538 | scenes.0-d32e4d77 | npc.sro_resident | tired | wasm en-us+m1 p30 s150 | 6.47 |
| c5b01759952875f8 | scenes.4-096642da | npc.sro_resident | stern | wasm en-us+f3 p52 s148 ~cold | 1.30 |
| cb29759e967eb5b3 | scenes.4-096642da | npc.sro_resident | soft | wasm en-us+m1 p28 s148 | 3.18 |
| d4904700188ef35b | scenes.1-b22ba48f | npc.sro_resident | plain | wasm en-us+f3 p52 s148 | 3.93 |
| ddc4a1e3f2993686 | scenes.1-b22ba48f | npc.sro_resident | plain | wasm en-us+f3 p52 s148 | 2.77 |
| de3fd2d2220518db | scenes.3-73b7f21e | npc.sro_resident | stubborn | wasm en-us+m2 p28 s148 ~annoyed | 2.77 |
| e441c7192b15ab9a | scenes.7-6036dec4 | npc.sro_resident | dry | wasm en-us+m1 p30 s150 | 4.67 |
| e82fb72741a7ac94 | scenes.4-096642da | npc.sro_resident | tired | wasm en-us+m2 p28 s148 | 1.10 |
| eca5e07c407c1cd9 | scenes.7-6036dec4 | npc.sro_resident | friendly | wasm en-us+m1 p30 s150 | 4.84 |
| f092c9ccbc66061f | scenes.0-d32e4d77 | npc.sro_resident | angry | wasm en-us+m1 p30 s150 | 4.61 |
| f4ea1b6072fdddab | scenes.4-096642da | npc.sro_resident | dry | wasm en-us+f2 p52 s148 | 1.10 |
| f8a367e2f9bee97b | scenes.0-d32e4d77 | npc.sro_resident | tired | wasm en-us+m1 p30 s150 | 5.95 |
| fc604fcd14587550 | misc.2-01910257 | npc.sro_resident | neutral | wasm en-us+m1 p30 s150 | 3.94 |
| fd93cb66cbf72129 | scenes.7-6036dec4 | npc.sro_resident | angry | wasm en-us+m1 p30 s150 | 3.31 |
| fe870894fa4fa7e7 | scenes.4-096642da | npc.sro_resident | fond | wasm en-us+f2 p52 s148 ~soft | 4.69 |
| 03ed0f343c6f634b | barks.17-42b44a16 | npc.sro | contemptuous | wasm en-us+f4 p66 s173 ~cold | 2.69 |
| 058b9b0529d2a042 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.74 |
| 072e9a71ed1e4c9e | barks.16-8a60d302 | npc.sro | calm | wasm en-us+f4 p66 s173 ~dry | 4.38 |
| 0979198575f73fc8 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 2.95 |
| 09c7b2939f3674c8 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.30 |
| 0bddce55aa50d706 | barks.16-8a60d302 | npc.sro | alarmed | wasm en-us+f4 p66 s173 | 2.22 |
| 0eee3d9aaca3073f | barks.17-42b44a16 | npc.sro | dry | wasm en-us+f4 p66 s173 | 2.78 |
| 0f19a53152d3ff6c | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 2.30 |
| 0f6b7f912fe4ab98 | barks.16-8a60d302 | npc.sro | sad | wasm en-us+f4 p66 s173 | 4.89 |
| 13304fc32c3997e6 | barks.16-8a60d302 | npc.sro | warm | wasm en-us+f4 p66 s173 | 2.57 |
| 17a17c958753c29e | barks.16-8a60d302 | npc.sro | formal | wasm en-us+f4 p66 s173 | 2.79 |
| 17bc77331144d516 | barks.16-8a60d302 | npc.sro | angry | wasm en-us+f4 p66 s173 | 2.62 |
| 193873952f7c530e | barks.16-8a60d302 | npc.sro | worried | wasm en-us+f4 p66 s173 | 2.88 |
| 1af738179a37aad6 | barks.16-8a60d302 | npc.sro | brisk | wasm en-us+f4 p66 s173 | 2.70 |
| 1d14fe4f7d788fea | barks.16-8a60d302 | npc.sro | scared | wasm en-us+f4 p66 s173 ~panicked | 3.26 |
| 1e8194a520e3c69a | barks.17-42b44a16 | npc.sro | alarmed | wasm en-us+f4 p66 s173 | 2.67 |
| 20386359bc0daebe | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 3.35 |
| 267b602473fa47af | barks.16-8a60d302 | npc.sro | steady | wasm en-us+f4 p66 s173 ~dry | 3.26 |
| 2bced2e323ea9fea | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 4.07 |
| 2bd20a3ec562e78f | barks.17-42b44a16 | npc.sro | steady | wasm en-us+f4 p66 s173 ~dry | 4.19 |
| 30842e73a8fe8e2a | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 2.50 |
| 317e53ca02ecc1ed | barks.16-8a60d302 | npc.sro | hushed | wasm en-us+f4 p66 s173 | 3.35 |
| 3728371cca6c42df | barks.17-42b44a16 | npc.sro | suspicious | wasm en-us+f4 p66 s173 ~worried | 2.47 |
| 3733e7c4ef1cb161 | barks.16-8a60d302 | npc.sro | startled | wasm en-us+f4 p66 s173 | 2.64 |
| 3eb84ee2b114d2f7 | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 2.24 |
| 3ee2a345e7a72348 | barks.17-42b44a16 | npc.sro | worried | wasm en-us+f4 p66 s173 | 1.50 |
| 3f9419f8036a29b9 | barks.16-8a60d302 | npc.sro | friendly | wasm en-us+f4 p66 s173 | 2.75 |
| 413a53497a06cf74 | barks.16-8a60d302 | npc.sro | tense | wasm en-us+f4 p66 s173 ~worried | 2.81 |
| 4162058b5351c6ba | barks.16-8a60d302 | npc.sro | angry | wasm en-us+f4 p66 s173 | 3.35 |
| 42bc77a98248b756 | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 4.40 |
| 440757fa8aec1a4b | barks.17-42b44a16 | npc.sro | furious | wasm en-us+f4 p66 s173 ~angry | 2.28 |
| 4a8644a77e4ad306 | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.53 |
| 4e645af1644b42ba | barks.16-8a60d302 | npc.sro | grudging | wasm en-us+f4 p66 s173 ~dry | 2.25 |
| 55a30dcf84df1416 | barks.16-8a60d302 | npc.sro | whispering | wasm en-us+f4 p66 s173 | 3.37 |
| 57bf078063a1a4cd | barks.16-8a60d302 | npc.sro | easy | wasm en-us+f4 p66 s173 | 4.15 |
| 5815fbfb180c3e1c | barks.16-8a60d302 | npc.sro | startled | wasm en-us+f4 p66 s173 | 2.20 |
| 59f0f30e537141f1 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 4.33 |
| 5b555c4dab01e9be | barks.17-42b44a16 | npc.sro | cheerful | wasm en-us+f4 p66 s173 | 2.17 |
| 5cebc096250adc37 | barks.17-42b44a16 | npc.sro | dry | wasm en-us+f4 p66 s173 | 3.30 |
| 5f0046fb9105e300 | barks.17-42b44a16 | npc.sro | cheerful | wasm en-us+f4 p66 s173 | 2.07 |
| 60f1b9d2c6c5d379 | barks.17-42b44a16 | npc.sro | wistful | wasm en-us+f4 p66 s173 ~sad | 4.77 |
| 646d0dc98d22a7a0 | barks.16-8a60d302 | npc.sro | friendly | wasm en-us+f4 p66 s173 | 4.36 |
| 647d66b0b70c265f | barks.17-42b44a16 | npc.sro | worried | wasm en-us+f4 p66 s173 | 1.64 |
| 664a6df94055efd4 | barks.16-8a60d302 | npc.sro | concerned | wasm en-us+f4 p66 s173 | 4.07 |
| 68933ca625f9e9e3 | barks.16-8a60d302 | npc.sro | worried | wasm en-us+f4 p66 s173 | 2.87 |
| 6bf1dc58213f0119 | barks.16-8a60d302 | npc.sro | weary | wasm en-us+f4 p66 s173 | 3.79 |
| 6ccd61f2e1f37997 | barks.17-42b44a16 | npc.sro | sad | wasm en-us+f4 p66 s173 | 4.70 |
| 6d66969558c15268 | barks.16-8a60d302 | npc.sro | worried | wasm en-us+f4 p66 s173 | 2.77 |
| 6df6266cad176c0b | barks.17-42b44a16 | npc.sro | low | wasm en-us+f4 p66 s173 | 4.70 |
| 711002c51cc2b4ac | barks.17-42b44a16 | npc.sro | calm | wasm en-us+f4 p66 s173 ~dry | 2.90 |
| 722c537eda3a400d | barks.16-8a60d302 | npc.sro | sly | wasm en-us+f4 p66 s173 ~quiet | 4.35 |
| 73eba5444b57236b | barks.17-42b44a16 | npc.sro | impressed | wasm en-us+f4 p66 s173 ~annoyed | 1.50 |
| 73f60b724b6c709f | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.14 |
| 764967a36197e76a | barks.16-8a60d302 | npc.sro | annoyed | wasm en-us+f4 p66 s173 | 3.14 |
| 7be9d4702c056bd3 | barks.16-8a60d302 | npc.sro | annoyed | wasm en-us+f4 p66 s173 | 2.24 |
| 7c7f6549f692e5e0 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.80 |
| 7cc599eebd38a575 | barks.16-8a60d302 | npc.sro | cold | wasm en-us+f4 p66 s173 | 3.69 |
| 7cee998da943decc | barks.16-8a60d302 | npc.sro | annoyed | wasm en-us+f4 p66 s173 | 2.21 |
| 7d5f66f1d8703956 | barks.16-8a60d302 | npc.sro | angry | wasm en-us+f4 p66 s173 | 3.06 |
| 7e8e31c3b1f0e79c | barks.17-42b44a16 | npc.sro | low | wasm en-us+f4 p66 s173 | 4.18 |
| 7ea80b58d2a23161 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.98 |
| 7ea8333377a8a4ec | barks.16-8a60d302 | npc.sro | kind | wasm en-us+f4 p66 s173 ~soft | 3.67 |
| 7f3a999209378285 | barks.16-8a60d302 | npc.sro | annoyed | wasm en-us+f4 p66 s173 | 3.00 |
| 7fad894ed977a195 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.10 |
| 8387800de5faea94 | barks.16-8a60d302 | npc.sro | worried | wasm en-us+f4 p66 s173 | 3.40 |
| 86af5e562ccfc44d | barks.17-42b44a16 | npc.sro | warm | wasm en-us+f4 p66 s173 | 4.13 |
| 8949db2e746e4847 | barks.16-8a60d302 | npc.sro | annoyed | wasm en-us+f4 p66 s173 | 3.44 |
| 8bf328769ff887ad | barks.17-42b44a16 | npc.sro | lonely | wasm en-us+f4 p66 s173 ~sad | 4.66 |
| 8d9d395b1a4bf0ea | barks.16-8a60d302 | npc.sro | softening | wasm en-us+f4 p66 s173 ~soft | 3.32 |
| 9033a630e3e3d53f | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.06 |
| 9315cb9e2d1bd2df | barks.16-8a60d302 | npc.sro | annoyed | wasm en-us+f4 p66 s173 | 2.09 |
| 9395424fcbcfc57a | barks.17-42b44a16 | npc.sro | dry | wasm en-us+f4 p66 s173 | 2.00 |
| 9419396ea102599b | barks.16-8a60d302 | npc.sro | proud | wasm en-us+f4 p66 s173 | 2.89 |
| 99c9cdab068e35cc | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 4.11 |
| 9ab5ce19f084c9e6 | barks.16-8a60d302 | npc.sro | angry | wasm en-us+f4 p66 s173 | 3.07 |
| 9bc592c1284abbc8 | barks.16-8a60d302 | npc.sro | steady | wasm en-us+f4 p66 s173 ~dry | 2.59 |
| 9d409cbd5186239e | barks.17-42b44a16 | npc.sro | weary | wasm en-us+f4 p66 s173 | 3.43 |
| 9e77d5b48426b297 | barks.16-8a60d302 | npc.sro | alarmed | wasm en-us+f4 p66 s173 | 1.80 |
| a4c7941be2d0b48a | barks.16-8a60d302 | npc.sro | grateful | wasm en-us+f4 p66 s173 ~soft | 3.42 |
| a6ff6ef7003e70c6 | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 4.00 |
| a78846901225f5b7 | barks.16-8a60d302 | npc.sro | provoking | wasm en-us+f4 p66 s173 ~angry | 3.03 |
| a8cb3fba28d61e1f | barks.17-42b44a16 | npc.sro | hushed | wasm en-us+f4 p66 s173 | 4.63 |
| aa0d4ae126a77e92 | barks.16-8a60d302 | npc.sro | furious | wasm en-us+f4 p66 s173 ~angry | 3.50 |
| adaa3e74a69ba507 | barks.16-8a60d302 | npc.sro | scared | wasm en-us+f4 p66 s173 ~panicked | 3.33 |
| aeacaf9706de2d0e | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 4.06 |
| b27367d767e6dc46 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.63 |
| b6154e0c46ac36c9 | barks.16-8a60d302 | npc.sro | angry | wasm en-us+f4 p66 s173 | 2.82 |
| b7ac9e656b471e24 | barks.16-8a60d302 | npc.sro | cold | wasm en-us+f4 p66 s173 | 3.82 |
| b80061c004074ad3 | barks.16-8a60d302 | npc.sro | scared | wasm en-us+f4 p66 s173 ~panicked | 3.04 |
| b92c2c99333780ae | barks.16-8a60d302 | npc.sro | nervous | wasm en-us+f4 p66 s173 ~worried | 2.64 |
| c0076e71f29f39aa | barks.16-8a60d302 | npc.sro | scared | wasm en-us+f4 p66 s173 ~panicked | 2.83 |
| c58efaf61d504bef | barks.16-8a60d302 | npc.sro | proud | wasm en-us+f4 p66 s173 | 3.49 |
| ca1b9096d70dae41 | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 3.64 |
| cf5dc9cf2952fa4e | barks.16-8a60d302 | npc.sro | grumbling | wasm en-us+f4 p66 s173 ~annoyed | 2.48 |
| d259ece5382e7886 | barks.17-42b44a16 | npc.sro | alarmed | wasm en-us+f4 p66 s173 | 2.70 |
| d2e4c306c9cf1657 | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 2.91 |
| d38dc50b476b4850 | barks.17-42b44a16 | npc.sro | sad | wasm en-us+f4 p66 s173 | 3.45 |
| d6463a02b889a37b | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 3.02 |
| d66241ac7baa8855 | barks.16-8a60d302 | npc.sro | tired | wasm en-us+f4 p66 s173 | 3.57 |
| d7238e0fa27f9782 | barks.17-42b44a16 | npc.sro | low | wasm en-us+f4 p66 s173 | 3.60 |
| d74b3f23fb1e76f8 | barks.17-42b44a16 | npc.sro | dry | wasm en-us+f4 p66 s173 | 2.75 |
| dbe237b72cf5afc4 | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 2.44 |
| dcd862b254fb8bbb | barks.16-8a60d302 | npc.sro | gruff | wasm en-us+f4 p66 s173 | 3.49 |
| ddd8c2094fa7f452 | barks.16-8a60d302 | npc.sro | alarmed | wasm en-us+f4 p66 s173 | 2.45 |
| dea62e0955a0d17c | barks.16-8a60d302 | npc.sro | hurt | wasm en-us+f4 p66 s173 ~sad | 3.75 |
| e5f654ead6b4c71d | barks.17-42b44a16 | npc.sro | dry | wasm en-us+f4 p66 s173 | 3.76 |
| e63a9b00942457cf | barks.16-8a60d302 | npc.sro | bitter | wasm en-us+f4 p66 s173 ~sad | 4.65 |
| e6739a4e311f1b43 | barks.16-8a60d302 | npc.sro | cheerful | wasm en-us+f4 p66 s173 | 2.41 |
| e9a2bc4ad3b0610d | barks.17-42b44a16 | npc.sro | wry | wasm en-us+f4 p66 s173 | 2.00 |
| f00d2f126d6f951b | barks.16-8a60d302 | npc.sro | wry | wasm en-us+f4 p66 s173 | 4.91 |
| f0c764f98b5baba8 | barks.16-8a60d302 | npc.sro | dry | wasm en-us+f4 p66 s173 | 3.05 |
| fbb85d6fa1c46b8c | barks.16-8a60d302 | npc.sro | angry | wasm en-us+f4 p66 s173 | 3.04 |
| ff5a3179db5fe176 | barks.16-8a60d302 | npc.sro | scared | wasm en-us+f4 p66 s173 ~panicked | 1.89 |
| fffd57ea3f8c6f7f | barks.16-8a60d302 | npc.sro | tired | wasm en-us+f4 p66 s173 | 4.83 |
| 0bb913b944b9351a | scenes.7-6036dec4 | npc.stickup_man | sunburned | wasm en-us+m6 p33 s159 ~friendly | 4.85 |
| 0c6ed7770734784e | scenes.7-6036dec4 | npc.stickup_man | awkward | wasm en-us+m6 p33 s159 ~worried | 4.58 |
| 0e47eb19704516ec | misc.0-e38f8267 | npc.stickup_man | panicked | wasm en-us+m6 p33 s159 | 2.76 |
| 146c956c21f6c4a1 | misc.1-d84ec30a | npc.stickup_man | winded | wasm en-us+m6 p33 s159 ~urgent | 2.55 |
| 19c2a949b197921c | misc.0-e38f8267 | npc.stickup_man | nervous | wasm en-us+m6 p33 s159 ~worried | 2.82 |
| 2e649e5bcc4dbeba | scenes.4-096642da | npc.stickup_man | desperate | wasm en-us+m6 p33 s159 ~panicked | 4.40 |
| 3a4c6560a673ded3 | scenes.5-fb9c26c1 | npc.stickup_man | impressed | wasm en-us+m6 p33 s159 ~annoyed | 4.35 |
| 3be4c58d5425c7ca | scenes.7-6036dec4 | npc.stickup_man | low | wasm en-us+m6 p33 s159 | 6.70 |
| 45482f769dbab981 | scenes.7-6036dec4 | npc.stickup_man | steady | wasm en-us+m6 p33 s159 ~dry | 4.78 |
| 5e7cad2631da59d3 | misc.1-d84ec30a | npc.stickup_man | rattled | wasm en-us+m6 p33 s159 | 3.34 |
| 72c66b3ac12907cd | scenes.5-fb9c26c1 | npc.stickup_man | flat | wasm en-us+m6 p33 s159 | 5.76 |
| 8aea2ffac98e48e3 | scenes.4-096642da | npc.stickup_man | low | wasm en-us+m6 p33 s159 | 4.59 |
| 8c9d11134d55ac5e | misc.1-d84ec30a | npc.stickup_man | giddy | wasm en-us+m6 p33 s159 ~cheerful | 1.96 |
| 8f668d689af6c6a3 | scenes.5-fb9c26c1 | npc.stickup_man | low | wasm en-us+m6 p33 s159 | 6.13 |
| 94465d057b01d57a | scenes.4-096642da | npc.stickup_man | broken | wasm en-us+m6 p33 s159 ~sad | 2.84 |
| 9c072bd862ecebf5 | misc.1-d84ec30a | npc.stickup_man | winded | wasm en-us+m6 p33 s159 ~urgent | 1.62 |
| a398b5c9ecf866f6 | misc.1-d84ec30a | npc.stickup_man | giddy | wasm en-us+m6 p33 s159 ~cheerful | 1.33 |
| ab2367a68deb4591 | scenes.5-fb9c26c1 | npc.stickup_man | horrified | wasm en-us+m6 p33 s159 | 5.62 |
| bdae7c08c3427333 | misc.3-3eb9ea71 | npc.stickup_man | neutral | wasm en-us+m6 p33 s159 | 3.87 |
| c97136c14e1ecb08 | scenes.4-096642da | npc.stickup_man | stunned | wasm en-us+m6 p33 s159 ~startled | 2.74 |
| cc17444e07173f1d | misc.1-d84ec30a | npc.stickup_man | jumpy | wasm en-us+m6 p33 s159 | 2.81 |
| d9fc26f4b9701dd7 | misc.0-e38f8267 | npc.stickup_man | nervous | wasm en-us+m6 p33 s159 ~worried | 2.06 |
| e6c87164f94d84b9 | misc.1-d84ec30a | npc.stickup_man | giddy | wasm en-us+m6 p33 s159 ~cheerful | 1.79 |
| ef4b07544a7d4675 | misc.0-e38f8267 | npc.stickup_man | giddy | wasm en-us+m6 p33 s159 ~cheerful | 3.76 |
| fa5141bc2bfcf9e7 | scenes.4-096642da | npc.stickup_man | grudging | wasm en-us+m6 p33 s159 ~dry | 4.61 |
| fad1e1c94274a35e | scenes.5-fb9c26c1 | npc.stickup_man | wry | wasm en-us+m6 p33 s159 | 3.94 |
| 480e19d3c91834cc | scenes.1-b22ba48f | npc.stoop_husband | plain | wasm en-us+m1 p43 s172 | 3.15 |
| 49acd27757c57194 | scenes.1-b22ba48f | npc.stoop_husband | plain | wasm en-us+m1 p43 s172 | 1.23 |
| 4db3f948e28ff399 | scenes.1-b22ba48f | npc.stoop_husband | plain | wasm en-us+m1 p43 s172 | 3.01 |
| 7f7aedc34bbfebf4 | scenes.1-b22ba48f | npc.stoop_husband | plain | wasm en-us+m1 p43 s172 | 0.99 |
| 8a78f7eaa2abe825 | scenes.4-096642da | npc.stoop_husband | exasperated | wasm en-us+m7 p37 s163 ~annoyed | 4.75 |
| ac0c8dd0ec8e27b9 | scenes.2-2104109d | npc.stoop_husband | tired | wasm en-us+m1 p43 s172 | 4.12 |
| bcd9bb1d3faabed6 | misc.3-3eb9ea71 | npc.stoop_husband | neutral | wasm en-us+m7 p37 s163 | 3.91 |
| c74d71f09b809bed | scenes.4-096642da | npc.stoop_husband | deflating | wasm en-us+m7 p37 s163 ~sad | 6.30 |
| d0e7b0f246a8df83 | scenes.1-b22ba48f | npc.stoop_husband | plain | wasm en-us+m1 p43 s172 | 2.70 |
| dac851ad374f1e24 | scenes.1-b22ba48f | npc.stoop_husband | plain | wasm en-us+m2 p44 s172 | 1.90 |
| dfc8bdbb4a997608 | scenes.1-b22ba48f | npc.stoop_husband | tired | wasm en-us+m1 p43 s172 | 4.57 |
| 019f5fc36df0e216 | scenes.1-b22ba48f | npc.stoop_wife | plain | wasm en-us+klatt2 p64 s168 | 2.80 |
| 04c3a6047afcaae7 | scenes.1-b22ba48f | npc.stoop_wife | plain | wasm en-us+klatt2 p64 s168 | 1.53 |
| 12b355671b6f78b4 | scenes.4-096642da | npc.stoop_wife | considering | wasm en-us+f5 p57 s158 ~dry | 5.52 |
| 4a97a06eadd509ff | scenes.1-b22ba48f | npc.stoop_wife | plain | wasm en-us+klatt2 p64 s168 | 1.87 |
| 7d5b320bde1ccf6e | scenes.1-b22ba48f | npc.stoop_wife | plain | wasm en-us+f4 p64 s168 | 1.10 |
| 90541d026e2ddf19 | scenes.1-b22ba48f | npc.stoop_wife | plain | wasm en-us+klatt2 p64 s168 | 2.03 |
| 92303555a57944aa | scenes.1-b22ba48f | npc.stoop_wife | plain | wasm en-us+f4 p64 s168 | 3.38 |
| 9672c98d8e6feb72 | misc.3-3eb9ea71 | npc.stoop_wife | neutral | wasm en-us+f5 p57 s158 | 4.23 |
| 9838ba1900d35170 | scenes.2-2104109d | npc.stoop_wife | firm | wasm en-us+klatt2 p64 s168 ~serious | 2.59 |
| 9c1c5fb39092890a | scenes.2-2104109d | npc.stoop_wife | angry | wasm en-us+klatt2 p64 s168 | 3.53 |
| 0ec84d9ad6dbd00b | barks.17-42b44a16 | npc.street_tough | grudging | wasm en-us+f2 p45 s162 ~dry | 4.20 |
| 26275578f1ff0a53 | barks.17-42b44a16 | npc.street_tough | grudging | wasm en-us+f2 p45 s162 ~dry | 2.02 |
| 2794a0ab74ae5dfa | barks.17-42b44a16 | npc.street_tough | cold | wasm en-us+f2 p45 s162 | 3.30 |
| 27e5a6f546e6de04 | barks.17-42b44a16 | npc.street_tough | softening | wasm en-us+f2 p45 s162 ~soft | 3.52 |
| 2f06b04a8fbdcb71 | barks.17-42b44a16 | npc.street_tough | alert | wasm en-us+f2 p45 s162 | 1.71 |
| 35d3d418f5d9a795 | barks.17-42b44a16 | npc.street_tough | angry | wasm en-us+f2 p45 s162 | 2.30 |
| 4abbfac4adb185ef | barks.17-42b44a16 | npc.street_tough | angry | wasm en-us+f2 p45 s162 | 3.24 |
| 4cff0dd8ba784e1b | barks.17-42b44a16 | npc.street_tough | cold | wasm en-us+f2 p45 s162 | 3.28 |
| 51c3b59d606cc944 | barks.17-42b44a16 | npc.street_tough | cocky | wasm en-us+f2 p45 s162 | 2.07 |
| 54c1e24e89161371 | barks.17-42b44a16 | npc.street_tough | contemptuous | wasm en-us+f2 p45 s162 ~cold | 1.89 |
| 55dd2b28ad03d4ad | barks.17-42b44a16 | npc.street_tough | amused | wasm en-us+f2 p45 s162 ~friendly | 1.39 |
| 604fd183db463ad0 | barks.17-42b44a16 | npc.street_tough | annoyed | wasm en-us+f2 p45 s162 | 2.07 |
| 63608f6902e55930 | barks.17-42b44a16 | npc.street_tough | cold | wasm en-us+f2 p45 s162 | 2.72 |
| 68eae73d31dc21fa | barks.17-42b44a16 | npc.street_tough | amused | wasm en-us+f2 p45 s162 ~friendly | 2.50 |
| 6ec897827c591b4d | barks.17-42b44a16 | npc.street_tough | cocky | wasm en-us+f2 p45 s162 | 3.71 |
| 831c6a4c4b12c4b9 | barks.17-42b44a16 | npc.street_tough | amused | wasm en-us+f2 p45 s162 ~friendly | 2.63 |
| 843724cc2a5bf19b | barks.17-42b44a16 | npc.street_tough | menacing | wasm en-us+f2 p45 s162 ~cold | 4.18 |
| 962537d63c9ad947 | barks.17-42b44a16 | npc.street_tough | respectful | wasm en-us+f2 p45 s162 | 3.20 |
| 984c334c087cf917 | barks.17-42b44a16 | npc.street_tough | angry | wasm en-us+f2 p45 s162 | 2.68 |
| 9a14f3921e58fe9d | barks.17-42b44a16 | npc.street_tough | hungry | wasm en-us+f2 p45 s162 | 3.14 |
| a041bd110147e286 | barks.17-42b44a16 | npc.street_tough | low | wasm en-us+f2 p45 s162 | 5.43 |
| a1c5a6b02e4df61b | barks.17-42b44a16 | npc.street_tough | provoking | wasm en-us+f2 p45 s162 ~angry | 2.92 |
| a62d0099db5c0cd4 | barks.17-42b44a16 | npc.street_tough | mocking | wasm en-us+f2 p45 s162 ~dry | 3.34 |
| b0acbb27b4193088 | barks.17-42b44a16 | npc.street_tough | amused | wasm en-us+f2 p45 s162 ~friendly | 1.44 |
| b36ff4355cadf178 | barks.17-42b44a16 | npc.street_tough | cold | wasm en-us+f2 p45 s162 | 3.34 |
| c0e9cb9469601503 | barks.17-42b44a16 | npc.street_tough | menacing | wasm en-us+f2 p45 s162 ~cold | 3.38 |
| ea141cf79fe48084 | barks.17-42b44a16 | npc.street_tough | cocky | wasm en-us+f2 p45 s162 | 2.98 |
| f2763b7235449023 | barks.17-42b44a16 | npc.street_tough | furious | wasm en-us+f2 p45 s162 ~angry | 2.32 |
| f2c9b50368b45fc6 | barks.17-42b44a16 | npc.street_tough | mocking | wasm en-us+f2 p45 s162 ~dry | 1.80 |
| fdf525f96b5488cc | barks.17-42b44a16 | npc.street_tough | mocking | wasm en-us+f2 p45 s162 ~dry | 2.28 |
| fedfa4bb5febba48 | barks.17-42b44a16 | npc.street_tough | scared | wasm en-us+f2 p45 s162 ~panicked | 3.46 |
| 357171913305536a | scenes.2-2104109d | npc.strip_worker | dry | wasm en-us+f5 p61 s166 | 3.29 |
| 4490a384310b4e5b | scenes.0-d32e4d77 | npc.strip_worker | friendly | wasm en-us+f4 p68 s173 | 4.17 |
| 01304bc6c2f82feb | barks.17-42b44a16 | npc.strip | cold | wasm en-us+f4 p38 s159 | 3.77 |
| 06d6280ad122e05b | barks.18-45196a4b | npc.strip | dry | wasm en-us+f4 p38 s159 | 2.50 |
| 07c5b7aea83b8a13 | barks.17-42b44a16 | npc.strip | whispering | wasm en-us+f4 p38 s159 | 4.13 |
| 087b7494a13f3899 | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 1.90 |
| 11e7c605da3f52ec | barks.17-42b44a16 | npc.strip | angry | wasm en-us+f4 p38 s159 | 2.10 |
| 12596d2e54f6c555 | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 3.92 |
| 1871947a94a6f49d | barks.17-42b44a16 | npc.strip | alarmed | wasm en-us+f4 p38 s159 | 2.33 |
| 198daa8fc1fc0e94 | barks.17-42b44a16 | npc.strip | cold | wasm en-us+f4 p38 s159 | 4.12 |
| 1af40c4fc41ee298 | barks.17-42b44a16 | npc.strip | low | wasm en-us+f4 p38 s159 | 4.16 |
| 1b381f0f4c7e4b58 | barks.18-45196a4b | npc.strip | tired | wasm en-us+f4 p38 s159 | 7.79 |
| 27182781ef8aabf6 | barks.17-42b44a16 | npc.strip | startled | wasm en-us+f4 p38 s159 | 3.04 |
| 2c25e5566e54944b | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 2.12 |
| 33cfe4736f07d204 | barks.17-42b44a16 | npc.strip | tired | wasm en-us+f4 p38 s159 | 3.50 |
| 390e2127b8b54328 | barks.17-42b44a16 | npc.strip | worried | wasm en-us+f4 p38 s159 | 3.36 |
| 4030878d980b0a90 | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 2.34 |
| 40b8bb501d3ce86b | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.08 |
| 435c4ea01885f79f | barks.17-42b44a16 | npc.strip | angry | wasm en-us+f4 p38 s159 | 2.90 |
| 440672991337565e | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 3.69 |
| 45c17e545fce363f | barks.17-42b44a16 | npc.strip | sharp | wasm en-us+f4 p38 s159 ~crisp | 2.46 |
| 45f2b5938168be8e | barks.18-45196a4b | npc.strip | furious | wasm en-us+f4 p38 s159 ~angry | 3.06 |
| 4799e99ea6b53a25 | barks.17-42b44a16 | npc.strip | startled | wasm en-us+f4 p38 s159 | 2.00 |
| 4bbb2e901c3d1767 | barks.17-42b44a16 | npc.strip | friendly | wasm en-us+f4 p38 s159 | 4.38 |
| 4c9da7873c173f02 | barks.17-42b44a16 | npc.strip | scared | wasm en-us+f4 p38 s159 ~panicked | 3.70 |
| 502c22962b0812ef | barks.18-45196a4b | npc.strip | dry | wasm en-us+f4 p38 s159 | 4.41 |
| 5316c0fe8272fa11 | barks.18-45196a4b | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.65 |
| 548c1718a3c1089d | barks.18-45196a4b | npc.strip | tired | wasm en-us+f4 p38 s159 | 4.82 |
| 56b7c688b9b53151 | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 3.96 |
| 58bdb2e5d038a4ac | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 3.40 |
| 5c284fff5e2a59fc | barks.18-45196a4b | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.54 |
| 5ce32cc7342dd398 | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 4.86 |
| 6040b0d78314f8a4 | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.39 |
| 635e1dd2b461fa7d | barks.17-42b44a16 | npc.strip | low | wasm en-us+f4 p38 s159 | 4.46 |
| 647df33d1ce8878e | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 2.81 |
| 6618a908216d065d | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 3.21 |
| 66a2e86fcbff4da8 | barks.17-42b44a16 | npc.strip | warm | wasm en-us+f4 p38 s159 | 4.31 |
| 68d73f86ace16a39 | barks.17-42b44a16 | npc.strip | weary | wasm en-us+f4 p38 s159 | 4.24 |
| 6a6ae48aebbba061 | barks.17-42b44a16 | npc.strip | warm | wasm en-us+f4 p38 s159 | 4.66 |
| 6bb7aa953084556e | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 3.42 |
| 728650756232b78a | barks.17-42b44a16 | npc.strip | weary | wasm en-us+f4 p38 s159 | 2.30 |
| 73ccff607c1f9df1 | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 2.10 |
| 73e63794d0a10edf | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 2.30 |
| 744ad313ac45efcc | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.85 |
| 75f3e17f0a44441a | barks.18-45196a4b | npc.strip | sharp | wasm en-us+f4 p38 s159 ~crisp | 2.71 |
| 76adafdf419162de | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 3.69 |
| 7966118a8c573ea5 | barks.17-42b44a16 | npc.strip | grudging | wasm en-us+f4 p38 s159 ~dry | 2.40 |
| 79d08f330e108f18 | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.34 |
| 7b672c82dc38aa65 | barks.18-45196a4b | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.10 |
| 7d44a2bb173e8a56 | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.20 |
| 7ec3c98ff4eba1ee | barks.18-45196a4b | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 3.41 |
| 7ee03d8717dbab00 | barks.18-45196a4b | npc.strip | amused | wasm en-us+f4 p38 s159 ~friendly | 3.06 |
| 813175e5f86436b2 | barks.17-42b44a16 | npc.strip | furious | wasm en-us+f4 p38 s159 ~angry | 1.94 |
| 8445d65883e3bd7d | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.04 |
| 85b7d73ccb498b9f | barks.18-45196a4b | npc.strip | warm | wasm en-us+f4 p38 s159 | 2.00 |
| 870cc2b3d8fe4574 | barks.17-42b44a16 | npc.strip | warm | wasm en-us+f4 p38 s159 | 3.06 |
| 8bb8131c614bd327 | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.63 |
| 8e6e49b87004d213 | barks.17-42b44a16 | npc.strip | scared | wasm en-us+f4 p38 s159 ~panicked | 2.78 |
| 8fb11ca00f28d765 | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 5.06 |
| 92e9851a04027f65 | barks.18-45196a4b | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 3.01 |
| 95b4e07f1d7e9a28 | barks.17-42b44a16 | npc.strip | scared | wasm en-us+f4 p38 s159 ~panicked | 2.52 |
| 961f847a530826c3 | barks.17-42b44a16 | npc.strip | annoyed | wasm en-us+f4 p38 s159 | 0.80 |
| 96966bb7d5bb75e2 | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.23 |
| 98f9a9b8a54646d9 | barks.17-42b44a16 | npc.strip | cold | wasm en-us+f4 p38 s159 | 4.61 |
| 9da4cf060fd51e7f | barks.18-45196a4b | npc.strip | angry | wasm en-us+f4 p38 s159 | 1.76 |
| 9f8665af55583950 | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 4.36 |
| a1a9bd15c938ad32 | barks.18-45196a4b | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.57 |
| a1d86824a356103b | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.10 |
| a53c98b88b0c11f9 | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 2.90 |
| a96f0fbd9332ed50 | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 4.65 |
| a9926d6823bb5347 | barks.18-45196a4b | npc.strip | cool | wasm en-us+f4 p38 s159 | 4.03 |
| acf54d36bd871633 | barks.17-42b44a16 | npc.strip | alarmed | wasm en-us+f4 p38 s159 | 2.68 |
| ad9203ea90c01c27 | barks.18-45196a4b | npc.strip | alarmed | wasm en-us+f4 p38 s159 | 2.15 |
| aeaab4c318eb0e38 | barks.18-45196a4b | npc.strip | warm | wasm en-us+f4 p38 s159 | 4.58 |
| aff079c45afc0e35 | barks.18-45196a4b | npc.strip | contemptuous | wasm en-us+f4 p38 s159 ~cold | 2.70 |
| ba1ba0794edbc27c | barks.18-45196a4b | npc.strip | proud | wasm en-us+f4 p38 s159 | 3.86 |
| ba6fea0b549aebc2 | barks.17-42b44a16 | npc.strip | softening | wasm en-us+f4 p38 s159 ~soft | 4.45 |
| ba8016c4fcf8c69b | barks.17-42b44a16 | npc.strip | tired | wasm en-us+f4 p38 s159 | 4.48 |
| bf2a3eb06fdff9c7 | barks.17-42b44a16 | npc.strip | dry | wasm en-us+f4 p38 s159 | 3.65 |
| bf2cb1d9bcae01f2 | barks.17-42b44a16 | npc.strip | friendly | wasm en-us+f4 p38 s159 | 4.57 |
| c914c1290df79572 | barks.17-42b44a16 | npc.strip | angry | wasm en-us+f4 p38 s159 | 1.78 |
| cb2efde3ec3139e2 | barks.17-42b44a16 | npc.strip | hushed | wasm en-us+f4 p38 s159 | 3.85 |
| d23568f6e593c2cd | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 6.19 |
| d6d0ee4960b667cc | barks.17-42b44a16 | npc.strip | angry | wasm en-us+f4 p38 s159 | 2.72 |
| df140b3a100b30b7 | barks.17-42b44a16 | npc.strip | startled | wasm en-us+f4 p38 s159 | 3.59 |
| dfa69d21fbc0b1aa | barks.17-42b44a16 | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.82 |
| e0cd0e4ad3a25ee1 | barks.17-42b44a16 | npc.strip | scared | wasm en-us+f4 p38 s159 ~panicked | 3.15 |
| e0f3d19efe4d59c1 | barks.17-42b44a16 | npc.strip | alarmed | wasm en-us+f4 p38 s159 | 3.90 |
| e211e5560b532ccf | barks.17-42b44a16 | npc.strip | warm | wasm en-us+f4 p38 s159 | 4.80 |
| e2de67e47bbb3475 | barks.18-45196a4b | npc.strip | sly | wasm en-us+f4 p38 s159 ~quiet | 3.82 |
| e5afb7ac6f565d4d | barks.17-42b44a16 | npc.strip | nervous | wasm en-us+f4 p38 s159 ~worried | 3.96 |
| e713db20db51681f | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.72 |
| e8e1a0773f074544 | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 4.32 |
| f0de27ed94e7c604 | barks.18-45196a4b | npc.strip | warm | wasm en-us+f4 p38 s159 | 4.61 |
| f47993ecaf344d1d | barks.17-42b44a16 | npc.strip | amused | wasm en-us+f4 p38 s159 ~friendly | 2.52 |
| f63183fa00e4dac3 | barks.17-42b44a16 | npc.strip | scared | wasm en-us+f4 p38 s159 ~panicked | 2.68 |
| f68656a0f83b6ddd | barks.17-42b44a16 | npc.strip | weary | wasm en-us+f4 p38 s159 | 4.46 |
| f6acde01da0a9a86 | barks.18-45196a4b | npc.strip | wry | wasm en-us+f4 p38 s159 | 3.68 |
| fef8f38b15ec9a6c | barks.17-42b44a16 | npc.strip | bitter | wasm en-us+f4 p38 s159 ~sad | 4.14 |
| ff2fcdc4ca34f01b | barks.17-42b44a16 | npc.strip | provoking | wasm en-us+f4 p38 s159 ~angry | 2.50 |
| 3e518fa608537de9 | barks.18-45196a4b | npc.stunt_ad | pleased | wasm en-us+klatt5 p68 s174 ~warm | 2.72 |
| 6c4d051d50f1ad82 | barks.18-45196a4b | npc.stunt_ad | panicked | wasm en-us+klatt5 p68 s174 | 3.00 |
| 81c34f6990633a50 | barks.18-45196a4b | npc.stunt_ad | elated | wasm en-us+klatt5 p68 s174 ~cheerful | 3.76 |
| 8ab9097b2520efe2 | barks.18-45196a4b | npc.stunt_ad | bullhorn | wasm en-us+klatt5 p68 s174 ~angry | 2.68 |
| 8c2231790814b588 | barks.18-45196a4b | npc.stunt_ad | bullhorn | wasm en-us+klatt5 p68 s174 ~angry | 3.51 |
| 967e5a5dfc9b41a2 | barks.18-45196a4b | npc.stunt_ad | bullhorn | wasm en-us+klatt5 p68 s174 ~angry | 3.19 |
| 99ddf55808aebfb3 | barks.18-45196a4b | npc.stunt_ad | weary | wasm en-us+klatt5 p68 s174 | 5.13 |
| acd1309957642f10 | barks.18-45196a4b | npc.stunt_ad | bullhorn | wasm en-us+klatt5 p68 s174 ~angry | 3.04 |
| d32a894568ee044c | barks.18-45196a4b | npc.stunt_ad | despairing | wasm en-us+klatt5 p68 s174 ~sad | 4.09 |
| 1bc1f9a7f81c00f4 | scenes.6-3923a7e7 | npc.subway_rider | delighted | wasm en-us+m1 p42 s171 ~cheerful | 3.52 |
| 3f88c9f5c6d73f34 | scenes.1-b22ba48f | npc.subway_rider | sleepy | wasm en-us+m1 p41 s171 | 0.79 |
| 45337c7a26ac5d21 | scenes.6-3923a7e7 | npc.subway_rider | puzzled | wasm en-us+klatt2 p66 s171 ~worried | 3.48 |
| 768f08bda09c470e | scenes.3-73b7f21e | npc.subway_rider | wry | wasm en-us+m1 p41 s171 | 3.38 |
| a039b11a2ea1c651 | scenes.1-b22ba48f | npc.subway_rider | plain | wasm en-us+m2 p38 s165 | 1.10 |
| cd773a1443b1d7c5 | scenes.5-fb9c26c1 | npc.subway_rider | tipsy | wasm en-us+m1 p42 s171 ~friendly | 4.99 |
| d4d5d7ef637466ba | scenes.6-3923a7e7 | npc.subway_rider | delighted | wasm en-us+m3 p43 s171 ~cheerful | 1.72 |
| f2aa342f969a1e96 | misc.1-d84ec30a | npc.subway_rider | pointing | wasm en-us+m3 p43 s171 | 3.31 |
| fa1647718f01eebc | scenes.5-fb9c26c1 | npc.subway_rider | grateful | wasm en-us+klatt p42 s171 ~soft | 6.78 |
| 14b2fd265c474e0f | barks.18-45196a4b | npc.surrender | bitter | wasm en-us+m3 p41 s160 ~sad | 4.51 |
| 16e368b07b36269b | barks.18-45196a4b | npc.surrender | flat | wasm en-us+m3 p41 s160 | 2.39 |
| 1db3b4dd94323c6a | barks.18-45196a4b | npc.surrender | flat | wasm en-us+m3 p41 s160 | 1.60 |
| 26b6d97d713fcf4e | barks.18-45196a4b | npc.surrender | panicked | wasm en-us+m3 p41 s160 | 2.59 |
| 2c960e5f9ec0177e | barks.18-45196a4b | npc.surrender | dry | wasm en-us+m3 p41 s160 | 2.35 |
| 336dfe22af123321 | barks.18-45196a4b | npc.surrender | cold | wasm en-us+m3 p41 s160 | 2.67 |
| 4643284b4f999ec0 | barks.18-45196a4b | npc.surrender | dry | wasm en-us+m3 p41 s160 | 1.51 |
| 7e528cc15e3fd114 | barks.18-45196a4b | npc.surrender | tired | wasm en-us+m3 p41 s160 | 3.43 |
| 87fdfd86ded51f6f | barks.18-45196a4b | npc.surrender | indignant | wasm en-us+m3 p41 s160 ~annoyed | 3.30 |
| b1cdb99ae0387cfd | barks.18-45196a4b | npc.surrender | tired | wasm en-us+m3 p41 s160 | 3.53 |
| b725c2cbf35bb424 | barks.18-45196a4b | npc.surrender | scared | wasm en-us+m3 p41 s160 ~panicked | 1.99 |
| d8e34923aad38ab2 | barks.18-45196a4b | npc.surrender | tired | wasm en-us+m3 p41 s160 | 4.07 |
| 48f6a74659e5ba75 | misc.1-d84ec30a | npc.ticker_editor | barking | wasm en-us+m6 p39 s166 | 3.11 |
| 5e5e20b078a0a33d | scenes.7-6036dec4 | npc.ticker_editor | rapid | wasm en-us+m6 p39 s166 ~urgent | 3.51 |
| 9c6df8ad75f7f1ec | scenes.7-6036dec4 | npc.ticker_editor | rapid | wasm en-us+m6 p39 s166 ~urgent | 3.85 |
| ee22a1709cacfdf7 | scenes.7-6036dec4 | npc.ticker_editor | rapid | wasm en-us+m6 p39 s166 ~urgent | 3.46 |
| 129d273ebbc5a251 | scenes.1-b22ba48f | npc.token_clerk | plain | wasm en-us+f1 p65 s169 | 2.62 |
| 257dc4b0c4f11627 | scenes.3-73b7f21e | npc.token_clerk | flat | wasm en-us+klatt4 p65 s169 | 3.19 |
| b9c3b30d25102d9c | scenes.1-b22ba48f | npc.token_clerk | plain | wasm en-us+f1 p65 s169 | 2.01 |
| cca346fc03286d8b | mission.6-3a7aec81 | npc.token_clerk | flat | wasm en-us+klatt4 p65 s169 | 5.21 |
| 6ef3f12bfa1b2d0a | scenes.0-d32e4d77 | npc.trade_dinner_guest | charmed | wasm en-us+m1 p35 s161 ~warm | 3.24 |
| ae4922e5833d2f5a | scenes.4-096642da | npc.trade_dinner_guest | pleased | wasm en-us+m6 p35 s161 ~warm | 4.51 |
| c9019b21b2726ab0 | scenes.0-d32e4d77 | npc.trade_dinner_guest | awed | wasm en-us+f5 p59 s161 ~worried | 2.00 |
| e856ae8c7c58de69 | scenes.0-d32e4d77 | npc.trade_dinner_guest | uneasy | wasm en-us+m3 p35 s161 ~worried | 1.77 |
| f0375b8bd01a99d6 | scenes.0-d32e4d77 | npc.trade_dinner_guest | alarmed | wasm en-us+m3 p35 s161 | 2.03 |
| 16691df399351476 | barks.18-45196a4b | npc.traversal | strained | wasm en-us+m3 p53 s166 ~worried | 2.97 |
| 18d8fec2fe2dd89d | barks.18-45196a4b | npc.traversal | grim | wasm en-us+m3 p53 s166 ~cold | 3.45 |
| 25d32efb513d0a1e | barks.18-45196a4b | npc.traversal | focused | wasm en-us+m3 p53 s166 ~dry | 4.01 |
| 2bbdddfce66b741f | barks.18-45196a4b | npc.traversal | dry | wasm en-us+m3 p53 s166 | 1.92 |
| 2bbe581652c8601d | barks.18-45196a4b | npc.traversal | grim | wasm en-us+m3 p53 s166 ~cold | 2.10 |
| 5281bbd01887eeb3 | barks.18-45196a4b | npc.traversal | breathless | wasm en-us+m3 p53 s166 +respell1 ~urgent | 3.42 |
| 5cfb71d2eabbcd29 | barks.18-45196a4b | npc.traversal | strained | wasm en-us+m3 p53 s166 ~worried | 3.91 |
| 5f235f5beb5928f2 | barks.18-45196a4b | npc.traversal | strained | wasm en-us+m3 p53 s166 ~worried | 2.17 |
| 688f64d1b6a35224 | barks.18-45196a4b | npc.traversal | breathless | wasm en-us+m3 p53 s166 ~urgent | 2.11 |
| 6c2ba3477d33db54 | barks.18-45196a4b | npc.traversal | breathless | wasm en-us+m3 p53 s166 ~urgent | 1.92 |
| 6d676fdbb789228e | barks.18-45196a4b | npc.traversal | focused | wasm en-us+m3 p53 s166 ~dry | 2.58 |
| 8aa9a39de4f5177a | barks.18-45196a4b | npc.traversal | winded | wasm en-us+m3 p53 s166 ~urgent | 3.07 |
| c8ea741b9f4a2aa8 | barks.18-45196a4b | npc.traversal | cool | wasm en-us+m3 p53 s166 | 3.21 |
| ca9a815803ae79a1 | barks.18-45196a4b | npc.traversal | cool | wasm en-us+m3 p53 s166 | 2.76 |
| caa09e4e6ceda87d | barks.18-45196a4b | npc.traversal | winded | wasm en-us+m3 p53 s166 ~urgent | 1.69 |
| d7d934e337f7c8ae | barks.18-45196a4b | npc.traversal | winded | wasm en-us+m3 p53 s166 ~urgent | 2.03 |
| e892f5876d58fe42 | barks.18-45196a4b | npc.traversal | dry | wasm en-us+m3 p53 s166 | 2.89 |
| f51a5edef8958fa3 | barks.18-45196a4b | npc.traversal | startled | wasm en-us+m3 p53 s166 | 1.95 |
| f9a2956640498dd5 | barks.18-45196a4b | npc.traversal | strained | wasm en-us+m3 p53 s166 ~worried | 2.38 |
| 013fcd633943e6ba | barks.18-45196a4b | npc.truck_driver | tired | wasm en-us+m1 p35 s161 | 5.25 |
| 018e1ba2d6ddc873 | barks.18-45196a4b | npc.truck_driver | friendly | wasm en-us+m3 p35 s162 | 3.48 |
| 019deb66bbd7e0ed | barks.18-45196a4b | npc.truck_driver | dry | wasm en-us+m1 p35 s161 | 3.97 |
| 06355f3b16b63adc | scenes.4-096642da | npc.truck_driver | dry | wasm en-us+m1 p43 s171 | 1.66 |
| 071e404bf60956ec | scenes.3-73b7f21e | npc.truck_driver | low | wasm en-us+m1 p43 s171 | 5.05 |
| 083530ab8eed69b4 | barks.18-45196a4b | npc.truck_driver | impressed | wasm en-us+m3 p35 s162 ~annoyed | 1.82 |
| 0a45f734233bf95b | barks.18-45196a4b | npc.truck_driver | cold | wasm en-us+klatt4 p60 s162 | 2.73 |
| 0ab03d7cdd0d5bcd | barks.18-45196a4b | npc.truck_driver | wry | wasm en-us+klatt4 p60 s162 | 3.26 |
| 10788360aaec3d6b | scenes.1-b22ba48f | npc.truck_driver | dry | wasm en-us+m2 p35 s157 | 3.32 |
| 1be62d0e0f6ceab9 | scenes.2-2104109d | npc.truck_driver | tired | wasm en-us+m1 p43 s171 | 4.57 |
| 1c6534460cfdbb05 | scenes.3-73b7f21e | npc.truck_driver | eager | wasm en-us+m2 p47 s178 | 1.50 |
| 277560792caa16f8 | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+m3 p35 s162 | 3.73 |
| 27c56d583f71f601 | barks.18-45196a4b | npc.truck_driver | angry | wasm en-us+m1 p35 s161 | 2.99 |
| 2bfb31f4ea007b99 | scenes.1-b22ba48f | npc.truck_driver | skeptical | wasm en-us+m1 p43 s171 | 2.72 |
| 2cdfd5a19dca17b2 | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+klatt p35 s161 | 3.51 |
| 358eec14844ce28d | barks.18-45196a4b | npc.truck_driver | annoyed | wasm en-us+klatt4 p60 s162 | 3.71 |
| 362b2fd2fc1bbacf | barks.18-45196a4b | npc.truck_driver | annoyed | wasm en-us+klatt4 p60 s162 | 2.16 |
| 3d6a4662a5176d03 | barks.18-45196a4b | npc.truck_driver | weary | wasm en-us+f1 p59 s162 | 4.50 |
| 4a6dd1ea271cd639 | scenes.1-b22ba48f | npc.truck_driver | plain | wasm en-us+m1 p43 s171 | 2.37 |
| 4ac4c5c37b66d162 | scenes.1-b22ba48f | npc.truck_driver | plain | wasm en-us+m1 p43 s171 | 2.13 |
| 513b60fdf421ea50 | barks.18-45196a4b | npc.truck_driver | angry | wasm en-us+f1 p59 s162 | 2.56 |
| 5465154c4410113d | barks.18-45196a4b | npc.truck_driver | grudging | wasm en-us+klatt p35 s161 ~dry | 2.41 |
| 57136bcf67e7c174 | barks.18-45196a4b | npc.truck_driver | provoking | wasm en-us+klatt4 p60 s162 ~angry | 2.38 |
| 58943acb2f5795a8 | barks.18-45196a4b | npc.truck_driver | angry | wasm en-us+f5 p59 s161 | 2.07 |
| 5de9be225ff82455 | barks.18-45196a4b | npc.truck_driver | easy | wasm en-us+f5 p59 s161 | 3.78 |
| 5df4eeb97eef791a | barks.18-45196a4b | npc.truck_driver | amused | wasm en-us+klatt4 p60 s162 ~friendly | 2.86 |
| 60036fab7314f4d2 | scenes.3-73b7f21e | npc.truck_driver | dry | wasm en-us+m1 p35 s157 | 2.82 |
| 60baea2c6ad0f34b | scenes.2-2104109d | npc.truck_driver | dry | wasm en-us+m2 p43 s171 | 2.85 |
| 62836201a4216e9c | scenes.1-b22ba48f | npc.truck_driver | plain | wasm en-us+m1 p43 s171 | 2.85 |
| 6504cd529b422e0f | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+f5 p59 s161 | 4.21 |
| 6577b84c30ea4867 | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+f1 p59 s162 | 3.09 |
| 65f4f3af3699b3c0 | barks.18-45196a4b | npc.truck_driver | annoyed | wasm en-us+m3 p35 s162 | 4.06 |
| 665c7944cb0cbeef | barks.18-45196a4b | npc.truck_driver | dry | wasm en-us+klatt p35 s161 | 2.27 |
| 673d560c1e31787b | barks.18-45196a4b | npc.truck_driver | softening | wasm en-us+m3 p35 s162 ~soft | 3.63 |
| 67469aa2b758a44d | scenes.3-73b7f21e | npc.truck_driver | proud | wasm en-us+m1 p35 s157 | 4.50 |
| 6bf1eddcb6827579 | barks.18-45196a4b | npc.truck_driver | low | wasm en-us+f1 p59 s162 | 5.48 |
| 6fa040fc9dbc5af5 | barks.18-45196a4b | npc.truck_driver | worried | wasm en-us+f1 p59 s162 | 4.04 |
| 71ba85bf69d1188c | scenes.4-096642da | npc.truck_driver | tired | wasm en-us+m1 p43 s171 | 4.12 |
| 733486f34a8d805c | scenes.1-b22ba48f | npc.truck_driver | plain | wasm en-us+m2 p43 s171 | 2.80 |
| 750b5f1ad6f883f9 | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+f1 p59 s162 | 2.82 |
| 7571a2bb0d6f652a | barks.18-45196a4b | npc.truck_driver | hard | wasm en-us+f1 p59 s162 ~cold | 4.62 |
| 78a0af17d2e68f24 | barks.18-45196a4b | npc.truck_driver | angry | wasm en-us+klatt4 p60 s162 | 2.85 |
| 7bbf9cd8f8e7ac0f | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+f1 p59 s162 | 0.89 |
| 7fd4ec03700a3988 | barks.18-45196a4b | npc.truck_driver | contemptuous | wasm en-us+klatt p35 s161 ~cold | 2.90 |
| 80014616aa36195b | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+klatt4 p60 s162 | 2.53 |
| 855dcf84ea157be1 | barks.18-45196a4b | npc.truck_driver | furious | wasm en-us+m1 p35 s161 ~angry | 3.39 |
| 88dee67d337984a8 | barks.18-45196a4b | npc.truck_driver | weary | wasm en-us+m3 p35 s162 | 4.51 |
| 892394f17311992a | barks.18-45196a4b | npc.truck_driver | angry | wasm en-us+f5 p59 s161 | 3.82 |
| 8a223812e7e41261 | barks.18-45196a4b | npc.truck_driver | wry | wasm en-us+f1 p59 s162 | 3.35 |
| 8c782aa5ea35f75a | barks.18-45196a4b | npc.truck_driver | proud | wasm en-us+m3 p35 s162 | 3.49 |
| 91a5d85480752bc5 | barks.18-45196a4b | npc.truck_driver | alert | wasm en-us+f1 p59 s162 | 4.14 |
| 95fbc100adb81d4d | barks.18-45196a4b | npc.truck_driver | impatient | wasm en-us+m1 p35 s161 | 2.42 |
| 96578068b376da5d | barks.18-45196a4b | npc.truck_driver | dry | wasm en-us+klatt p35 s161 | 3.98 |
| 98efc408217e7b81 | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+f1 p59 s162 | 2.92 |
| 9ba38165e0102af8 | scenes.4-096642da | npc.truck_driver | gruff | wasm en-us+klatt p35 s161 | 5.34 |
| 9e695afdf44b3a3a | barks.18-45196a4b | npc.truck_driver | wry | wasm en-us+m1 p35 s161 | 2.99 |
| a0c2ea8d072a8988 | barks.18-45196a4b | npc.truck_driver | scared | wasm en-us+m1 p35 s161 ~panicked | 2.98 |
| a69010aa6b919261 | barks.18-45196a4b | npc.truck_driver | scared | wasm en-us+klatt4 p60 s162 ~panicked | 2.62 |
| a93d92ddd03a0664 | barks.18-45196a4b | npc.truck_driver | low | wasm en-us+klatt p35 s161 | 3.31 |
| aaa0badce6d86ac7 | barks.18-45196a4b | npc.truck_driver | wry | wasm en-us+f5 p59 s161 | 4.27 |
| ae49dabcf2795839 | barks.18-45196a4b | npc.truck_driver | low | wasm en-us+klatt4 p60 s162 | 4.13 |
| ba364bc3c377ad2a | barks.18-45196a4b | npc.truck_driver | yelling | wasm en-us+m3 p35 s162 | 2.70 |
| c1fc58d1f2c0a426 | scenes.3-73b7f21e | npc.truck_driver | wise | wasm en-us+m2 p43 s171 ~warm | 4.49 |
| c407a0feb3c1f8a9 | scenes.3-73b7f21e | npc.truck_driver | outraged | wasm en-us+m1 p43 s171 ~angry | 3.71 |
| c5451139312e1eda | barks.18-45196a4b | npc.truck_driver | furious | wasm en-us+klatt4 p60 s162 ~angry | 3.17 |
| c5713eeb6beaaaf8 | barks.18-45196a4b | npc.truck_driver | annoyed | wasm en-us+m1 p35 s161 | 2.78 |
| c7501f4c1f5618bf | barks.18-45196a4b | npc.truck_driver | angry | wasm en-us+klatt p35 s161 | 1.83 |
| cce8bc9a4c4ef3ad | scenes.2-2104109d | npc.truck_driver | tired | wasm en-us+m1 p43 s171 | 4.44 |
| d2c0eef3d4298b14 | barks.18-45196a4b | npc.truck_driver | tired | wasm en-us+m3 p35 s162 | 4.61 |
| d8b55091e47a2872 | scenes.2-2104109d | npc.truck_driver | tired | wasm en-us+m1 p43 s171 | 2.49 |
| dcbed3eae6c5b22f | barks.18-45196a4b | npc.truck_driver | furious | wasm en-us+m1 p35 s161 ~angry | 2.60 |
| de53ac04e9ce76d3 | barks.18-45196a4b | npc.truck_driver | weary | wasm en-us+klatt4 p60 s162 | 5.16 |
| e66e5c18fd218099 | barks.18-45196a4b | npc.truck_driver | gruff | wasm en-us+f1 p59 s162 | 3.27 |
| e744697e2c98c0ff | scenes.2-2104109d | npc.truck_driver | practical | wasm en-us+f3 p59 s157 ~dry | 1.37 |
| e9abac45a43df5e0 | barks.18-45196a4b | npc.truck_driver | grateful | wasm en-us+m3 p35 s162 ~soft | 3.65 |
| f72eee895ce4cf16 | barks.18-45196a4b | npc.truck_driver | wry | wasm en-us+klatt p35 s161 | 4.89 |
| f971f09dde42f6e2 | scenes.2-2104109d | npc.truck_driver | resigned | wasm en-us+m1 p35 s157 ~sad | 5.94 |
| 071367e0abaa4c0b | misc.0-e38f8267 | npc.utility_crew | flat | wasm en-us+klatt5 p58 s169 | 4.44 |
| 3e6ff6c5bf45e5be | misc.0-e38f8267 | npc.utility_crew | wry | wasm en-us+klatt5 p58 s169 | 3.62 |
| 4244301a6d3688b7 | misc.0-e38f8267 | npc.utility_crew | weary | wasm en-us+klatt5 p58 s169 | 4.03 |
| 4570a90de64ae23c | misc.0-e38f8267 | npc.utility_crew | flat | wasm en-us+klatt5 p58 s169 | 2.94 |
| 606e5f8566018d52 | misc.0-e38f8267 | npc.utility_crew | flat | wasm en-us+klatt5 p58 s169 | 2.46 |
| 86046bea42781f5f | misc.0-e38f8267 | npc.utility_crew | wry | wasm en-us+klatt5 p58 s169 | 4.69 |
| c18bbefddb2807be | misc.0-e38f8267 | npc.utility_crew | wry | wasm en-us+klatt5 p58 s169 | 4.35 |
| cf9c201c1970a0c5 | misc.0-e38f8267 | npc.utility_crew | wry | wasm en-us+klatt5 p58 s169 | 3.51 |
| dc8607493c434af6 | misc.0-e38f8267 | npc.utility_crew | weary | wasm en-us+klatt5 p58 s169 | 4.61 |
| f282d95c11049497 | misc.0-e38f8267 | npc.utility_crew | flat | wasm en-us+klatt5 p58 s169 | 3.67 |
| f596d4962979c6c7 | misc.0-e38f8267 | npc.utility_crew | alarmed | wasm en-us+klatt5 p58 s169 | 2.20 |
| fd116c9a73c37e75 | misc.0-e38f8267 | npc.utility_crew | flat | wasm en-us+klatt5 p58 s169 | 2.83 |
| 007958b90d28b972 | barks.3-8a09841a | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.30 |
| 065a188bf2da4ce6 | barks.3-8a09841a | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.70 |
| 070a885f5db32f76 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.70 |
| 07b857d940e6654a | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.55 |
| 0a091f5858c95dd1 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.95 |
| 0b6348feb0d9b495 | barks.18-45196a4b | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.17 |
| 0e763eba1349f1cd | barks.3-8a09841a | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.47 |
| 0fa385cc90a9746f | barks.19-cfc809b1 | npc.vendor_calls | patter | wasm en-us+m7 p55 s167 ~proud | 4.11 |
| 11ab25020c60f6e7 | barks.18-45196a4b | npc.vendor_calls | weary | wasm en-us+m7 p55 s167 | 4.15 |
| 1977394022a17405 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.10 |
| 1c0018d7fa2e54b8 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.73 |
| 1e8d09a621f77f89 | barks.18-45196a4b | npc.vendor_calls | grumbling | wasm en-us+m7 p55 s167 ~annoyed | 3.70 |
| 2a930b7d66d6cc2a | barks.19-cfc809b1 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.35 |
| 2cd527680b194f95 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.35 |
| 2f7456b6cb5edf05 | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.58 |
| 3087b8eeb6ba8079 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.72 |
| 30a89c47ed7606ae | barks.18-45196a4b | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.15 |
| 33a68ad528574850 | barks.3-8a09841a | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.91 |
| 352f8491c8d0610c | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 4.36 |
| 354fe1763838526f | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.47 |
| 3622ed7074d3e5d7 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.06 |
| 3bf960d67e2a7723 | barks.19-cfc809b1 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 5.70 |
| 3e8940a5f8bbc456 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.65 |
| 3f6e778d13a51efe | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.35 |
| 4961cd9b431d4940 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.27 |
| 4a1f5989c012ee58 | barks.19-cfc809b1 | npc.vendor_calls | patter | wasm en-us+m7 p55 s167 ~proud | 3.72 |
| 4bde3a5f11ca3024 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.00 |
| 4f7aa5d76d5029ec | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.80 |
| 520723642adc9f77 | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.83 |
| 5362a84111c3c3d4 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.83 |
| 53a5ae809c7873c3 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.72 |
| 546e77d8dedbbea5 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.83 |
| 5aed55311c925ace | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.78 |
| 5d54ce79d70138a6 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.96 |
| 5e865f378c800840 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.82 |
| 5f24170911a888f4 | barks.18-45196a4b | npc.vendor_calls | furious | wasm en-us+m7 p55 s167 ~angry | 3.22 |
| 5fe45b98588625cf | barks.3-8a09841a | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.58 |
| 60ff1d487161207f | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.66 |
| 618b58536225773c | barks.18-45196a4b | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.45 |
| 6256da18e23ef44f | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.31 |
| 628ceb8e5c310c47 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.53 |
| 629ca2da490a8c37 | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.88 |
| 636a50288e76bf31 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.78 |
| 69c1ca5f852c4452 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.66 |
| 69f9885074df0679 | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 4.39 |
| 6a4307b1d6bccae8 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.94 |
| 6b4a04172f43535a | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 4.91 |
| 6d412c0c82e4e397 | barks.3-8a09841a | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.05 |
| 70a3ae4f2d09c042 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.63 |
| 72e539522d58bc0b | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.83 |
| 72f78c750e604e62 | barks.3-8a09841a | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.24 |
| 77cad79437f4d9db | barks.19-cfc809b1 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.20 |
| 7cedd8b5ff9baba0 | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 4.46 |
| 7e59913189508bbe | barks.3-8a09841a | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.06 |
| 7e9db325c4dc7d70 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.87 |
| 82475380f9ef9559 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.37 |
| 859bb3d1ddcfa276 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.42 |
| 87dfd5673a7774b4 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.61 |
| 8a92b7328505fd49 | barks.19-cfc809b1 | npc.vendor_calls | gentle | wasm en-us+m7 p55 s167 ~soft | 4.90 |
| 8bf0c33a9729a261 | barks.19-cfc809b1 | npc.vendor_calls | alarmed | wasm en-us+m7 p55 s167 | 2.91 |
| 91a064871327a91c | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.82 |
| 935f03fb8d47fdf8 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.26 |
| 9399ee6c58661f8f | barks.18-45196a4b | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.98 |
| 9ab75135b85b4d18 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.85 |
| 9c0933193b8ea95e | barks.19-cfc809b1 | npc.vendor_calls | cheerful | wasm en-us+m7 p55 s167 | 3.39 |
| 9d73a3b974770638 | barks.3-8a09841a | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.23 |
| 9e2018af5ebcb530 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 2.45 |
| a268b01e5bb0d6e3 | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.97 |
| a50a25416f0c5c28 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.74 |
| a605815c68284fcb | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.25 |
| a75d32a5f764c0a6 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.63 |
| a76faeea32b0c775 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.65 |
| a8e1f3f1d1bb6942 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.90 |
| ab527fa30ca0f566 | barks.19-cfc809b1 | npc.vendor_calls | annoyed | wasm en-us+m7 p55 s167 | 2.20 |
| add10d9f87289b6a | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.46 |
| ae4e28ac5a4b0feb | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.73 |
| bcc6f4b5d0f08462 | barks.3-8a09841a | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.68 |
| c17b71ce84b59a45 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.63 |
| c2bb4695d2295414 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.39 |
| c2c57011cace0878 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.02 |
| c2fe52408396f775 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.32 |
| c422031dc17847ce | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 4.00 |
| c59829f014978cb3 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.57 |
| c70873b23be7f7e5 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.12 |
| c8853b01cdd92d8e | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.91 |
| c890c8b8c5606085 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 4.37 |
| c8b8489212d6bb8f | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.40 |
| cbd2c2b76c060740 | barks.19-cfc809b1 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 5.05 |
| cc1deb3ca0121d5b | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.83 |
| d19886e1fdd7c2e8 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.67 |
| d29dfdcffe3a64e2 | barks.19-cfc809b1 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.45 |
| d38ebd0110ed3ee8 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.47 |
| d42e98dc9bbb7317 | barks.18-45196a4b | npc.vendor_calls | angry | wasm en-us+m7 p55 s167 | 2.84 |
| d4db92cac84ed03b | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.81 |
| d5222ad572a56402 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.29 |
| d9f889b41fa6636d | barks.19-cfc809b1 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.45 |
| dae2ed87be544dae | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.38 |
| dae5dfa5584e4364 | barks.3-8a09841a | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.81 |
| dbd146898696a5c8 | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 2.81 |
| dc0affe81914cb1f | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.35 |
| dc50138ef173df5d | barks.18-45196a4b | npc.vendor_calls | scared | wasm en-us+m7 p55 s167 ~panicked | 2.41 |
| dc87ed2aab2fee29 | barks.3-8a09841a | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.86 |
| dd03cbbdbf1f4c50 | barks.3-8a09841a | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 3.59 |
| dd8add2cf7c40159 | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.58 |
| e1457bb785687b98 | barks.19-cfc809b1 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 4.91 |
| e26ac19879db664f | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.54 |
| e76c63d753620e58 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.27 |
| e8a094087b3ccbb3 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 4.46 |
| e99a382e22001bf3 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.85 |
| eb224a2e4658b96b | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.05 |
| eb7fe4dfb127924e | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.98 |
| ec9ef18ad065d43d | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 4.03 |
| ecfc56d954950258 | barks.3-8a09841a | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.92 |
| ee3c35596892a4c4 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.72 |
| f18da627f7972b5a | barks.4-e5561161 | npc.vendor_calls | brisk | wasm en-us+m7 p55 s167 | 2.79 |
| f20b36b761901f8c | barks.4-e5561161 | npc.vendor_calls | calling | wasm en-us+m7 p55 s167 ~proud | 3.62 |
| f874b8a2889f263d | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 3.10 |
| fabdb563e2721902 | barks.4-e5561161 | npc.vendor_calls | low | wasm en-us+m7 p55 s167 | 3.45 |
| fb3590382103d7f9 | barks.4-e5561161 | npc.vendor_calls | wry | wasm en-us+m7 p55 s167 | 2.49 |
| 8f28a607706b82aa | barks.19-cfc809b1 | npc.vendor_tip_quiet | easy | wasm en-us+klatt6 p64 s172 | 2.82 |
| b6bf1f36da1e1257 | barks.19-cfc809b1 | npc.vendor_tip_quiet | easy | wasm en-us+klatt6 p64 s172 | 2.99 |
| ed9b92861580c163 | barks.19-cfc809b1 | npc.vendor_tip_quiet | wry | wasm en-us+klatt6 p64 s172 | 2.52 |
| f04af6454df91946 | barks.19-cfc809b1 | npc.vendor_tip_quiet | wry | wasm en-us+m4 p37 s164 | 5.49 |
| 003d2429e359052a | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+m1 p36 s162 | 3.20 |
| 02fef2bc9e46fb05 | barks.19-cfc809b1 | npc.wholesaler | sympathetic | wasm en-us+m1 p36 s162 | 3.26 |
| 0a74fb47e53509ac | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+f1 p60 s163 | 3.21 |
| 145a2ca0210c80dd | barks.19-cfc809b1 | npc.wholesaler | grateful | wasm en-us+f3 p60 s163 ~soft | 4.40 |
| 18130082be80627b | barks.19-cfc809b1 | npc.wholesaler | scared | wasm en-us+f3 p60 s163 ~panicked | 4.03 |
| 18509f87b5be8cbe | scenes.4-096642da | npc.wholesaler | curious | wasm en-us+m1 p44 s173 ~friendly | 3.17 |
| 1b18a5cd4ecc7d9c | barks.19-cfc809b1 | npc.wholesaler | proud | wasm en-us+klatt p36 s163 | 3.67 |
| 1c648370e691a029 | barks.19-cfc809b1 | npc.wholesaler | friendly | wasm en-us+klatt p36 s163 | 3.33 |
| 232f42d2d2e7fe61 | barks.19-cfc809b1 | npc.wholesaler | startled | wasm en-us+m3 p36 s163 | 3.31 |
| 25f2227a37d1deb1 | scenes.1-b22ba48f | npc.wholesaler | weary | wasm en-us+m3 p36 s163 | 2.00 |
| 29fd89137d64b2cc | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+klatt p36 s163 | 3.84 |
| 2d4bffe67fa918b5 | scenes.4-096642da | npc.wholesaler | low | wasm en-us+m1 p44 s173 | 2.39 |
| 2ea89b0ab475b3e9 | barks.19-cfc809b1 | npc.wholesaler | nervous | wasm en-us+f3 p60 s163 ~worried | 2.45 |
| 3044665a00dbd1b3 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+f3 p60 s163 | 2.22 |
| 304c8a44406928cb | barks.19-cfc809b1 | npc.wholesaler | tired | wasm en-us+f4 p60 s163 | 5.09 |
| 334ac1f7ba39f4ee | barks.19-cfc809b1 | npc.wholesaler | friendly | wasm en-us+f4 p60 s163 | 4.12 |
| 34d18ce4247b30f7 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+f1 p60 s163 | 3.96 |
| 3cd3726e1dc586e1 | barks.19-cfc809b1 | npc.wholesaler | contemptuous | wasm en-us+f1 p60 s163 ~cold | 2.29 |
| 4081bf2aed7a816d | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+klatt p36 s163 | 3.47 |
| 4702677f62016470 | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+f3 p60 s163 | 4.32 |
| 4806b0e55f1cdbd0 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+klatt p36 s163 | 4.66 |
| 49eea958c19c6045 | barks.19-cfc809b1 | npc.wholesaler | scared | wasm en-us+f4 p60 s163 ~panicked | 3.42 |
| 4bcfbc47ea600d38 | scenes.4-096642da | npc.wholesaler | pleased | wasm en-us+m1 p44 s173 ~warm | 1.67 |
| 4ce213abbf37bd4e | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+f4 p60 s163 | 3.22 |
| 4ce9dce2ac1649e9 | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+klatt p36 s163 | 2.41 |
| 55ed0e4370d22700 | scenes.2-2104109d | npc.wholesaler | worried | wasm en-us+m2 p32 s158 | 2.77 |
| 578796f5ea4373c6 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+klatt p36 s163 | 3.94 |
| 590bfd7b98401e34 | barks.19-cfc809b1 | npc.wholesaler | cold | wasm en-us+klatt p36 s163 | 4.19 |
| 5971d5606dfbf51f | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+m1 p36 s162 | 2.98 |
| 599fff1ae1cda765 | barks.19-cfc809b1 | npc.wholesaler | scared | wasm en-us+f1 p60 s163 ~panicked | 3.36 |
| 5affd72920e5877a | scenes.2-2104109d | npc.wholesaler | serious | wasm en-us+m1 p36 s159 | 4.35 |
| 5d7948e146b37f60 | barks.19-cfc809b1 | npc.wholesaler | sly | wasm en-us+m1 p36 s162 ~quiet | 5.68 |
| 5ed3d11caa421041 | barks.19-cfc809b1 | npc.wholesaler | worried | wasm en-us+f1 p60 s163 | 2.93 |
| 61dc2aa1328339e0 | barks.19-cfc809b1 | npc.wholesaler | nervous | wasm en-us+m1 p36 s162 ~worried | 2.36 |
| 62d8410965d32dd6 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+m1 p36 s162 | 4.59 |
| 64a03df36350a320 | barks.19-cfc809b1 | npc.wholesaler | startled | wasm en-us+f3 p60 s163 | 2.00 |
| 6642580a45b53ac7 | barks.19-cfc809b1 | npc.wholesaler | gruff | wasm en-us+f1 p60 s163 | 2.90 |
| 66e3525df692e6e6 | barks.19-cfc809b1 | npc.wholesaler | tense | wasm en-us+f1 p60 s163 ~worried | 2.46 |
| 6aa8a76f5405f0d4 | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+f3 p60 s163 | 2.81 |
| 6fd104dba16a3a8c | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+f1 p60 s163 | 4.20 |
| 7107830a5edcc873 | scenes.2-2104109d | npc.wholesaler | content | wasm en-us+m1 p36 s159 | 3.57 |
| 739d864e38fa087b | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+m3 p36 s163 | 3.49 |
| 74382b165edd6e6f | barks.19-cfc809b1 | npc.wholesaler | hopeful | wasm en-us+klatt p36 s163 ~soft | 4.25 |
| 74f527708e6e9d57 | scenes.4-096642da | npc.wholesaler | amused | wasm en-us+m2 p32 s158 ~friendly | 1.10 |
| 79e6953ba8fa8cf6 | barks.19-cfc809b1 | npc.wholesaler | low | wasm en-us+m1 p36 s162 | 4.44 |
| 7c838c1522259da0 | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+f1 p60 s163 | 3.74 |
| 7f2cd0679ff4b806 | barks.19-cfc809b1 | npc.wholesaler | gruff | wasm en-us+m1 p36 s162 | 2.14 |
| 828f4536429bb8b7 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+f3 p60 s163 | 3.13 |
| 83c55f9b26bd743e | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+klatt p36 s163 | 2.66 |
| 83c7f633827b6a58 | barks.19-cfc809b1 | npc.wholesaler | grudging | wasm en-us+f3 p60 s163 ~dry | 3.05 |
| 847c3052fee5ac6b | scenes.3-73b7f21e | npc.wholesaler | skeptical | wasm en-us+m2 p24 s143 | 4.37 |
| 85e273ebc74d8828 | scenes.1-b22ba48f | npc.wholesaler | wry | wasm en-us+f2 p38 s159 | 1.80 |
| 88040f46a6c43175 | barks.19-cfc809b1 | npc.wholesaler | scared | wasm en-us+f1 p60 s163 ~panicked | 3.09 |
| 8b2022da8c899015 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f4 p60 s163 | 2.60 |
| 8cab53329d97e315 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f1 p60 s163 | 3.61 |
| 905e96f394edc404 | barks.19-cfc809b1 | npc.wholesaler | low | wasm en-us+klatt p36 s163 | 3.98 |
| 915aa5e7473821de | scenes.2-2104109d | npc.wholesaler | curious | wasm en-us+m2 p24 s143 ~friendly | 2.00 |
| 9208a9ba75b6bb67 | barks.19-cfc809b1 | npc.wholesaler | alarmed | wasm en-us+f1 p60 s163 | 3.30 |
| 9630ea845584d4c1 | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+klatt p36 s163 | 3.15 |
| 97ae68e2b9a2cdcf | barks.19-cfc809b1 | npc.wholesaler | tired | wasm en-us+f1 p60 s163 | 5.84 |
| 982130f15af4803a | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+m1 p36 s162 | 3.24 |
| 9972b316ebb8a157 | barks.19-cfc809b1 | npc.wholesaler | appraising | wasm en-us+f3 p60 s163 | 2.86 |
| 9a6460769a919eaf | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f1 p60 s163 | 3.61 |
| 9ad617dcf15a57f3 | barks.19-cfc809b1 | npc.wholesaler | cold | wasm en-us+f1 p60 s163 | 3.23 |
| 9df2682ef47e54bb | barks.19-cfc809b1 | npc.wholesaler | friendly | wasm en-us+m1 p36 s162 | 3.48 |
| a1f560c14f3c3fa4 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+m1 p36 s162 | 3.57 |
| a24d93016a01c426 | barks.19-cfc809b1 | npc.wholesaler | proud | wasm en-us+m1 p36 s162 | 3.89 |
| a547aaa315df2e9c | barks.19-cfc809b1 | npc.wholesaler | furious | wasm en-us+f1 p60 s163 ~angry | 1.85 |
| a62c9d88d96ebd7d | barks.19-cfc809b1 | npc.wholesaler | alarmed | wasm en-us+f3 p60 s163 | 2.67 |
| abe591f77e36f332 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+klatt p36 s163 | 2.93 |
| b0d030d502d81a12 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+klatt p36 s163 | 3.40 |
| b10d5fba810eb891 | barks.19-cfc809b1 | npc.wholesaler | provoking | wasm en-us+klatt p36 s163 ~angry | 2.93 |
| b14c9384ef124a1f | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+f1 p60 s163 | 2.55 |
| b6624ca15badcf5e | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+klatt p36 s163 | 3.44 |
| b6b9d5015f3eba20 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+m1 p36 s162 | 4.64 |
| b74b2d1406f33f65 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f3 p60 s163 | 4.26 |
| b7f9f90b462a3368 | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+f3 p60 s163 | 3.57 |
| b91dd3e1481a8730 | scenes.4-096642da | npc.wholesaler | worried | wasm en-us+m2 p32 s158 | 1.50 |
| bbd5df09c760dd38 | barks.19-cfc809b1 | npc.wholesaler | scared | wasm en-us+m3 p36 s163 ~panicked | 3.02 |
| bc9569e281891f67 | scenes.2-2104109d | npc.wholesaler | content | wasm en-us+m1 p36 s159 | 4.02 |
| c015043be4d00778 | barks.19-cfc809b1 | npc.wholesaler | weary | wasm en-us+m1 p36 s162 | 5.35 |
| c8b7e260f771e71d | barks.19-cfc809b1 | npc.wholesaler | friendly | wasm en-us+m3 p36 s163 | 2.89 |
| c8c7b7e5a12c43fa | barks.19-cfc809b1 | npc.wholesaler | alarmed | wasm en-us+m1 p36 s162 | 3.01 |
| cb443a15d75e6afe | barks.19-cfc809b1 | npc.wholesaler | weary | wasm en-us+klatt p36 s163 | 4.90 |
| d005808b10a34c0e | scenes.2-2104109d | npc.wholesaler | tired | wasm en-us+klatt4 p56 s158 | 5.25 |
| d043578c3c6fdf4f | barks.19-cfc809b1 | npc.wholesaler | low | wasm en-us+f1 p60 s163 | 4.17 |
| d04d3f8c164f0637 | barks.19-cfc809b1 | npc.wholesaler | shrewd | wasm en-us+m3 p36 s163 ~dry | 4.94 |
| d223f0f6534ee19f | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f4 p60 s163 | 3.98 |
| d3ea06497699a5f0 | barks.19-cfc809b1 | npc.wholesaler | alarmed | wasm en-us+m1 p36 s162 | 2.61 |
| d61e6d7b22f86684 | barks.19-cfc809b1 | npc.wholesaler | furious | wasm en-us+f4 p60 s163 ~angry | 3.29 |
| db96b20e110f6a53 | scenes.2-2104109d | npc.wholesaler | confident | wasm en-us+m1 p36 s159 | 4.18 |
| dc7878bbb4bafcc2 | barks.19-cfc809b1 | npc.wholesaler | tired | wasm en-us+m3 p36 s163 | 2.80 |
| dc900e2a2d2e1e5b | barks.19-cfc809b1 | npc.wholesaler | angry | wasm en-us+klatt p36 s163 | 2.17 |
| ddfbbe6e49dfa239 | barks.19-cfc809b1 | npc.wholesaler | tired | wasm en-us+f3 p60 s163 | 4.43 |
| de718b5e7a708c65 | scenes.4-096642da | npc.wholesaler | certain | wasm en-us+m2 p32 s158 ~dry | 3.73 |
| e2eedbe45a25b913 | barks.19-cfc809b1 | npc.wholesaler | alarmed | wasm en-us+f1 p60 s163 | 3.13 |
| e3dd84881865c6a3 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f4 p60 s163 | 5.15 |
| e8dde35099caa8cd | barks.19-cfc809b1 | npc.wholesaler | startled | wasm en-us+m3 p36 s163 | 2.29 |
| ec6fa107e36583a6 | barks.19-cfc809b1 | npc.wholesaler | suspicious | wasm en-us+f3 p60 s163 ~worried | 2.40 |
| eca0bfb2325de771 | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+f4 p60 s163 | 2.98 |
| ed513cdc1c7a88b3 | barks.19-cfc809b1 | npc.wholesaler | furious | wasm en-us+m1 p36 s162 ~angry | 3.94 |
| eec25c2ef4c04343 | barks.19-cfc809b1 | npc.wholesaler | whispering | wasm en-us+f4 p60 s163 | 3.11 |
| f0248c4b09838a48 | barks.19-cfc809b1 | npc.wholesaler | low | wasm en-us+m1 p36 s162 | 5.21 |
| f05d780285c0e705 | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+m3 p36 s163 | 2.48 |
| f09d9cd54c609daa | barks.19-cfc809b1 | npc.wholesaler | softening | wasm en-us+f4 p60 s163 ~soft | 5.68 |
| f1e4fad6a62bce9f | barks.19-cfc809b1 | npc.wholesaler | annoyed | wasm en-us+f1 p60 s163 | 2.51 |
| f506af90122d73bd | scenes.1-b22ba48f | npc.wholesaler | weary | wasm en-us+m3 p36 s163 | 3.35 |
| f5ad8a5a38e0c285 | barks.19-cfc809b1 | npc.wholesaler | scared | wasm en-us+f4 p60 s163 ~panicked | 3.31 |
| f676fecc1e8aff23 | barks.19-cfc809b1 | npc.wholesaler | wry | wasm en-us+f3 p60 s163 | 5.23 |
| f750d87af53c10bf | scenes.4-096642da | npc.wholesaler | hopeful | wasm en-us+m1 p44 s173 ~soft | 1.11 |
| fae68572c3165e5b | barks.19-cfc809b1 | npc.wholesaler | dry | wasm en-us+m3 p36 s163 | 3.66 |
| fdb37232cb7a429d | scenes.3-73b7f21e | npc.wholesaler | proud | wasm en-us+m1 p44 s173 | 4.55 |
| 100c68c8ac1e3dd7 | scenes.4-096642da | npc.window_neighbor | applauding | wasm en-us+f5 p61 s161 ~cheerful | 3.09 |
| 281a89e3582dea66 | misc.3-3eb9ea71 | npc.window_neighbor | neutral | wasm en-us+f5 p61 s161 | 4.50 |
| 2abce115086f2d38 | misc.3-3eb9ea71 | npc.window_neighbor | neutral | wasm en-us+f5 p61 s161 | 4.23 |
| 4765987e11f736c7 | scenes.4-096642da | npc.window_neighbor | loud | wasm en-us+f5 p61 s161 ~angry | 2.00 |
| 6f8dedf2ddc67bc1 | misc.3-3eb9ea71 | npc.window_neighbor | neutral | wasm en-us+f5 p61 s161 | 3.56 |
| e096e7199c244a76 | misc.1-d84ec30a | npc.window_neighbor | shouting | wasm en-us+f5 p61 s161 ~angry | 3.90 |
| ff1ef3a357f094bc | misc.3-3eb9ea71 | npc.window_neighbor | neutral | wasm en-us+f5 p61 s161 | 4.89 |
| 108d5a3a9075054d | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 3.50 |
| 1097a66fb98570b2 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 3.73 |
| 1ec9d3260f575331 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 4.00 |
| 2c44203a6830264d | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 5.41 |
| 57ff785797943726 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 5.89 |
| 643c3e22240ec359 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 4.41 |
| 6c99365f7a044bd2 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 5.73 |
| 740301cdbe8ce8c0 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 4.70 |
| 7bfde1bc53873917 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 5.24 |
| 7f516b809bc44547 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 4.62 |
| afed643d13cc99e8 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 5.04 |
| d75c2ba57a3f44da | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 4.30 |
| e71dc2febb99ffdb | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 3.94 |
| ea8a88eff32cce16 | barks.10-f3bee39c | pa.grand_central | flat | wasm en-us+f4 p57 s169 | 6.49 |
| 8f6f163329fff70e | misc.3-3eb9ea71 | shop.arden_lobby_bar.keeper | neutral | wasm en-us+f4 p60 s170 | 4.55 |
| 3787d026c98529ad | misc.3-3eb9ea71 | shop.baxter_lowe_menswear.keeper | neutral | wasm en-us+m6 p38 s165 | 3.35 |
| 901148542bc767a1 | misc.3-3eb9ea71 | shop.drugstore_34.keeper | neutral | wasm en-us+klatt p36 s163 | 4.41 |
| ea4190ca1af933d9 | misc.3-3eb9ea71 | shop.eighth_ave_loan.keeper | neutral | wasm en-us+m3 p64 s173 | 3.61 |
| 20d34994de19ebb3 | misc.3-3eb9ea71 | shop.eighth_ave_outlet.keeper | neutral | wasm en-us+klatt6 p61 s171 | 3.73 |
| 73c11c220aa27a87 | misc.3-3eb9ea71 | shop.fifth_ave_luncheonette.keeper | neutral | wasm en-us+klatt2 p67 s171 | 3.70 |
| 7253c9d14dedac68 | misc.3-3eb9ea71 | shop.gun_shop_38.keeper | neutral | wasm en-us+m1 p43 s172 | 3.70 |
| 9d0a5f18d2e5babd | misc.3-3eb9ea71 | shop.krause_hardware.keeper | neutral | wasm en-us+m4 p37 s160 | 5.10 |
| 5372c70babc1dada | misc.3-3eb9ea71 | shop.liquor_9th.keeper | neutral | wasm en-us+f5 p48 s164 | 4.48 |
| e984275c7d775569 | misc.3-3eb9ea71 | shop.newsstand_herald_mezz.keeper | neutral | wasm en-us+f4 p51 s165 | 5.07 |
| fbae1fb4a592b781 | misc.3-3eb9ea71 | shop.newsstand_herald.keeper | neutral | wasm en-us+m5 p60 s170 | 3.52 |
| 6d14e82ecb01235f | misc.3-3eb9ea71 | shop.penn_8th_news.keeper | neutral | wasm en-us+m5 p64 s172 | 3.23 |
| b29d783c7f45e705 | misc.3-3eb9ea71 | shop.penn_coffee.keeper | neutral | wasm en-us+f2 p53 s167 | 4.69 |
| b01bb68b1fa75d26 | misc.3-3eb9ea71 | shop.penn_concourse_news.keeper | neutral | wasm en-us+klatt5 p65 s173 | 3.81 |
| fc8a8a3266c0998b | misc.3-3eb9ea71 | shop.penn_nadine_franks.keeper | neutral | wasm en-us+m3 p67 s174 | 3.60 |
| 5a502bb6ae0b86e1 | misc.3-3eb9ea71 | shop.pennsylvania_cigar.keeper | neutral | wasm en-us+m1 p43 s172 | 3.90 |
| 6022a3080a14c665 | misc.3-3eb9ea71 | shop.penny_lantern.keeper | neutral | wasm en-us+m7 p68 s174 | 4.25 |
| e53f8bad4bfd9dd4 | misc.3-3eb9ea71 | shop.royal_cafeteria.keeper | neutral | wasm en-us+m5 p59 s170 | 4.20 |
| 3df43e7188cad46a | misc.3-3eb9ea71 | shop.token_booth_herald.keeper | neutral | wasm en-us+f4 p53 s166 | 3.62 |
| a4df835670a8ac39 | misc.3-3eb9ea71 | shop.token_booth_penn.keeper | neutral | wasm en-us+f5 p66 s173 | 3.99 |
| 53b60cf2d627339b | misc.3-3eb9ea71 | shop.velvet_moon_concession.keeper | neutral | wasm en-us+klatt5 p67 s174 | 3.02 |
| 016dfce9b3768786 | misc.2-01910257 | the Corwin's night clerk | neutral | wasm en-us+m5 p55 s167 | 3.50 |
| 7b2af9f5378504f0 | misc.2-01910257 | the Corwin's night clerk | neutral | wasm en-us+m5 p55 s167 | 4.22 |
| cc293ce8bdd555b1 | misc.2-01910257 | the Corwin's night clerk | neutral | wasm en-us+m5 p55 s167 | 4.84 |
| e510634cbbbfab37 | misc.2-01910257 | the Corwin's night clerk | neutral | wasm en-us+m5 p55 s167 | 4.18 |
| 0a97bb907f649dff | misc.2-01910257 | the Hotel Chelsea front desk | neutral | wasm en-us+f2 p55 s168 | 4.07 |
| 29f394ce07d1501f | misc.2-01910257 | the Hotel Chelsea front desk | neutral | wasm en-us+f2 p55 s168 | 4.81 |
| 445b46651d9a08dc | misc.2-01910257 | the Hotel Chelsea front desk | neutral | wasm en-us+f2 p55 s168 | 4.83 |
| 687ad3a1ae3a990c | misc.2-01910257 | the Hotel Chelsea front desk | neutral | wasm en-us+f2 p55 s168 | 3.90 |
| 2508a185f0f9c9e8 | misc.2-01910257 | the managing agent, Mr. Thornbury | neutral | wasm en-us+m2 p42 s171 | 4.03 |
| 3331f07ae2796bdb | misc.2-01910257 | the managing agent, Mr. Thornbury | neutral | wasm en-us+m2 p42 s171 | 3.70 |
| 9cd0bc24cf02f083 | misc.2-01910257 | the managing agent, Mr. Thornbury | neutral | wasm en-us+m2 p42 s171 | 4.56 |
| eec261f5c755fae6 | misc.2-01910257 | the managing agent, Mr. Thornbury | neutral | wasm en-us+m2 p42 s171 | 3.99 |
| 1f72d23e0d6140c7 | misc.2-01910257 | the Penn South co-op office | neutral | wasm en-us+f4 p44 s162 | 4.79 |
| 209ebaf3668f2480 | misc.2-01910257 | the Penn South co-op office | neutral | wasm en-us+f4 p44 s162 | 4.52 |
| 3a378a12d042963b | misc.2-01910257 | the Penn South co-op office | neutral | wasm en-us+f4 p44 s162 | 3.94 |
| ff2585ab3c95a5a2 | misc.2-01910257 | the Penn South co-op office | neutral | wasm en-us+f4 p44 s162 | 4.57 |
