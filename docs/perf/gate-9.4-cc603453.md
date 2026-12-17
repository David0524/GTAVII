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
