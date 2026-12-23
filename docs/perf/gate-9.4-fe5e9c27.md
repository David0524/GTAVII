# 9.4 gate on fe5e9c27

Build provenance: fresh worktree at fe5e9c27, tree 52e7c149, clean; dist built 19:45:33 (after the 19:22 commit). From 917bcd85 on, every result records its dist build time, HEAD and tree in meta.build.

## 1. Low textures vs live: FAIL (+25% rule)
Method: run.ts Low `--notime --gl --phases=boot,intro,dialogue`, at M1 dialogue. The GPU-byte estimate is per format (ETC2 0.5, ASTC/ETC2-A 1, RGBA8 4 B/texel, mips × 1.33) over the 25 largest size/format buckets.

| build | textures | est. GPU MB | GPU-process RSS |
|---|---|---|---|
| live 3a883d02 | 74 | 78 | 546 MB |
| 4f9f6196 | 156 | 177 | 1216 MB |
| **fe5e9c27** | **154** | **138 (+77%)** | **862 MB** |

The limit is about 97 MB. The exteriors sign atlases are gone from the list, and the interiors atlases are named and capped. What's left over live:
- **56 × 512² KTX2** (34 ASTC, 22 ETC2): about 16 MB real.
  - They are allocated without passing through three's backend.createTexture hook, and outside any draw, so the owner is still unknown.
  - Engine's KTX2 naming (a7dbbcf8) does not reach them.
- **RGBA8 1024²** (uncompressed on the GPU): lead_teddy_o/_c WebP, plus interiors.cardAtlas.paper/lit, about 21 MB real.
- **Cast KTX2 1024²**: Mayhew head c/o/n, teddy shirtsleeves c/n/r, hair short04: about 9–11 MB.
- 12 × 512² KTX2 in other formats (37840/37497): about 4 MB; 2 × 1024×768 RGBA: about 6 MB.

Cheapest ways back under +25% (about −41 MB needed):
- name and size-cap the 56 unnamed 512² KTX2;
- lead_teddy WebP → KTX2 (or 512 on Low);
- card-atlas pages 512 on Low.

### Step 1 rerun, like for like (12-17 runs, analysed 12-23): PASS with interiors' 4496222b, FAIL without it
Method:
- Same Low route. The probe now exports every 2D bucket and every texture array, and subtracts deleted textures.
- `tools/perf/texcat.py` splits textures from render targets (RTs). MB = estimate per format, mips included. One run per build.
- Local builds have the same source as engine's commits; only `docs/batch/engine-935-asynclinks.patch` differs.

| build | textures (2D + arrays) | vs live | RTs | textures + RTs | GPU-process RSS |
|---|---|---|---|---|---|
| live 3a883d02 | 67.0 MB (52.0 + 15.0) | | 8.4 MB | 75.4 MB | 539 MB |
| = 87d23538, no interiors (local 78af280e) | 89.6 MB (75.2 + 14.4) | **+34%** | 22.4 MB | 112.0 MB (+49%) | 763 MB |
| = 01247ab1, + interiors (local 158467ab) | 81.6 MB (67.2 + 14.4) | **+22%** | 22.4 MB | 104.0 MB (+38%) | 731 MB |

The textures-only limit is live + 25% = **83.8 MB**. The earlier "~97 MB" came from the old 78 MB live estimate, which included RTs and deleted textures; it does not apply to these numbers.

**Correction.** The 12-17 interim counted vegetation's impostor atlases (2 × 1024×768 with mips, 8 MB) as textures and guessed they were interiors' pages. They are render targets baked at runtime (`src/vegetation/Impostors.ts`, albedoRT and normalRT).
- The PASS depends on that classification. With them counted as textures, 01247ab1 would be 89.6 MB (+34%), a FAIL.
- The margin is 2.2 MB.

RTs grew by 14 MB, all from those atlases: 8 MB colour plus 6 MB depth. Both targets keep a depth buffer that only the one-time bake uses; dropping it after the bake would return 6 MB.

**Oversight's rule, 12-23: Low is judged on textures + RTs.** Limit 94.3 MB (live 75.4 + 25%). 01247ab1 is at 104.0 MB: **FAIL by about 10 MB**, so the textures-only PASS above no longer decides step 1. Rerun once the impostor depth buffers and the Low sky cap are in.

