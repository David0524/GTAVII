/**
 * Small story props the cinematics place themselves (the engine's cutsceneProps does vehicles; interiors' furniture isn't
 * ready). Only things a shot has to read: the ledger (M21's page nine, M17 on Nick's desk), Hollis's radio and the
 * folding chairs (M22), the screening's film strip and reel, and a hard key light for its 1949 picture.
 * Each is a few boxes and one canvas texture; the scene removes them at its end.
 */
import * as THREE from 'three/webgpu';
import type { CutsceneProp } from './schema';
// near traffic casts its shadows from this layer only (engine fa0de6a8, vehicles f2f303b5d): our lamps' shadow cameras see it
import { SHADOW_ONLY_LAYER } from '../render/warmup';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** An open ledger: two ruled pages of dated entries, a pencilled C.M. in the margin, on a dark cloth-bound board. */
function ledger(state?: string): THREE.Object3D {
  const g = new THREE.Group();
  const W = 0.46, D = 0.32; // open spread, metres
  const board = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.012, D + 0.02), new THREE.MeshStandardMaterial({ color: 0x2b1d16, roughness: 0.8 }));
  board.position.y = 0.006; g.add(board);
  const tex = canvasTex(1024, 712, (x) => {
    x.fillStyle = '#e9e0c6'; x.fillRect(0, 0, 1024, 712);
    x.fillStyle = 'rgba(120,90,40,0.10)'; x.fillRect(496, 0, 32, 712); // the gutter's shadow
    for (const ox of [0, 528]) {
      x.strokeStyle = 'rgba(70,90,150,0.45)'; x.lineWidth = 1.2;
      for (let y = 70; y < 690; y += 22) { x.beginPath(); x.moveTo(ox + 24, y); x.lineTo(ox + 472, y); x.stroke(); }
      x.strokeStyle = 'rgba(170,40,40,0.55)';
      for (const cx of [ox + 92, ox + 330, ox + 400]) { x.beginPath(); x.moveTo(cx, 48); x.lineTo(cx, 690); x.stroke(); }
      x.fillStyle = '#2a2a3a'; x.font = '15px "Courier New", monospace';
      const months = ['OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR', 'APR', 'MAY'];
      for (let i = 0; i < 27; i++) {
        const y = 88 + i * 22, m = months[Math.floor(i / 4) % months.length], yr = i < 12 ? '71' : '72';
        x.fillText(`${m} ${String(1 + (i * 7) % 28).padStart(2, '0')} ${yr}`, ox + 22, y);
        x.fillText(['Corwin Ht.  rents', 'Mgmt fee', 'Repairs (none)', 'Transfer  CM', 'Petty'][i % 5], ox + 100, y);
        x.fillText(String(120 + ((i * 37) % 880)).padStart(5, ' ') + '.00', ox + 334, y);
      }
    }
    x.fillStyle = '#1c1c1c'; x.font = 'bold 22px "Courier New", monospace'; x.fillText('CORWIN HOTEL  -  ACCTS  1971', 34, 36);
    x.fillStyle = 'rgba(60,60,60,0.85)'; x.font = 'italic 30px Georgia, serif'; x.fillText('C.M.', 474, 300); // pencil in the margin
  });
  const pages = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  pages.rotation.x = -Math.PI / 2; pages.position.y = 0.0135;
  if (state !== 'closed') g.add(pages);
  return g;
}

/** A 1960s table radio: wood case, cloth grille, one lit dial. */
function radio(): THREE.Object3D {
  const g = new THREE.Group();
  const caseM = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.55 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.16), caseM); box.position.y = 0.1; g.add(box);
  const face = canvasTex(256, 160, (x) => {
    x.fillStyle = '#3b2616'; x.fillRect(0, 0, 256, 160);
    x.fillStyle = '#8a7a5c'; x.fillRect(12, 14, 140, 132); // grille cloth
    x.strokeStyle = 'rgba(40,30,20,0.5)'; for (let i = 16; i < 150; i += 6) { x.beginPath(); x.moveTo(14, i); x.lineTo(150, i); x.stroke(); }
    x.fillStyle = '#f2d58a'; x.fillRect(166, 26, 78, 40); // the lit dial
    x.fillStyle = '#5a3a10'; x.font = '10px sans-serif'; x.fillText('55  70  90 110 140', 168, 50); x.fillRect(200, 28, 2, 36);
    x.fillStyle = '#d8c9a0'; x.beginPath(); x.arc(186, 110, 14, 0, 7); x.arc(226, 110, 14, 0, 7); x.fill();
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.19), new THREE.MeshStandardMaterial({ map: face, roughness: 0.7, emissive: 0x3a2a08, emissiveIntensity: 0.4 }));
  front.position.set(0, 0.1, 0.0805); g.add(front);
  return g;
}

/** A wooden folding chair (the parish-hall kind): the sitter faces local +z. */
function foldingChair(): THREE.Object3D {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.7 }), steel = new THREE.MeshStandardMaterial({ color: 0x3a3a38, roughness: 0.45, metalness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.4), wood); seat.position.set(0, 0.45, 0); g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.02), wood); back.position.set(0, 0.82, -0.2); g.add(back);
  for (const [x, z, h, tilt] of [[-0.19, -0.2, 0.92, 0], [0.19, -0.2, 0.92, 0], [-0.19, 0.18, 0.46, 0], [0.19, 0.18, 0.46, 0]] as const) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, h, 0.025), steel); leg.position.set(x, h / 2, z); leg.rotation.x = tilt; g.add(leg);
  }
  return g;
}

