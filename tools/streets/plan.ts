/**
 * A plan drawing of the map as the game has it: roadway, sidewalk, parks, plazas, buildings, street centerlines.
 *   npx tsx tools/streets/plan.ts <out.png> <minX> <minZ> <maxX> <maxZ> [pixels per meter] [--patch=<name of plan1974.ts>]
 * For checking the street plan against 1974 (docs/streets/STREETS_1974.md).
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { readChunk, GroundKind } from '../../src/shared/chunkFormat.ts';
import { CHUNK_SIZE } from '../../src/shared/geo.ts';

import { apply, PATCHES } from './plan1974';
const flag = process.argv.find((a) => a.startsWith('--patch='))?.slice(8), patch = flag ? apply(PATCHES[flag]) : null;
const [out, ...rest] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [x0, z0, x1, z1, k = 4] = rest.map(Number);
const COLOR: Record<number, string> = { [GroundKind.Road]: '#555', [GroundKind.Sidewalk]: '#cfcac0', [GroundKind.Park]: '#8db36f', [GroundKind.Plaza]: '#e0b080', [GroundKind.Lot]: '#b0a0c0' };
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const X = (x: number) => ((x - x0) * k).toFixed(1), Z = (z: number) => ((z - z0) * k).toFixed(1);
const ground: string[] = [], blocks: string[] = [], lines: string[] = [];
const path = (rings: Float32Array[], ox: number, oz: number) => rings.map((r) => {
  const p: string[] = []; for (let i = 0; i < r.length; i += 2) p.push(`${X(r[i] + ox)} ${Z(r[i + 1] + oz)}`); return `M${p.join('L')}Z`;
}).join('');
for (const c of world.chunks) {
  const buf = Buffer.from(patch?.chunks.get(c.key) ?? fs.readFileSync(`public/data/chunks/${c.key}.bin`)), d = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const ox = (d.i + 0.5) * CHUNK_SIZE, oz = (d.j + 0.5) * CHUNK_SIZE, h = CHUNK_SIZE;
  if (ox + h < x0 || ox - h > x1 || oz + h < z0 || oz - h > z1) continue;
  for (const g of d.ground) ground.push(`<path d="${path(g.rings, ox, oz)}" fill="${COLOR[g.kind] ?? '#f0f'}" fill-rule="evenodd"/>`);
  for (const b of d.buildings) if (b.minHeight < 3) blocks.push(`<path d="${path(b.rings, ox, oz)}" fill="#7a4a3a" stroke="#40251c" stroke-width=".6" fill-rule="evenodd"/>`);
}
for (const s of (patch?.streets ?? JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'))) as { n: string; o: number; p: number[]; g?: number }[]) {
  const p = s.p, q: string[] = []; for (let i = 0; i < p.length; i += 2) q.push(`${X(p[i])},${Z(p[i + 1])}`);
  if (s.o < 0) q.reverse();
  lines.push(`<polyline points="${q.join(' ')}" fill="none" stroke="${s.g ? '#08f' : s.o ? '#fd0' : '#0f8'}" stroke-width="2" marker-end="${s.o ? 'url(#a)' : ''}"/>`);
  const m = (p.length >> 2) * 2, x = p[m], z = p[m + 1];
  if (x > x0 && x < x1 && z > z0 && z < z1) lines.push(`<text x="${X(x)}" y="${Z(z)}" font-size="13" fill="#fff" stroke="#000" stroke-width="2.5" paint-order="stroke">${s.n || '(no name)'}</text>`);
}
for (const c of world.chunks) { const b = patch?.chunks.get(c.key) ?? fs.readFileSync(`public/data/chunks/${c.key}.bin`), d = readChunk(new Uint8Array(b).slice().buffer as ArrayBuffer), ox = (d.i + 0.5) * CHUNK_SIZE, oz = (d.j + 0.5) * CHUNK_SIZE; for (const q of d.paint) { const x = q.pts[0] + ox, z = q.pts[1] + oz; if (x > x0 - 20 && x < x1 + 20 && z > z0 - 20 && z < z1 + 20) { const p: string[] = []; for (let i = 0; i < q.pts.length; i += 2) p.push(`${X(q.pts[i] + ox)},${Z(q.pts[i + 1] + oz)}`); lines.unshift(`<polyline points="${p.join(' ')}" fill="none" stroke="#fff" stroke-width="${Math.max(1, q.width * k)}"/>`); } } }
const w = Math.round((x1 - x0) * k), h = Math.round((z1 - z0) * k);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#f30"/></marker></defs><rect width="100%" height="100%" fill="#fff"/>${ground.join('')}${blocks.join('')}${lines.join('')}</svg>`;
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h } });
await page.setContent(`<body style="margin:0">${svg}</body>`);
await page.screenshot({ path: out });
await browser.close();
console.log(out, w, h);
