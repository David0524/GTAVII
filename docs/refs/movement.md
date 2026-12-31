# Movement references

- [movement-technique.md](movement-technique.md): how it is done best (motion matching, transitions, feet, additive layers, hits, crowds, compression). Principles only.
- [movement-mocap.md](movement-mocap.md): free motion capture, licenses with quoted wording, and which take covers which need.
- [movement-footage.md](movement-footage.md): 14 pieces of street footage, what they show, and numbers with their basis.

1970s film tells us what people did, wore and carried. Timing is taken from it only where the transfer speed was checked. Fine movement comes from motion capture and published gait measurements.

## What we ship so far

| File | Source | License | Changes |
|---|---|---|---|
| `public/characters/moves.bin` | The 100STYLE Dataset, Ian Mason ([record](https://zenodo.org/records/8127870)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), checked on the Zenodo record 2026-12-24 | retargeted, looped, posture and arm swing toned down, feet cleaned |
| same file, `start_*` (first steps) | [ACCAD Open Motion Project](https://accad.osu.edu/research/motion-lab/system-data), The Ohio State University | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | retargeted, trimmed, feet cleaned |
| same file, `stand_*`, and `anims_ambient.bin` (`talk_*`, `listen_*`, `rb_*`) | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), through a [skeleton-only mirror](https://huggingface.co/datasets/codepawl/rocketbox-motions-glb) | MIT | retargeted, stance squared, 15 a second |

The takes used are listed in the file's own header and in `tools/characters/moves.json`. The credit lines are in `src/characters/credits.ts`.
