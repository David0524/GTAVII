/**
 * The Hotel McAlpin's lobby, W 34th St at Broadway, 1974. What is known of the real one (docs/refs/interiors.md): opened December 1912;
 * 64 x 96 ft and three stories high, marble and Caen stone, Italian Renaissance; sixteen marble columns, twelve of golden veined
 * stone; an arcade with painted lunettes; a gallery at 17 ft; three red-and-gold chandeliers; a marble desk behind a bronze rail on the west
 * side for cashier, room clerk, key clerk and information; leather seats, marble pedestals, vases. Modernized in the fifties, and by
 * 1974 a cheap transient hotel with old residents. No photograph of the room at that date was found: the wear, the fluorescent desk
 * light, the vinyl chairs and the television are ours, as are the painted figures (color fields, not copies).
 * Frame: x 0..19.5 west to east, z from the street inward, floor at 0.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as C from '../../kit/civic';
import * as S70 from '../../kit/seventies';
import * as D from '../../kit/dress';
import { turned, rng } from '../sliceHero';
import { paperLitter, wornLane } from './pennDress';
import { PARTY, type GenCtx } from '../common';

type V3 = [number, number, number];
const BRONZE = tint(M.chrome, '#4e3a20', { wear: 0.7 }), BRASS = tint(M.chrome, '#a07a3a', { wear: 0.4 }), GILT = tint(M.chrome, '#a88444', { wear: 0.8 });
const FAMOSA = tint(M.marble, '#b8945e', { wear: 0.3 }), DARKM = tint(M.marble, '#4c3a30', { wear: 0.4 }), CAEN = tint(M.ashlar, '#a8987a', { wear: 0.6 }), CAEN_S = tint(M.plasterCream, '#a39374', { wear: 0.7 }), CREAM = tint(M.ceilingPlaster, '#9c8c6c', { wear: 0.8 });
const WALNUT = tint(M.woodDark, '#4a2c18', { wear: 0.4 }), RED = tint(M.paintRed, '#6e241c', { wear: 0.6 }), OX = tint(M.vinylBrown, '#3f1712', { wear: 0.8 }), TAN = tint(M.vinylBrown, '#5a3d28', { wear: 0.7 }), OLIVE = tint(M.vinylBrown, '#34361f', { wear: 0.7 });
/** The street front: three pairs of doors, a light at each side, a transom over all five (exteriors leave this bay open: facadeOpenings) */
export const FRONT = { half: 3.19, pair: 1.6, step: 1.72, doorH: 2.45, transom: [2.57, 3.6] as [number, number], sill: 0.45 };

