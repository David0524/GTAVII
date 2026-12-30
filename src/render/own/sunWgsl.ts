/** The shader text of sunSoft.ts, apart so that tools/engine/sunCheck.mts can measure edges with the very same */
export const SUN_WIDE = 0.00925, /** half the widest edge, m at right angles to the rays: a caster 216 m off */ SUN_MOST = 1;
export const SUN_SOFT = `
fn sunSoft(t: texture_depth_2d, s: sampler_comparison, at: vec3f, size: f32, span: vec2f, facing: f32, turn: f32, wide: f32, tile: vec2f) -> f32 {
  if (wide > 0.0 && tile.y < at.z) { return 0.0; } // everything round here lies nearer to the sun: in shadow, whatever the width
  let texel = 1.0 / size; let most = ${SUN_MOST.toFixed(1)} * wide / span.x;
  // a surface at a slant to the rays lies nearer to the sun a little aside: that is itself, not a caster
  let lean = sqrt(max(1.0 - facing * facing, 0.0)) / clamp(facing, 0.05, 1.0);
  var far = 0.0;
  if (wide > 0.0 && (at.z - tile.x) * span.y > 6.0 + 1.5 * lean * span.x * texel) { for (var i = 0; i < 14; i++) { // only where something farther off is about
    let ring = select(select(0.0, 0.5, i > 0), 1.1, i > 5); let a = select(1.2566371 * f32(i), 0.7853982 * f32(i) + 0.3, i > 5);
    let q = at.xy + vec2f(cos(a), sin(a)) * ring * most; let c = clamp(vec2i(q * size), vec2i(0), vec2i(i32(size) - 1));
    let off = (at.z - textureLoad(t, c, 0)) * span.y; // m to what is there
    if (off > 6.0 + 1.5 * lean * (ring * ${SUN_MOST.toFixed(1)} + span.x * texel)) { far = max(far, off); }
  } }
  let half = min(far * ${(SUN_WIDE / 2).toFixed(6)} * wide / span.x, most);
  let two = half > 1.2 * texel; // narrower than that, the map itself is no finer
  let beyond = at.z - 0.5 * far / span.y;
  var all = 0.0; var there = 0.0;
  for (var i = 0; i < 5; i++) { // three's own five taps
    let a = 2.3999632 * f32(i) + turn; let q = at.xy + vec2f(cos(a), sin(a)) * sqrt((f32(i) + 0.5) / 5.0) * texel;
    all += textureSampleCompareLevel(t, s, q, at.z); if (two) { there += textureSampleCompareLevel(t, s, q, beyond); }
  }
  if (!two) { return all * 0.2; }
  var lit = 0.0;
  for (var i = 0; i < 24; i++) { let a = 2.3999632 * f32(i) + 0.4; lit += textureSampleCompareLevel(t, s, at.xy + vec2f(cos(a), sin(a)) * sqrt((f32(i) + 0.5) / 24.0) * half, beyond); }
  return lit / 24.0 * (1.0 - clamp((there - all) * 0.2, 0.0, 1.0));
}`;

/** texels a tile is wide */
export const SUN_TILE = 16;
/** nearest and farthest depth in tile `i` */
export const SUN_TILE_OWN = `
fn sunTile(t: texture_depth_2d, i: u32, tiles: u32) -> vec2f {
  let o = vec2i(i32(i % tiles), i32(i / tiles)) * ${SUN_TILE}; var m = vec2f(1.0, 0.0);
  for (var y = 0; y < ${SUN_TILE}; y++) { for (var x = 0; x < ${SUN_TILE}; x++) { let d = textureLoad(t, o + vec2i(x, y), 0); m = vec2f(min(m.x, d), max(m.y, d)); } }
  return m;
}`;
/** how many tiles round its own a point has to know: the widest edge's search, and the taps' own texel */
export const sunTileReach = (size: number, across: number) => Math.min(4, Math.ceil(((1.1 * SUN_MOST * size) / across + 2) / SUN_TILE));
