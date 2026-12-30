# What the coming branches add before first control

2026-12-24. Each branch was built as it stands and played from an empty cache to first control on Ultra (WebGL2, 100 Mbit, one run each). Counted: files no
engine version has had. *As is*: what it downloads today. *With first files*: textures in a folder of `FIRST` (tools/load/first.ts) send their small levels
first and the rest behind the game. *Net*: after taking off what the same file weighs on claude/loading-74 now. MB on the wire.

**Room left: about none.** claude/loading-74 stands at 24.0 to 24.8 MB on Ultra; the goal is 25. Added together the branches bring about **+10 MB net** (+12.7 with the crowd's new kits).

| owner | what | as is | with first files | net | what can wait, or shrink |
|---|---|---|---|---|---|
| streets | ground and covers, 54 files | 12.5 | 1.8 | +1.8 | `loadLayers` (render/MaterialLibrary.ts) in place of their own array code: without it all 12.5 are waited for |
| characters | leads' new clothes (Teddy's khaki: its normal map alone is 1.9) and two people's | 3.0 | 3.0 | +3.0 | the 2048 normal map behind the 1024 one, and Mayhew's shirt 512 first: about -1.8. Agreed, in the build step now; to be seen in a close-up |
| characters | **new since the measurement (c999b06e1):** the crowd's list names 31 kits and loads all their shapes at start | 5.2 | 4.5 | about +2.6 | per person, or after control: only what the first street wears. Asked for |
| characters, faces | face_shapes.bin | 1.4 | 1.4 | +1.4 | 1.0 once the build lays it out in byte planes (automatic after the merge, tools/load/planes.ts) |
| characters, hair | hair_groom.png | 0.8 | 0.8 | +0.8 | KTX2 like the other hair, or after control |
| crowd | people of the new pool, 29 of 379 files | 1.0 | 1.0 | +1.0 | the nearest 8 before control, the rest behind: about -0.7. The whole pool is 24 MB and must stay behind the game |
| light | sky pictures, 6 | 0.4 | 0.4 | +0.4 | the hour the game opens at, the others after: about -0.3 |
| exteriors | new signs and wall ads | 2.3 | 0.7 | +0.4 | nothing to do: covered by first files. The districts bring code, no textures of their own |
| vehicles | rust.jpg | 0.4 | 0.4 | +0.4 | KTX2 and a first file, or after control |
| characters | heads, hair, motion, the rest | | | +0.3 | |
| streets, light | lists of furniture, parks | 0.2 | 0.2 | +0.1 | |
| everyone | code | | | +0.1 to 0.2 a branch | a district's own code only near it |
| interiors 2 | baked room light, 13 MB in three rooms | 0 | 0 | 0 | not asked for before control in this run. Keep it so |
| vegetation | leaves and bark | 0.7 | 0.2 | 0 | covered by first files |

Already in the 24.8 and able to wait:

| owner | what | MB |
|---|---|---|
| interiors | four props' models, cash register first: rooms nobody is in yet | 0.9 |
| characters | anims_ambient.bin (sitting, leaning, smoking): asked for by the crowd's worker during the card | 0.9 |
| characters | clothes asked for at the menu: two women's suits (0.8), Nick's suit, Delphine's suit and dress, Teddy's sport coat (1.1), if nobody in the first street wears them | up to 1.9 |

(Without the crowd's 31 kits, which must not come at start.) What is on the way can give back about 4.4 (1.8 khaki and shirt, 0.35 faces, 0.8 hair, 0.7 crowd, 0.3 sky, 0.4 rust), what is already there up to 3.7:
24.8 + 10.1 - 4.4 - 3.7 = **about 26.8 MB, still 1.8 over**. So nothing on these lists is optional, new weight needs its own place behind the game, and
another 2 MB must be found; the largest single files left are body.bin (2.3), the physics (1.0) and the main script (1.0).

What was not measured: the branches together (they do not merge without work), motion captured walks beyond what characters-74 has (+0.1), and any district not pushed yet.
