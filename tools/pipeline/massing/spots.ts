/** Every place content/ names in the street or on a ground floor (a pair x, z or [x, z] / [x, y, z]), with the file and field it stands in. */
import fs from 'node:fs';
export interface Spot { x: number; z: number; at: string }
export function storySpots(root = 'content'): Spot[] {
  const out: Spot[] = [], num = (v: unknown): v is number => typeof v === 'number';
  const walk = (o: unknown, at: string) => {
    if (Array.isArray(o)) { if ((o.length === 2 || o.length === 3) && o.every(num) && Math.hypot(o[0], o[o.length - 1]) > 30 && !(o.length === 3 && Math.abs(o[1]) > 12)) out.push({ x: o[0], z: o[o.length - 1], at }); o.forEach((v, i) => walk(v, `${at}[${i}]`)); return; }
    if (!o || typeof o !== 'object') return; const r = o as Record<string, unknown>;
    if (num(r.x) && num(r.z) && !(num(r.y) && Math.abs(r.y) > 12)) out.push({ x: r.x, z: r.z, at });
    for (const [k, v] of Object.entries(r)) walk(v, `${at}.${k}`);
  };
  const dir = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = `${d}/${e.name}`; if (e.isDirectory()) { if (f !== `${root}/lights`) dir(f); /* lamp lists for the new renderer, taken from the drawn fronts: no places of the story */ } else if (f.endsWith('.json')) walk(JSON.parse(fs.readFileSync(f, 'utf8')), f); } };
  dir(root); return out;
}
type P = [number, number];
export const inRing = (x: number, z: number, r: readonly P[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const wallDist = (x: number, z: number, r: readonly P[]) => Math.min(...r.map((p, k) => { const c = r[(k + 1) % r.length], dx = c[0] - p[0], dz = c[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz); }));
