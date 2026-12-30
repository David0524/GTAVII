# The one empty picture after control (B31): cause, fix, proof

**Cause.** Auto-quality's step "no bloom" rebuilt the post chain seconds into play. Its full-screen passes went through the program queue and were
missing from one frame; the last of them paints the canvas, so the HUD stood over nothing. (Playtest's log named the four passes.)
**Fix** (d2f1a02c7; engine 8c61db540). A full-screen pass never waits: it is linked on the spot. Switching the glow off rebuilds nothing.
**Price.** A rebuild from the settings page or an Ultra step costs one hitch instead. Its length on a graphics card is not measured.

`npx tsx tools/load/emptyFrame.ts --dist=<build> [--starts=8] [--backend=webgpu] [--force]` counts the draws that reach the canvas in every
frame of play (High; nothing is really painted, so it does not judge the picture). `--force` rebuilds the chain and switches the glow in play.

| | fixed, d2f1a02c7 | before, 1f28867a0 |
|---|---|---|
| WebGL2, natural starts | **8 starts, 7040 frames, 0 empty** | 3 starts, 2502 frames, 3 empty (one in each) |
| WebGL2, forced | 1 start, 1603 frames, 0 empty | 1 start, 1235 frames, 4 empty |
| WebGPU, forced | 1 start, 1437 frames, 0 empty | 1 start, 1435 frames, 6 empty |

Suite on d2f1a02c7: 793 tests, 791 pass, 0 fail, 2 known TODO. Not run: natural starts on WebGPU, Ultra.
