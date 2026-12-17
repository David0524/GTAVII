# 15x baseline · 6d3aa28f · SwiftShader 640x360

All CPU numbers are CPU ms per frame summed over each thread group (/proc per-thread ticks, 10 ms resolution, over the
measurement window of 8 s). **gpu = the GPU process (SwiftShader rasterizes on the CPU): a proxy for GPU cost, not GPU ms.**
audio = the renderer's audio threads (AudioWorklet + output), a fixed CPU share per second, not per frame; shown as % of one core.

## Per tier and view

| tier | view | frame p50 / p95 ms | total CPU ms/frame | main | workers | comp+raster | gpu (proxy) | audio % core | draws | passes (FB binds) | triangles | heap MB | GC ms / window | GL tex / buf MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ultra | idle | 1683 / 2367 | **1945** | 73 | 79 | 75 | 1634 | 5 | 1306 | 71 | 8.68 M | 921 | 29.8 (42, max 8.8) | 1947 / 171 |
| ultra | day | 4067 / 4716 | **4780** | 310 | 244 | 700 | 3256 | 7 | 2196 | 76 | 20.30 M | 1047 | 160.6 (205, max 16.7) | 2213 / 226 |
| ultra | dusk | 4467 / 4633 | **8100** | 227 | 303 | 300 | 5327 | 47 | 2439 | 76 | 22.19 M | 1114 | 124.7 (225, max 22.5) | 2266 / 243 |
| ultra | night | 4283 / 4367 | **4795** | 90 | 200 | 125 | 3048 | 42 | 2499 | 76 | 22.36 M | 1106 | 48.3 (187, max 3.5) | 2265 / 260 |
| ultra | crowd | 3033 / 3483 | **3622** | 114 | 10 | 60 | 2504 | 39 | 2401 | 76 | 17.53 M | 1296 | 77.8 (152, max 12.2) | 2674 / 410 |
| ultra | drive | 2883 / 3783 | **3600** | 100 | 18 | 120 | 2196 | 52 | 3491 | 76 | 18.61 M | 944 | 78.7 (167, max 21.3) | 2699 / 382 |
| high | idle | 833 / 3883 | **1722** | 200 | 64 | 291 | 1080 | 6 | 682 | 56 | 7.52 M | 659 | 90.1 (113, max 8.7) | 1609 / 110 |
| high | day | 1967 / 2100 | **3057** | 98 | 303 | 322 | 1672 | 38 | 1105 | 59 | 9.62 M | 743 | 158.9 (272, max 30.6) | 1808 / 143 |
| high | dusk | 2167 / 6300 | **3013** | 85 | 295 | 253 | 1640 | 42 | 1276 | 59 | 10.93 M | 785 | 117.4 (167, max 15.7) | 1840 / 170 |
| high | night | 2100 / 2150 | **2495** | 37 | 3 | 40 | 1710 | 40 | 1277 | 59 | 10.95 M | 830 | 46 (113, max 14.7) | 1836 / 191 |
| high | crowd | 1417 / 2350 | **2108** | 75 | – | 89 | 1370 | 47 | 993 | 59 | 8.21 M | 918 | 82.3 (79, max 10.2) | 2107 / 250 |
| high | drive | 1600 / 1983 | **2403** | 109 | 83 | 133 | 1364 | 50 | 1800 | 59 | 8.86 M | 1205 | 111.9 (144, max 23.5) | 2157 / 271 |
| high | diner | 1483 / 1850 | **2080** | 99 | 48 | 124 | 1143 | 55 | 1820 | 59 | 4.52 M | 883 | 100.7 (147, max 36.1) | 2184 / 283 |
| medium | idle | 833 / 3500 | **1917** | 149 | 324 | 549 | 752 | 13 | 715 | 33 | 4.88 M | 688 | 521.4 (520, max 15.6) | 927 / 102 |
| medium | day | 1200 / 5066 | **2880** | 80 | 68 | 287 | 1842 | 38 | 835 | 33 | 5.90 M | 668 | 170 (214, max 13.1) | 981 / 147 |
| medium | dusk | 1217 / 1550 | **1594** | 46 | 16 | 50 | 1060 | 39 | 998 | 33 | 6.50 M | 556 | 30.9 (91, max 3.6) | 985 / 164 |
| medium | night | 1183 / 1550 | **1581** | 40 | 33 | 70 | 1037 | 37 | 980 | 33 | 6.50 M | 561 | 53.5 (121, max 6) | 981 / 174 |
| medium | crowd | 933 / 9366 | **1645** | 71 | 53 | 80 | 1056 | 41 | 892 | 33 | 5.35 M | 775 | 100.3 (185, max 10.3) | 1078 / 186 |
| medium | drive | 1100 / 4250 | **2786** | 151 | 164 | 251 | 1569 | 48 | 1061 | 33 | 5.20 M | 742 | 484.8 (213, max 36) | 1086 / 202 |
| medium | diner | 633 / 3850 | **1510** | 51 | 58 | 69 | 885 | 55 | 864 | 32 | 3.70 M | 708 | 118.6 (236, max 10.5) | 1131 / 226 |
| low | idle | 350 / 417 | **442** | 23 | 5 | 34 | 285 | 29 | 329 | 5 | 1.89 M | 585 | 67 (173, max 9.2) | 166 / 76 |
| low | day | 350 / 367 | **423** | 18 | 1 | 20 | 283 | 32 | 346 | 5 | 1.90 M | 277 | 35.2 (146, max 2.3) | 166 / 99 |
| low | dusk | 350 / 367 | **432** | 20 | 4 | 24 | 280 | 33 | 439 | 5 | 1.94 M | 228 | 87.4 (256, max 11) | 170 / 121 |
| low | night | 350 / 383 | **440** | 18 | 3 | 19 | 289 | 34 | 444 | 5 | 1.96 M | 221 | 52.4 (161, max 4.8) | 166 / 121 |
| low | crowd | 283 / 350 | **342** | 19 | 3 | 12 | 227 | 32 | 401 | 5 | 1.77 M | 398 | 89.6 (93, max 18.8) | 186 / 115 |
| low | drive | 283 / 350 | **383** | 25 | 4 | 20 | 237 | 37 | 420 | 5 | 1.92 M | 445 | 90.1 (86, max 25.4) | 197 / 129 |
| low | diner | 267 / 283 | **352** | 19 | 4 | 12 | 227 | 36 | 379 | 5 | 1.81 M | 486 | 35.4 (76, max 4.5) | 197 / 169 |

