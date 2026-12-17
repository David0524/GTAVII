# Gameplay 15× lever plan (received 2026-12-17 18:34)
Budget: 2%. All work is post-9.4.

Ownership: "missions+companions+parked" is engine's (MissionRuntime, the companion loop in main.ts, Driving). Gameplay owns src/gameplay.

Step 0: split the 'player+physics+gameplay' bucket (g.timings: combat, police, peds sync, stealth/escort/tells, props/phones), as per-tier medians on a fixed seed-1974 route.

1. **No per-frame allocations.**
   - Sites: perps Map, lastPos, pendingDiscoveries copy, timedPerks splice, position fallback; update*() helpers to audit.
   - Estimated: 0.05–0.2 ms.
   - Proof: heap-delta test (~0 bytes/frame over 600 frames) and a bit-identical golden trace.
   - Kill switch: ?gpreuse=0, if wanted.
2. **Event-driven instead of polling.**
   - ensurePed on spawn/despawn; the menace scan becomes a 5 Hz spatial grid; surface suppression by grid; witness and escort checks per cell.
   - Estimated: 0.1–0.5 ms at High crowds.
   - Proof: an identical golden trace, except menace ≤ 0.2 s later.
   - Kill switch: ?gpevents=0.
3. **Reduced-rate off-screen updates.**
   - Combat AI and escort followers at ¼ rate; distant witnesses at ½.
   - Estimated: 0.2–0.8 ms at High in fights.
   - Proof: golden trace within tolerances (same outcomes and report order, positions ±0.3 m, timings ±0.25 s), 373 headless tests, and a first-hour bot on seed 1974.
   - Kill switch: ?gplod=0 (plus a tuning field).

Golden trace: a seeded headless scenario (crime, witnesses, call box, police, fight, escort) compared in CI.

Order: step 0, then 1, then 2, then 3.
