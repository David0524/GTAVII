/** The game's own head and hair code on a plain page: seconds per look instead of minutes. Judging happens in the game (rig.ts). */
import * as THREE from 'three/webgpu';
import { HeadLibrary, headMesh, lashMesh } from '../../src/characters/heads/rocketbox';
import { FaceRig, loadFaceShapes } from '../../src/characters/face/FaceRig';
import { hairMeshSteps, loadHairAtlas } from '../../src/characters/hair/index';
import { runToEnd } from '../../src/characters/slice';
import { JOINT_INDEX as JI } from '../../src/characters/rig';
import { groomMesh, joinGrooms, loadGroom } from '../../src/characters/face/groom';
import { formatReady } from '../../src/characters/format';
import { NUM_JOINTS } from '../../src/characters/rig';
const W = window as any, r = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true, preserveDrawingBuffer: true } as any); await r.init(); await formatReady(); const sheet = document.createElement('canvas'); sheet.id = 'sheet'; document.body.append(sheet);
r.toneMapping = THREE.AgXToneMapping; const lib = await new HeadLibrary('/characters/rb/').init(), S = await loadFaceShapes('/characters/rb/');
const bones = Array.from({ length: NUM_JOINTS }, () => new THREE.Bone()), sk = new THREE.Skeleton(bones), I = new THREE.Matrix4();
W.look = async (list: any[], w = 400, h = 480) => {
  const cols = Math.min(5, list.length), rows = Math.ceil(list.length / cols); r.setPixelRatio(1); r.setSize(w, h); sheet.width = w * cols; sheet.height = h * rows; const cx = sheet.getContext('2d')!; const info: any[] = [];
  for (const [i, o] of list.entries()) {
    const s = new THREE.Scene(); s.background = new THREE.Color(o.bg ?? 0x6d7378); s.add(new THREE.HemisphereLight(0xcfd8e6, 0x6a5f55, 1.5)); const k = new THREE.DirectionalLight(0xfff2e0, 3.2); k.position.set(1.2, 1.8, 1.6); s.add(k); const f = new THREE.DirectionalLight(0xbfd0ff, 1.2); f.position.set(-1.5, 1, -1.5); s.add(f);
    const h0 = await lib.load(o.head), fit = { s: 1, map: (x: number, y: number, z: number) => [x, y, z], neckBottom: -10, cutY: -10, ringY: () => -10, ringR: () => 0, neckAxis: [0, 0] } as any;
    const hm = headMesh(h0, fit, sk, I, { lift: 0, bareScalp: !!o.grown } as any); s.add(hm); const la = lashMesh(hm, h0); if (la) s.add(la); let gm: any = null; if (o.cut) { const g = await loadGroom('/characters/', o.cut); gm = groomMesh(g, S, h0, hm.geometry.attributes.position.array, 1, { colour: o.colour, grey: o.grey ?? 0, gloss: o.gloss, curly: o.curly }, sk, I, o.share ?? 1); s.add(gm); } if (o.face) { const j = joinGrooms(await Promise.all(o.face.map((x: string) => loadGroom('/characters/', x)))); s.add(groomMesh(j, S, h0, hm.geometry.attributes.position.array, 1, { colour: o.brow ?? o.colour, grey: o.bgrey ?? 0, gap: o.gap }, sk, I, o.bshare ?? 0.8)); } bones.forEach((b) => b.updateMatrixWorld());
    if (o.room) hm.userData.room = { weight: 1, ...Object.fromEntries(['up', 'down', 'key', 'dir'].map((k) => [k, new THREE.Vector3(...o.room[k])])) };
    // o.grown: the close-up hair (src/characters/hair), o.mix: the face in ICT's shapes, o.key: where the warm key stands (posters)
    if (o.grown) { await loadHairAtlas('/characters/'); const M = h0.meta.landmarks, g2 = runToEnd(hairMeshSteps({ pos: hm.geometry.attributes.position.array as any, idx: h0.idx, skinIdx: h0.meta.skinIdx, kind: h0.kind, hairW: h0.hair, eyeY: (M.LEye[1] + M.REye[1]) / 2, centre: [M.Head[0], M.Head[1], M.Head[2]] } as any, o.grown, { seed: o.seed ?? 7, skeleton: sk, bindMatrix: I, headJ: JI.Head, neckJ: JI.neck_01 })) as any; s.add(g2.meshes[0]); }
    if (o.mix && hm.userData.look) hm.userData.look.mouth = Math.min(1, (o.mix.jawOpen ?? 0) * 6);
    if (o.mix) new FaceRig(S, hm, h0, 1).set(o.mix); if (o.key) k.position.set(...(o.key as [number, number, number])); if (o.fill !== undefined) f.intensity = o.fill;
    const e = h0.meta.landmarks.LEye, c = new THREE.PerspectiveCamera(24, w / h, 0.05, 10), a = ((o.yaw ?? 0) * Math.PI) / 180, d = o.dist ?? 0.95; c.position.set(Math.sin(a) * d, e[1] + (o.rise ?? 0.02), e[2] - 0.08 + Math.cos(a) * d); c.lookAt(0, e[1] + 0.005, e[2] - 0.08);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h; for (let n = 0; n < 2; n++) r.render(s, c); await new Promise((q) => requestAnimationFrame(q)); r.render(s, c); cx.drawImage(r.domElement, x, y); info.push([o.cut, gm ? gm.geometry.index!.count / 3 : 0]);
  } return info;
}; W.ready = true;
