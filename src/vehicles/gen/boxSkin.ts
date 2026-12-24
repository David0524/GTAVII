/**
 * The build and the wear of a commercial body, painted once: sheet seams with their rivets, aluminium rails, rain
 * streaks, road film, scrapes and shallow dents. A see-through layer over the paint. Near trucks carry it on their side
 * decals (under it, the lettering); moving traffic reads the same picture from one shared atlas, so a truck keeps its
 * seams and dirt as it comes closer. Baked lines, not geometry: they mip away cleanly instead of shimmering.
 */
import * as THREE from 'three/webgpu';
import type { ModelSpec } from './spec';
import { sMid } from './spec';

type G = CanvasRenderingContext2D;
type R = () => number;
const TAU = Math.PI * 2;
export const seeded = (s: number): R => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** A skinned face in the car's own space: along z (or x at the rear) and up, in meters. */
export interface SkinPanel { z0: number; z1: number; y0: number; y1: number; hw0: number; hw1: number; region: 'box' | 'van' }
/** The side panel a truck's skin covers: a box body's whole side, or a van's side above the belt, behind the cab door. */
export function skinPanel(m: ModelSpec): SkinPanel | null {
  const mid = sMid(m), c = m.cargo?.[0];
  if (m.cls === 'boxtruck' && c?.kind === 'box') return { z0: c.s0 - mid, z1: c.s1 - mid, y0: c.y0, y1: c.y1, hw0: c.hw, hw1: c.hw, region: 'box' };
  if (m.cls === 'stepvan') return { z0: 2.04 - mid, z1: 6.24 - mid, y0: 1.29, y1: 2.62, hw0: 1.115, hw1: 1.085, region: 'van' };
  if (m.cls === 'van') return { z0: 1.8 - mid, z1: 4.74 - mid, y0: 1.05, y1: 1.89, hw0: 0.969, hw1: 0.928, region: 'van' };
  return null;
}
/** Ways the one painted skin is laid on a truck: started at another sheet, and mirrored, so no two in a row wear the same marks. */
export const SKIN_LAYS = 10;
export const skinLay = (seed: number) => (Math.imul(seed | 0, 0x9e3779b1) >>> 8) % SKIN_LAYS;
/** paintSide as truck `lay` wears it (0: as painted). LOD0's canvas; traffic.ts does the same to its atlas coordinate. */
export function paintSideLay(g: G, L: number, H: number, kind: 'box' | 'van', r: () => R, lay: number) {
  const off = (lay % 5) / 5 * L;
  for (const x of off ? [-off, L - off] : [0]) {
    g.save(); if (lay >= 5) { g.translate(L, 0); g.scale(-1, 1); }
    g.beginPath(); g.rect(Math.max(0, x), 0, Math.min(L, x + L) - Math.max(0, x), H); g.clip();
    g.translate(x, 0); paintSide(g, L, H, kind, r()); g.restore();
  }
}
/** Where the lettering sits on the skin: fractions of its width and height, measured from the top left. */
export const LETTER = {
  box: { x: 0.1, y: 0.22, w: 0.8, h: 0.478 },
  van: { x: 0.12, y: 0.14, w: 0.76, h: 0.66 },
} as const;
/** The box truck's mid rub rail above its floor (body.ts boxRubRail). */
const RUB = 0.655;