export function genMcAlpinLobby(c: GenCtx) {
  const { k, unit: u } = c, W = u.w, DD = u.d, H = 14.7, low = k.low, R = rng('mcalpin');
  const x0 = PARTY, x1 = W - PARTY, z0 = 0.62, z1 = DD - PARTY, dt = u.door.t;
  const nx0 = 4.5, nx1 = W - 4.5, nz0 = 4.6, nz1 = 24.6, G = 5.2, SPR = 9.0, N = low ? 12 : 22;   // the nave, the gallery floor, the arches' springing
  const hall = k.cell('interior.mcalpin_lobby', [0, 0, 0, W, H + 0.3, DD], 0); k.unitOf(hall, 'interior.mcalpin_lobby'); k.use(hall); k.fillOf(hall, 0.2); k.setCondition(2);
  k.haze = 0.007;   // (0.05 was a gray wall at 25 m, seen from the sidewalk)

  // ------------------------------------------------ floor: worn squares of two marbles, a dark border, the carpet up the middle
  k.asArch(() => {
    k.floor(x0, 0, x1, z1, 0, tint(M.marble, '#8f8168', { wear: 0.8 }));
    const s = low ? 1.8 : 0.9, m = tint(M.marble, '#5f5344', { wear: 0.8 });
    for (let i = 0; i * s < x1 - x0 - 0.4; i++) for (let j = 0; j * s < z1 - z0 - 0.4; j++) if ((i + j) % 2) k.quad([x0 + 0.2 + i * s, 0.0012, z0 + 0.3 + j * s], [Math.min(s, x1 - 0.2 - (x0 + 0.2 + i * s)), 0, 0], [0, 0, Math.min(s, z1 - 0.1 - (z0 + 0.3 + j * s))], [0, 1, 0], m, { tess: 9 });
  });
  const cx = dt, cw = 2.1;
  C.rug(k, cx - cw, 3.4, cx + cw, 25.4, 0.004, tint(M.carpetRed, '#44201a', { wear: 1.2 }), tint(M.carpetGreen, '#3c3220', { wear: 1.2 }));
  wornLane(k, cx, 0.9, cx, 25.2, 0.7, 0.012); wornLane(k, cx - 0.4, 12.4, nx0 - 0.4, 13.6, 0.5, 0.0125); wornLane(k, cx + 0.6, 24, cx - 4, 27.6, 0.5, 0.0125);

  // ------------------------------------------------ the shell: stone walls over a marble dado, the ceiling
  const dadoH = 1.35, front = [{ s0: dt - FRONT.half, s1: dt + FRONT.half, y0: 0, y1: FRONT.transom[1], depth: 0 }];
  k.wall(x0, z0, x1, z0, 0, H, CAEN, 1, front.map((q) => ({ ...q, s0: q.s0 - x0, s1: q.s1 - x0 })), { collide: true });
  k.wall(x1, z0, x1, z1, 0, H, CAEN, 1, [], { collide: true }); k.wall(x1, z1, x0, z1, 0, H, CAEN, 1, [], { collide: true }); k.wall(x0, z1, x0, z0, 0, H, CAEN, 1, [], { collide: true });
  const dado = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => { const e = 0.03, x = [Math.min(ax, bx), Math.max(ax, bx)], z = [Math.min(az, bz), Math.max(az, bz)], g = (d: number, y0: number, y1: number, m: Mat) => k.box(x[0] + Math.min(0, nx * d), y0, z[0] + Math.min(0, nz * d), x[1] + Math.max(0, nx * d), y1, z[1] + Math.max(0, nz * d), m, { occlude: false }); g(e, 0.22, dadoH, FAMOSA); g(e + 0.03, 0, 0.22, DARKM); g(e + 0.03, dadoH, dadoH + 0.09, DARKM); };
  dado(x0, z0, dt - FRONT.half - 0.1, z0, 0, 1); dado(dt + FRONT.half + 0.1, z0, x1, z0, 0, 1); dado(x0, z0, x0, z1, 1, 0); dado(x1, z0, x1, z1, -1, 0); for (const [a, b] of [[x0 + 1.8, cx - 5.5], [cx - 3.5, cx - 2.5], [cx - 0.5, cx + 0.5], [cx + 2.5, cx + 3.5], [cx + 5.5, x1]]) dado(a, z1, b, z1, 0, -1);
  // the ceiling of the high room: deep coffers, gilt and red at their edges, dark with sixty years of smoke
  k.asArch(() => {
    k.ceiling(x0, z0, x1, z1, H, tint(CREAM, '#7a6a50'));
    const nx = 5, nz = 9, sx = (nx1 - nx0) / nx, sz = (nz1 - nz0) / nz, b = 0.24, yb = H - 0.42;
    for (let i = 0; i <= nx; i++) { const x = nx0 + i * sx; k.box(x - b / 2, yb, nz0, x + b / 2, H, nz1, CREAM, { occlude: false }); if (!low) for (const e of [-1, 1]) k.box(x + e * (b / 2 + 0.03) - 0.03, yb + 0.05, nz0, x + e * (b / 2 + 0.03) + 0.03, yb + 0.11, nz1, GILT, { occlude: false }); }
    for (let j = 0; j <= nz; j++) { const z = nz0 + j * sz; k.box(nx0, yb + 0.01, z - b / 2, nx1, H, z + b / 2, CREAM, { occlude: false }); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = nx0 + (i + 0.5) * sx, z = nz0 + (j + 0.5) * sz; k.box(x - sx / 2 + 0.3, H - 0.035, z - sz / 2 + 0.3, x + sx / 2 - 0.3, H - 0.02, z + sz / 2 - 0.3, RED, { occlude: false }); if (!low) { turnedDown(k, x, H - 0.03, z, [[0.24, 0], [0.22, 0.05], [0.13, 0.07], [0.11, 0.13], [0.02, 0.16]], GILT, 12); } }
  });

  // ------------------------------------------------ sixteen columns, the gallery on them, the arcade above
  const cols: [number, number][] = []; for (let i = 0; i < 6; i++) for (const x of [nx0, nx1]) cols.push([x, nz0 + i * 4]); for (const z of [nz0, nz1]) for (const q of [1, 2]) cols.push([nx0 + q * (nx1 - nx0) / 3, z]);
  for (const [i, [x, z]] of cols.entries()) column(k, x, z, { ...(i % 5 === 3 ? tint(FAMOSA, '#a89c84') : FAMOSA), p: 4 }, N);
  const T = 4.62;   // the entablature carries the gallery floor
  k.asArch(() => {
    // the gallery's slab as four strips round the opening, coffered underneath with a lamp in each bay
    for (const [a, b, p, q] of [[x0, z0, nx0 + 0.34, z1], [nx1 - 0.34, z0, x1, z1], [nx0 + 0.34, z0, nx1 - 0.34, nz0 + 0.34], [nx0 + 0.34, nz1 - 0.34, nx1 - 0.34, z1]]) { k.box(a, G - 0.14, b, p, G, q, CREAM, { collide: true }); }
    const beam = (a: number, b: number, p: number, q: number) => { k.box(a, T, b, p, G - 0.1, q, CAEN_S); k.box(a - 0.04, T + 0.32, b - 0.04, p + 0.04, T + 0.4, q + 0.04, GILT, { occlude: false }); k.box(a - 0.09, G - 0.1, b - 0.09, p + 0.09, G + 0.04, q + 0.09, CAEN_S, { occlude: false }); };
    beam(nx0 - 0.3, nz0 - 0.3, nx0 + 0.3, nz1 + 0.3); beam(nx1 - 0.3, nz0 - 0.3, nx1 + 0.3, nz1 + 0.3); beam(nx0 + 0.3, nz0 - 0.3, nx1 - 0.3, nz0 + 0.3); beam(nx0 + 0.3, nz1 - 0.3, nx1 - 0.3, nz1 + 0.3);
    for (let i = 0; i < 6; i++) for (const [a, b] of [[x0, nx0 - 0.3], [nx1 + 0.3, x1]]) k.box(a, T + 0.12, nz0 + i * 4 - 0.2, b, G - 0.12, nz0 + i * 4 + 0.2, CAEN_S, { occlude: false });
  });
  // a face of the nave: a along it, y, o away from the nave into the gallery
  type Face = { L: number; n: number; at: (a: number, y: number, o: number) => V3; nrm: V3 };
  const faces: Face[] = [{ L: nz1 - nz0, n: 5, at: (a, y, o) => [nx0 - o, y, nz0 + a], nrm: [1, 0, 0] }, { L: nz1 - nz0, n: 5, at: (a, y, o) => [nx1 + o, y, nz1 - a], nrm: [-1, 0, 0] }, { L: nx1 - nx0, n: 3, at: (a, y, o) => [nx1 - a, y, nz0 - o], nrm: [0, 0, 1] }, { L: nx1 - nx0, n: 3, at: (a, y, o) => [nx0 + a, y, nz1 + o], nrm: [0, 0, -1] }];
  const fbox = (f: Face, a0: number, a1: number, y0: number, y1: number, o0: number, o1: number, m: Mat, o: Parameters<Kit['box']>[7] = { occlude: false }) => { const p = f.at(a0, y0, o0), q = f.at(a1, y1, o1); k.box(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), m, o); };
  k.asArch(() => { for (const [fi, f] of faces.entries()) {
    const bw = f.L / f.n, r = bw / 2 - 0.42, crown = SPR + r, top = 12.7, nc: V3 = [W / 2, 11, (nz0 + nz1) / 2];
    for (let i = 0; i < f.n; i++) { const m = (i + 0.5) * bw, seg = low ? 8 : 16;
      // the wall over the arch: from the curve up to the frieze, front and reveal
      const arc = (t: number, rr = r): [number, number] => [m - Math.cos(t) * rr, SPR + Math.sin(t) * rr];
      k.asArch(() => {
        k.surface(seg, 4, (q, j) => { const [a, y] = arc(q / seg * Math.PI); return f.at(a, y + (top - y) * j / 4, 0); }, nc, CAEN_S); k.surface(seg, 1, (q, j) => { const [a, y] = arc(q / seg * Math.PI); return f.at(a, y + (top - y) * j, 0.42); }, f.at(m, 11, 5), CAEN_S);
        k.surface(seg, 1, (q, j) => { const [a, y] = arc(q / seg * Math.PI); return f.at(a, y, j * 0.42); }, f.at(m, SPR, 0.2), CAEN_S);
        for (let q = 0; q < seg; q++) { const [a, y] = arc(q / seg * Math.PI, r + 0.07), [b, w] = arc((q + 1) / seg * Math.PI, r + 0.07); k.tube(f.at(a, y, -0.02), f.at(b, w, -0.02), 0.065, CAEN_S, low ? 4 : 7); if (!low) { const [c0, d0] = arc(q / seg * Math.PI, r + 0.16), [c1, d1] = arc((q + 1) / seg * Math.PI, r + 0.16); k.tube(f.at(c0, d0, -0.01), f.at(c1, d1, -0.01), 0.022, GILT, 4); } }
        fbox(f, m - 0.13, m + 0.13, crown - 0.08, crown + 0.42, -0.1, 0.1, CAEN_S);   // keystone
        for (const e of [0, 1]) { const a = i * bw + (e ? bw - 0.42 : 0); fbox(f, a, a + 0.42, G, SPR, 0, 0.42, CAEN_S, { occlude: true }); fbox(f, a, a + 0.42, SPR, top, 0, 0.42, CAEN_S); fbox(f, a - (e ? 0.05 : 0), a + 0.42 + (e ? 0 : 0.05), SPR - 0.2, SPR, -0.06, 0.46, CAEN_S); }
      });
      // the lunette: a painted figure under brown varnish, eight of them on the long sides; bronze grilles in the other heads
      const mural = fi < 2 && i !== 2, p = f.at(m, SPR + r / 2, 0.3);
      if (mural) { k.asArch(() => k.surface(low ? 6 : 12, 1, (q, j) => { const [a, y] = arc(q / (low ? 6 : 12) * Math.PI); return f.at(a, SPR + (y - SPR) * (1 - j), 0.32); }, nc, tint(M.plasterBlue, '#4e4a3c', { wear: 1 }))); k.artSlot('photo', p[0], p[1], p[2], r * 1.98, r, f.nrm[0], f.nrm[2], undefined, undefined, 'int.mcalpin.lunette'); k.art[k.art.length - 1].text = `${fi * 5 + i}`; fbox(f, m - r, m + r, SPR - 0.12, SPR + 0.02, 0.05, 0.36, CAEN_S); fbox(f, m - r, m + r, SPR + 0.02, SPR + 0.05, 0.04, 0.1, GILT); }
      else for (let q = -3; q <= 3; q++) { const a = m + q * r / 3.6, hgt = Math.sqrt(Math.max(0, r * r - (a - m) ** 2)); k.tube(f.at(a, SPR, 0.2), f.at(a, SPR + hgt, 0.2), 0.016, BRONZE, 4); if (q === 0) k.tube(f.at(m - r, SPR + 0.02, 0.2), f.at(m + r, SPR + 0.02, 0.2), 0.03, BRONZE, 5); }
      // the balustrade: bronze rail, turned bars, a panel in the middle
      k.tube(f.at(i * bw + 0.42, G + 1.02, 0.1), f.at((i + 1) * bw - 0.42, G + 1.02, 0.1), 0.035, BRONZE, 6); fbox(f, i * bw + 0.42, (i + 1) * bw - 0.42, G + 0.04, G + 0.12, 0.04, 0.16, CAEN_S); k.tube(f.at(i * bw + 0.42, G + 0.86, 0.1), f.at((i + 1) * bw - 0.42, G + 0.86, 0.1), 0.012, BRONZE, 4);
      const nb = low ? 9 : 22; for (let q = 1; q < nb; q++) { const a = i * bw + 0.42 + (bw - 0.84) * q / nb; k.tube(f.at(a, G + 0.12, 0.1), f.at(a, G + 1.0, 0.1), q % 4 ? 0.009 : 0.016, BRONZE, 4); }
      { const p0 = f.at(m, G + 0.55, 0.1); k.collider({ c: [p0[0], p0[1], p0[2]], h: fi < 2 ? [0.06, 0.55, bw / 2] : [bw / 2, 0.55, 0.06], yaw: 0 }); } }
    // frieze and cornice, dentils, the cove to the coffers
    k.asArch(() => { fbox(f, 0, f.L, 12.7, 13.35, -0.04, 0.3, CAEN_S); fbox(f, 0, f.L, 12.78, 12.84, -0.09, 0, GILT); fbox(f, 0, f.L, 13.35, 13.5, -0.3, 0.3, CAEN_S); fbox(f, 0, f.L, 13.5, 13.62, -0.42, 0.3, CAEN_S); if (!low) for (let a = 0.12; a < f.L; a += 0.26) fbox(f, a, a + 0.13, 13.22, 13.35, -0.2, 0, CAEN_S);
      k.surface(low ? 4 : 10, 5, (q, j) => { const t = j / 5 * Math.PI / 2; return f.at(f.L * q / (low ? 4 : 10), 13.62 + Math.sin(t) * (H - 0.42 - 13.62), -0.42 + (1 - Math.cos(t)) * -0.5); }, nc, CREAM); });
    // tapestries on the gallery's back wall, seen through the arches: faded blue and ocher
    if (fi < 2) for (let i = 0; i < f.n; i += 1) if (i !== 2 || low) { const a = (i + 0.5) * bw, o = 4.33; tapestry(k, f.at, a, 6.35, 2.7, 2.6, o, R, low); }
  } });
  // ------------------------------------------------ light: three red-and-gold chandeliers (one half dark), lamps under the gallery
  k.asArch(() => { for (const [i, z] of [8.6, 14.6, 20.6].entries()) grandChandelier(k, W / 2, z, H - 0.42, 8.0, i === 2 ? 0.28 : 1, low);
  for (let i = 0; i < 5; i++) for (const [x, s] of [[nx0 / 2 + 0.05, 1], [W - nx0 / 2 - 0.05, -1]] as const) { const z = nz0 + 2 + i * 4; ceilingBowl(k, x, z, G - 0.14, (i === 3 && s < 0) || i === 4 ? 0 : 5.2 - i * 0.7); }
  for (const x of [cx - 3.6, cx, cx + 3.6]) { ceilingBowl(k, x, 2.6, G - 0.14, 2.2); ceilingBowl(k, x, 26.7, G - 0.14, x < cx ? 3.2 : 4.2); } });
  for (const [i, [x, z]] of cols.entries()) if (x === nx0 || x === nx1) if (i % 2 === (x === nx0 ? 0 : 1)) C.sconce(k, x + (x === nx0 ? 0.36 : -0.36), 2.55, z, x === nx0 ? 1 : -1, 0, 0.7, BRASS);

  // ------------------------------------------------ the front: three pairs of bronze doors, sidelights, a transom
  { const z = 0.34, B = (a: number, b: number, y0: number, y1: number, d = 0.07, m: Mat = BRONZE) => k.box(a, y0, z - d, b, y1, z + d, m, { occlude: false }), F = FRONT, e0 = dt - F.half, e1 = dt + F.half;
    for (const x of [dt - F.step - F.pair / 2 - 0.05, dt - F.step / 2, dt + F.step / 2, dt + F.step + F.pair / 2 + 0.05]) { B(x - 0.06, x + 0.06, 0, F.transom[1]); k.collider({ c: [x, 1.8, z], h: [0.06, 1.8, 0.08], yaw: 0 }); }
    B(e0, e0 + 0.06, 0, F.transom[1]); B(e1 - 0.06, e1, 0, F.transom[1]); B(e0, e1, F.doorH + 0.01, F.transom[0]); B(e0, e1, F.transom[1] - 0.05, F.transom[1] + 0.06);
    for (const [a, b] of [[e0 + 0.06, dt - F.step - F.pair / 2 - 0.11], [dt + F.step + F.pair / 2 + 0.11, e1 - 0.06]]) { B(a, b, 0, F.sill, 0.05); k.box(a, F.sill, z - 0.008, b, F.doorH, z + 0.008, M.glass, { glass: true, occlude: false }); k.collider({ c: [(a + b) / 2, 1.2, z], h: [(b - a) / 2, 1.2, 0.05], yaw: 0 }); }
    k.box(e0 + 0.06, F.transom[0], z - 0.008, e1 - 0.06, F.transom[1] - 0.05, z + 0.008, M.glass, { glass: true, occlude: false });
    k.portalRect(hall, -1, e0, 0, e1, 0, 0, F.transom[1]);
    for (const i of [-1, 0, 1]) { const m = dt + i * F.step, h = F.pair / 2; k.door(`${u.id}:street${i ? `_${i}` : ''}`, m - h, 0, z, h, F.doorH, 0, -1, { street: i === 0, glazed: true, push: true, cellA: hall, cellB: -1, mat: BRONZE }); k.door(`${u.id}:street_${i}b`, m + h, 0, z, h, F.doorH, Math.PI, 1, { glazed: true, push: true, cellA: hall, cellB: -1, mat: BRONZE }); }
    // reveals and the rubber mats inside
    for (const [a, b] of [[e0 - 0.3, e0], [e1, e1 + 0.3]]) k.box(a, 0, z - 0.02, b, F.transom[1] + 0.1, z0 + 0.02, DARKM, { occlude: false }); k.box(e0 - 0.3, F.transom[1] + 0.06, z - 0.02, e1 + 0.3, F.transom[1] + 0.3, z0 + 0.03, DARKM, { occlude: false }); k.box(e0, 0, 0, e1, 0.004, z0, tint(M.marble, '#6a5c48'), { occlude: false });
    k.box(dt - 2.5, 0.004, 0.8, dt + 2.5, 0.014, 2.9, tint(M.rubber, '#1e1a17', { wear: 1 }), { occlude: false }); if (!low) for (let q = 0; q < 24; q++) k.box(dt - 2.45 + q * 0.206, 0.014, 0.85, dt - 2.38 + q * 0.206, 0.018, 2.85, tint(M.rubber, '#2c2723'), { occlude: false });
    k.marker('spawn', dt, 0, 1.8, 'entry'); }

  desk(k, x0, nx0, R, low);
  backWall(k, cx, z1, x0, x1, R, low);
  eastSide(k, x1, R, low);
  seating(k, W / 2, R, low);
  // litter, a mop bucket by a column under the leak, its ring on the floor, the caution board
  for (let q = 0; q < (low ? 3 : 8); q++) paperLitter(k, 5 + R() * 9.5, 0.013, 3 + R() * 20);
  { const x = nx1 - 1.1, z = 20.2; turned(k, x, z, [[0.12, 0.002], [0.15, 0.27], [0.156, 0.28]], tint(M.steel, '#8a8e8a'), 14, false); k.cyl(x, 0.2, z, 0.135, 0.002, tint(M.black, '#22262a'), 12); k.collider({ c: [x, 0.14, z], h: [0.14, 0.14, 0.14], yaw: 0 }); k.quad([x - 0.5, 0.0135, z - 0.4], [1, 0, 0], [0, 0, 0.9], [0, 1, 0], { c: [0.5, 0.45, 0.36], pat: 31, p: 0.5, wear: 0, e: 0 } as never, { glass: true, tess: 99, uv0: [-0.5, -0.45] }); }
}

