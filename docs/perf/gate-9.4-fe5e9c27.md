# 9.4 gate on fe5e9c27

Build provenance: fresh worktree at fe5e9c27, tree 52e7c149, clean; dist built 19:45:33 (after the 19:22 commit). From 917bcd85 on, every result records its dist build time, HEAD and tree in meta.build.

## 1. Low textures vs live: FAIL (+25% rule)
Method: run.ts Low `--notime --gl --phases=boot,intro,dialogue`, at M1 dialogue. The GPU-byte estimate is per format (ETC2 0.5, ASTC/ETC2-A 1, RGBA8 4 B/texel, mips × 1.33) over the 25 largest size/format buckets.

| build | textures | est. GPU MB | GPU-process RSS |
|---|---|---|---|
| live 3a883d02 | 74 | 78 | 546 MB |
| 4f9f6196 | 156 | 177 | 1216 MB |
| **fe5e9c27** | **154** | **138 (+77%)** | **862 MB** |

The limit is about 97 MB. The exteriors sign atlases are gone from the list, and the interiors atlases are named and capped. What's left over live:
- **56 × 512² KTX2** (34 ASTC, 22 ETC2): about 16 MB real.
  - They are allocated without passing through three's backend.createTexture hook, and outside any draw, so the owner is still unknown.
  - Engine's KTX2 naming (a7dbbcf8) does not reach them.
- **RGBA8 1024²** (uncompressed on the GPU): lead_teddy_o/_c WebP, plus interiors.cardAtlas.paper/lit, about 21 MB real.
- **Cast KTX2 1024²**: Mayhew head c/o/n, teddy shirtsleeves c/n/r, hair short04: about 9–11 MB.
- 12 × 512² KTX2 in other formats (37840/37497): about 4 MB; 2 × 1024×768 RGBA: about 6 MB.

Cheapest ways back under +25% (about −41 MB needed):
- name and size-cap the 56 unnamed 512² KTX2;
- lead_teddy WebP → KTX2 (or 512 on Low);
- card-atlas pages 512 on Low.