## Per tier: idle, boot, memory

| tier | idle CPU % of one core (all processes) | first playable s | boot MB / requests | CDP heap after GC MB | RSS MB by process |
|---|---|---|---|---|---|
| ultra | 118 | 117.6 | 134.0 / 665 | – | – |
| high | 145 | 65.7 | 130.8 / 642 | 868.2 | {"browser":124,"zygote":84,"gpu-process":3522,"utility":261,"renderer":2161} |
| medium | 222 | 44.0 | 92.6 / 642 | 703.5 | {"browser":111,"zygote":85,"gpu-process":2194,"utility":262,"renderer":1924} |
| low | 145 | 31.2 | 28.6 / 467 | 302.9 | {"browser":110,"zygote":85,"gpu-process":717,"utility":251,"renderer":998} |

Download (dist, raw, no source maps): **394 MB**; ktx2 226.7, bin 44.2, webp 36.7, jpg 36.0, js 20.0, glb 15.0, json 5.5, m4a 3.4 MB.

## Engine bench (?bench cases at the day view): saving = baseline p50 - case p50, frame interval ms

| case | ultra | high | medium | low |
|---|---|---|---|---|
| baseline | 3533 | 1817 | 967 | 317 |
| post stack off | 833 (24%) | 467 (26%) | 67 (7%) | 0 (0%) |
| DOM overlays hidden | 1083 (31%) | 450 (25%) | 100 (10%) | 0 (0%) |
| gpu timing reads off | – | 483 (27%) | 67 (7%) | -17 (-5%) |
| dpr 1.0 | – | 517 (28%) | 116 (12%) | -83 (-26%) |
| dpr 2.0 | – | 483 (27%) | 50 (5%) | -67 (-21%) |
| no props | – | 583 (32%) | 33 (3%) | 0 (0%) |
| no near buildings | – | – | 100 (10%) | 33 (11%) |
| no ground | – | – | 167 (17%) | 33 (11%) |
| no far shells (lod1) | – | – | 50 (5%) | 17 (5%) |
| no skyline | – | – | -0 (-0%) | 0 (0%) |
| no street lights | – | – | – | 83 (26%) |
| no lamp field (shader) | – | – | – | 17 (5%) |
| no lamp spots | – | – | – | 0 (0%) |
| no trees + park dressing | – | – | – | 17 (5%) |
| no street furniture | – | – | – | 0 (0%) |
| no crowd | – | – | – | 50 (16%) |
| no parked cars | – | – | – | 0 (0%) |
| no traffic | – | – | – | 17 (5%) |
| sim paused | – | – | – | 0 (0%) |
| baseline again | – | – | – | 0 (0%) |