/** a lathe hung from above: profile radii with depths below y */
function turnedDown(k: Kit, x: number, y: number, z: number, prof: [number, number][], m: Mat, seg: number) { turned(k, x, z, prof.map(([r, d]): [number, number] => [r, y - d]).reverse(), m, seg, false); }

function column(k: Kit, x: number, z: number, m: Mat, seg: number) {
  const base: [number, number][] = [[0.47, 0.24], [0.47, 0.29], [0.44, 0.34], [0.39, 0.37], [0.42, 0.41], [0.39, 0.46], [0.36, 0.48]];
  k.box(x - 0.5, 0, z - 0.5, x + 0.5, 0.24, z + 0.5, DARKM, { occlude: true }); turned(k, x, z, base, CAEN_S, seg, false);
  turned(k, x, z, [[0.355, 0.48], [0.36, 1.6], [0.35, 2.8], [0.315, 3.9]], m, seg, false);
  turned(k, x, z, [[0.33, 3.88], [0.35, 3.92], [0.33, 3.96], [0.33, 4.02], [0.37, 4.14], [0.45, 4.36], [0.5, 4.46]], GILT, seg, false);
  if (!k.low) for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + 0.39, c = Math.cos(a), s = Math.sin(a), p = (r: number, y: number, w: number): V3[] => [[x + c * r - s * w, y, z + s * r + c * w], [x + c * r + s * w, y, z + s * r - c * w], [x + c * (r + 0.02) + s * w, y, z + s * (r + 0.02) - c * w], [x + c * (r + 0.02) - s * w, y, z + s * (r + 0.02) + c * w]]; k.loft([p(0.335, 4.0, 0.07), p(0.4, 4.2, 0.085), p(0.49, 4.36, 0.05), p(0.53, 4.32, 0.02)], GILT, { capEnd: true }); }   // leaves of the capital
  k.box(x - 0.46, 4.46, z - 0.46, x + 0.46, 4.62, z + 0.46, CAEN_S, { occlude: false });
  k.collider({ c: [x, 2.3, z], h: [0.4, 2.3, 0.4], yaw: 0 }); k.record('column', x - 0.5, 0, z - 0.5, x + 0.5, 4.62, z + 0.5);
}

