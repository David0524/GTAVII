import * as THREE from 'three/webgpu';
import { MODEL_BY_ID } from './models';
import { getAsset, variantOf } from './assets';
import { createMaterialSet, type Quality } from './gen/materials';
import { buildDecals } from './gen/decals';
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
  /** 'on' = wheels on, 'hanging' = at full droop (car lifted), 'off' = removed, bare brake drums showing. */
  wheels?: 'on' | 'hanging' | 'off';
  /** Hood opening, 0 closed .. 1 fully up. */
  hoodOpen?: number;
  /** Dirt override (0..1); default the variant's own. */
  dirt?: number;
  onGround?: boolean;
  quality?: Quality;
  /**
   * Flat tyres (slashed or shot): indices into the model's wheels (0 front-left, 1 front-right, then the
   * rear axle(s) the same way; `extents.wheels` lists them). The tyre squashes under the rim, the rim comes
   * down to about a sidewall's height off the road and the body settles onto that corner.
   */
  flat?: number[];
}

export function createStaticCar(scene: THREE.Object3D, modelId: string, pose: { x: number; y: number; z: number; yaw: number }, o: StaticCarOptions = {}) {
  const spec = MODEL_BY_ID.get(modelId);
  if (!spec) throw new Error(`unknown vehicle model ${modelId}`);
  const v = variantOf(spec, o.variant ?? 0);
  const g = getAsset(spec, v).lod0;
  const mats = createMaterialSet(o.quality ?? 'high', {
    paint: v.paint, paint2: spec.paint2, roof: spec.roofColor ?? 'paint', metallic: v.metallic, vinyl: v.vinylColor, dirt: o.dirt ?? v.dirt,
    seeThroughGlass: true, wear: { age: v.wear.age, rust: v.wear.rust, shape: { arches: dedupeArches(g.wheels), halfW: g.halfW, sillY: spec.sillY } },
  });
  const root = new THREE.Group();
  root.name = `static-car:${modelId}`;
  const car = new THREE.Group();
  root.add(car);
  const mesh = (geo: THREE.BufferGeometry | null, arr = mats.array) => { if (!geo) return null; const m = new THREE.Mesh(geo, arr); m.castShadow = true; m.receiveShadow = true; car.add(m); return m; };
  mesh(g.body);
  for (const geo of [g.bumperF, g.bumperR, g.steering?.geo ?? null, g.trunkLid?.geo ?? null, ...g.doors.map((d) => d.geo)]) mesh(geo);
  if (g.hood) {
    const pivot = new THREE.Group();
    pivot.position.set(...g.hoodPivot);
    const hm = new THREE.Mesh(g.hood, mats.array);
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
  // lettering and plates
  const decals = buildDecals(g.decals, v.seed, spec.cls === 'bus' ? 'bus' : spec.cls === 'garbage' ? 'garbage' : 'other');
  car.add(decals.group);
  const plateTex = new THREE.CanvasTexture(drawPlate('', { commercial: !['sedan', 'police', 'coupe', 'compact', 'wagon', 'taxi'].includes(spec.cls) }));
  plateTex.colorSpace = THREE.SRGBColorSpace;
  const plateMat = new THREE.MeshStandardNodeMaterial({ map: plateTex, roughness: 0.5, metalness: 0.2 });
  for (const p of g.plates) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.305, 0.152), plateMat); pm.position.set(...p.pos); pm.lookAt(p.pos[0] + p.normal[0], p.pos[1] + p.normal[1], p.pos[2] + p.normal[2]); car.add(pm); }
  // the model's origin is the ground under it; the body's underside sits at sillY - 0.08
  const underside = spec.sillY - 0.08;
  root.position.set(pose.x, o.onGround ? pose.y : pose.y - underside, pose.z);
  root.rotation.y = pose.yaw;
  scene.add(root);
  return {
    object: root,
    /** For the interiors' own bookkeeping: the generated local extents. */
    extents: { minZ: g.minZ, maxZ: g.maxZ, halfW: g.halfW, height: g.height, underside, wheels: g.wheels.map((w, i) => ({ index: i, x: w.x, z: w.z, side: w.side, front: w.z < 0 })) },
    dispose() {
      root.removeFromParent();
      decals.dispose(); mats.dispose(); plateTex.dispose(); plateMat.dispose();
      car.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.geometry.type === 'CylinderGeometry' || m.geometry.userData.flatTyre)) m.geometry.dispose(); });
    },
  };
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

function dedupeArches(ws: { z: number; y: number; r: number }[]) {
  const out: { z: number; y: number; r: number }[] = [];
  for (const w of ws) if (!out.some((a) => Math.abs(a.z - w.z) < 0.3)) out.push({ z: w.z, y: w.y, r: w.r + 0.05 });
  return out.slice(0, 3);
}