Owners of the large uncompressed buckets (engine, matched by size, not traced):
- 2048×2128: street-name signs (engine)
- 1725×1024 half-float: crowd bone atlas (characters)
- 2048×512: sky keyframes (engine)
- 1024×512 float32: reflectEnv (vehicles)
- 1024×1536 R8: storefront lettering (engine)
- 2 × 1024×768: tree impostors (vegetation), confirmed in source

## 2. New Game on fe5e9c27, one run per build: NOT SETTLED, repeats running
Method: run.ts `--notime --gl --phases=boot,intro,dialogue,walk`, without KHR_parallel_shader_compile, SwiftShader. Each cell is 9.3.4 → fe5e9c27.

| | Medium | High |
|---|---|---|
| card worst frame | 5.0 → 6.6 s | 5.5 → 6.4 s |
| cutscene worst frame | 3.6 → 3.6 s | 3.5 → 5.9 s |
| play worst frame | 1.2 → 1.8 s | 3.7 → **10.0 s** (three walk frames of 9–10 s) |
| tasks > 1 s, card / cutscene / play | 15 / 9 / 10 → 15 / 16 / 5 | 29 / 27 / 66 → 25 / 20 / 69 |
| longest single link in the intro and play | 191 → 37 ms (`syncMsMax`) | 304 → 60 ms |
| New Game → play | 161 → 139 s | 181 → 146 s |
| Mayhew at play start | absent → shown, 1.6 m | absent → shown, 1.6 m |

- By the letter of the rule (card worst no worse than 9.3.4) this fails on both tiers.
- `tools/perf/badframes.py`: 85–99% of nearly every slow frame is `(program)` on both builds, i.e. native time outside JS, most likely the main thread waiting for the software GPU. Game JS and links are a small part. That makes single worst frames noisy, so one run each cannot separate a regression from noise.
- NG_EMU on fe5e9c27: longest link in play 28.0 s (High) and 13.3 s (Medium). 9.3.5 High had 2 links in play, longest 5 ms, but its run had no walk phase. The shim exaggerates these waits. Cast correct at play start, +8 s and +30 s on both tiers.

## 1b. Low rerun on 83fe5015 (01247ab1 + Low sky cap + impostor depth release): PASS on oversight's rule
| build | textures + RTs | vs live | GPU-process RSS |
|---|---|---|---|
| live 3a883d02 | 75.4 MB | | 539 MB |
| 01247ab1 | 104.0 MB | +38% | 731 MB |
| **83fe5015** | **92.0 MB** | **+22%** (limit 94.3) | **767 MB (+42%)** |

- Three sky keyframes were resident this time (two before). The split column is unreliable here: with its depth buffer gone, the classifier no longer recognises the impostor atlas as an RT. The total is unaffected.
- GPU-process RSS did not fall with the 12 MB. The estimate and RSS are not measuring the same thing: live programs went 98 -> 244 on 01247ab1.

## 2b. New Game with repeats: FAIL
Without the extension. 9.4 = fe5e9c27 (run 1) and 01247ab1's source (repeats); 9.3.4 = ea523d31. Repeats were interleaved on 12-23. Values are listed per run.

| | High 9.3.4 | High 9.4 | Medium 9.3.4 | Medium 9.4 |
|---|---|---|---|---|
| card worst, s | 5.5, 4.3, 4.8 | 6.4, 6.1, 5.5 | 5.0, 3.9 | 6.6, 5.6 |
| cutscene worst, s | 3.5, 2.9, 2.7 | 5.9, 5.4, 4.6 | 3.6, 2.7 | 3.6, 2.9 |
| play worst, s | 3.7, 1.5, 1.4 | 10.0, 2.1, 2.0 | 1.2, 1.0 | 1.8, 1.1 |
| play median frame, s | 1.18, 0.92, 0.93 | 1.45, 1.30, 1.30 | 0.80, 0.67 | 0.82, 0.73 |
| New Game -> play, s | 181, 158, 156 | 146, 143, 137 | 161, 134 | 139, 138 |

- The three 9-10 s walk frames did **not** repeat without the extension (1 run of 3).
- *(See the correction under "Who owns the High draws": part of this is frame-rate dependent.)* **High play is about 40% slower per frame** in the same-day repeats. Draw calls in dialogue, median: 578-585 -> 1415-1459. Triangles: 4.2 -> 6.1 M. Main-loop CPU: 41-43 -> 58-59 ms. Medium draws: 559 -> 859.
- High GPU-process RSS 2.0 -> 3.6 GB; textures + RTs est. 594 -> 851 MB. Medium 1.4 -> 2.1 GB; 310 -> 433 MB. Measured before the impostor depth release (High -24 MB). Much of the growth is characters' garment and hair kits; d48852fa6 (on demand) is not in 9.4.

