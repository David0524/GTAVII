/**
 * World models for things lying on the ground: dropped weapons, a fallen gunman's gun, goods spilled from an overturned
 * cart, collectibles (Hollis's postcards). Oversight, 2026-12-03: "a prompt pointing at nothing reads as a bug".
 *
 * Each model is built at real size (metres), lying at rest on the ground with its origin at ground level, and sits on a
 * soft contact shadow (a dark radial blob a little larger than its footprint), which is what keeps a 10 cm object
 * from reading as floating at street distance. Guns reuse characters' held-weapon meshes, so the gun you pick up is
 * the gun the gunman held; everything else is a few primitives in shared materials (one draw per part, a handful per
 * item; at most a few dozen items are ever out).
 *
 * `itemModel(id)` takes gameplay ids: weapon ids ('weapon.bat'), item ids ('item.tire_iron', 'item.hollis_postcard')
 * and vendor good ids ('hot_dog.frank', 'fruit_stand.apple'). Unknown ids get a wrapped paper parcel of plausible
 * size, never nothing.
 */
import * as THREE from 'three/webgpu';
import { uv, smoothstep, float } from 'three/tsl';
import { weaponMesh, type WeaponKind } from '../characters/build/weapons';

const mats = new Map<string, THREE.Material>();
function mat(hex: number, rough = 0.7, metal = 0, opts: { transparent?: boolean; opacity?: number; side?: THREE.Side } = {}) {
  const k = `${hex}|${rough}|${metal}|${opts.opacity ?? 1}|${opts.side ?? 0}`;
  let m = mats.get(k);
  if (!m) {
    const s = new THREE.MeshStandardNodeMaterial({ color: hex, roughness: rough, metalness: metal });
    if (opts.transparent) { s.transparent = true; s.opacity = opts.opacity ?? 0.6; s.depthWrite = false; }
    if (opts.side !== undefined) s.side = opts.side;
    m = s; mats.set(k, m);
  }
  return m;
}

let shadowMat: THREE.Material | null = null;
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/** A soft dark blob on the ground, `w` x `d` metres. */
function contactShadow(w: number, d: number, strength = 0.55) {
  if (!shadowMat) {
    const m = new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, depthWrite: false });
    const r = uv().sub(0.5).length().mul(2);
    m.opacityNode = float(1).sub(smoothstep(float(0.25), float(1), r)).mul(strength);
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    shadowMat = m;
  }
  const s = new THREE.Mesh(shadowGeo, shadowMat);
  s.scale.set(w, 1, d); s.position.y = 0.004; s.renderOrder = 1; s.name = 'contactShadow';
  return s;
}

