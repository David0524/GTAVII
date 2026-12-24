/**
 * Recorded draws: an opaque object that has been drawn keeps its finished draw command (WebGPU: a render bundle of one
 * draw) and later frames replay it, without three's scene walk, render-object lookup, sort and encoding for it.
 *
 * Why one bundle per draw and not three's BundleGroup: culling stays per object, a turning camera re-records nothing, and
 * the replay runs at the start of the pass. (three replays its bundles in finishRender, after the transparent objects,
 * which painted opaque walls over shop glass.) The bundle only holds the command: matrices, materials and instance
 * tables live in buffers that LeanDraw.prepare keeps current every frame, by value. Anything the command itself depends
 * on (material, geometry, counts, pipeline, bind groups, buffers) is compared before each replay; on any difference the
 * object goes through three's normal path that frame and is recorded again.
 *
 * On WebGL2 there are no bundles: the same list calls backend.draw directly. ?recorded=0 turns it off.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import type { LeanDraw } from './leanDraw';
type Any = any;

interface Rec { dyn: Any; ctx: Any; ro: Any; object: Any; entry: Entry; material: Any; matV: number; over: Any; geometry: Any; count: number; inst: number; start: number; range: number; receive: boolean; lights: Any; pipeline: Any; gpu: Any; groups: Any[]; attrs: Any; buffers: Any[]; dispose: number; bundle: Any; info: number[]; dead: boolean; z: number; order: number }
interface Entry { object: Any; node: number; group: Any; recs: Map<Any, Rec> }
interface Flat { root: Any; dirty: boolean; nodes: Any[]; parent: number[]; vis: Uint8Array; entries: Entry[]; other: { object: Any; node: number; group: Any }[] }

export interface RecordedDraws { on: boolean; stats: { replayed: number; normal: number; recorded: number; late: number }; why: Record<string, number> | null; add(root: THREE.Object3D): void; off(): void }

const RECORD_PER_FRAME = 24;

export function installRecordedDraws(renderer: Any, lean: LeanDraw): RecordedDraws {
  const R = renderer, B = R.backend, gpu = B.isWebGPUBackend === true;
  const flats = new Map<Any, Flat>(), entryOf = new WeakMap<Any, Entry>();
  const D: RecordedDraws = { on: true, stats: { replayed: 0, normal: 0, recorded: 0, late: 0 }, why: null, add: (root) => { if (!flats.has(root)) flats.set(root, { root, dirty: true, nodes: [], parent: [], vis: new Uint8Array(0), entries: [], other: [] }); }, off: () => undefined };
  const no = (k: string) => { if (D.why) D.why[k] = (D.why[k] ?? 0) + 1; return false; };
  let budget = 0, frame = -1;

  const mark = new WeakMap<Any, Flat>();
  const onTree = (e: Any) => { const f = mark.get(e.target); if (f) f.dirty = true; };
  const build = (f: Flat) => {
    for (const n of f.nodes) { n.removeEventListener('childadded', onTree); n.removeEventListener('childremoved', onTree); }
    f.nodes = []; f.parent = []; f.entries = []; f.other = [];
    const walk = (o: Any, up: number, group: Any) => {
      if (o.isLight || o.isLOD || o.isSprite || o.isSkinnedMesh || o.isBatchedMesh || o.isClippingGroup || o.isBundleGroup || o.isLineLoop || o.occlusionTest) { f.other.push({ object: o, node: up, group }); return; }
      const ix = f.nodes.length; f.nodes.push(o); f.parent.push(up); mark.set(o, f);
      o.addEventListener('childadded', onTree); o.addEventListener('childremoved', onTree);
      if (o.isGroup) group = o;
      if (o.isMesh || o.isLine || o.isPoints) { let e = entryOf.get(o); if (!e) entryOf.set(o, e = { object: o, node: ix, group, recs: new Map() }); e.node = ix; e.group = group; f.entries.push(e); }
      for (const c of o.children) walk(c, ix, group);
    };
    walk(f.root, -1, null); f.vis = new Uint8Array(f.nodes.length); f.dirty = false;
  };

  const instances = (o: Any, g: Any) => (g.isInstancedBufferGeometry === true ? g.instanceCount : o.count ?? 1);
  const valid = (r: Rec, o: Any, over: Any): boolean => {
    const g = o.geometry;
    if (r.dead || o.material !== r.material || r.material.version !== r.matV) return no('material');
    if (g !== r.geometry || instances(o, g) !== r.inst || g.drawRange.start !== r.start || g.drawRange.count !== r.range) return no('geometry');
    if (r.over !== over || (over === null && r.receive !== o.receiveShadow)) return no('pass'); // depth-only draws clear receiveShadow while they draw
    for (const k in r.attrs) if (g.attributes[k] !== r.attrs[k]) return no('attributes');
    return true;
  };

  const base = THREE.StandardDrawingPipeline.prototype as Any, _v = new THREE.Vector4();
  class Lane extends THREE.StandardDrawingPipeline {
    scene: Any = null;
    override beginRenderList(list: Any) { const ctx = R._currentRenderContext; if (ctx) { (ctx.lane ??= []).length = 0; } super.beginRenderList(list); }
    override project(object: Any, camera: Any, groupOrder: number, list: Any, clip: Any) {
      if (object.isScene) this.scene = object;
      const f = D.on && lean.on && (this as Any)._bundleDepth === 0 && !camera.isArrayCamera ? flats.get(object) : undefined;
      if (!f) return base.project.call(this, object, camera, groupOrder, list, clip);
      if (f.dirty) build(f);
      const { nodes, parent, vis, entries } = f, ctx = R._currentRenderContext, lane: Rec[] = ctx.lane, over = this.scene?.overrideMaterial ?? null, shadow = over?.isShadowPassMaterial === true, frustum = (this as Any)._frustum, P = (this as Any)._projScreenMatrix, layers = camera.layers;
      for (let i = 0; i < nodes.length; i++) vis[i] = nodes[i].visible && (parent[i] < 0 || vis[parent[i]]) ? 1 : 0;
      // a group's renderOrder only counts when the group itself is on the camera's layers, as in three
      const orderOf = (g: Any) => (g && g.layers.test(layers) ? g.renderOrder : 0);
      for (const x of f.other) if (x.node < 0 || vis[x.node]) base.project.call(this, x.object, camera, x.group ? orderOf(x.group) : groupOrder, list, clip);
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i], o = e.object;
        if (vis[e.node] === 0 || !o.layers.test(layers)) continue;
        if (shadow && !o.castShadow) continue; // three's shadow pass skips these at draw time
        if (o.frustumCulled && !o.intersectsFrustum(frustum)) continue;
        const m = o.material, g = o.geometry, order = e.group ? orderOf(e.group) : groupOrder;
        if (g.boundingSphere === null) g.computeBoundingSphere();
        _v.copy(g.boundingSphere.center as Any).applyMatrix4(o.matrixWorld).applyMatrix4(P);
        if (Array.isArray(m)) { for (const q of g.groups) { const gm = m[q.materialIndex]; if (gm?.visible) (this as Any).pushRenderItem(list, o, g, gm, order, _v.z, q, clip); } continue; }
        if (!m.visible) continue;
        const r = e.recs.get(over ?? ctx);
        if (r !== undefined) { if (order === 0 && o.renderOrder === 0 && r.ctx === ctx && valid(r, o, over)) { r.z = _v.z; lane.push(r); continue; } e.recs.delete(over ?? ctx); }
        D.stats.normal++;
        (this as Any).pushRenderItem(list, o, g, m, order, _v.z, null, clip);
      }
    }
    override finishRenderList(list: Any) { const ctx = R._currentRenderContext; if (ctx?.lane?.length) { ctx.laneList = list; ctx.laneScene = this.scene; } super.finishRenderList(list); }
  }

  /** a normally drawn object: keep its command */
  lean.drawn = (ro, scene) => {
    const o = ro.object, e = entryOf.get(o); if (e === undefined || !D.on) return;
    const m = o.material, ctx = ro.context, over = scene.overrideMaterial ?? null;
    const skip = (k: string) => { if (D.why) { const n = `normal: ${k} ${o.name}`; D.why[n] = (D.why[n] ?? 0) + 1; } };
    if (Array.isArray(m) || ro.group || m.transparent || m.transmission > 0 || m.transmissionNode || m.backdropNode || o.renderOrder !== 0 || m.stencilWrite || m.blending === THREE.CustomBlending) return skip(m.transparent ? 'see-through' : 'kind');
    if (over !== null && over !== ro.material) return skip('own material in an override pass');
    if (over === null && m !== ro.material) return skip('material');
    if (Object.hasOwn(o, 'onBeforeRender') || Object.hasOwn(o, 'onAfterRender') || ro.clippingContext?.unionClippingCount > 0) return skip('callback');
    if (e.recs.has(over ?? ctx)) return skip('has a record');
    const f = R.info.frame; if (f !== frame) { frame = f; budget = RECORD_PER_FRAME; } if (budget-- <= 0) return skip('budget');
    const g = o.geometry, info: number[] = [], A = R._attributes, G = ro.getBindings(); let bundle: Any = null;
    const note = { update: (_o: Any, n: number, k: number) => { info.push(n, k); } };
    if (gpu) { const key = {}; B.beginBundle(ctx); try { B.draw(ro, note); } finally { B.finishBundle(ctx, key); } bundle = B.get(key).bundleGPU; if (!info.length) return; }
    const attrs: Any = {}; for (const k in g.attributes) attrs[k] = g.attributes[k];
    const r: Rec = { dyn: over !== null ? R.contextNode.id : ro.getDynamicCacheKey(), ctx, ro, object: o, entry: e, material: m, matV: m.version, over, geometry: g, count: 0, inst: instances(o, g), start: g.drawRange.start, range: g.drawRange.count, receive: o.receiveShadow, lights: ro.lightsNode, pipeline: ro.pipeline, gpu: B.get(ro.pipeline).pipeline, groups: G.map((x: Any) => B.get(x).group), attrs, buffers: [...ro.getVertexBuffers(), ro.getIndex()].map((a: Any) => (a ? B.get(a).buffer : null)), dispose: A.disposeVersion, bundle, info, dead: false, z: 0, order: 0 };
    const od = ro.onDispose; ro.onDispose = () => { r.dead = true; no('disposed'); if (e.recs.get(over ?? ctx) === r) e.recs.delete(over ?? ctx); od?.(); };
    e.recs.set(over ?? ctx, r); D.stats.recorded++; if (D.why) no(`rec ctx${e.recs.size}`);
  };

  const usable = (r: Rec, lights: Any): boolean => {
    const ro = r.ro, G = ro.getBindings();
    if (r.dead || ro.lightsNode !== lights) return no('lights');
    if (ro.pipeline !== r.pipeline) return no('pipeline');
    for (let i = 0; i < G.length; i++) if (B.get(G[i]).group !== r.groups[i]) return no('bind group');
    if (r.dispose !== R._attributes.disposeVersion) { const V = [...ro.getVertexBuffers(), ro.getIndex()]; for (let i = 0; i < V.length; i++) if (V[i] && (!R._attributes.has(V[i]) || B.get(V[i]).buffer !== r.buffers[i])) return no('buffer'); r.dispose = R._attributes.disposeVersion; }
    return true;
  };
  const run = (ctx: Any) => {
    const lane: Rec[] | undefined = ctx.lane; if (!lane?.length || !ctx.laneList || R.opaque === false) return;
    const lights = ctx.laneList.lightsNode, scene = ctx.laneScene, camera = ctx.camera, render = R._nodes.nodeFrame.renderId, out: Any[] = [], late: Rec[] = [];
    ctx.laneList = null; lane.sort((a, b) => a.z - b.z);
    for (let i = 0; i < lane.length; i++) {
      const r = lane[i], ro = r.ro, st = ro.getNodeBuilderState(), m = r.material; ro.camera = camera;
      // per variant and per material once a render: light setup, fog or environment changed; blending, side, depth flags changed
      if (r.over === null && st.lrKey !== render) { st.lrKey = render; st.lrDyn = ro.getDynamicCacheKey(); }
      if (r.over !== null ? R.contextNode.id !== r.dyn : r.dyn !== st.lrDyn && r.dyn !== ro.getDynamicCacheKey()) { late.push(r); no('variant'); continue; }
      const after = lean.prepare(ro);
      if (r.over === null && m.lr !== render) { m.lr = render; R._pipelines.updateForRender(ro); }
      if (!usable(r, lights)) { late.push(r); continue; }
      if (gpu) out.push(r.bundle); else B.draw(ro, R.info);
      if (after) R._nodes.updateAfter(ro);
      if (gpu) for (let k = 0; k < r.info.length; k += 2) R.info.update(r.object, r.info[k], r.info[k + 1]);
    }
    D.stats.replayed += lane.length - late.length; D.stats.late += late.length;
    if (out.length) { const d = B.get(ctx); d.currentPass.executeBundles(out); d.currentSets = { attributes: {}, bindingGroups: [], pipeline: null, index: null }; } // replay clears the pass's bindings
    for (const r of late) { r.entry.recs.delete(r.over ?? ctx); R._currentRenderObjectFunction(r.object, scene, camera, r.object.geometry, r.object.material, null, lights, r.ro.clippingContext, null); }
    lane.length = 0;
  };
  const prev = R.drawingPipeline, begin = B.beginRender;
  R.drawingPipeline = new Lane();
  B.beginRender = function (ctx: Any) { begin.call(this, ctx); run(ctx); };
  D.off = () => { D.on = false; lean.drawn = null; delete B.beginRender; R.drawingPipeline = prev; };
  return D;
}
