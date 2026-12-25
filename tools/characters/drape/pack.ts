/** pack.ts <dir>: the finished pieces (tools/characters/drape/kit.py) as a garment kit, public/characters/rbg/<id>.bin and its index entry */
import fs from 'node:fs'; import path from 'node:path'; import { MeshoptSimplifier } from 'meshoptimizer'; import { writeContainer } from '../../../src/characters/format.ts'; await MeshoptSimplifier.ready;
const dir = process.argv[2], m = JSON.parse(fs.readFileSync(`${dir}/kit.json`, 'utf8')), OUT = path.resolve(import.meta.dirname, '../../../public/characters/rbg');
const rd = (n: string) => { const b = fs.readFileSync(`${dir}/${n}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const idx = new Uint32Array(rd('idx.u32')), pos = new Float32Array(rd('rest.f32')), n = pos.length / 3, lod = (t: number) => Uint16Array.from(MeshoptSimplifier.simplify(idx, pos, 3, Math.min(t * 3, idx.length), 0.05, [])[0]);
const blob = writeContainer(m.meta, { ref: new Uint16Array(rd('ref.u16')), w: new Float32Array(rd('w.f32')), off: new Float32Array(rd('off.f32')), piece: new Uint8Array(rd('piece.u8')), role: new Uint8Array(rd('role.u8')), fab: new Uint8Array(rd('fab.u8')), slot: new Uint8Array(rd('slot.u8')), hung: new Uint8Array(rd('hung.u8')), sj: new Uint8Array(rd('sj.u8')), sw: new Uint8Array(rd('sw.u8')), vcol: new Uint8Array(rd('vcol.u8')),
  idx_l2: lod(3500), idx_l3: lod(1100), uv: new Uint16Array(rd('uv.u16')), idx: Uint16Array.from(idx), hide: new Uint16Array(rd('hide.u16')) });
if (n > 65535) throw new Error('too many vertices'); fs.writeFileSync(path.join(OUT, `${m.meta.id}.bin`), blob);
const f = path.join(OUT, 'index.json'), ix = JSON.parse(fs.readFileSync(f, 'utf8')), old = ix.garments.find((g: any) => g.id === m.meta.id);
ix.garments = [...ix.garments.filter((g: any) => g.id !== m.meta.id), { id: m.meta.id, source: m.meta.source, kind: 'mh', licence: m.meta.licence, bytes: blob.length, tris: idx.length / 3, ...(old?.ktx2 ? { ktx2: old.ktx2 } : {}) }]; fs.writeFileSync(f, JSON.stringify(ix, null, 1));
console.log(m.meta.id, 'vertices', n, 'triangles', idx.length / 3, 'KB', Math.round(blob.length / 1024));
