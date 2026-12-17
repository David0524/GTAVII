# 9.4 gate on cc603453 (interim; final head 4f9f6196 delta + soak follow)

Method: run.ts, seed 1974.
- Low `--heap --walkup=door` ×2, plus ×2 with `?nocine`, interleaved.
- New Game `--notime --phases=boot,intro,dialogue,walk` on Medium and High, with the `--ngemu` shim (emu) and without the extension (noext).
- Analysis: tools/perf/p0split.ts (tables in runs/gate-9.4).

## Low heap (CDP precise after GC, MB): PASS (< 600; 6d3aa28f 304 mean)
| | run 1 | run 2 | mean |
|---|---|---|---|
| cc603453 | 286.9 | 275.5 | **281** |
| cc603453 `?nocine` | 305.0 | 299.0 | 302 |

Cine LOD on vs off: with `?nocine` the heap is about 21 MB **higher**. At route end, the cine LOD build does not cost the expected +23.8 MB on Low; if anything it saves about that much (2 vs 2, spread ±6).

## Cast: PASS
- `char.carl_mayhew` is **shown at 1.6 m at play start** (root `character:char.carl_mayhew:11` under Scene) and still at +30 s (o2 escort, leg 1). This holds on all four New Game runs.
- No Delphine root at play start. On 3a883d02 / 9.3.4 she was hidden at 2.9 m.

## New Game: HOLD for the no-extension path
| run | card worst | cutscene worst / frames | play worst | longest single link | link ms total |
|---|---|---|---|---|---|
| 684e35dd Medium noext (reference) | 4.2 s | 4.2 s / 64 | 1.2 s | 38 ms | ~1.4 s |
| **cc603453 Medium noext** | 6.5 s | **38.2 s** / 89 | 4.5 s | **38.1 s** | 149 s |
| 684e35dd High noext (reference) | 8.8 s | 3.5 s / 53 | 3.6 s | 46 ms | ~2.1 s |
| **cc603453 High noext** | 10.1 s | 6.5 s / 81 | **28.8 s** | **28.7 s** | 157 s |
| cc603453 Medium emu | 11.2 s | 25.1 s / 28 | 6.6 s | 24.8 s (shim) | 72 s |
| cc603453 High emu | 23.1 s | 29.0 s / 26 | 12.1 s | 28.5 s (shim) | 138 s |

- In the noext path the long reads sit in `asyncLinks.ts:109 drain → :72 issue → createRenderPipeline → _completeCompile → getProgramParameter`: 66.4 s (Medium cutscene) and 29.2 s (High) in the slow frames.
- On 684e35dd the same path's longest single link was 46 ms.
- Total link time rose about 70× (149 / 157 s against about 2 s).
- Single reads of 28–38 s mean one getProgramParameter waits on either a very heavy program or a backlog of links issued without a status check.
- Material names are unavailable: links are issued with no drawing object. engine's `__T74.links.stats` is now saved at route end from 993c99e2 on.
- Candidates between 684e35dd and cc603453: the nearest-first link queue (353204bf), and the vehicles batch's per-trim materials (about 40 of 327 links per engine).

## Delta on the final head 4f9f6196 (cc603453 + well-cam + M1 cast prebuild + ?prebuild=0)
Method: run.ts `--notime --phases=boot,intro,dialogue`, 1 run per arm. Arms:
- High emu, prebuild on and off;
- Medium emu, prebuild on and off;
- High noext, prebuild on and off.
Plus Low `--heap` ×1. The console notes are characters' staged-build messages, with time since harness start.

| arm | card worst | cutscene worst / frames | play worst | NG → play | Mayhew at 0 / +8 s |
|---|---|---|---|---|---|
| High noext, prebuild | 8.8 s | 24.3 s / 83 | 5.5 s | 157 s | shown 1.6 m / shown |
| High noext, ?prebuild=0 | 7.7 s | 28.3 s / 83 | 8.0 s | 158 s | shown / shown |
| High emu, prebuild | 14.4 s | 31.6 s / 26 | 10.2 s | 223 s | shown / shown |
| High emu, ?prebuild=0 | 10.3 s | 34.0 s / 27 | 15.1 s | 209 s | shown / shown |
| Medium emu, prebuild | 9.5 s | 45.2 s / 31 | 6.4 s | 143 s | shown / shown |
| Medium emu, ?prebuild=0 | 13.1 s | 27.8 s / 43 | 8.4 s | 146 s | shown / shown |

- **Prebuild: no measurable regression.** The no-ext pair is the honest one here: card 8.8 vs 7.7 s and NG → play 157 vs 158 s. The emu pairs split both ways, within single-run noise. Engine's 40 s card hold doesn't reproduce as a prebuild cost.
- **Engine's diagnosis is confirmed in kind.** Every run, prebuild on or off, logs `staged build past 6000 ms; finished in one task` for char.teddy_arce, npc.beat_cop and (in four of six) char.carl_mayhew. High emu also logs `npc.beat_cop: worker assemble failed (no reply in 8000 ms); building on the main thread`. These single long tasks come from characters' fallback, independent of the prebuild switch.
- **The no-ext link stall persists on 4f9f6196:** single links of 24–28 s in the cutscene. The engine link stats: syncLinks 373, **syncMsMax 24209 ms**, queued 479, pending 74. byMaterial: StandardNode 215, ShadowMaterial 68, BasicNode 51, LambertNode 31, PhysicalNode 23, SSS 16, about 50 vehicle per-trim and shared materials. Engine's deferred-compile fix is the remedy.
- **Low heap: 294.4 MB** (cc603453: 281 mean). PASS.

