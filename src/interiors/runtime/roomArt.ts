/**
 * The owner's own pictures on the walls (art/interiors: notices, menus, memos, WANTED sheets, calendars, station signs). They hang in the
 * art slots that carry their id. Each place has one or two compressed sheets (tools/interiors/roomArt.ts: 1024 on High, 512 on Low)
 * that load once a room using them is standing, and go again with the last such room. The drawn text card (artCards.ts) is
 * only the fallback, for a sheet that could not be loaded.
 *
 * The picture is flat and neutral; what the room does to it comes from here and from the card material: the lamps on it, paper that lifts at
 * its loose corners, a reflection on framed glass, light from inside a lit sign (vertex color b: above 0 glows, below 0 is behind glass).
 */
import * as THREE from 'three/webgpu';
import { createCardMaterial } from './material';
import PICS from '../roomArt.json';

export interface Pic { page: string; uv: number[]; aspect: number; glow?: number; glass?: number; curl?: number }
const pics = PICS as unknown as Record<string, Pic>;
/** the plates the game letters itself (artCards.slatCardTexture draws on them) */
export const BLANK_PLATES = ['int.gc.gate_plate_blank', 'int.gc.slat_blank', 'int.gc.slat_time_blank', 'int.gc.slat_track_blank'];
/** slots whose copy changes with the date: the picture shows one of the texts, the others stay drawn */
const SAYS: Record<string, RegExp> = { 'int.gc.oyster_closed': /^CLOSED/, 'int.gc.sign_oyster_room': /./ };

/** The picture for a slot, or null: a slot with other words of its own keeps its drawn card. */
export function picOf(a: { art?: string; text?: string }): Pic | null {
  const p = a.art ? pics[a.art] : undefined; if (!p) return null;
  return !a.text || SAYS[a.art!]?.test(a.text) ? p : null;
}

type Loader = (base: string) => Promise<THREE.Texture>;
interface Sheet { refs: number; tex: THREE.Texture | null; ready: Promise<THREE.MeshBasicNodeMaterial>; slot: Slot | null }
interface Slot { mat: THREE.MeshBasicNodeMaterial; busy: boolean }
const sheets = new Map<string, Sheet>(), slots: Slot[] = [];
let blank: THREE.Texture | null = null;
function newSlot(): Slot {
  if (!blank) { blank = new THREE.DataTexture(new Uint8Array([120, 112, 98, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.name = 'interiors.roomArt.none'; blank.needsUpdate = true; }
  const s = { mat: createCardMaterial(blank), busy: false }; slots.push(s); return s;
}
/** the materials a place's sheets are shown with, made at the warm-up; a sheet only swaps the texture, so walking in builds nothing */
export function roomArtMaterials(n = 2): THREE.MeshBasicNodeMaterial[] { while (slots.length < n) newSlot(); return slots.map((s) => s.mat); }
const setMap = (m: THREE.MeshBasicNodeMaterial, t: THREE.Texture) => { (m.userData.cardMap as { value: THREE.Texture }).value = t; };

/** A sheet for a room (counted): resolves with its material, rejects when no tier of it could be loaded. */
export function acquireSheet(page: string, load: Loader): Promise<THREE.MeshBasicNodeMaterial> {
  let s = sheets.get(page);
  if (!s) {
    const n: Sheet = s = { refs: 0, tex: null, slot: null, ready: null as never }; sheets.set(page, n);
    n.ready = load(`textures/interiors/art/${page}`).then((t) => {
      if (sheets.get(page) !== n) { t.dispose(); throw new Error('left before it arrived'); }
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.name = `interiors.roomArt.${page}`; n.tex = t;
      n.slot = slots.find((q) => !q.busy) ?? newSlot(); n.slot.busy = true; setMap(n.slot.mat, t); return n.slot.mat;
    });
  }
  s.refs++; return s.ready;
}
export function releaseSheet(page: string) {
  const s = sheets.get(page); if (!s || --s.refs > 0) return;
  sheets.delete(page); if (s.slot) { setMap(s.slot.mat, blank!); s.slot.busy = false; } s.tex?.dispose();
}

type Out = { pos: number[]; uv: number[]; nrm: number[]; col: number[] };
type Slotted = { x: number; y: number; z: number; w: number; h: number; nx: number; nz: number; ny?: number; yaw?: number; shade?: number; sky?: number };
/** The picture in its slot: its own proportions, as large as the slot allows, centered; loose paper lifts at the lower corners. */
export function picVerts(a: Slotted, p: Pic, out: Out, fine: boolean) {
  const w = Math.min(a.w, a.h * p.aspect), h = w / p.aspect, [u0, v0, u1, v1] = p.uv, sh = a.shade ?? 1, sky = a.sky ?? 0, b = p.glow ?? -(p.glass ?? 0);
  // right, up and out of the card in the unit's frame
  let R: number[], U: number[], N: number[];
  if (a.ny) { const c = Math.cos(a.yaw ?? 0), s = Math.sin(a.yaw ?? 0); R = [c, 0, -s]; U = [-s, 0, -c]; N = [0, 1, 0]; } else { R = [a.nz, 0, -a.nx]; U = [0, 1, 0]; N = [a.nx, 0, a.nz]; }
  const curl = fine && !a.ny ? p.curl ?? 0 : 0, nx = curl ? 6 : 1, ny = curl ? 6 : 1, k = Math.min(w, h) * 0.055 * curl;
  const lift = (s: number, t: number) => { if (!curl) return 0; const side = Math.max(0, Math.abs(2 * s - 1) - 0.3) / 0.7; return k * ((s < 0.5 ? 1 : 0.6) * side * side * t * t * t + 0.12 * Math.sin(Math.PI * t)); };
  const at = (s: number, t: number) => { const o = (a.ny ? 0.004 : 0.006) + lift(s, t), x = (s - 0.5) * w, y = (0.5 - t) * h; return [0, 1, 2].map((i) => [a.x, a.y, a.z][i] + R[i] * x + U[i] * y + N[i] * o); };
  const put = (s: number, t: number) => {
    const e = 0.02, dx = curl ? (lift(s + e, t) - lift(s - e, t)) / (2 * e * w) : 0, dy = curl ? (lift(s, t + e) - lift(s, t - e)) / (2 * e * h) : 0;   // dy > 0: the lower part stands off the wall, its face tips up to the lamps
    const n = [0, 1, 2].map((i) => N[i] - R[i] * dx + U[i] * dy), l = Math.hypot(n[0], n[1], n[2]);
    out.pos.push(...at(s, t)); out.nrm.push(n[0] / l, n[1] / l, n[2] / l); out.uv.push(u0 + (u1 - u0) * s, v1 + (v0 - v1) * t);
    out.col.push(sh * (1 + Math.max(-0.3, Math.min(0.22, dy * 0.55 - Math.abs(dx) * 0.35))), sky, b);
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const s0 = i / nx, s1 = (i + 1) / nx, t0 = j / ny, t1 = (j + 1) / ny; for (const [s, t] of [[s0, t1], [s1, t1], [s1, t0], [s0, t1], [s1, t0], [s0, t0]]) put(s, t); }
}
