// N people over T body shapes, three ways to draw them. Same triangles, same material cost, same bone-atlas fetches.
//  perShape: today's (one InstancedBufferGeometry per shape) | batched: BatchedMesh | pull: one instanced draw, vertices read from a texture
import * as THREE from 'three/webgpu';
import { attribute, vertexIndex, instanceIndex, textureLoad, ivec2, int, vec3, vec4, float, Fn, dot, mat3, positionLocal, normalLocal, batch, varying } from 'three/tsl';
void batch; void mat3; void vec4; void float;
const q = new URLSearchParams(location.search), mode = q.get('mode')!, N = +(q.get('n') ?? 120), T = +(q.get('t') ?? 60), seg = +(q.get('seg') ?? 38);
const r = new THREE.WebGPURenderer({ antialias: false, forceWebGL: q.has('webgl') }); r.setSize(320, 180); document.body.append(r.domElement); await r.init();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200); cam.position.set(0, 2, 30); scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2));
const shapes = Array.from({ length: T }, (_, i) => { const g = new THREE.SphereGeometry(0.3 + 0.01 * (i % 7), seg, seg); g.scale(1, 2.5, 1); return g; });
const tris = shapes[0].index!.count / 3, V = shapes[0].attributes.position.count;
const place = (i: number, t: number) => [(i % 20) - 10 + Math.sin(t + i) * 0.1, 0, -Math.floor(i / 20) * 2] as const;
const mat = () => new THREE.MeshStandardNodeMaterial();
let update: (t: number) => void;
if (mode === 'perShape') {
  const m = mat(), iA = attribute('iA', 'vec4') as any; m.positionNode = positionLocal.add(iA.xyz);
  const ms = shapes.map((g) => { const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; for (const k of ['position', 'normal', 'uv']) ig.setAttribute(k, g.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('iA', a); const o = new THREE.Mesh(ig, m); o.frustumCulled = false; scene.add(o); return { ig, a, o }; });
  update = (t) => { for (const s of ms) s.ig.instanceCount = 0; for (let i = 0; i < N; i++) { const s = ms[i % T], k = s.ig.instanceCount++; s.a.array.set(place(i, t), k * 4); } for (const s of ms) { s.o.visible = s.ig.instanceCount > 0; s.a.needsUpdate = true; s.a.clearUpdateRanges(); s.a.addUpdateRange(0, s.ig.instanceCount * 4); } };
} else if (mode === 'batched') {
  const b = new THREE.BatchedMesh(N, V * T, tris * 3 * T, mat()); const ids = shapes.map((g) => b.addGeometry(g)); const ins = Array.from({ length: N }, (_, i) => b.addInstance(ids[i % T])); b.frustumCulled = false; b.sortObjects = false; scene.add(b); const M = new THREE.Matrix4();
  update = (t) => { for (let i = 0; i < N; i++) { M.makeTranslation(...place(i, t)); b.setMatrixAt(ins[i], M); } };
} else {
  // one row block per shape: triangle corners unrolled, position then normal texels
  const C = tris * 3, W = 2048, rows = Math.ceil(C / W), data = new Float32Array(W * rows * T * 2 * 4), tex = new THREE.DataTexture(data, W, rows * T * 2, THREE.RGBAFormat, THREE.FloatType);
  shapes.forEach((g, s) => { const p = g.attributes.position, n = g.attributes.normal, ix = g.index!; for (let c = 0; c < C; c++) { const v = ix.getX(c), y = (s * 2) * rows + Math.floor(c / W), o = (y * W + (c % W)) * 4, o2 = ((y + rows) * W + (c % W)) * 4; data.set([p.getX(v), p.getY(v), p.getZ(v), 1], o); data.set([n.getX(v), n.getY(v), n.getZ(v), 0], o2); } }); tex.needsUpdate = true;
  const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.BufferAttribute(new Float32Array(C * 3), 3)); const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('iA', a); ig.instanceCount = N;
  const m = mat(), iA = attribute('iA', 'vec4') as any, vN = varying(vec3(0, 1, 0)); const at = (off: number) => textureLoad(tex, ivec2(int(vertexIndex).mod(W), int(iA.w).mul(2).add(off).mul(rows).add(int(vertexIndex).div(W))));
  m.positionNode = Fn(() => { (vN as any).assign(at(1).xyz); return at(0).xyz.add(iA.xyz); })(); m.normalNode = (await import('three/tsl')).transformNormalToView(vN).normalize();
  const o = new THREE.Mesh(ig, m); o.frustumCulled = false; scene.add(o);
  update = (t) => { for (let i = 0; i < N; i++) { const [x, y, z] = place(i, t); a.array.set([x, y, z, i % T], i * 4); } a.needsUpdate = true; };
}
void instanceIndex; void dot; void normalLocal;
let gl = 0; const G = (r.backend as any).gl; if (G) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = G[k].bind(G); G[k] = (...a: any[]) => { gl++; return f(...a); }; }
if (G) { const e = (r.backend as any).extensions?.get?.('WEBGL_multi_draw'); if (e) { const f = e.multiDrawElementsWEBGL.bind(e); e.multiDrawElementsWEBGL = (...a: any[]) => { gl++; return f(...a); }; } }
if ((globalThis as any).GPURenderPassEncoder) for (const k of ['draw', 'drawIndexed']) { const P = (globalThis as any).GPURenderPassEncoder.prototype, f = P[k]; P[k] = function (...a: any[]) { gl++; return f.apply(this, a); }; }
const rt = new THREE.RenderTarget(320, 180); r.setRenderTarget(rt);
const cpu: number[] = [], full: number[] = []; let calls = 0;
for (let f = 0; f < 60; f++) { gl = 0; const t0 = performance.now(); update(f / 60); r.render(scene, cam); const t1 = performance.now(); await r.readRenderTargetPixelsAsync(rt, 0, 0, 1, 1); if (f >= 20) { cpu.push(t1 - t0); full.push(performance.now() - t0); calls = gl; } }
const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, 320, 180) as any; let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 5) lit++;
const med = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2);
(window as any).R = { mode, backend: q.has('webgl') ? 'webgl2' : 'webgpu', N, T, tris, drawCommands: calls, three: r.info.render.drawCalls, cpuMs: med(cpu), frameMs: med(full), litPx: lit };
