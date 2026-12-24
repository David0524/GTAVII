/**
 * Lean refresh: three r187 re-runs every update node, attribute check and binding compare of every object in every
 * pass, because its "nothing changed" test gives up on any material with a node graph (all of ours). In play on High
 * that is ~690 full refreshes and ~47,000 node updates a frame for values that are nearly all shared or unchanged.
 *
 * Here the first object of each shader variant (node builder state) in a render gets three's own full refresh. That
 * evaluates every value the variant shares: camera, lights, fog, cascades, plain uniform() values. Those are compared
 * with the last render's (not assumed static); any change moves the variant's epoch and every object using it takes
 * the full refresh again. Every other object then only looks at what is its own:
 *   none:    epoch, world matrix, material values, geometry versions, textures and instance table all as last sent
 *   medium:  something of its own changed (or cannot be known: bones, custom per-object callbacks): only the
 *            per-object nodes and the object's own bind groups are updated
 * Nothing is flagged by hand and nothing is assumed static. ?lean=0 keeps three's path.
 *
 * Also: a uniform buffer with several changed ranges goes up in one write instead of one per range, and an attribute
 * goes up only when its version moved (three re-sends DynamicDrawUsage attributes at every draw whatever the version).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

export interface LeanDraw { on: boolean; /** false: DynamicDrawUsage data goes up at every draw, as in three. True since 12-24: every DynamicDrawUsage writer in src was read (all set needsUpdate) and audit() found none that doesn't */ trustVersions: boolean;
  /** set to a Map to look for arrays that changed while their version did not: name -> times */ audit: Map<string, number> | null;
  stats: { full: number; medium: number; none: number; epochs: number }; why: Record<string, number> | null; verify: ((ro: Any) => void) | null; off(): void;
  /** updates a render object's values; true = its updateAfter nodes must run */
  prepare(ro: Any): boolean;
  /** a fault: say so once and hand every later draw back to three */
  fail(e: unknown): void; fault: string | null; drawn: ((ro: Any, scene: Any) => void) | null }

interface Lean {
  render: number; /** which stretch of drawing the shared values were last made in */ turn: number; epoch: number; noneOk: boolean; after: boolean;
  own: Any[]; shared: Any[]; before: Any[]; beforeShared: Any[]; mat: string[][]; globals: Any[] | null; snap: (number | number[] | Float32Array | null | unknown)[];
}
interface Rec { state: Any; epoch: number; dispose: number; m: Float64Array; mat: unknown[]; attrs: Any[]; geo: number; tex: Any[]; groups: Any[]; inst: number; count: number; colorV: number; dynamic: boolean }

const read = (o: Any, path: string[]) => { for (let i = 0; i < path.length; i++) o = o?.[path[i]]; return o; };
/** a comparable copy of a uniform value; textures and other objects compare by identity */
const copy = (v: Any): unknown => v === null || typeof v !== 'object' ? v : v.isTexture ? v : v.elements ? v.elements.slice() : v.isColor ? [v.r, v.g, v.b] : typeof v.toArray === 'function' ? v.toArray() : ArrayBuffer.isView(v) ? (v as Any).slice() : v;
const same = (a: Any, v: Any): boolean => {
  if (v === null || typeof v !== 'object') return Object.is(a, v);
  if (v.isTexture) return a === v;
  if (a === null || typeof a !== 'object') return false;
  if (v.isColor) return a[0] === v.r && a[1] === v.g && a[2] === v.b;
  const e = v.elements ?? (ArrayBuffer.isView(v) ? v : null);
  if (e) { if (a.length !== e.length) return false; for (let i = 0; i < e.length; i++) if (a[i] !== e[i]) return false; return true; }
  if (v.isVector2) return a[0] === v.x && a[1] === v.y;
  if (v.isVector3) return a[0] === v.x && a[1] === v.y && a[2] === v.z;
  if (v.isVector4 || v.isQuaternion) return a[0] === v.x && a[1] === v.y && a[2] === v.z && a[3] === v.w;
  if (typeof v.toArray === 'function') { const b = v.toArray(); for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) return false; return true; }
  return a === v;
};
const isDynamic = (a: Any): boolean => (a.isInterleavedBufferAttribute ? a.data.usage : a.usage) === 35048;
const versionOf = (a: Any): number => (a.isInterleavedBufferAttribute ? a.data.version : a.version);

