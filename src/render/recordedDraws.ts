/**
 * Recorded draws: an opaque object that has been drawn keeps its finished draw command (WebGPU: a render bundle of one
 * draw) and later frames replay it, without three's scene walk, render-object lookup, sort and encoding for it.
 *
 * Why one bundle per draw and not three's BundleGroup: culling stays per object, a turning camera re-records nothing, and
 * each replay runs at the object's own place in three's sorted list. (three replays its bundles in finishRender, after the
 * transparent objects, which painted opaque walls over shop glass; and at equal depth the last draw wins.) The bundle only holds the command: matrices, materials and instance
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

interface Rec { /** face side the pass's shared override material had for this object */ side: number; flags: Any[]; dyn: Any; ctx: Any; ro: Any; object: Any; entry: Entry; material: Any; matV: number; over: Any; geometry: Any; count: number; inst: number; start: number; range: number; receive: boolean; lights: Any; pipeline: Any; gpu: Any; groups: Any[]; attrs: Any; buffers: Any[]; dispose: number; bundle: Any; info: number[]; dead: boolean }
interface Entry { object: Any; node: number; group: Any; recs: Map<Any, Rec>; /** what this part was last really drawn with, by pass: its shader is built */ drew: Map<Any, { m: Any; v: number; g: Any }>; /** the spheres the cached bounds came from, and values that tell if one was recomputed in place */ cull: Any; sort: Any; cr: number; cx: number; sr: number; sx: number; seen: number; /** the person or detailed building this part belongs to: drawn whole or not at all */ unit: Unit | null }
interface Unit { root: Any; pass: number; broken: boolean }
interface Flat { root: Any; dirty: boolean; nodes: Any[]; parent: number[]; vis: Uint8Array; /** last seen position, quaternion, scale and a sample of the world matrix */ trs: Float64Array; moved: Uint8Array; /** 1: has its own updateMatrixWorld (skinned mesh, camera); 2: below such a node */ own: Uint8Array; /** goes up when a node's world matrix is recomputed */ stamp: Uint32Array; /** per entry: world bounds for culling (x y z r), world centre for sorting (x y z) */ box: Float64Array; /** per entry: the stamp the bounds were made at, 0 = none */ at: Uint32Array; entries: Entry[]; other: { object: Any; node: number; group: Any }[] }

export interface RecordedDraws { on: boolean; /** take every top-level object of a scene drawn with it, not only those added */ all: boolean; /** flat matrix updates */ matrices: boolean; /** engine's build budget: has this held-back building been shown whole? */ shown: (root: THREE.Object3D) => boolean; /** meshes someone waits to see drawn (engine/nearStreet.ts, budget.track). The wait is ticked off on the normal path, which a replay skips: they are drawn there while asked for */ awaited: () => ReadonlyMap<object, unknown> | null | undefined; stats: { replayed: number; normal: number; recorded: number; late: number }; why: Record<string, number> | null; add(root: THREE.Object3D): void; off(): void }

const RECORD_PER_FRAME = 24;
const NO_CALL = THREE.Object3D.prototype as Any;

