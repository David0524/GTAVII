/**
 * The two booths on the islands (docs/research/buildings/timessq.json, 1018.json): the recruiting station of 1946 near W 43rd Street, a box of stainless
 * steel and glass of 360 square feet (the city's press office, 1999); and the half-price ticket booth of June 1973 on Duffy Square, a work trailer inside
 * a light frame of pipes hung with white cloth in black letters. Lettering is narrative's: no seal on the one, not the other's real four letters.
 */
import type { BuildingSpec } from '../facade';
import type { MatKey } from '../kit';
import { begin, paint, rnd } from '../herald/mercys';
import { flat } from '../midtown42/boards';
import { ink } from '../midtown42/lettering';
import { bulbs, glow, TUBE, type P2, type V3 } from '../midtown42/theater';

const R: MatKey = 'roofkit', STEEL: V3 = [0.5, 0.51, 0.52], INKY: V3 = [0.02, 0.02, 0.022], CLOTH: V3 = [0.8, 0.79, 0.75];
/** four walls of a box, each looking out: south, east, north, west */
const around = (x0: number, x1: number, zn: number, zs: number): [P2, P2][] => [[[x0, zs], [x1, zs]], [[x1, zs], [x1, zn]], [[x1, zn], [x0, zn]], [[x0, zn], [x0, zs]]];
const common = (id: string, name: string, gameId: number, w: [P2, P2][], h: number): Omit<BuildingSpec, 'build'> => ({ id, name, address: '', gameId, bbox: [w[0][0][0], w[0][1][0], w[1][1][1], w[0][0][1]], collapse: 'bbox', floors: [{ kind: 'single', h }], cornice: { h: 0, proj: 0 }, roofH: h, reveal: 0.1, tint: {}, ownSigns: true, seat: [[(w[0][0][0] + w[0][1][0]) / 2, (w[0][0][1] + w[1][1][1]) / 2]], faces: w.map(([a, b]) => ({ a, b, kind: 'street' as const })), keepFar: true });
const shade = (w: [P2, P2][], h: number): NonNullable<BuildingSpec['proxy']> => (k, oy, t) => { for (const [a, b] of w) { const { fr, L } = t.frameFor(a, b, oy); k.f = fr; k.wall('shadow', 0, L, -0.4, h, -0.05); } k.worldPoly('shadow', w.map(([[x, z]]): V3 => [x, oy + h - 0.05, z]), [0, 1, 0]); };

const POST = around(-594.6, -589.4, -1621.3, -1614.9), PH = 3.1;
const recruiting: BuildingSpec = { ...common('recruiting', 'Recruiting station', 3966, POST, PH), collapse: 'faces', cut: { ring: [-594.6, -1614.9, -589.4, -1614.9, -589.4, -1621.3, -594.6, -1621.3], h: PH }, proxy: shade(POST, PH), build: (k, oy, lod, t) => {
  POST.forEach(([a, b], fi) => { begin(k, lod, t, 1946 + fi); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; paint(STEEL, 0.85); k.wall(R, 0, L, -0.5, 0.85); paint(STEEL, 1); k.wall(R, 0, L, 2.3, PH);
    const n = Math.round(L / 1.3), w = L / n; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w, door = fi === 0 && i === 1; k.rgb = t.glassRGB(true, rnd(), w / 2, 99, 1.45); k.uvMap = (s, y) => [s - c, y - 0.85]; k.wall('glass', i * w, (i + 1) * w, door ? 0.1 : 0.85, 2.3, door ? 0.03 : 0); k.rgb = null; k.uvMap = null; }
    glow(k, [L / 2, 1.6, 0.05], [L / 2, 0, 0], [0, 0.7, 0], [0, 0, 1], [0.8, 0.86, 0.8], 0.5); // (tubes on the ceiling behind the glass)
    if (lod < 2) { paint(STEEL, 0.9); for (let i = 0; i <= n; i++) { const s = Math.min(L - 0.04, Math.max(0.04, i * w)); k.box(R, s - 0.04, s + 0.04, 0.1, 2.3, 0, 0.06, ['back', 'top', 'bottom']); } for (const y of [0.3, 0.55]) k.box(R, 0, L, y, y + 0.03, 0, 0.03, ['back']); }
    paint(STEEL, 1); k.box(R, -0.25, L + 0.25, 2.28, 2.36, 0, 0.3, ['back'], 1, 0.7); if (lod < 2) ink(k, 'U.S. ARMED FORCES', L / 2, 2.74, 0.03, 0.25, L - 0.5, { face: 'gothic', ink: INKY }, lod, R); if (lod < 2 || !(fi % 2)) ink(k, 'RECRUITING', L / 2, 2.43, 0.03, 0.23, L - 0.5, { face: 'gothic', ink: INKY }, lod, R); k.resetState(); });
  k.rgb = [0.2, 0.2, 0.2]; k.worldPoly(R, POST.map(([[x, z]]): V3 => [x, oy + PH, z]), [0, 1, 0]); k.rgb = null; k.resetState(); } };