function rivet(g: G, x: number, y: number) {
  g.fillStyle = 'rgba(30,28,25,0.5)'; g.beginPath(); g.arc(x + 0.002, y + 0.004, 0.0085, 0, TAU); g.fill();
  g.fillStyle = 'rgba(225,226,220,0.6)'; g.beginPath(); g.arc(x - 0.001, y - 0.002, 0.0055, 0, TAU); g.fill();
}
function rail(g: G, L: number, y: number, h: number, r: R) {
  const f = g.createLinearGradient(0, y, 0, y + h);
  f.addColorStop(0, '#d6d8d2'); f.addColorStop(0.3, '#b4b6b0'); f.addColorStop(0.8, '#8a8b86'); f.addColorStop(1, '#55544f');
  g.fillStyle = f; g.fillRect(0, y, L, h);
  g.fillStyle = 'rgba(25,22,18,0.45)'; g.fillRect(0, y + h, L, 0.018); // its shadow on the sheet below
  for (let x = 0.08; x < L; x += 0.2) rivet(g, x, y + h / 2);
  for (let k = 0; k < L * 5; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,52,42' : '225,225,218'},${0.15 + r() * 0.3})`; g.fillRect(r() * L, y + r() * h, 0.03 + r() * 0.25, 0.006); } // rubbed by docks
}
/** Paints a side panel of L x H meters, y down, under a transform that maps meters to pixels. */
export function paintSide(g: G, L: number, H: number, kind: 'box' | 'van', r: R) {
  const fade = (x: number, y: number, w: number, h: number, rgb: string, a0: number, a1: number) => { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, `rgba(${rgb},${a0})`); f.addColorStop(1, `rgba(${rgb},${a1})`); g.fillStyle = f; g.fillRect(x, y, w, h); };
  g.fillStyle = `rgba(92,82,66,${kind === 'box' ? 0.15 : 0.04})`; g.fillRect(0, 0, L, H); // years of road film
  const step = kind === 'box' ? L / 5 : L / 4;
  // sheets: no two the same tone; one was replaced
  const swap = Math.floor(r() * (L / step - 0.01));
  for (let k = 0; k * step < L - 0.01; k++) {
    g.fillStyle = k === swap ? `rgba(150,152,150,${kind === 'box' ? 0.22 : 0.07})` : r() < 0.5 ? `rgba(40,36,30,${r() * 0.08})` : `rgba(240,240,232,${r() * 0.1})`;
    g.fillRect(k * step, 0, step, H);
  }
  // shallow dents: a lit lip over a shaded hollow
  for (let k = 0; k < (kind === 'box' ? 9 : 5); k++) {
    const x = r() * L, y = H * (0.35 + r() * 0.6), a = 0.05 + r() * 0.16, b = a * (0.5 + r() * 0.6);
    for (const [dy, c, o] of [[-b * 0.35, '20,18,16', 0.3], [b * 0.45, '248,248,240', kind === 'box' ? 0.26 : 0.1]] as const) {
      g.save(); g.translate(x, y + dy); g.scale(a, b);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, `rgba(${c},${o})`); f.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore();
    }
  }
  // seams: a lapped joint, dark with a lit edge, two rows of rivets; between them one row on the hidden post
  for (let x = 0; x <= L + 0.01; x += step) {
    g.fillStyle = 'rgba(24,22,19,0.62)'; g.fillRect(x - 0.006, 0, 0.012, H);
    g.fillStyle = 'rgba(245,245,238,0.4)'; g.fillRect(x + 0.006, 0, 0.008, H);
    for (let y = 0.05; y < H; y += 0.075) { rivet(g, x - 0.035, y); rivet(g, x + 0.04, y); }
    if (x + step / 2 < L) for (let y = 0.05; y < H; y += 0.15) rivet(g, x + step / 2, y);
  }
  // rain: streaks from the roof rail, longest and darkest under the seams
  const n = Math.round(L * 26);
  for (let k = 0; k < n; k++) {
    const seam = r() < 0.3, x = seam ? Math.round(r() * (L / step)) * step + (r() - 0.5) * 0.09 : r() * L;
    fade(x, 0, 0.005 + r() * r() * 0.035, H * (0.12 + r() * (seam ? 0.85 : 0.5)), r() < 0.25 ? '96,58,30' : '48,42,34', 0.18 + r() * 0.34, 0);
  }
  fade(0, 0, L, 0.16, '45,40,33', 0.42, 0);
  if (kind === 'box') { rail(g, L, 0, 0.1, r); rail(g, L, H - RUB - 0.035, 0.07, r); rail(g, L, H - 0.14, 0.14, r); }
  else { fade(0, H - 0.05, L, 0.05, '30,27,23', 0, 0.4); }
  const low = kind === 'box' ? 0.75 : 0.35;
  fade(0, H - low, L, low, '78,66,50', 0, 0.58); // spray off the wheels
  // rust where the sheet meets its bottom rail, weeping down
  for (let k = 0; k < 26; k++) {
    const x = r() < 0.6 ? Math.round(r() * (L / step)) * step + (r() - 0.5) * 0.14 : r() * L, w = 0.02 + r() * r() * 0.16, y = H - (kind === 'box' ? 0.15 : 0.03);
    fade(x, y - 0.02 - r() * 0.09, w, 0.12, '96,50,26', 0, 0.3 + r() * 0.4); // eaten up from the joint, not spots
  }
  // scrapes along the side at bumper and mirror height
  for (let k = 0; k < (kind === 'box' ? 14 : 7); k++) {
    const y = H * (0.45 + r() * 0.5), x = r() * L, w = 0.15 + r() * r() * 1.4;
    g.strokeStyle = r() < 0.45 ? `rgba(50,44,38,${0.25 + r() * 0.4})` : `rgba(214,214,206,${0.25 + r() * 0.4})`; g.lineWidth = 0.004 + r() * 0.007;
    for (let j = 0; j < 1 + r() * 3; j++) { g.beginPath(); g.moveTo(x + r() * 0.05, y + j * 0.018); g.lineTo(x + w * (0.6 + r() * 0.4), y + j * 0.018 + (r() - 0.5) * 0.03); g.stroke(); }
  }
}

