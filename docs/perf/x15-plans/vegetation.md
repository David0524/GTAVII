# Vegetation 15× lever plan (relayed by oversight 2026-12-17 18:54)
Budget: 5% (Low 1.5 / Medium 5 / High 8 / Ultra 16 ms proxy). Estimates are fragment and caster counts (tools/vegetation/overdraw.ts); PERF measures the ms.

- **Cluster impostors on Low:** shipped in dde70d32.
  - Low fragments 2.48 M → 2.09 M (−16%), ΔE00 0.27.
  - Next step (clusters from LOD1 + 3 m, CLUSTER_K 1.1): estimated −5–8% more.
  - Kill switch: ?vegcluster=0.
- **Proxy shadows:** already on High (casters 467k → 156k) and Medium (239k → 57k).
  - Ultra at LOD0 proxies: 861k → ~300k, softer near-path dappling, ΔE00 ~0.85.
  - Kill switch: ?vegshadow=real.
  - **Oversight: watch the Ultra dappling on the board.**
- **Canopy LOD on Ultra:** 60/150 → 45/110 m.
  - Estimated: −8–12% fragments, ~−25% tris.
  - Kill switches: ?veglodold / ?veglod1=N.
- **Eye-level radii:** shrubs 35 → 25, roots 22 → 15.
  - Estimated: −1–2% on Low.
  - Kill switches: ?novegshrubs / ?novegroots.
