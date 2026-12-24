# P0: sprinting can freeze the game for good (12-24)

Found and fixed by mission play 2 in bea1dcaa. Confirmed here by reading and simulating the live build's code.

- **Where:** `learn()` in src/gameplay/player/skills.ts, called every frame while the player sprints (src/gameplay/index.ts).
- **Builds with it:** live 3a883d02, 9.3.4 (ea523d31), 9.3.5 (cac5b3f2), 6037f1df, a368d8d9, and on 12-24 the engine, integration and 15X branches.
- **Why:** the loop subtracts `step * c` from the remaining xp. Rounding can leave 5e-324, the smallest number there is. When the cost `c` is 2 or more (skill level about 25 and up), `xp / c` rounds to 0: nothing changes any more and `while (xp > 0)` never ends. The page hangs without an error.
- **How often (simulation of that function alone, `node tools/perf/learnHang.mjs`):** within 30 minutes of sprinting in total, 29 of 60 players at 30 fps (median 10 min), 17 of 60 at 60 fps (median 15 min), 0 of 60 at 144 fps. Starting levels were random between 10 and 90, frame times vary by 10%.
- **Not shown:** that the frozen game the user once reported was this one.
- **Fix:** bea1dcaa's hunk in that file. PERF checks every head for it before the 9.4 gate.