## Boot variants vs the same tier (night view, the steady one: measured after day and dusk): saving in total CPU ms/frame and in the GPU proxy

| variant | ultra | high | medium | low |
|---|---|---|---|---|
| shadows0 | 591 (12%) · gpu 614 · p50 4283→2683 | 547 (22%) · gpu 659 · p50 2100→1267 | 600 (38%) · gpu 381 · p50 1183→817 | 1 (0%) · gpu 0 · p50 350→350 |
| post0 | -745 (-16%) · gpu 138 · p50 4283→4216 | -2343 (-94%) · gpu -1048 · p50 2100→2417 | 34 (2%) · gpu -14 · p50 1183→1200 | -16 (-4%) · gpu 13 · p50 350→367 |
| sound0 | -795 (-17%) · gpu -1496 · p50 4283→5033 | -2103 (-84%) · gpu -1808 · p50 2100→2933 | 292 (18%) · gpu -131 · p50 1183→1200 | 92 (21%) · gpu -20 · p50 350→333 |
| sim0 | 1303 (27%) · gpu 535 · p50 4283→1833 | 1645 (66%) · gpu 1058 · p50 2100→750 | 851 (54%) · gpu 490 · p50 1183→667 | 181 (41%) · gpu 84 · p50 350→233 |
| pbr0 | -678 (-14%) · gpu -140 · p50 4283→5283 | -1953 (-78%) · gpu -1088 · p50 2100→2267 | 104 (7%) · gpu 21 · p50 1183→1200 | 50 (11%) · gpu 14 · p50 350→317 |
| props0 | -183 (-4%) · gpu -73 · p50 4283→4983 | -1657 (-66%) · gpu -556 · p50 2100→2767 | 92 (6%) · gpu 17 · p50 1183→1200 | 8 (2%) · gpu 3 · p50 350→367 |
| heroes0 | -220 (-5%) · gpu -280 · p50 4283→4767 | -1769 (-71%) · gpu -1150 · p50 2100→2300 | 118 (7%) · gpu 43 · p50 1183→1150 | 21 (5%) · gpu 9 · p50 350→350 |
| lampspots0 | -695 (-14%) · gpu -345 · p50 4283→5067 | -1693 (-68%) · gpu -932 · p50 2100→2100 | 72 (5%) · gpu 16 · p50 1183→1200 | 29 (7%) · gpu 6 · p50 350→333 |

## Game loop sections (FrameProfile, ms per frame, day view)

| section | ultra | high | medium | low |
|---|---|---|---|---|
| input+ui | 0.88 | 0.90 | 0.85 | 0.79 |
| atmosphere+env | 0.68 | 2.07 | 0.43 | 0.24 |
| player+physics+gameplay | 2.88 | 0.48 | 0.47 | 0.38 |
| world streaming | 0.06 | 0.42 | 0.38 | 0.20 |
| sim | 7.42 | 5.28 | 6.25 | 2.57 |
| traffic: car lights | 0.10 | 0.10 | 0.02 | 0.07 |
| traffic | 0.78 | 0.93 | 1.40 | 0.38 |
| interiors | 0.44 | 0.63 | 0.67 | 0.38 |
| missions+companions+parked | 0.92 | 1.22 | 1.05 | 0.59 |
| combat bodies+fx+crowd | 7.42 | 4.10 | 6.80 | 1.03 |
| audio | 9.04 | 10.60 | 7.77 | 1.71 |
| render submit | 291.38 | 81.85 | 253.67 | 10.79 |
