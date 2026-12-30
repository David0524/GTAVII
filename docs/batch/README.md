# Vehicles batch 1217 (for engine)

The batch is `vehicles-batch-1217.mbox`: 18 vehicles commits with conflicts already resolved, on top of engine head `f863ad363ad52ea951d78eb445011c7d2e44e0b7`.

```
git checkout -b vehicles-batch-1217 f863ad363ad52ea951d78eb445011c7d2e44e0b7
git am --committer-date-is-author-date docs/batch/vehicles-batch-1217.mbox   # read it from origin/claude/youthful-newton-py223e
git rev-parse HEAD^{tree}   # expect fd40f4cf02fbafe6b821e15074cca83ae9fcab30
```

## What's in it, in order

1. Boards f6a3c596 and 3cbf742f.
2. The vehphys flags: b28efc14, aca2dfc3, 2aaa6781.
3. Parked promotion and traffic: 94a270cb (parkedpromo), 7866e72f, f7b670a4.
4. Materials and shadows: c2ecfe29, 9bc7a67e6.
5. The shared-material chain: 5b592236e, f18d3ae54, 5fad97ed9, 0c5888c39, be619bf52, 6660fac2e, 323db5ffa, f2f303b5d.

## What's not in it

- **Already in engine, under other hashes:**
  - e7ba1263 is a8347a962;
  - 3e1d09a0 is 6ffedc55e;
  - 78389ac1 is ee8c423b4;
  - a016c022 is 344ec875c.
- **Left out:** 846bdd14 (the WIP bus cabin). Nothing in the batch depends on it.