/** the three release these overrides were written against (tests/leanInternals.test.ts holds the source files' hashes) */
export const LEAN_REVISION = '187';
/** null when three is not the release, or lacks a function, that the overrides replace: three's own path stays */
export function leanFault(R: Any, revision: string): string | null {
  if (revision !== LEAN_REVISION) return `three r${revision}, written for r${LEAN_REVISION}`;
  const need: [string, Any, string[]][] = [['renderer', R, ['_renderObjectDirect', '_renderScene', '_renderObjects']], ['objects', R._objects, ['get']], ['nodes', R._nodes, ['getNodeFrameForRender', 'updateBefore', 'updateAfter']], ['bindings', R._bindings, ['_update', 'getForRender', 'updateForRender']], ['geometries', R._geometries, ['updateForRender']], ['pipelines', R._pipelines, ['updateForRender', 'isReady']], ['attributes', R._attributes, ['update', 'has', 'get']], ['backend', R.backend, ['draw', 'beginRender', 'get']]];
  for (const [n, o, fs] of need) for (const f of fs) if (typeof o?.[f] !== 'function') return `three has no ${n}.${f}`;
  if (R.backend.isWebGPUBackend) for (const f of ['beginBundle', 'finishBundle']) if (typeof R.backend[f] !== 'function') return `three has no backend.${f}`;
  return null;
}

