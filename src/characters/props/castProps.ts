/**
 * Cutscene hand props (UI's props lane: PropKey { t, prop, attach, offset?, rot? }): a small kit of plain, period
 * 1974 objects, low-poly, no brands. Character.attachProp(id, bone, offset?, rot?) parents one to a bone.
 *
 * Frames: on a hand bone the prop sits in the grip frame (x across the fist, y the palm normal, z along the fingers,
 * origin 7 cm down the fingers: where a held thing sits), the same frame as weaponRig.handProp. On any other bone
 * (Head, spine_03, lowerarm_l, ...) it uses the bone's own frame (the rig rests at identity: x left, y up, z forward).
 * offset (m) and rot (radians, XYZ) are applied in that frame.
 */
import * as THREE from 'three/webgpu';
import { JOINT_INDEX as JI } from '../rig';
import { handAxes } from '../weaponRig';

export type CastPropId =
  | 'bills' | 'potted_palm' | 'hose_nozzle' | 'wristwatch' | 'notice' | 'bank_envelope' | 'magnifier'
  | 'spectacles' | 'ledger_open' | 'ledger_closed' | 'phone_handset' | 'newspaper' | 'key_on_string' | 'sample_bag' | ClubKind;
/** what a fighter has in his fist: gripped across the palm, the long end past the thumb */
export type ClubKind = 'tire_iron' | 'pipe' | 'bat' | 'nightstick' | 'knife' | 'bottle';
export const CAST_PROPS: CastPropId[] = ['bills', 'potted_palm', 'hose_nozzle', 'wristwatch', 'notice', 'bank_envelope', 'magnifier', 'spectacles', 'ledger_open', 'ledger_closed', 'phone_handset', 'newspaper', 'key_on_string', 'sample_bag', 'tire_iron', 'pipe', 'bat', 'nightstick', 'knife', 'bottle'];
/** where each prop goes when the caller names no bone */
export const PROP_DEFAULT_BONE: Record<CastPropId, string> = {
  bills: 'hand_r', potted_palm: 'spine_03', hose_nozzle: 'hand_r', wristwatch: 'hand_l', notice: 'spine_03', bank_envelope: 'hand_r', magnifier: 'hand_r',
  spectacles: 'Head', ledger_open: 'hand_l', ledger_closed: 'hand_l', phone_handset: 'hand_l', newspaper: 'hand_r', key_on_string: 'hand_r', sample_bag: 'hand_r', tire_iron: 'hand_r', pipe: 'hand_r', bat: 'hand_r', nightstick: 'hand_r', knife: 'hand_r', bottle: 'hand_r',
};

const MATS = new Map<string, THREE.Material>();
const mat = (k: string, color: number, roughness = 0.7, metalness = 0, extra: Partial<THREE.MeshStandardNodeMaterial> = {}) => {
  let m = MATS.get(k); if (!m) { m = new THREE.MeshStandardNodeMaterial({ color, roughness, metalness, ...extra }); MATS.set(k, m); } return m;
};
const GEO = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, make: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) { g = make(); GEO.set(k, g); } return g; };
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