/** a woven hanging: field, border, a foreground of trees and a river in flat faded tones, a rod and tassels */
function tapestry(k: Kit, at: (a: number, y: number, o: number) => V3, a: number, y: number, w: number, h: number, o: number, R: () => number, low: boolean) {
  const Q = (a0: number, a1: number, y0: number, y1: number, d: number, c: string) => { const p = at(a0, y0, o - d), q = at(a1, y0, o - d), s = at(a0, y0, o - d - 1); k.quad(p, [q[0] - p[0], 0, q[2] - p[2]], [0, y1 - y0, 0], [s[0] - p[0], 0, s[2] - p[2]], tint(M.fabricCamel, c, { wear: 0.6 }), { tess: 4 }); };
  Q(a - w / 2, a + w / 2, y, y + h, 0.02, '#5c4a2c'); Q(a - w / 2 + 0.16, a + w / 2 - 0.16, y + 0.18, y + h - 0.16, 0.024, '#46525a'); Q(a - w / 2 + 0.16, a + w / 2 - 0.16, y + 0.18, y + h * 0.4, 0.028, '#5e5636'); Q(a - w / 2 + 0.16, a + w / 2 - 0.16, y + h * 0.34, y + h * 0.42, 0.031, '#6e7672');
  for (let q = 0; q < (low ? 4 : 9); q++) { const x = a - w / 2 + 0.35 + (w - 0.7) * (q + R() * 0.6) / (low ? 4 : 9), tw = 0.03 + R() * 0.03, th = h * (0.35 + R() * 0.25), cw = 0.16 + R() * 0.18; Q(x - tw / 2, x + tw / 2, y + 0.2, y + th, 0.034 + q * 0.001, '#3a2e1c'); for (let j = 0; j < 3; j++) { const e = (j - 1) * cw * 0.6, yy = y + th - 0.1 + (j % 2) * cw * 0.5; Q(x + e - cw / 2, x + e + cw / 2, yy, yy + cw * 0.9, 0.044 + (q * 3 + j) * 0.0008, ['#4a5232', '#3c4a3c', '#6a5a30'][Math.floor(R() * 3)]); } }
  k.tube(at(a - w / 2 - 0.12, y + h + 0.03, o - 0.06), at(a + w / 2 + 0.12, y + h + 0.03, o - 0.06), 0.025, BRASS, 6);
}

/** Red enamel and gilt: a crown ring at the top, a wide drum with candle arms, a bowl underneath, chains between; about 2.6 m across */
function grandChandelier(k: Kit, x: number, z: number, ceil: number, y: number, lit: number, low: boolean) {
  k.tube([x, ceil, z], [x, y + 1.75, z], 0.03, BRONZE, 6); const ringT = (r: number, yy: number, rr: number, m: Mat, n = low ? 14 : 32) => { for (let q = 0; q < n; q++) { const a = q / n * 6.2832, b = (q + 1) / n * 6.2832; k.tube([x + Math.cos(a) * r, yy, z + Math.sin(a) * r], [x + Math.cos(b) * r, yy, z + Math.sin(b) * r], rr, m, low ? 4 : 6); } };
  turned(k, x, z, [[0.05, y + 1.72], [0.3, y + 1.6], [0.33, y + 1.52], [0.27, y + 1.44], [0.29, y + 1.4]], GILT, 20, false);
  turned(k, x, z, [[1.02, y + 0.12], [1.02, y + 0.42]], RED, low ? 14 : 32, false); turned(k, x, z, [[1.0, y + 0.42], [1.0, y + 0.12]], tint(RED, '#c88a5a'), low ? 14 : 32, false); ringT(1.03, y + 0.1, 0.035, GILT); ringT(1.03, y + 0.43, 0.035, GILT); ringT(0.55, y - 0.32, 0.03, GILT);
  for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); k.tube([x + c * 0.28, y + 1.45, z + s * 0.28], [x + c * 1.02, y + 0.44, z + s * 1.02], 0.013, GILT, 4); k.tube([x + c * 1.02, y + 0.1, z + s * 1.02], [x + c * 0.55, y - 0.32, z + s * 0.55], 0.013, GILT, 4); if (!low) { k.obox(x + c * 1.045, y + 0.27, z + s * 1.045, 0.07, 0.1, 0.012, -a + Math.PI / 2, GILT, { occlude: false }); } }
  turned(k, x, z, [[0.02, y - 0.62], [0.2, y - 0.56], [0.42, y - 0.44], [0.53, y - 0.32]], tint(M.bulb, lit > 0.7 ? '#ffb468' : '#c07a3c', { e: 1.5 * lit }), 20, false); turned(k, x, z, [[0.0, y - 0.72], [0.05, y - 0.68], [0.03, y - 0.62]], GILT, 10, false);
  const n = low ? 12 : 24; for (let q = 0; q < n; q++) { const a = (q + 0.5) / n * 6.2832, r = q % 2 ? 1.32 : 1.18, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, yy = y + (q % 2 ? 0.3 : 0.5), on = lit > 0.7 ? (q * 7) % 11 !== 3 : (q * 7) % 5 < 2; k.tube([x + Math.cos(a) * 1.03, y + 0.15, z + Math.sin(a) * 1.03], [px, yy, pz], 0.012, GILT, 4); k.cyl(px, yy, pz, 0.04, 0.02, GILT, 8); k.cyl(px, yy + 0.02, pz, 0.013, 0.1, tint(M.enamelCream, '#d8c89c'), 6); k.cyl(px, yy + 0.12, pz, 0.021, 0.075, on ? tint(M.bulb, '#ffc880', { e: 3 }) : tint(M.glass, '#5a5448'), 7, { r1: 0.004 }); }
  k.light(x, y + 0.9, z, [1.0, 0.6, 0.29], 15 * lit, 'bulb', undefined, 3, true); k.light(x, y - 0.8, z, [1.0, 0.59, 0.28], 13 * lit, 'bulb', undefined, 3, true); k.light(x, y + 3.2, z, [1.0, 0.6, 0.29], 9 * lit, 'bulb', undefined, 2, true);
}
/** an alabaster bowl on three rods under the gallery */
function ceilingBowl(k: Kit, x: number, z: number, ceil: number, I: number) {
  const y = ceil - 0.62; for (let q = 0; q < 3; q++) { const a = q * 2.094 + 0.4; k.tube([x, ceil - 0.03, z], [x + Math.cos(a) * 0.24, y + 0.13, z + Math.sin(a) * 0.24], 0.006, BRASS, 4); } k.cyl(x, ceil - 0.05, z, 0.07, 0.05, BRASS, 10);
  turned(k, x, z, [[0.03, y], [0.15, y + 0.03], [0.23, y + 0.09], [0.26, y + 0.14]], I ? tint(M.bulb, '#ffc07a', { e: 1.5 }) : tint(M.marble, '#a89a80'), 16, false); if (I) k.light(x, y - 0.1, z, [1, 0.62, 0.31], I, 'bulb', undefined, 1, true);
}

