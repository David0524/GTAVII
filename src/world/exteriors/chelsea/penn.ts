/** Penn South, 1962: the towers of the garment workers' cooperative between Eighth and Ninth Avenue, W 23rd to W 28th (records: building research 747, 749, 751).
 *  By the city's 1980s photographs: crosses of dark red-brown brick standing free in planted grounds, a pale concrete line at every floor, wide metal windows, and at
 *  the corners of every arm a stack of balconies with pale slabs and dark rails, longer ones on the top three floors. Outlines and heights are the city's survey.
 *  Not known: the entrances (assumed: a glazed door under a thin concrete hood, where interiors' lobbies and the story's two homes have theirs) and what stood on the
 *  roofs beyond the lift house. */
import type { BuildingSpec } from '../facade';
import { farOnly } from '../farKit';
import type { Kit } from '../kit';
import { begin, paint, plain, rnd, soot, sub, wallWith, win, type P2, type V3, type Win } from './parts';

/** game id: height, outline (x, z …), so ordered that a wall's outward side is on its right hand's (-tz, tx) */
const RINGS: Record<number, [number, number[]]> = {
  109: [60.0, [-963.91, -171.94, -968.18, -158.54, -954.5, -154.12, -956.17, -148.88, -956.89, -149.11, -962.82, -130.47, -962.23, -130.28, -963.89, -125.09, -977.43, -129.46, -981.77, -115.84, -971.23, -112.44, -971.88, -110.41, -970.85, -110.08, -973.6, -101.44, -963.09, -98.05, -960.33, -106.73, -959.18, -106.35, -958.46, -108.61, -944.65, -104.15, -940.46, -117.31, -951.23, -120.79, -950.55, -122.95, -951.65, -123.31, -948.6, -132.86, -945.55, -131.88, -943.73, -137.6, -946.78, -138.59, -943.67, -148.34, -942.58, -147.98, -941.91, -150.09, -931.15, -146.61, -926.92, -159.89, -940.53, -164.28, -939.87, -166.36, -941.14, -166.77, -938.4, -175.37, -948.71, -178.7, -951.43, -170.16, -952.69, -170.57, -953.34, -168.53]],
  551: [59.5, [-923.79, -419.78, -923.76, -410.56, -925.12, -410.56, -925.12, -408.39, -936.16, -408.38, -936.1, -394.33, -921.85, -394.34, -921.83, -388.74, -922.55, -388.74, -922.47, -369.36, -921.76, -369.36, -921.74, -363.82, -935.99, -363.81, -935.93, -349.75, -924.71, -349.76, -924.7, -347.36, -923.51, -347.36, -923.48, -338.19, -912.62, -338.19, -912.65, -347.46, -911.37, -347.46, -911.38, -349.53, -896.99, -349.54, -897.04, -363.67, -908.35, -363.67, -908.36, -366.01, -909.85, -366.01, -909.95, -392.29, -908.46, -392.29, -908.47, -394.35, -897.16, -394.36, -897.21, -408.36, -911.51, -408.35, -911.52, -410.55, -912.87, -410.55, -912.9, -419.79]],
  1137: [59.8, [-923.2, -253.21, -923.16, -242.15, -925.56, -242.15, -925.56, -240.74, -935.13, -240.74, -935.09, -229.93, -925.36, -229.93, -925.36, -228.7, -923.01, -228.7, -922.96, -213.94, -915.9, -213.95, -915.9, -214.34, -908.87, -214.35, -908.91, -225.48, -906.9, -225.49, -906.91, -226.66, -895.16, -226.67, -895.2, -238.21, -902.14, -238.21, -902.15, -241.24, -905.77, -249.87, -909.01, -248.55, -909.03, -253.22]],
  2093: [59.2, [-1048.18, -177.6, -1058.62, -174.23, -1056.17, -166.67, -1057.33, -166.3, -1056.6, -164.08, -1070.39, -159.63, -1066.1, -146.4, -1055.24, -149.9, -1054.55, -147.77, -1053.4, -148.14, -1050.17, -138.17, -1053.33, -137.15, -1051.7, -132.12, -1048.54, -133.13, -1045.38, -123.4, -1046.51, -123.03, -1045.79, -120.81, -1056.41, -117.39, -1052.07, -103.98, -1038.39, -108.39, -1037.68, -106.21, -1036.49, -106.59, -1033.69, -97.95, -1023.33, -101.28, -1026.14, -109.95, -1024.88, -110.36, -1025.65, -112.74, -1014.99, -116.18, -1019.28, -129.43, -1033.2, -124.94, -1034.91, -130.21, -1034.16, -130.45, -1040.09, -148.77, -1041.02, -148.47, -1042.82, -154.03, -1029.02, -158.48, -1033.32, -171.76, -1043.84, -168.36, -1044.51, -170.43, -1045.73, -170.04]],
  3181: [60.1, [-1121.38, -86.78, -1121.39, -75.59, -1123.6, -75.6, -1123.61, -74.36, -1133.15, -74.4, -1133.16, -63.43, -1123.46, -63.39, -1123.46, -62.2, -1121.31, -62.19, -1121.33, -48.07, -1107.04, -48.01, -1107.02, -59.01, -1104.92, -59, -1104.92, -60.27, -1093.44, -60.22, -1093.42, -71.63, -1105.18, -71.68, -1105.18, -72.76, -1107.5, -72.77, -1107.48, -86.71]],
  802: [64.3, [-1019.56, -407.25, -1019.52, -397.56, -1018.81, -397.56, -1018.79, -391.89, -1033.05, -391.87, -1032.99, -377.8, -1021.85, -377.81, -1021.84, -375.47, -1020.49, -375.47, -1020.45, -366.52, -1009.58, -366.53, -1009.62, -375.48, -1008.51, -375.49, -1008.52, -377.89, -994.02, -377.9, -994.08, -391.95, -1005.4, -391.94, -1005.4, -394.06, -1006.53, -394.06, -1006.58, -404.28, -1003.34, -404.29, -1003.35, -407.24]],
  2541: [59.9, [-1113.9, -251.93, -1113.89, -253.47, -1117.15, -253.5, -1117.18, -243.97, -1118.5, -243.98, -1118.51, -241.74, -1132.67, -241.84, -1132.72, -227.73, -1121.77, -227.65, -1121.77, -225.46, -1120.3, -225.45, -1120.35, -213.7, -1116.57, -213.68, -1116.56, -215.34, -1112.98, -215.31, -1112.99, -213.7, -1109.25, -213.67, -1109.21, -224.47, -1105.11, -224.44, -1105.11, -223.24, -1101.79, -223.22, -1101.77, -227.86, -1093.97, -227.8, -1093.92, -241.6, -1105.18, -241.68, -1105.17, -244.02, -1106.6, -244.03, -1106.56, -253.53, -1109.68, -253.56, -1109.68, -251.9]],
  3180: [59.2, [-1106.88, -368.38, -1117.72, -368.24, -1117.58, -359.3, -1118.95, -359.29, -1118.91, -357.04, -1133.34, -356.85, -1133.11, -342.96, -1121.97, -343.11, -1121.93, -340.48, -1120.81, -340.49, -1120.65, -330.73, -1123.78, -330.69, -1123.69, -324.69, -1120.79, -324.72, -1120.62, -314.42, -1122.07, -314.41, -1122.04, -312.25, -1133.06, -312.11, -1132.83, -297.96, -1118.7, -298.14, -1118.66, -295.79, -1117.53, -295.8, -1117.38, -286.57, -1106.57, -286.7, -1106.72, -295.94, -1105.34, -295.96, -1105.38, -298.42, -1093.98, -298.57, -1094.2, -312.17, -1108.45, -311.99, -1108.54, -317.82, -1107.83, -317.83, -1108.14, -337.05, -1108.59, -337.05, -1108.68, -342.72, -1094.11, -342.9, -1094.33, -356.89, -1105.45, -356.75, -1105.48, -359.07, -1106.74, -359.06]],
  1047: [59.3, [-1003.36, -409.97, -1006.81, -409.96, -1006.85, -420.28, -1005.4, -420.29, -1005.41, -422.55, -994.19, -422.56, -994.25, -436.69, -1008.51, -436.67, -1008.52, -438.88, -1009.95, -438.88, -1009.99, -447.88, -1021.05, -447.86, -1021.01, -438.87, -1022.13, -438.86, -1022.12, -436.66, -1033.17, -436.65, -1033.11, -422.42, -1018.75, -422.44, -1018.73, -416.95, -1019.6, -416.95, -1019.56, -407.25, -1003.35, -407.24]],
  1648: [63.6, [-1119.01, -488.39, -1119, -488.24, -1118.96, -483.17, -1120.09, -483.16, -1120.07, -480.58, -1132.89, -480.51, -1134.9, -480.5, -1134.9, -479.39, -1134.84, -473.03, -1134.79, -466.62, -1123.24, -466.68, -1123.22, -464.47, -1121.83, -464.48, -1121.82, -462.78, -1121.73, -452.64, -1110.48, -452.7, -1110.58, -464.38, -1110.58, -464.56, -1109.28, -464.57, -1109.3, -466.66, -1099.09, -466.72, -1095.36, -466.74, -1095.37, -467.91, -1095.48, -480.97, -1100.52, -480.94, -1106.5, -480.91, -1106.51, -483, -1107.83, -482.99, -1107.91, -492.95, -1110.56, -492.94, -1110.83, -492.94, -1111.07, -492.93, -1111.08, -493.5, -1115.53, -493.48, -1115.53, -492.91, -1119.04, -492.89]],
  2015: [65.0, [-923.8, -492.68, -923.76, -481.66, -925.79, -481.66, -925.78, -480.4, -932.16, -480.39, -937.4, -480.39, -937.35, -469.13, -925.61, -469.13, -925.61, -467.86, -923.44, -467.86, -923.38, -453.89, -909.26, -453.9, -909.3, -464.94, -907.13, -464.95, -907.14, -466.25, -897.62, -466.26, -897.66, -477.08, -907.24, -477.08, -907.25, -478.45, -909.4, -478.44, -909.42, -482.62, -909.46, -492.69]],
};
const N = 21, G0 = 3.0, SLAB: V3 = [0.36, 0.335, 0.29], RAIL: V3 = [0.055, 0.052, 0.048], FRAME: V3 = [0.3, 0.3, 0.29], BRICK: [number, number, number] = [0.575, 0.68, 0.7], FAR: V3 = [0.158, 0.106, 0.081];
/** entrances by game id: middle (x, z), width and level of interiors' door (public/data/interiors/index.json). The opening is as high as theirs and holds only clear glass */
const DOORS: Record<number, [number, number, number, number][]> = {
  109: [[-955.34, -107.6, 0.95, -6.45]], 551: [[-909.9, -379.15, 1.6, -3.85], [-921.37, -419.78, 0.95, -3.87]], 1137: [[-916.11, -253.21, 1.6, -4.8], [-919.54, -213.95, 0.95, -5]],
  2093: [[-1054.07, -175.7, 0.95, -6.69]], 3181: [[-1116.69, -48.05, 0.95, -7.6]], 3180: [[-1112.05, -286.63, 0.95, -5.51]],
};
interface Door { c: number; w: number; y0: number; y1: number }
interface Edge { a: P2; b: P2; L: number; /** turns outward at its start and end */ ca: boolean; cb: boolean }
function edges(ring: number[]): Edge[] {
  const n = ring.length / 2, p = Array.from({ length: n }, (_, i): P2 => [ring[i * 2], ring[i * 2 + 1]]), turn = (i: number) => { const a = p[(i + n - 1) % n], b = p[i % n], c = p[(i + 1) % n]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0; };
  return p.map((a, i) => { const b = p[(i + 1) % n]; return { a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]), ca: turn(i), cb: turn(i + 1) }; });
}
const near = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.4;