type Part = THREE.Mesh;
const P = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): Part => {
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; return mesh;
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
/** a cylinder lying along x */
const rod = (r0: number, r1: number, len: number, seg = 10) => new THREE.CylinderGeometry(r1, r0, len, seg).rotateZ(Math.PI / 2);
const ball = (r: number, sy = 1) => new THREE.SphereGeometry(r, 12, 8).scale(1, sy, 1);

const WOOD = 0x9a6a3c, DARKWOOD = 0x2a1d14, STEEL = 0x6e6e6a, BLACKEN = 0x232323, PAPER = 0xe6dfcc, KRAFT = 0xa8865a, RUBBER = 0x1c1c1c;

/** Build the parts of one item; returns the parts and the footprint (x by z, metres) for its contact shadow. */
function parts(id: string): { p: Part[]; w?: number; d?: number; parcel?: boolean } {
  const s = id.toLowerCase();
  // --- firearms (characters' held meshes, lying on their side) -------------------------------------------------------
  const gunKind: WeaponKind | null =
    /snub|pocket|parlor|vestpocket/.test(s) ? 'snub'
    : /sawn|sawed|coach/.test(s) ? 'sawnoff'
    : /pump|shotgun|farmhand|riot/.test(s) ? 'shotgun'
    : /smg|tommy|submachine|grease/.test(s) ? 'smg'
    : /revolver|service|magnum|\.38/.test(s) ? 'revolver'
    : /pistol|commissioner|continental|automatic/.test(s) ? 'pistol' : null;
  if (gunKind && !/ammo/.test(s)) {
    const m = weaponMesh(gunKind);
    // the mesh's own frame: +Z barrel, +Y sights up, origin at the grip. Lying on its side = a quarter turn about the
    // barrel (+Y sights to +X); lifted by the half-thickness, then measured so it rests on the ground exactly
    m.rotation.set(0, 0, Math.PI / 2); m.updateMatrix();
    const b = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position as THREE.BufferAttribute).applyMatrix4(m.matrix);
    m.position.y = -b.min.y;
    m.userData.sharedGeo = true; // characters' cached weapon geometry: disposeItemModel leaves it
    return { p: [m], w: 0, d: 0 };
  }
  if (/rifle|longshot|hillsman/.test(s)) {
    return { p: [
      P(box(0.32, 0.045, 0.11), mat(WOOD, 0.6), -0.36, 0.03, 0.01),               // butt stock
      P(box(0.42, 0.04, 0.05), mat(WOOD, 0.6), 0.0, 0.025, 0),                     // fore-end
      P(rod(0.011, 0.009, 0.62), mat(BLACKEN, 0.35, 0.8), 0.42, 0.032, 0),         // barrel
      P(box(0.14, 0.035, 0.035), mat(BLACKEN, 0.35, 0.8), -0.12, 0.055, 0),         // receiver
      P(rod(0.012, 0.012, 0.22), mat(BLACKEN, 0.35, 0.8), -0.05, 0.085, 0),         // scope
    ], w: 1.25, d: 0.2 };
  }
  // --- melee --------------------------------------------------------------------------------------------------------
  if (/bat\b|\.bat$|ball_bat/.test(s)) return { p: [P(rod(0.012, 0.034, 0.86, 12), mat(0xb48a58, 0.55), 0, 0.034, 0)], w: 0.95, d: 0.12 };
  if (/pipe/.test(s)) return { p: [P(rod(0.017, 0.017, 0.6), mat(STEEL, 0.45, 0.9), 0, 0.017, 0)], w: 0.66, d: 0.1 };
  if (/nightstick|club|baton/.test(s)) return { p: [
    P(rod(0.016, 0.016, 0.6), mat(DARKWOOD, 0.4), 0, 0.016, 0),
    P(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), mat(DARKWOOD, 0.4), -0.18, 0.016, 0.06, Math.PI / 2, 0, 0),
  ], w: 0.66, d: 0.2 };
  if (/knife/.test(s)) return { p: [
    P(box(0.11, 0.016, 0.024), mat(DARKWOOD, 0.5), -0.05, 0.008, 0),
    P(box(0.09, 0.003, 0.02), mat(0xb8b8b4, 0.25, 1), 0.05, 0.004, 0),
  ], w: 0.24, d: 0.07 };
  if (/razor/.test(s)) return { p: [
    P(box(0.13, 0.012, 0.022), mat(0xe8e0cc, 0.4), 0, 0.006, 0),
    P(box(0.08, 0.002, 0.018), mat(0xc8c8c4, 0.2, 1), 0.02, 0.013, 0.004),
  ], w: 0.18, d: 0.06 };
  if (/tire_iron|tyre_iron|lug/.test(s)) return { p: [
    P(rod(0.009, 0.009, 0.5), mat(STEEL, 0.5, 0.9), 0, 0.009, 0),
    P(rod(0.011, 0.011, 0.1), mat(STEEL, 0.5, 0.9), -0.25, 0.009, 0.045, 0, Math.PI / 2, 0),
  ], w: 0.6, d: 0.16 };
  if (/crowbar|pry/.test(s)) return { p: [
    P(rod(0.011, 0.011, 0.66), mat(0x3a3f44, 0.5, 0.9), 0, 0.011, 0),
    P(rod(0.011, 0.011, 0.09), mat(0x3a3f44, 0.5, 0.9), 0.35, 0.011, 0.035, 0, Math.PI / 3, 0),
  ], w: 0.78, d: 0.14 };
  if (/bottle/.test(s)) return { p: [
    P(rod(0.035, 0.035, 0.2, 12), mat(0x2f5a2c, 0.15, 0, { transparent: true, opacity: 0.75 }), 0, 0.035, 0),
    P(rod(0.014, 0.012, 0.08, 10), mat(0x2f5a2c, 0.15, 0, { transparent: true, opacity: 0.75 }), 0.14, 0.035, 0),
  ], w: 0.34, d: 0.1 };
  // --- collectibles --------------------------------------------------------------------------------------------------
  if (/postcard/.test(s)) return { p: [
    P(box(0.14, 0.0015, 0.09), mat(0xefe6cf, 0.85), 0, 0.001, 0),
    P(box(0.12, 0.0005, 0.06), mat(0x5f87a6, 0.8), 0.004, 0.002, -0.006), // the picture side, a harbour blue
  ], w: 0.2, d: 0.14 };
  // --- vendor goods --------------------------------------------------------------------------------------------------
  if (/frank|hot_dog\.|red_hot/.test(s) && !/soda|knish/.test(s)) return { p: [
    P(rod(0.024, 0.024, 0.15, 10).scale(1, 0.8, 1.15), mat(0xd9a964, 0.8), 0, 0.022, 0),
    P(rod(0.012, 0.012, 0.17, 8), mat(0x9a3a26, 0.5), 0, 0.034, 0),
    P(box(0.17, 0.002, 0.1), mat(0xf2efe6, 0.9), 0, 0.001, 0), // the paper
  ], w: 0.22, d: 0.13 };
  if (/soda|cola|pop\b/.test(s)) return { p: [P(rod(0.033, 0.033, 0.122, 14), mat(0xb0262a, 0.35, 0.6), 0, 0.033, 0)], w: 0.17, d: 0.09 };
  if (/knish/.test(s)) return { p: [P(box(0.085, 0.045, 0.075), mat(0xc89a52, 0.75), 0, 0.022, 0)], w: 0.13, d: 0.12 };
  if (/pretzel/.test(s)) return { p: [P(new THREE.TorusGeometry(0.06, 0.016, 8, 16).rotateX(Math.PI / 2), mat(0x8a4f22, 0.55), 0, 0.016, 0)], w: 0.17, d: 0.17 };
  if (/\bice\b|italian_ice|rainbow/.test(s)) return { p: [P(new THREE.CylinderGeometry(0.04, 0.03, 0.08, 12), mat(PAPER, 0.85), 0, 0.04, 0), P(ball(0.04, 0.6), mat(0xd85a6e, 0.4), 0, 0.085, 0)], w: 0.11, d: 0.11 };
  if (/cashew|peanut|almond|nut/.test(s)) return { p: [P(box(0.07, 0.03, 0.12), mat(0xcfb38a, 0.9), 0, 0.015, 0, 0, 0.3, 0)], w: 0.13, d: 0.16 };
  if (/coffee|tea\b|\.tea/.test(s)) return { p: [P(new THREE.CylinderGeometry(0.04, 0.032, 0.1, 12), mat(0xf2efe6, 0.8), 0, 0.05, 0), P(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), mat(0x4a7ab0, 0.8), 0, 0.05, 0)], w: 0.11, d: 0.11 };
  if (/roll|danish/.test(s)) return { p: [P(ball(0.05, 0.5), mat(0xc8904a, 0.7), 0, 0.022, 0)], w: 0.13, d: 0.13 };
  if (/apple/.test(s)) return { p: [P(ball(0.038), mat(0xa3201e, 0.45), 0, 0.036, 0)], w: 0.09, d: 0.09 };
  if (/peach/.test(s)) return { p: [P(ball(0.037), mat(0xe08a4c, 0.8), 0, 0.035, 0)], w: 0.09, d: 0.09 };
  if (/banana/.test(s)) return { p: [P(new THREE.TorusGeometry(0.09, 0.017, 8, 12, 1.3).rotateX(Math.PI / 2), mat(0xe2c23a, 0.6), -0.06, 0.017, -0.06)], w: 0.17, d: 0.1 };
  if (/cherr/.test(s)) return { p: [P(box(0.1, 0.05, 0.13), mat(KRAFT, 0.9), 0, 0.025, 0), P(ball(0.012), mat(0x6a0a16, 0.3), 0.03, 0.055, 0.02), P(ball(0.012), mat(0x6a0a16, 0.3), 0.01, 0.056, 0.035)], w: 0.14, d: 0.17 };
  if (/carnation|dais|rose|flower|bunch/.test(s)) {
    const head = /rose/.test(s) ? 0xa0102a : /dais/.test(s) ? 0xf2f0e6 : 0xe25a7a;
    const p: Part[] = [P(rod(0.008, 0.012, 0.32, 6), mat(0x3e6a2a, 0.7), 0, 0.012, 0), P(new THREE.ConeGeometry(0.05, 0.16, 8).rotateZ(Math.PI / 2), mat(0xdedcd0, 0.9), 0.08, 0.04, 0)];
    for (let i = 0; i < (/dozen|bunch/.test(s) ? 5 : 1); i++) p.push(P(ball(0.022), mat(head, 0.6), 0.17 + (i % 2) * 0.02, 0.03 + (i % 3) * 0.012, (i - 2) * 0.016));
    return { p, w: 0.4, d: 0.14 };
  }
  if (/ticker|dispatch|paper|news|daily/.test(s)) return { p: [P(box(0.3, 0.012, 0.21), mat(0xdcd6c4, 0.95), 0, 0.006, 0), P(box(0.26, 0.001, 0.05), mat(0x3a3a3a, 0.9), 0, 0.013, -0.06)], w: 0.36, d: 0.27 };
  if (/cigarette/.test(s)) return { p: [P(box(0.055, 0.022, 0.087), mat(0xf0ece0, 0.6), 0, 0.011, 0), P(box(0.056, 0.004, 0.03), mat(0xb02a24, 0.6), 0, 0.0225, -0.025)], w: 0.09, d: 0.12 };
  if (/candy|chocolate/.test(s)) return { p: [P(box(0.14, 0.012, 0.045), mat(0x7a2a1a, 0.6), 0, 0.006, 0)], w: 0.18, d: 0.08 };
  if (/gum/.test(s)) return { p: [P(box(0.075, 0.01, 0.02), mat(0x3aa06a, 0.6), 0, 0.005, 0)], w: 0.1, d: 0.05 };
  if (/umbrella/.test(s)) return { p: [P(rod(0.01, 0.035, 0.85, 10), mat(RUBBER, 0.7), 0, 0.035, 0), P(new THREE.TorusGeometry(0.03, 0.007, 6, 10, Math.PI).rotateX(Math.PI / 2), mat(DARKWOOD, 0.5), -0.44, 0.01, 0.03)], w: 0.95, d: 0.13 };
  if (/sunglass/.test(s)) return { p: [P(box(0.13, 0.012, 0.045), mat(0x111111, 0.2), 0, 0.012, 0), P(box(0.004, 0.006, 0.13), mat(0x111111, 0.3), -0.062, 0.006, 0.06), P(box(0.004, 0.006, 0.13), mat(0x111111, 0.3), 0.062, 0.006, 0.06)], w: 0.17, d: 0.2 };
  if (/watch/.test(s)) return { p: [P(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14), mat(0xc8a040, 0.25, 1), 0, 0.006, 0), P(box(0.016, 0.003, 0.16), mat(0xc8a040, 0.3, 1), 0, 0.002, 0)], w: 0.08, d: 0.2 };
  if (/8_track|eight_track|tape/.test(s)) return { p: [P(box(0.1, 0.022, 0.135), mat(0x1a1a1a, 0.4), 0, 0.011, 0)], w: 0.14, d: 0.18 };
  if (/pennant/.test(s)) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.07), new THREE.Vector3(0, 0, 0.07), new THREE.Vector3(0.32, 0, 0)]); g.setIndex([0, 1, 2]); g.computeVertexNormals();
    return { p: [P(g, mat(0x8a1a22, 0.9, 0, { side: THREE.DoubleSide }), -0.14, 0.003, 0), P(rod(0.004, 0.004, 0.22, 6), mat(WOOD, 0.6), -0.15, 0.004, 0, 0, Math.PI / 2, 0)], w: 0.4, d: 0.24 };
  }
  // --- anything else: a parcel in brown paper ------------------------------------------------------------------------
  return { p: [P(box(0.16, 0.06, 0.11), mat(KRAFT, 0.9), 0, 0.03, 0), P(box(0.165, 0.062, 0.006), mat(0xe8e2d0, 0.8), 0, 0.03, 0)], w: 0.22, d: 0.16, parcel: true };
}

