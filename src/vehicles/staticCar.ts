import * as THREE from 'three/webgpu';
import { MODEL_BY_ID } from './models';
import { getAsset, getHeroModel, variantOf, oldDents, type Variant } from './assets';
import { initialState } from './state';
import { seesInside, CAR_FLOOR, type GeneratedModel } from './gen/body';
import type { ModelSpec } from './gen/spec';
import { createMaterialSetSteps, type MaterialSet, sharesMaterials, type Quality } from './gen/materials';
import { bindTex, sharedPlateMaterial } from './gen/objTex';
import { wearShape } from './wearShape';
import { fixedMeshes, VEH_ONE } from './oneMesh';
import { doorTurn } from './doors';
import { SignSheet, signsOf } from './signSheet';
import { darkPaint, decalSteps } from './gen/decals';
import { sideReady } from './sidePaint';
import { drawPlate } from './gen/decals';

/**
 * A parked car as pure scenery (no physics body, never moves): for interiors (a car up on a
 * garage lift, a car under a dust sheet in a basement) and set dressing. Uses the real LOD0
 * geometry and the car's own seeded wear.
 *
 *   const car = factory.createStaticCar(scene, 'bancroft', { x, y, z, yaw }, { wheels: 'off', hoodOpen: 0.9, dirt: 0.8 });
 *   car.dispose();
 *
 * Pose: x, z and yaw as for spawn(); `y` is the height of the body's underside (lift arms), unless
 * `onGround` is true, in which case y is the floor.
 */
export interface StaticCarOptions {
  variant?: number;
  /** The close-up mesh (gaskets, wipers, mirror, seat seams; ~96k triangles), for a car the camera stands beside. Built at once: not during play. */
  closeUp?: boolean;
  /** 'on' = wheels on, 'hanging' = at full droop (car lifted), 'off' = removed, bare brake drums showing. */
  wheels?: 'on' | 'hanging' | 'off';
  /** Hood opening, 0 closed .. 1 fully up. */
  hoodOpen?: number;
  /** Dirt override (0..1); default the variant's own. */
  dirt?: number;
  onGround?: boolean;
  /** Rain on the paint and the glass, 0..1 (as Vehicle.setWetness). */
  wet?: number;
  /** Its lamps are lit; the beam itself is the caller's (a LightCandidate for the CarLightPool, `beam()` below). */
  headlights?: boolean;
  quality?: Quality;
  /** Draw with the tier's shared material sets (parked promotions: a car costs no node builds once its structure is warm). */
  share?: boolean;
  /**
   * Flat tyres (slashed or shot): indices into the model's wheels (0 front-left, 1 front-right, then the
   * rear axle(s) the same way; `extents.wheels` lists them). The tyre squashes under the rim, the rim comes
   * down to about a sidewall's height off the road and the body settles onto that corner.
   */
  flat?: number[];
  /**
   * One mesh for the panels and one for the wheels, each geometry grouped by material (about 12 draw calls instead of
   * ~25; parked cars promoted to LOD0). Hood closed, wheels on, no flats: those options are ignored.
   */
  merged?: boolean;
  /** Paint override (hex), e.g. a showroom car in the colour the set calls for. */
  paint?: number;
  /** A new car on display: no dirt, no age or rust, no plates (the dealer's floor, interiors' Penn Station plinth). */
  showroom?: boolean;
}