/** The west side: a marble counter 11 m long behind a bronze rail, four stations, keys and mail behind, the fifties' tubes over it */
function desk(k: Kit, x0: number, nx0: number, R: () => number, low: boolean) {
  const z0 = 7.4, z1 = 18.4, f = nx0 - 1.02, L = z1 - z0, B = (a: number, y0: number, za: number, b: number, y1: number, zb: number, m: Mat, o: Parameters<Kit['box']>[7] = { occlude: false }) => k.box(a, y0, za, b, y1, zb, m, o);
  B(f - 0.62, 0, z0, f, 1.1, z1, DARKM, { collide: true }); B(f - 0.7, 1.1, z0 - 0.06, f + 0.08, 1.16, z1 + 0.06, FAMOSA); B(f, 0, z0, f + 0.03, 0.18, z1, tint(M.marble, '#2a211c'));
  for (let q = 0; q < 8; q++) { const a = z0 + 0.15 + q * (L - 0.1) / 8; B(f, 0.3, a, f + 0.025, 0.98, a + (L - 0.1) / 8 - 0.18, FAMOSA); }
  // bronze screen between the stations, a ledge for the ledger, plates over the wickets
  for (let q = 0; q <= 4; q++) { const z = z0 + q * L / 4; k.tube([f - 0.3, 1.16, z], [f - 0.3, 2.3, z], 0.024, BRONZE, 8); k.cyl(f - 0.3, 2.3, z, 0.04, 0.05, BRONZE, 8, { r1: 0.01 }); }
  k.tube([f - 0.3, 2.2, z0], [f - 0.3, 2.2, z1], 0.02, BRONZE, 6);
  for (const [q, t] of ['CASHIER', 'ROOM CLERK', 'KEYS & MAIL', 'INFORMATION'].entries()) { const m = z0 + (q + 0.5) * L / 4; B(f - 0.315, 2.06, m - 0.5, f - 0.285, 2.3, m + 0.5, BRONZE); k.artSlot('sign', f - 0.282, 2.18, m, 0.94, 0.19, 1, 0, undefined, undefined, 'int.mcalpin.brass_plate'); k.art[k.art.length - 1].text = t;
    for (const e of [-1, 1]) { k.tube([f - 0.3, 1.62, m + e * 0.62], [f - 0.3, 1.62, m + e * (L / 8)], 0.014, BRONZE, 5); for (let i = 0; i < (low ? 3 : 7); i++) { const z = m + e * (0.62 + (L / 8 - 0.62) * i / (low ? 3 : 7)); k.tube([f - 0.3, 1.16, z], [f - 0.3, 1.62, z], 0.007, BRONZE, 4); } }
    S70.bankersLamp(k, f - 0.42, 1.16, m + 0.5, 1, q === 3 ? 0 : 1); }
  // on the counter: the register, blotter, bell, a stamp, racks of folders, a plastic plant; the cashier's machine
  { const m = z0 + 1.5 * L / 4; k.obox(f - 0.2, 1.175, m, 0.24, 0.012, 0.32, 0, tint(M.vinylBrown, '#2e3a2c'), { occlude: false }); k.obox(f - 0.2, 1.195, m, 0.17, 0.014, 0.25, 0.05, tint(M.paper, '#e4dac0'), { occlude: false }); for (let q = 0; q < 9; q++) B(f - 0.32, 1.2095, m - 0.2 + q * 0.047, f - 0.24 + R() * 0.12, 1.211, m - 0.194 + q * 0.047, tint(M.black, '#2a2a3a')); k.tube([f - 0.07, 1.215, m + 0.1], [f - 0.2, 1.222, m + 0.22], 0.005, M.black, 5);
    turned(k, f - 0.05, m - 0.42, [[0.05, 1.16], [0.05, 1.175], [0.042, 1.2], [0.02, 1.215], [0.008, 1.218], [0.008, 1.228]], BRASS, 14); }
  P.register(k, { x: f - 0.36, z: z0 + 0.8, yaw: Math.PI / 2 }, 1.16);
  for (let q = 0; q < (low ? 3 : 7); q++) B(f - 0.12, 1.16, z1 - 1.4 + q * 0.13, f - 0.05, 1.3 + (q % 3) * 0.02, z1 - 1.3 + q * 0.13, tint(M.paper, ['#c8b48a', '#a8483a', '#4a6a7a', '#d8d0b8'][q % 4]));
  k.artSlot('notice', f + 0.032, 0.68, z0 + L / 2, 0.42, 0.3, 1, 0, undefined, undefined, 'int.slice.shop_board'); k.art[k.art.length - 1].text = 'GUESTS|PAY IN ADVANCE|CHECK OUT 1 PM|NO COOKING IN ROOMS';
  // behind: a walnut wall of pigeonholes and hooks, a clock, the switchboard, a stool, the safe
  const bx = x0 + 0.02; B(bx, 0, z0 + 0.3, bx + 0.42, 0.95, z1 - 0.3, WALNUT, { collide: true }); B(bx, 0.95, z0 + 0.2, bx + 0.5, 0.99, z1 - 0.2, tint(WALNUT, '#5e3a20')); B(bx, 0.99, z0 + 0.3, bx + 0.05, 3.3, z1 - 0.3, WALNUT); B(bx, 3.3, z0 + 0.2, bx + 0.3, 3.46, z1 - 0.2, WALNUT);
  { const a = z0 + L * 0.33, w = 0.17, n = low ? 14 : 30, rows = low ? 6 : 11, D0 = 0.24; for (let r = 0; r <= rows; r++) B(bx + 0.05, 1.08 + r * 0.185, a, bx + D0, 1.09 + r * 0.185, a + n * w * (low ? 30 / 14 : 1), WALNUT); const ww = w * (low ? 30 / 14 : 1); for (let i = 0; i <= n; i++) B(bx + 0.05, 1.08, a + i * ww - 0.005, bx + D0, 1.09 + rows * 0.185, a + i * ww + 0.005, WALNUT);
    B(bx + 0.05, 1.08, a, bx + 0.055, 1.09 + rows * 0.185, a + n * ww, tint(M.black, '#1a100a')); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const t = R(), y = 1.093 + r * 0.185, z = a + (i + 0.5) * ww; if (t < 0.42) { k.obox(bx + D0 - 0.03, y + 0.04, z, 0.012, 0.045, 0.02, 0.2, tint(M.fabricBrown, t < 0.2 ? '#7a2a20' : '#3a3a30'), { occlude: false }); if (!low) k.tube([bx + D0 - 0.02, y + 0.03, z], [bx + D0 + 0.004, y + 0.006, z + 0.01], 0.005, BRASS, 4); } if (t > 0.7) k.obox(bx + 0.15, y + 0.055, z, 0.07, 0.05, 0.003, 0.1 + t * 0.2, tint(M.paper, t > 0.9 ? '#e8dcc0' : '#cfd6da'), { occlude: false }); if (t > 0.97) k.obox(bx + 0.14, y + 0.03, z, 0.08, 0.03, 0.05, 0, tint(M.paper, '#a88a5a'), { occlude: false }); } }
  C.bigClock(k, bx + 0.06, 2.35, z0 + 1.9, 1, 0, 0.34, BRASS);
  { const z = z1 - 1.5; B(bx + 0.42, 0, z - 0.5, bx + 0.9, 0.78, z + 0.5, WALNUT, { collide: true }); B(bx + 0.42, 0.78, z - 0.5, bx + 0.62, 1.5, z + 0.5, WALNUT); B(bx + 0.62, 0.95, z - 0.44, bx + 0.63, 1.42, z + 0.44, M.black); for (let r = 0; r < 5; r++) for (let i = 0; i < (low ? 6 : 12); i++) k.tube([bx + 0.63, 1.0 + r * 0.085, z - 0.4 + i * 0.8 / (low ? 5 : 11)], [bx + 0.636, 1.0 + r * 0.085, z - 0.4 + i * 0.8 / (low ? 5 : 11)], 0.011, r === 4 ? tint(M.bulb, '#c86a30', { e: i % 4 === 1 ? 1.2 : 0 }) : BRASS, 6); if (!low) for (let i = 0; i < 6; i++) { const a = z - 0.35 + i * 0.13; k.tube([bx + 0.74, 0.79, a], [bx + 0.71, 0.9, a + 0.02], 0.006, tint(M.fabricBrown, '#7a3a2a'), 5); k.tube([bx + 0.71, 0.9, a + 0.02], [bx + 0.64, 1.0 + (i % 4) * 0.085, a + 0.07], 0.005, tint(M.fabricBrown, '#7a3a2a'), 5); } }
  // the modernization: a hung ceiling of tubes over the desk, one of them tired
  k.asArch(() => { B(f - 2.5, 3.3, z0 - 0.1, f + 0.2, 3.36, z1 + 0.1, tint(M.enamelWhite, '#b8b2a0')); B(f + 0.18, 3.22, z0 - 0.12, f + 0.22, 3.44, z1 + 0.12, M.chrome); for (const z of [z0, z0 + L / 2, z1]) for (const x of [f - 2.2, f]) k.tube([x, 3.36, z], [x, 4.7, z], 0.006, M.steel, 4); });
  for (let q = 0; q < 4; q++) P.fluorescent(k, f - 1.2, z0 + (q + 0.5) * L / 4, 3.3, 1.22, 2.1, Math.PI / 2, q === 2 ? 1 : 0);
  for (const e of [z0 - 0.02, z1 + 0.02]) { B(x0, 0, e - 0.04, f - 0.62, 1.1, e + 0.04, WALNUT, { collide: true }); B(x0, 1.1, e - 0.05, f - 0.6, 1.14, e + 0.05, tint(WALNUT, '#5e3a20')); }
  for (const [q, role] of ['staff_cashier', 'staff_desk_clerk', 'staff_key_clerk'].entries()) k.slot(role, f - 1.02, 0, z0 + (q + 0.5) * L / 4, Math.PI / 2, q === 2 ? { hours: ['08:00', '23:00'] } : undefined);
  k.slot('public_hotel_guest', f + 0.62, 0, z0 + 1.5 * L / 4, -Math.PI / 2, { hours: ['09:00', '23:30'] }); k.marker('service', f + 0.8, 0, z0 + 1.5 * L / 4, 'the front desk');
}

