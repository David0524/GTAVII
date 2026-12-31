/**
 * Who holds the JS heap? Reads a .heapsnapshot (tools/perf/run.ts --heap writes one at the end of the route) and charges
 * every byte to an owner, without double counting:
 *   - dominator tree (Cooper-Harvey-Kennedy, as tools/dev/heapSnap.ts) -> each node's immediate dominator;
 *   - walking up the dominator chain, the first node that names an owner wins:
 *       an object whose constructor is a class declared in src/ (-> its file -> its stream), or
 *       a three.js Object3D with a .name, the topmost named one under the Scene ("Scene/crowd", "Scene/world/...").
 *   - the rest is "(unattributed)" with its most common constructors.
 * Needs an unminified build (npm run perf:build) so constructor names are the source class names.
 *   npx tsx tools/perf/heap.ts perf-out/<run>/heap.heapsnapshot [--top=30]
 * Writes <dir>/heap.md and heap.json next to the snapshot.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const file = path.resolve(process.argv[2]);
const TOP = Number(process.argv.find((a) => a.startsWith('--top='))?.slice(6) ?? 30);
const ROOT = path.resolve(import.meta.dirname, '../..');
const MB = (b: number) => (b / 1048576).toFixed(1);
const t0 = Date.now(), prog = (m: string) => console.error(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${m}`);

// ------------------------------------------------------------------ parse (no single giant string)
const buf = fs.readFileSync(file);
const find = (s: string, from = 0) => buf.indexOf(Buffer.from(s), from);
const iNodes = find('"nodes":['), iEdges = find('"edges":[', iNodes), iStrings = find('"strings":[', iEdges);
const meta = JSON.parse(buf.subarray(0, iNodes).toString().replace(/,\s*$/, '') + '}').snapshot;
const nums = (start: number, count: number) => {
  const out = new Float64Array(count); let k = 0, v = 0, inNum = false;
  for (let i = start; k < count; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) { v = v * 10 + (c - 48); inNum = true; } else { if (inNum) { out[k++] = v; v = 0; inNum = false; } if (c === 93) break; }
  }
  return out;
};
const NF = meta.meta.node_fields.length, EF = meta.meta.edge_fields.length;
const nodes = nums(iNodes + 9, meta.node_count * NF); prog(`nodes ${meta.node_count}`);
const edges = nums(iEdges + 9, meta.edge_count * EF); prog(`edges ${meta.edge_count}`);
const strings: string[] = [];
{ // one JSON string at a time
  let i = iStrings + 11;
  for (;;) {
    while (buf[i] === 44 || buf[i] === 10 || buf[i] === 32 || buf[i] === 13) i++;
    if (buf[i] === 93) break;
    let j = i + 1; for (;;) { if (buf[j] === 92) j += 2; else if (buf[j] === 34) break; else j++; }
    strings.push(JSON.parse(buf.subarray(i, j + 1).toString())); i = j + 1;
  }
}
prog(`strings ${strings.length}`);

const m = meta.meta, nT = m.node_fields.indexOf('type'), nN = m.node_fields.indexOf('name'), nS = m.node_fields.indexOf('self_size'), nE = m.node_fields.indexOf('edge_count');
const eT = m.edge_fields.indexOf('type'), eN = m.edge_fields.indexOf('name_or_index'), eTo = m.edge_fields.indexOf('to_node');
const nTypes = m.node_types[0] as string[], eTypes = m.edge_types[0] as string[];
const N = meta.node_count;
const type = (i: number) => nTypes[nodes[i * NF + nT]], name = (i: number) => strings[nodes[i * NF + nN]], self = (i: number) => nodes[i * NF + nS];
const first = new Float64Array(N + 1);
for (let i = 0, e = 0; i < N; i++) { first[i] = e; e += nodes[i * NF + nE] * EF; } first[N] = edges.length;
const ename = (e: number) => { const t = eTypes[edges[e + eT]]; return t === 'element' || t === 'hidden' ? '' : strings[edges[e + eN]]; };
const weak = (e: number) => { const t = eTypes[edges[e + eT]]; return t === 'weak' || t === 'shortcut'; };
const to = (e: number) => edges[e + eTo] / NF;

// retainers
const retCount = new Uint32Array(N);
for (let e = 0; e < edges.length; e += EF) if (!weak(e)) retCount[to(e)]++;
const retFirst = new Uint32Array(N + 1); for (let i = 0; i < N; i++) retFirst[i + 1] = retFirst[i] + retCount[i];
const retNode = new Uint32Array(retFirst[N]); const fill = retFirst.slice(0, N);
for (let i = 0; i < N; i++) for (let e = first[i]; e < first[i + 1]; e += EF) if (!weak(e)) retNode[fill[to(e)]++] = i;
prog('retainers');

// dominators
const post = new Int32Array(N).fill(-1), order: number[] = [];
{ const stack: number[] = [0], it = new Float64Array(N), seen = new Uint8Array(N); seen[0] = 1; it[0] = first[0];
  while (stack.length) { const v = stack[stack.length - 1]; let pushed = false;
    for (let e = it[v]; e < first[v + 1]; e += EF) { it[v] = e + EF; if (weak(e)) continue; const t = to(e); if (!seen[t]) { seen[t] = 1; it[t] = first[t]; stack.push(t); pushed = true; break; } }
    if (!pushed) { stack.pop(); post[v] = order.length; order.push(v); } } }
const idom = new Int32Array(N).fill(-1); idom[0] = 0;
const intersect = (a: number, b: number) => { while (a !== b) { while (post[a] < post[b]) a = idom[a]; while (post[b] < post[a]) b = idom[b]; } return a; };
for (let changed = true, rounds = 0; changed && rounds < 60; rounds++) { changed = false;
  for (let k = order.length - 1; k >= 0; k--) { const v = order[k]; if (v === 0) continue; let nd = -1;
    for (let r = retFirst[v]; r < retFirst[v + 1]; r++) { const u = retNode[r]; if (post[u] < 0 || idom[u] < 0) continue; nd = nd < 0 ? u : intersect(u, nd); }
    if (nd >= 0 && idom[v] !== nd) { idom[v] = nd; changed = true; } } }
prog('dominators');

// ------------------------------------------------------------------ owners
// classes declared in src/ -> file -> stream
const classFile = new Map<string, string>();
for (const line of execSync(`grep -rhoE --include=*.ts -n "class [A-Z][A-Za-z0-9_]+" src -H`, { cwd: ROOT, maxBuffer: 1 << 26 }).toString().split('\n')) {
  const mm = /^(src\/[^:]+):\d+:class ([A-Za-z0-9_]+)/.exec(line); if (mm && !classFile.has(mm[2])) classFile.set(mm[2], mm[1]);
}
const STREAM: [RegExp, string][] = [[/^src\/(world|engine|render|physics|camera|input|player|settings|save|shared)\//, 'engine'], [/^src\/characters\//, 'characters'], [/^src\/vehicles\//, 'vehicles'], [/^src\/audio\//, 'audio'], [/^src\/sim\//, 'sim'], [/^src\/interiors\//, 'interiors'], [/^src\/gameplay\//, 'gameplay'], [/^src\/(ui|cinematics)\//, 'ui'], [/^src\/mission\//, 'narrative'], [/^src\/main\.ts/, 'engine']];
const streamOf = (f: string) => STREAM.find(([r]) => r.test(f))?.[1] ?? '?';
// three.js Object3D subclasses that carry a .name
const OBJ3D = /^(Scene|Group|Mesh|SkinnedMesh|InstancedMesh|BatchedMesh|LOD|Object3D|Points|Line|LineSegments|Sprite)$/;
const objName = (i: number) => { for (let e = first[i]; e < first[i + 1]; e += EF) if (ename(e) === 'name') { const t = to(e); if (type(t) === 'string' || type(t) === 'concatenated string') return name(t); } return ''; };
const isObj = (i: number) => type(i) === 'object';
// owner label for each node, memoised along dominator chains
const owner = new Int32Array(N).fill(-2); // index into labels, -1 none
const labels: string[] = [], labelIdx = new Map<string, number>();
const L = (s: string) => { let k = labelIdx.get(s); if (k === undefined) { k = labels.length; labels.push(s); labelIdx.set(s, k); } return k; };
const ownLabel = (i: number): number => {
  if (!isObj(i)) return -1;
  const c = name(i);
  if (classFile.has(c)) { const f = classFile.get(c)!; return L(`${streamOf(f)} · ${c} (${f})`); }
  if (OBJ3D.test(c)) {
    // the scene path: the object's name plus its named ancestors' (via .parent), topmost two under the Scene
    const parts: string[] = []; let x = i;
    for (let d = 0; d < 12 && x >= 0; d++) {
      const n = objName(x); if (n) parts.unshift(n);
      let p = -1; for (let e = first[x]; e < first[x + 1]; e += EF) if (ename(e) === 'parent') { p = to(e); break; }
      if (p < 0 || !isObj(p) || !OBJ3D.test(name(p))) break; x = p;
    }
    if (parts.length) return L(`scene · ${parts.slice(0, 2).join('/').replace(/[-\d_]{3,}/g, '#')}`);
  }
  return -1;
};
const ownerOf = (v: number): number => {
  const chain: number[] = []; let x = v, res = -1;
  while (x > 0) { if (owner[x] !== -2) { res = owner[x]; break; } const o = ownLabel(x); if (o >= 0) { owner[x] = o; res = o; break; } chain.push(x); const d = idom[x]; if (d < 0 || d === x) break; x = d; }
  for (const c of chain) owner[c] = res;
  return res;
};
const byOwner = new Map<number, { s: number; ab: number }>(); let total = 0, totalAb = 0;
const unattributed = new Map<string, number>();
for (let i = 1; i < N; i++) {
  const s = self(i); if (!s || post[i] < 0) continue; total += s;
  const isAb = name(i) === 'system / JSArrayBufferData' || (type(i) === 'native' && /ArrayBuffer|backing_store/i.test(name(i)));
  if (isAb) totalAb += s;
  const o = ownerOf(i);
  const r = byOwner.get(o) ?? { s: 0, ab: 0 }; r.s += s; if (isAb) r.ab += s; byOwner.set(o, r);
  if (o < 0) { const k = `${type(i)}:${name(i).slice(0, 40)}`; unattributed.set(k, (unattributed.get(k) ?? 0) + s); }
}
prog('owners');
// unattributed backing stores: the retainer path (constructor.edge, strong edges, up to 8 levels) of the biggest ones,
// and the same grouped by path shape (indices and ids folded)
const retEdgeOf = (v: number) => { // first strong retainer edge of v: [retainer, edge]
  let best: [number, number] | null = null;
  for (let r = retFirst[v]; r < retFirst[v + 1]; r++) { const u = retNode[r]; if (u === 0) continue;
    for (let e = first[u]; e < first[u + 1]; e += EF) if (!weak(e) && to(e) === v) { const pick: [number, number] = [u, e]; if (!best || (type(best[0]) === 'hidden' && type(u) !== 'hidden')) best = pick; break; } }
  return best;
};
const pathOf = (v: number, depth = 8) => { const out: string[] = []; let x = v;
  for (let d = 0; d < depth; d++) { const r = retEdgeOf(x); if (!r) break; const [u, e] = r; const en = eTypes[edges[e + eT]] === 'element' ? '[i]' : (ename(e) || eTypes[edges[e + eT]]); out.push(`${name(u).slice(0, 32)}.${en}`); x = u; if (/^(Window|global)/.test(name(u))) break; }
  return out.join(' ← ').replace(/@\d+/g, ''); };
const unAb: number[] = [];
for (let i = 1; i < N; i++) if (post[i] >= 0 && name(i) === 'system / JSArrayBufferData' && (owner[i] === -1 || owner[i] === -2) && ownerOf(i) < 0) unAb.push(i);
unAb.sort((a, b) => self(b) - self(a));
const shape = new Map<string, { n: number; s: number }>();
for (const i of unAb) { const k = pathOf(i, 6).replace(/\[\d+\]/g, '[i]').replace(/\.\d+/g, '.i'); const g = shape.get(k) ?? { n: 0, s: 0 }; g.n++; g.s += self(i); shape.set(k, g); }
prog('unattributed buffers');
const rows = [...byOwner].filter(([o]) => o >= 0).map(([o, r]) => ({ owner: labels[o], mb: +MB(r.s), arrayBuffersMB: +MB(r.ab) })).sort((a, b) => b.mb - a.mb);
const streams = new Map<string, number>(); for (const r of rows) { const s = r.owner.split(' · ')[0]; streams.set(s, (streams.get(s) ?? 0) + r.mb); }
const un = byOwner.get(-1) ?? { s: 0, ab: 0 };
const out: string[] = [];
out.push(`# Heap by owner: ${path.basename(path.dirname(file))}`, '', `Snapshot ${MB(total)} MB reachable (ArrayBuffer backing stores ${MB(totalAb)} MB). Unattributed ${MB(un.s)} MB.`, '');
out.push('## By stream (scene subtrees counted as "scene")', '', ...[...streams].sort((a, b) => b[1] - a[1]).map(([s, mb]) => `- ${s}: ${mb.toFixed(1)} MB`), '');
out.push(`## Top ${TOP} owners`, '', '| MB | of which ArrayBuffers | owner |', '|---|---|---|', ...rows.slice(0, TOP).map((r) => `| ${r.mb} | ${r.arrayBuffersMB} | ${r.owner} |`), '');
out.push('## Unattributed, by type:constructor', '', ...[...unattributed].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, s]) => `- ${MB(s)} MB ${k}`), '');
out.push('## Unattributed ArrayBuffers, grouped by retainer path', '', ...[...shape].sort((a, b) => b[1].s - a[1].s).slice(0, 20).map(([k, g]) => `- ${MB(g.s)} MB ×${g.n}  ${k}`), '');
out.push('## Biggest unattributed ArrayBuffers', '', ...unAb.slice(0, 15).map((i) => `- ${MB(self(i))} MB  ${pathOf(i, 8)}`), '');
// RenderObjects: list object name/type, material type, geometry name/uuid, whether the object is still in a scene (has parent)
const strProp = (i: number, prop: string) => { for (let e = first[i]; e < first[i + 1]; e += EF) if (ename(e) === prop) { const t = to(e); return type(t) === 'string' || type(t) === 'concatenated string' || type(t) === 'sliced string' ? name(t) : `<${name(t)}>`; } return ''; };
const child = (i: number, prop: string) => { for (let e = first[i]; e < first[i + 1]; e += EF) if (ename(e) === prop) return to(e); return -1; };
const groups = new Map<string, { n: number; s: number; geos: Set<number> }>();
for (let i = 1; i < N; i++) {
  if (type(i) !== 'object' || name(i) !== 'RenderObject') continue;
  const o = child(i, 'object'), g = child(i, 'geometry'), m = child(i, 'material');
  if (o < 0) continue;
  const pathN: string[] = []; for (let x = o, k = 0; x >= 0 && k < 6; x = child(x, 'parent'), k++) { const n = strProp(x, 'name'); pathN.unshift(n || name(x)); }
  // retained by the geometry arrays: sum of the geometry's dominated size
  let root = o; for (let k = 0; k < 20; k++) { const p2 = child(root, 'parent'); if (p2 < 0 || name(p2) !== 'Object' && !/^(Scene|Group|Mesh|LOD|FadeLOD|Object3D|SkinnedMesh|InstancedMesh|Sprite)$/.test(name(p2))) break; root = p2; }
  const attached = name(root) === 'Scene';
  const key = `${attached ? 'IN SCENE' : 'DETACHED (root ' + name(root) + ' "' + strProp(root, 'name') + '")'} · ${pathN.slice(1).join('/')} | obj ${name(o)} name="${strProp(o, 'name')}" | material ${m >= 0 ? name(m) + ' "' + strProp(m, 'name') + '"' : '?'} | geometry "${g >= 0 ? strProp(g, 'name') : ''}"`;
  const r = groups.get(key) ?? { n: 0, s: 0, geos: new Set<number>() }; r.n++; if (g >= 0) r.geos.add(g); groups.set(key, r);
}
const geoBytes = (g: number) => { let b = 0; const seen = new Set<number>(); const walk = (x: number, d: number) => { if (d > 5 || seen.has(x)) return; seen.add(x); if (name(x) === 'system / JSArrayBufferData') { b += self(x); return; } for (let e = first[x]; e < first[x + 1]; e += EF) if (!weak(e)) walk(to(e), d + 1); }; walk(g, 0); return b; };
for (const r of groups.values()) for (const g of r.geos) r.s += geoBytes(g);
let det = 0, detN = 0; for (const [k, r] of groups) if (k.startsWith('DETACHED')) { det += r.s; detN += r.n; }
out.push('## three RenderObjects by object (DETACHED = the object is no longer under the Scene: removed without geometry.dispose())', '', `Detached: ${detN} render objects, ${MB(det)} MB of geometry buffers (each geometry counted once per group).`, '');
out.push(...[...groups].sort((a, b) => b[1].s - a[1].s).slice(0, Math.max(18, TOP)).map(([k, r]) => `- ${MB(r.s)} MB · ${r.n} RO · ${r.geos.size} geometries · ${k}`), '');
fs.writeFileSync(path.join(path.dirname(file), 'heap.md'), out.join('\n') + '\n');
const kinds: Record<string, [number, number]> = {}; for (let i = 1; i < N; i++) { if (post[i] < 0) continue; const t = type(i), k = `${t}:${t === 'string' || t === 'concatenated string' || t === 'sliced string' ? '' : name(i).slice(0, 60)}`, e = (kinds[k] ??= [0, 0]); e[0]++; e[1] += self(i); } // for heapgrow.py
fs.writeFileSync(path.join(path.dirname(file), path.basename(file).replace(/^heap-?|\.heapsnapshot$/g, '').replace(/^(?=.)/, 'heap-').replace(/^$/, 'heap') + '.json'), JSON.stringify({ kinds, totalMB: +MB(total), arrayBuffersMB: +MB(totalAb), unattributedMB: +MB(un.s), streams: Object.fromEntries(streams), owners: rows }, null, 1));
console.log(out.slice(0, 40).join('\n'));

// --path=<substring>: shortest strong-edge paths from the GC roots to Object3Ds whose name contains <substring>
// (which object keeps them alive: read the first non-scene hop)
const PATHQ = process.argv.find((a) => a.startsWith('--path='))?.slice(7);
if (PATHQ) {
  const prev = new Int32Array(N).fill(-1), prevE = new Int32Array(N).fill(-1); prev[0] = 0;
  const q = new Int32Array(N); let qh = 0, qt = 0; q[qt++] = 0;
  while (qh < qt) { const i = q[qh++]; for (let e = first[i]; e < first[i + 1]; e += EF) { if (weak(e)) continue; const t = to(e); if (prev[t] !== -1) continue; prev[t] = i; prevE[t] = e; q[qt++] = t; } }
  const hits: number[] = []; for (let i = 0; i < N; i++) if (isObj(i) && OBJ3D.test(name(i)) && objName(i).includes(PATHQ) && prev[i] !== -1) hits.push(i);
  const seen = new Set<string>(); const lines: string[] = [`## Retainer paths to Object3D named *${PATHQ}* (${hits.length} live)`, ''];
  for (const h of hits) {
    const hop: string[] = []; for (let i = h; i !== 0 && hop.length < 40; i = prev[i]) { const nm = objName(i); hop.push(`${type(i) === 'object' ? name(i) : type(i)}${nm ? `"${nm}"` : ''} .${ename(prevE[i]) || '[]'}`); }
    const key = hop.slice(1).map((s) => s.replace(/"[^"]*"/g, '')).join(' <- ');
    if (seen.has(key)) continue; seen.add(key);
    lines.push('- ' + hop.join(' <- '));
    if (seen.size >= 6) break;
  }
  console.log(lines.join('\n'));
}

// --abpath=<regex>: full shortest strong path from the roots for the biggest ArrayBuffers whose short retainer signature
// (as in "Unattributed ArrayBuffers, grouped by retainer path") matches <regex>; names Object3Ds and classes on the way
const ABQ = process.argv.find((a) => a.startsWith('--abpath='))?.slice(9), OWNMODE = process.argv.includes('--by-owner');
if (ABQ) {
  const re = new RegExp(ABQ);
  const prev = new Int32Array(N).fill(-1), prevE = new Int32Array(N).fill(-1); prev[0] = 0;
  const q = new Int32Array(N); let qh = 0, qt = 0; q[qt++] = 0;
  while (qh < qt) { const i = q[qh++]; for (let e = first[i]; e < first[i + 1]; e += EF) { if (weak(e)) continue; const t = to(e); if (prev[t] !== -1) continue; prev[t] = i; prevE[t] = e; q[qt++] = t; } }
  const hop = (i: number) => { const nm = isObj(i) ? objName(i) : ''; return `${type(i) === 'object' || type(i) === 'native' ? name(i) : type(i)}${nm ? `"${nm}"` : ''}.${ename(prevE[i]) || '[]'}`; };
  const groups = new Map<string, { s: number; n: number; ex: string }>();
  for (let i = 0; i < N; i++) {
    if (name(i) !== 'system / JSArrayBufferData' && !(type(i) === 'native' && name(i).includes('JSArrayBufferData'))) continue;
    if (prev[i] === -1) continue;
    const chain: number[] = []; for (let j = i; j !== 0 && chain.length < 60; j = prev[j]) chain.push(j);
    const short = chain.slice(0, 6).map((j) => `${type(j) === 'object' ? name(j) : type(j)}.${ename(prevE[j]) || '[]'}`).join(' <- ');
    if (!re.test(short)) continue;
    // signature: the first 3 hops plus the first named / class-bearing hop beyond them
    const far = chain.slice(3).find((j) => isObj(j) && (objName(j) || !/^(Object|Array|\(object elements\)|ArrayBuffer|Float32Array|Uint32Array|Uint16Array|DataView|system)/.test(name(j))));
    // owner = the class-named node nearest the root (skipping generic containers and three's render caches)
    const GEN = /^(Object|Array|\(object elements\)|ArrayBuffer|Float32Array|Uint32Array|Uint16Array|Uint8Array|Int32Array|DataView|system|Window|Scene|LightsNode|WeakMap|Map|Set|synthetic|native|closure|array|Promise|BufferGeometry|BufferAttribute|Float32BufferAttribute|Uint16BufferAttribute|Uint32BufferAttribute|InterleavedBuffer|InterleavedBufferAttribute|InstancedBufferAttribute|Group|Mesh|SkinnedMesh|InstancedMesh|LOD|Object3D|RenderObject|RenderObjects|Bindings|Textures|Renderer|WebGLBackend|Backend|Nodes|Pipelines|Geometries|Attributes|Info|Animation|RenderLists|RenderContexts|Background|ChainMap)$/;
    const own = chain.find((j) => type(j) === "object" && !GEN.test(name(j)) && !name(j).startsWith("Window"));
    const ownIdx = own !== undefined ? chain.indexOf(own) : -1;
    const ownName = own === undefined ? '' : name(own).startsWith('system / Context') ? `closure scope .${ename(prevE[chain[ownIdx - 1]])}` : name(own) + (objName(own) ? `"${objName(own)}"` : '');
    const key = OWNMODE ? (own !== undefined ? ownName : '(three render cache / scene only)') : short.split(' <- ').slice(0, 3).join(' <- ') + ' … ' + (far !== undefined ? hop(far) : '?');
    const g = groups.get(key) ?? { s: 0, n: 0, ex: '' }; g.s += self(i); g.n++; if (!g.ex) g.ex = chain.slice(0, 24).map(hop).join(' <- '); groups.set(key, g);
  }
  const rows = [...groups].sort((a, b) => b[1].s - a[1].s).slice(0, OWNMODE ? 30 : 14);
  console.log([`## ArrayBuffers matching /${ABQ}/ by deep owner`, '', ...rows.flatMap(([k, g]) => [`- ${MB(g.s)} MB ×${g.n}  ${k}`, `    e.g. ${g.ex.slice(0, 900)}`])].join('\n'));
}
