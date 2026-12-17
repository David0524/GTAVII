# High 30-min soak: 684e35dd (gameplay's 11 GB report on eb95f5dc)

Method:
- run.ts High, `--notime --no-trace --phases=boot,intro,dialogue --soak=30 --snaps=30`.
- After the real New Game, it walks a four-waypoint loop around Madison Sq.
- Per minute: RSS by Chromium process, JS heap, the WebGL create/delete counters and live bytes (probe `__perfGL`), and renderer.info.
- At 30 min: a GC'd heap snapshot, attributed with heap.ts `--abpath=. --by-owner`.
- SwiftShader: GPU-process RSS includes SwiftShader's own texture and buffer copies.

| min | JS heap MB | renderer RSS MB | GPU-process RSS MB | Programs created / deleted | Textures created / deleted | GL tex MB (approx) | GL buf MB | geometries |
|---|---|---|---|---|---|---|---|---|
| 0 | 710.2 | 2027 | 3564 | 326 / 85 | 273 / 10 | 2229.9 | 255 | 1002 |
| 3 | 563.7 | 1732 | 4629 | 491 / 87 | 273 / 12 | 2229.8 | 273 | 986 |
| 6 | 703 | 2010 | 3917 | 526 / 87 | 278 / 12 | 2235.5 | 289.6 | 1029 |
| 9 | 743.4 | 2035 | 3948 | 538 / 87 | 285 / 13 | 2241 | 276.5 | 1026 |
| 12 | 770.7 | 2066 | 3976 | 543 / 89 | 288 / 15 | 2245.8 | 280.9 | 1037 |
| 15 | 849.6 | 2222 | 4050 | 547 / 89 | 290 / 15 | 2288.4 | 281.5 | 1037 |
| 18 | 883.5 | 2370 | 4067 | 553 / 90 | 295 / 15 | 2291.6 | 312.8 | 1083 |
| 21 | 952.7 | 2367 | 4092 | 562 / 90 | 297 / 16 | 2297.4 | 327.8 | 1091 |
| 24 | 990.6 | 2495 | 4099 | 570 / 90 | 302 / 16 | 2302.8 | 326.9 | 1101 |
| 27 | 983.2 | 2439 | 4100 | 571 / 90 | 302 / 16 | 2302.8 | 314.5 | 1074 |
| 29 | 1101.7 | 2577 | 4108 | 578 / 90 | 306 / 16 | 2308.1 | 329.7 | 1105 |

- End of run: heap after GC 1010.9 MB; CDP precise {"v8":142,"backing":870.3,"embedder":12.6,"total":1024.9}.
- Cast at play start: {"char.teddy_arce":"shown 0.0 m"}.
- Intro: cutscene capped at 60 s of real time, seeked to end; play after 188 s.

## Findings
1. **A JS heap leak, characters' shared skin material.** The JS heap grows 703 → 1102 MB from min 6 to min 29 (about +17 MB/min). Renderer RSS grows 2010 → 2577 MB, about +25 MB/min. Heap after GC at the end is 1011 MB.
   - The 30-min snapshot charges **363.7 MB in 696 buffers to `SkinNodeMaterial`**. Path: `BufferGeometry.geometry ← RenderObject ← WeakMap(SkinNodeMaterial → RenderObject) ← SkinNodeMaterial.shared ← module scope`.
   - A module-level shared skin material is never disposed, so three r187's RenderObject cache keeps every geometry ever drawn with it, including despawned crowd peds. This is the same mechanism as interiors' cell_stair leak.
   - Next: HeadLibrary 67.8 MB (cached hair `Uint8Array` promises), heroCache 71.0 MB, render caches 134 MB.
2. **Not the link queue.** Programs created 326 → 578 and deleted 85 → 90. The ~250 new programs arrive mostly in the first 3 min (warm-up plus first sight), then slowly at +2/min while streaming, with no runaway. Textures 273 → 306 and GL texture bytes about +80 MB are slow growth, not a leak.
3. **GPU-process RSS** is flat after min 6 (3.9 → 4.1 GB). That is SwiftShader's copy of the textures, about 2.3 GB at High, and it is not growing.
4. **Mayhew is not in the scene at play start.** Only `char.teddy_arce` (the player) is a named `character:char.*` root. Compare with 3a883d02 (next soak) before calling it a regression.
5. **Cutscene first frame:** at the first poll that sees the cutscene screen, the frame is fully black (mean luma 0.0) with no letterbox. 3 s later it renders (luma 13.8). A fade-in from black can't be told apart from a bug in one screenshot; 3a883d02 will show whether it's the same.

## Comparison: 3a883d02 (live 9.3.2), same High soak
| | 3a883d02 | 684e35dd |
|---|---|---|
| JS heap min 6 → 29 | 775 → 841 MB (+3 MB/min) | 703 → 1102 MB (+17 MB/min) |
| heap after GC at 30 min | 734 MB | 1011 MB |
| SkinNodeMaterial-owned buffers | not among the top owners | 363.7 MB |
| renderer RSS min 6 → 29 | 2042 → 2548 MB | 2010 → 2577 MB |
| GPU-process RSS | 1989 → 2003 MB (flat) | 3917 → 4108 MB (flat) |
| GL texture bytes (probe, approx) | 949 MB | 2236 MB |
| programs created / deleted (min 0) | 250 / 40 | 326 / 85 → 578 / 90 |
| named cast at play start | teddy_arce (hidden, 2.9 m), **delphine_moore (hidden, 2.9 m)** | teddy_arce (shown) only |
| cutscene, first poll / 3 s | luma 0.0 / 24.5 | luma 0.0 / 13.8 |

- **The leak is new since 3a883d02.** The SkinNodeMaterial RenderObject retention is absent on live.
- **Black start: present on live too.** Both builds show a fully black frame at the first poll (the duration runs follow).
- **Cast differs.** On live, Delphine Moore is in the scene at play start; on 684e35dd she is not. Sgt. Carl Mayhew (`char.carl_mayhew`) is in neither at play start. He appears in M1's m01_offer cutscene later, which this route doesn't reach, so the Mayhew report isn't confirmed or refuted here.
- **The GPU-process step (2.0 → 4.0 GB, flat) is new**, alongside 2.4× live GL texture bytes. Attribution runs are queued.