type Add = (k: string, make: () => THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh;
const rod = (add: Add, k: string, x0: number, x1: number, r0: number, r1: number, m: THREE.Material) => add(k, () => { const c = new THREE.CylinderGeometry(r0, r1, Math.abs(x1 - x0), 12); c.rotateZ(-Math.PI / 2); c.translate((x0 + x1) / 2, 0.022, 0); return c; }, m);
/** The prop's meshes in its own frame (see the header for the frames). */
function build(id: CastPropId): THREE.Group {
  const g = new THREE.Group();
  const add = (k: string, make: () => THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo(k, make), m); o.castShadow = true; g.add(o); return o; };
  const paper = mat('paper', 0xe9e3d2, 0.9), ink = mat('ink', 0x2a2a2a, 0.8);
  switch (id) {
    case 'bills': // a fold of bills: green-grey, folded once, held between thumb and fingers
      add('bills', () => box(0.066, 0.008, 0.07, 0, 0.022, 0.01), mat('bill', 0x8a9a7a, 0.85));
      add('billsedge', () => box(0.0662, 0.0015, 0.071, 0, 0.0265, 0.01), mat('billPale', 0xb8c0a4, 0.85));
      break;
    case 'potted_palm': { // carried in both arms against the chest (on spine_03; the arms are the scene's: hand IK round the pot)
      add('pot', () => { const p = new THREE.CylinderGeometry(0.13, 0.1, 0.22, 14); p.translate(0, -0.2, 0.26); return p; }, mat('clay', 0xa0583a, 0.85));
      add('soil', () => { const p = new THREE.CircleGeometry(0.125, 14); p.rotateX(-Math.PI / 2); p.translate(0, -0.092, 0.26); return p; }, mat('soil', 0x3a2a1e, 1));
      // fronds: thin arching strips (two rings), not paddles
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2, len = 0.34 + (i % 3) * 0.06, tilt = 0.35 + (i % 2) * 0.35;
        add(`frond${i}`, () => { const f = new THREE.PlaneGeometry(0.028, len, 1, 6); const pp = f.attributes.position; for (let k = 0; k < pp.count; k++) { const y = pp.getY(k) + len / 2; pp.setY(k, y); pp.setZ(k, -0.35 * y * y); } f.computeVertexNormals(); f.rotateX(-tilt); f.rotateY(a); f.translate(0, -0.1, 0.26); return f; }, mat('frond', 0x3d6a32, 0.75, 0, { side: THREE.DoubleSide }));
      }
      break;
    }
    case 'hose_nozzle': // brass twist nozzle with a stub of green hose out the back of the fist
      add('nozzle', () => { const c = new THREE.CylinderGeometry(0.012, 0.019, 0.11, 12); c.rotateX(Math.PI / 2); c.translate(0, 0.02, 0.05); return c; }, mat('brass', 0xb08d42, 0.35, 0.9));
      add('hose', () => { const c = new THREE.CylinderGeometry(0.016, 0.016, 0.5, 10); c.rotateX(Math.PI / 2); c.translate(0, 0.02, -0.25); return c; }, mat('hose', 0x2e5a2a, 0.55));
      break;
    case 'wristwatch': // on the left wrist (offset back from the grip frame): a steel case and a leather strap
      add('watchcase', () => { const c = new THREE.CylinderGeometry(0.017, 0.017, 0.008, 16); c.translate(0, -0.024, -0.075); return c; }, mat('steel', 0xc8c8c8, 0.3, 1));
      add('watchface', () => { const c = new THREE.CircleGeometry(0.0145, 16); c.rotateX(Math.PI / 2); c.translate(0, -0.0285, -0.075); return c; }, mat('dial', 0xf2eee2, 0.4));
      add('strap', () => { const t = new THREE.TorusGeometry(0.032, 0.004, 6, 20); t.scale(1.15, 0.75, 1); t.rotateY(Math.PI / 2); t.rotateZ(Math.PI / 2); t.translate(0, 0, -0.075); return t; }, mat('strap', 0x3a2416, 0.6));
      break;
    case 'notice': // a folded notice standing out of the left breast pocket (on spine_03)
      add('notice', () => box(0.07, 0.09, 0.003, 0.09, 0.07, 0.15), paper);
      add('noticefold', () => box(0.07, 0.002, 0.004, 0.09, 0.095, 0.1515), ink);
      break;
    case 'bank_envelope': // buff envelope, flap up
      add('env', () => box(0.1, 0.005, 0.19, 0, 0.022, 0.03), mat('buff', 0xd6c08a, 0.85));
      add('envflap', () => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0.0255, 0.125, 0.05, 0.0255, 0.125, 0, 0.0255, 0.08], 3)); t.computeVertexNormals(); return t; }, mat('buffDark', 0xb8a070, 0.85, 0, { side: THREE.DoubleSide }));
      break;
    case 'magnifier': // a reading glass: black handle in the fist, a ring and a lens
      add('maghandle', () => { const c = new THREE.CylinderGeometry(0.011, 0.013, 0.11, 10); c.rotateX(Math.PI / 2); c.translate(0, 0.02, 0.0); return c; }, mat('bakelite', 0x1a1612, 0.4));
      add('magring', () => { const t = new THREE.TorusGeometry(0.045, 0.005, 8, 24); t.translate(0, 0.02, 0.1); t.rotateX(0); return t; }, mat('chrome', 0xd0d0d0, 0.25, 1));
      add('maglens', () => { const c = new THREE.CircleGeometry(0.044, 24); c.translate(0, 0.02, 0.1); return c; }, mat('lens', 0xdfe8ee, 0.05, 0, { transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
      break;
    case 'spectacles': { // reading spectacles on the face (Head bone frame; eye height measured at attach, see attachCastProp)
      const frame = mat('tortoise', 0x4a2a18, 0.4), lens = mat('lens', 0xdfe8ee, 0.05, 0, { transparent: true, opacity: 0.25, side: THREE.DoubleSide });
      for (const s of [-1, 1]) {
        add(`rim${s}`, () => { const t = new THREE.TorusGeometry(0.019, 0.002, 6, 18); t.scale(1.1, 0.8, 1); t.translate(s * 0.03, 0, 0); return t; }, frame);
        add(`glass${s}`, () => { const c = new THREE.CircleGeometry(0.019, 18); c.scale(1.1, 0.8, 1); c.translate(s * 0.03, 0, 0); return c; }, lens);
        add(`arm${s}`, () => box(0.003, 0.003, 0.1, s * 0.07, 0.004, -0.055), frame);
      }
      add('bridge', () => box(0.02, 0.003, 0.003, 0, 0.004, 0), frame);
      break;
    }
    case 'ledger_open': // an open account book on the left palm: two pages, a cloth spine, ruled ink
      add('ledgercover', () => box(0.4, 0.008, 0.28, 0, 0.022, 0.03), mat('ledgerCloth', 0x3a2a22, 0.8));
      add('ledgerpages', () => box(0.38, 0.012, 0.26, 0, 0.032, 0.03), mat('ledgerPage', 0xe6dcc2, 0.9));
      for (let i = 0; i < 8; i++) add(`rule${i}`, () => box(0.16, 0.0005, 0.0015, (i % 2 ? 1 : -1) * 0.095, 0.0385, -0.06 + Math.floor(i / 2) * 0.05), ink);
      break;
    case 'ledger_closed':
      add('ledgerclosed', () => box(0.21, 0.035, 0.29, 0, 0.035, 0.03), mat('ledgerCloth', 0x3a2a22, 0.8));
      add('ledgerclosedpages', () => box(0.2, 0.029, 0.284, 0.006, 0.035, 0.03), mat('ledgerPage', 0xe6dcc2, 0.9));
      break;
    case 'phone_handset': { // a black desk-telephone handset with a coiled cord dropping out of the bottom of the fist
      const black = mat('phone', 0x141414, 0.35);
      add('handle', () => box(0.04, 0.03, 0.15, 0, 0.03, 0.02), black);
      add('earcup', () => { const c = new THREE.CylinderGeometry(0.028, 0.03, 0.035, 14); c.translate(0, 0.045, 0.1); return c; }, black);
      add('mouthcup', () => { const c = new THREE.CylinderGeometry(0.028, 0.03, 0.035, 14); c.translate(0, 0.045, -0.06); return c; }, black);
      add('cord', () => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 16; pts.push(new THREE.Vector3(Math.cos(a) * 0.008, 0.03 + Math.sin(a) * 0.008 - t * 0.04, -0.075 - t * 0.28)); } // out of the mouthpiece end, down along the forearm
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.0022, 5, false);
      }, black);
      break;
    }
    case 'newspaper': // folded in quarters, held at the fold
      add('paper', () => box(0.15, 0.012, 0.3, 0, 0.024, 0.08), mat('newsprint', 0xd8d2c0, 0.95));
      for (let i = 0; i < 5; i++) add(`col${i}`, () => box(0.12, 0.0005, 0.004, 0, 0.0305, 0.0 + i * 0.045), mat('newsink', 0x6a6a66, 0.9));
      add('headline', () => box(0.12, 0.0005, 0.016, 0, 0.0305, 0.2), ink);
      break;
    case 'key_on_string': // a door key hanging from a loop of string pinched between finger and thumb
      add('string', () => { const c = new THREE.CylinderGeometry(0.0012, 0.0012, 0.12, 4); c.translate(0, -0.04, 0.0); return c; }, mat('string', 0xd8ccb0, 0.9));
      add('keybow', () => { const t = new THREE.TorusGeometry(0.011, 0.003, 6, 14); t.translate(0, -0.11, 0); return t; }, mat('keybrass', 0xb89a52, 0.35, 0.9));
      add('keyblade', () => box(0.006, 0.042, 0.0025, 0, -0.142, 0), mat('keybrass', 0xb89a52, 0.35, 0.9));
      break;
    // in the right fist the thumb is at -x: from the heel of the hand (+x) out past the thumb. A rod: from, to, radius there and there
    case 'tire_iron': rod(add, 'ti', 0.07, -0.42, 0.0095, 0.0095, mat('iron', 0x4a4744, 0.55, 0.8)); add('tisocket', () => { const c = new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6); c.rotateX(Math.PI / 2); c.translate(-0.42, 0.022, 0.018); return c; }, mat('iron', 0x4a4744, 0.55, 0.8)); break;
    case 'pipe': rod(add, 'pi', 0.08, -0.52, 0.017, 0.017, mat('pipeSteel', 0x6d6a66, 0.6, 0.7)); rod(add, 'picap', -0.49, -0.535, 0.023, 0.023, mat('pipeRust', 0x6b3f28, 0.9, 0.2)); break;
    case 'bat': rod(add, 'ba', 0.1, -0.28, 0.0135, 0.017, mat('ash', 0xb98a55, 0.5)); rod(add, 'bb', -0.28, -0.7, 0.017, 0.031, mat('ash', 0xb98a55, 0.5)); rod(add, 'bk', 0.12, 0.1, 0.022, 0.022, mat('ash', 0xb98a55, 0.5)); break;
    case 'nightstick': rod(add, 'ns', 0.1, -0.44, 0.0155, 0.0165, mat('cocobolo', 0x2a1510, 0.35)); break;
    case 'knife': rod(add, 'kh', 0.05, -0.06, 0.0095, 0.0095, mat('kniHandle', 0x2b1d14, 0.5)); add('kblade', () => box(0.09, 0.0022, 0.017, -0.105, 0.022, 0), mat('blade', 0xc8ccd0, 0.22, 1)); break;
    case 'bottle': rod(add, 'bn', 0.05, -0.06, 0.0125, 0.0155, mat('beerGlass', 0x3a2410, 0.12)); rod(add, 'bs', -0.06, -0.1, 0.0155, 0.031, mat('beerGlass', 0x3a2410, 0.12)); rod(add, 'bo', -0.1, -0.22, 0.031, 0.031, mat('beerGlass', 0x3a2410, 0.12)); break;
    case 'sample_bag': { // a garment house's sample case: canvas over board, leather corners, a strap handle in the fist; hangs along the fingers (+z)
      const canvas = mat('bagCanvas', 0x6b6248, 0.95), leather = mat('bagLeather', 0x3b2417, 0.6);
      add('sbbody', () => box(0.44, 0.15, 0.33, 0, 0.02, 0.27), canvas);
      add('sblid', () => box(0.45, 0.16, 0.035, 0, 0.02, 0.115), leather);
      for (const s of [-1, 1]) { add(`sbcorner${s}`, () => box(0.05, 0.158, 0.05, s * 0.2, 0.02, 0.412), leather); add(`sbstrap${s}`, () => box(0.03, 0.155, 0.332, s * 0.12, 0.02, 0.271), leather); add(`sbear${s}`, () => box(0.02, 0.022, 0.075, s * 0.07, 0.02, 0.065), leather); }
      add('sbhandle', () => box(0.16, 0.024, 0.02, 0, 0.02, 0.022), leather);
      break;
    }
  }
  return g;
}