/** The far end: four elevators in marble, dials over them, the stair door, the mail chute, phones, a day board */
function backWall(k: Kit, cx: number, z: number, x0: number, x1: number, R: () => number, low: boolean) {
  for (const x of [cx - 3, cx, cx + 3]) C.sconce(k, x, 2.35, z - 0.04, 0, -1, 1.9, BRASS);   // bright brass between the elevators: what the eye finds at the end of the carpet
  void R; for (const [q, x] of [cx - 4.5, cx - 1.5, cx + 1.5, cx + 4.5].entries()) {
    P.elevatorDoors(k, { x, z: z - 0.02, yaw: 0 }, 1.15, 2.3, tint(M.chrome, '#7a5c30', { wear: 0.6 }), false);
    k.box(x - 0.95, 0, z - 0.1, x - 0.74, 2.75, z, FAMOSA, { occlude: false }); k.box(x + 0.74, 0, z - 0.1, x + 0.95, 2.75, z, FAMOSA, { occlude: false }); k.box(x - 1.05, 2.75, z - 0.14, x + 1.05, 2.95, z, DARKM, { occlude: false });
    // the half-round floor dial and its hand
    const dy = 3.02, n = low ? 8 : 16; k.surface(n, 1, (i, j) => { const a = i / n * Math.PI; return [x - Math.cos(a) * 0.42 * (1 - j), dy + Math.sin(a) * 0.42 * (1 - j), z - 0.05]; }, [x, dy, z - 3], tint(M.enamelCream, '#b8a67c')); for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI; k.tube([x - Math.cos(a) * 0.43, dy + Math.sin(a) * 0.43, z - 0.05], [x - Math.cos(b) * 0.43, dy + Math.sin(b) * 0.43, z - 0.05], 0.022, BRASS, 5); } k.tube([x - 0.45, dy, z - 0.05], [x + 0.45, dy, z - 0.05], 0.022, BRASS, 5); { const a = [0.3, 1.1, 2.4, 0.05][q]; k.tube([x, dy + 0.02, z - 0.07], [x - Math.cos(a) * 0.33, dy + 0.02 + Math.sin(a) * 0.33, z - 0.07], 0.008, M.black, 4); }
    if (q === 3) { k.artSlot('notice', x, 1.55, z - 0.09, 0.34, 0.24, 0, -1, undefined, undefined, 'int.slice.shop_board'); k.art[k.art.length - 1].text = 'OUT OF ORDER|USE CARS 1 TO 3'; } }
  for (const x of [cx - 3, cx + 3]) { k.box(x - 0.05, 1.05, z - 0.025, x + 0.05, 1.3, z, BRASS, { occlude: false }); for (const y of [1.13, 1.22]) k.tube([x, y, z - 0.034], [x, y, z - 0.02], 0.016, y > 1.2 ? tint(M.bulb, '#ff9a50', { e: 0.7 }) : M.black, 8); }
  k.box(cx - 0.16, 0.6, z - 0.12, cx + 0.16, 1.5, z, BRONZE, { occlude: false }); k.box(cx - 0.12, 1.5, z - 0.06, cx + 0.12, 5.0, z - 0.02, tint(M.glass, '#5a6460'), { occlude: false }); for (const e of [-0.13, 0.13]) k.box(cx + e - 0.012, 1.5, z - 0.07, cx + e + 0.012, 5.0, z, BRASS, { occlude: false }); k.artSlot('sign', cx, 1.28, z - 0.125, 0.24, 0.1, 0, -1, undefined, undefined, 'int.mcalpin.brass_plate'); k.art[k.art.length - 1].text = 'U.S. MAIL';
  // stair door west, phones and the black letter board east
  k.box(x0 + 0.75, 0, z - 0.06, x0 + 1.75, 2.15, z, WALNUT, { occlude: false }); k.box(x0 + 0.85, 0.06, z - 0.08, x0 + 1.65, 2.05, z - 0.05, tint(M.paintBrown, '#5a3a22'), { occlude: false }); k.artSlot('sign', x0 + 1.25, 2.36, z - 0.03, 0.62, 0.2, 0, -1, undefined, undefined, 'int.litsign'); k.art[k.art.length - 1].text = 'STAIR';
  for (let q = 0; q < 3; q++) D.phoneBooth(k, { x: x1 - 0.52, z: z - 1.1 - q * 0.95, yaw: Math.PI / 2 }, 'hotel lobby phone');
  { const x = cx - 3.1, zb = 24.0; for (const e of [-0.4, 0.4]) { k.tube([x + e, 0.03, zb], [x + e, 1.75, zb], 0.018, BRASS, 6); k.tube([x + e, 0.03, zb - 0.22], [x + e, 0.03, zb + 0.22], 0.016, BRASS, 6); } k.box(x - 0.42, 0.72, zb - 0.02, x + 0.42, 1.78, zb + 0.02, WALNUT, { occlude: false }); k.artSlot('sign', x, 1.25, zb - 0.024, 0.76, 0.98, 0, -1, undefined, undefined, 'int.slice.shop_board'); k.art[k.art.length - 1].text = '#TODAY|CHESS TOURNAMENT|MEZZANINE|BUTTON & TRIM SALESMEN|ROOM 214|PAGAN WEDDING PARTY|BALLROOM'; k.collider({ c: [x, 0.9, zb], h: [0.44, 0.9, 0.12], yaw: 0 }); }
  k.slot('public_hotel_guest', cx - 1.2, 0, z - 1.3, 0, { hours: ['07:30', '24:00'] }); k.slot('public_hotel_guest', cx + 1.9, 0, z - 1.5, 0.2, { hours: ['17:00', '23:00'] }); k.slot('staff_bellhop', cx - 3.6, 0, z - 1.6, Math.PI * 0.9, { hours: ['07:00', '24:00'] });
}

