# Vehicles 15× lever plan (received 2026-12-17 18:34)
Budget: 12%. All work is post-9.4, on claude/youthful-newton-py223e. Step 1 of each lever: their own baseline with abshots/x15.

Now: traffic is instanced per model × band (LOD1 near, LOD2 beyond 60/110/160 m), with shared materials; parked uploads cover only the live range (f7b670a47). What's left is up to about 10 draws per model-band (body, fixed, lamps, contact shadow, pool, brake glow, tail glow, 2 casters, open rear).

- **L1, traffic draws 3 → 1 per model-band; ground decals global.**
  - Merge fixed and lamps into the body (per-vertex kind attribute). Contact shadows go in one instanced mesh; pools and glows in one additive mesh.
  - Estimated: −55–65% of traffic+parked draws (e.g. ~150–200 → 60–80 on a 12-model night street).
  - Proof: abshots --parked + abboard, Low and High, day and night.
  - Kill switches: ?vehmerge=0, ?vehdecal=0.
- **L2, parked does no per-frame work while static.**
  - Recompute only when the camera crosses a cell (~4 m), the set changes, or the lamps flip.
  - Estimated: parked CPU near 0 on most frames.
  - Keeps instancing instead of per-chunk merges (one draw per model across chunks).
  - Kill switch: ?parkskip=0.
- **L3, Medium on Standard with fake lacquer** (?vehphys=fake).
  - Link 17 → 8 s and a cheaper fragment shader.
  - Board: Medium A/B at the street-kit and Madison views, day and night.
  - The default flips only if ΔE00 < 1; kill switch ?vehphys=phys.
- **Hero cache:** done in 42d7f70a2 (HERO_KEEP 3/4/8; 4.3–16.9 MB per model). They propose a 64 MB byte cap on High (?herocap=0).
- **Extra:** zero per-frame allocations (setInstances, handoff.filter, lit sets); proof by allocation-timeline A/B.

Order: L2, then L1, then the L3 board.

## Update 19:19
- **a30358b78, L2 parked skip** (?parkskip=0).
  - Self-measured on High, Madison 21:50, parked setInstances ms over 120 frames: off min/median/mean/max 0.5/0.8/1.40/29.2; on 0.0/0.0/0.24/19.9; 113/120 frames skipped.
  - The GPU upload saving isn't in that figure; PERF measures it.
  - Same commit: two cost-neutral HDR-audit shader changes.
- **b1008008a, hero byte cap:** 64 MB on High and Ultra (?herocap=0).

## Update 19:57: L1a (71d772c4c, ?vehmerge=0)
- LOD1 body, trim and lamps in one InstancedMesh per model × band (attributes packed to 15).
- Self-measured on High, Madison 21:50, LOD1 forced: GL draws per frame median 1170 → 1046; visible traffic meshes 193 → 118.
- Caveat from vehicles: the merged shader evaluates all three looks per pixel, so PERF judges it on total CPU and the GPU proxy, not draws alone.