/** A length of 35 mm film hanging in a loop: a dark strip with sprocket holes down both edges and pale frames, 0.6 m. */
function filmStrip(): THREE.Object3D {
  const tex = canvasTex(64, 512, (x) => {
    x.fillStyle = '#1a1714'; x.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 16) { x.fillStyle = '#d8d2c4'; x.fillRect(3, y + 4, 7, 9); x.fillRect(54, y + 4, 7, 9); }
    for (let y = 0; y < 512; y += 64) { x.fillStyle = '#8a857a'; x.fillRect(14, y + 4, 36, 56); x.fillStyle = '#4a4640'; x.fillRect(20, y + 16, 24, 30); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide }));
  m.position.y = 0.3; const g = new THREE.Group(); g.add(m); return g;
}
/** A 2000 ft reel on its spindle: a pressed-steel flange pair with spokes and the wound film between, 0.38 m across. */
function filmReel(): THREE.Object3D {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.45, metalness: 0.7 });
  for (const z of [-0.022, 0.022]) { const f = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.19, 24), steel); f.position.z = z; g.add(f); }
  const wound = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.036, 28), new THREE.MeshStandardMaterial({ color: 0x241f1a, roughness: 0.5 }));
  wound.rotation.x = Math.PI / 2; g.add(wound);
  for (let q = 0; q < 3; q++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.05), steel); s.rotation.z = (q * Math.PI * 2) / 3; s.position.set(Math.sin(s.rotation.z) * -0.1, Math.cos(s.rotation.z) * 0.1, 0); g.add(s); }
  return g;
}
/** A hard key for a shot (the 1949 picture's noir key): a narrow spot along the prop's heading, tipped down. state = intensity. */
function keyLight(state?: string): THREE.Object3D {
  const g = new THREE.Group();
  const l = new THREE.SpotLight(0xfff4e0, Number(state) || 40, 9, 0.42, 0.25, 1.6);
  l.castShadow = true; l.shadow.camera.layers.enable(SHADOW_ONLY_LAYER); l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005;
  l.target.position.set(0, -0.75, -1); g.add(l, l.target); return g;
}
/** A theatre's ghost light: a bare bulb in a cage on a pipe stand, left centre stage when the house is dark. */
function ghostLight(state?: string): THREE.Object3D {
  const g = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.6, metalness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 16), iron); base.position.y = 0.025; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 8), iron); pole.position.y = 0.8; g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 6 }));
  bulb.position.y = 1.66; g.add(bulb);
  for (let q = 0; q < 4; q++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.004, 4, 16, Math.PI), iron); w.position.y = 1.66; w.rotation.y = (q * Math.PI) / 4; g.add(w); }
  const l = new THREE.PointLight(0xffd9a8, Number(state) || 6, 18, 1.6); l.position.y = 1.66; l.castShadow = true; l.shadow.camera.layers.enable(SHADOW_ONLY_LAYER); l.shadow.mapSize.set(1024, 1024); g.add(l);
  return g;
}
/** Hollis's postcards (m02 s4): eight ports pinned to the wall, each a little painted view of our own under its name. Faces local +z, centred. */
const PORTS: [string, string, string, string, 'palms' | 'cranes' | 'rock' | 'domes' | 'volcano' | 'bridge'][] = [
  ['VALPARAISO', '#8fc4de', '#c8785a', '#2f6f92', 'rock'], ['MANILA', '#f2c27a', '#4c7a4a', '#3a8a98', 'palms'], ['NAPLES', '#a8cfe4', '#7a6a8a', '#2a6a9a', 'volcano'], ['YOKOHAMA', '#e8d8c0', '#8a94a8', '#4a7a8c', 'cranes'],
  ['ALEXANDRIA', '#f4d49a', '#c89a5a', '#3f8fa8', 'domes'], ['HAVANA 1951', '#78bfe0', '#d8b48a', '#2c82a4', 'palms'], ['OPORTO', '#c4d8e0', '#a8644a', '#4c6a80', 'bridge'], ['CAPE TOWN', '#9cc8e8', '#6a7a6a', '#2a608a', 'rock']];
