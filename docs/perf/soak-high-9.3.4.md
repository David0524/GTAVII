# 9.3.4 (3a883d02 + docs/hotfix/9.3.4-on-3a883d02.patch, tree 64b0c8c4): High soak vs live 3a883d02, PASS

Method:
- run.ts High, `--notime --gl --phases=boot,intro,dialogue --soak=30 --snaps=30`.
- Build: f863ad36's patch, `git am` onto 3a883d02 (local ea523d31). Tree 64b0c8c4039836e4d2584787c397b8de99726624, matching oversight's.
- The run takes the real New Game path (no ?time, without KHR_parallel_shader_compile), then 30 min of the Madison Sq. walk loop.
- Live is the 3a883d02 soak of the same method (run without the CPU trace). Intro split: tools/perf/p0split.ts.

| criterion | live 3a883d02 | 9.3.4 | |
|---|---|---|---|
| JS heap slope, min 6 → end (least squares) | +1.3 MB/min | +1.3 MB/min | PASS |
| heap after GC at 30 min | 734 MB | 693 MB | PASS |
| 2D textures created, end / GL texture bytes | 152 / 952 MB | 145 / 947 MB | PASS (no new textures) |
| programs created, end | 252 | 234 | – |
| GPU-process RSS min 6 → end | 1989 → 2003 MB | 1981 → 1989 MB | flat, same |
| cast at play start | teddy_arce, delphine_moore (hidden, 2.9 m) | teddy_arce, delphine_moore (hidden, 2.9 m, `character:char.delphine_moore:13`) | PASS |
| card worst frame | — (one intro: 58.7 s frame, 50 links / 47.0 s in it) | **6.2 s** (2 links / 69 ms) | PASS |
| cutscene | 214 intro frames with 120.9 s of links | **49 frames, worst 3.7 s**, 551 ms of links | PASS |
| longest single link | 12–16 s | 54 ms | |
| New Game → play | 342–368 s | 176 s | |

Notes:
- **Mayhew is absent at play start, +8 s and +30 s on 9.3.4.** By +8 s the mission is already at o2 (the escort, leg 1). Live's soak predates the 30 s check, but the cast at play start is identical. Characters' f4d06feb fixes his starved spawn; it is in 9.4, not in 9.3.4.
- **The utility process grew 1.4 → 2.3 GB in this run only.** This run recorded a CPU trace (the trace buffer lives in the tracing service) and the live soak did not. It is a harness artifact, not the game.
- **Black start:** the luma poll first answered 42 s after the cutscene screen, already lit. On SwiftShader each screenshot waits for frames, so the poll cannot resolve a sub-second black. The 49 cutscene frames (worst 3.7 s) show it animates.
- Profile of the card's slow frames (9 frames > 3× median): render 2.2 s, vehicles getAsset → gen/body.ts generate 1.2 s, TSL node build 1.1 s.