/** The east side: the cigar and newspaper stand in a bay, theater tickets with its blind down, writing desks, a cigarette machine */
function eastSide(k: Kit, x1: number, R: () => number, low: boolean) {
  const z0 = 6.2, L = 3.6, f = x1 - 1.9, B = (a: number, y0: number, za: number, b: number, y1: number, zb: number, m: Mat, o: Parameters<Kit['box']>[7] = { occlude: false }) => k.box(a, y0, za, b, y1, zb, m, o);
  P.displayCase(k, { x: f - 0.02, z: z0 + L, yaw: Math.PI / 2 }, L, { goods: 'cigars', d: 0.55, base: WALNUT }); B(x1 - 0.4, 0, z0, x1 - 0.03, 2.5, z0 + L, WALNUT, { collide: true }); B(f, 3.0, z0 - 0.1, x1, 3.35, z0 + L + 0.1, WALNUT); k.artSlot('sign', f - 0.004, 3.17, z0 + L / 2, 2.4, 0.26, -1, 0, undefined, undefined, 'int.mcalpin.brass_plate'); k.art[k.art.length - 1].text = 'CIGARS · NEWSPAPERS';
  for (const z of [z0 - 0.05, z0 + L + 0.05]) { B(f, 0, z - 0.05, f + 0.1, 3.0, z + 0.05, WALNUT, { collide: true }); }
  for (let r = 0; r < 4; r++) { const y = 0.95 + r * 0.38; B(x1 - 0.62, y - 0.02, z0 + 0.1, x1 - 0.4, y, z0 + L - 0.1, WALNUT); for (let z = z0 + 0.14; z < z0 + L - 0.3;) { const w = 0.09 + R() * 0.16, c = ['#8a2a20', '#d8cfb0', '#2a4a6a', '#c8a04a', '#3a5a3a', '#e8e0cc'][Math.floor(R() * 6)]; B(x1 - 0.56, y, z, x1 - 0.42, y + 0.1 + R() * 0.16, z + w, tint(M.paper, c)); z += w * (low ? 2.2 : 1.12) + 0.01; } }
  for (let r = 0; r < 2; r++) for (let q = 0; q < (low ? 6 : 13); q++) { const z = z0 + 0.25 + q * (L - 0.4) / (low ? 6 : 13); k.artSlot('packaging', f - 0.36, 0.42 + r * 0.33, z, 0.2, 0.27, -1, 0, undefined, undefined, 'int.slice.mag'); k.art[k.art.length - 1].text = ['SATURN DID IT|Your 1975 Horoscope', 'THE SATURDAY COURIER|Watergate: What Now?', 'ROD & CREEL|Blues off Montauk'][(q + r) % 3]; } B(f - 0.35, 0, z0 + 0.1, f - 0.3, 1.02, z0 + L - 0.1, WALNUT, { collide: true });
  P.fluorescent(k, f + 0.9, z0 + L / 2, 3.0, 1.22, 1.5, Math.PI / 2); k.slot('staff_news_clerk', f + 0.95, 0, z0 + L / 2, -Math.PI / 2, { hours: ['07:00', '23:00'] }); k.marker('shop', f - 0.9, 0, z0 + L / 2, 'the lobby cigar stand');
  // the ticket window, shut for good
  { const z = 13.6; B(x1 - 0.12, 0, z - 1.3, x1 - 0.03, 3.1, z + 1.3, WALNUT); B(x1 - 0.14, 1.1, z - 0.9, x1 - 0.12, 2.2, z + 0.9, tint(M.paper, '#8a7c58')); for (let q = 0; q < (low ? 6 : 16); q++) B(x1 - 0.146, 1.12 + q * 1.06 / (low ? 6 : 16), z - 0.9, x1 - 0.138, 1.13 + q * 1.06 / (low ? 6 : 16), z + 0.9, tint(M.paper, '#6a5e42')); B(x1 - 0.42, 1.04, z - 1.0, x1 - 0.1, 1.1, z + 1.0, FAMOSA, { collide: true }); k.artSlot('sign', x1 - 0.145, 2.62, z, 1.9, 0.26, -1, 0, undefined, undefined, 'int.mcalpin.brass_plate'); k.art[k.art.length - 1].text = 'THEATRE TICKETS'; }
  P.cigaretteMachine(k, { x: x1 - 0.3, z: 16.4, yaw: Math.PI / 2 }); P.coatRack(k, x1 - 0.6, 5.3);
  for (const z of [18.8, 21.4]) { C.pedestalDesk(k, { x: x1 - 0.75, z, yaw: Math.PI / 2 }, 1.3, 0.62, WALNUT, { lamp: z < 20, leather: tint(M.vinylBrown, '#3a4430') }); S70.woodChair(k, { x: x1 - 1.65, z, yaw: -Math.PI / 2 }, WALNUT, OX); }
  k.slot('resident_lobby', x1 - 1.65, 0, 18.8, Math.PI / 2, { pose: 'sit', seat: 0.46, hours: ['10:00', '21:00'] });
}

