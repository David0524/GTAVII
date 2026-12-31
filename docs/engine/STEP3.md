# Step 3: panes, paint and chrome mirror the real street. State on December 31, 2026

**Why first:** in the look critic's test 6, glass with nothing believable in it gave us away in six of six pieces, and paint that mirrors nothing in six.

**How it works** (`src/render/own/mirrors.ts`, arithmetic in `mirrorMap.ts`, shader in `mirrorWgsl.ts`)
1. Points stand every 40 m along the middle of the streets. The six nearest within 110 m are kept.
2. Each point is drawn as six small pictures of 288 x 288, one every eight frames and none above 30 km/h, in the scene pass's own format, so no material is compiled again. Without people, cars and rain. Shadow maps stand still meanwhile; the next cascade stands in for the nearest one, which holds only what the player sees.
3. A pass folds them by each camera's own matrix into a square of 512 x 512 (0.35 degrees a texel), with three softer levels. All in one flat texture.
4. Rays measure how far the open street reaches on four sides. So a pane shows what stands across from **it**, not from the point.
5. The two nearest points are blended, each only by as much as it beats the third. New points fade in over 0.8 s. Everything is taken again when the light has changed (sun by 1.5 degrees, street lamps by a fifth, clouds by a quarter).

**What a material calls:** `streetMirror(direction, position, softness 0..3)`: radiance in the scene's units, and how valid it is (0 on Low, on WebGL2 and before the first capture). Exteriors 1 plugs it into the panes for good; what stands in `nodes.ts` now is my trial.

| Condition | State |
|---|---|
| Picture | first pair (`lead_1500`): lost, 2 of 3 helpers and the critic against it: "like blue panels", all panes alike; the idea liked. Since then mirrored colors keep 45% of their color, panes 60% and paint 50% of the strength. Second pair: `second_1500`, not judged yet |
| Memory | 21 MB, and the small target the pictures are drawn into (not counted yet) |
| Main thread | 7 to 29 ms for one small picture on this processor, none in the frames between, none when nothing has to be taken |
| Frame time | not measured |
| Pops | not checked |
| Textures | one more a material. Car paint has room for it only without the shop light; there it must replace the painted panorama |

**Cars** take it in the baked light's node, each surface by its own roughness; the painted panorama steps back by as much. A hubcap shows the houses.

**Open:** the roof line of the houses across in the large panes; shop glass; the box at a crossing reaches 100 m and more, so corner panes are the least exact; far cascades' shadows in the small pictures; Ultra (its occlusion pass is worked out for the player's screen).

Way back: without `?mirrors=1` nothing of it exists. Live: `__T74.mirrors.enabled = false`.
