/**
 * Writes a piece the way docs/unreal/ASSETS.md wants it: <dir>/<id>/<id>.glb and asset.json. For every chat that has its shapes as arrays or
 * three.js BufferGeometry. No pictures go into the glb. Vertex colors are linear and go in only when given.
 */
import fs from 'node:fs'; import path from 'node:path';

export interface Surface { material?: string; position: ArrayLike<number>; normal: ArrayLike<number>; uv: ArrayLike<number>; color?: ArrayLike<number> /** 3 a vertex, 0..1 */; index: ArrayLike<number> }
/** one node of the glb; several surfaces = several materials */
export interface Part { name: string; surfaces: Surface[] }
export interface Meta { id: string; kind: string; by: string; sources: string; nanite: boolean; collision: 'named' | 'complex' | 'none'; parts?: 'combined' | 'separate'; materials: Record<string, object>; not_exported: string[]; [k: string]: unknown }

export function glb(parts: Part[], materials: string[]): Buffer {
  const chunks: Buffer[] = [], views: object[] = [], accessors: object[] = [], meshes: object[] = [], nodes: object[] = []; let at = 0;
  const put = (a: Float32Array | Uint32Array | Uint8Array, target: number) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = -b.length & 3; views.push({ buffer: 0, byteOffset: at, byteLength: b.length, target }); chunks.push(b, Buffer.alloc(pad)); at += b.length + pad; return views.length - 1; };
  for (const p of parts) {
    const primitives: object[] = [];
    for (const s of p.surfaces) {
      const n = s.position.length / 3; if (!s.index.length) continue;
      if (s.normal.length !== n * 3 || s.uv.length !== n * 2 || (s.color && s.color.length !== n * 3)) throw new Error(`${p.name}/${s.material}: array lengths do not agree`);
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < s.position.length; i++) { const v = Math.fround(s.position[i]); if (!Number.isFinite(v)) throw new Error(`${p.name}/${s.material}: a position is not a number`); lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }
      const acc = (v: number, componentType: number, count: number, type: string, more = {}) => accessors.push({ bufferView: v, componentType, count, type, ...more }) - 1;
      const attributes: Record<string, number> = { POSITION: acc(put(Float32Array.from(s.position), 34962), 5126, n, 'VEC3', { min: lo, max: hi }), NORMAL: acc(put(unit(s.normal), 34962), 5126, n, 'VEC3'), TEXCOORD_0: acc(put(Float32Array.from(s.uv), 34962), 5126, n, 'VEC2') };
      if (s.color) { const c = new Uint8Array(n * 4).fill(255); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 4 + k] = Math.round(Math.min(1, Math.max(0, s.color[i * 3 + k])) * 255); attributes.COLOR_0 = acc(put(c, 34962), 5121, n, 'VEC4', { normalized: true }); }
      primitives.push({ attributes, indices: acc(put(Uint32Array.from(s.index), 34963), 5125, s.index.length, 'SCALAR'), ...(s.material === undefined ? {} : { material: materials.indexOf(s.material) }) });
      if (s.material !== undefined && !materials.includes(s.material)) throw new Error(`${p.name}: no material "${s.material}"`);
    }
    if (primitives.length) nodes.push({ name: p.name, mesh: meshes.push({ name: p.name, primitives }) - 1 });
  }
  const json = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'tenderloin74 tools/unreal/glb.ts' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials: materials.map((name) => ({ name })), accessors, bufferViews: views, buffers: [{ byteLength: at }] }));
  const j = Buffer.concat([json, Buffer.alloc(-json.length & 3, 0x20)]), head = (len: number, kind: number) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(kind, 4); return h; };
  const top = Buffer.alloc(12); top.write('glTF', 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(12 + 8 + j.length + 8 + at, 8);
  return Buffer.concat([top, head(j.length, 0x4e4f534a), j, head(at, 0x004e4942), ...chunks]);
}
/** normals of length 1; a normal of length 0 (a collapsed triangle) points up, or the importer complains */
function unit(n: ArrayLike<number>) { const o = Float32Array.from(n); for (let i = 0; i < o.length; i += 3) { const l = Math.hypot(o[i], o[i + 1], o[i + 2]); if (l > 1e-6) { o[i] /= l; o[i + 1] /= l; o[i + 2] /= l; } else { o[i] = 0; o[i + 1] = 1; o[i + 2] = 0; } } return o; }

/** drops triangles without area and says how many there are left */
export function solid(s: Surface): Surface {
  const p = s.position, out: number[] = [];
  for (let i = 0; i < s.index.length; i += 3) { const [a, b, c] = [s.index[i] * 3, s.index[i + 1] * 3, s.index[i + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]); if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-9) out.push(s.index[i], s.index[i + 1], s.index[i + 2]); }
  return { ...s, index: out };
}

export function writePiece(dir: string, parts: Part[], meta: Meta) {
  const used = [...new Set(parts.flatMap((p) => p.surfaces.filter((s) => s.index.length && s.material !== undefined).map((s) => s.material!)))];
  const missing = used.filter((m) => !meta.materials[m]); if (missing.length) throw new Error(`${meta.id}: asset.json lacks ${missing.join(', ')}`);
  const d = path.join(dir, meta.id); fs.mkdirSync(d, { recursive: true });
  const b = glb(parts, used); fs.writeFileSync(path.join(d, `${meta.id}.glb`), b);
  fs.writeFileSync(path.join(d, 'asset.json'), JSON.stringify({ ...meta, mesh: `${meta.id}.glb`, parts: meta.parts ?? 'combined', materials: Object.fromEntries(used.map((m) => [m, meta.materials[m]])) }, null, 1) + '\n');
  return { bytes: b.length, triangles: parts.reduce((n, p) => n + p.surfaces.reduce((m, s) => m + s.index.length / 3, 0), 0) };
}
