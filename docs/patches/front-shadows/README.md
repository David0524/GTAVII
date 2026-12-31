# The fronts' shadows in shared squares (12-31, on integration 67b6d672a)

Every house brought up to three shadow pieces, each a draw in every shadow map that saw it. Now all houses of a 256 m square share one mesh per kind (`src/world/exteriors/castCells.ts`). `?herocells=0` is the old way, `?herocells=<meters>` another size.

High, WebGL2, draws a frame averaged over 60 frames (M):

| view | fronts' shadows, before -> after | all draws |
|---|---|---|
| over Madison Square, 11:00 / 19:00 | 14.4 -> 4.4 / 25.4 -> 6.5 | 466 -> 448 / 495 -> 485 |
| Fifth and W 31st | 34.5 -> 7.3 / **81.4 -> 10.7** | 461 -> 432 / **521 -> 453** |
| W 34th at the Empire State | 12.8 -> 2.2 / 46.6 -> 6.5 | 417 -> 413 / 492 -> 460 |

- It no longer grows with the number of houses. Shadow pieces in the scene: 719 to 812 before, 49 to 55 now.
- Triangles in the shadow maps: about the same, up to 2,100 more a frame, since a square is drawn whole.
- **Picture** (checked with 96 m squares, not again with 256): at 11:00 0, 579 and 1,316 of 518,400 pixels differ from the old way, two starts of the old way differ by 595 to 2,289. At 19:00 two starts of the old way already differ by up to 30,797 (lamps, windows), so evening proves little.
- **Second version, 12-31:** the loader and the squares look at the distances only when the camera has moved 25 cm, something came or went, or 15 frames have passed. Going through 250 houses each frame was 0.4 to 0.7 ms (M, profiles before and after, standing). While driving most of that comes back.
- **Time of the draws not measured:** two High pages of this build no longer fit into 16 GB side by side. By the usual price of a draw here (about 0.02 ms, E) it is 0.2 to 1.4 ms of the main thread.
- Tests: `tests/castCells.test.ts` (8), and `tests/heroInstall.test.ts` looks for the pieces in their new place, with the same distances checked.
