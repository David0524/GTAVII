/**
 * Light shafts (interiors' ask, e.g. Grand Central's window beams): a soft additive volume along a beam, a round cone
 * (r0 -> r1) or a box section (a window's width x height carried along the beam). No depth texture, no post pass: it
 * is one transparent mesh with a cheap shader, so it works on every tier and costs one draw.
 *
 * The look: brightest just past the opening, fading over the length; thicker toward the axis where the view crosses
 * more of the beam (the view-facing term); slow drifting dust; faded when the camera is inside it or close to a face,
 * so it never paints a flat sheet across the screen. `gate` (0..1) switches it with the sun: interiors pass how much
 * direct sun the window gets (a sun-gated shaft at night or under cloud is 0) and the shaft costs nothing while 0
 * (the mesh hides itself).
 */
import * as THREE from 'three/webgpu';
import { additiveLight } from './additive';
import { abs, cameraPosition, clamp, dot, float, Fn, length, max, min, mod, modelWorldMatrixInverse, normalize, normalView, positionView, positionWorld, select, sin, smoothstep, time, uniform, uv, vec4 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

type V3 = [number, number, number];
export interface LightShaftSpec {
  /** centre of the opening (where the light enters) */
  from: V3;
  /** beam direction (normalised here) */
  dir: V3;
  /** beam length in metres (to the floor or the far wall) */
  length: number;
  /** round beam: radius at the opening and at the far end (r1 defaults to r0) */
  r0?: number; r1?: number;
  /** box beam: the opening's width and height (metres) and how much it spreads toward the far end (1 = parallel) */
  box?: { w: number; h: number; spread?: number; /** the opening's width axis (world); default horizontal, across dir */ across?: V3 };
  /** linear RGB of the light (before density) */
  color: V3 | THREE.Color;
  /** brightness added per metre of beam the view crosses, at the opening (typical 0.02 .. 0.1) */
  density: number;
  /** switched with the sun: starts at gate 0 until setGate() / gate() says otherwise */
  sunGated?: boolean;
  /** read each frame (overrides setGate): e.g. the window's direct-sun factor */
  gate?: () => number;
}
export interface LightShaft { mesh: THREE.Mesh; setGate(v: number): void; dispose(): void }

const UP = new THREE.Vector3(0, 1, 0), Y = new THREE.Vector3(0, 1, 0);

/** The beam's mesh geometry and placement (exported for tests): an open cylinder along +y in its own frame, its top at
 *  the opening, rotated onto `dir` and moved to `from`. uv.y = 1 at the opening, 0 at the far end. */
export function shaftTransform(s: LightShaftSpec): { geo: THREE.BufferGeometry; quat: THREE.Quaternion; pos: THREE.Vector3 } {
  const d = new THREE.Vector3(...s.dir).normalize(), L = s.length;
  let geo: THREE.BufferGeometry;
  const quat = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().negate());   // local +y points back at the opening
  if (s.box) {
    // a square tube (4 radial segments, rotated 45 deg so its faces are axis-aligned), scaled to w x h
    const sp = s.box.spread ?? 1;
    geo = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * sp, L, 4, 6, true);
    geo.rotateY(Math.PI / 4);
    geo.scale(s.box.w, 1, s.box.h);
    // spin about the beam so the width runs along `across` (default: horizontal and across the beam)
    const across = s.box.across ? new THREE.Vector3(...s.box.across) : new THREE.Vector3().crossVectors(d, UP);
    if (across.lengthSq() < 1e-6) across.set(1, 0, 0);
    const xNow = new THREE.Vector3(1, 0, 0).applyQuaternion(quat);
    const a = across.clone().addScaledVector(d, -across.dot(d)).normalize();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(xNow, a).dot(d.clone().negate()), xNow.dot(a));
    quat.multiply(new THREE.Quaternion().setFromAxisAngle(Y, ang));
  } else {
    const r0 = s.r0 ?? 0.5, r1 = s.r1 ?? r0;
    geo = new THREE.CylinderGeometry(r0, r1, L, 24, 6, true);
  }
  geo.translate(0, -L / 2, 0);   // top (y = 0) at the opening, the beam runs down local -y
  const pos = new THREE.Vector3(...s.from);
  return { geo, quat, pos };
}

/** Per-shaft values the shared materials read per object (mesh.userData.ls): one material per beam shape, so a
 *  streamed-in unit's shafts build no new node graph (interiors 51980a49 note: a material per shaft did). */
interface ShaftVals { col: THREE.Color; amp: number; geo: THREE.Vector4 }
const ZERO_COL = new THREE.Color(0, 0, 0), ZERO_GEO = new THREE.Vector4(1, 1, 1, 1);
const vals = (o: THREE.Object3D | null | undefined): ShaftVals | undefined => o?.userData.ls as ShaftVals | undefined;
const shared: { box?: THREE.MeshBasicNodeMaterial; round?: THREE.MeshBasicNodeMaterial } = {};

