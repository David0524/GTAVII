/**
 * The city's real light sources as plain data in metres and physical units, for our own renderer (docs/LIGHT_SOURCES.md says what the fields mean and where the numbers come from).
 *   npx tsx tools/gi/lights.mts --name fifth_w23 --box -300,60,-130,40        writes content/lights/<name>.json
 * Positions and sizes are what the game draws: street and park lamps from the map, lit shop windows from the exteriors' sidewalk pools, signs and marquees from tools/gi/glows/*.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildScene, ROOT, type GlowRect } from './scene.mts';
import { placeStreetLights, lampsOf } from '../../src/world/StreetLights';
import { CURB_HEIGHT, heightAt } from '../../src/shared/terrain';
import { planStorefrontSigns, type PlannedSign, type WireIndexLike } from '../../src/world/storefrontText';
import { heroSlots, seatHeroSigns } from '../../src/world/heroSigns';
import type { Arrays } from '../../src/world/exteriors/kit';

/** cd/m² of a glow of strength 1 in the exteriors' lists: a lit shop window, some 500 lux on goods that give back 40% (estimate) */
export const WINDOW_NIT = 65;
/** what stands right under a street lamp's head: 30 lux, the middle of the look critic's 20 to 40 (docs/look/TARGETS.md) */
export const LAMP_LUX = 30;
/** the game's lamp distribution (render/lampLight.ts) over the sphere, in steradians of its nadir intensity: flux = this x candela */
const BEAM = (() => { let s = 0; const n = 4000; for (let i = 0; i < n; i++) { const c = -0.08 + ((i + 0.5) / n) * 1.08, t = Math.min(1, Math.max(0, (c + 0.08) / 0.38)), u = Math.max(c, 0); s += (0.05 + 0.95 * u * u) * t * t * (3 - 2 * t) * (1.08 / n); } return s * 2 * Math.PI; })();
const Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, r = (v: number, d = 3) => +v.toFixed(d), hue = (c: number[]) => { const m = Math.max(...c, 1e-9); return c.map((v) => r(v / m)); };
/** correlated colour temperature of a linear sRGB colour (McCamy), or null when it is a colour and not a white */
export function kelvin(c: number[]): number | null {
  const X = 0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2], G = Y(c), Z = 0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2], t = X + G + Z; if (!(t > 0)) return null; const x = X / t, y = G / t, n = (x - 0.332) / (0.1858 - y), T = 449 * n ** 3 + 3525 * n * n + 6823.3 * n + 5520.33;
  if (!(T > 1600 && T < 12000)) return null; // how far off the black body's line? (its own fit, Kim et al. 2002)
  const k = 1000 / T, bx = T < 4000 ? -0.2661239 * k ** 3 - 0.234358 * k * k + 0.8776956 * k + 0.17991 : -3.0258469 * k ** 3 + 2.1070379 * k * k + 0.2226347 * k + 0.24039, by = T < 2222 ? -1.1063814 * bx ** 3 - 1.3481102 * bx * bx + 2.18555832 * bx - 0.20219683 : T < 4000 ? -0.9549476 * bx ** 3 - 1.37418593 * bx * bx + 2.09137015 * bx - 0.16748867 : 3.081758 * bx ** 3 - 5.8733867 * bx * bx + 3.75112997 * bx - 0.37001483;
  return Math.hypot(bx - x, by - y) < 0.03 ? Math.round(T / 50) * 50 : null;
}
/** lumens of a metre of 15 mm sign tube at 30 mA by hue in degrees: makers' figures in the table of Flagstaff's zoning code, appendix 4 (lumens per foot x 3.28): red, orange, gold, green, turquoise, blue, purple, pink */
const TUBE: [number, number][] = [[0, 128], [30, 151], [50, 177], [120, 689], [175, 558], [225, 361], [275, 295], [330, 259], [360, 128]], TUBE_WHITE = 590;
export function tubeLumens(c: number[]): number {
  const m = Math.max(...c), lo = Math.min(...c), d = m - lo; if (!(d > 0)) return TUBE_WHITE;
  const h = 60 * (m === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : m === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4), i = Math.max(1, TUBE.findIndex(([a]) => a >= h)), [a, p] = TUBE[i - 1], [b, q] = TUBE[i], k = Math.min(1, (d / m) * 2);
  return TUBE_WHITE + (p + ((q - p) * (h - a)) / (b - a) - TUBE_WHITE) * k; // (a pale colour goes over to white tube)
}
/** a plastic sign face lit from behind: within the 40 to 190 cd/m² people liked in the Lighting Research Center's study */
export const PANEL_NIT = 150;
const lin = (hex: number) => [16, 8, 0].map((s) => { const v = ((hex >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** a shop's name board: neon letters or a lit panel; a painted board gives nothing */
export function boardLight(s: PlannedSign) {
  if (!s.mode) return null; const neon = s.mode === 1, c = lin(neon ? s.letters : s.board), tube = 2.6 * 0.55 * s.h * s.text.replace(/\s/g, '').length, lm = neon ? tubeLumens(c) * tube : Math.PI * PANEL_NIT * s.w * s.h * 0.8, base = { id: `b_${s.x.toFixed(1)}_${s.y.toFixed(1)}_${s.z.toFixed(1)}`, kind: (neon ? 'neon_letters' : 'lightbox') as Kind, shape: 'rectangle' as const, text: s.text, position: [r(s.x), r(s.y), r(s.z)], normal: [r(s.ox, 4), 0, r(s.oz, 4)], half_width: [r((s.ax * s.w) / 2), 0, r((s.az * s.w) / 2)], half_height: [0, r(s.h / 2), 0], size: [r(s.w, 2), r(s.h, 2)] };
  return { ...base, ...(neon ? { tube_metres: r(tube, 1) } : {}), luminance_cd_m2: r(lm / (Math.PI * s.w * s.h), 1), lumens: Math.round(lm), rgb: hue(c), kelvin: kelvin(c), game_strength: neon ? 5 : 0.75 };
}
/** the separate pieces of a mesh: middle, size, first corner's colour and normal */
export function pieces(a: Arrays): { at: number[]; size: number[]; rgb: number[]; n: number[] }[] {
  const n = a.position.length / 3, up = Array.from({ length: n }, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, same = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${a.position[i * 3].toFixed(2)},${a.position[i * 3 + 1].toFixed(2)},${a.position[i * 3 + 2].toFixed(2)}`, j = same.get(k); if (j === undefined) same.set(k, i); else up[top(i)] = top(j); }
  for (let t = 0; t < a.index.length; t += 3) { up[top(a.index[t])] = top(a.index[t + 1]); up[top(a.index[t + 1])] = top(a.index[t + 2]); }
  const g = new Map<number, { lo: number[]; hi: number[]; i: number }>(); for (let i = 0; i < n; i++) { const k = top(i), b = g.get(k) ?? { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], i }; for (let e = 0; e < 3; e++) { b.lo[e] = Math.min(b.lo[e], a.position[i * 3 + e]); b.hi[e] = Math.max(b.hi[e], a.position[i * 3 + e]); } g.set(k, b); }
  return [...g.values()].map((b) => ({ at: b.lo.map((v, e) => (v + b.hi[e]) / 2), size: b.lo.map((v, e) => b.hi[e] - v), rgb: [0, 1, 2].map((e) => a.color![b.i * 3 + e]), n: [0, 1, 2].map((e) => a.normal[b.i * 3 + e]) }));
}
export type Kind = 'street_lamp_mercury' | 'street_lamp_sodium' | 'park_globe' | 'shop_window' | 'marquee_underside' | 'floodlit_board' | 'lit_sign' | 'colored_sign' | 'neon_letters' | 'lightbox' | 'window_neon' | 'lamp_globe';
/** when a source is on in the real street: lamps by their photocell from dusk to dawn, a shop's own lights while it is open. Today's game has one switch for all, dusk to dawn, and nothing blinks */
export const onOf = (kind: Kind): 'dusk' | 'shop_hours' => (/^(street_lamp|park_globe|lamp_globe)/.test(kind) ? 'dusk' : 'shop_hours');
export function kindOf(g: GlowRect, window: boolean): Kind { if (window) return 'shop_window'; if (g.n[1] < -0.7) return 'marquee_underside'; if (g.flood) return 'floodlit_board'; return kelvin(g.rgb) === null ? 'colored_sign' : 'lit_sign'; }
export function areaLight(g: GlowRect, window: boolean) {
  const w = 2 * Math.hypot(...g.u), h = 2 * Math.hypot(...g.v), L = Y(g.rgb) * WINDOW_NIT;
  return { id: `${window ? 'w' : 's'}_${g.x.toFixed(1)}_${g.y.toFixed(1)}_${g.z.toFixed(1)}`, kind: kindOf(g, window), shape: 'rectangle' as const, position: [r(g.x), r(g.y), r(g.z)], normal: g.n.map((v) => r(v, 4)), half_width: g.u.map((v) => r(v)), half_height: g.v.map((v) => r(v)), size: [r(w, 2), r(h, 2)], luminance_cd_m2: r(L, 1), lumens: Math.round(Math.PI * L * w * h), rgb: hue(g.rgb), kelvin: kelvin(g.rgb), game_strength: r(Y(g.rgb)) };
}
if (process.argv[1]?.endsWith('lights.mts')) {
  const arg = (k: string, d = '') => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; }, name = arg('name'), B = arg('box').split(',').map(Number) as [number, number, number, number]; if (!name || B.length !== 4 || B.some(Number.isNaN)) throw new Error('needs --name and --box x0,x1,z0,z1');
  const tubes: ReturnType<typeof pieces> = [], globes: ReturnType<typeof pieces> = [];
  const { glows, windows } = await buildScene(B, 1, 1974, (_, k) => { if (k.neon) tubes.push(...pieces(k.neon)); if (k.globe) globes.push(...pieces(k.globe)); }), J = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8')), inB = (x: number, z: number) => x >= B[0] && x <= B[1] && z >= B[2] && z <= B[3], lights: object[] = [];
  const seen = new Set<string>(), spills = new Set<GlowRect>(); glows.forEach((g, i) => { if (g.flood && glows[i + 1] && !glows[i + 1].flood) spills.add(glows[i + 1]); }); // (the bake's own stand-ins for the floodlights' spill)
  for (const l of lampsOf(placeStreetLights(J('streets.json')))) if (inB(l.x, l.z)) {
    const h = l.y - heightAt(l.x, l.z), cd = LAMP_LUX * h * h, na = l.kind === 1;
    lights.push({ id: `l_${l.x.toFixed(1)}_${l.z.toFixed(1)}`, kind: na ? 'street_lamp_sodium' : 'street_lamp_mercury', shape: 'lamp', position: [r(l.x), r(l.y), r(l.z)], arm: [r(l.ax, 4), r(l.az, 4)], height_above_ground: r(h, 2), bowl_diameter: 0.35, candela_down: Math.round(cd), lumens: Math.round(cd * BEAM), rgb: na ? [1, 0.56, 0.2] : hue([0.66, 0.9, 0.84]), kelvin: na ? 2100 : 4000, switches_on: r(l.jitter * 0.35) });
  }
  for (const [x, z] of J('parks.json').lamps as number[][]) if (inB(x, z)) lights.push({ id: `p_${x.toFixed(1)}_${z.toFixed(1)}`, kind: 'park_globe', shape: 'sphere', position: [r(x), r(heightAt(x, z) + CURB_HEIGHT + 3.85), r(z)], diameter: 0.4, lumens: 2850, rgb: [1, 0.72, 0.42], kelvin: 2800 });
  glows.forEach((g, i) => { if (!inB(g.x, g.z) || spills.has(g)) return; const a = areaLight(g, i < windows); while (seen.has(a.id)) a.id += 'b'; seen.add(a.id); lights.push(a); });
  for (const s of seatHeroSigns(planStorefrontSigns(J('interiors/index.json') as WireIndexLike), heroSlots()).signs) if (inB(s.x, s.z)) { const b = boardLight(s); if (b) lights.push(b); }
  for (const t of tubes) if (inB(t.at[0], t.at[2])) { const w = Math.hypot(t.size[0], t.size[2]), h = t.size[1]; if (w < 0.2 || h < 0.1) continue; const len = 3.3 * w, along = [t.n[2], 0, -t.n[0]]; lights.push({ id: `n_${t.at.map((v) => v.toFixed(1)).join('_')}`, kind: 'window_neon', shape: 'rectangle', position: t.at.map((v) => r(v)), normal: t.n.map((v) => r(v, 4)), half_width: along.map((v) => r((v * w) / 2)), half_height: [0, r(h / 2), 0], size: [r(w, 2), r(h, 2)], tube_metres: r(len, 1), luminance_cd_m2: r((tubeLumens(t.rgb) * len) / (Math.PI * w * h), 1), lumens: Math.round(tubeLumens(t.rgb) * len), rgb: hue(t.rgb), kelvin: null }); }
  // single lamp globes; bulbs that stand in the dozens on a marquee are already in its sign's rectangle
  for (const g of globes) { const d = Math.max(...g.size); if (!inB(g.at[0], g.at[2]) || d < 0.18 || d > 0.8 || globes.filter((q) => Math.hypot(q.at[0] - g.at[0], q.at[1] - g.at[1], q.at[2] - g.at[2]) < 2).length > 4 || glows.some((q, i) => i >= windows && Math.hypot(q.x - g.at[0], q.y - g.at[1], q.z - g.at[2]) < 1.5 + Math.hypot(...q.u))) continue; lights.push({ id: `g_${g.at.map((v) => v.toFixed(1)).join('_')}`, kind: 'lamp_globe', shape: 'sphere', position: g.at.map((v) => r(v)), diameter: r(d, 2), lumens: 800, rgb: hue(g.rgb), kelvin: kelvin(g.rgb) }); }
  const count: Record<string, { n: number; lumens: number }> = {}; for (const l of lights as { kind: string; lumens: number }[]) { const c = (count[l.kind] ??= { n: 0, lumens: 0 }); c.n++; c.lumens += l.lumens; }
  const out = path.join(ROOT, 'content/lights', `${name}.json`); fs.mkdirSync(path.dirname(out), { recursive: true });
  const head = { area: name, box_x0_x1_z0_z1: B, units: 'metres; lumens; candela; cd/m2; linear sRGB colour, largest part 1. x east along the cross streets, y up, z along the avenues, as in the game', state: 'a summer evening after dark, everything lit that the game lights', made_from: arg('from', execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim()), window_nit: WINDOW_NIT, lamp_lux_under_head: LAMP_LUX, count };
  fs.writeFileSync(out, `{\n${Object.entries(head).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')},\n"lights": [\n${(lights as { id: string; kind: Kind }[]).map(({ id, kind, ...l }) => JSON.stringify({ id, kind, on: onOf(kind), ...l })).join(',\n')}\n]\n}\n`);
  console.log(`${out}: ${lights.length} lights, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`); console.table(count);
}
