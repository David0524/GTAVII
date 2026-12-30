# The walk on High: KIT ec4861d42 against c96fa64fc (12-30)

Real-time walk round Madison Square at 1.5 m/s, High, draws dropped: main thread only. Four stretches of 20 s by day, then the same four at night (streets already seen).
`pair.ts --pace=1.5 --walksec=20`, one build at a time on a fresh page (two High pages walking together run a 16 GB machine out of memory, as timing found), order A B B A A B,
three walks a build. Software rendering: compares builds, says nothing about real frame times.

| | c96fa64fc day | KIT day | c96fa64fc night | KIT night |
|---|---|---|---|---|
| frames | 1214 | 1206 | 1244 | 1255 |
| typical, ms | 47 | 50 | 47 | 45 |
| 99th percentile, ms | 185 | 159 | 169 | 182 |
| over 100 ms | 90 | 83 | 81 | 76 |
| over 150 ms | 29 | 17 | 13 | 24 |
| longest of each walk, ms | 211 / 261 / 333 | 258 / 235 / 212 | 183 / 485 / 206 | 288 / 238 / 258 |

**KIT adds no stalls that show here.** Differences between two walks of the same build are larger than between the builds. This would not show a change smaller than that spread.
The stalls that exist are in both builds, in the same places: every stretch but the third has frames over 100 ms, and they come back at night in streets already seen, so first sight is not the only cause.
What does the work in those frames is not attributed yet.
