# Sim 15× lever plan (received 2026-12-17 18:33)
Budget: 4% (Low 1.2 ms proxy; today 2.6 ms in-game). All work is post-9.4.

1. **Worker by default.**
   - Main thread 0.42 → 0.025 ms. Total CPU rises about 0.1 ms (pack), so it helps frame time on multi-core but not the total-CPU budget.
   - Proof: the gate's 'worker' check (views within 7.5e-5 m, identical events and parked cars).
   - Kill switch: ?simworker=0.
2. **Zero allocations, cheap sites only.**
   - About 0.05 ms on Low (GC is 1.8% of sim CPU).
   - Proof: determinism hash and gate checks; heap-sampling before/after.
3. **Off-screen tick LOD.**
   - About 5% of sim.
   - Proof: separation/spacing/overlap plus playTurns gate checks.
   - Kill switch: ?simlod=0.
4. **Proposed: Low steps at 20 Hz instead of 30** (views interpolate).
   - About −33% of sim CPU; Low 2.6 → ~1.7 ms (~1.5 ms with levers 2 and 3).
   - Proof: the full gate at SIM_DT 1/20 on 3 seeds, plus a fixed-seed A/B capture.
   - Kill switch: ?simhz=30.

Still short of 1.2 ms on Low by ~0.3 ms. Closing that needs fewer agents on Low or an off-screen aggregate model, which is a density decision for oversight.

## Update 18:46: lever 4 prototype (Low at 20 Hz)
- Node: Low 0.353 → 0.285 ms/frame. That's −19%, not −33%, because the per-frame view writes stay.
- The gate at 20 Hz finds real defects: cars clipping parked cars, ~50% more touching pairs at corners, ram/bystander overlaps over the limit.
- Sim recommends not taking it without fixes; an off-screen density cut on Low is the alternative (oversight decides).
- No ?simhz switch lands until oversight agrees.

## Update 19:23 (3da4e6e2)
- **Lever 2:** ped objects were megamorphic (fields added after spawn, boxing every number read); they now have one hidden class.
  - Node: High 0.72 → 0.40 ms/frame, Low 0.355 → 0.19. Allocation 7.5× lower. Determinism hash unchanged.
- **Low off-screen cut** (SimOptions.offscreenCut, default off): saves only 5% but thins night in-view density (Madison median 30 → 22). Sim recommends not enabling it (docs/perf/offcut_proof.json).
- PERF re-measures the in-game 'sim' section and sim.lastUpdateMs once engine picks it up.
