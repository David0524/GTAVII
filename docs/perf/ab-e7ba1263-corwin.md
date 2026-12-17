# A/B: vehicles e7ba1263 + da019982 on a5b2c0c8 (Corwin hitch, Low)

Method: tools/perf/run.ts, Low, seed 1974, `--walkup=door --carpref=sedan --no-trace`, full route; runs interleaved
on one container (e7-1, a5-1, e7-2, a5-2), 2026-12-17. B = a5b2c0c8 + e7ba1263d + da0199826 (local merge 44c80fb4),
A = a5b2c0c8. Hitch = loop-CPU frame > 3x the phase median. Memory = CDP Runtime.getHeapUsage total (V8 + backing +
embedder) after two forced GCs at route end. SwiftShader: relative numbers only.

| run | corwin loop CPU p50 / worst ms | worst x | frames > 3x | max LoAF ms | rAF worst ms | CDP live after GC MB |
|---|---|---|---|---|---|---|
| e7-low-1 | 24.1 / 158.1 | 6.6 | 3 | 163 | 433 | 483.8 |
| e7-low-2 | 17.0 / 137.5 | 8.1 | 4 | 148 | 367 | 374.0 |
| a5-low-1 | 20.7 / 338.2 | 16.3 | 6 | 340 | 583 | 441.4 |
| a5-low-2 | 19.3 / 253.8 | 13.2 | 3 | 258 | 483 | 367.9 |

- Corwin: worst frame 338/254 -> 158/138 ms (about -50%), worst x 16.3/13.2 -> 6.6/8.1. Improved; still above the 3x
  hitch line (other phases: drive and crowd unchanged within noise).
- Memory: paired deltas +42.4 and +6.1 MB (mean +24). The same metric spread 67 MB between two a5b2c0c8 runs
  (357.9 / 425.1, heapdiff doc), so two pairs cannot resolve a 10 MB rule. Resolving it needs a heap-snapshot diff
  by owner (vehicles classes only), which is far less noisy than the total.
Per-run tables: runs/ab-e7/.

## Heap owner diff (oversight rule: ≤ 10 MB in vehicles classes)
Method: run.ts Low `--heap --walkup=door --carpref=sedan`, snapshot after forced GC, heap.ts `--abpath=. --by-owner`. B = a5b2c0c8 + e7ba1263d + da0199826 (hd-e7-1/2) vs A = a5b2c0c8 (hd-a5b2-1/2). All four snapshots were parsed by the same heap.ts.

| MB | e7 #1 | e7 #2 | a5 #1 | a5 #2 | Δ mean |
|---|---|---|---|---|---|
| vehicles heroCache | 123.2 | 76.9 | 61.5 | 75.7 | **+31.5** |
| vehicles cache$3 | 22.2 | 23.1 | 18.3 | 19.4 | +3.8 |
| vehicles idle / holds / READY / Vehicle | 12.1 | 8.0 | 11.2 | 9.2 | −0.2 |
| **vehicles total** | **157.5** | **108.0** | **91.0** | **104.3** | **+35.1** |
| CDP precise total | 500.6 | 453.7 | 357.9 | 425.1 | +85.7 |

**FAIL on this base: +35 MB in vehicles classes.** Nearly all of it is heroCache: run 1 holds 896 hero buffers against about 450. ShadowWarmer (55–64 MB) and CompressedTexture (12.6 MB) are also in these snapshots, but they are base (a5b2c0c8) costs that 6d3aa28f already removed.

a5b2c0c8 has no hero LRU (d575ea822). Next: the same pair on 6d3aa28f + e7 + da (+ the parked-promotion commits, flag off), against hd-6d3a-1/2.

Corwin worst-frame attribution (hd-e7 CPU profiles, frames > 3× median; frame-to-profile alignment is approximate): of a 123–131 ms frame, render (PostFX.render ← renderObject) is 73–77 ms, and vehicles traffic.ts:304 `setInstances` → :315 `draw` → :351 is 32–42 ms. The ~200 ms frames fall mostly in native/GL time, with no src/ function over 40 ms.

## Heap owner diff on 6d3aa28f (with the hero LRU): PASS
B is 6d3aa28f + e7ba1263d + da0199826 + 15070a6b8 + 94a270cbf (parked promotion, flag off; local f189d6e3), runs hd-pp-1/2. A is 6d3aa28f (hd-6d3a-1/2). Method as above.

| MB | B #1 | B #2 | A #1 | A #2 | Δ mean |
|---|---|---|---|---|---|
| heroCache | 20.3 | 20.6 | 45.2 | 21.5 | −12.9 |
| cache$3 | 22.8 | 29.5 | 21.2 | 17.1 | +7.0 |
| idle / holds / READY / Vehicle | 4.9 | 7.7 | 11.2 | 9.9 | −4.3 |
| **vehicles total** | **48.0** | **57.8** | **77.6** | **48.5** | **−10.2** |
| CDP precise total | 316.9 | 318.5 | 351.6 | 256.9 | +13.5 (A spread 95 MB) |

With d575ea822's LRU in the base, e7ba1263d + da0199826 cost nothing in vehicles classes (−10 MB, within noise). cache$3 is +7 MB.
