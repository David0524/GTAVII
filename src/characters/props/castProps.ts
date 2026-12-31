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
  | 'spectacles' | 'ledger_open' | 'ledger_closed' | 'phone_handset' | 'newspaper' | 'key_on_string' | 'grip' | 'sample_bag'
  | 'gas_can' | 'typewriter' | 'hot_plate' | 'birdcage' | 'suit_hanger' | 'table_radio' | 'bakery_box' | ClubKind;
/** what a fighter has in his fist: gripped across the palm, the long end past the thumb */
export type ClubKind = 'tire_iron' | 'pipe' | 'bat' | 'nightstick' | 'knife' | 'bottle';
export const CAST_PROPS: CastPropId[] = ['bills', 'potted_palm', 'hose_nozzle', 'wristwatch', 'notice', 'bank_envelope', 'magnifier', 'spectacles', 'ledger_open', 'ledger_closed', 'phone_handset', 'newspaper', 'key_on_string', 'sample_bag', 'gas_can', 'typewriter', 'hot_plate', 'birdcage', 'suit_hanger', 'table_radio', 'bakery_box', 'tire_iron', 'pipe', 'bat', 'nightstick', 'knife', 'bottle'];
/** where each prop goes when the caller names no bone */
export const PROP_DEFAULT_BONE: Record<CastPropId, string> = {
  bills: 'hand_r', potted_palm: 'spine_03', hose_nozzle: 'hand_r', wristwatch: 'hand_l', notice: 'spine_03', bank_envelope: 'hand_r', magnifier: 'hand_r',
  spectacles: 'Head', ledger_open: 'hand_l', ledger_closed: 'hand_l', phone_handset: 'hand_l', newspaper: 'hand_r', key_on_string: 'hand_r', grip: 'hand_r', sample_bag: 'hand_r', gas_can: 'hand_r', typewriter: 'spine_03', hot_plate: 'hand_r', birdcage: 'hand_r', suit_hanger: 'hand_r', table_radio: 'hand_r', bakery_box: 'spine_03', tire_iron: 'hand_r', pipe: 'hand_r', bat: 'hand_r', nightstick: 'hand_r', knife: 'hand_r', bottle: 'hand_r',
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
    case 'grip': break; // nothing to see: the place in the fist where somebody else's piece hangs (food's, cinematics)
    case 'key_on_string': { // a door key on a loop of string, pinched between finger and thumb: it hangs straight down however the hand is held (it stood out of her wrist, M31)
      const hung = new Plumb(); hung.position.set(-0.012, 0.03, 0.015); g.add(hung); const on = (k: string, f: () => THREE.BufferGeometry, m: THREE.Material) => { add(k, f, m); hung.add(g.children[g.children.length - 1]); };
      on('string', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.004], [0.007, -0.02], [0.006, -0.06], [0.0015, -0.1], [0, -0.104], [-0.0015, -0.1], [-0.006, -0.06], [-0.007, -0.02]].map(([x, y]) => new THREE.Vector3(x, y, 0)), true), 40, 0.0009, 5, true), mat('string', 0xd8ccb0, 0.9));
      on('keybow', () => { const t = new THREE.TorusGeometry(0.0105, 0.0026, 8, 20); t.translate(0, -0.113, 0); return t; }, mat('keybrass', 0xb89a52, 0.35, 0.9));
      on('keyshaft', () => { const c = new THREE.CylinderGeometry(0.0024, 0.0024, 0.036, 8); c.translate(0, -0.142, 0); return c; }, mat('keybrass', 0xb89a52, 0.35, 0.9));
      on('keybit', () => box(0.0085, 0.009, 0.0022, 0.0055, -0.153, 0), mat('keybrass', 0xb89a52, 0.35, 0.9));
      break;
    }
    // in the right fist the thumb is at -x: from the heel of the hand (+x) out past the thumb. A rod: from, to, radius there and there
    case 'tire_iron': rod(add, 'ti', 0.07, -0.42, 0.0095, 0.0095, mat('iron', 0x4a4744, 0.55, 0.8)); add('tisocket', () => { const c = new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6); c.rotateX(Math.PI / 2); c.translate(-0.42, 0.022, 0.018); return c; }, mat('iron', 0x4a4744, 0.55, 0.8)); break;
    case 'pipe': rod(add, 'pi', 0.08, -0.52, 0.017, 0.017, mat('pipeSteel', 0x6d6a66, 0.6, 0.7)); rod(add, 'picap', -0.49, -0.535, 0.023, 0.023, mat('pipeRust', 0x6b3f28, 0.9, 0.2)); break;
    case 'bat': rod(add, 'ba', 0.1, -0.28, 0.0135, 0.017, mat('ash', 0xb98a55, 0.5)); rod(add, 'bb', -0.28, -0.7, 0.017, 0.031, mat('ash', 0xb98a55, 0.5)); rod(add, 'bk', 0.12, 0.1, 0.022, 0.022, mat('ash', 0xb98a55, 0.5)); break;
    case 'nightstick': rod(add, 'ns', 0.1, -0.44, 0.0155, 0.0165, mat('cocobolo', 0x2a1510, 0.35)); break;
    case 'knife': rod(add, 'kh', 0.05, -0.06, 0.0095, 0.0095, mat('kniHandle', 0x2b1d14, 0.5)); add('kblade', () => box(0.09, 0.0022, 0.017, -0.105, 0.022, 0), mat('blade', 0xc8ccd0, 0.22, 1)); break;
    case 'bottle': rod(add, 'bn', 0.05, -0.06, 0.0125, 0.0155, mat('beerGlass', 0x3a2410, 0.12)); rod(add, 'bs', -0.06, -0.1, 0.0155, 0.031, mat('beerGlass', 0x3a2410, 0.12)); rod(add, 'bo', -0.1, -0.22, 0.031, 0.031, mat('beerGlass', 0x3a2410, 0.12)); break;
    // what people carry out of a hotel, and what a hired man carries in (M26): each hangs from the fist by its handle, along the fingers (+z is down)
    case 'gas_can': { // a two-gallon can: red, dented lid, spout, wire handle
      const red = mat('canRed', 0x8e241c, 0.55, 0.3), dark = mat('canDark', 0x2a2422, 0.6, 0.4);
      add('gcbody', () => { const c = new THREE.CylinderGeometry(0.115, 0.115, 0.25, 18); c.rotateX(Math.PI / 2); c.translate(0, 0.02, 0.26); return c; }, red);
      add('gcshoulder', () => { const c = new THREE.CylinderGeometry(0.115, 0.045, 0.05, 18); c.rotateX(Math.PI / 2); c.translate(0, 0.02, 0.11); return c; }, red);
      for (const s of [0.16, 0.375]) add(`gcrim${s}`, () => { const t = new THREE.TorusGeometry(0.116, 0.004, 6, 20); t.translate(0, 0.02, s); return t; }, dark);
      add('gcspout', () => { const c = new THREE.CylinderGeometry(0.016, 0.02, 0.13, 10); c.rotateX(Math.PI / 2 - 0.6); c.translate(0.09, 0.02, 0.09); return c; }, dark);
      add('gchandle', () => { const t = new THREE.TorusGeometry(0.07, 0.006, 6, 16, Math.PI); t.rotateX(-Math.PI / 2); t.translate(0, 0.02, 0.09); return t; }, dark);
      for (const o of g.children) o.position.y = -0.1; break;
    }
    case 'typewriter': { // a portable, out of its case, a sheet still in it: on his folded arms against the chest (on spine_03, with the act fold_arms), keys away from him
      const shell = mat('typeShell', 0x4c5a55, 0.5, 0.2), key = mat('typeKey', 0x15130f, 0.5), steel = mat('steel', 0xc8c8c8, 0.3, 1);
      add('twbase', () => box(0.3, 0.09, 0.27, 0, 0.0, 0.16), shell); add('twhood', () => box(0.29, 0.07, 0.12, 0, 0.075, 0.09), shell);
      add('twroll', () => { const c = new THREE.CylinderGeometry(0.02, 0.02, 0.35, 12); c.rotateZ(Math.PI / 2); c.translate(0, 0.12, 0.05); return c; }, key);
      for (const s of [-1, 1]) add(`twknob${s}`, () => { const c = new THREE.CylinderGeometry(0.017, 0.017, 0.02, 10); c.rotateZ(Math.PI / 2); c.translate(s * 0.185, 0.12, 0.05); return c; }, steel);
      for (let r = 0; r < 4; r++) for (let q = 0; q < 10; q++) add(`twkey${r}.${q}`, () => box(0.016, 0.008, 0.016, -0.112 + q * 0.025, 0.066 - r * 0.004, 0.17 + r * 0.029), key);
      add('twsheet', () => box(0.21, 0.13, 0.002, 0, 0.195, 0.03), paper); for (const o of g.children) o.position.set(0, 0.02, 0.2); break;
    }
    case 'bakery_box': { // a bakery's white card box, tied crosswise with string, carried level before the chest (on spine_03, the arms by the clip)
      const card = mat('bakeryCard', 0xf2ece0, 0.85), string = mat('bakeryString', 0xc23a34, 0.9);
      add('bkbox', () => box(0.28, 0.08, 0.2, 0, 0, 0), card); add('bklid', () => box(0.286, 0.022, 0.206, 0, 0.033, 0), card);
      add('bkstring', () => box(0.29, 0.092, 0.003, 0, 0.001, 0), string); add('bkstring2', () => box(0.003, 0.092, 0.21, 0, 0.001, 0), string);
      for (const s of [-1, 1]) add(`bkbow${s}`, () => { const t = new THREE.TorusGeometry(0.016, 0.0016, 5, 14); t.rotateX(Math.PI / 2 - 0.4); t.translate(s * 0.017, 0.052, 0); return t; }, string);
      for (const o of g.children) o.position.set(0, -0.14, 0.36); break;
    }
    case 'hot_plate': { // one ring on four feet, the cord wound round it
      const enamel = mat('plateEnamel', 0xd8d2bd, 0.45), coil = mat('plateCoil', 0x3a2a24, 0.8), cord = mat('cord', 0x3b2a1c, 0.95);
      add('hpbody', () => box(0.24, 0.06, 0.24, 0, 0.02, 0.17), enamel); for (const r of [0.035, 0.06, 0.085]) add(`hpcoil${r}`, () => { const t = new THREE.TorusGeometry(r, 0.006, 6, 20); t.rotateX(Math.PI / 2); t.translate(0, 0.054, 0.17); return t; }, coil);
      add('hpcord', () => { const t = new THREE.TorusGeometry(0.045, 0.008, 6, 14); t.translate(0.02, 0.02, 0.33); return t; }, cord); add('hpknob', () => { const c = new THREE.CylinderGeometry(0.016, 0.016, 0.02, 10); c.rotateX(Math.PI / 2); c.translate(0.07, 0.02, 0.3); return c; }, coil); for (const o of g.children) o.position.y = -0.02; break;
    }
    case 'birdcage': { // brass wire, a domed top, a perch and whoever sits on it
      const wire = mat('brass', 0xb08d42, 0.35, 0.9), bird = mat('canary', 0xe2c23a, 0.8);
      add('bcfloor', () => { const c = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18); c.rotateX(Math.PI / 2); c.translate(0, 0.02, 0.43); return c; }, wire);
      for (let q = 0; q < 14; q++) { const a = (q / 14) * Math.PI * 2; add(`bcwire${q}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.004, 0.05], [0.09, 0.08], [0.137, 0.16], [0.137, 0.42]].map(([r, z]) => new THREE.Vector3(Math.cos(a) * r, 0.02 + Math.sin(a) * r, z))), 8, 0.0022, 4), wire); }
      for (const z of [0.18, 0.3]) add(`bcring${z}`, () => { const t = new THREE.TorusGeometry(0.137, 0.0026, 5, 22); t.translate(0, 0.02, z); return t; }, wire);
      add('bcperch', () => { const c = new THREE.CylinderGeometry(0.004, 0.004, 0.26, 6); c.rotateZ(Math.PI / 2); c.translate(0, 0.02, 0.33); return c; }, mat('ink', 0x2a2a2a, 0.8));
      add('bcbird', () => { const c = new THREE.SphereGeometry(0.026, 10, 8); c.scale(0.9, 0.9, 1.5); c.translate(0.03, 0.02, 0.3); return c; }, bird); add('bchook', () => { const t = new THREE.TorusGeometry(0.022, 0.003, 5, 14); t.rotateY(Math.PI / 2); t.translate(0, 0.02, 0.028); return t; }, wire); for (const o of g.children) o.position.y = -0.13; break;
    }
    case 'suit_hanger': { // his one good suit, jacket over trousers, by the hook
      const wool = mat('suitWool', 0x33384a, 0.9), shirt = mat('suitShirt', 0xe8e4d8, 0.85), steel = mat('steel', 0xc8c8c8, 0.3, 1);
      add('shhook', () => { const t = new THREE.TorusGeometry(0.024, 0.003, 5, 14, Math.PI * 1.4); t.translate(0, 0.02, 0.03); return t; }, steel);
      const side = (k: string, pts: [number, number][], d: number, m: THREE.Material, y = 0) => add(k, () => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))); const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); e.rotateX(Math.PI / 2); e.translate(0, 0.02 + d / 2 + y, 0); return e; }, m);
      side('shjacket', [[-0.05, 0.07], [0.05, 0.07], [0.22, 0.14], [0.25, 0.62], [0.16, 0.62], [0.17, 0.78], [-0.17, 0.78], [-0.16, 0.62], [-0.25, 0.62], [-0.22, 0.14]], 0.06, wool); side('shshirt', [[-0.04, 0.072], [0.04, 0.072], [0, 0.34]], 0.064, shirt); side('shpants', [[-0.12, 0.76], [0.12, 0.76], [0.11, 0.98], [-0.11, 0.98]], 0.03, wool); for (const o of g.children) o.position.y = -0.07; break;
    }
    case 'table_radio': { // a bakelite table set, by the strap on its back
      const shell = mat('radioShell', 0x5a2f1c, 0.4), cloth = mat('radioCloth', 0xb39a68, 0.95), dial = mat('dial', 0xf2eee2, 0.4);
      add('trbody', () => box(0.3, 0.14, 0.19, 0, 0.02, 0.15), shell); add('trcloth', () => box(0.16, 0.004, 0.14, -0.055, 0.092, 0.15), cloth); add('trdial', () => { const c = new THREE.CylinderGeometry(0.045, 0.045, 0.008, 20); c.translate(0.09, 0.093, 0.13); return c; }, dial);
      for (const s of [-1, 1]) add(`trknob${s}`, () => { const c = new THREE.CylinderGeometry(0.012, 0.012, 0.016, 10); c.translate(0.09 + s * 0.028, 0.096, 0.215); return c; }, shell); add('trstrap', () => box(0.13, 0.02, 0.016, 0, 0.02, 0.03), mat('bagLeather', 0x3b2417, 0.6)); for (const o of g.children) o.position.y = -0.06; break;
    }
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

/** what hangs from it hangs straight down in the world, however its parent is turned */
class Plumb extends THREE.Group {
  override updateWorldMatrix(parents: boolean, children: boolean) { super.updateWorldMatrix(parents, false); this.level(); if (children) for (const c of this.children) c.updateWorldMatrix(false, true); }
  override updateMatrixWorld() { this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); this.level(); this.matrixWorldNeedsUpdate = false; for (const c of this.children) c.updateMatrixWorld(true); }
  /** the turn about the upright stays the hand's */
  private level() { const e = this.matrixWorld.elements, yaw = Math.atan2(-e[2], e[0]), x = e[12], y = e[13], z = e[14]; this.matrixWorld.makeRotationY(yaw).setPosition(x, y, z); }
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
  holder.name = `held:${id}`; // what a check looks for in his hand (tools/gameplay/stageCheck.cjs)
  holder.add(build(id));
  b.add(holder);
  holder.updateMatrixWorld(true);
  return holder;
}
