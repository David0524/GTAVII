/**
 * The head mesh's bottom edge against our neck, all round (oversight on boards 161/162: notches in the silhouette, a saw-tooth
 * nape): per 15 deg, the edge's height, how far it stands off our skin there (mm, + proud, - inside) in the bind pose and as
 * posed (idle; head turned 40 deg), how jagged it is (height change to the next edge vertex) and how far the two skins' joint
 * weights differ at the seam.
 * (Front rows with radius > 100 mm are the mouth's and eyes' open edges, not the neck. Vertices only: triangles dipping
 * through each other between them do not show here; look at ?neckdbg.)
 *   npx tsx tools/characters/neck-ring.ts [ids] [--base http://localhost:5796] [--json out.json]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ids = args[0] && !args[0].startsWith('--') ? args[0].split(',') : ['char.delphine_moore', 'char.nora_finch', 'char.carl_mayhew', 'char.ruth_calloway', 'char.teddy_arce'];
let base = opt('base', ''), srv: ReturnType<typeof spawn> | null = null;
if (!base) { srv = spawn('npx', ['vite', '--port', '5788', '--strictPort', '--bypass-lock'], { stdio: 'ignore', detached: true }); base = 'http://localhost:5788'; await new Promise((r) => setTimeout(r, 5000)); }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PAGE = `(async (turn) => {
  let H, Bm; window.__charScene.traverse((o) => { if (!o.isMesh) return; const a = o.geometry.attributes; if (a.hedge && !H) H = o; else if (a.m1 && a.slot && a.skinIndex && (!Bm || a.position.count > Bm.geometry.attributes.position.count)) Bm = o; });
  if (!H || !Bm) return { err: 'meshes', H: !!H, B: !!Bm };
  window.__charScene.updateMatrixWorld(true);
  const V = H.position.constructor, get = (m, v, posed) => { const p = new V().fromBufferAttribute(m.geometry.attributes.position, v); if (posed) m.applyBoneTransform(v, p); return p; };
  const bones = H.skeleton.bones, neck = bones.findIndex((x) => x.name === 'neck_01'), headB = bones.findIndex((x) => x.name === 'Head'); if (turn) { bones[neck].rotation.y += turn * 0.4; bones[headB].rotation.y += turn * 0.6; bones[0].updateMatrixWorld(true); }
  // the head's open edges below its middle
  const HA = H.geometry.attributes, I = H.geometry.index, key = (m, v) => { const p = m.geometry.attributes.position; return [p.getX(v), p.getY(v), p.getZ(v)].map((x) => Math.round(x * 2e4)).join(); };
  const E = new Map(); let ymin = 9, ymax = -9; const hk = HA.hkind;
  for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; for (let e = 0; e < 3; e++) { const a = t[e], c = t[(e + 1) % 3], ka = key(H, a), kc = key(H, c), k = ka < kc ? ka + '|' + kc : kc + '|' + ka; const x = E.get(k); if (x) x.n++; else E.set(k, { n: 1, a, c }); } for (const v of t) { ymin = Math.min(ymin, HA.position.getY(v)); ymax = Math.max(ymax, HA.position.getY(v)); } }
  const nb = Bm.skeleton.boneInverses[neck].clone().invert().elements, ax = nb[12], az = nb[14];
  const open = [...E.values()].filter((x) => x.n === 1 && Math.max(HA.position.getY(x.a), HA.position.getY(x.c)) < ymin + (ymax - ymin) * 0.3), vs = [...new Set(open.flatMap((x) => [x.a, x.c]))];
  // our neck's skin triangles near the edge
  const BA = Bm.geometry.attributes, BI = Bm.geometry.index, T = []; const lo = ymin - 0.05, hi = ymin + 0.1;
  for (let i = 0; i < BI.count; i += 3) { const t = [BI.getX(i), BI.getX(i + 1), BI.getX(i + 2)]; if (t.every((v) => BA.m1.getX(v) === 0 && BA.position.getY(v) > lo && BA.position.getY(v) < hi && Math.hypot(BA.position.getX(v) - ax, BA.position.getZ(v) - az) < 0.16)) T.push(t); }
  const wt = (m, v) => { const o = {}; for (let c = 0; c < 4; c++) { const w = m.geometry.attributes.skinWeight.getComponent(v, c); if (w > 0.01) { const n = m.skeleton.bones[m.geometry.attributes.skinIndex.getComponent(v, c)].name; o[n] = (o[n] ?? 0) + w; } } return o; };
  const out = {};
  for (const mode of ['bind', 'posed']) {
    const posed = mode === 'posed', P = T.map((t) => t.map((v) => get(Bm, v, posed)));
    out[mode] = vs.map((v) => { const p = get(H, v, posed), r0 = get(H, v, false); let best = 9, sg = 0, bt = 0; 
      P.forEach((q, i) => { const e1 = q[1].clone().sub(q[0]), e2 = q[2].clone().sub(q[0]), n = e1.clone().cross(e2); if (n.lengthSq() < 1e-14) return; n.normalize(); const d = p.clone().sub(q[0]), h = d.dot(n), f = d.clone().addScaledVector(n, -h); const d00 = e1.dot(e1), d01 = e1.dot(e2), d11 = e2.dot(e2), d20 = f.dot(e1), d21 = f.dot(e2), dn = d00 * d11 - d01 * d01; let u = (d11 * d20 - d01 * d21) / dn, w = (d00 * d21 - d01 * d20) / dn; const ins = u >= -0.02 && w >= -0.02 && u + w <= 1.02; let dist = Math.abs(h); if (!ins) { u = Math.max(0, Math.min(1, u)); w = Math.max(0, Math.min(1 - u, w)); dist = p.distanceTo(q[0].clone().addScaledVector(e1, u).addScaledVector(e2, w)); } if (dist < best) { best = dist; sg = Math.sign(h) || 1; bt = i; } });
      const wa = wt(H, v), wb = wt(Bm, T[bt][0]); let dw = 0; for (const k of new Set([...Object.keys(wa), ...Object.keys(wb)])) dw += Math.abs((wa[k] ?? 0) - (wb[k] ?? 0)) / 2;
      return { a: Math.atan2(r0.x - ax, r0.z - az) * 57.2958, y: r0.y * 1000, r: Math.hypot(r0.x - ax, r0.z - az) * 1000, off: best * sg * 1000, dw }; });
  }
  return { edgeVerts: vs.length, neckTris: T.length, ...out };
})`;
const all: Record<string, unknown> = {};
for (const id of ids) {
  const p = await b.newPage({ viewport: { width: 300, height: 400 } });
  await p.goto(`${base}/?characters=1&scene=cast&t=1&focus=0&asynclink=0&autoq=0&webgl=1&ids=${id}&zoom=p85`); await p.waitForFunction(() => (window as unknown as { __CHAR?: { ready?: boolean } }).__CHAR?.ready, null, { timeout: 600000 });
  type Row = { a: number; y: number; r: number; off: number; dw: number }; type Res = { err?: string; edgeVerts: number; neckTris: number; bind: Row[]; posed: Row[] };
  const r = await p.evaluate(`${PAGE}(0)`) as Res; if (r.err) { console.log(id, JSON.stringify(r)); await p.close(); continue; }
  const t = await p.evaluate(`${PAGE}(0.7)`) as Res; all[id] = { ...r, turned: t.posed };
  const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor(f * (a.length - 1))].toFixed(1), S = (x: Row[]) => { const o = x.map((e) => e.off); return `p5 ${q(o, 0.05)} p50 ${q(o, 0.5)} p95 ${q(o, 0.95)} max ${q(o, 1)}, proud >1 mm ${(100 * o.filter((e) => e > 1).length / o.length).toFixed(0)}%`; };
  const srt = [...r.bind].sort((x, y) => x.a - y.a), jag = srt.slice(1).map((e, i) => Math.abs(e.y - srt[i].y));
  console.log(`\n${id}: ${r.edgeVerts} edge vertices, ${r.neckTris} neck triangles\n  standoff mm  bind   ${S(r.bind)}\n               idle   ${S(r.posed)}\n               turned ${S(t.posed)}\n  edge height steps mm p50 ${q(jag, 0.5)} p95 ${q(jag, 0.95)}; weight mismatch p50 ${q(r.bind.map((e) => e.dw * 100), 0.5)}% max ${q(r.bind.map((e) => e.dw * 100), 1)}%`);
  console.log('  angle(0 front)  edge y min..max   radius   standoff bind max | idle max | turned max (mm)');
  for (let a = -180; a < 180; a += 30) { const f = (x: Row[]) => x.filter((_, i) => r.bind[i].a >= a && r.bind[i].a < a + 30), g = f(r.bind); if (!g.length) { console.log(`  ${String(a).padStart(5)}  none`); continue; } const m = (x: Row[]) => Math.max(...x.map((e) => e.off)).toFixed(1); console.log(`  ${String(a).padStart(5)}  n${String(g.length).padStart(3)}  ${Math.min(...g.map((e) => e.y)).toFixed(0)}..${Math.max(...g.map((e) => e.y)).toFixed(0)}  ${Math.min(...g.map((e) => e.r)).toFixed(0)}..${Math.max(...g.map((e) => e.r)).toFixed(0)}   ${m(g)} | ${m(f(r.posed))} | ${m(f(t.posed))}`); }
  await p.close();
}
if (args.includes('--json')) fs.writeFileSync(opt('json', 'neck.json'), JSON.stringify(all));
await b.close(); if (srv?.pid) process.kill(-srv.pid, 'SIGKILL');
