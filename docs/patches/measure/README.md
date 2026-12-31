# F8 twice: the two-minute measurement (12-31, on integration 0b5de1484)

For whoever tries the game on a gaming PC: press F8, press it again within six seconds, touch nothing, send back `tenderloin-measurement-<time>.json` from the downloads. F8 again leads back to the game.

**It answers what no test here can** (see "What only a real graphics card can settle" in `docs/perf/BUDGET_15X.md`): pixels or shapes (half and two thirds of the pixels each way), what each part of the city costs, what the full-screen passes and the shadow maps cost.

- Four views: W 23rd and Madison Square, 13:00 and 22:30. At each 11 trials and 5 untouched pictures, at least 162 s in all.
- In the file: card, setting, size; a row per step with the time between pictures, our own code's time, the card's time per pass, draws and triangles; `savings` against the untouched pictures before and after; `capped: true` if the screen's fixed rate hides everything; `notReady` for views where something never arrived.
- **It uses the setting the game stands on.** For the 15x question: High, 1920x1080 or more.
- It does not touch saves: it starts anew with a free camera and no player. What was not saved before F8 is lost, and the question says so.

**Seen working:** one whole run on Low, WebGL2, software, from F8 to the file and back (`example-low-software.json`; made before the fix below, its first view was still loading, so don't read anything into its numbers). After that run it learned to wait until nothing is outstanding for 2 s. On WebGPU High the card's times per pass do arrive (checked alone, 60 s).
**Not seen:** a whole run with the fix (tests only), one on WebGPU, one on a real card, the desktop shell's own download folder. A pad has no key for it.

Tests: `tests/measure.test.ts` (7).