function tower(id: number, joined?: number): BuildingSpec {
  const [H, ring] = RINGS[id], all = edges(ring), other = joined ? edges(RINGS[joined][1]) : [], es = all.filter((e) => !other.some((o) => near(o.a, e.b) && near(o.b, e.a))), xs = ring.filter((_, i) => !(i % 2)), zs = ring.filter((_, i) => i % 2), FL = (H - G0 - 1.0) / (N - 1), Y = (n: number) => (n ? G0 + (n - 1) * FL : 0);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  // an arm's end is a wall of 9 m and more between two outward corners; the balconies hang on its flanks, against those corners
  const isEnd = (e: Edge) => e.ca && e.cb && e.L > 9, at = (i: number) => all[(i + all.length) % all.length];
  const stack = (e: Edge): -1 | 0 | 1 => { const i = all.indexOf(e); return e.L < 5.5 || isEnd(e) ? 0 : isEnd(at(i - 1)) ? -1 : isEnd(at(i + 1)) ? 1 : 0; };
  const roomy = (e: Edge, st: number) => { const a = st < 0 ? 4.1 : 0.5, b = e.L - (st > 0 ? 4.1 : 0.5), n = Math.floor((b - a) / 2.9), W = (b - a) / Math.max(1, n); return b - a < 1.5 ? [] : Array.from({ length: Math.max(1, n) }, (_, i) => ({ c: a + (i + 0.5) * W, w: n > 2 && i % 3 === 1 ? 0.8 : Math.min(1.75, W - 0.7) })); };
  const lift = (k: Kit, m: 'brick' | 'paint') => { k.box(m, -5, 5, H, H + 4.6, -3.6, 3.6, ['bottom'], 0.9, 0.9); };
  const mid = (oy: number) => ({ ox: cx, oy, oz: cz, tx: 1, tz: 0, nx: 0, nz: 1 });
  const doorsOn = (e: Edge, oy: number): Door[] => (DOORS[id] ?? []).flatMap(([x, z, w, y]) => { const tx = (e.b[0] - e.a[0]) / e.L, tz = (e.b[1] - e.a[1]) / e.L, c = (x - e.a[0]) * tx + (z - e.a[1]) * tz, d = (z - e.a[1]) * tx - (x - e.a[0]) * tz; return c > 0 && c < e.L && Math.abs(d) < 0.4 ? [{ c, w, y0: y - oy, y1: Math.min(G0 - 0.02, y - oy + 2.9) }] : []; }).sort((a, b) => a.c - b.c);
  return {
    id: `ch${id}`, name: 'Penn South', address: 'Penn South, West 23rd to 28th Street', gameId: id, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: H }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0.12, blades: [], ownSigns: true, ownFar: true, tint: { brick: BRICK },
    faces: es.filter((e) => e.L > 0.05).map((e) => ({ a: e.a, b: e.b, kind: 'street' as const, bay: 2.9, margin: 0.4 })),
    build: (k, oy, lod, t, part) => {
      begin(k, lod, t, id);
      if (part === 'distant') { const far = farOnly(k, FAR); for (const e of es) { k.f = t.frameFor(e.a, e.b, oy).fr; k.col = FAR; k.grime = 1; if (e.L < 2.4) k.wall('paint', 0, e.L, -0.6, H, 0); else { const n = Math.max(1, Math.round(e.L / 2.9)); k.wall('paint', 0, e.L, -0.6, 0.4, 0); far.windows(0, e.L, 0.4, H - 0.4, N, n, false); k.col = SLAB; k.wall('paint', 0, e.L, H - 0.4, H, 0); } } k.col = FAR; k.f = mid(oy); lift(k, 'paint'); k.resetState(); return; }
      const P = plain();
      // Low: from the sixth floor up the wall with its windows drawn in the shader, as the far version has it: two triangles a wall in place of some hundred
      const REAL = lod === 2 ? 5 : N; let cell = id % 40;
      const drawnWall = (L: number) => { const y0 = Y(REAL), y1 = H - 0.24, x0 = 64 * (cell++ % 60), c = Math.max(1, Math.round(L / 2.9)), win = L >= 2.4; paint(FAR, 1); k.uvMap = (q, y) => (win ? [x0 + (q / L) * c, 400 + ((y - y0) / (y1 - y0)) * (N - REAL)] : [0, -5]); k.wall('farwall', 0, L, y0, y1, 0); k.uvMap = null; };
      const foot = (L: number, ds: Door[]) => { let q = 0; for (const o of ds) { k.wall('brick', q, o.c - o.w / 2, -1.2, 0, 0); k.wall('brick', o.c - o.w / 2, o.c + o.w / 2, -1.2, Math.min(0, o.y0), 0); q = o.c + o.w / 2; } k.wall('brick', q, L, -1.2, 0, 0); };
      const pane = (a: number, b: number, y0: number, y1: number, d: number, on: boolean, blind: number) => { const c = (a + b) / 2; k.col = null; k.grime = 1; k.rgb = t.glassRGB(on, rnd(), (b - a) / 2, blind, 0); k.uvMap = (x, y) => [x - c, y - y0]; k.wall('glass', a, b, y0, y1, d); k.rgb = null; k.uvMap = null; };
      const flatWins = (w: Win[]) => { for (const q of w) pane(q.c - q.w / 2, q.c + q.w / 2, q.y0, q.y1, 0.012, rnd() < 0.38, 99); };
      const entrance = (o: Door) => { const a = o.c - o.w / 2, b = o.c + o.w / 2; k.col = null; k.grime = 1; if (lod < 2) k.wall('clearglass', a, b, Math.min(0, o.y0), o.y1, 0); /* (Low: an open doorway, one draw less) */
        paint(FRAME, 0.9); for (const [p, q] of [[a - 0.12, a], [b, b + 0.12]]) k.box('paint', p, q, o.y0, o.y1, 0, 0.07, ['back'], 0.9, 0.6); k.box('paint', a - 0.12, b + 0.12, o.y1, o.y1 + 0.1, 0, 0.07, ['back'], 0.9, 0.6); k.wall('paint', a, b, o.y0 + 2.25, o.y0 + 2.33, 0.03);
        paint(SLAB, 1); k.box('paint', o.c - 1.7, o.c + 1.7, o.y1 + 0.1, o.y1 + 0.26, 0, 1.5, ['back'], 0.95, 0.5); paint(null, 1); };
      for (const e of es) {
        k.f = t.frameFor(e.a, e.b, oy).fr; const st = stack(e), cols = e.L < 2.4 ? [] : roomy(e, st), doors = doorsOn(e, oy), deep = lod === 0 ? 5 : doors.length ? 1 : 0, by = st < 0 ? 0.15 : e.L - 3.75;
        const holes = (n: number): Win[] => { const w = cols.map((q): Win => ({ c: q.c, w: q.w, y0: Y(n) + (q.w < 1 ? 1.35 : 0.85), y1: Y(n) + 2.3 })); if (st && n) w.push({ c: by + 1.8, w: 2.5, y0: Y(n) + 0.14, y1: Y(n) + 2.3 }); return n ? w : w.filter((q) => !doors.some((o) => Math.abs(o.c - q.c) < o.w / 2 + q.w / 2 + 0.55)); };
        paint(null, 0.92); foot(e.L, doors); if (lod === 2) { k.wall('brick', 0, e.L, Y(deep), Y(REAL), 0); drawnWall(e.L); } else if (Y(deep) < H) k.wall('brick', 0, e.L, Y(deep), H, 0); for (let n = 0; n < deep; n++) { paint(null, 0.92); const w = holes(n); if (n || !doors.length) wallWith('brick', 0, e.L, Y(n), Y(n + 1), w); else { let q0 = 0; for (const o of [...doors, null]) { const a = q0, b = o ? o.c - o.w / 2 : e.L; wallWith('brick', a, b, 0, G0, w.filter((q) => q.c > a && q.c < b)); if (o) { k.wall('brick', b, b + o.w, o.y1, G0, 0); q0 = b + o.w; } } } if (lod < 2) for (const q of w) win(q, 'brick', 0, 0.13, 0.38); else flatWins(w); }
        for (const o of doors) entrance(o);
        // the floor lines and the coping
        paint(SLAB, 0.85); for (let n = 1; n <= N; n++) { if (n > REAL && n < N && e.L < 5) continue; const y = n < N ? Y(n) : H - 0.24; k.wall(P, 0, e.L, y - 0.1, y + (n < N ? 0.12 : 0.26), 0.045); }
        // the windows: a metal frame with a rail between a fixed light and a sliding one
        for (let n = deep; n < REAL; n++) for (const q of holes(n)) {
          const a = q.c - q.w / 2, b = q.c + q.w / 2, on = rnd() < 0.38, s = rnd(), h = q.y1 - q.y0; if (lod < 2) { paint(FRAME, 0.9); k.wall(P, a - 0.05, b + 0.05, q.y0 - 0.06, q.y1 + 0.05, 0.03); }
          k.col = null; k.grime = 1; k.rgb = t.glassRGB(on, s, q.w / 2, rnd() < 0.5 ? h * (0.25 + rnd() * 0.6) : 99, 0); k.uvMap = (x, y) => [x - q.c, y - q.y0]; k.wall('glass', a, b, q.y0, q.y1, 0.055); k.rgb = null; k.uvMap = null;
          if (lod < 2 && q.w > 1.2) { paint(FRAME, 0.9); k.wall(P, q.c - 0.03, q.c + 0.03, q.y0, q.y1, 0.075); }
          if (lod < 2 && n > 0 && q.w > 1.2 && q.w < 2 && rnd() < 0.14) { paint([0.42, 0.41, 0.37], 0.85); k.box(P, a + 0.06, a + 0.72, q.y0, q.y0 + 0.42, 0.04, 0.36, ['back'], 0.9, 0.5); }
        }
        if (lod < 2 && e.L > 4) { paint(null, 1); soot(0.1, e.L - 0.1, H - 0.3, 3.2, 0.5, 0, 2.6); for (let n = 3; n < N; n += 3) soot(0.1, e.L - 0.1, Y(n) - 0.1, 1.5, 0.3, 0, 3.2); }
        // the balconies
        if (st) for (let n = 1; n < N; n++) {
          const big = n >= N - 3, x0 = st < 0 ? 0.05 : Math.max(0.05, e.L - (big ? 5.6 : 3.7)), x1 = st < 0 ? Math.min(e.L - 0.05, big ? 5.6 : 3.7) : e.L - 0.05, D = big ? 1.65 : 1.4, y = Y(n), f = k.f;
          paint(SLAB, 1); k.box(P, x0, x1, y - 0.12, y + 0.08, 0, D, lod === 2 ? ['back', 'bottom', 'top', ...(n < 8 ? [] : ['left', 'right'])] : ['back'], 0.95, 0.5); if (lod === 2) { k.poly('paint', [[x0, y - 0.12, 0], [x1, y - 0.12, 0], [x1, y - 0.12, D], [x0, y - 0.12, D]], [0, -0.35, 0.94], 0.4); /* (shaded like a wall: parts.ts, balcony) */ paint(RAIL, 1); k.wall('paint', x0, x1, y + 0.72, y + 0.98, D - 0.05); continue; }
          for (const [p, q] of [[[x0 + 0.05, 0], [x0 + 0.05, D - 0.05]], [[x0 + 0.05, D - 0.05], [x1 - 0.05, D - 0.05]], [[x1 - 0.05, D - 0.05], [x1 - 0.05, 0]]] as [P2, P2][]) {
            const { fr, len } = sub(f, p, q); k.f = fr; paint(null, 0.9); k.wall('iron', 0, len, y + 1.0, y + 1.07, 0); k.wall('wire', 0, len, y + 0.16, y + 0.2, 0); const m = Math.max(1, Math.round(len / (lod ? (n < 8 ? 0.5 : 0.95) : n < 9 ? 0.16 : 0.45))), bw = lod ? 0.03 : 0.018; for (let i = 0; i <= m; i++) { const s = Math.min(len - bw, Math.max(0, (i * len) / m - bw / 2)); k.wall('wire', s, s + bw, y + 0.08, y + 1.0, 0); } k.f = f;
          }
        }
      }
      paint(null, 1); k.f = mid(oy); if (id !== joined) lift(k, 'brick'); k.resetState();
    },
    proxy: (k, oy, t) => { for (const e of es) { k.f = t.frameFor(e.a, e.b, oy).fr; k.wall('shadow', 0, e.L, -0.6, H, -0.3); const st = stack(e); if (st) { const x0 = st < 0 ? 0.05 : e.L - 3.7; for (let n = 1; n < N; n++) k.wall('shadowiron' /* the balconies' slabs: with the fine casters, not past CAST_FINE */, x0, x0 + 3.65, Y(n) - 0.1, Y(n) + 0.06, 1.3); } } },
  };
}
const A = (id: number, joined?: number) => tower(id, joined);
export const PENN_SOUTH: BuildingSpec[] = [A(109), A(2093), A(1137), A(2541), A(3181), A(551), A(3180), A(802, 1047), A(1047, 802), A(1648), A(2015)];
export const PENN_GROUPS: Record<string, string[]> = { ch_penn_w: ['ch3181', 'ch2541'], ch_penn_24w: ['ch2093'], ch_penn_24e: ['ch109', 'ch1137'], ch_penn_27e: ['ch551'], ch_penn_27m: ['ch802', 'ch1047'], ch_penn_27w: ['ch3180'], ch_penn_28: ['ch1648', 'ch2015'] };
