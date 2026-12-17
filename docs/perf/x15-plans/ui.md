# UI (WS9) 15× lever plan (received 2026-12-17 18:33)
Budget: 2%. All work is post-9.4.

1. **Cine grain.**
   - Already off in about 99% of cutscene shots via b20358e9 (HDR direction: .cine-grain/.cine-vig display:none). Exceptions: the 1949 film-in-film shots and ?cinegrade=1.
   - Remaining: static grain by default for film49 shots on phones.
   - Proof: iPhone A/B of screening s3, animated vs static.
   - Kill switch: ?grain=static|0; Settings → Film grain Off.
2. **Per-frame layout and style.**
   - (a) Pause every infinite CSS animation when its element is hidden, the page is hidden, or a menu is up. The minimap ring runs only while its blip is active.
   - (b) A Performance-trace audit: recalcs and forced layouts per second in play, cutscene and pause. Cache any per-frame layout reads on resize.
   - Estimated: RecalcStyle ~60/s → < 5/s, about 0.2–0.4 ms on Low.
   - Proof: HUD/minimap/touch-hint screenshot A/B, plus a recording of the blink and ring animating.
   - Kill switch: ?uianim=all.
3. **Render on demand in menus.**
   - uiHost.staticUi(on) for the full-cover/blur screens (pause hub, map, settings, shops, notebook, saves, loading card). Engine's main.ts hook skips render.
   - Estimated: about 100% of render CPU while those screens are up.
   - Proof: the backdrop is pixel-identical to the held frame.
   - Kill switch: ?staticui=0.
   - Engine owns the hook.

Order: 2a + 3, then 2b, then film49 grain.
