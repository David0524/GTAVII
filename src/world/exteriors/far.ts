/**
 * The front seen from far off (past ~250 m): a wall quad per face with its windows drawn in the shader ('farwall'), a shop band, the cornice as
 * one box, the lot-line walls with their painted signs, the roof. Some twenty triangles a building in place of LOD2's thousand and more, one
 * material for every area, so a mile of avenue costs what one house does up close. Landmarks keep their outline (Met Life's tower its crown and
 * clocks). A front with its own builder (BuildingSpec.build) is made from its `faces` and `roofH`.
 *
 * uv: x in window bays, y in storeys (whole numbers = cell edges); y < 0 = no windows, y ≥ 1000 = shop band. x carries a per-face offset of 64s,
 * so no two faces light the same windows. Vertex colour = the wall's real reflectance.
 */
import { buildHeroBuilding, frameFor, lotWall, shopEdges, type BuildingSpec, type FaceSpec } from './facade';
import { Kit, type Arrays, type MatKey } from './kit';
import { EXT_MATS } from './materials';
import { MEAN } from './heroMerge';
import { gothicCrown } from './newYorkLife';
import { campanileTop, earclip, loggiaAndClock, massWalls } from './mass';

type V3 = [number, number, number];
const F: MatKey = 'farwall';

/** what a material looks like from afar: its clean mean, its tints, and the soot every wall carries */
function tone(m: MatKey, tint: BuildingSpec['tint'], soot = 0.76): V3 {
  const d = EXT_MATS[m] ?? EXT_MATS.limestone_smooth, a = MEAN[m] ?? (d.color as V3 | undefined) ?? MEAN.limestone_smooth, t = tint?.[m] ?? [1, 1, 1];
  return [0, 1, 2].map((c) => Math.min(0.7, a[c] * (d.tint?.[c] ?? 1) * t[c] * soot)) as V3;
}

