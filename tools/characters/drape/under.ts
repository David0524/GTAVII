/**
 * under.ts <kit id> [outer slots 1,3] [margin 0.035] [press]: (press, metres: layers that lie on each other all over, a coat on a dress: only what is wholly under goes, and the
 * covered cloth that stays is pressed in until it lies that far under its cover; its weights stay its own)
 * takes out the trousers' (and a coat's shirt's) cloth lying well under the layer above it, in every level of
 * detail, and gives the covered cloth that stays the weights of what lies over it, so both bend alike. Taken out: at least `margin` above that layer's hem and 4 cm from its open edges, where nobody can look in. What is not there cannot come through when he sits.
 */
import fs from 'node:fs'; import * as THREE from 'three/webgpu';
import { BodyModel } from '../../../src/characters/body/BodyModel'; import { formatReady, readContainer, writeContainer } from '../../../src/characters/format';
import { generateAppearance } from '../../../src/characters/body/appearance'; import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { assemble } from '../../../src/characters/build/assemble'; import { fitGarment } from '../../../src/characters/build/garmentFit'; import { loadGarmentData } from '../../../src/characters/build/rbGarment';
(async () => {
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u)); await formatReady();
  const ab = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, body = new BodyModel(ab('public/characters/body.bin'));
  const press = +(process.argv[5] ?? 0), margin = +(process.argv[4] ?? 0.035), tops = (process.argv[3] ?? '1,3').split(',').map(Number), id = process.argv[2], file = `public/characters/rbg/${id}.bin`, g = await loadGarmentData('public/characters/rbg/', id), sex = /_w|blouse|shift|dress|skirt/.test(id) ? 0 : 1;
  const a = generateAppearance(7, { sex, age: 40 }), sh = body.evaluate({ ...a.body, stature: a.stature }), asm = assemble(body, sh, a, generateOutfit(7, { sex, age: 40 }), 0, false, { mhHide: g.hide, hung: true, keepShape: true, keepSlots: [], noStrands: true } as never);
  const fit = fitGarment(g as never, { ...asm.fitBody!, skinJ: body.skinJ, skinW: body.skinW } as never, {}), P = fit.pos, N = fit.nrm, slot = g.slot!, n = P.length / 3, I = g.idx;
  const up: number[][] = [0, 1, 2, 3, 4, 5].map(() => []); for (let i = 0; i < I.length; i += 3) for (const s of tops) if (slot[I[i]] === s) up[s].push(I[i], I[i + 1], I[i + 2]);
  let at: [number, number, number] = [0, 0, 0], far = 0; const OFF = Float32Array.from(g.off!), B = asm.fitBody!.pos, raw = (g.meta as { scales: number[][][] | number[][] }).scales, per = (Array.isArray((raw[0] as number[][])[0]) ? raw : [raw]) as number[][][];
  const hit = (O: number[], D: number[], T: number[]) => { for (let i = 0; i < T.length; i += 3) {
    const A = T[i] * 3, B = T[i + 1] * 3, C = T[i + 2] * 3; if (Math.abs(P[A + 1] - O[1]) > 0.2) continue; if (N[A] * D[0] + N[A + 1] * D[1] + N[A + 2] * D[2] < 0.2) continue;
    const e1 = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], e2 = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]], p = [D[1] * e2[2] - D[2] * e2[1], D[2] * e2[0] - D[0] * e2[2], D[0] * e2[1] - D[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-14) continue;
    const s = [O[0] - P[A], O[1] - P[A + 1], O[2] - P[A + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) continue; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
    const d = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (d > -0.01 && d < 0.09) { at = [i, u, w]; far = d; return true; } } return false; };
  const under = new Uint8Array(n), SJ = Uint8Array.from(g.sj), SW = Uint8Array.from(g.sw), cnt: Record<string, number> = {};
  for (let v = 0; v < n; v++) for (const s of tops) { if (slot[v] === 0 || slot[v] >= s && slot[v] !== 2 || slot[v] === s || slot[v] === 2 && s === 2) continue; if (slot[v] === 4) continue; const D = [N[v * 3], 0, N[v * 3 + 2]], l = Math.hypot(D[0], D[2]); if (l < 0.2) continue; D[0] /= l; D[2] /= l; const O = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
    // (from 3 cm behind: cloth that already stands out through its cover is found too)
    if (press && hit([O[0] - D[0] * 0.03, O[1], O[2] - D[2] * 0.03], D, up[s])) { const by = press - (far - 0.03); if (by > 0) { cnt.pressed = (cnt.pressed ?? 0) + 1; for (const ax of [0, 2]) { const [a, b, q] = per[g.piece![v]][ax], sc = Math.abs(B[a * 3 + ax] - B[b * 3 + ax]) / q; OFF[v * 3 + ax] -= D[ax] * by / sc; } } }
    if (!press && hit(O, D, up[s])) { const [t, u, w] = at, m = new Map<number, number>(); [1 - u - w, u, w].forEach((b, q) => { const c = up[s][t + q]; for (let k = 0; k < 4; k++) if (g.sw[c * 4 + k]) m.set(g.sj[c * 4 + k], (m.get(g.sj[c * 4 + k]) ?? 0) + b * g.sw[c * 4 + k]); });
      const e = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = e.reduce((x, y) => x + y[1], 0); for (let k = 0; k < 4; k++) { SJ[v * 4 + k] = e[k]?.[0] ?? 0; SW[v * 4 + k] = e[k] ? Math.round(e[k][1] / sum * 255) : 0; } SW[v * 4] += 255 - (SW[v * 4] + SW[v * 4 + 1] + SW[v * 4 + 2] + SW[v * 4 + 3]); cnt.weights = (cnt.weights ?? 0) + 1; }
    if (([[0, 0], [0, -margin], [0.04, 0], [-0.04, 0], [0.04, -margin], [-0.04, -margin], [0, 0.02]] as const).every(([side, dy]) => hit([O[0] + D[2] * side, O[1] + dy, O[2] - D[0] * side], D, up[s]))) { under[v] = 1; break; } }
  const c = readContainer(ab(file)) , out: Record<string, ArrayBufferView> = {};
  for (const [k, x] of c.blobs) { if (!k.startsWith('idx')) { out[k] = k === 'sj' ? SJ : k === 'sw' ? SW : k === 'off' ? OFF : x; continue; } const X = x as Uint16Array, keep: number[] = []; for (let i = 0; i < X.length; i += 3) if (under[X[i]] + under[X[i + 1]] + under[X[i + 2]] < (press ? 3 : 2)) keep.push(X[i], X[i + 1], X[i + 2]); cnt[k] = (X.length - keep.length) / 3; out[k] = Uint16Array.from(keep); }
  const blob = writeContainer(c.meta, out); fs.writeFileSync(file, blob); const f = 'public/characters/rbg/index.json', ix = JSON.parse(fs.readFileSync(f, 'utf8')), e = ix.garments.find((x: { id: string }) => x.id === id); e.bytes = blob.length; e.tris = (out.idx as Uint16Array).length / 3; fs.writeFileSync(f, JSON.stringify(ix, null, 1) + '\n'); console.log(id, 'taken out', JSON.stringify(cnt), 'left', e.tris);
})();