function postcards(): THREE.Object3D {
  const g = new THREE.Group(), CW = 256, CH = 170;
  const tex = canvasTex(CW * 4, CH * 2, (x) => PORTS.forEach(([name, sky, land, sea, kind], i) => {
    const ox = (i % 4) * CW, oy = Math.floor(i / 4) * CH; x.save(); x.translate(ox, oy); x.beginPath(); x.rect(0, 0, CW, CH); x.clip();
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, CW, CH); x.beginPath(); x.rect(9, 9, CW - 18, CH - 18); x.clip();
    const sk = x.createLinearGradient(0, 0, 0, 100); sk.addColorStop(0, sky); sk.addColorStop(1, '#f6ead2'); x.fillStyle = sk; x.fillRect(0, 0, CW, 110);
    x.fillStyle = land; x.beginPath();
    if (kind === 'volcano') { x.moveTo(0, 104); x.lineTo(70, 88); x.lineTo(128, 44); x.lineTo(150, 46); x.lineTo(210, 90); x.lineTo(256, 100); } else if (kind === 'rock') { x.moveTo(0, 74); x.lineTo(44, 52); x.lineTo(150, 50); x.lineTo(176, 80); x.lineTo(256, 92); } else { x.moveTo(0, 92); x.quadraticCurveTo(90, 74, 256, 90); }
    x.lineTo(256, 112); x.lineTo(0, 112); x.fill();
    for (let q = 0; q < 16; q++) { const h = 8 + ((q * 7 + i * 5) % 5) * 5, bx = 14 + q * 14.5; x.fillStyle = ['#f0dcc0', '#d8a88a', '#e8e0d0', '#c88868'][(q + i) % 4]; x.fillRect(bx, 106 - h, 12, h); x.fillStyle = 'rgba(60,50,50,0.5)'; x.fillRect(bx + 3, 108 - h, 2, 3); x.fillRect(bx + 8, 108 - h, 2, 3); if (kind === 'domes' && q % 5 === 2) { x.fillStyle = '#e8d8b0'; x.beginPath(); x.arc(bx + 6, 106 - h, 9, Math.PI, 0); x.fill(); } }
    x.fillStyle = sea; x.fillRect(0, 104, CW, CH); x.strokeStyle = 'rgba(255,255,255,0.35)'; for (let q = 0; q < 14; q++) { x.beginPath(); x.moveTo((q * 53) % 240, 112 + (q % 6) * 8); x.lineTo(((q * 53) % 240) + 26, 112 + (q % 6) * 8); x.stroke(); }
    if (kind === 'palms') for (const px of [30, 222]) { x.strokeStyle = '#4a3a22'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, 122); x.quadraticCurveTo(px + 5, 86, px - 3, 50); x.stroke(); x.strokeStyle = '#2f5a30'; x.lineWidth = 3; for (let a = 0; a < 7; a++) { x.beginPath(); x.moveTo(px - 3, 50); x.quadraticCurveTo(px - 3 + Math.cos(a * 0.9) * 16, 40, px - 3 + Math.cos(a * 0.9) * 30, 54 + Math.sin(a) * 9); x.stroke(); } }
    if (kind === 'cranes') { x.strokeStyle = '#4a4a52'; x.lineWidth = 3; for (const px of [60, 130, 196]) { x.beginPath(); x.moveTo(px, 106); x.lineTo(px, 52); x.lineTo(px + 38, 38); x.moveTo(px, 58); x.lineTo(px - 14, 62); x.stroke(); } }
    if (kind === 'bridge') { x.strokeStyle = '#4a4038'; x.lineWidth = 4; x.beginPath(); x.moveTo(20, 74); x.lineTo(236, 74); x.stroke(); x.beginPath(); x.arc(128, 116, 74, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); }
    // a freighter in the roads
    x.fillStyle = '#7a2e22'; x.beginPath(); x.moveTo(96, 124); x.lineTo(170, 124); x.lineTo(162, 136); x.lineTo(102, 136); x.fill(); x.fillStyle = '#f0ece0'; x.fillRect(142, 112, 18, 12); x.fillStyle = '#2a2a2a'; x.fillRect(148, 102, 6, 11);
    x.fillStyle = '#f8f0dc'; x.strokeStyle = '#7a2e22'; x.lineWidth = 3; x.font = 'italic bold 19px Georgia, serif'; x.strokeText(name, 16, CH - 18); x.fillText(name, 16, CH - 18); x.restore();
  }));
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, side: THREE.DoubleSide }), pin = new THREE.MeshStandardMaterial({ color: 0xb03a2a, roughness: 0.4 });
  // two loose rows, nothing square to anything: he has moved them about for years
  const at: [number, number, number][] = [[-0.3, 0.09, 0.05], [-0.1, 0.12, -0.04], [0.1, 0.08, 0.03], [0.3, 0.11, -0.06], [-0.28, -0.08, -0.05], [-0.09, -0.06, 0.06], [0.12, -0.09, -0.02], [0.31, -0.07, 0.04]];
  at.forEach(([x, y, r], i) => {
    const q = new THREE.PlaneGeometry(0.15, 0.1), uv = q.getAttribute('uv'); for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 4) + uv.getX(k)) / 4, (1 - Math.floor(i / 4) + uv.getY(k)) / 2);
    const m = new THREE.Mesh(q, mat); m.position.set(x, y, 0.004 + (i % 3) * 0.002); m.rotation.z = r; g.add(m);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), pin); p.position.set(x, y + 0.04, 0.012); g.add(p);
  });
  return g;
}
/** Vic Prentiss's business card (m02 s7), flat, reading from local +z. */
function businessCard(): THREE.Object3D {
  const tex = canvasTex(512, 344, (x) => {
    x.fillStyle = '#f3ead2'; x.fillRect(0, 0, 512, 344); x.strokeStyle = '#8a2a22'; x.lineWidth = 4; x.strokeRect(14, 14, 484, 316); x.translate(0, 26);
    x.textAlign = 'center'; x.fillStyle = '#8a2a22'; x.font = 'bold 44px Georgia, serif'; x.fillText('VIC PRENTISS', 256, 104);
    x.fillStyle = '#2a2622'; x.font = 'italic 27px Georgia, serif'; x.fillText('Residential Management', 256, 148); x.font = '23px Georgia, serif'; x.fillText('HOTEL CORWIN  ·  NEW YORK 1', 256, 206); x.fillText('“A friend in the building”', 256, 244);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.0012, 0.0705), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })), g = new THREE.Group(); m.position.y = 0.001; g.add(m); return g;
}
/** Teddy's St. Christopher (opening s4): a worn silver disc on a bead chain, a man with a staff and a child on his shoulder. Faces local +z. */
function medal(): THREE.Object3D {
  const g = new THREE.Group(), draw = (bump: boolean) => canvasTex(256, 256, (x) => {
    x.fillStyle = bump ? '#606060' : '#a8a49a'; x.fillRect(0, 0, 256, 256); const hi = bump ? '#ffffff' : '#d8d4c8', lo = bump ? '#202020' : '#5a564e';
    x.strokeStyle = hi; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke(); x.strokeStyle = lo; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke();
    x.fillStyle = hi; x.strokeStyle = hi; x.lineCap = 'round';
    x.beginPath(); x.arc(120, 82, 14, 0, 7); x.fill(); x.beginPath(); x.moveTo(104, 98); x.lineTo(142, 98); x.lineTo(150, 168); x.lineTo(98, 168); x.fill(); // the giant
    x.lineWidth = 11; x.beginPath(); x.moveTo(112, 166); x.lineTo(102, 206); x.moveTo(136, 166); x.lineTo(148, 204); x.stroke(); x.beginPath(); x.arc(152, 62, 9, 0, 7); x.fill(); x.lineWidth = 13; x.beginPath(); x.moveTo(150, 74); x.lineTo(146, 94); x.stroke(); // the child
    x.lineWidth = 6; x.beginPath(); x.moveTo(84, 60); x.lineTo(78, 208); x.moveTo(104, 112); x.lineTo(82, 120); x.stroke(); x.lineWidth = 4; for (const y of [204, 214]) { x.beginPath(); x.moveTo(48, y); x.quadraticCurveTo(88, y - 8, 128, y); x.quadraticCurveTo(168, y + 8, 208, y - 2); x.stroke(); }
    x.fillStyle = lo; x.font = 'bold 17px Georgia, serif'; x.textAlign = 'center'; [...'ST CHRISTOPHER PROTECT US'].forEach((c, i) => { x.save(); x.translate(128, 128); x.rotate((i - 12) * 0.17); x.fillText(c, 0, -91); x.restore(); });
  });
  const mat = new THREE.MeshStandardMaterial({ map: draw(false), bumpMap: draw(true), bumpScale: 1.5, roughness: 0.35, metalness: 0.25 }), steel = new THREE.MeshStandardMaterial({ color: 0xb8b4a8, roughness: 0.35, metalness: 0.3 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.002, 40), steel); rim.rotation.x = Math.PI / 2; g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.0132, 40), mat); face.position.z = 0.0012; g.add(face);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.003, 0.0006, 6, 16), steel); ring.position.y = 0.0165; g.add(ring);
  const bead = new THREE.SphereGeometry(0.0011, 6, 5), beads = new THREE.InstancedMesh(bead, steel, 180), m4 = new THREE.Matrix4();
  // up to his collar: held out from the chest between two fingers, so the chain goes back to it
  for (let i = 0; i < 180; i++) { const s = i < 90 ? -1 : 1, u = (i % 90) / 89; beads.setMatrixAt(i, m4.makeTranslation(s * (0.002 + 0.062 * u), 0.019 + 0.225 * u, -0.004 - 0.055 * Math.sin(u * 1.5))); } g.add(beads);
  return g;
}
/** Delphine's photograph (m07 s5a): Mayhew and a man in a good suit over lunch, shot across a hotel dining room. 5x7 glossy, reading from local +z. */
function photograph(): THREE.Object3D {
  const tex = canvasTex(512, 366, (x) => {
    x.fillStyle = '#ece9e2'; x.fillRect(0, 0, 512, 366); x.save(); x.beginPath(); x.rect(18, 18, 476, 330); x.clip();
    const bg = x.createLinearGradient(0, 18, 0, 348); bg.addColorStop(0, '#6e6c68'); bg.addColorStop(0.55, '#4a4845'); bg.addColorStop(1, '#2a2927'); x.fillStyle = bg; x.fillRect(0, 0, 512, 366);
    for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#8b8984' : '#5a5854'; x.fillRect(20 + i * 82, 18, 38, 150); } // drapes and columns
    x.fillStyle = '#d8d5cd'; x.beginPath(); x.ellipse(256, 316, 220, 62, 0, 0, 7); x.fill(); // the cloth
    const man = (cx: number, suit: string, hair: string, turn: number) => {
      x.fillStyle = suit; x.beginPath(); x.moveTo(cx - 74, 318); x.quadraticCurveTo(cx - 70, 206, cx - 20, 192); x.lineTo(cx + 20, 192); x.quadraticCurveTo(cx + 70, 206, cx + 74, 318); x.fill();
      x.fillStyle = '#e8e4dc'; x.beginPath(); x.moveTo(cx - 13, 192); x.lineTo(cx + 13, 192); x.lineTo(cx + turn * 4, 246); x.fill(); x.fillStyle = '#26241f'; x.fillRect(cx - 4 + turn * 2, 198, 8, 46);
      x.fillStyle = '#b9b3a8'; x.beginPath(); x.ellipse(cx + turn * 4, 156, 27, 35, 0, 0, 7); x.fill(); x.fillStyle = hair; x.beginPath(); x.ellipse(cx - turn * 2, 136, 30, 22, 0, Math.PI, 0); x.fill();
      x.fillStyle = 'rgba(30,28,25,0.75)'; for (const e of [-9, 9]) x.fillRect(cx + turn * 9 + e - 4, 150, 8, 4); x.fillRect(cx + turn * 10 - 8, 172, 16, 3); };
    man(168, '#57534c', '#cfcac0', 1); man(346, '#22211f', '#3a3833', -1);
    for (const [gx, gy] of [[232, 286], [292, 292]]) { x.fillStyle = 'rgba(245,243,238,0.8)'; x.fillRect(gx - 7, gy - 24, 14, 26); } x.fillStyle = '#f4f1ea'; x.beginPath(); x.ellipse(200, 312, 30, 9, 0, 0, 7); x.ellipse(322, 316, 30, 9, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.ellipse(40, 372, 130, 96, 0, 0, 7); x.fill(); x.restore(); // somebody's shoulder, near the lens
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.0008, 0.127), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.22 })), g = new THREE.Group(); g.add(m); return g;
}
/** Half the week and the list (m07 s6): a bank envelope with the edge of the bills showing, a folded sheet of names on it. */
function payEnvelope(): THREE.Object3D {
  const g = new THREE.Group(), box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, r = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = r; g.add(m); };
  const bill = canvasTex(256, 110, (x) => { x.fillStyle = '#c9d0b4'; x.fillRect(0, 0, 256, 110); x.strokeStyle = '#3f5a3c'; x.lineWidth = 5; x.strokeRect(6, 6, 244, 98); x.fillStyle = '#3f5a3c'; x.font = 'bold 30px Georgia, serif'; x.fillText('20', 14, 38); x.fillText('20', 206, 98); x.beginPath(); x.ellipse(128, 55, 26, 34, 0, 0, 7); x.stroke(); });
  const list = canvasTex(256, 360, (x) => { x.fillStyle = '#f0ead6'; x.fillRect(0, 0, 256, 360); x.fillStyle = 'rgba(90,80,60,0.18)'; x.fillRect(0, 178, 256, 5); x.fillStyle = '#23304e'; x.font = 'italic 21px Georgia, serif';
    ['Golden Room  200', 'Bauer  150', 'Kelleher  175', 'Lucky Star  100', 'Zorba  225', 'Two Brothers  90', 'Pigalle  300', 'Ruby\'s  120'].forEach((t, i) => x.fillText(t, 20, 42 + i * 40)); });
  const manila = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.85 });
  for (let i = 0; i < 3; i++) box(0.156, 0.0014, 0.066, new THREE.MeshStandardMaterial({ map: bill, roughness: 0.8 }), 0.03 + i * 0.006, 0.0035 + i * 0.0015, 0.002 * i, i * 0.03);
  box(0.165, 0.009, 0.09, manila, 0, 0.0045, 0); box(0.085, 0.0012, 0.12, new THREE.MeshStandardMaterial({ map: list, roughness: 0.9 }), -0.085, 0.0105, 0.035, 0.35);
  return g;
}
/** A mug of beer, two thirds down. */
function beer(): THREE.Object3D {
  const g = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: 0xdfe6e4, roughness: 0.08, transparent: true, opacity: 0.32, side: THREE.DoubleSide });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.13, 20, 1, true), glass); cup.position.y = 0.065; g.add(cup);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.012, 20), glass); base.position.y = 0.006; g.add(base);
  const ale = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.075, 20), new THREE.MeshStandardMaterial({ color: 0xc98a24, roughness: 0.25, emissive: 0x4a2a04, emissiveIntensity: 0.35 })); ale.position.y = 0.05; g.add(ale);
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.0365, 0.036, 0.008, 20), new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.95 })); foam.position.y = 0.09; g.add(foam);
  const ear = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 18, Math.PI), glass); ear.rotation.z = -Math.PI / 2; ear.position.set(0.038, 0.068, 0); g.add(ear); return g;
}
/** The stock count (m18): a clipboard with the ruled sheet, most of its rows struck through. Lies in local x/z, the clip at -z. */
function clipboard(): THREE.Object3D {
  const g = new THREE.Group(), board = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.004, 0.32), new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.75 })); g.add(board);
  const tex = canvasTex(420, 580, (x) => { x.fillStyle = '#efe8d2'; x.fillRect(0, 0, 420, 580); x.fillStyle = '#2a2a30'; x.font = 'bold 24px "Courier New", monospace'; x.fillText('COLD STORAGE  COUNT', 26, 44); x.strokeStyle = 'rgba(70,90,150,0.45)';
    x.font = 'italic 21px Georgia, serif'; ['Mink, full', 'Mink, stole', 'Persian lamb', 'Beaver', 'Fox', 'Muskrat', 'Sable', 'Seal', 'Raccoon', 'Broadtail', 'Nutria', 'Squirrel'].forEach((t, i) => { const y = 92 + i * 36; x.beginPath(); x.moveTo(20, y + 9); x.lineTo(400, y + 9); x.stroke(); x.fillStyle = '#23304e'; x.fillText(t, 26, y); x.fillText(String([140, 96, 118, 82, 74, 90, 22, 41, 60, 38, 77, 62][i]), 250, y); x.fillStyle = '#a02a20'; x.fillText(String([61, 40, 52, 38, 31, 44, 3, 17, 33, 12, 48, 33][i]), 330, y); });
    x.strokeStyle = '#a02a20'; x.lineWidth = 4; x.strokeRect(318, 536, 76, 34); x.font = 'bold 25px Georgia, serif'; x.fillText('412', 332, 562); x.fillStyle = '#23304e'; x.fillText('900', 246, 562); });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.205, 0.283), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.0026, 0.012); g.add(sheet);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.03), new THREE.MeshStandardMaterial({ color: 0x9a9a96, roughness: 0.35, metalness: 0.5 })); clip.position.set(0, 0.007, -0.145); g.add(clip);
  const hold = new THREE.Group(); g.rotation.x = 0.55; hold.add(g); return hold;
}
/** The club's Sunday pot (m06): a japanned steel cash box, lid back, banded singles and fives inside and a squared stack beside it. Opens toward +z. */
function cashBox(): THREE.Object3D {
  const g = new THREE.Group(), tin = new THREE.MeshStandardMaterial({ color: 0x2f3d34, roughness: 0.45, metalness: 0.5 }), band = new THREE.MeshStandardMaterial({ color: 0xb8a070, roughness: 0.9 });
  const tex = canvasTex(256, 108, (x) => { x.fillStyle = '#c9cdb0'; x.fillRect(0, 0, 256, 108); x.strokeStyle = '#56684c'; x.lineWidth = 5; x.strokeRect(9, 9, 238, 90); x.fillStyle = '#7f8f70'; x.beginPath(); x.ellipse(128, 54, 27, 35, 0, 0, 7); x.fill(); x.fillStyle = '#56684c'; x.font = 'bold 25px Georgia, serif'; for (const [a, b] of [[17, 33], [221, 33], [17, 93], [221, 93]]) x.fillText('5', a, b); });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), edge = new THREE.MeshStandardMaterial({ color: 0xb9bda2, roughness: 0.95 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  box(0.29, 0.006, 0.2, 0, 0.003, 0, tin); for (const s of [-1, 1]) { box(0.29, 0.085, 0.005, 0, 0.045, s * 0.0975, tin); box(0.005, 0.085, 0.2, s * 0.1425, 0.045, 0, tin); }
  const lid = box(0.29, 0.2, 0.012, 0, 0.18, -0.128, tin); lid.rotation.x = -0.3;
  const bills = (x: number, z: number, y: number, h: number, r: number, strap: boolean) => { const b = box(0.156, h, 0.066, x, y + h / 2, z, [edge, edge, face, edge, edge, edge]); b.rotation.y = r; if (strap) { const s = box(0.03, h + 0.001, 0.067, x, y + h / 2, z, band); s.rotation.y = r; } };
  bills(-0.05, -0.045, 0.006, 0.05, 0.02, true); bills(-0.05, 0.035, 0.006, 0.036, -0.03, true); bills(0.24, 0.05, 0, 0.018, 0.06, false); bills(0.25, -0.05, 0, 0.011, -0.12, false);
  return g;
}
/** An egg-salad sandwich on a lunch-counter plate (m12), half of it left: two toast triangles, the filling, a pickle spear. */
function sandwich(): THREE.Object3D {
  const g = new THREE.Group(), M = (color: number, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.075, 0.014, 32), M(0xece8dc, 0.25)); plate.position.y = 0.007; g.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.002, 6, 40), M(0x5c7a5a, 0.3)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0145; g.add(rim);
  const tri = new THREE.Shape(); tri.moveTo(-0.075, -0.035); tri.lineTo(0.075, -0.035); tri.lineTo(0, 0.045); tri.closePath();
  const slice = (h: number, y: number, m: THREE.Material, k = 1) => { const b = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: h, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), m); b.rotation.x = -Math.PI / 2; b.scale.set(k, k, 1); b.position.set(0.012, y, 0.008); g.add(b); };
  slice(0.011, 0.016, M(0xb98348)); slice(0.013, 0.03, M(0xe9d68a, 0.6), 1.05); slice(0.003, 0.045, M(0x7f9a4c, 0.7), 1.1); slice(0.011, 0.05, M(0xc08c50));
  const pickle = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.07, 4, 10), M(0x6f7f36, 0.35)); pickle.rotation.set(Math.PI / 2, 0, 0.5); pickle.position.set(-0.066, 0.021, 0.012); g.add(pickle);
  return g;
}
/** Calloway's accordion file (m12): red-brown fiber, three pockets fanned, a tied string. Lies in x/z, mouth toward -z. */
function accordionFile(): THREE.Object3D {
  const g = new THREE.Group(), fiber = new THREE.MeshStandardMaterial({ color: 0x7c4430, roughness: 0.9 }), paper = new THREE.MeshStandardMaterial({ color: 0xe6dfc8, roughness: 0.95 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
  for (let i = 0; i < 4; i++) box(0.31, 0.003, 0.235, 0, 0.0015 + i * 0.013, i * 0.004, fiber); for (let i = 0; i < 3; i++) box(0.285, 0.009, 0.22, 0.004 - i * 0.003, 0.008 + i * 0.013, -0.012 + i * 0.005, paper);
  box(0.005, 0.003, 0.24, 0, 0.043, 0.012, paper); return g;
}
/** The vault's ice (m15): `state` 300-pound blocks standing on the sidewalk, sawdust under them; cold vapor hangs over them (sprites). */
function iceBlocks(state?: string): THREE.Object3D {
  const g = new THREE.Group(), ice = new THREE.MeshStandardMaterial({ color: 0xbfd8e2, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.82, emissive: 0x0a1418 });
  const n = Number(state) || 5, at = [[0, 0.28, 0, 0.05], [0.62, 0.28, 0.05, -0.12], [0.3, 0.84, 0.02, 0.2], [-0.62, 0.28, 0.1, 0.3], [1.25, 0.28, -0.05, 0.1]];
  for (const [x, y, z, r] of at.slice(0, n)) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.55, 0.28), ice); b.position.set(x, y, z); b.rotation.y = r; g.add(b); }
  const soft = canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); const r = x.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,0.5)'); r.addColorStop(0.5, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); });
  const vapor = new THREE.MeshStandardMaterial({ map: soft, color: 0xdfe8ee, transparent: true, opacity: 0.3, depthWrite: false, roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) { // lit planes, not sprites: the headlamps make the vapor
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), vapor), x = -0.8 + (i * 0.79) % 2.4, z = -0.5 + (i * 0.37) % 1.0; m.position.set(x, 0.9 + (i % 3) * 0.28, z); m.rotation.y = i * 1.1; m.userData.fx = true;
    m.onBeforeRender = () => { const t = performance.now() / 1000 + i * 1.7; m.matrixWorld.elements[13] = m.parent!.matrixWorld.elements[13] + m.position.y + Math.sin(t * 0.5) * 0.14; }; g.add(m);
  }
  return g;
}
/** Rain round a parked car (m25): falling streaks in a box about the prop, none over the car's own footprint (the cabin stays
 *  dry; +z of the prop is its long axis). Two stacked copies slide down and wrap, so nothing is rebuilt. state = brightness. */
