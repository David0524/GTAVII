/**
 * Where the memory goes (oversight batch 8: "heap snapshot at minute 1 on Low, top 15 retainers by size").
 * Built game, new game, play for MIN minutes on Low, forced GC, then a V8 heap snapshot over CDP. Prints:
 *   - totals: JS heap used (CDP), performance.memory (precise), snapshot self-size sum, ArrayBuffer backing stores;
 *   - top self size by constructor;
 *   - the biggest typed-array / ArrayBuffer backing stores with the retainer path that names them;
 *   - retained size of each top-level module-ish holder (dominator tree over the whole snapshot).
 *   npx vite build && npx tsx tools/dev/heapSnap.ts [minutes=1] [out.txt] [--interiors]
 * --interiors: after the snapshot, stream the Corwin lobby + 9F + 11th floor in and take a second one (the step gl4 saw).
 */
import { chromium, type CDPSession } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const MIN = Number(args[0] ?? 1), OUT = args[1], INTERIORS = process.argv.includes('--interiors');
// --base=N: a first snapshot at minute N, a second at MIN, then the backing-store groups that grew between them
// CYCLE=1: hop round four spots every 30 s meanwhile (as soak.ts), so whatever still grows is not new ground
const BASE = Number(process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? NaN), CYCLE = process.env.CYCLE === '1';
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop);
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const lines: string[] = [];
const log = (s = '') => { console.log(s); lines.push(s); if (OUT) writeFileSync(OUT, lines.join('\n') + '\n'); };
const t0 = Date.now(), prog = (s: string) => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const MB = (b: number) => (b / 1048576).toFixed(1);

type Snap = { snapshot: { meta: { node_fields: string[]; node_types: (string | string[])[]; edge_fields: string[]; edge_types: (string | string[])[] }; node_count: number }; nodes: number[]; edges: number[]; strings: string[] };