export function installRecordedDraws(renderer: Any, lean: LeanDraw): RecordedDraws {
  const R = renderer, B = R.backend, gpu = B.isWebGPUBackend === true;
  const flats = new WeakMap<Any, Flat>(), entryOf = new WeakMap<Any, Entry>();
  const D: RecordedDraws = { on: true, all: true, matrices: true, shown: () => true, awaited: () => null, stats: { replayed: 0, normal: 0, recorded: 0, late: 0 }, why: null, add: (root) => { if (flats.has(root)) return; const f: Flat = { root, dirty: true, nodes: [], parent: [], vis: new Uint8Array(0), trs: new Float64Array(0), moved: new Uint8Array(0), own: new Uint8Array(0), stamp: new Uint32Array(0), box: new Float64Array(0), at: new Uint32Array(0), entries: [], other: [] }; flats.set(root, f);
    if ((root as Any).updateMatrixWorld === plain) root.updateMatrixWorld = function (force?: boolean) { if (!D.on || !D.matrices) return plain.call(this, force); if (f.dirty) build(f); matrices(f, force === true); }; }, off: () => undefined };
  const no = (k: string) => { if (D.why) D.why[k] = (D.why[k] ?? 0) + 1; return false; };
  let budget = 0, frame = -1, passes = 0;

  const mark = new WeakMap<Any, Flat>();
  const onTree = (e: Any) => { const f = mark.get(e.target); if (f) f.dirty = true; };
  const build = (f: Flat) => {
    for (const n of f.nodes) { n.removeEventListener('childadded', onTree); n.removeEventListener('childremoved', onTree); }
    f.nodes = []; f.parent = []; f.entries = []; f.other = [];
    const walk = (o: Any, up: number, group: Any, unit: Unit | null) => {
      if (!unit && (o.name?.startsWith?.('character:') || o.userData?.whole)) unit = { root: o, pass: -1, broken: false };
      if (o.isLight || o.isLOD || o.isSprite || o.isBatchedMesh || o.isClippingGroup || o.isBundleGroup || o.isLineLoop || o.occlusionTest) { f.other.push({ object: o, node: up, group }); return; }
      const ix = f.nodes.length; f.nodes.push(o); f.parent.push(up); mark.set(o, f);
      o.addEventListener('childadded', onTree); o.addEventListener('childremoved', onTree);
      if (o.isGroup) group = o;
      if (o.isMesh || o.isLine || o.isPoints) { let e = entryOf.get(o); if (!e) entryOf.set(o, e = { object: o, node: ix, group, recs: new Map(), drew: new Map(), cull: null, sort: null, cr: 0, cx: 0, sr: 0, sx: 0, seen: 0, unit: null }); e.node = ix; e.group = group; e.unit = unit; f.entries.push(e); }
      for (const c of o.children) walk(c, ix, group, unit);
    };
    walk(f.root, -1, null, null); const n = f.nodes.length; f.vis = new Uint8Array(n); f.moved = new Uint8Array(n); f.trs = new Float64Array(n * 14).fill(NaN); f.own = new Uint8Array(n); f.stamp = new Uint32Array(n).fill(1); f.box = new Float64Array(f.entries.length * 7); f.at = new Uint32Array(f.entries.length); f.dirty = false;
    for (let i = 0; i < n; i++) f.own[i] = f.parent[i] >= 0 && f.own[f.parent[i]] ? 2 : f.nodes[i] !== f.root && f.nodes[i].updateMatrixWorld !== plain ? 1 : 0;
  };
  /** three's updateMatrixWorld for a flattened tree: same results, but a node whose position, rotation, scale and parent
   *  are as last frame keeps its matrices. The world-matrix sample catches code that moved a node and put it back. */
  const plain = THREE.Object3D.prototype.updateMatrixWorld;
  const matrices = (f: Flat, force: boolean) => {
    const { nodes, parent, trs, moved, own } = f, top = f.root.parent;
    for (let i = 0, k = 0; i < nodes.length; i++, k += 14) {
      const o = nodes[i], up = parent[i] < 0 ? force : moved[parent[i]] === 1;
      if (own[i] === 2) continue;
      if (own[i] === 1) { o.updateMatrixWorld(up); continue; } // (its bounds are made afresh every pass)
      const p = o.position, q = o.quaternion, s = o.scale, e = o.matrixWorld.elements; let ch = up || o.matrixWorldNeedsUpdate;
      if (!ch && o.matrixAutoUpdate) ch = trs[k] !== p.x || trs[k + 1] !== p.y || trs[k + 2] !== p.z || trs[k + 3] !== q._x || trs[k + 4] !== q._y || trs[k + 5] !== q._z || trs[k + 6] !== q._w || trs[k + 7] !== s.x || trs[k + 8] !== s.y || trs[k + 9] !== s.z || o.pivot !== null;
      if (!ch) ch = trs[k + 10] !== e[0] || trs[k + 11] !== e[12] || trs[k + 12] !== e[13] || trs[k + 13] !== e[14];
      moved[i] = ch ? 1 : 0; if (!ch) continue; f.stamp[i]++;
      if (o.matrixAutoUpdate) o.updateMatrix();
      if (o.matrixWorldAutoUpdate === true) { const P = parent[i] < 0 ? top : nodes[parent[i]]; if (P) o.matrixWorld.multiplyMatrices(P.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); }
      o.matrixWorldNeedsUpdate = false;
      trs[k] = p.x; trs[k + 1] = p.y; trs[k + 2] = p.z; trs[k + 3] = q._x; trs[k + 4] = q._y; trs[k + 5] = q._z; trs[k + 6] = q._w; trs[k + 7] = s.x; trs[k + 8] = s.y; trs[k + 9] = s.z; trs[k + 10] = e[0]; trs[k + 11] = e[12]; trs[k + 12] = e[13]; trs[k + 13] = e[14];
    }
    for (const x of f.other) x.object.updateMatrixWorld(x.node < 0 ? force : moved[x.node] === 1);
  };

  /** pipeline state three only re-reads when an object is prepared: compared at every replay, so no needsUpdate is needed */
  const flags = (m: Any): Any[] => [m.side, m.shadowSide, m.blending, m.depthTest, m.depthWrite, m.depthFunc, m.colorWrite, m.alphaTest, m.alphaToCoverage, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.premultipliedAlpha, m.transparent, m.stencilWrite, m.wireframe];
  const sameFlags = (f: Any[], m: Any) => f[0] === m.side && f[1] === m.shadowSide && f[2] === m.blending && f[3] === m.depthTest && f[4] === m.depthWrite && f[5] === m.depthFunc && f[6] === m.colorWrite && f[7] === m.alphaTest && f[8] === m.alphaToCoverage && f[9] === m.polygonOffset && f[10] === m.polygonOffsetFactor && f[11] === m.polygonOffsetUnits && f[12] === m.premultipliedAlpha && f[13] === m.transparent && f[14] === m.stencilWrite && f[15] === m.wireframe;
  const instances = (o: Any, g: Any) => (g.isInstancedBufferGeometry === true ? g.instanceCount : o.count ?? 1);
  const valid = (r: Rec, o: Any, over: Any): boolean => {
    const g = o.geometry;
    if (r.dead || o.material !== r.material || r.material.version !== r.matV) return no('material');
    if (!sameFlags(r.flags, r.material)) return no('material flags');
    if (g !== r.geometry || instances(o, g) !== r.inst || g.drawRange.start !== r.start || g.drawRange.count !== r.range) return no('geometry');
    if (r.over !== over || (over === null && r.receive !== o.receiveShadow)) return no('pass'); // depth-only draws clear receiveShadow while they draw
    for (const k in r.attrs) if (g.attributes[k] !== r.attrs[k]) return no('attributes');
    return true;
  };

  const base = THREE.StandardDrawingPipeline.prototype as Any, _v = new THREE.Vector4(), _s = new THREE.Sphere(), _planes = new Float64Array(24), PLAIN_CULL = (THREE.Mesh.prototype as Any).intersectsFrustum;
  class Lane extends THREE.StandardDrawingPipeline {
    scene: Any = null;
    /** three's own list and order; items are pooled, so the tag is always written */
    override pushRenderItem(list: Any, object: Any, geometry: Any, material: Any, order: number, z: number, group: Any, clip: Any, rec: Rec | null = null) {
      const n = list.opaque.length, t = list.transparent.length; (base.pushRenderItem as Any).call(this, list, object, geometry, material, order, z, group, clip);
      if (list.opaque.length > n) list.opaque[n].rec = rec; else if (list.transparent.length > t) list.transparent[t].rec = null;
    }
    override project(object: Any, camera: Any, groupOrder: number, list: Any, clip: Any) {
      if (object.isScene) this.scene = object;
      let f = D.on && lean.on && (this as Any)._bundleDepth === 0 && !camera.isArrayCamera ? flats.get(object) : undefined;
      if (!f && D.on && D.all && lean.on && object.parent !== null && object.parent === this.scene && !camera.isArrayCamera && !(object.isLight || object.isCamera || object.isSprite || object.isLOD)) { D.add(object); f = flats.get(object); }
      if (!f) return base.project.call(this, object, camera, groupOrder, list, clip);
      if (f.dirty) build(f);
      const { nodes, parent, vis, entries } = f, ctx = R._currentRenderContext, over = this.scene?.overrideMaterial ?? null, shadow = over?.isShadowPassMaterial === true, frustum = (this as Any)._frustum, P = (this as Any)._projScreenMatrix, layers = camera.layers;
      for (let i = 0; i < nodes.length; i++) vis[i] = nodes[i].visible && (parent[i] < 0 || vis[parent[i]]) ? 1 : 0;
      // a group's renderOrder only counts when the group itself is on the camera's layers, as in three
      const orderOf = (g: Any) => (g && g.layers.test(layers) ? g.renderOrder : 0);
      for (const x of f.other) if (x.node < 0 || vis[x.node]) base.project.call(this, x.object, camera, x.group ? orderOf(x.group) : groupOrder, list, clip);
      const { own, stamp, box, at } = f, E = P.elements, F = _planes; for (let i = 0; i < 6; i++) { const q = frustum.planes[i], n = q.normal; F[i * 4] = n.x; F[i * 4 + 1] = n.y; F[i * 4 + 2] = n.z; F[i * 4 + 3] = q.constant; }
      const pass = ++passes, mine = list.opaque.length, wanted = D.awaited();
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i], o = e.object, unit = e.unit; if (unit && unit.pass !== pass) { unit.pass = pass; unit.broken = false; }
        if (vis[e.node] === 0 || !o.layers.test(layers)) continue;
        if (shadow && !o.castShadow) continue; // three's shadow pass skips these at draw time
        const m = o.material, g = o.geometry, order = e.group ? orderOf(e.group) : groupOrder, k = i * 7;
        if (o.intersectsFrustum !== PLAIN_CULL) { // its own culling rule: ask it, as three does
          if (o.frustumCulled && !o.intersectsFrustum(frustum)) continue;
          if (g.boundingSphere === null) g.computeBoundingSphere();
          _v.copy(g.boundingSphere.center as Any).applyMatrix4(o.matrixWorld).applyMatrix4(P);
        } else {
          // world bounds are kept until the object's matrix or its spheres change; the sums are three's, term for term
          let cs = o.boundingSphere; if (cs === null && o.frustumCulled) { o.computeBoundingSphere(); cs = o.boundingSphere; }
          if (g.boundingSphere === null) g.computeBoundingSphere();
          const ss = g.boundingSphere; if (!cs) cs = ss;
          const st = own[e.node] === 0 && D.matrices ? stamp[e.node] : 0;
          if (st === 0 || at[i] !== st || e.cull !== cs || e.cr !== cs.radius || e.cx !== cs.center.x || e.sort !== ss || e.sr !== ss.radius || e.sx !== ss.center.x) {
            _s.copy(cs).applyMatrix4(o.matrixWorld); box[k] = _s.center.x; box[k + 1] = _s.center.y; box[k + 2] = _s.center.z; box[k + 3] = _s.radius;
            _v.copy(ss.center).applyMatrix4(o.matrixWorld); box[k + 4] = _v.x; box[k + 5] = _v.y; box[k + 6] = _v.z; // (world matrices are affine: w stays 1)
            at[i] = st; e.cull = cs; e.cr = cs.radius; e.cx = cs.center.x; e.sort = ss; e.sr = ss.radius; e.sx = ss.center.x;
          }
          if (o.frustumCulled) {
            const x = box[k], y = box[k + 1], z = box[k + 2], nr = -box[k + 3];
            if (F[0] * x + F[1] * y + F[2] * z + F[3] < nr || F[4] * x + F[5] * y + F[6] * z + F[7] < nr || F[8] * x + F[9] * y + F[10] * z + F[11] < nr || F[12] * x + F[13] * y + F[14] * z + F[15] < nr || F[16] * x + F[17] * y + F[18] * z + F[19] < nr || F[20] * x + F[21] * y + F[22] * z + F[23] < nr) continue;
          }
          _v.z = E[2] * box[k + 4] + E[6] * box[k + 5] + E[10] * box[k + 6] + E[14] * 1;
        }
        if (Array.isArray(m)) { if (unit) unit.broken = true; for (const q of g.groups) { const gm = m[q.materialIndex]; if (gm?.visible) (this as Any).pushRenderItem(list, o, g, gm, order, _v.z, q, clip); } continue; }
        if (!m.visible) continue;
        const r = e.recs.get(over ?? ctx);
        if (r !== undefined && !wanted?.has(o)) { if (r.ctx === ctx && valid(r, o, over)) { this.pushRenderItem(list, o, g, m, order, _v.z, null, clip, r); continue; } e.recs.delete(over ?? ctx); }
        D.stats.normal++;
        if (unit) { const w = e.drew.get(over ?? ctx); if (w === undefined || w.m !== m || w.v !== m.version || w.g !== g) unit.broken = true; } // a see-through part that has been drawn is no reason to hold the rest
        (this as Any).pushRenderItem(list, o, g, m, order, _v.z, null, clip);
      }
      // engine's build budget leaves a person out whole while any part waits for its shader: replaying the other parts
      // would show a body without a head. One part on the normal path sends the whole unit there
      const Q = list.opaque; for (let i = mine; i < Q.length; i++) if (Q[i].rec?.entry.unit?.broken) { Q[i].rec = null; D.stats.normal++; }
    }
  }

  /** a normally drawn object: keep its command */
  lean.drawn = (ro, scene) => {
    const o = ro.object, e = entryOf.get(o); if (e === undefined || !D.on) return;
    const m = o.material, ctx = ro.context, over = scene.overrideMaterial ?? null;
    if (e.unit) { const w = e.drew.get(over ?? ctx); if (w) { w.m = m; w.v = m.version; w.g = o.geometry; } else e.drew.set(over ?? ctx, { m, v: m.version, g: o.geometry }); }
    const skip = (k: string) => { if (D.why) { const n = `normal: ${k} ${o.name}`; D.why[n] = (D.why[n] ?? 0) + 1; } };
    if (Array.isArray(m) || ro.group || m.transparent || m.transmission > 0 || m.transmissionNode || m.backdropNode || m.stencilWrite || m.blending === THREE.CustomBlending) return skip(m.transparent ? 'see-through' : 'kind');
    if (over !== null && over !== ro.material) return skip('own material in an override pass');
    if (over === null && m !== ro.material) return skip('material');
    if (Object.hasOwn(o, 'onBeforeShadow') || Object.hasOwn(o, 'onAfterShadow') || ro.clippingContext?.unionClippingCount > 0) return skip('callback'); // draw callbacks are called by the replay, shadow ones are not
    if (e.recs.has(over ?? ctx)) return skip('has a record');
    if (e.unit?.root.userData.whole && !D.shown(e.unit.root)) return skip('building held back');
    if (++e.seen < 4) return skip('new'); // one-off renders and passers-by are not worth a record
    const f = R.info.frame; if (f !== frame) { frame = f; budget = RECORD_PER_FRAME; } if (budget-- <= 0) return skip('budget');
    const g = o.geometry, info: number[] = [], A = R._attributes, G = ro.getBindings(); let bundle: Any = null;
    const note = { update: (_o: Any, n: number, k: number) => { info.push(n, k); } };
    if (gpu) { const key = {}; B.beginBundle(ctx); try { B.draw(ro, note); } finally { B.finishBundle(ctx, key); } bundle = B.get(key).bundleGPU; if (!info.length) return; }
    const attrs: Any = {}; for (const k in g.attributes) attrs[k] = g.attributes[k];
    const r: Rec = { side: ro.material.side, flags: flags(m), dyn: over !== null ? R.contextNode.id : ro.getDynamicCacheKey(), ctx, ro, object: o, entry: e, material: m, matV: m.version, over, geometry: g, count: 0, inst: instances(o, g), start: g.drawRange.start, range: g.drawRange.count, receive: o.receiveShadow, lights: ro.lightsNode, pipeline: ro.pipeline, gpu: B.get(ro.pipeline).pipeline, groups: G.map((x: Any) => B.get(x).group), attrs, buffers: [...ro.getVertexBuffers(), ro.getIndex()].map((a: Any) => (a ? B.get(a).buffer : null)), dispose: A.disposeVersion, bundle, info, dead: false };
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
  /** one record at its place in the pass; false = it must go three's way */
  const replay = (r: Rec, out: Any[], lights: Any, scene: Any, camera: Any, render: number): boolean => {
    const ro = r.ro, o = r.object, st = ro.getNodeBuilderState(), m = r.material; ro.camera = camera;
    // per variant and per material once a render: light setup, fog or environment changed; blending, side, depth flags changed
    if (r.over === null && st.lrKey !== render) { st.lrKey = render; st.lrDyn = ro.getDynamicCacheKey(); }
    if (r.over !== null ? R.contextNode.id !== r.dyn : r.dyn !== st.lrDyn && r.dyn !== ro.getDynamicCacheKey()) return no('variant');
    if (r.dead || ro.lightsNode !== lights) return no('lights');
    // where three calls them: before the object's values are read, and once it is in the pass
    if (o.onBeforeRender !== NO_CALL.onBeforeRender) o.onBeforeRender(R, scene, camera, r.geometry, m, null);
    const after = lean.prepare(ro);
    if (r.over === null && m.lr !== render) { m.lr = render; R._pipelines.updateForRender(ro); }
    if (!usable(r, lights)) return false;
    if (gpu) { out.push(r.bundle); for (let k = 0; k < r.info.length; k += 2) R.info.update(o, r.info[k], r.info[k + 1]); }
    // WebGL2 reads face side from the material as it draws, and a shadow pass's one material is set per object: a bundle has it built in
    else if (r.over === null) B.draw(ro, R.info);
    else { const x = r.over, side = x.side, tr = x.transparent; x.side = r.side; x.transparent = false; B.draw(ro, R.info); x.side = side; x.transparent = tr; }
    if (after) R._nodes.updateAfter(ro);
    if (o.onAfterRender !== NO_CALL.onAfterRender) o.onAfterRender(R, scene, camera, r.geometry, m, null);
    return true;
  };
  const prev = R.drawingPipeline, objects = R._renderObjects as (...a: Any[]) => void;
  R.drawingPipeline = new Lane();
  /** three's loop over a sorted list, with neighbouring records replayed together. The order is three's own: surfaces at
   *  the same depth are decided by who draws last, so replaying everything first changed pixels */
  R._renderObjects = function (list: Any[], camera: Any, scene: Any, lights: Any, passId: Any = null) {
    const off = !D.on || !lean.on || passId !== null || this._currentRenderBundle !== null || this._handleObjectFunction !== this._renderObjectDirect; // compileAsync has its own function
    if (off) { objects.call(this, list, camera, scene, lights, passId); return; }
    const ctx = this._currentRenderContext, render = this._nodes.nodeFrame.renderId, out: Any[] = [];
    const flush = () => { if (!out.length) return; const d = B.get(ctx); d.currentPass.executeBundles(out); d.currentSets = { attributes: {}, bindingGroups: [], pipeline: null, index: null }; out.length = 0; }; // replay clears the pass's bindings
    // three hands passes with the same scene and camera (Ultra's normals pre-pass, inside the colour pass) one list and
    // re-fills its items while we walk them: keep this pass's records, and never replay one made for another pass
    const recs: (Rec | null)[] = new Array(list.length); for (let i = 0; i < list.length; i++) { const q = list[i].rec; recs[i] = q && q.object === list[i].object && q.ctx === ctx ? q : null; } // (the sky goes into a pooled item without a tag of its own)
    let bad: Set<Unit> | null = null; // before anything draws: a part that lost its record takes its whole person along
    for (const rec of recs) if (rec?.entry.unit && (rec.dead || rec.ro.lightsNode !== lights || rec.ro.pipeline !== rec.pipeline)) (bad ??= new Set()).add(rec.entry.unit);
    for (let i = 0; i < list.length; i++) {
      const it = list[i], q = recs[i] ?? null, r: Rec | null = q?.object === it.object ? q : null;
      let done = false;
      if (r && lean.on && !(bad && r.entry.unit && bad.has(r.entry.unit))) try { done = replay(r, out, lights, scene, camera, render); } catch (e) { lean.fail(e); }
      if (done) { D.stats.replayed++; continue; }
      if (r) { r.entry.recs.delete(r.over ?? ctx); D.stats.late++; }
      flush();
      this._currentRenderObjectFunction(it.object, scene, camera, it.geometry, it.material, it.group, lights, it.clippingContext, passId);
    }
    flush();
  };
  D.off = () => { D.on = false; lean.drawn = null; delete R._renderObjects; R.drawingPipeline = prev; };
  return D;
}