/** Atlas areas in pixels of a 1024 square, y down. */
const AREA = { box: { x: 4, y: 4, w: 1016, h: 426 }, van: { x: 440, y: 440, w: 580, h: 166 }, door: { x: 4, y: 440, w: 424, h: 424 } } as const;
let atlas: THREE.CanvasTexture | null = null;
/** The skins moving traffic shares: a box side, a van side and the roll-up rear. `door` draws the door at 512 x 512. */
export function skinAtlas(half: boolean, door: (g: G) => void): THREE.Texture {
  if (atlas) return atlas;
  if (typeof document === 'undefined') { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return (atlas = t as unknown as THREE.CanvasTexture); }
  const S = half ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; g.scale(S / 1024, S / 1024);
  for (const [k, L, H] of [['box', 5.8, 2.43], ['van', 4.64, 1.33]] as const) {
    const a = AREA[k]; g.save(); g.beginPath(); g.rect(a.x - 4, a.y - 4, a.w + 8, a.h + 8); g.clip(); g.translate(a.x, a.y); g.scale(a.w / L, a.h / H); paintSide(g, L, H, k, seeded(k === 'box' ? 41 : 97)); g.restore();
  }
  const d = AREA.door; g.fillStyle = '#4b4a46'; g.fillRect(d.x - 4, d.y - 4, d.w + 8, d.h + 8); // posts and header
  g.save(); g.translate(d.x + d.w * 0.035, d.y + d.h * 0.062); g.scale((d.w * 0.93) / 512, (d.h * 0.92) / 512); door(g); g.restore();
  g.fillStyle = '#a3261d'; for (const x of [0.02, 0.42, 0.485, 0.55, 0.94]) g.fillRect(d.x + d.w * x, d.y + d.h * 0.012, d.w * 0.04, d.h * 0.02); // marker lamps, unlit
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = half ? 2 : 8;
  return atlas;
}
/** The van lettering's place in the atlas, uv with v up: x, y of its lower left corner, width, height. */
export const VAN_LETTER_UV = (() => { const a = AREA.van, l = LETTER.van; return [(a.x + l.x * a.w) / 1024, 1 - (a.y + (l.y + l.h) * a.h) / 1024, (l.w * a.w) / 1024, (l.h * a.h) / 1024] as const; })();

/** The box side's place in the atlas, as VAN_UV. */
export const BOX_UV = (() => { const a = AREA.box; return [a.x / 1024, 1 - (a.y + a.h) / 1024, (a.x + a.w) / 1024, 1 - a.y / 1024] as const; })();
/** Added to the atlas u of a van's side: its triangles run past the panel, so the shader trims them to VAN_UV. */
export const VAN_U = 2;
/** The van panel's place in the atlas, uv with v up: lower left and upper right corners. */
export const VAN_UV = (() => { const a = AREA.van; return [a.x / 1024, 1 - (a.y + a.h) / 1024, (a.x + a.w) / 1024, 1 - a.y / 1024] as const; })();
/**
 * Atlas uv per vertex of an unindexed mesh, set a triangle at a time by the way it faces and where its middle lies:
 * (-1, -1) where no skin lies. `on(i)` limits it to the painted sheet (glass and lamps in the same mesh stay clean).
 */
export function skinUV(geo: THREE.BufferGeometry, m: ModelSpec | undefined, on: (i: number) => boolean): Float32Array {
  const pos = geo.getAttribute('position'), nrm = geo.getAttribute('normal'), uv = new Float32Array(pos.count * 2).fill(-1);
  const p = m && skinPanel(m);
  if (!p) return uv;
  const van = p.region === 'van';
  for (let t = 0; t + 2 < pos.count; t += 3) {
    if (!on(t) || !on(t + 1) || !on(t + 2)) continue;
    const mean = (f: (i: number) => number) => (f(t) + f(t + 1) + f(t + 2)) / 3;
    const x = mean((i) => pos.getX(i)), y = mean((i) => pos.getY(i)), z = mean((i) => pos.getZ(i)), nx = mean((i) => nrm.getX(i)), nz = mean((i) => nrm.getZ(i));
    if (y < p.y0 || y > p.y1) continue;
    const side = nx * Math.sign(x) > 0.7 && Math.abs(x) > p.hw1 - 0.12 && z > p.z0 && z < p.z1, rear = !van && nz > 0.7 && z > p.z1 - 0.05;
    if (!side && !rear) continue;
    const a = side ? AREA[p.region] : AREA.door;
    for (let i = t; i < t + 3; i++) {
      const f = (pos.getZ(i) - p.z0) / (p.z1 - p.z0), v = (p.y1 - pos.getY(i)) / (p.y1 - p.y0);
      let u = side ? (x > 0 ? 1 - f : f) : 0.5 + pos.getX(i) / (2 * p.hw0);
      if (!van) u = Math.min(1, Math.max(0, u));
      uv[i * 2] = (a.x + u * a.w) / 1024 + (van ? VAN_U : 0); uv[i * 2 + 1] = 1 - (a.y + (van ? v : Math.min(1, Math.max(0, v))) * a.h) / 1024;
    }
  }
  return uv;
}