NG_EMU (High twice per build, Medium once):

| | High 9.3.5 | High 9.4 | Medium 9.3.5 | Medium 9.4 |
|---|---|---|---|---|
| play worst, s | 1.2 (no walk phase), 1.4 | **28.1, 23.0** | 1.0 | 13.4 |
| longest link in play, ms | 5, 6 | 28029, 22917 | 7 | 13324 |
| links issued in play | 2, 4 | 36, 41 | 8 | 22 |

- **The long link repeats at the same point**, about 2 s after the walk phase ends, following a burst of 17 links as it ends. By oversight's rule that is a fail.
- **Caveat: its length is not a hardware prediction.** The shim reports a link complete after 3 frames, finished or not, and three then blocks on it. In the 9.4 runs without the extension no link took longer than 60 ms. What does carry over is that 9.4 issues many more links during play.
- Cast is correct in every 9.4 run at play start and +30 s; Mayhew is present from play start.

## Gates for the next 9.4 head (oversight, 12-23)
The FAIL stands; 83fe5015 will not ship. Its High soak was stopped unfinished, so there is no soak result.
- Textures + RTs: at most live 3a883d02 + 25%, on Low, Medium and High. RSS is reported beside it; a rise over 25% needs an explanation but is not an automatic fail.
- Against 9.3.4, same view and route, every tier: draws at most +10%, main-loop CPU at most +10%, play median frame at most +10%, card worst frame within run-to-run spread, at most 5 links during play.
- The 30-min soak runs only on a head that passes everything else.

## Who owns the High draws (83fe5015 vs 9.3.4, `--drawby`, one run each)
Draws per frame, with owner attribution from renderer.info around each renderObject call (nested passes taken out). Play start = first 25 s of dialogue.

| | 9.3.4 | 83fe5015 |
|---|---|---|
| play start: shadow / main | 146 / 457 | **831** / 468 |
| walk: shadow / main | 165 / 457 | **743** / 646 |
| play start: shadow / main, CPU ms in renderObject | 4.1 / 23.5 | 18.1 / 42.7 |

- **All three shadow cascades redraw on every frame.** Every building material casts exactly 3.0 times per frame at play start (2.7 in the walk). In 9.3.4 the far two are cached.
- **Mechanism, from source:** engine's ShadowWarmer (`src/render/warmup.ts`, `begin()`; introduced in 3ff1631b) sets `needsUpdate` on every cascade on each frame it has queued meshes, and takes 4-16 meshes per frame. Whether it accounts for all of it is under test (control with `begin()` disabled).
- **CORRECTION: this is frame-rate dependent.** The queue drains per frame, so at ~1 fps it stays busy for minutes, at 60 fps perhaps for a second at a time. Section 2b's x2.5 is therefore not a prediction for real desktops. One sampled frame in the walk fell to 906 draws, still about 50% over 9.3.4.
- Other growth, by owner: world shadow casters 54 -> 515 (hero facades cast 12+ materials each, including neon, wire and sign meshes); crowd shadows 18 -> 83; street furniture shadows 9 -> 65; in the walk's main pass street-light poles 0 -> 81 and world 163 -> 203.
- Links in play, NG_EMU, 83fe5015: 12 (earlier 9.4 runs 36 and 41). 7 are the parked car `static-car:tiverton` (veh-*-paint-worn-shaped-seehigh, vehicles), 5 are crowd peds' `hairMH` and its shadow (characters).

### Control: ShadowWarmer off (12-23, High, local copies of 83fe5015, one run each)
`drawby-nowarm-high` = `begin()` disabled. `warmlog-83fe-high` = behaviour unchanged, queue logged every frame, 6 min longer.

| | 9.3.4 | 83fe5015 | 83fe5015, warmer off | warmer off vs 9.3.4 |
|---|---|---|---|---|
| play start: shadow + main = total draws | 146 + 457 = 604 | 831 + 468 = 1299 | 250 + 474 = 725 | **+20%** |
| walk: shadow + main = total | 165 + 457 = 622 | 743 + 646 = 1389 | 250 + 645 = 895 | **+44%** |
| play median frame, ms | 1017 | 1475 | **1425** | **+40%** (superseded, see "Warmer off, profiled") |
| main-loop CPU median, ms | 46.8 | 68.5 | 70.1 | **+50%** (superseded, see "Warmer off, profiled") |