/** Builds `id` and parents it to `bone` (see the header for frames). Returns the attached object. */
export function attachCastProp(id: CastPropId, bones: THREE.Bone[], bone: string, offset?: readonly number[], rot?: readonly number[]): THREE.Object3D {
  const b = bones[JI[bone]]; if (!b) throw new Error(`characters: no bone ${bone}`);
  const holder = new THREE.Group(); holder.matrixAutoUpdate = false;
  const base = new THREE.Matrix4();
  const hand = /^hand_[lr]$/.test(bone);
  if (hand) {
    const { f, n } = handAxes(bones, bone.slice(-1) as 'l' | 'r');
    const x = n.clone().cross(f).normalize();
    base.makeBasis(x, n, f).setPosition(f.clone().multiplyScalar(0.07));
  } else if (id === 'spectacles' && bone === 'Head') {
    // on the nose: between the eyes, 1.2 cm in front of them
    const inv = b.matrixWorld.clone().invert(), e = new THREE.Vector3().setFromMatrixPosition(bones[JI.eye_l].matrixWorld).add(new THREE.Vector3().setFromMatrixPosition(bones[JI.eye_r].matrixWorld)).multiplyScalar(0.5);
    const local = e.applyMatrix4(inv); base.makeTranslation(local.x, local.y - 0.002, local.z + 0.03);
  }
  const user = new THREE.Matrix4().compose(new THREE.Vector3(...(offset ?? [0, 0, 0]) as [number, number, number]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot ?? [0, 0, 0]) as [number, number, number])), new THREE.Vector3(1, 1, 1));
  holder.matrix.copy(base).multiply(user);
  holder.add(build(id));
  b.add(holder);
  holder.updateMatrixWorld(true);
  return holder;
}
