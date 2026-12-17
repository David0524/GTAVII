# Characters 15× lever plan (received 2026-12-17 18:40)
Budget: 18%. All work is post-9.4. Estimates until measured on PERF's baseline.

State today:
- Mid and far peds are already vertex-animation instances (baked atlas; LOD2 ~4k tris, LOD3 ~1.8k). Peds beyond farR are culled.
- Only the near ring is full Characters, updated on the CPU every visible frame.

Step 0: a per-tier crowd profile at the night view: near-ring update, near draws, mid/far draws, setAgents, CPU per ped.

1. **Impostors and distance.**
   - (a) Pull LOD bands in per tier.
   - (b) Octahedral impostor cards beyond ~30–40 m. The atlas counts toward the Low +25% rule.
   - (c) Merge mid/far draws per material bucket.
   - Estimated: −30–50% of crowd draw cost on High/Ultra; less on Low.
   - Kill switches: ?crowdlod=old, ?noimpostor.
2. **Animation LOD.**
   - Half or quarter rate beyond ~8–10 m or off-screen, with interpolation. Foot IK only within ~6 m.
   - Estimated: −40–60% of near-ring CPU (~1–3 ms).
   - Kill switch: ?animlod=0.
   - Risk: foot slide, guarded by probes.
3. **Zero-alloc and pooling.**
   - (a) Scratch vectors in Character.update/footIK.
   - (b) Pool near-ring Characters per template.
   - Measured as long-task count and p99.
   - Kill switch: ?charpool=0.

Textures: d48852fa6 (lazy kits, ~80 MB on High) and 316642040 (head refcount/dispose) are on the post-9.4 delta.

Order: profile, then 3a, then 2, then 1a/1c, then 1b.