export function installLeanDraw(renderer: Any, TSL: Any): LeanDraw {
  const R = renderer, L: LeanDraw = { on: true, trustVersions: true, audit: null, stats: { full: 0, medium: 0, none: 0, epochs: 0 }, why: null, verify: null, off: () => undefined, prepare: () => true, fault: null, fail: (e) => { if (L.fault === null) { L.fault = String((e as Error)?.stack ?? e).slice(0, 600); console.warn('[lean] off after a fault, three draws everything:', e); } L.on = false; }, drawn: null };
  const matrixNodes = new Set<Any>([TSL.modelNormalMatrix, TSL.modelWorldMatrixInverse].filter(Boolean));
  const leanOf = new WeakMap<Any, Lean>(), recOf = new WeakMap<Any, Rec>();

  /** three reads material values (colour, map, opacity) through one shared node each, which keeps the last material it looked
   *  at. A shader build takes the texture's kind from there. three refreshes the node at every draw, we don't, so a build
   *  could see another material's texture and leave out the sampler (WGSL error in the 30-minute run, a tail lamp's map):
   *  point the nodes at the material the shader is for. Draws are unaffected: they compare texture by texture.
   *  compileAsync builds in slices with frames drawn in between, which move the nodes on: point them back at every resume */
  const materialRefs = new Set<Any>();
  const forBuild = (ro: Any) => { for (const n of materialRefs) { const v = read(ro.material, n.properties); if (v !== undefined && v !== null) { n.reference = ro.material; n.updateValue(); } } };
  const nm = R._nodes, build = nm.getForRender;
  if (typeof build === 'function') nm.getForRender = function (ro: Any, pause: Any = null, ...r: Any[]) {
    if (!L.on || !ro?.material || this.get(ro).nodeBuilderState !== undefined) return build.call(this, ro, pause, ...r);
    forBuild(ro); return build.call(this, ro, pause === null ? null : async (...a: Any[]) => { const v = await pause(...a); forBuild(ro); return v; }, ...r);
  };

  const classify = (state: Any): Lean => {
    const S: Lean = { render: -1, turn: -1, epoch: 0, noneOk: true, after: state.updateAfterNodes.length > 0, own: [], shared: [], before: [], beforeShared: [], mat: [], globals: null, snap: [] };
    // a texture's "is it flipped" (WebGL2) and matrix uniforms are per-object callbacks in three, but follow the texture alone.
    // A texture of the variant: shared by every object. The material's own texture: the flip follows the texture compared in
    // unchanged(), the matrix can move without a version and stays the object's own
    const ofTexture = new Map<Any, 'shared' | 'flip' | 'matrix'>(), ofMaterial = new Set<Any>();
    for (const n of state.updateNodes) if (n.isMaterialReferenceNode && n.node?.isTextureNode) ofMaterial.add(n.node.getBase());
    for (const g of state.bindings ?? []) for (const b of g.bindings) { const t = b.textureNode?.getBase?.(); if (!t) continue; const m = ofMaterial.has(t); if (t._flipYUniform) ofTexture.set(t._flipYUniform, m ? 'flip' : 'shared'); if (t._matrixUniform) ofTexture.set(t._matrixUniform, m ? 'matrix' : 'shared'); }
    for (const n of state.updateNodes) {
      const tx = ofTexture.get(n); if (tx !== undefined) { if (tx === 'shared') S.shared.push(n); else { S.own.push(n); if (tx === 'matrix') S.noneOk = false; } continue; }
      if (n.isMaterialReferenceNode && n.material === null) materialRefs.add(n);
      const type = n.getUpdateType();
      if (n.constructor.type === 'UniformGroupNode') { if (type !== 'object') S.shared.push(n); continue; }
      if (type !== 'object') { if (n.object === null && 'properties' in n && !('renderer' in n)) S.own.push(n); else S.shared.push(n); continue; }
      if (n.isMaterialReferenceNode) { if (n.material === null) { S.own.push(n); S.mat.push(n.properties); } else S.shared.push(n); }
      else if ('properties' in n && 'reference' in n) { if (n.object === null && !('renderer' in n)) { S.own.push(n); S.noneOk = false; } else S.shared.push(n); }
      else if (n.constructor.type === 'ModelNode') { S.own.push(n); if (n.scope !== 'worldMatrix') S.noneOk = false; }
      else if (n.constructor.type === 'UniformArrayNode' && n.groupNode?.name === 'render') S.shared.push(n);
      else { S.own.push(n); if (!matrixNodes.has(n)) S.noneOk = false; }
    }
    for (const n of state.updateBeforeNodes) if (n.getUpdateBeforeType() === 'object') { S.before.push(n); S.noneOk = false; } else S.beforeShared.push(n);
    for (const n of state.updateAfterNodes) if (n.getUpdateAfterType() === 'object') S.noneOk = false;
    return S;
  };
  /** values in the variant's per-object groups that no per-object node writes: shared by every object that uses it */
  const globalsOf = (S: Lean, ro: Any): Any[] => {
    const own = new Set<Any>(); for (const n of S.own) { own.add(n); if (n.node) own.add(n.node); if (n.uniformNode) own.add(n.uniformNode); }
    const out: Any[] = [];
    for (const g of ro.getBindings()) for (const b of g.bindings) {
      if (b.groupNode?.shared === true) continue;
      if (b.isNodeUniformsGroup) { for (const u of b.uniforms) if (!own.has(u.nodeUniform.node)) out.push(u.nodeUniform); }
      else if (b.isUniformBuffer) { if (!own.has(b.nodeUniform?.node) && !instanceTable(b, ro.object)) { if (b.byteLength <= 8192 && b.nodeUniform) out.push(b.nodeUniform); else S.noneOk = false; } }
      else if (b.isStorageBuffer || b.store === true || b.texture?.isStorageTexture) S.noneOk = false;
    }
    return out;
  };
  const instanceTable = (b: Any, o: Any) => o.isInstancedMesh === true && b.nodeUniform?.value === o.instanceMatrix?.array;

  /** after the first full refresh of a variant in a render: did any shared value move? */
  const checkEpoch = (S: Lean, ro: Any) => {
    if (S.globals === null) { S.globals = globalsOf(S, ro); S.snap = S.globals.map((u) => copy(u.value)); S.epoch++; return; }
    let moved = false; const G = S.globals, P = S.snap;
    for (let i = 0; i < G.length; i++) { const v = G[i].value; if (!same(P[i], v)) { P[i] = copy(v); moved = true; if (L.why) { const n = G[i].node, k = `epoch ${G[i].name} ${G[i].type} ${n?.constructor?.type ?? n?.constructor?.name} g=${n?.groupNode?.name} upd=${n?.getUpdateType?.()} mat=${ro.material.type}:${ro.material.name} obj=${ro.object.name} v=${JSON.stringify(v?.toArray?.() ?? v)?.slice(0, 60)}`; L.why[k] = (L.why[k] ?? 0) + 1; } } }
    if (moved) { S.epoch++; L.stats.epochs++; }
  };
  const geoVersion = (ro: Any, attrs: Any[]) => { let v = 0; for (let i = 0; i < attrs.length; i++) v += versionOf(attrs[i]); const ix = ro.getIndex(); return ix ? v + ix.version : v; };

  const record = (ro: Any, state: Any, S: Lean) => {
    let r = recOf.get(ro); const o = ro.object, attrs = ro.getAttributes(), groups = ro.getBindings();
    if (!r || r.groups !== groups || r.state !== state) {
      const tex: Any[] = []; for (const g of groups) for (const b of g.bindings) if ((b.isSampledTexture || b.isSampler) && b.groupNode?.shared !== true) tex.push(b);
      r = { state, epoch: 0, dispose: 0, m: new Float64Array(16), mat: [], attrs, geo: 0, tex, groups, inst: -1, count: 0, colorV: -1, dynamic: false }; recOf.set(ro, r);
    }
    r.epoch = S.epoch; r.dispose = R._attributes.disposeVersion; r.m.set(o.matrixWorld.elements); r.attrs = attrs; r.geo = geoVersion(ro, attrs); r.dynamic = attrs.some(isDynamic) || (o.isInstancedMesh === true && (isDynamic(o.instanceMatrix) || (o.instanceColor && isDynamic(o.instanceColor))));
    for (let i = 0; i < S.mat.length; i++) { const v = read(ro.material, S.mat[i]); if (!same(r.mat[i], v) || r.mat.length <= i) r.mat[i] = copy(v); }
    if (o.isInstancedMesh) { r.inst = o.instanceMatrix.version; r.count = o.count; r.colorV = o.instanceColor ? o.instanceColor.version : -1; }
  };
  const seen = new WeakMap<Any, [number, number]>();
  /** an array that changed although its version did not would be missed once versions are trusted */
  const audit = (ro: Any) => {
    const o = ro.object, look = (n: string, a: Any) => {
      const q = a?.isInterleavedBufferAttribute ? a.data : a, arr = q?.array; if (!arr?.length) return;
      const w = new Uint32Array(arr.buffer, arr.byteOffset, arr.byteLength >> 2); let h = w.length; for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619);
      const p = seen.get(q); if (p && p[0] === q.version && p[1] !== h) { let t = o; while (t.parent && !t.parent.isScene) t = t.parent; const k = `${t.name}/${o.name}:${n}`; L.audit!.set(k, (L.audit!.get(k) ?? 0) + 1); } seen.set(q, [q.version, h]);
    };
    for (const k in o.geometry.attributes) look(k, o.geometry.attributes[k]); if (o.isInstancedMesh) { look('instanceMatrix', o.instanceMatrix); look('instanceColor', o.instanceColor); }
  };
  const why = (k: string) => { if (L.why) L.why[k] = (L.why[k] ?? 0) + 1; return false; };
  const unchanged = (ro: Any, r: Rec, S: Lean): boolean => {
    if (!S.noneOk) return why('own unknown: ' + ro.material.type + ':' + ro.object.name.slice(0, 20) + (ro.object.isSkinnedMesh ? ' skinned' : ''));
    if (L.audit) audit(ro);
    if (r.dynamic && !L.trustVersions) return why('dynamic data');
    const o = ro.object, e = o.matrixWorld.elements, m = r.m;
    for (let i = 12; i < 16; i++) if (m[i] !== e[i]) return why('moved');
    for (let i = 0; i < 12; i++) if (m[i] !== e[i]) return why('moved');
    if (ro.getAttributes() === r.attrs && r.dispose !== R._attributes.disposeVersion) { // something was disposed: is it one of ours?
      const A = R._attributes, ix = ro.getIndex(); for (const b of ro.getVertexBuffers()) if (!A.has(b)) return why('attribute disposed'); if (ix && !A.has(ix)) return why('attribute disposed'); r.dispose = A.disposeVersion;
    }
    if (ro.getAttributes() !== r.attrs || geoVersion(ro, r.attrs) !== r.geo) return why('geometry ' + ro.object.name.slice(0, 30) + ':' + ro.material.type);
    for (let i = 0; i < S.mat.length; i++) if (!same(r.mat[i], read(ro.material, S.mat[i]))) return why('material value');
    if (o.isInstancedMesh && (o.instanceMatrix.version !== r.inst || o.count > r.count || (o.instanceColor ? o.instanceColor.version : -1) !== r.colorV)) return why('instances');
    for (let i = 0; i < r.tex.length; i++) { const b = r.tex[i], t = b.textureNode ? b.textureNode.value : b.texture; if (t !== b.texture || b.version !== t.version) return why('texture'); }
    return true;
  };

  const proto = Object.getPrototypeOf(R)._renderObjectDirect as (...a: Any[]) => void;
  /** bring one render object's values up to date; false = nothing of its own changed */
  let lastRender = -1, turn = 0;
  const prepare = (ro: Any): boolean => {
    const nodes = R._nodes, bindings = R._bindings, state = ro.getNodeBuilderState(), render = nodes.nodeFrame.renderId, G = ro.getBindings();
    let S = leanOf.get(state); if (!S) leanOf.set(state, S = classify(state));
    const r = recOf.get(ro), fresh = r === undefined || r.state !== state || r.groups !== G;
    for (let i = 0; i < S.before.length; i++) nodes.getNodeFrameForRender(ro).updateBeforeNode(S.before[i]); // (three: every step before any value)
    if (lastRender !== render) { lastRender = render; turn++; } // another render ran in between (a shadow map, a pre-pass): it may have moved shared values
    if (S.render !== render || S.turn !== turn) {
      // shared work of this variant, each node and group once a render however many variants use it. `lr`: last render id
      // three points its one node frame at this object before every step: a step that renders (Ultra's pre-pass) leaves it on
      // its own camera, and the shadow cascades would then be placed for that one
      if (S.render !== render) for (const n of S.beforeShared) nodes.getNodeFrameForRender(ro).updateBeforeNode(n);
      if (lastRender !== render) { lastRender = render; turn++; }
      const frame = nodes.getNodeFrameForRender(ro), Q = S.shared;
      for (let i = 0; i < Q.length; i++) { const n = Q[i]; if (n.lr !== render) { n.lr = render; frame.updateNode(n); } }
      S.render = render; S.turn = turn; checkEpoch(S, ro);
    }
    if (fresh) bindings.getForRender(ro); // creates the buffers and bind groups of an object never drawn
    for (let i = 0; i < G.length; i++) { const g = G[i]; if (g.lr !== render && g.bindings[0]?.groupNode?.shared === true) { g.lr = render; bindings._update(g, G); } }
    if (!fresh && (r.epoch === S.epoch ? unchanged(ro, r, S) : why('epoch'))) { L.stats.none++; if (L.verify) L.verify(ro); return S.after; }
    const frame = nodes.getNodeFrameForRender(ro);
    if (fresh || r.dispose !== R._attributes.disposeVersion || ro.getAttributes() !== r.attrs || (r.dynamic && !L.trustVersions) || geoVersion(ro, r.attrs) !== r.geo) R._geometries.updateForRender(ro);
    for (const n of S.own) frame.updateNode(n);
    if (fresh) { bindings.updateForRender(ro); L.stats.full++; } else { L.stats.medium++; for (const g of G) if (g.bindings[0]?.groupNode?.shared !== true) bindings._update(g, G); }
    record(ro, state, S);
    return true;
  };
  L.prepare = prepare;
  const direct = function (this: Any, object: Any, material: Any, scene: Any, camera: Any, lightsNode: Any, group: Any, clip: Any, passId: Any) {
    if (!L.on || this._currentRenderBundle !== null) return proto.call(this, object, material, scene, camera, lightsNode, group, clip, passId);
    const ro = this._objects.get(object, material, scene, camera, lightsNode, this._currentRenderContext, clip, passId);
    ro.drawRange = object.geometry.drawRange; ro.group = group;
    let after = true;
    try { after = prepare(ro); } catch (e) { L.fail(e); this._nodes.updateBefore(ro); this._geometries.updateForRender(ro); this._nodes.updateForRender(ro); this._bindings.updateForRender(ro); } // this very draw takes three's full refresh
    this._pipelines.updateForRender(ro);
    if (this._pipelines.isReady(ro)) { this.backend.draw(ro, this.info); if (after) this._nodes.updateAfter(ro); L.drawn?.(ro, scene); }
  };
  R._renderObjectDirect = direct;

  // one write per uniform buffer: small buffers go up from the first to the last changed value
  const bu = R.backend.bindingUtils, ub = bu?.updateBinding;
  if (bu && R.backend.isWebGPUBackend) bu.updateBinding = function (b: Any) {
    const q = b.updateRanges;
    if (L.on && b.isNodeUniformsGroup && q.length > 1 && b.byteLength <= 16384) { const a = q[0].start, z = q[q.length - 1]; b.clearUpdateRanges(); b.addUpdateRange(a, z.start + z.count - a); }
    return ub.call(this, b);
  };
  // an attribute goes up when its version moved
  const at = R._attributes, au = at.update;
  at.update = function (a: Any, type: Any) {
    if (L.on && L.trustVersions && a.usage === 35048) { const q = a.isInterleavedBufferAttribute ? a.data : a, d = this.has(q) ? this.get(q) : undefined; if (d && d.version !== undefined && d.version >= q.version) return; }
    return au.call(this, a, type);
  };
  L.off = () => { delete R._renderObjectDirect; if (bu) delete bu.updateBinding; if (typeof build === 'function') nm.getForRender = build; delete at.update; };
  return L;
}