const RAIN = { half: 13, high: 7, n: 2600, speed: 8.5, car: [1.1, 3.1] };
function rain(state?: string): THREE.Object3D {
  const { half, high, n, speed, car } = RAIN, pos: number[] = [], idx: number[] = []; let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < n; i++) {
    const x = (rnd() * 2 - 1) * half, z = (rnd() * 2 - 1) * half, y = rnd() * high, l = 0.16 + rnd() * 0.22, w = 0.0022, a = rnd() * Math.PI; if (Math.abs(x) < car[0] && Math.abs(z) < car[1]) continue;
    const cx = Math.cos(a) * w, cz = Math.sin(a) * w, lean = 0.05 * l;
    for (const up of [0, high]) { const k = pos.length / 3; pos.push(x - cx, y + up, z - cz, x + cx, y + up, z + cz, x + cx + lean, y + up + l, z + cz, x - cx + lean, y + up + l, z - cz); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.7, 0.85).multiplyScalar(Number(state) || 0.12), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
  m.name = 'cine-rain'; m.frustumCulled = false; m.userData.fx = true;
  m.onBeforeRender = () => { m.matrixWorld.elements[13] = m.parent!.matrixWorld.elements[13] - ((performance.now() / 1000) * speed) % high; };
  const o = new THREE.Group(); o.add(m); return o;
}
/** The dark under a parked car (a static car has no contact shadow of its own): soft-edged, +z its long axis. */
function contact(): THREE.Object3D {
  const tex = canvasTex(128, 256, (x) => { x.clearRect(0, 0, 128, 256); x.filter = 'blur(11px)'; x.fillStyle = '#000'; x.fillRect(22, 24, 84, 208); x.fillRect(26, 30, 76, 196); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 6.3), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.userData.fx = true;
  const g = new THREE.Group(); g.add(m); return g;
}
/** A nursery palm in a clay pot (M10's sidewalk): twelve arching fronds of narrow leaflets, one mesh; state = its height in meters, and after a comma how wide it spreads (1 = a room's worth; tied up for the street 0.5). */
let frond: THREE.BufferGeometry | null = null;
function palmCrown(): THREE.BufferGeometry {
  if (frond) return frond; const P: number[] = [], C: number[] = [], I: number[] = []; let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const strip = (pts: THREE.Vector3[], side: THREE.Vector3, w: number[], c: number[]) => { const o = P.length / 3; pts.forEach((q, i) => { for (const k of [-1, 1]) { P.push(q.x + side.x * w[i] * k, q.y + side.y * w[i] * k, q.z + side.z * w[i] * k); C.push(...c); } if (i) { const b = o + i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); } }); };
  for (let f = 0; f < 12; f++) {
    const a = f * 2.4 + rnd() * 0.3, out = 0.3 + 0.36 * ((f * 5) % 12) / 12, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), across = new THREE.Vector3(-dir.z, 0, dir.x);
    const top = 0.72 + rnd() * 0.24, at = (u: number) => new THREE.Vector3(dir.x * out * u * u * 1.25, top * (1.42 * u - 0.5 * u * u * u) , dir.z * out * u * u * 1.25), rib = Array.from({ length: 9 }, (_, i) => at(i / 8));
    strip(rib, across, rib.map((_, i) => 0.008 * (1 - i / 10)), [0.13, 0.17, 0.07]);
    for (let i = 0; i < 15; i++) for (const k of [-1, 1]) { // leaflets, longest in the middle, drooping at the tip
      const u = 0.3 + (i / 15) * 0.7, q = at(u), fwd = at(Math.min(1, u + 0.02)).sub(at(u - 0.02)).normalize(), L = 0.2 * Math.sin(0.5 + u * 2.2) + 0.05, d = across.clone().multiplyScalar(k).addScaledVector(fwd, 0.75).normalize(), g = 0.75 + rnd() * 0.5;
      strip([q, q.clone().addScaledVector(d, L * 0.5).add(new THREE.Vector3(0, 0.012, 0)), q.clone().addScaledVector(d, L).add(new THREE.Vector3(0, -0.05 - rnd() * 0.03, 0))], fwd, [0.005, 0.011, 0.001], [0.05 * g, 0.1 * g, 0.036 * g]);
    }
  }
  frond = new THREE.BufferGeometry(); frond.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); frond.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); frond.setIndex(I); frond.computeVertexNormals(); return frond;
}
function palm(state?: string): THREE.Object3D {
  const g = new THREE.Group(), [h, wide] = [parseFloat(state ?? '') || 1.7, Number(state?.split(',')[1]) || 1], clay = new THREE.MeshStandardMaterial({ color: 0x8a4a30, roughness: 0.9 }), pot = 0.2 + h * 0.07;
  const lathe = new THREE.LatheGeometry([[0.001, 0.01], [0.13, 0], [0.18, pot - 0.06], [0.2, pot - 0.06], [0.205, pot], [0.18, pot], [0.17, pot - 0.03], [0.001, pot - 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 20); g.add(new THREE.Mesh(lathe, clay));
  const crown = new THREE.Mesh(palmCrown(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })); crown.position.y = pot - 0.03; crown.scale.set((h - pot) * wide, h - pot, (h - pot) * wide); crown.rotation.y = h * 37; g.add(crown); return g;
}
/** A galvanized bucket of gladiolus stems, buds up the stalk; state = the flower's color. */
function flowerBucket(state?: string): THREE.Object3D {
  const g = new THREE.Group(), tin = new THREE.MeshStandardMaterial({ color: 0x9aa0a2, roughness: 0.42, metalness: 0.85, side: THREE.DoubleSide }), stem = new THREE.MeshStandardMaterial({ color: 0x35522a, roughness: 0.7 }), petal = new THREE.MeshStandardMaterial({ color: state || '#c8506a', roughness: 0.65, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.005], [0.12, 0], [0.155, 0.31], [0.163, 0.315], [0.155, 0.325]].map(([x, y]) => new THREE.Vector2(x, y)), 20), tin));
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.145, 20), new THREE.MeshStandardMaterial({ color: 0x10160f, roughness: 0.05 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.25; g.add(water);
  const n = 16, buds = 9, cane = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.005, 0.85, 5).translate(0, 0.425, 0), stem, n), bloom = new THREE.InstancedMesh(new THREE.ConeGeometry(0.028, 0.055, 6, 1, true).rotateX(Math.PI).translate(0, 0.0275, 0), petal, n * buds), o = new THREE.Object3D(), tip = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.028 * Math.sqrt(i), lean = 0.05 + r * 1.5; o.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); o.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean); o.scale.setScalar(1); o.updateMatrix(); cane.setMatrixAt(i, o.matrix); const M = o.matrix.clone(), q = new THREE.Object3D();
    for (let b = 0; b < buds; b++) { tip.set(0, 0.46 + b * 0.044, 0).applyMatrix4(M); q.position.copy(tip); q.rotation.set(0, 0, 0); q.rotateY(b * 2.6 + i); q.rotateX(0.9); q.scale.setScalar(1.15 - b * 0.085); q.updateMatrix(); bloom.setMatrixAt(i * buds + b, q.matrix); } }
  g.add(cane, bloom); return g;
}
/** A garden hose left across the sidewalk, from the shop to a loose coil at the origin; +z is the way it comes from. */
function hose(): THREE.Object3D {
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 5, r = 0.2 + 0.025 * Math.sin(i * 1.9); pts.push(new THREE.Vector3(Math.cos(a) * r, 0.012 + 0.006 * i / 10, Math.sin(a) * r)); }
  for (const [x, z] of [[0.05, 0.6], [0.32, 1.1], [0.12, 1.7], [-0.1, 2.3], [0, 3.0]]) pts.push(new THREE.Vector3(x, 0.012, z));
  return new THREE.Group().add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.011, 7), new THREE.MeshStandardMaterial({ color: 0x24452c, roughness: 0.45 })));
}
/** Hosed sidewalk: the stone darker and shining, with a ragged edge; state = its width in meters. */
function wetPatch(state?: string): THREE.Object3D {
  const w = Number(state) || 3, map = canvasTex(256, 256, (x) => { x.clearRect(0, 0, 256, 256); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 78, R = 14 + r() * 24, X = 128 + Math.cos(a) * d, Y = 128 + Math.sin(a) * d, gr = x.createRadialGradient(X, Y, R * 0.6, X, Y, R); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(X - R, Y - R, R * 2, R * 2); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.7), new THREE.MeshStandardMaterial({ map, color: 0x0c0d0f, transparent: true, opacity: 0.62, roughness: 0.06, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.userData.fx = true; return new THREE.Group().add(m);
}
const BUILD: Record<string, (state?: string) => THREE.Object3D> = { 'prop:ghost_light': ghostLight, 'prop:ledger': ledger, 'prop:hollis_radio': radio, 'prop:radio': radio, 'furniture:folding_chair': foldingChair, 'prop:film_strip': filmStrip, 'prop:film_reel': filmReel, 'light:key': keyLight, 'prop:postcards': postcards, 'prop:business_card': businessCard, 'prop:medal': medal, 'prop:photograph': photograph, 'prop:pay_envelope': payEnvelope, 'prop:beer': beer, 'prop:clipboard': clipboard, 'fx:rain': rain, 'fx:contact': contact, 'prop:cash_box': cashBox, 'prop:sandwich': sandwich, 'prop:accordion_file': accordionFile, 'prop:ice_blocks': iceBlocks, 'prop:palm': palm, 'prop:flower_bucket': flowerBucket, 'prop:hose': hose, 'fx:wet': wetPatch };

/** Split a scene's props: the ones built here, and the rest (for the engine). */
export function ownProps(list: CutsceneProp[]): { mine: CutsceneProp[]; engine: CutsceneProp[] } {
  return { mine: list.filter((p) => BUILD[p.kind]), engine: list.filter((p) => !BUILD[p.kind]) };
}

/** Show the props that belong to a shot (CutsceneProp.shots), hide the ones that don't. */
export function showPropsFor(root: THREE.Object3D, shotId: string) {
  for (const o of root.children) { const s = o.userData.shots as string[] | undefined; if (s) o.visible = s.includes(shotId); }
}

/** Props that hang on somebody follow him (after the cast has taken its pose of this frame, before the camera). */
export function followProps(root: THREE.Object3D, joint: (actor: string, joint: string) => readonly number[] | null | undefined) {
  for (const o of root.children) { const f = o.userData.on as CutsceneProp['on']; if (!f || !o.visible) continue; const j = joint(f.actor, f.joint); if (j) o.position.set(j[0] + f.by[0], j[1] + f.by[1], j[2] + f.by[2]); }
}

/** Place the props this module builds; y is required (they sit on desks, not the ground). Returns the group to remove. */
export function placeProps(list: CutsceneProp[], groundY: (x: number, z: number) => number = () => 0): THREE.Group {
  const root = new THREE.Group(); root.name = 'cine-props';
  for (const p of list) {
    const o = BUILD[p.kind]?.(p.state); if (!o) continue;
    o.position.set(p.at.x, p.at.y ?? groundY(p.at.x, p.at.z), p.at.z); o.rotation.y = p.heading ?? 0;
    if (p.on) o.userData.on = p.on;
    if (p.shots) { o.userData.shots = p.shots; o.visible = false; }
    o.traverse((m) => { if (!(m as THREE.Mesh).isMesh || m.userData.fx) return; (m as THREE.Mesh).castShadow = true; (m as THREE.Mesh).receiveShadow = true; });
    root.add(o);
  }
  return root;
}