/** A static car's material options (the share key's input: tests check the warm-up covers every structure). */
function shade(hex: number, k: number) { const c = (v: number) => Math.round(v * k); return (c((hex >> 16) & 255) << 16) | (c((hex >> 8) & 255) << 8) | c(hex & 255); }
const SEATS = [0x5a4632, 0x6a1e1e, 0x1f2a44, 0x2a2a2a, 0x8a7350, 0x3a4a2a];
/** A car's seats, trim and cabin, by its variant: the same driven or parked, so both draw with one material set. */
export function cabinLook(spec: ModelSpec, v: Variant) {
  const seat = v.interior ?? SEATS[v.seed % SEATS.length];
  return {
    seat, interior: shade(seat, 0.55),
    cabin: seesInside(spec) ? { driver: spec.seats.driver, belt: spec.beltY, floor: spec.sillY + CAR_FLOOR, heavy: spec.cls === 'taxi' ? 1 : spec.cls === 'police' ? 0.8 : 0.3, partZ: spec.cls === 'taxi' ? spec.seats.driver[2] + 0.34 : undefined } : undefined,
  };
}
export function staticSetOptions(spec: ModelSpec, v: Variant, g: GeneratedModel, dirt?: number) {
  return {
    paint: v.paint, paint2: spec.paint2, roof: spec.roofColor ?? 'paint', metallic: v.metallic, vinyl: v.vinylColor, dirt: dirt ?? v.dirt, ...cabinLook(spec, v),
    seeThroughGlass: true, wear: { age: v.wear.age, rust: v.wear.rust, shape: wearShape(g, spec) },
  } as const;
}
export type StaticCar = ReturnType<typeof staticCarSteps> extends Generator<void, infer R> ? R : never;
export function createStaticCar(...a: Parameters<typeof staticCarSteps>): StaticCar { const it = staticCarSteps(...a); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/** The painted sides this car will want from the worker are there (a truck's or a van's; true for all others). */
export function staticCarReady(modelId: string, variant: number, paint?: number): boolean {
  const spec = MODEL_BY_ID.get(modelId); if (!spec || !VEH_ONE) return true;
  const v = variantOf(spec, variant), side = getAsset(spec, v).lod0.decals.find((d) => d.kind === 'boxSide' || d.kind === 'vanSide');
  return !side || sideReady(side.kind as 'boxSide', v.seed, side.kind === 'vanSide' && darkPaint(paint ?? v.paint));
}
/** The same in small steps, for a car built while the game runs: it enters the scene with the last one. */
export function* staticCarSteps(scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, o: StaticCarOptions = {}) {
  const spec = MODEL_BY_ID.get(modelId);
  if (!spec) throw new Error(`unknown vehicle model ${modelId}`);
  const v = variantOf(spec, o.variant ?? 0);
  const g = o.closeUp ? getHeroModel(spec, v, 'street') : getAsset(spec, v).lod0;
  const base = staticSetOptions(spec, v, g, o.showroom ? 0 : o.dirt);
  const setOpts = o.showroom || o.paint !== undefined
    ? { ...base, paint: o.paint ?? base.paint, metallic: o.showroom ? true : base.metallic, wear: o.showroom ? { ...base.wear, age: 0, rust: 0 } : base.wear }
    : base;
  yield;
  const mats = yield* createMaterialSetSteps(o.quality ?? 'high', { ...setOpts, share: o.share && !o.showroom && o.paint === undefined });
  yield;
  if (o.wet) mats.u.wet.value = o.wet;
  if (o.headlights) { mats.lamps.headlamp.value = 1.6; mats.lamps.taillamp.value = 1; }
  const root = new THREE.Group();
  root.name = `static-car:${modelId}`;
  const car = new THREE.Group();
  root.add(car);
  const mesh = (geo: THREE.BufferGeometry | null, arr = mats.array) => { if (!geo) return null; const m = new THREE.Mesh(undamaged(geo), arr); m.castShadow = true; m.receiveShadow = true; car.add(m); return m; };
  const own: { dispose(): void }[] = [];
  if (o.merged && VEH_ONE) { // the detailed cars' own mesh and shaders (oneMesh.ts)
    const f = fixedMeshes(g, mats.joined, spec.tireW + 0.04);
    car.add(f.mesh, f.shadow); own.push(f); yield;
    // lettering on a door rides on that door
    const pivots = g.doors.map((d) => { const p = new THREE.Group(); p.position.set(...d.hinge); car.add(p); return p; });
    return { ...(yield* finish(scene, root, car, spec, g, v, pose, o, mats, own, pivots)), steer: f.steer,
      closeUp: (fine: GeneratedModel | null) => { if (fine && fine.doors.length !== g.doors.length) return; f.use(fine ?? g); }, door: (side: 1 | -1, rear: boolean, open: number) => {
      if (g.doors[0]?.turn !== undefined) { // a coach's front door: both leaves
        if (side < 0 || rear) return false;
        g.doors.forEach((d, i) => { const a = open * doorTurn(d); f.door(i, a); pivots[i].rotation.y = a; });
        return true;
      }
      const i = g.doors.map((d, k) => ({ d, k })).filter((x) => x.d.side === side).sort((a, b) => a.d.z0 - b.d.z0)[rear ? 1 : 0]?.k;
      if (i === undefined) return false;
      const a = open * doorTurn(g.doors[i]); f.door(i, a); pivots[i].rotation.y = a; return true;
    } };
  }
  if (o.merged) {
    const panels = [g.body, g.bumperF, g.bumperR, g.steering?.geo ?? null, g.trunkLid?.geo ?? null, g.hood, ...g.doors.map((d) => d.geo)]
      .filter((x): x is THREE.BufferGeometry => !!x).map((geo) => ({ geo }));
    const body = mergeByMaterial(panels, mats.array.length); own.push(body); mesh(body);
    const T = new THREE.Matrix4(), wheelParts: { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[] = [];
    for (const w of g.wheels) {
      const src = w.side > 0 ? g.wheelR : g.wheelL;
      wheelParts.push({ geo: src, m: T.clone().makeTranslation(w.x, w.y, w.z) });
      if (w.dual) wheelParts.push({ geo: src, m: T.clone().makeTranslation(w.x - w.side * (spec.tireW + 0.04), w.y, w.z) });
    }
    const wheels = mergeByMaterial(wheelParts, mats.wheelArray.length); own.push(wheels);
    const wm = new THREE.Mesh(wheels, mats.wheelArray); wm.castShadow = true; car.add(wm);
    return yield* finish(scene, root, car, spec, g, v, pose, o, mats, own);
  }
  mesh(g.body);
  for (const geo of [g.bumperF, g.bumperR, g.steering?.geo ?? null, g.trunkLid?.geo ?? null, ...g.doors.map((d) => d.geo)]) mesh(geo);
  if (g.hood) {
    const pivot = new THREE.Group();
    pivot.position.set(...g.hoodPivot);
    const hm = new THREE.Mesh(undamaged(g.hood), mats.array);
    hm.position.set(-g.hoodPivot[0], -g.hoodPivot[1], -g.hoodPivot[2]);
    hm.castShadow = true;
    pivot.add(hm);
    pivot.rotation.x = (o.hoodOpen ?? 0) * 1.05; // hinged at the cowl: positive lifts the front edge (as the damaged-hood pop)
    car.add(pivot);
  }
  const wheels = o.wheels ?? 'on';
  const droop = wheels === 'hanging' ? spec.physics.travel : 0;
  const flat = new Set(wheels === 'on' ? o.flat ?? [] : []);
  const rimK = spec.cls === 'bus' || spec.cls === 'boxtruck' || spec.cls === 'garbage' ? 0.56 : 0.62;
  // the body settles by the hub drop at each flat corner (pitch and roll about the ground contact)
  const drops = g.wheels.map((w, i) => (flat.has(i) ? FLAT_DROP * (w.r - w.r * rimK) : 0));
  if (flat.size) {
    const front = g.wheels.filter((w) => w.z < 0), rear = g.wheels.filter((w) => w.z >= 0);
    const avg = (ws: typeof g.wheels, f: (w: (typeof g.wheels)[number]) => boolean) => { const l = ws.filter(f); return l.length ? l.reduce((a, w) => a + drops[g.wheels.indexOf(w)], 0) / l.length : 0; };
    const dF = avg(front, () => true), dR = avg(rear, () => true);
    const dL = avg(g.wheels, (w) => w.side < 0), dRt = avg(g.wheels, (w) => w.side > 0);
    const zF = front.length ? front.reduce((a, w) => a + w.z, 0) / front.length : g.minZ, zR = rear.length ? rear.reduce((a, w) => a + w.z, 0) / rear.length : g.maxZ;
    const track = Math.max(0.5, 2 * Math.max(...g.wheels.map((w) => Math.abs(w.x))));
    car.rotation.x = -Math.atan2(dF - dR, zR - zF); // nose down when the fronts are flat (front is -z)
    car.rotation.z = Math.atan2(dRt - dL, track);
    car.position.y = -(dF + dR + dL + dRt) / 4;
  }
  for (const [wi, w] of g.wheels.entries()) {
    if (wheels === 'off') {
      // bare hub: brake drum and studs
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(w.r * 0.62, w.r * 0.62, 0.12, 20).rotateZ(Math.PI / 2), mats.bySlot.trim);
      drum.position.set(w.x - w.side * 0.06, w.y, w.z);
      car.add(drum);
      continue;
    }
    const src = w.side > 0 ? g.wheelR : g.wheelL;
    const m = new THREE.Mesh(flat.has(wi) ? flatWheel(src, w.r, w.r * rimK) : src, mats.wheelArray);
    m.position.set(w.x, w.y - droop, w.z);
    m.castShadow = true;
    car.add(m);
    if (w.dual) { const m2 = m.clone(); m2.position.x -= w.side * (spec.tireW + 0.04); car.add(m2); }
  }
  return yield* finish(scene, root, car, spec, g, v, pose, o, mats, own);
}

const plain = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/**
 * The panel without the damage-zone attributes, sharing everything else. The model's own geometry gains and loses them
 * as physics cars of the same trim come and go: a program built with them and drawn after they left is refused on
 * WebGPU ("Vertex attribute slot 9 ... not present": the car stood there without windows).
 */
function undamaged(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let p = plain.get(g);
  if (p && p.getAttribute('position') === g.getAttribute('position')) return p;
  p = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) if (!n.startsWith('dmg')) p.setAttribute(n, a);
  p.setIndex(g.index); for (const x of g.groups) p.addGroup(x.start, x.count, x.materialIndex);
  p.boundingBox = g.boundingBox; p.boundingSphere = g.boundingSphere;
  plain.set(g, p); return p;
}