const VAN = around(-633.2, -626.6, -1926.6, -1923.9), PIPES = around(-635.4, -624.4, -1928.4, -1922.1), TOP = 6.3;
const tickets: BuildingSpec = { ...common('ticket_booth', 'Half-price tickets, Duffy Square', 920220, PIPES, TOP), host: [-605, -1850], proxy: shade(VAN, 2.9), build: (k, oy, lod, t) => {
  VAN.forEach(([a, b], fi) => { begin(k, lod, t, 1973 + fi); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; paint([0.55, 0.55, 0.52], 0.85); k.wall(R, 0, L, 0.35, 2.9); paint(INKY, 1); k.wall(R, 0, L, -0.3, 0.35, -0.2);
    if (fi === 0) for (let i = 0; i < 4; i++) { const c = ((i + 0.5) * L) / 4; paint([0.95, 0.85, 0.6], 1); k.wall('globe', c - 0.42, c + 0.42, 1.05, 1.95, 0.02); paint(STEEL, 0.8); k.box(R, c - 0.5, c + 0.5, 0.95, 1.05, 0, 0.28, ['back']); glow(k, [c, 1.5, 0.05], [0.42, 0, 0], [0, 0.45, 0], [0, 0, 1], [0.95, 0.85, 0.6], 0.8); } k.resetState(); });
  k.rgb = [0.4, 0.4, 0.38]; k.worldPoly(R, VAN.map(([[x, z]]): V3 => [x, oy + 2.9, z]), [0, 1, 0]); k.rgb = null;
  PIPES.forEach(([a, b], fi) => { begin(k, lod, t, 625 + fi); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; const n = Math.round(L / 2.75), w = L / n; paint(STEEL, 0.9); for (let i = 0; i <= n; i++) k.bar(R, [i * w, -0.2, 0], [i * w, TOP + 0.3, 0], 0.06); if (lod < 2) for (const y of [2.65, TOP]) k.bar(R, [0, y, 0], [L, y, 0], 0.05);
    // white cloth in two rows, the upper letters twice the lower
    k.uvMap = () => [0, 0]; for (let i = 0; i < n; i++) for (const [p, q] of [[2.75, 4.0], [4.12, TOP - 0.08]]) { const v = 0.9 + rnd() * 0.1; flat(k, 0, 0, [[i * w + 0.08, p], [(i + 1) * w - 0.08, p], [(i + 1) * w - 0.08, q], [i * w + 0.08, q]], 0.03, [CLOTH[0] * v * 0.7, CLOTH[1] * v * 0.7, CLOTH[2] * v * 0.7]); } k.uvMap = null;
    if (lod === 2 && fi) { k.resetState(); return; } ink(k, 'HALF PRICE', L / 2, 4.45, 0.06, 1.45, L - 0.6, { face: 'gothic', ink: INKY }, lod); if (lod < 2) ink(k, "TODAY'S SHOWS", L / 2, 3.0, 0.06, 0.74, L - 0.6, { face: 'gothic', ink: INKY }, lod); if (lod < 2) bulbs(k, 0.3, L - 0.3, 2.6, 0.05, 0.9, 0.06, lod); glow(k, [L / 2, 2.6, 0.2], [L / 2, 0, 0], [0, 0, 0.1], [0, -1, 0], TUBE.white, 1.2); k.resetState(); }); } };
export const BOOTHS: Record<string, BuildingSpec> = { recruiting, ticket_booth: tickets };