function shaftMaterial(box: boolean): THREE.MeshBasicNodeMaterial {
  const have = box ? shared.box : shared.round; if (have) return have;
  const uCol = uniform(new THREE.Color()).onObjectUpdate(({ object }) => vals(object)?.col ?? ZERO_COL);
  const uAmp = uniform(0).onObjectUpdate(({ object }) => vals(object)?.amp ?? 0);
  // box: (length, half width, half height, spread); round: (r0, r1, -, -)
  const uGeo = uniform(new THREE.Vector4()).onObjectUpdate(({ object }) => vals(object)?.geo ?? ZERO_GEO);
  const mat = new THREE.MeshBasicNodeMaterial();
  const shade = Fn(() => {
    // drifting dust: two slow sines of wrapped world position (no hash: stable at city coordinates)
    const pw = mod(positionWorld, float(41));
    const dust = sin(pw.x.mul(2.3).add(pw.y.mul(1.7)).add(time.mul(0.21))).mul(sin(pw.z.mul(2.9).sub(pw.y.mul(1.3)).add(time.mul(0.17)))).mul(0.18).add(0.88);
    const g = uGeo as N;
    let thick: N, along: N;
    if (box) {
      // box beam: the exact length of the view ray inside the beam (slab test in the beam's own frame: x across w,
      // z across h, y from 0 at the opening to -L). Drawn on back faces only, so each pixel integrates once, the edges
      // thin out to nothing on their own and the camera can stand inside the beam
      const L = g.x, sp = g.w;
      const ro = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz, pl = modelWorldMatrixInverse.mul(vec4(positionWorld, 1)).xyz;
      const seg = pl.sub(ro), tf = length(seg), rd = seg.div(max(tf, float(1e-4)));
      const k = float(1).add(sp.sub(1).mul(clamp(pl.y.negate().div(L), 0, 1)));   // the section at the exit point
      const hx = k.mul(g.y), hz = k.mul(g.z);
      const inv = (c: N) => float(1).div(select(abs(c).lessThan(1e-5), float(1e-5), c));
      const ix = inv(rd.x), iy = inv(rd.y), iz = inv(rd.z);
      const ax = hx.negate().sub(ro.x).mul(ix), bx = hx.sub(ro.x).mul(ix);
      const ay = L.negate().sub(ro.y).mul(iy), by = ro.y.negate().mul(iy);
      const az = hz.negate().sub(ro.z).mul(iz), bz = hz.sub(ro.z).mul(iz);
      const tn = max(max(max(min(ax, bx), min(ay, by)), min(az, bz)), float(0));
      thick = max(tf.sub(tn), float(0));
      along = clamp(ro.y.add(rd.y.mul(tn.add(tf).mul(0.5))).negate().div(L), 0, 1);   // at the middle of the crossing
    } else {
      // round beam: the chord through the cone, from how squarely the back face is seen (2 r cos)
      along = float(1).sub(uv().y);
      const facing = abs(dot(normalize(normalView), normalize(positionView).negate()));
      thick = facing.pow(1.2).mul(along.mul(g.y.sub(g.x)).add(g.x).mul(2));
    }
    const fall = smoothstep(0, 0.06, along).mul(float(1).sub(along).pow(1.4));
    // camera brushing the beam: fade the last metre so it never paints a flat sheet over the lens
    const near = smoothstep(0.3, 1.2, positionView.z.negate());
    return (uCol as N).mul((uAmp as N).mul(fall).mul(thick).mul(near).mul(dust));
  })();
  mat.colorNode = shade;
  mat.transparent = true; mat.depthWrite = false; additiveLight(mat); mat.side = THREE.BackSide;   // one layer per pixel; the camera may stand inside
  mat.toneMapped = true; mat.fog = false;
  mat.name = box ? 'lightShaft.box' : 'lightShaft.round';
  if (box) shared.box = mat; else shared.round = mat;
  return mat;
}

export function lightShaft(s: LightShaftSpec): LightShaft {
  const { geo, quat, pos } = shaftTransform(s);
  const col = s.color instanceof THREE.Color ? s.color.clone() : new THREE.Color(...s.color);
  let gateV = s.sunGated ? 0 : 1;
  const box = s.box, r0 = s.r0 ?? 0.5, r1 = s.r1 ?? r0;
  const v: ShaftVals = { col, amp: 0, geo: box ? new THREE.Vector4(s.length, box.w / 2, box.h / 2, box.spread ?? 1) : new THREE.Vector4(r0, r1, 0, 0) };
  const mesh = new THREE.Mesh(geo, shaftMaterial(!!box));
  mesh.userData.ls = v;
  mesh.quaternion.copy(quat); mesh.position.copy(pos);
  mesh.name = 'lightShaft'; mesh.renderOrder = 3; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.noCollide = true;
  const apply = (g: number) => { gateV = Math.max(0, Math.min(1, g)); v.amp = s.density * gateV; mesh.visible = gateV > 0.001; };
  apply(gateV);
  if (s.gate) mesh.onBeforeRender = () => apply(s.gate!());
  return {
    mesh,
    setGate: (g) => apply(g),
    dispose: () => { geo.dispose(); },   // the material is shared
  };
}