- **The warmer explains the shadow draws** (831 -> 250) and is confirmed as the cause. It does **not** explain the slower frames or the CPU.
- **Drain:** from the first cutscene the queue stayed busy for 132 frames (242 s here), peak 83 meshes. Then, over the 6-min soak (walking): 1, 1, 13, 4, 1, 13, 1 and 19 frames. At 60 fps 132 frames is 2.2 s and 19 frames 0.3 s, if meshes arrive at the same rate per frame; they arrive by game time, so this is an estimate. Each busy frame costs about 580 extra draws.
- Peds entering the near ring feed it in play: 49 of the 54 jobs in the soak.
- **Lasting growth, warmer off, by owner:** world shadow casters 54 -> 145 (start) and 62 -> 146 (walk); street-light poles in the main pass 3 -> 83 (walk); world main 163 -> 198 (walk); street furniture main 10 -> 32, shadow 9 -> 21; crowd main 31 -> 50, **crowd shadow 18 -> 27**; parks main 7 -> 18. Traffic shadows fell, 48 -> 27.
- Triangles did not grow: 4.4 -> 3.3 M at play start, 4.7 -> 4.1 M in the walk.

### Main-thread CPU on High, by system (warmer ON; 2 runs per build, interleaved 12-23)
Method: `tools/perf/cpusys.ts` on the sampling profiles of g934-high-noext-1/2 and g94-high-noext-1/2, dialogue + walk. JS self time per frame; native GL calls, `(program)` and GC are excluded and listed apart. Values: run 1, run 2.

| system, ms/frame | 9.3.4 | 9.4 | growth |
|---|---|---|---|
| **all JS** | 30.4, 30.6 | 48.9, 45.9 | **+16.9** |
| three render, per-draw work | 6.9, 6.4 | 13.5, 14.0 | +7.1 |
| three render, uniform and node updates | 3.7, 4.2 | 11.5, 10.2 | +6.9 |
| characters | 1.4, 0.8 | 3.6, 2.1 | +1.7 |
| three render, node build | 0.1, 0.2 | 1.1, 0.9 | +0.9 |
| three render, culling | 0.6, 0.6 | 1.2, 1.2 | +0.6 |
| vehicles | 1.9, 1.7 | 2.4, 2.2 | +0.5 |
| crowd | 0.5, 0.5 | 0.8, 0.6 | +0.2 |
| sim / audio / matrices | 4.5 / 4.4 / 2.7 | 3.8 / 3.7 / 2.1 | -0.7 / -0.6 / -0.6 |

- Top functions by growth, all in three's renderer: uniform `update` +1.3, `_renderObjectDirect` +1.0, `draw` +0.7, uniform `get value` +0.7, `project` +0.6, `updateForRender` +0.6, `build` +0.6, `_needsUpdate` +0.5. First outside three: sim `crowdAround` +0.4 (new).
- About 15 of the 17 ms is three's cost per drawn object. With the warmer on this includes its redraws; profiled runs with it off are queued.
- **More full-detail people near the camera:** near-ring characters 2.3, 2.6 -> 9.8, 9.8 per frame; mid 54 -> 65; far 233 -> 258. Near-ring draws 5 -> 29.
- **Resolution and post:** no difference between the builds in source for pixel ratio, render scale, or the post chain (PostFX.ts only gains compileForFrame).
- **Shader variants** linked for the main scene in a New Game run (9.3.4 -> 83fe5015): engine world + exteriors MeshStandard 15 -> 78, street furniture 3 -> 32, parks 13 -> 54.

### What splits the main-scene shader variants (High, from the link log; one run per build)
Oversight, 12-23: the ~10 full-detail people near the camera are accepted, with up to 30 draws per frame on High on top of the +10% limit. Their shadows and hair must be merged. Main-scene variants per owner are now reported as a gate.

A variant is a separately linked program. Standard and Lambert materials only (basic materials are left out, so counts differ slightly from the CPU section). "Without lighting states" collapses shader lengths that differ only by the fixed offsets described below; it is inferred from lengths, not from diffing the code.

