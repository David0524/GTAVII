# Merging weather and baked light

Tried 2026-12-23: `claude/baked-light-74` at c4b9dffa into `claude/weather-74` at fe88c55c. Two files conflict; it then type-checks,
builds, starts, and was shot dry and wet (`shots/weather/baked_light_trial.jpg`, `?look=hdr&sun=1.5&daylook=1&adapt=2`).

**`src/render/GroundMaterial.ts`**: only the imports. Keep all of them, from both sides. The shading merges by itself, as agreed: baked
light's dry colours and `unlessBaked(...)` on the occlusion stay; wetness multiplies those colours and adds no diffuse light.

**`src/render/PostFX.ts`**: the glow's input. Keep weather's line, which leaves the scene's alpha out (it is the wet mask), then baked
light's `daylook` line:

    let glowIn: any = vec4(min(vec4(color).rgb, vec3(3.0)), 1);
    if (DAYLOOK) { glowIn = glowIn.mul(this.scenePass.getTextureNode('depth').r.lessThan(0.9999999).select(float(1), float(0))); if (this.base.halation === 0) withHalation = false; }

## Clouds and the baked bounce (added later)
- `atmosphere.cloudCover` is written each frame in main.ts after `atmosphere.update()`; on baked lighting's branch the field exists, so the cast there can go.
- Add before `gi.update(renderer)`: `if (gi) gi.sunShade = blockShade.value;` (`blockShade` from `src/render/cloudShade.ts`, an ~8 s average, 0 to 0.8). The volume is remixed for every 2 % of change.
- Weather sets `fog.near` and `fog.far` after `atmosphere.update()`; the fog's colour stays Atmosphere's.
- Neither input has been seen in a picture of the two branches together.
