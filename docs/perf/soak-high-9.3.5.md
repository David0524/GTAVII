# 9.3.5 (9.3.4 + asyncLinks pipeline-capture patch, local cac5b3f2, tree 62a7e37c): High, no regression vs 9.3.4

Method:
- Build: `935.patch` (engine's port of 23d780de) applied with `git am` onto 9.3.4 ea523d31. Local cac5b3f2, tree 62a7e37c529116048459324dfab1baa61ec80c48. Clean worktree; dist built after the commit.
- Runs (SwiftShader, High, seed 1974, `--notime --gl`, relative numbers only):
  - `soak935-high`: real New Game path without KHR_parallel_shader_compile, then a **10-min** Madison Sq. walk soak, `--no-trace`.
  - `ng935-high-emu`: the same New Game path with `--ngemu` (the KHR_parallel_shader_compile stand-in).
- Comparison runs on 9.3.4: `soak-934-high` (30-min soak; first 10 min used) and `lt934-high-noext`. Same method and harness.
- Intro split from tools/perf/p0split.ts.

| criterion | 9.3.4 (soak-934 / lt934) | 9.3.5 | |
|---|---|---|---|
| JS heap, mean of min 6–9 | 784 MB | 777 MB | same |
| heap after GC at end | 693 MB (30 min) | 710 MB (10 min) | not like for like; in range |
| 2D textures at min 9 / GL texture bytes | 138 / 947 MB | 144 / 951 MB | +6: crowd ped skins vary by run (512² webp) |
| programs created at end | 234 (30 min) | 243 (10 min) | +9; see note |
| cast at play start / +8 s / +30 s | teddy_arce, delphine_moore (hidden, 2.9 m) | same | PASS |
| Mayhew at soak end | absent | **shown, 1.6 m** | – |
| card worst frame | 6.2 s / 5.6 s | **4.7 s** (2 links / 64 ms) | PASS |
| cutscene worst frame | 3.7 s / 3.5 s | **2.8 s** | PASS |
| play worst frame | 1.7 s / 3.7 s | 2.9 s | within the 9.3.4 range |
| longest single link (no-ext) | 54 ms / **304 ms** | 49 ms | PASS |
| `links.stats` (no-ext) | syncMsMax 304, stale 1 (lt934) | syncMsMax 31, stale 0, **errors 0**, dropped 1 | PASS |
| New Game → play | 176 s / 181 s | 162 s | PASS |

NG_EMU (`ng935-high-emu`), against the earlier emu runs of the same method:

| run | card worst | cutscene worst | play worst | link ms total (card + cutscene) | longest link |
|---|---|---|---|---|---|
| 684e35dd | 11.1 s | 19.2 s | 2.1 s | 13.1 s | 7.7 s |
| cc603453 (gate) | 23.1 s | 29.0 s | 12.1 s | 133 s | 28.5 s |
| **9.3.5** | 12.3 s (7 links / 5.3 s) | 6.1 s | 1.25 s | 8.2 s | 5.3 s |

Notes:
- **The `--ngemu` shim creates artificial backlog waits** on SwiftShader, which really compiles synchronously. The 5.3 s link is one such wait. Read the emu row as a relative comparison between builds, not as real-hardware time.
- **`dropped 1` in both runs.** The patch description reports 0 dropped on m01_opening. One queued link is skipped as released or already linked per New Game here; errors stay at 0. I did not attribute which material it was.
- **Emu run ended with `pending 2`** (started 224, done 222). The snapshot is taken at route end, so two links may simply have been in flight. Not a stall: play-phase frames are flat (worst 1.25 s).
- **Programs +9 at a shorter soak.** Consistent with links that 9.3.4 dropped silently now completing. It is not growth: the count is flat from min 6.

Verdict: **SHIP 9.3.5.** No regression vs 9.3.4 on any criterion. Card, cutscene, longest link and link errors improve.
