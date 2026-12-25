# Loading: where it stopped (25 Dec 2026)

The game moves to Unreal Engine (docs/UNREAL.md on claude/awesome-keller-i9tmmu); the browser build is frozen at integration c96fa64fc. Work on
browser loading ended there. All times below: a machine without a graphics card, WebGL2; "no draw": draw calls switched off, click on New game to play.

## What the player should get, in any engine
- Never a still or black screen for more than 3 s while loading: something moves, and the card comes up **in one step with the black**, not after it.
- The card's sound is heard from its first moment and has no holes. A key works after 10 s of waiting; a key pressed too early does nothing
  and never skips a scene. A tap never skips a whole scene.
- The opening starts only when the street its camera sees is complete. After a jump of more than 40 m: black or the card until the new place is complete.
- What the player waits for is built first: the lead, then the scene's people, then everything else. Whatever can start at the menu starts there.
- A surface that is still loading is grey or coarse, never black.
Tests that say the same: tests/nearStreet, jumpCover, rehearse, skipHold, keptWarm.

## Last results
| | before | after |
|---|---|---|
| Lead first, warm-up people built once (feaf801ff, 0a1032e40): High, no draw | 41.8 / 35.6 / 39.3 s | 28.5 / 36.3 / 30.1 s |
| the same after 10 s at the menu | 20.1 / 26.7 / 28.7 s | 20.1 / 21.9 / 21.8 s |
| the same on Low | 12.3 / 11.5 s | 11.5 / 11.1 s |
| Nine triangles for nine people (warm-triangles-on-1bd24e750.patch): High, no draw | 66.3 / 79.8 s | 57.4 / 63.4 s |
| Card in the click, canvas hidden behind it (card-in-the-click-on-ui-587e0e6cc.patch and src/main.ts): longest stand, High | 3.8 s | 1.5 s, one run |
- Integration 044040817: start 20.7 MB on Low (limit 22), 32.0 on High (limit 25, missed); textures at most 617 MB on High (limit 700).
- Its new look took 67.7 s, no draw; 18.7 s of a profile were `gl.getParameter` in the light volume's upload. Fixed in c96fa64fc by baked light; not measured there.
- The card's sound (audio's version on UI 587e0e6cc): Low and High 0 holes, heard from 0.0 s.

## Not proven, not finished
- WebGPU: neither the card's sound nor the triangles were run on it. Two runs called WebGPU had fallen back to WebGL2 and do not count.
- Card in the click: whether the hidden canvas is needed beside it (the comparison was stopped), and Low.
- Passers-by's small first clothes (a71c5e60a): never looked at in the game. Its commit message says 6.6 to 1.7 MB; right is about 6.4 to 1.5.
- Triangles and the card patch were not merged by characters and UI. The crowd branch stood at the 700 MB texture limit (dbb4769f0).
- Tried and dropped: rounding garments' numbers (points moved up to 34 mm); drawing less often behind the card (longer stand, no time won).
