/** decimate.ts <in.json> : { lock? (1: stays), pos, attr (n x k), idx, target } -> writes <in>.out.json { idx }. Vertices stay where they are (a subset is used), split seams stay closed. */
import fs from 'node:fs'; import { MeshoptSimplifier } from 'meshoptimizer'; await MeshoptSimplifier.ready;
const f = process.argv[2], j = JSON.parse(fs.readFileSync(f, 'utf8')), k = j.attr.length / (j.pos.length / 3), w = Array.from({ length: k }, () => j.weight ?? 0.02);
const [ix, err] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(j.idx), Float32Array.from(j.pos), 3, Float32Array.from(j.attr), k, w, j.lock ? Uint8Array.from(j.lock) : null, j.target * 3, 0.2, []);
fs.writeFileSync(f + '.out.json', JSON.stringify({ idx: Array.from(ix), err })); console.log('triangles', j.idx.length / 3, '->', ix.length / 3, 'error', err);