async function snapshot(cdp: CDPSession): Promise<Snap> {
  const chunks: string[] = [];
  const on = (e: { chunk: string }) => chunks.push(e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.collectGarbage');
  prog('snapshot…');
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
  prog(`snapshot ${chunks.length} chunks`);
  if (process.env.SNAP_OUT) writeFileSync(process.env.SNAP_OUT, chunks.join(''));
  return JSON.parse(chunks.join(''));
}

let lastGroups = new Map<string, { n: number; s: number }>();
function analyse(s: Snap, label: string) {
  const m = s.snapshot.meta, NF = m.node_fields.length, EF = m.edge_fields.length;
  const nT = m.node_fields.indexOf('type'), nN = m.node_fields.indexOf('name'), nS = m.node_fields.indexOf('self_size'), nE = m.node_fields.indexOf('edge_count');
  const eT = m.edge_fields.indexOf('type'), eN = m.edge_fields.indexOf('name_or_index'), eTo = m.edge_fields.indexOf('to_node');
  const nTypes = m.node_types[0] as string[], eTypes = m.edge_types[0] as string[];
  const N = s.nodes.length / NF, nodes = s.nodes, edges = s.edges, str = s.strings;
  const type = (i: number) => nTypes[nodes[i * NF + nT]], name = (i: number) => str[nodes[i * NF + nN]], self = (i: number) => nodes[i * NF + nS];
  // edges: first edge index per node; reverse edges (retainers)
  const first = new Uint32Array(N + 1);
  for (let i = 0, e = 0; i < N; i++) { first[i] = e; e += nodes[i * NF + nE] * EF; } first[N] = edges.length;
  const retCount = new Uint32Array(N);
  for (let e = 0; e < edges.length; e += EF) retCount[edges[e + eTo] / NF]++;
  const retFirst = new Uint32Array(N + 1); for (let i = 0; i < N; i++) retFirst[i + 1] = retFirst[i] + retCount[i];
  const retNode = new Uint32Array(retFirst[N]), retEdge = new Uint32Array(retFirst[N]), fill = retFirst.slice(0, N);
  for (let i = 0; i < N; i++) for (let e = first[i]; e < first[i + 1]; e += EF) { const t = edges[e + eTo] / NF; retNode[fill[t]] = i; retEdge[fill[t]++] = e; }
  const edgeName = (e: number) => { const t = eTypes[edges[e + eT]]; const v = edges[e + eN]; return t === 'element' || t === 'hidden' ? `[${v}]` : str[v]; };
  const weak = (e: number) => eTypes[edges[e + eT]] === 'weak' || eTypes[edges[e + eT]] === 'shortcut';

  let total = 0; for (let i = 0; i < N; i++) total += self(i);
  prog(`analyse ${label}: ${N} nodes, retainers indexed`);
  // ---- dominators (Cooper-Harvey-Kennedy over a DFS post-order from the root, node 0), then retained sizes
  const post = new Int32Array(N).fill(-1), order: number[] = [];
  { const stack: number[] = [0], it = new Uint32Array(N); const seen = new Uint8Array(N); seen[0] = 1; it[0] = first[0];
    while (stack.length) { const v = stack[stack.length - 1]; let pushed = false;
      for (let e = it[v]; e < first[v + 1]; e += EF) { it[v] = e + EF; if (weak(e)) continue; const t = edges[e + eTo] / NF; if (!seen[t]) { seen[t] = 1; it[t] = first[t]; stack.push(t); pushed = true; break; } }
      if (!pushed) { stack.pop(); post[v] = order.length; order.push(v); } } }
  const idom = new Int32Array(N).fill(-1); idom[0] = 0;
  const intersect = (a: number, b: number) => { while (a !== b) { while (post[a] < post[b]) a = idom[a]; while (post[b] < post[a]) b = idom[b]; } return a; };
  for (let changed = true, rounds = 0; changed && rounds < 50; rounds++) { changed = false;
    for (let k = order.length - 1; k >= 0; k--) { const v = order[k]; if (v === 0) continue; let nd = -1;
      for (let r = retFirst[v]; r < retFirst[v + 1]; r++) { if (weak(retEdge[r])) continue; const u = retNode[r]; if (post[u] < 0 || idom[u] < 0) continue; nd = nd < 0 ? u : intersect(u, nd); }
      if (nd >= 0 && idom[v] !== nd) { idom[v] = nd; changed = true; } } }
  prog('dominators done');
  const retained = new Float64Array(N); for (let i = 0; i < N; i++) retained[i] = post[i] >= 0 ? self(i) : 0;
  for (const v of order) if (v !== 0 && idom[v] >= 0) retained[idom[v]] += retained[v];
  // a readable name: the first strong retainer edge, up to 4 levels, skipping internal plumbing
  const pathOf = (v: number, depth = 5) => { const out: string[] = []; let x = v;
    for (let d = 0; d < depth; d++) { let best = -1, be = -1;
      for (let r = retFirst[x]; r < retFirst[x + 1]; r++) { if (weak(retEdge[r])) continue; const u = retNode[r]; if (u === 0) continue; const tn = type(u); if (tn === 'hidden' && best >= 0) continue; best = u; be = retEdge[r]; if (tn !== 'hidden' && tn !== 'array') break; }
      if (best < 0) break; out.push(`${name(best).slice(0, 40) || type(best)}.${edgeName(be)}`); x = best; if (/^Window|^global/.test(name(best))) break; }
    return out.join(' ← '); };

  let ab = 0; const abNodes: number[] = [];
  for (let i = 0; i < N; i++) if (type(i) === 'native' && /ArrayBuffer|backing_store/i.test(name(i)) || (type(i) === 'hidden' && name(i) === 'system / JSArrayBufferData')) { ab += self(i); abNodes.push(i); }
  log(`\n=== ${label}: ${N} nodes, snapshot self-size ${MB(total)} MB (of which ArrayBuffer backing stores ${MB(ab)} MB)`);
  const byCtor = new Map<string, { n: number; s: number }>();
  for (let i = 0; i < N; i++) { const k = `${type(i)}:${type(i) === 'object' || type(i) === 'native' || type(i) === 'closure' ? name(i).slice(0, 50) : ''}`; const r = byCtor.get(k) ?? { n: 0, s: 0 }; r.n++; r.s += self(i); byCtor.set(k, r); }
  log('\nTop self size by type:constructor');
  for (const [k, r] of [...byCtor].sort((a, b) => b[1].s - a[1].s).slice(0, 20)) log(`  ${MB(r.s).padStart(7)} MB  ${String(r.n).padStart(8)}×  ${k}`);
  log('\nBiggest buffers (backing stores, with the path that names them)');
  for (const i of abNodes.sort((a, b) => self(b) - self(a)).slice(0, 20)) log(`  ${MB(self(i)).padStart(7)} MB  ${pathOf(i, 6)}`);
  // backing stores grouped by the shape of the path that holds them (edge names only; constructor names are minified)
  const edgePath = (v: number, depth: number) => { const out: string[] = []; let x = v;
    for (let d = 0; d < depth; d++) { let best = -1, be = -1;
      for (let r = retFirst[x]; r < retFirst[x + 1]; r++) { if (weak(retEdge[r])) continue; const u = retNode[r]; if (u === 0) continue; best = u; be = retEdge[r]; if (type(u) !== 'hidden') break; }
      if (best < 0) break; const en = edgeName(be); out.push(/^\[\d+\]$/.test(en) ? '[i]' : /^\d+$/.test(en) ? 'i' : en.replace(/@\d+/g, '')); x = best; }
    return out.join('←'); };
  const groups = new Map<string, { n: number; s: number }>();
  for (const i of abNodes) { const k = edgePath(i, 5); const g = groups.get(k) ?? { n: 0, s: 0 }; g.n++; g.s += self(i); groups.set(k, g); }
  lastGroups = groups;
  log('\nBacking stores by holder path (edge names)');
  for (const [k, g] of [...groups].sort((a, b) => b[1].s - a[1].s).slice(0, 20)) log(`  ${MB(g.s).padStart(7)} MB  ${String(g.n).padStart(6)}×  ${k}`);
  // WHO=tailGlow,boneMatrices: who holds the objects reached through these edge names (count + 6 sample retainer paths)
  for (const want of (process.env.WHO ?? '').split(',').filter(Boolean)) {
    const hits: number[] = [];
    for (let i = 0; i < N; i++) for (let e = first[i]; e < first[i + 1]; e += EF) if (!weak(e) && edgeName(e) === want) hits.push(i);
    const paths = new Map<string, number>();
    for (const i of hits) { const k = `${name(i).slice(0, 30)} ← ${pathOf(i, 7)}`.replace(/@\d+/g, ''); paths.set(k, (paths.get(k) ?? 0) + 1); }
    log(`\nWHO ${want}: ${hits.length} holders`);
    for (const [k, n] of [...paths].sort((a, b) => b[1] - a[1]).slice(0, 8)) log(`  ${String(n).padStart(5)}×  ${k}`);
  }
  log('\nTop retainers (dominator tree; objects only, excluding the roots/global)');
  const cand: number[] = [];
  for (let i = 1; i < N; i++) { const t = type(i); if ((t === 'object' || t === 'closure' || t === 'array' || t === 'native') && retained[i] > 2 * 1048576 && !/^(Window|global|system \/ )/.test(name(i))) cand.push(i); }
  // keep the most specific holders: drop a candidate whose dominator chain contains a bigger kept one only if that one is ≥ 90% it
  cand.sort((a, b) => retained[b] - retained[a]);
  const shown: number[] = [];
  for (const i of cand) { if (shown.length >= 25) break;
    let d = idom[i], covered = false; while (d > 0 && d !== idom[d]) { if (shown.includes(d) && retained[i] > 0.9 * retained[d]) { covered = true; break; } d = idom[d]; }
    if (!covered) shown.push(i); }
  for (const i of shown) log(`  ${MB(retained[i]).padStart(7)} MB  ${type(i)}:${name(i).slice(0, 40)}  ← ${pathOf(i, 4)}`);
  return { total, ab };
}

try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.addInitScript('globalThis.__name = (f) => f;');
  page.setDefaultTimeout(600_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=low&time=12:30`);
  await page.waitForFunction(() => (window as any).__T74); prog('page up');
  await page.evaluate(async () => {
    const T = (window as any).__T74, w = (ms: number) => new Promise((r) => setTimeout(r, ms));
    await T.whenIdle();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' })); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter' }));
    await w(4000); for (let i = 0; i < 60 && T.screen !== 'play'; i++) { try { T.ui.cinema.seek(T.ui.cinema.tl.duration - 0.05); } catch { /* */ } await w(1000); }
  });
  prog('in play');
  const spots: { x: number; y: number; z: number }[] = []; let hopN = 0;
  const hop = () => page.evaluate((sp) => {
    const T = (window as any).__T74;
    if (sp) { T.player.teleport(sp.x, sp.y, sp.z, Math.random() * Math.PI * 2); return null; }
    const P = T.player.pos, peds = (T.sim?.peds ?? []).filter((p: any) => { const d = Math.hypot(p.x - P.x, p.z - P.z); return d > 200 && d < 600; });
    const p = peds[Math.floor(Math.random() * peds.length)]; if (!p) return null;
    const R = T.RAPIER, hit = T.physics.world.castRay(new R.Ray({ x: p.x, y: (p.y ?? 0) + 3, z: p.z }, { x: 0, y: -1, z: 0 }), 10, true);
    const y = (p.y ?? 0) + 3 - (hit?.timeOfImpact ?? 3) + 0.05; T.player.teleport(p.x, y, p.z, 0); return { x: p.x, y, z: p.z };
  }, spots.length >= 4 ? spots[hopN++ % 4] : null).then((s) => { if (s) spots.push(s); });
  const play = async (min: number) => { const end = Date.now() + min * 60_000; while (Date.now() < end) { if (CYCLE) await hop(); await page.waitForTimeout(Math.min(30_000, Math.max(0, end - Date.now()))); } };
  if (Number.isFinite(BASE)) {
    await play(BASE);
    analyse(await snapshot(cdp), `baseline minute ${BASE}`);
    const g0 = lastGroups;
    await play(MIN - BASE);
    analyse(await snapshot(cdp), `minute ${MIN}`);
    log(`\nBacking-store growth, minute ${BASE} → ${MIN} (groups that changed by ≥ 0.5 MB or ≥ 20 buffers)`);
    const keys = new Set([...g0.keys(), ...lastGroups.keys()]);
    const rows = [...keys].map((k) => { const a = g0.get(k) ?? { n: 0, s: 0 }, b = lastGroups.get(k) ?? { n: 0, s: 0 }; return { k, ds: b.s - a.s, dn: b.n - a.n, s: b.s }; });
    for (const r of rows.filter((r) => Math.abs(r.ds) >= 524288 || Math.abs(r.dn) >= 20).sort((a, b) => b.ds - a.ds).slice(0, 25)) log(`  ${(r.ds >= 0 ? '+' : '') + MB(r.ds).padStart(7)} MB  ${(r.dn >= 0 ? '+' : '') + r.dn}×  (now ${MB(r.s)} MB)  ${r.k}`);
    const tot = (g: Map<string, { s: number }>) => [...g.values()].reduce((a, x) => a + x.s, 0);
    log(`  total backing stores ${MB(tot(g0))} → ${MB(tot(lastGroups))} MB`);
    process.exitCode = 0;
  } else await play(MIN);
  const totals = async (label: string) => {
    await page.evaluate(() => (globalThis as any).gc?.());
    const m = await cdp.send('Performance.getMetrics'), g = (n: string) => m.metrics.find((x) => x.name === n)?.value ?? 0;
    const pm = await page.evaluate(() => { const m = (performance as any).memory; return m ? { used: m.usedJSHeapSize, total: m.totalJSHeapSize } : null; });
    log(`\n${label}: CDP JSHeapUsedSize ${MB(g('JSHeapUsedSize'))} MB, JSHeapTotalSize ${MB(g('JSHeapTotalSize'))} MB; performance.memory used ${pm ? MB(pm.used) : '?'} / total ${pm ? MB(pm.total) : '?'} MB`);
  };
  // MESHQ=1: every live world-chunk mesh by name, attached to the scene or detached, and whether its geometry still holds
  // its CPU arrays (PERF 9.3: detached "ground" and "plugs" meshes kept by three's RenderObjects). Detached ones are left
  // on window.__detached for a retainer look in the snapshot that follows.
  if (process.env.MESHQ === '1') {
    await page.evaluate(() => (globalThis as any).gc?.());
    const proto = await cdp.send('Runtime.evaluate', { expression: '__T74.THREE.Mesh.prototype' });
    const q = await cdp.send('Runtime.queryObjects', { prototypeObjectId: proto.result.objectId!, objectGroup: 'meshq' });
    const r = await cdp.send('Runtime.callFunctionOn', { objectId: q.objects.objectId!, returnByValue: true, functionDeclaration: `function () {
      const top = (o) => { while (o.parent) o = o.parent; return o; }, out = {}, det = [];
      for (const m of this) {
        if (!/^(ground|plugs|buildings|props|lod1|detail|spill|marquee)$/.test(m.name)) continue;
        const t = top(m), g = m.geometry, arr = g && g.attributes.position ? g.attributes.position.array.length : -1;
        const k = m.name + (t.isScene ? ' attached' : ' detached (top ' + (t.name || t.type) + ')') + (arr > 0 ? ' +cpu' : '') + (g && g.userData.disposedByWorld ? ' disposed' : '');
        out[k] = (out[k] || 0) + 1; if (!t.isScene) det.push(m);
      }
      window.__detached = det; return out; }` });
    log('\nWorld chunk meshes alive (MESHQ):'); for (const [k, n] of Object.entries(r.result.value as Record<string, number>).sort()) log(`  ${String(n).padStart(5)}×  ${k}`);
    await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'meshq' });
  }
  if (!Number.isFinite(BASE)) { await totals(`minute ${MIN} on Low`); analyse(await snapshot(cdp), `minute ${MIN} on Low`); }
  if (INTERIORS) {
    await page.evaluate(async () => {
      const T = (window as any).__T74, w = (ms: number) => new Promise((r) => setTimeout(r, ms));
      // ensure() can wait on the player being near: cap each at 20 s and teleport to the lobby first
      const L = T.interiors.markers?.('interior.corwin_lobby')?.[0];
      if (L) T.player.teleport(L.x, L.y + 0.05, L.z);
      for (const id of ['interior.corwin_lobby', 'interior.corwin_9f', 'interior.corwin_floor11']) { try { await Promise.race([T.interiors.ensure(id), w(20000)]); } catch { /* */ } }
      await w(5000);
    });
    prog('interiors in'); await totals('after the Corwin interiors streamed in');
    analyse(await snapshot(cdp), 'Corwin interiors loaded');
  }
} finally { await browser.close(); stop(); if (OUT) writeFileSync(OUT, lines.join('\n') + '\n'); }