/** Is there a model of this very thing, or would it lie there as a parcel in brown paper? */
export const hasItemModel = (id: string) => !parts(id).parcel;

/** The parts in one group, shifted so the lowest point touches the ground (y = 0) whatever the hand-placed heights. */
function rested(id: string) {
  const g = new THREE.Group(); for (const m of parts(id).p) g.add(m);
  const minY = new THREE.Box3().setFromObject(g).min.y;
  for (const m of g.children) m.position.y -= minY;
  return g;
}

/** A ground item: parts lying at rest plus a contact shadow, origin at ground level. Turn it with rotation.y. */
export function itemModel(id: string): THREE.Group {
  const g = rested(id); g.name = `item:${id}`;
  // the contact shadow follows the model's real footprint (bounds on the ground plane), a little larger
  const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const sh = contactShadow(Math.max(0.06, sz.x) * 1.3 + 0.04, Math.max(0.06, sz.z) * 1.3 + 0.04);
  sh.position.x = c.x; sh.position.z = c.z; sh.userData.sharedGeo = true;
  g.add(sh);
  return g;
}

/** Footprint (metres) of an item's model, for tests and for spacing a scatter. */
export function itemFootprint(id: string) {
  const g = rested(id);
  const b = new THREE.Box3().setFromObject(g); return { w: b.max.x - b.min.x, d: b.max.z - b.min.z, h: b.max.y - b.min.y, minY: b.min.y };
}

/** Free an itemModel's own primitives (materials are shared; so are the contact shadow and a gun's weapon geometry). */
export function disposeItemModel(g: THREE.Object3D) {
  g.removeFromParent();
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.sharedGeo) m.geometry.dispose(); });
}
