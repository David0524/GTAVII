/** What a batch of houses changed, by area: gone, new, redrawn (outline moved more than 0.3 m) and height only. For the makers of the fronts.
 *   npx tsx tools/pipeline/massing/diff.ts <before> <after> > list.md */
import { execFileSync } from 'node:child_process';
import { readChunk } from '../../../src/shared/chunkFormat';

type B = { id: number; x: number; z: number; ring: number[]; h: number; min: number };
function city(rev: string): Map<number, B> {
  const git = (...a: string[]) => execFileSync('git', a, { maxBuffer: 1 << 28 }), out = new Map<number, B>();
  for (const f of git('ls-tree', '-r', '--name-only', rev, '--', 'public/data/chunks').toString().trim().split('\n')) {
    const [i, j] = f.split('/').at(-1)!.replace('.bin', '').split('_').map(Number), b = git('show', `${rev}:${f}`);
    for (const h of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) {
      const ring = Array.from(h.rings[0], (v, k) => v + ((k % 2 ? j : i) + 0.5) * 200), n = ring.length / 2; let x = 0, z = 0; for (let k = 0; k < n; k++) { x += ring[k * 2] / n; z += ring[k * 2 + 1] / n; }
      out.set(h.id, { id: h.id, x, z, ring, h: h.height, min: h.minHeight });
    }
  }
  return out;
}
/** farthest corner of a from b's outline, both ways */
const off = (a: number[], b: number[]) => { const d = (p: number[], q: number[]) => { let m = 0; for (let i = 0; i < p.length; i += 2) { let n = 1e9; for (let k = 0, l = q.length - 2; k < q.length; l = k, k += 2) { const ex = q[k] - q[l], ez = q[k + 1] - q[l + 1], u = Math.max(0, Math.min(1, ((p[i] - q[l]) * ex + (p[i + 1] - q[l + 1]) * ez) / (ex * ex + ez * ez || 1))); n = Math.min(n, Math.hypot(p[i] - q[l] - u * ex, p[i + 1] - q[l + 1] - u * ez)); } m = Math.max(m, n); } return m; }; return Math.max(d(a, b), d(b, a)); };
/** streets are straight in the game's axes only roughly: good enough to sort a list */
const area = (b: B) => { const st = 23 + (-b.z - 33) / 80.4; const s = st < 27 ? (b.x > -130 ? '1 Madison Square' : '7 Chelsea') : b.x > -130 ? '6 Fifth and Madison' : st < 33.4 ? (b.x > -640 ? '3 Tenderloin' : '2 Herald and Penn') : st < 35 ? '2 Herald and Penn' : st < 40 ? '5 Garment' : '4 42nd Street / 8 Times Square'; return st >= 40 ? '4 42nd Street / 8 Times Square' : s; };
const [A, Z] = process.argv.slice(2, 4), a = city(A), z = city(Z), rows: [string, string, B, string][] = [];
for (const b of a.values()) if (!z.has(b.id)) rows.push([area(b), 'gone', b, '']);
for (const b of z.values()) { const o = a.get(b.id); if (!o) { rows.push([area(b), 'new', b, '']); continue; } const d = off(o.ring, b.ring), dh = b.h - o.h; if (d > 0.3) rows.push([area(b), 'redrawn', b, `by up to ${d.toFixed(1)} m${Math.abs(dh) > 0.3 ? `, was ${o.h.toFixed(1)} m high` : ''}`]); else if (Math.abs(dh) > 0.3) rows.push([area(b), 'height', b, `was ${o.h.toFixed(1)} m`]); }
console.log(`# Houses changed from ${A} to ${Z}\n\nMiddle of the outline in game meters, height above the street. Areas are sorted by position, so look at your neighbor's list too.`);
for (const s of [...new Set(rows.map((r) => r[0]))].sort()) { console.log(`\n## ${s}`); for (const k of ['gone', 'new', 'redrawn', 'height']) { const l = rows.filter((r) => r[0] === s && r[1] === k).sort((p, q) => p[2].id - q[2].id); if (l.length) console.log(`\n**${k}** (${l.length}): ${l.map(([, , b, t]) => `${b.id} (${b.x.toFixed(0)}, ${b.z.toFixed(0)}; ${b.h.toFixed(1)} m${t ? '; ' + t : ''})`).join(' · ')}`); } }