/** The nave: islands of tired leather and fifties vinyl round palms and marble pedestals, the residents' television, ash stands */
function seating(k: Kit, cx: number, R: () => number, low: boolean) {
  const skin = [OX, TAN, OX, OLIVE];
  for (const [i, z] of [8.2, 13.4, 18.8].entries()) for (const s of [-1, 1]) {
    const x = cx + s * 3.6; if (i === 1 && s < 0) continue;   // the way to the desk
    if (i === 0) { // a circular settle round a pedestal with a palm: buttoned leather, a band of tape
      const seg = low ? 12 : 26; turned(k, x, z, [[0.9, 0], [0.9, 0.1], [0.95, 0.12], [0.98, 0.36]], WALNUT, seg, false); turned(k, x, z, [[0.98, 0.34], [1.02, 0.4], [0.98, 0.46], [0.55, 0.47]], OX, seg, false); turned(k, x, z, [[0.56, 0.44], [0.6, 0.7], [0.5, 0.92], [0.4, 0.96]], OX, seg, false); turned(k, x, z, [[0.44, 0.94], [0.46, 1.02], [0.34, 1.06], [0.0, 1.06]], DARKM, seg, false); k.collider({ c: [x, 0.3, z], h: [0.86, 0.3, 0.86], yaw: 0 }); palm(k, x, 1.06, z, R, low); if (!low) for (let q = 0; q < 13; q++) { const a = q / 13 * 6.2832; k.tube([x + Math.cos(a) * 0.572, 0.62, z + Math.sin(a) * 0.572], [x + Math.cos(a) * 0.585, 0.62, z + Math.sin(a) * 0.585], 0.012, tint(OX, '#3a1412'), 6); } k.obox(x + 0.3, 0.468, z - 0.72, 0.16, 0.004, 0.03, 0.5, tint(M.steel, '#8a8c8a'), { occlude: false });
      for (const a of [2.4, 3.9]) k.slot('resident_lobby', x + Math.sin(a) * 0.78, 0, z + Math.cos(a) * 0.78, a, { pose: 'sit', seat: 0.46, hours: ['09:00', '23:00'] }); continue; }
    if (i === 1) { // club chairs and a chesterfield turned to the set
      const sofa = tint(M.vinylBrown, '#5a3a26', { wear: 0.8 }); C.chesterfield(k, { x: x - 0.1, z: z + 1.5, yaw: 0 }, 2.0, sofa, WALNUT); C.clubChair(k, { x: x - 1.35, z: z + 0.2, yaw: -0.5 - Math.PI / 2 }, skin[1], WALNUT); C.clubChair(k, { x: x + 1.2, z: z + 0.3, yaw: 0.4 + Math.PI / 2 }, skin[3], WALNUT); P.consoleTV(k, { x, z: z - 1.5, yaw: Math.PI }, true); S70.ashStand(k, x + 1.1, z + 1.35, BRASS); P.table(k, { x: x - 0.05, z: z + 0.3, yaw: 0.05 }, 0.9, 0.5, WALNUT, 0.42, WALNUT, true);
      k.slot('resident_lobby', x - 0.55, 0, z + 1.42, Math.PI, { pose: 'sit', seat: 0.46, hours: ['11:00', '24:00'] }); k.slot('resident_lobby', x + 1.2, 0, z + 0.3, 0.4 + Math.PI * 1.5, { pose: 'sit', seat: 0.5, hours: ['12:00', '23:00'] }); continue; }
    const f = { x, z, yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2 }; C.chesterfield(k, f, 1.9, s > 0 ? OX : sofaOf(R), WALNUT); C.clubChair(k, { x: x - s * 0.9, z: z - 1.7, yaw: Math.PI + s * 0.3 }, skin[(i + (s > 0 ? 1 : 0)) % 4], WALNUT); C.clubChair(k, { x: x - s * 0.8, z: z + 1.75, yaw: -s * 0.25 }, skin[i], WALNUT); S70.ashStand(k, x - s * 0.2, z + 1.2, BRASS); S70.shadeLamp(k, x + s * 0.15, 0.62, z - 1.45, tint(M.porcelain, '#7a2a24'), s > 0 ? 1 : 0, s > 0 ? 2.2 : 0, { r: 0.24 }); turned(k, x + s * 0.15, z - 1.45, [[0.2, 0], [0.18, 0.03], [0.04, 0.06], [0.04, 0.57], [0.27, 0.59], [0.27, 0.62]], WALNUT, 16);
    k.slot('resident_lobby', x - s * 0.8, 0, z + 1.75, -s * 0.25 + Math.PI, { pose: 'sit', seat: 0.5, hours: ['10:00', '22:00'] });
  }
  // marble pedestals with bronze vases by the front columns; luggage waiting; a newspaper on a chair arm
  for (const s of [-1, 1]) { const x = cx + s * 4.1, z = 3.35; turned(k, x, z, [[0.3, 0], [0.3, 0.1], [0.22, 0.14], [0.2, 0.2], [0.18, 0.9], [0.22, 0.98], [0.28, 1.02], [0.28, 1.08]], FAMOSA, low ? 10 : 20); turned(k, x, z, [[0.09, 1.08], [0.07, 1.14], [0.17, 1.34], [0.2, 1.5], [0.14, 1.66], [0.1, 1.72], [0.15, 1.8]], BRONZE, low ? 10 : 20, false); k.collider({ c: [x, 0.8, z], h: [0.26, 0.8, 0.26], yaw: 0 }); }
  S70.suitcase(k, { x: 5.6, z: 11.2, yaw: 0.3 }); S70.suitcase(k, { x: 5.45, z: 11.55, yaw: -0.1 }, 0.5, 0.34, 0.16, tint(M.vinylBrown, '#2f4a52')); k.obox(cx + 3.6 + 0.7, 0.735, 17.0, 0.13, 0.006, 0.17, 0.3, tint(M.newsprint, '#d8d0bc'), { occlude: false });
  k.slot('public_hotel_guest', 6.2, 0, 10.6, -0.8, { hours: ['08:00', '20:00'] }); k.slot('staff_porter', cx + 4.2, 0, 22.4, -2.2, { hours: ['06:00', '22:00'] });
}
const sofaOf = (R: () => number) => tint(M.vinylBrown, R() < 0.5 ? '#5a3a26' : '#4a3020', { wear: 0.8 });

/** a kentia palm in a brass jardiniere: arching stems, each with a double row of leaflets, two of them brown */
function palm(k: Kit, x: number, y: number, z: number, R: () => number, low: boolean) {
  turned(k, x, z, [[0.16, y], [0.24, y + 0.12], [0.27, y + 0.26], [0.24, y + 0.36], [0.26, y + 0.38]], BRASS, low ? 10 : 18, false); k.cyl(x, y + 0.33, z, 0.235, 0.004, tint(M.black, '#1c150e'), 12);
  const n = low ? 7 : 11; for (let i = 0; i < n; i++) { const a = i * 2.4 + R() * 0.5, len = 0.9 + R() * 0.6, up = 0.75 + (i % 3) * 0.28, c = Math.cos(a), s = Math.sin(a), m = tint(M.fabricOlive, i % 6 === 4 ? '#6a5a2c' : ['#3a5226', '#46602c', '#30481f'][i % 3], { wear: 0 });
    const at = (t: number): V3 => [x + c * len * t * (0.35 + 0.65 * t), y + 0.34 + up * Math.sin(Math.min(1, t * 1.1) * 1.9) * 1.0 - t * t * 0.18, z + s * len * t * (0.35 + 0.65 * t)], seg = low ? 4 : 7; for (let q = 0; q < seg; q++) k.tube(at(q / seg), at((q + 1) / seg), 0.007 - q * 0.0006, m, 3);
    const nl = low ? 6 : 13; for (let q = 2; q < nl; q++) for (const e of [-1, 1]) { const t = q / nl, p = at(t), l = 0.34 * Math.sin((0.15 + t * 0.85) * 2.7) + 0.06, dx = c * 0.55 - e * s * 0.8, dz = s * 0.55 + e * c * 0.8, w = 0.017, tip: V3 = [p[0] + dx * l, p[1] - l * 0.45, p[2] + dz * l], mid: V3 = [p[0] + dx * l * 0.5, p[1] - l * 0.08, p[2] + dz * l * 0.5]; k.loft([[p, [p[0], p[1] + 0.004, p[2]], [p[0] + c * w, p[1] + 0.004, p[2] + s * w], [p[0] + c * w, p[1], p[2] + s * w]], [mid, [mid[0], mid[1] + 0.004, mid[2]], [mid[0] + c * w * 1.6, mid[1] + 0.004, mid[2] + s * w * 1.6], [mid[0] + c * w * 1.6, mid[1], mid[2] + s * w * 1.6]], [tip, [tip[0], tip[1] + 0.002, tip[2]], [tip[0] + 0.003, tip[1] + 0.002, tip[2]], [tip[0] + 0.003, tip[1], tip[2]]]], m); } }
}
