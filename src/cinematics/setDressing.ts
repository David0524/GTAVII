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
const BUILD: Record<string, (state?: string) => THREE.Object3D> = { 'prop:ghost_light': ghostLight, 'prop:ledger': ledger, 'prop:hollis_radio': radio, 'prop:radio': radio, 'furniture:folding_chair': foldingChair, 'prop:film_strip': filmStrip, 'prop:film_reel': filmReel, 'light:key': keyLight };

/** Split a scene's props: the ones built here, and the rest (for the engine). */
export function ownProps(list: CutsceneProp[]): { mine: CutsceneProp[]; engine: CutsceneProp[] } {
  return { mine: list.filter((p) => BUILD[p.kind]), engine: list.filter((p) => !BUILD[p.kind]) };
}

/** Show the props that belong to a shot (CutsceneProp.shots), hide the ones that don't. */
export function showPropsFor(root: THREE.Object3D, shotId: string) {
  for (const o of root.children) { const s = o.userData.shots as string[] | undefined; if (s) o.visible = s.includes(shotId); }
}

/** Place the props this module builds; y is required (they sit on desks, not the ground). Returns the group to remove. */
export function placeProps(list: CutsceneProp[], groundY: (x: number, z: number) => number = () => 0): THREE.Group {
  const root = new THREE.Group(); root.name = 'cine-props';
  for (const p of list) {
    const o = BUILD[p.kind]?.(p.state); if (!o) continue;
    o.position.set(p.at.x, p.at.y ?? groundY(p.at.x, p.at.z), p.at.z); o.rotation.y = p.heading ?? 0;
    if (p.shots) { o.userData.shots = p.shots; o.visible = false; }
    o.traverse((m) => { if (!(m as THREE.Mesh).isMesh) return; (m as THREE.Mesh).castShadow = true; (m as THREE.Mesh).receiveShadow = true; });
    root.add(o);
  }
  return root;
}