| owner | links 9.3.4 | links 83fe5015 | without lighting states, 9.3.4 | without lighting states, 83fe5015 |
|---|---|---|---|---|
| exteriors (hero facades, road) | 0 | 61 | 0 | 23 |
| engine world | 18 | 20 | 7 | 9 |
| street furniture | 8 | 34 | 3 | 12 |
| parks | 13 | 54 | 5 | 25 |

1. **Every lit material is linked up to three times, once per lighting state.** The code grows by a fixed 24.2k characters when New Game starts and by another 1.6k around the cutscene. So what the title screen warmed is linked again at New Game, and again for the cutscene. 9.3.4 does the same; the number of materials multiplies it. What changes the lights was not traced.
2. **Numbers baked into the shader.** `src/world/exteriors/nodes.ts` writes per-material values as literals (`vec3(...def.color)`, `float(def.roughness)`, `uv().div(def.tile)`, `def.tint`), so materials with the same graph become different programs. Lengths within 1-4 characters of each other: slate, roof, limestone_smooth, shopfront, acunit, stone (54541-54545); brick, brownstone, brick_soot, brick_paint (59542-59543); fascia, signs (50690-50691); upperletters, winsigns (50641-50642); wire, iron (54833-54836). As uniforms, each family could share one program.
3. **One material per prop part:** furniture (subway rail / well / nosing / graffiti / globe, newsstand paint / papers / signs, call box, bin, hydrant), and parks (lawn, walks, tufts, wear, pits, bench wood and paint, lamp paint and globe, litter, plus trees per species and LOD in both Lambert and Standard).

**World shadow casters, draws per frame, warmer off, play start: 145.** Five hero facades cast every material separately: wu186 22, flatiron 20, f200 19, w23_669 19, b1107 18 = **98**. City chunks: 47. In 9.3.4 only chunks cast (54). With one merged caster per facade the total would go from 725 to about 632 at play start, under the 664 limit; that is arithmetic, not a measurement. The walk would still be over (895 to about 802, limit 685).

### Warmer off, profiled: two runs per build (12-23)
Local 9.3.4 (ea523d31) against 83fe5015 with the shadow warmer patched out (local copy, not pushed). High, seed as in the other runs, dialogue + walk, order new / old / new / old. SwiftShader: frame times are proxies.

**Correction.** The table above gives +40% frame and +50% CPU with the warmer off. That was one run per build with per-draw logging on, which itself costs time per draw. These pairs do not have that logging and replace it.

| | 9.3.4 | 83fe5015, warmer off | change of means |
|---|---|---|---|
| median frame, ms | 1083, 917 | 1183, 1025 | +10% (runs overlap) |
| of which dialogue | 1067, 967 | 1317, 1050 | +16% |
| of which walk | 1133, 867 | 1025, 950 | -1% |
| main-loop CPU median, ms | 41.4, 36.5 | 57.1, 49.7 | **+37%** |
| JS self time, ms/frame | 37.4, 30.1 | 47.9, 40.1 | +30% |
| draws | 601, 582 | 881, 891 | +50% |
| render submit, ms/frame | 29.4, 25.3 | 44.8, 39.1 | +53% |
| node updates per frame | 41.7k, 39.8k | 58.6k, 57.6k | +43% |
| skinned draws per frame | 31.9, 18.6 | 45.5, 28.2 | +46% |
| skeletons per frame | 6.0, 2.7 | 6.3, 3.5 | about the same |
| live people / cars | 349, 344 / 105 | 406, 402 / 105 | +17% / 0 |

- JS growth is +10.2 ms per frame: three uniforms/nodes +5.5, three draw path +3.6, node build +0.9, culling +0.3 (together 10.3); characters +1.5; sim -1.0; audio -0.7; matrices -0.6.
- Top 10 functions by growth: uniform `update` +1.7, `get value` +1.0, `updateForRender` +0.7, node `build` +0.7, an anonymous three render function +0.6, `draw` +0.5, `addUniformUpdateRange` +0.5, `updateNode` +0.4, characters `fitMhSteps` +0.3 (one run only), sim `crowdAround` +0.3.
- **Can CPU reach +10%?** Render submit grew 14.6 ms for 295 more draws, about 0.05 ms per draw. The limit is 42.8 ms, so 10.6 ms must go, about 214 draws. Merged facade casters (-93), street-light poles back to 9.3.4 (-80) and street furniture back to 9.3.4 (-34) give -207, or about +11%. In the walk they take 895 draws to about 688 (limit 685, plus up to 30 for near people). Arithmetic that assumes the removed draws cost the average; not measured, and with no margin.

