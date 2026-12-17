# Audio 15× lever plan (received 2026-12-17 18:38)
Budget: 5% (Low 1.5 ms ≈ 9% of a core). All work is post-9.4.

Measured offline (render time ÷ audio time):
- Low: quiet 0.20, rush hour 0.38. High: quiet 0.23, rush hour 0.52.
- Muting every voice changes nothing: the whole graph computes regardless of audibility.

1. **Suspend when silent** (pause, menu, loading, hidden tab, or 2 s under −70 dB; 30 ms fade-in).
   - Saving: 100% whenever it applies; 0 in normal play.
   - Proof: A/B clip, 0 clicks over 50 cycles, gun/horn latency unchanged.
   - Kill switch: setSuspendWhenSilent(false).
2. **Inaudible-node culling** (under −60 dB for more than 1 s) **plus bed and emitter rate LOD.**
   - Estimated: −30–50% of the floor from culling; −10–20% of the rest from LOD.
   - A per-node cost table comes first.
   - Proof: LUFS within ±0.3 dB, district-edge A/B clip, click detector.
   - Kill switches: setCulling(false), setBedLod(1).
3. **Larger processing blocks** (renderSizeHint 256, or 512 on Low).
   - Estimated: −10–30%. Adds 2.7–8 ms of latency.
   - Proof: gun-check, footstep sync, duck attack.
   - Kill switch: the renderSize preset field.

Combined estimate for Low rush hour: 0.38 → ~0.15–0.20, still over budget.
- Further Low proposals: 1 full engine instead of 2, 16 voices instead of 24, a mono late reverb. Each needs its own A/B.

Order: per-node table, then 2, then 1, then 3.
