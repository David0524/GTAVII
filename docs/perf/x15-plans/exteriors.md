# Exteriors 15× lever plan (received 2026-12-17 18:33)
Budget: 8% of the 1/15 target. All work is post-9.4. Each lever comes as its own commit, with an abshots/abboard A/B (mean ΔE00 < 1) and 5-frame min/median/max.

Context (exteriors' probe, wu_facade, High 21:50: 1349 draws, 10.06 M tris): exteriors_props is already 12 draws / 60k tris. The five heroes inside engine's 'world' owner have about 20–30 material groups each, so about 100–150 draws including shadow casters.

1. **Hero HLOD past ~150 m.**
   - What: a merged LOD2 chunk per material across the far heroes, about 6–8 draws for the whole set instead of about 25 per hero. The far chunk casts no shadows.
   - Estimated saving: about 60–100 draws, and 15–25% of hero CPU in long views. Near views gain nothing.
   - Kill switch: `?herohlod=0`.
   - Proof: the flatiron_worth and prow_plaza far boards.
   - Split: exteriors writes buildHeroHLOD; engine swaps it in by distance in ExteriorHeroes.
2. **Static street kit merged per 64 m chunk** (buildPlacedProps).
   - Estimated saving: about 20–30 draws on street views.
   - Kill switch: `?propchunks=0`.
   - Needs engine's yes (streetFurniture is engine's).
3. **KTX2 atlases per tier** (b490613f; needs engine's loader line).
   - Estimated: about 48 → 3.1 MB on Low, about 12 MB on High. Memory and upload, not frame ms.
   - Kill switch: delete the .json sidecars (falls back to PNG).
   - PERF measures it.

Order: 3, then 1, then 2.

## Correction from exteriors (19:48)
Their wu_facade baseline (1349 draws / 10.06 M tris), the loop and the spike/5-frame tables came from a stale dist (built 09:49), not c40e6139. They are valid only for that build. The HLOD array counts (16 draws / 24.6k vs 112 / 183k) are rig-independent. Rig fixed in 029062d9; re-measure pending.