function* finish(scene: THREE.Object3D, root: THREE.Group, car: THREE.Group, spec: ModelSpec, g: GeneratedModel, v: Variant, pose: { x: number; y: number; z: number; yaw: number }, o: StaticCarOptions, mats: MaterialSet, own: { dispose(): void }[], pivots: THREE.Group[] = []) {
  // lettering and plates
  const shared = !!o.share && sharesMaterials(o.quality ?? 'high');
  const sheeted = shared && !!o.merged && VEH_ONE;
  // the same dings a spawned car of this number has, as relief (its panels are shared)
  if (!o.showroom) oldDents(spec, v, g).slice(0, mats.u.dents.p.length).forEach((d, i) => {
    (mats.u.dents.p[i].value as THREE.Vector4).set(d.x, d.y, d.z, d.radius);
    (mats.u.dents.a[i >> 2].value as THREE.Vector4).setComponent(i & 3, -d.amount);
  });
  mats.bind(root); // shared sets: this car's values (no-op for its own set)
  const decals = yield* decalSteps(g.decals, v.seed, spec.cls === 'bus' ? 'bus' : spec.cls === 'garbage' || spec.cls === 'ladder' ? spec.cls : 'other', shared, (o.quality ?? 'high') === 'high' || o.quality === 'ultra', o.paint ?? v.paint, sheeted);
  car.add(decals.group);
  pivots.forEach((p, i) => { const d = g.doors[i]; for (const m of [...decals.group.children]) { const q = m.position; if (Math.sign(q.x) === d.side && q.z > d.z0 + 0.02 && q.z < d.z1 - 0.02 && q.y > spec.sillY - 0.05 && q.y < spec.beltY + 0.02) p.attach(m); } });
  const plateTex = new THREE.CanvasTexture(drawPlate(initialState(spec, v.seed).plate, { commercial: !['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(spec.cls) }));
  plateTex.colorSpace = THREE.SRGBColorSpace;
  const plateMat = shared ? sharedPlateMaterial() : new THREE.MeshStandardNodeMaterial({ map: plateTex, roughness: 0.5, metalness: 0.2 });
  const plateGeos: THREE.BufferGeometry[] = [];
  if (!o.showroom) for (const p of g.plates) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.305, 0.152), plateMat); plateGeos.push(pm.geometry); pm.position.set(...p.pos); pm.lookAt(p.pos[0] + p.normal[0], p.pos[1] + p.normal[1], p.pos[2] + p.normal[2]); if (shared) bindTex(pm, plateTex); car.add(pm); }
  yield;
  const sheet = sheeted ? SignSheet.make(root, [car], signsOf(car), true) : null;
  while (sheet && !sheet.step()) yield;
  // the model's origin is the ground under it; the body's underside sits at sillY - 0.08
  const underside = spec.sillY - 0.08;
  root.position.set(pose.x, o.onGround ? pose.y : pose.y - underside, pose.z);
  root.rotation.y = pose.yaw;
  scene.add(root);
  return {
    /** Turns the front wheels (merged cars only). */
    steer: undefined as ((angle: number) => void) | undefined,
    /** Draws the close-up mesh of the same car (null: its own again); merged cars only. */
    closeUp: undefined as ((fine: GeneratedModel | null) => void) | undefined,
    /** Swings a door, 0 shut .. 1 open (merged cars only); false when the model has no such door. */
    door: undefined as ((side: 1 | -1, rear: boolean, open: number) => boolean) | undefined,
    object: root,
    /** Headlamp centre and aim in the world, as Vehicle.lightCandidate gives them. */
    beam() { root.updateMatrixWorld(true); const y = 0.75; return { pos: car.localToWorld(new THREE.Vector3(0, y, g.minZ - 0.05)), target: car.localToWorld(new THREE.Vector3(0, 0.35, g.minZ - 12)) }; },
    /** For the interiors' own bookkeeping: the generated local extents. */
    extents: { minZ: g.minZ, maxZ: g.maxZ, halfW: g.halfW, height: g.height, underside, wheels: g.wheels.map((w, i) => ({ index: i, x: w.x, z: w.z, side: w.side, front: w.z < 0 })) },
    dispose() {
      root.removeFromParent();
      root.traverse((c) => c.dispatchEvent({ type: 'dispose' } as never));
      decals.dispose(); mats.dispose(); plateTex.dispose(); if (!shared) plateMat.dispose(); for (const pg of plateGeos) pg.dispose();
      for (const x of own) x.dispose();
      sheet?.dispose();
      car.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.geometry.type === 'CylinderGeometry' || m.geometry.userData.flatTyre)) m.geometry.dispose(); });
    },
  };
}