export function buildFar(spec: BuildingSpec, oy0: number): Partial<Record<MatKey, Arrays>> {
  const k = new Kit(), oy = oy0 + (spec.base ?? 0) + (spec.lift ?? 0); let face = 1 + ((spec.gameId ?? 0) % 7);
  const quad = (c: V3, L: number, y0: number, y1: number, d: number, bays: number, m: number, v0: number, v1: number) => {
    const bw = (L - 2 * m) / Math.max(1, bays), off = 64 * face; k.col = c; k.grime = 1; k.uvMap = (s, y) => [off + (s - m) / bw, v0 + ((y - y0) / (y1 - y0)) * (v1 - v0)]; k.wall(F, 0, L, y0, y1, d); k.uvMap = null; };
  const blank = () => { k.uvMap = () => [0, -5]; };
  const flat = (pts: [number, number][], y: number, c: V3) => { for (const t of earclip(pts)) { const q = t.map((i) => [pts[i][0], y, pts[i][1]] as V3), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; k.farRoof(up ? q : [q[0], q[2], q[1]], c); } };
  if (spec.build && (spec.distant || spec.ownFar)) return buildHeroBuilding(spec, oy0, { lod: 2, night: true, part: 'distant' }).kit.finish(); // (its faces are only its foot)
  if (spec.keepFar) return buildHeroBuilding(spec, oy0, { night: true, lod: 2 }).kit.finish();
  if (spec.lot) return {}; // (the fire site is low walls and weeds: its own LOD2 is as light)
  if (spec.mass) {
    for (const m of spec.mass.masses) {
      if (m.kind === 'gothicCrown') { k.f = { ox: 0, oy, oz: 0, tx: 1, tz: 0, nx: 0, nz: 1 }; gothicCrown(k, m.ring, Math.max(...spec.mass.masses.filter((q) => q !== m).map((q) => q.h)), m.h, 2); continue; }
      const st = m.storey ?? spec.mass.storey, bay = m.bay ?? spec.mass.bay, c: V3 = m.kind === 'curtain' ? [0.05, 0.042, 0.035] : tone(spec.mass.wall ?? 'limestone_smooth', spec.tint);
      for (const w of massWalls(spec.mass.masses, m)) { const { fr, L } = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy); k.f = fr; face++; const mg = Math.min(1.1, L * 0.08); quad(c, L, w.from < 1 ? -3 : w.from - 0.3, m.h + 0.5, 0, Math.round((L - 2 * mg) / bay), mg, (w.from < 1 ? -3 : w.from - 0.3) / st + 400, (m.h + 0.5) / st + 400);
        if (m.kind === 'campanile' && L > 15) { k.resetState(); loggiaAndClock(k, L, m.h, 2); } }
      flat(m.ring, oy + m.h, [0.06, 0.06, 0.058]); if (m.kind === 'campanile') campanileTop(k, m.ring, m.h, oy, 2);
    }
    return k.finish();
  }
  const fl = spec.floors, shop = fl[0]?.kind === 'shop' && !spec.build, top = spec.build ? spec.roofH : fl.reduce((a, f) => a + f.h, 0), yc = spec.build ? top : top + spec.cornice.h, y1 = shop ? fl[0].h : 0;
  const upper = shop ? fl.slice(1) : fl, wall = upper[Math.floor(upper.length / 2)]?.mat ?? 'brick', c = spec.build ? tone('limestone_smooth', spec.tint) : tone(wall, spec.tint), low = shop && upper[0]?.mat && upper[0].mat !== wall ? upper.findIndex((f) => f.mat === wall) : 0;
  const strip = (f: FaceSpec, L: number, a: number, b: number, n: number, col: V3) => { const paired = upper.some((q) => q.kind === 'paired') && !spec.build, m = Math.min(f.margin ?? 0.8, L * 0.1), bays = Math.max(1, Math.round((L - 2 * m) / (f.bay ?? 3.6))) * (paired ? 2 : 1); face++; quad(col, L, a, b, 0, bays, m, 400, 400 + n); };
  for (const f of spec.faces) {
    const { fr, L } = frameFor(f, oy); k.f = fr; if (L < 0.05) continue;
    if (f.kind === 'party') { blank(); k.col = tone('brick_soot', spec.tint); k.wall(F, 0, L, (f.from ?? 0) - 0.3, spec.roofH, 0); k.uvMap = null; continue; }
    if (shop) { const e = f.kind === 'street' ? shopEdges(f, L).length - 1 : 1; face++; quad(tone('shopfront', spec.tint, 0.7), L, -0.5, fl[0].h, 0, e, 0.3, 1000 - 0.5 / fl[0].h, 1001); }
    if (spec.build) strip(f, L, -0.5, top, Math.max(1, Math.round(top / 4)), c);
    else if (low > 0) { const h = upper.slice(0, low).reduce((a, q) => a + q.h, 0); strip(f, L, y1, y1 + h, low, tone(upper[0].mat!, spec.tint)); strip(f, L, y1 + h, top, upper.length - low, c); }
    else strip(f, L, y1, top, upper.length, c);
    if (!spec.build && spec.cornice.h > 0) { blank(); const cm = spec.crown === 'bracket' ? tone('paint', spec.tint, 0.85) : c; k.col = cm; k.wall(F, 0, L, top, yc, 0.05); k.box(F, 0, L, top + spec.cornice.h * 0.6, yc, 0, Math.max(0.1, spec.cornice.proj), ['back'], 1, 0.6); k.uvMap = null; }
    if (spec.mansard) { blank(); const i = spec.mansard.inset; k.col = tone('slate', spec.tint); k.strip(F, [[0, yc, 0], [L, yc, 0]], [[f.hipA ? i : 0, yc + spec.mansard.h, -i], [f.hipB ? L - i : L, yc + spec.mansard.h, -i]]); k.uvMap = null; }
  }
  if (spec.roof) flat([...spec.roof], oy + yc, [0.06, 0.06, 0.058]);
  // lot-line walls: bare brick, and the painted signs people steer by
  const signs = new Kit();
  (spec.lots ?? []).forEach((w, n) => { const { fr, L } = frameFor({ a: w.a, b: w.b, kind: 'party' }, oy); k.f = fr; const y0 = w.from > 0 ? w.from - 0.6 : -0.5; if (L < 0.05) return; blank(); k.col = w.fill ? c : (w.tone ?? lotTone(spec)); k.wall(F, 0, L, y0, w.to ?? spec.roofH, 0.05); k.uvMap = null; if (!w.fill) { signs.f = fr; lotWall(signs, spec, w, n); } });
  const out = k.finish(), ads = signs.finish().ghostad; if (ads) out.ghostad = ads;
  return out;
}
/** as facade.ts lotWall: common brick, a third of it sooted */
const lotTone = (spec: BuildingSpec): V3 => { const s = (spec.gameId ?? 0) % 3 === 0, b = tone('brick', undefined, 0.78); return s ? [b[0] * 0.6, b[1] * 0.7, b[2] * 0.75] : b; };
