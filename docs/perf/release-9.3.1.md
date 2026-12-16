# 9.3.1 targeted gate: d1afd3c7 (vs 9.3 head 09932958)

Method: `npm run perf:run -- --quality={low,medium,high}` on a `perf:build` of d1afd3c7, using headless Chromium with SwiftShader WebGL2, `?seed=1974&time=12:30&autoq=0&adaptive=0&hud=0`, and the fixed route (tools/perf/run.ts). SwiftShader absolute times are meaningless, so read the relative cost, the links, the draws and the heap. The baseline runs are 09932958 on each tier. Compare tables come from `tools/perf/compare.ts`.

## Verdict

| ask | Low | Medium | High | verdict |
|---|---|---|---|---|
| car-enter shader links (target 0) | **0** | 5 / 155 ms (was 60 / 26.4 s) | 4 / 82 ms (was 53 / 32.2 s) | PASS on Low; near-pass on Medium/High (no capped provider marks) |
| card length (New game → ui:cutscene) | 68 s | 317 s | 421 s | Low ok; Medium/High still long in SwiftShader |
| Low arrival slices | 204 classes / 24 slices (not n=1) | – | – | PASS |
| Low in-play heap peak (target 400 MB; baseline) | 251–385 MB, crowd 407.5 MB | – | – | 1 phase over (churn) |
| live after forced GC | 271.8 MB | 801.5 MB | 986.4 MB | within allowance |
| opening regression | worst 99 ms, 0 links after cutscene | worst 730 ms, 0 frames > 2 s | **3538 ms frame** (render submit, 10.2 s after cutscene) + 548–1096 ms frames; 97 ms links | High FAIL |
| play regression (held-pass trickle) | none seen (no warm marks after cutscene) | **dialogue p95 39.6 → 286, walk 40.7 → 370, crowd 49.5 → 322 ms** | **dialogue p95 73.6 → 421, walk 140 → 460, crowd 73.9 → 376 ms** | FAIL |

## Cause of the Medium/High play regression

warm-arrival is held ("held at slice 18 / 16: waiting for the veil (idle slices after 5 s)"), and its idle slices keep drawing the warm group in play. Draw calls per second in dialogue:

- High: `537 10643 537 10643 537 10643 537 10643 893 10699 537`
- Medium: `495 493 493 10599 491 10597 491 491 491 491 10597 491 10607 490`

That's about 10k extra draws on alternate seconds. The p50 CPU rises 2–4× in every play phase, and the hitch count goes from 0 to 5–8 per phase. Owner: engine (src/render/warmup.ts, held-pass idle slices, d1afd3c7).

## Low gate (check.ts)

Fails on walk worst× 5.2 (one 144 ms frame from the vehicles prepare make/build, on foot) and on car-enter (4 hitches, worst 860 ms). Neither comes from the warm framework.

## Full compare (09932958 → d1afd3c7)

Columns: worst, worst×p50, p95, hitches, long tasks, links, link ms, GC ms, heap peak MB, draws p50.

### High
| phase | worst | ×p50 | p95 | hitches | LT | links | link ms | GC | heap | draws |
|---|---|---|---|---|---|---|---|---|---|---|
| dialogue | 109.7 → 423.7 | 2.3 → 6.5 | 73.6 → 421 | 0 → 5 | 12 → 21 | 0 → 0 | 0 | 9.8 → 19.3 | 724.8 → 1018.9 | 537 → 893 |
| walk | 142.2 → 476.4 | 2.9 → 7.2 | 140.4 → 460.3 | 0 → 5 | 14 → 18 | 1 → 1 | 4.7 → 3.2 | 10.8 → 12.3 | 744.7 → 1057.5 | 588 → 1020 |
| diner | 1239.5 → 1245.5 | 23 → 17 | 154.3 → 1080.8 | 1 → 6 | 13 → 25 | 7 → 5 | 915.5 → 569.6 | 26.2 → 41.5 | 858.3 → 1067.2 | 495 → 507 |
| corwin | 722.2 → 826 | 13.5 → 8.7 | 159.1 → 657.3 | 1 → 6 | 20 → 24 | 0 → 1 | 0 → 9 | 31.3 → 70.8 | 878.4 → 1129.6 | 486 → 521 |
| car-enter | 32960 → 3250 | 223.8 → 18 | 32960 → 3250 | 2 → 2 | 17 → 16 | 53 → 4 | 32169 → 82.1 | 50 → 71.8 | 875.2 → 1245.2 | 618 → 691 |
| drive | 203.5 → 714.7 | 3.4 → 6.8 | 108.1 → 581.9 | 1 → 6 | 21 → 25 | 0 → 2 | 0 → 13.9 | 17.3 → 41.3 | 712 → 1295.5 | 611 → 727 |
| crowd | 76.4 → 379 | 1.4 → 5.2 | 73.9 → 376.3 | 0 → 5 | 16 → 19 | 0 → 0 | 0 | 3.1 → 15.1 | 726.7 → 1112.8 | 622 → 709 |

### Medium
| phase | worst | ×p50 | p95 | hitches | LT | links | link ms | GC | heap | draws |
|---|---|---|---|---|---|---|---|---|---|---|
| dialogue | 46.8 → 299.2 | 1.6 → 5.4 | 39.6 → 286.4 | 0 → 7 | 1 → 18 | 0 → 0 | 0 | 3.5 → 47.7 | 482.2 → 814.3 | 500 → 493 |
| walk | 59.6 → 413.7 | 2.1 → 7.4 | 40.7 → 370.5 | 0 → 6 | 3 → 23 | 1 → 3 | 2.4 → 32.3 | 3.1 → 17.9 | 518.3 → 782.5 | 530 → 581 |
| diner | 325.1 → 452.8 | 8.9 → 7.6 | 127.3 → 414.5 | 3 → 8 | 7 → 17 | 5 → 7 | 168.8 → 165 | 7.6 → 36.7 | 619.7 → 813.4 | 516 → 505 |
| corwin | 386.8 → 979.9 | 10.5 → 13.7 | 151.9 → 356.8 | 3 → 6 | 11 → 21 | 0 → 1 | 0 → 4.6 | 34.3 → 39.1 | 731.9 → 880.3 | 461 → 472 |
| car-enter | 26156 → 1545 | 401.8 → 6.4 | 2717.7 → 1330.1 | 2 → 2 | 15 → 16 | 60 → 5 | 26378 → 155.2 | 27 → 29.5 | 731.3 → 966.4 | 564 → 563 |
| drive | 87.2 → 462.2 | 2 → 6.4 | 70.6 → 348.8 | 0 → 7 | 13 → 28 | 0 → 0 | 0 | 21.1 → 32.4 | 706.8 → 972.3 | 629 → 554 |
| crowd | 65.6 → 363 | 1.7 → 6.7 | 49.5 → 322.4 | 0 → 5 | 6 → 15 | 0 → 0 | 0 | 4 → 11.2 | 721.4 → 933.8 | 581 → 567 |