## High 30-min gate soak on 4f9f6196
Same method as the 684e35dd / 9.3.4 soaks (`--notime --gl --soak=30 --snaps=30`).

| | live 3a883d02 | 684e35dd | **4f9f6196** |
|---|---|---|---|
| JS heap slope, min 6 → end | +1.3 MB/min | +17 MB/min | **+1.0 MB/min** |
| heap after GC at 30 min | 734 MB | 1011 MB | **635 MB** |
| SkinNodeMaterial in top owners | no | 363.7 MB | **no** |
| GPU-process RSS | ~2.0 GB | ~4.0 GB | **4.3 → 4.5 GB** |
| 2D textures created (end) / GL bytes (SwiftShader, 4 B/texel) | 152 / 952 MB | – | **394 / 2419 MB** |
| programs created / deleted | 252 / – | 578 / 90 | 738 / 350 |

- **The leak is fixed** (characters 9b216243 is in this head): the slope is below live's, and heap after GC is 635 MB.
- **Cast:** Mayhew is shown at 1.6 m at play start, +30 s and at soak end; teddy too. No other named char root is left at the end. Delphine's body appears only as a Shadow Map draw (`character:char.delphine_moore:13`, a texture first uploaded while drawing her shadow) and is not in the scene at play start or later, so the warm-up instance is disposed. No unclaimed prebuilt body is left after 30 min.
- **The GPU texture step remains on 9.4: 394 vs 152 textures.** By size: 2048² ETC2 sRGB ×29 (618 MB as decoded by SwiftShader), 2048² ETC2-A sRGB ×15 (320 MB), 1024² ASTC4x4 ×66 (350 MB), 512² ×43.
  - 201 of the 394 (1.5 GB) are uploaded outside any draw, so they have no owner by drawing object. The probe now names textures at creation (name, image source, size), from the next runs on.
  - Of those with a drawing owner, the largest are: character shadow maps (Mayhew, Delphine), vegetation shadows (3 × 32 MB), storefront signs 32 MB, exteriors b1107 25 MB, sign blades 22 MB, and the interiors warm-up 21 MB.
- Snapshot owners at 30 min: vehicles heroCache 103 MB (793 buffers), HeadLibrary 70 MB (425 buffers; characters' hotfix said LRU 20 heads), render caches 101 MB.

## Texture step by tier: 9.4 (4f9f6196) vs live (3a883d02)
Method: run.ts `--notime --gl --phases=boot,intro,dialogue`, one run per tier and build, measured at the M1 dialogue (after the arrival warm-up).
- GL counters give textures created and the size/format histogram.
- The compressed GPU-byte estimate uses each format's real size: ETC2 RGB 0.5 B/texel, ETC2-A / ASTC 4×4 1 B, RGBA8 4 B, mips × 1.33. It covers the 25 largest size/format buckets, so it is an estimate.
- Names come from a hook on three's backend.createTexture (name / image source / size). It sees 88 of 156 textures on Low 9.4, so the totals are firmer than the names.

| tier | live: textures / est. GPU MB / GPU-process RSS | 9.4: textures / est. GPU MB / GPU-process RSS | change |
|---|---|---|---|
| **Low** | 74 / 78 / 546 MB | **156 / 177 / 1216 MB** | **×2.1 textures, ×2.3 bytes: FAIL against the 25% rule** |
| Medium | 146 / 223 / 1288 MB | 262 / 514 / 2658 MB | ×1.8 / ×2.3 |
| High | 152 / – / ~2.0 GB | 394 / – / 4.3–4.5 GB | ×2.6 |

What is new on Low (named):
- **Street-furniture and storefront sign atlases as uncompressed 1024² PNG**, 11 × RGBA8 1024² (about 5.6 MB each with mips, about 61 MB on a real GPU since PNG stays uncompressed). They are signs2.png (uploaded **twice**), propsigns.png, papers.png, subwaygraf.png, fascia.png, winsigns.png, neon.png, upperletters.png, lettering.png (1024×512), plus 2 CanvasTexture 1024² (interiors 12-17: the paper and lit card-atlas pages, two distinct textures; my unnamed-texture key merged them, so not a duplicate). Owners by draw: streetFurniture/subway.2.0.propsigns, newsstand.2.0.papers, subway.2.0.subwaygraf, storefronts. On Low these should be KTX2 and/or 512².
- **56 new 512² compressed textures** (35 ASTC 4×4, 21 ETC2), about 19 MB real. They are uploaded outside any draw and their KTX2 objects carry no name, so the owner is unknown.
- **The cast's textures:** Mayhew and teddy each have 3 × 1024² sets (28 MB decoded). Mayhew is newly present, so part of this is legitimate.
- **The warm-up group** draws 5 textures, 23.9 MB decoded.

Medium extras:
- Cast textures are **WebP 2048², uploaded uncompressed**: lead_cast_carl_mayhew _c/_n/_o (3 × ~21 MB with mips), plus **lead_delphine_n.webp 2048², a character who is not in the scene**. That's a 2048² texture that is never seen.
- 2 CompressedTexture 2048² KTX2 and 3 CanvasTexture 2048² (2048², 2048×2128, 2048×512).

Duplicates (same image key uploaded more than once): signs2.png ×2 on Low. CanvasTexture 1024² ×2 and DataTexture 1024×256 ×2 are unnamed: the key is only class + size, so they may be distinct textures (the CanvasTextures are interiors' two card-atlas pages).