### GPU ranking by scene group (hide one group at a time)
Frozen view: Madison Square, north pose, 20:00, 640x360, High, warmer off. Two runs per build, each group hidden 3 times. Values are ms saved when hidden, on SwiftShader, so a **ranking, not hardware timing**. Steps are 16.7 ms and hiding nothing varies by 100 ms or more: treat anything under about 70 ms as noise.

| group | 9.3.4 ms | 83fe5015 ms | 9.3.4 draws | 83fe5015 draws |
|---|---|---|---|---|
| whole view | 1000, 1050 | 1100, 1083 | 584, 590 | 870, 871 |
| city chunks | 300, 283 | 183, 200 | 197, 215 | 199, 204 |
| crowd | 200, 250 | 267, 250 | 57, 68 | 74, 67 |
| street lights | 117, 100 | 117, 133 | 3, 0 | 91, 99 |
| parks/vegetation | not a separate group | 83, 100 | - | 28, 26 |
| hero exteriors | none | 50, 50 | none | 147, 153 |
| traffic | 100, 133 | 67, -17 | 219, 220 | 205, 204 |
| player | 33, 150 | 84, 83 | -4, 7 | 16, 0 |
| street furniture | 33, 33 | 50, -33 | 19, 12 | 54, 51 |

- The view as a whole is only about 7% slower with 48% more draws. The added draws cost CPU, not pixels.
- Chunks plus hero exteriors together: about 292 -> 242 ms, so the new facades are not a pixel cost here.
- Vegetation is the only new group above the noise, about 8% of the frame, in a view that faces the park.

### Medium and Low draw owners (12-23)
One run per build with per-draw logging on: **draw counts and link counts are usable; frame and CPU figures from these runs are not a verdict** (see the correction under "Warmer off, profiled"). Medium: 9.3.4 against 83fe5015 with the warmer off. Low: live 3a883d02 against 83fe5015.

| | old | 83fe5015 | limit (+10%) | after the assigned fixes, arithmetic |
|---|---|---|---|---|
| Medium draws, median | 578 | 862 (864 with the warmer on) | 636 | about 657 |
| Low draws, median | 336 | 500 | 370 | about 407 |

- **The warmer barely matters on Medium:** 864 draws with it, 862 without. Low has no shadow pass.
- **Medium, play start, +292 draws:** facade shadow casters 0 -> 101, street-light poles +78, facade main pass 0 -> 58, street furniture +36 (main 23, shadow 13), parks main +14. Traffic is about -20 (its shadows fell 45 -> 26).
- **Low, play start, +160 draws:** street-light poles +78, facade main pass 0 -> 32, traffic +32 (one contact shadow per car, 40 draws, partly offset), street furniture +15, parks +3.
- The assigned fixes (facade casters merged, poles and furniture back to the old counts) are not enough on either tier. Medium is about 21 over and Low about 37 over. The next largest item on both is the facades' main pass: one draw per material per facade.
- **Low walk, unexplained:** `vehicle:bancroft`, a full-detail car, adds 128 draws a frame in the walk of 83fe5015 and is absent from the live run. One run each, so it may be chance (which car was nearby). Not traced.

**Shadow casters that should not cast.** `src/world/ExteriorHeroes.ts:174` switches casting off for glass, shopglass, clearglass, streak and lettering only. Neon tubes, and the additive light patches `spill` and `pavespill`, still cast. On Medium that is 20 shadow draws a frame (neon 10, spill 5, pavespill 5), plus 10 more for the window cards and letters (`winsigns`, `upperletters`). These are part of the 101 facade casters, so a merged caster should leave them out rather than include them.

**Low's extra programs.** Links over the whole run: 112 -> 282 (+170). By owner:

| owner | live | 83fe5015 |
|---|---|---|
| unnamed warm-up meshes: the exteriors material set (its own provider and the prop kits, which use the same materials) | 0 | 62 |
| facades and hero road in the scene | 0 | 39 |
| parks vegetation | 0 | 32 |
| street furniture | 7 | 28 |

- These four are +154 of the +170. Three of them use exteriors' material set (+122).
- The exteriors provider (`ExteriorHeroes.warm`) warms every material in the table on every tier, whether or not Low draws it.
- Both lighting states are linked here too: the warm-up set and the facades each appear once at boot and again in the intro, 2,168 characters longer.
- No links during play on Low in either build. The cost is loading time and memory, not hitches in play.