/**
 * Concatenate geometries (optionally transformed) into one, with one draw group per material index: the attributes
 * all of them share (morph targets dropped), indices binned by each source group's material.
 */
export function mergeByMaterial(parts: { geo: THREE.BufferGeometry; m?: THREE.Matrix4 }[], nMats: number): THREE.BufferGeometry {
  // (static cars never crumple: the damage zone attributes stay out)
  const names = parts.map((p) => Object.keys(p.geo.attributes)).reduce((a, b) => a.filter((n) => b.includes(n))).filter((n) => !n.startsWith('dmg'));
  const total = parts.reduce((a, p) => a + p.geo.getAttribute('position').count, 0);
  const out = new THREE.BufferGeometry();
  const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const name of names) {
    const first = parts[0].geo.getAttribute(name) as THREE.BufferAttribute;
    const size = first.itemSize, arr = new Float32Array(total * size);
    let o = 0;
    for (const p of parts) {
      const a = p.geo.getAttribute(name) as THREE.BufferAttribute;
      const kind = name === 'position' ? 1 : name === 'normal' || name === 'tangent' ? 2 : 0;
      if (p.m && kind) nm.getNormalMatrix(p.m);
      for (let i = 0; i < a.count; i++) {
        if (p.m && kind && size >= 3) {
          v.set(a.getX(i), a.getY(i), a.getZ(i));
          if (kind === 1) v.applyMatrix4(p.m); else v.applyMatrix3(nm).normalize();
          arr[(o + i) * size] = v.x; arr[(o + i) * size + 1] = v.y; arr[(o + i) * size + 2] = v.z;
          if (size === 4) arr[(o + i) * size + 3] = a.getW(i);
        } else for (let c = 0; c < size; c++) arr[(o + i) * size + c] = a.getComponent(i, c);
      }
      o += a.count;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size, first.normalized));
  }
  const bins: number[][] = Array.from({ length: nMats }, () => []);
  let base = 0;
  for (const p of parts) {
    const idx = p.geo.index, n = p.geo.getAttribute('position').count;
    const groups = p.geo.groups.length ? p.geo.groups : [{ start: 0, count: idx ? idx.count : n, materialIndex: 0 }];
    for (const gr of groups) {
      const bin = bins[Math.min(nMats - 1, gr.materialIndex ?? 0)];
      for (let k = gr.start; k < gr.start + gr.count; k++) bin.push((idx ? idx.getX(k) : k) + base);
    }
    base += n;
  }
  const index = new Uint32Array(bins.reduce((a, b) => a + b.length, 0));
  let at = 0;
  bins.forEach((b, mi) => { if (!b.length) return; index.set(b, at); out.addGroup(at, b.length, mi); at += b.length; });
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/** How much of the sidewall a flat gives up at the contact patch (the hub drops by this x sidewall height). */
const FLAT_DROP = 0.72;
/**
 * A flat-tyre copy of a wheel: below the hub the tyre is pressed up toward the rim (most at the contact
 * patch) and the sidewalls bulge out; the rim itself keeps its shape. In the wheel's frame (axle on x), the
 * contact patch stays at y = -r + drop, which the body's settle puts back on the road.
 */
function flatWheel(src: THREE.BufferGeometry, r: number, rimR: number) {
  const g = src.clone();
  g.userData.flatTyre = true;
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const side = r - rimR, drop = FLAT_DROP * side;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const rho = Math.hypot(y, z);
    if (rho <= rimR * 1.01 || y >= 0) continue;
    const down = Math.pow(Math.max(0, -y / rho), 2.2); // 1 at the contact patch, 0 at the hub's height
    const k = (rho - rimR) / side; // 0 at the rim bead, 1 at the tread
    const nr = rimR + (rho - rimR) * (1 - (drop / side) * down);
    p.setY(i, (y / rho) * nr); p.setZ(i, (z / rho) * nr * (1 + 0.06 * down * k));
    p.setX(i, x + Math.sign(x || 1) * 0.035 * down * Math.sin(Math.PI * Math.min(1, k)) * side / 0.1);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
