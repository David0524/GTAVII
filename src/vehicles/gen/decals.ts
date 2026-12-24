import { LETTER, paintSideLay, skinLay, seeded } from './boxSkin';
import * as THREE from 'three/webgpu';
import type { DecalAnchor } from './body';
import { rng } from './builder';
import { sharedDecalMaterial, bindTex, bindNum } from './objTex';
import { busInteriorMaterial, BUS_CABIN } from './busInterior';
import { brandName, brandLivery, FLEET_LIVERIES, TANKER_LIVERIES } from '../brands';
export { fleetLiveryIndex } from '../brands';

/**
 * Period lettering painted on as canvas textures. All text is generic or invented: no real
 * fleet, operator, department or route names. Fonts are the project's OFL period faces.
 */
const BASE = import.meta.env?.BASE_URL ?? '/'; // ?. : headless tests (tsx) have no import.meta.env
let fontsReady: Promise<void> | null = null;
export function loadDecalFonts(): Promise<void> {
  if (!fontsReady) {
    // the project's type direction A faces (public/fonts; the earlier League Gothic / Courier Prime / Archivo
    // files were removed with it, so decals use the same families as the UI)
    const faces = [
      new FontFace('T74 Heros Cn', `url(${BASE}fonts/T74HerosCn-700.woff2)`, { weight: '700' }),
      new FontFace('T74 Cursor', `url(${BASE}fonts/T74Cursor-400.woff2)`),
      new FontFace('Libre Franklin', `url(${BASE}fonts/LibreFranklin-500-900.woff2)`, { weight: '500 900' }),
    ];
    fontsReady = Promise.all(faces.map((f) => f.load().then((ff) => { document.fonts.add(ff); }).catch(() => undefined))).then(() => undefined);
  }
  return fontsReady;
}

const GOTHIC = '"T74 Heros Cn", "Arial Narrow", Impact, sans-serif';
const MONO = '"T74 Cursor", "Courier New", monospace';
const GROT = '"Libre Franklin", Helvetica, Arial, sans-serif';

/** A coach's line: the number on the card behind the windshield, and where the roll signs (front and curb side) say it goes. */
const ROUTES: [number: string, over: string, sign: string][] = [
  ['34', 'CROSSTOWN', '34  CROSSTOWN'], ['42', 'CROSSTOWN', '42  CROSSTOWN'], ['23', 'CROSSTOWN', '23  CROSSTOWN'],
  ['6', 'UPTOWN', '6  AVENUE  UPTOWN'], ['7', 'DOWNTOWN', '7  AVENUE  DOWNTOWN'],
];
/** One line per bus: every sign on it asks here. */
export const busRoute = (seed: number) => ROUTES[Math.floor(rng(seed * 7919 + 8)() * ROUTES.length)];

/** Backlit signs (a coach's roll sign and route card) by day: lit, not as bright as with the lamps on. */
const DAY_LIT = 0.6;
/** A coach's cabin cards (riders, the cockpit) at night: tube-lit, so the windows read as a lit band from 20 m. */
const CABIN_LIT = 1.0;
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/**
 * A coach's seated riders on `g` (2048×256): green vinyl seat backs and riders shaded from above. `k` darkens the
 * row (the far row across the aisle). Drawn on the flat cabin card (Low, Medium) and on the parallax interior's
 * transparent row layers (High, Ultra; busInterior.ts).
 */
function paintRiders(g: CanvasRenderingContext2D, r: () => number, k = 1) {
  const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const seats = 12;
  for (let k = 0; k < seats; k++) {
    const x = (k + 0.5) * (2048 / seats);
    const sg = g.createLinearGradient(0, 168, 0, 256); sg.addColorStop(0, '#6e8458'); sg.addColorStop(0.25, '#4b5a3e'); sg.addColorStop(1, '#303a28');
    g.fillStyle = sg; g.beginPath(); g.roundRect(x - 62, 168, 124, 88, 18); g.fill(); // seat back (green vinyl), lit along its top
    if (r() < 0.6) {
      const tone = ['#3b2a20', '#5a4030', '#7a5a42', '#9a7658', '#b89478', '#c8a088'][Math.floor(r() * 6)];
      const coat = ['#2b2b30', '#4a3a2c', '#6b5e50', '#30384a', '#8a6a3a', '#7a2a24', '#a8884a', '#3e5a6a', '#9a9488', '#5a3a5a'][Math.floor(r() * 10)];
      const hair = ['#141210', '#2a1e16', '#4a3626', '#8a8478', '#6a4a2a'][Math.floor(r() * 5)];
      const dx = (r() - 0.5) * 30, turn = (r() - 0.5) * 10, hy = 132 + (r() - 0.5) * 10;
      // Riders as soft silhouettes, with no faces, until characters' seated atlas lands (oversight: painted faces fail
      // the visual bar at any distance where they read). Shapes and coat colour come through the glass; features don't.
      // each blurred shape costs a pass over the whole clip: without one that was all 2048 px, 26-43 times a coach (120-205 ms
      // on the main thread when one came near). A rider reaches 58 px to either side, the blur some 8 more
      g.save(); g.beginPath(); g.rect(x + dx - 80, 0, 160, 256); g.clip();
      g.filter = 'blur(2.5px)'; // where supported (not Safari): the glass and distance soften the shapes
      const cg = g.createLinearGradient(0, hy + 40, 0, 256); cg.addColorStop(0, shade(coat, 0.62)); cg.addColorStop(0.4, shade(coat, 0.45)); cg.addColorStop(1, shade(coat, 0.28));
      g.fillStyle = cg; g.beginPath(); g.ellipse(x + dx, hy + 82, 58, 40, 0, Math.PI, 0); g.fill(); g.fillRect(x + dx - 58, hy + 82, 116, 256 - hy - 82);
      g.fillStyle = shade(tone, 0.32); g.fillRect(x + dx - 11, hy + 18, 22, 28); // neck
      // head: one dim shape, lit a little at the crown by the ceiling tubes, darker toward the chin
      const hg = g.createLinearGradient(0, hy - 31, 0, hy + 31); hg.addColorStop(0, shade(tone, 0.55)); hg.addColorStop(1, shade(tone, 0.3));
      g.fillStyle = hg; g.beginPath(); g.ellipse(x + dx + turn * 0.3, hy, 24, 30, 0, 0, Math.PI * 2); g.fill();
      if (r() < 0.22) { g.fillStyle = r() < 0.5 ? '#141311' : '#3a3026'; g.fillRect(x + dx - 30, hy - 27, 60, 7); g.fillRect(x + dx - 21, hy - 46, 42, 21); }
      else { g.fillStyle = shade(hair, 0.8); g.beginPath(); g.ellipse(x + dx, hy - 14, 26, 19, 0, Math.PI, 0); g.fill(); }
      g.filter = 'none'; g.restore();
    }
  }
  if (k < 1) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${1 - k})`; g.fillRect(0, 0, 2048, 256); g.globalCompositeOperation = 'source-over'; }
}
/** A row layer for the parallax interior: seat backs and riders on transparent (seed: each row its own riders). */
export function riderRow(seed: number, k = 1): HTMLCanvasElement {
  const c = canvas(2048, 256), g = c.getContext('2d')!;
  paintRiders(g, rng(seed * 7919 + 6), k);
  return c;
}

function draw(kind: DecalAnchor['kind'], seed: number, onDark = false): { c: HTMLCanvasElement; emissive: boolean } {
  const r = rng(seed * 7919 + kind.length);
  switch (kind) {
    case 'fare': {
      // 1973 rate format (docs/STYLE_GUIDE.md §6, ref 549869)
      const c = canvas(512, 256), g = c.getContext('2d')!;
      g.fillStyle = '#111'; g.textBaseline = 'top';
      // sign painter's gothic, sized to read from the curb (thin typewriter lines broke up at 4 m)
      g.font = `bold 108px ${GOTHIC}`; g.fillText('60¢', 10, 0); g.fillText('10¢', 10, 104);
      g.font = `bold 54px ${GOTHIC}`; g.fillText('FIRST', 196, 2); g.fillText('1/5 MILE', 196, 50);
      g.fillText('EACH ADD\'L', 196, 106); g.fillText('1/5 MILE', 196, 154);
      g.font = `bold 38px ${GOTHIC}`; g.fillText('PASSENGERS PAY TOLLS', 12, 214);
      return { c, emissive: false };
    }
    case 'hack': {
      // hack driver's identification card: an invented licence, no real seal; the photo is a plain head-and-shoulders
      const c = canvas(192, 244), g = c.getContext('2d')!;
      const NAMES = ['A. MORETTI', 'S. KAPLAN', 'J. OKAFOR', 'R. DELGADO', 'M. PAPPAS', 'E. WASHINGTON', 'T. BRANNIGAN', 'L. HOROWITZ'];
      g.fillStyle = '#e2d6ae'; g.fillRect(0, 0, 192, 244);
      g.fillStyle = '#8c2a22'; g.fillRect(0, 0, 192, 40);
      g.fillStyle = '#efe6c8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 21px ${GOTHIC}`; g.fillText('HACK DRIVER', 96, 21);
      const bg = g.createLinearGradient(0, 48, 0, 160); bg.addColorStop(0, '#a9a79e'); bg.addColorStop(1, '#7f7d75');
      g.fillStyle = bg; g.fillRect(12, 50, 86, 108);
      const skin = ['#c9a27e', '#8a6246', '#b58a66', '#5f4433'][Math.floor(r() * 4)], hair = ['#1c1814', '#3a2a1e', '#77716a'][Math.floor(r() * 3)];
      g.save(); g.beginPath(); g.rect(12, 50, 86, 108); g.clip();
      g.fillStyle = '#2f3238'; g.beginPath(); g.ellipse(55, 162, 40, 34, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = skin; g.fillRect(46, 118, 18, 18); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(46, 118, 18, 18);
      g.fillStyle = hair; g.beginPath(); g.ellipse(55, 90, 23, 27, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = skin; g.beginPath(); g.ellipse(55, 100, 18, 24, 0, 0, Math.PI * 2); g.fill();
      if (r() < 0.5) { g.fillStyle = hair; g.fillRect(46, 109, 18, 4); }
      g.fillStyle = '#241c18'; g.fillRect(45, 95, 6, 2); g.fillRect(59, 95, 6, 2);
      g.restore();
      g.fillStyle = '#1b1a18'; g.font = `bold 14px ${GOTHIC}`; g.fillText('LIC. NO.', 146, 62);
      g.font = `bold 21px ${MONO}`; g.fillText(String(10000 + Math.floor(r() * 89999)), 146, 86);
      g.font = `bold 14px ${GOTHIC}`; g.fillText('EXPIRES', 146, 122); g.font = `bold 19px ${MONO}`; g.fillText('MAY 75', 146, 144);
      g.font = `bold 21px ${GOTHIC}`; g.fillText(NAMES[Math.floor(r() * NAMES.length)], 96, 184);
      g.fillStyle = '#5a5448'; g.fillRect(14, 202, 164, 2); g.font = `12px ${GOTHIC}`; g.fillText('CARD MUST BE IN VIEW', 96, 216); g.fillText('OF PASSENGERS', 96, 231);
      return { c, emissive: false };
    }
    case 'unit': {
      const c = canvas(256, 96), g = c.getContext('2d')!;
      g.fillStyle = '#111'; g.font = `bold 92px ${GOTHIC}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText(medallion(r), 128, 50);
      return { c, emissive: false };
    }
    case 'police': {
      const c = canvas(512, 128), g = c.getContext('2d')!;
      g.fillStyle = '#121418'; g.font = `112px ${GOTHIC}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText('P O L I C E', 256, 68);
      return { c, emissive: false };
    }
    case 'taxiSign': {
      const c = canvas(256, 128); cabSign(c.getContext('2d')!, r() < 0.25 ? medallion(rng(seed * 7919 + 'unit'.length)) : 'TAXI');
      return { c, emissive: true };
    }
    case 'offLamp': case 'dutyLamp': {
      const c = canvas(137, 128); offDutyLens(c.getContext('2d')!, kind === 'offLamp' ? 'OFF' : 'DUTY');
      return { c, emissive: true };
    }
    case 'destSign': {
      const c = canvas(1024, 128), g = c.getContext('2d')!;
      // a backlit roll sign: warm white-amber letters on the black blind, lit by day too
      g.fillStyle = '#0b0b0a'; g.fillRect(0, 0, 1024, 128);
      g.fillStyle = '#ffd98a'; g.font = `104px ${GOTHIC}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.shadowColor = 'rgba(255,200,110,0.55)'; g.shadowBlur = 10;
      g.fillText(busRoute(seed)[2], 512, 68);
      return { c, emissive: true };
    }
    case 'route': {
      // the route card behind the windscreen: the number big, which way it runs above it
      const c = canvas(256, 160), g = c.getContext('2d')!;
      g.fillStyle = '#121110'; g.fillRect(0, 0, 256, 160);
      g.strokeStyle = '#d8cfb6'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 144);
      const [n, over] = busRoute(seed);
      g.fillStyle = '#ffd98a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `30px ${GOTHIC}`; g.fillText(over, 128, 36);
      g.font = `96px ${GOTHIC}`; g.fillText(n, 128, 102);
      return { c, emissive: true };
    }
    case 'busCab': {
      // a coach seen through its windscreen: the aisle running back between seat rows to the rear window, the
      // driver on the left with the wheel, the fare box by the door, grab poles and the ceiling light strips
      const c = canvas(512, 384), g = c.getContext('2d')!;
      const grd = g.createLinearGradient(0, 0, 0, 384);
      grd.addColorStop(0, '#77746a'); grd.addColorStop(0.3, '#4c4942'); grd.addColorStop(0.75, '#2e2c28'); grd.addColorStop(1, '#1c1b19');
      g.fillStyle = grd; g.fillRect(0, 0, 512, 384);
      g.fillStyle = '#b9b39e'; g.beginPath(); g.moveTo(256, 120); g.lineTo(512, 90); g.lineTo(512, 82); g.lineTo(256, 116); g.lineTo(0, 82); g.lineTo(0, 90); g.closePath(); g.fill(); // light strips
      g.fillStyle = '#8d8a7c'; g.fillRect(226, 132, 60, 46); // rear window, far down the aisle
      for (let k = 0; k < 6; k++) { // seat rows receding either side of the aisle
        const t = k / 6, w = 200 * (1 - t * 0.75), y = 330 - t * 160, h = 40 * (1 - t * 0.7);
        g.fillStyle = k % 2 ? '#43503a' : '#4b5a3e';
        g.fillRect(256 - 30 - w, y - h, w, h); g.fillRect(256 + 30, y - h, w, h);
        if (r() < 0.5) { g.fillStyle = '#2c2420'; g.beginPath(); g.ellipse(256 - 30 - w / 2, y - h - 12 * (1 - t * 0.7), 12 * (1 - t * 0.7), 15 * (1 - t * 0.7), 0, 0, Math.PI * 2); g.fill(); }
        if (r() < 0.5) { g.fillStyle = '#3a2c24'; g.beginPath(); g.ellipse(256 + 30 + w / 2, y - h - 12 * (1 - t * 0.7), 12 * (1 - t * 0.7), 15 * (1 - t * 0.7), 0, 0, Math.PI * 2); g.fill(); }
      }
      g.strokeStyle = '#bdb8a6'; g.lineWidth = 5; for (const x of [150, 362]) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x, 384); g.stroke(); } // grab poles
      g.fillStyle = '#2b2b30'; g.beginPath(); g.ellipse(96, 330, 70, 50, 0, Math.PI, 0); g.fill(); g.fillRect(26, 330, 140, 54); // driver (left)
      g.fillStyle = '#5a4434'; g.beginPath(); g.ellipse(96, 262, 28, 34, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1d1c1a'; g.fillRect(62, 228, 68, 10); g.fillRect(74, 206, 44, 24); // driver's cap
      g.strokeStyle = '#151515'; g.lineWidth = 9; g.beginPath(); g.ellipse(110, 352, 74, 24, -0.15, 0, Math.PI * 2); g.stroke(); // the big flat wheel
      g.fillStyle = '#9a9888'; g.fillRect(392, 300, 40, 84); g.fillStyle = '#d8d2bc'; g.fillRect(398, 306, 28, 10); // fare box
      return { c, emissive: true };
    }
    case 'riders': {
      // the cabin seen through a coach's side glass, lit by its ceiling tubes: a bright ceiling and tube strip, the
      // far-side windows, green seat backs, and riders shaded from above (lit crowns and shoulders, faces with a
      // brow highlight and a chin shadow, collars, coats in the period's mix of drab and bright)
      const c = canvas(2048, 256), g = c.getContext('2d')!;
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, '#c9c4b0'); grd.addColorStop(0.12, '#a39e8a'); grd.addColorStop(0.32, '#7d786a'); grd.addColorStop(0.7, '#4e4a40'); grd.addColorStop(1, '#2e2b26');
      g.fillStyle = grd; g.fillRect(0, 0, 2048, 256);
      g.fillStyle = '#fbf6e4'; g.fillRect(0, 8, 2048, 9); g.fillStyle = 'rgba(255,250,230,0.35)'; g.fillRect(0, 4, 2048, 18); // the tube strip and its bloom
      for (let x = 0; x < 2048; x += 170) { g.fillStyle = 'rgba(40,46,52,0.55)'; g.fillRect(x + 12, 40, 140, 70); } // far-side windows, dark street beyond
      paintRiders(g, r);
      return { c, emissive: true };
    }
    case 'operator': {
      const c = canvas(1024, 128), g = c.getContext('2d')!;
      g.fillStyle = seed % 2 ? '#f0ead8' : '#2c3b2a'; g.font = `600 78px ${GROT}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText(seed % 2 ? 'CITY TRANSIT' : 'CITY SANITATION', 512, 66);
      return { c, emissive: false };
    }
    case 'ambulance': {
      const c = canvas(1024, 128), g = c.getContext('2d')!;
      g.fillStyle = '#b8231c'; g.font = `112px ${GOTHIC}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText('A M B U L A N C E', 512, 70);
      return { c, emissive: false };
    }
    case 'fireDept': {
      // generic door shield: no real department name, crest or seal
      const c = canvas(512, 256), g = c.getContext('2d')!;
      g.strokeStyle = '#e8d49a'; g.lineWidth = 10;
      g.beginPath(); g.moveTo(256, 18); g.lineTo(470, 70); g.lineTo(440, 180); g.lineTo(256, 240); g.lineTo(72, 180); g.lineTo(42, 70); g.closePath(); g.stroke();
      g.fillStyle = '#e8d49a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `600 42px ${GROT}`; g.fillText('FIRE DEPT.', 256, 95);
      g.font = `96px ${GOTHIC}`; g.fillText(`${seed < 0 ? 'LADDER' : 'ENGINE'} ${10 + Math.floor(r() * 80)}`, 256, 168, 300); // a negative seed is a ladder company
      return { c, emissive: false };
    }
    case 'boxSide': case 'vanSide': {
      // the livery picked as the instanced trucks pick theirs (fleetLiveryIndex); lettering first, the years over it
      const k = kind === 'boxSide' ? 'box' : 'van', W = k === 'box' ? 1536 : 1280, H = k === 'box' ? 644 : 366, l = LETTER[k];
      const c = canvas(W, H), g = c.getContext('2d')!, r2 = rng(seed * 7919 + 'fleet'.length), t = canvas(1024, 256), tg = t.getContext('2d')!;
      const id = FLEET_LIVERIES[Math.floor(r2() * FLEET_LIVERIES.length)];
      fleetLivery(tg, id, r2, onDark); signWriterWear(tg, 1024, 256, r2);
      g.drawImage(t, l.x * W, l.y * H, l.w * W, l.h * H);
      const L = k === 'box' ? 5.8 : 4.64, D = k === 'box' ? 2.43 : 1.33;
      g.scale(W / L, H / D); paintSideLay(g, L, D, k, () => seeded(k === 'box' ? 41 : 97), skinLay(seed));
      return { c, emissive: false };
    }
    case 'rollDoor': {
      // an aluminium roll-up door: ~0.3 m slats with a shadowed joint and a lit top lip, a centre pull handle and
      // strap, a stencilled line, scuffs where the forklifts and dollies hit; opaque, so it covers the box end
      const c = canvas(512, 512); rollDoor(c.getContext('2d')!, r);
      return { c, emissive: false };
    }
    case 'mail': {
      const c = canvas(1024, 256), g = c.getContext('2d')!;
      g.fillStyle = '#1f3566'; g.fillRect(0, 150, 1024, 46);
      g.font = `600 120px ${GROT}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText('MAIL', 512, 82);
      return { c, emissive: false };
    }
    case 'icecream': {
      const c = canvas(1024, 192), g = c.getContext('2d')!;
      g.fillStyle = '#7a2a4a'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.font = `italic 800 92px ${GROT}`; g.fillText('Soft Ice Cream', 512, 70, 980);
      g.font = `600 40px ${GROT}`; g.fillText('CONES  ·  SUNDAES  ·  SHAKES  ·  15¢', 512, 158, 980);
      return { c, emissive: false };
    }
    case 'coffee': {
      // Narrative's brand.sunrise_cart: "Sunrise Coffee & Roll", orange
      const c = canvas(1024, 192), g = c.getContext('2d')!;
      g.fillStyle = '#c4581a'; g.textBaseline = 'middle'; g.textAlign = 'center';
      // a half sun with rays to the left of the name
      g.beginPath(); g.arc(92, 96, 44, Math.PI, 0); g.fill();
      for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 7; g.fillRect(92 + Math.cos(a) * 54 - 4, 96 + Math.sin(a) * 54 - 4, 8, 8); }
      g.fillRect(36, 100, 112, 6);
      g.font = `italic 800 84px ${GROT}`; g.fillText('Sunrise Coffee & Roll', 580, 68, 820);
      g.font = `600 38px ${GROT}`; g.fillText('COFFEE 20¢  ·  BUTTERED ROLL 15¢  ·  DANISH 30¢', 512, 158, 980);
      return { c, emissive: false };
    }
    case 'hatchIce':
    case 'hatchCoffee': {
      // the inside of a serving hatch, painted with depth: warm-lit back wall, darker side walls
      // and ceiling (the recess), shelves of stock, the machine, a bare bulb, the counter edge
      const coffee = kind === 'hatchCoffee';
      const W = 640, H = 290, c = canvas(W, H), g = c.getContext('2d')!;
      const wall = g.createRadialGradient(W * 0.5, H * 0.12, 10, W * 0.5, H * 0.4, W * 0.6);
      wall.addColorStop(0, '#fff1c8'); wall.addColorStop(0.45, coffee ? '#d9a868' : '#e8c8a8'); wall.addColorStop(1, '#5a3c22');
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      // recess: side walls and ceiling as darker trapezoids
      const inset = 46;
      g.fillStyle = 'rgba(40,24,12,0.55)';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(inset, inset * 0.7); g.lineTo(inset, H - 30); g.lineTo(0, H); g.fill();
      g.beginPath(); g.moveTo(W, 0); g.lineTo(W - inset, inset * 0.7); g.lineTo(W - inset, H - 30); g.lineTo(W, H); g.fill();
      g.fillStyle = 'rgba(30,18,10,0.45)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W - inset, inset * 0.7); g.lineTo(inset, inset * 0.7); g.fill();
      // bulb and its glow
      const bx = W * 0.5, by = inset * 0.7 + 10;
      const glow = g.createRadialGradient(bx, by, 2, bx, by, 120); glow.addColorStop(0, 'rgba(255,240,190,0.95)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = glow; g.fillRect(bx - 130, by - 40, 260, 200);
      g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(bx, by, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#222'; g.fillRect(bx - 1, inset * 0.7 - 12, 2, 14);
      // two shelves of stock
      for (const [y, n] of [[92, 9], [150, 8]] as const) {
        g.fillStyle = '#4a3020'; g.fillRect(inset + 6, y, W - inset * 2 - 12, 7);
        for (let k = 0; k < n; k++) {
          const x = inset + 22 + k * ((W - inset * 2 - 50) / n);
          if (coffee) { g.fillStyle = k % 3 === 0 ? '#c8402a' : k % 3 === 1 ? '#e8e0cc' : '#7a5a3a'; g.fillRect(x, y - 30, 20, 30); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 14, y - 30, 6, 30); }
          else { g.fillStyle = k % 2 ? '#f0e8d8' : '#d88aa6'; g.fillRect(x, y - 22, 26, 22); g.fillStyle = '#c8b088'; g.beginPath(); g.moveTo(x + 4, y - 22); g.lineTo(x + 13, y - 40); g.lineTo(x + 22, y - 22); g.fill(); }
        }
      }
      // the machine at the left: a tall urn (coffee) or the soft-serve freezer with two draw handles
      g.fillStyle = '#b8b8b0'; const mx = inset + 30;
      if (coffee) {
        g.fillRect(mx, 130, 70, 120); g.fillStyle = '#e8e8e0'; g.fillRect(mx + 8, 136, 12, 108);
        g.fillStyle = '#333'; g.fillRect(mx + 30, 232, 10, 14); g.fillStyle = '#a8a8a0'; g.beginPath(); g.ellipse(mx + 35, 130, 35, 8, 0, 0, Math.PI * 2); g.fill();
      } else {
        g.fillRect(mx, 120, 110, 130); g.fillStyle = '#e8e8e0'; g.fillRect(mx + 8, 126, 16, 118);
        for (const dx of [35, 75]) { g.fillStyle = '#333'; g.fillRect(mx + dx, 200, 12, 18); g.fillStyle = '#c03030'; g.fillRect(mx + dx - 4, 186, 20, 8); }
      }
      // a price card and the counter's back edge
      g.fillStyle = '#f6f0e0'; g.fillRect(W - inset - 120, 172, 96, 60); g.fillStyle = coffee ? '#a8401a' : '#7a2a4a';
      g.font = `700 15px ${GROT}`; g.textAlign = 'center';
      for (const [i, t] of (coffee ? ['COFFEE 20¢', 'ROLL 15¢', 'DANISH 30¢'] : ['CONE 15¢', 'SUNDAE 35¢', 'SHAKE 40¢']).entries()) g.fillText(t, W - inset - 72, 192 + i * 17);
      g.fillStyle = '#6a6a64'; g.fillRect(0, H - 22, W, 22);
      return { c, emissive: true };
    }
    case 'makerBadge': return { c: drawBadge('interstellar'), emissive: false };
    case 'knight': {
      // Stalemate Cab (brands.json art note): a single black chess-knight roundel on the door, no checkerboard
      const c = canvas(256, 256); cabRoundel(c.getContext('2d')!);
      return { c, emissive: false };
    }
    case 'tanker': {
      const id = TANKER_LIVERIES[Math.floor(r() * TANKER_LIVERIES.length)];
      const c = canvas(1024, 256), g = c.getContext('2d')!;
      if (id === 'brand.moribund') {
        // blue and red; a tired horse in place of a flying one
        g.fillStyle = '#1d3f8a'; g.font = `900 120px ${GROT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
        g.fillText(brandName(id).split(' ')[0].toUpperCase(), 250, 110, 740);
        g.fillStyle = '#c4261e'; g.fillRect(250, 176, 700, 10);
        g.font = `600 34px ${GROT}`; g.fillText((brandLivery(id) ?? '').toUpperCase(), 250, 218, 700);
        tiredHorse(g, 120, 128, 1.0);
      } else {
        // oval sign, fresh type
        g.fillStyle = '#f4f0e6'; g.strokeStyle = '#1d3f8a'; g.lineWidth = 12;
        g.beginPath(); g.ellipse(512, 128, 330, 110, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#c4261e'; g.font = `italic 900 140px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(brandName(id).replace(' Gas', '').toUpperCase(), 512, 132, 560);
      }
      return { c, emissive: false };
    }
    case 'fleet':
    default: {
      const c = canvas(1024, 256), g = c.getContext('2d')!;
      const id = FLEET_LIVERIES[Math.floor(r() * FLEET_LIVERIES.length)];
      fleetLivery(g, id, r);
      signWriterWear(g, 1024, 256, r);
      return { c, emissive: false };
    }
  }
}

/**
 * Sign-writer enamel after a few years of washes (oversight): the lettering a touch faded toward the base, pin chips
 * and short horizontal scuffs at loading height, and the odd brushed-out edge. Only removes paint (destination-out).
 */
function signWriterWear(g: CanvasRenderingContext2D, W: number, H: number, r: () => number) {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  const fade = g.createLinearGradient(0, 0, 0, H);
  fade.addColorStop(0, 'rgba(0,0,0,0.04)'); fade.addColorStop(1, 'rgba(0,0,0,0.16)');
  g.fillStyle = fade; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 260; k++) { // pin chips, denser low down
    const y = H * Math.pow(r(), 0.6), a = 0.5 + r() * 0.5;
    g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(r() * W, y, 0.6 + r() * 2.2, 0.5 + r() * 1.4, r() * 3, 0, Math.PI * 2); g.fill();
  }
  g.lineCap = 'round';
  for (let k = 0; k < 14; k++) { // scuffs from the loading dock
    const x = r() * W, y = H * (0.55 + r() * 0.45), l = 20 + r() * 90;
    g.strokeStyle = `rgba(0,0,0,${0.25 + r() * 0.4})`; g.lineWidth = 0.8 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 4); g.stroke();
  }
  g.restore();
}

/** Maker badges (brands.json art notes; all drawn fresh, never the real marks). */
export function drawBadge(kind: 'harlan' | 'trumpet' | 'swindle' | 'interstellar'): HTMLCanvasElement {
  if (kind === 'harlan') {
    // orange and black: a winged 'HD' monogram in a circle (not the bar-and-shield)
    const c = canvas(512, 256), g = c.getContext('2d')!;
    g.fillStyle = '#e06a10';
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(256 + sx * 70, 110); for (let k = 0; k < 5; k++) g.lineTo(256 + sx * (110 + k * 34), 96 + k * 14); g.lineTo(256 + sx * 250, 160); g.lineTo(256 + sx * 70, 150); g.fill(); }
    g.fillStyle = '#111'; g.beginPath(); g.arc(256, 128, 92, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e06a10'; g.lineWidth = 10; g.beginPath(); g.arc(256, 128, 80, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#e06a10'; g.font = `italic 900 92px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HD', 256, 132);
    return c;
  }
  if (kind === 'trumpet') {
    // cream tank badge: script name, a brass trumpet under it (not the swept R)
    const c = canvas(512, 256), g = c.getContext('2d')!;
    g.fillStyle = '#efe6cc'; g.beginPath(); g.ellipse(256, 128, 240, 110, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a1a14'; g.font = `italic 800 92px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Trumpet', 256, 100, 420);
    g.fillStyle = '#b8902a';
    g.fillRect(130, 168, 200, 12); g.beginPath(); g.moveTo(330, 174); g.lineTo(390, 140); g.lineTo(390, 208); g.closePath(); g.fill(); // bell
    for (const x of [190, 220, 250]) g.fillRect(x, 150, 10, 22); // valves
    return c;
  }
  if (kind === 'swindle') {
    // red down-tube script
    const c = canvas(1024, 160), g = c.getContext('2d')!;
    g.fillStyle = '#c41e1e'; g.font = `italic 900 120px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Swindle', 512, 84, 980);
    return c;
  }
  // Interstellar Harvester: a red grille badge, a star over a stalk of wheat (not the person-on-tractor mark)
  const c = canvas(256, 160), g = c.getContext('2d')!;
  g.fillStyle = '#b81c16'; g.beginPath(); g.roundRect?.(8, 8, 240, 144, 24); if (!g.roundRect) g.rect(8, 8, 240, 144); g.fill();
  g.fillStyle = '#f2ead6';
  g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 16 : 36; g.lineTo(128 + Math.cos(a) * r, 52 + Math.sin(a) * r); } g.closePath(); g.fill();
  g.fillRect(125, 84, 6, 60);
  for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(128 + sx * 12, 96 + k * 12, 10, 5, sx * 0.6, 0, Math.PI * 2); g.fill(); }
  return c;
}

/** Horn-pad emblem: the maker's initial in a chrome-ringed roundel, its name round the rim (brands.json names). */
export function drawHornBadge(maker: string): HTMLCanvasElement {
  const c = canvas(256, 256), g = c.getContext('2d')!;
  g.fillStyle = '#16140f'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d8d4c8'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#b8902a'; g.beginPath(); g.arc(128, 128, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16140f'; g.font = `italic 900 96px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(maker.charAt(0).toUpperCase(), 128, 134);
  g.fillStyle = '#d8d4c8'; g.font = `700 22px ${GROT}`;
  const t = maker.toUpperCase(), a0 = -Math.PI / 2 - (t.length * 0.14) / 2;
  for (let i = 0; i < t.length; i++) { const a = a0 + i * 0.14; g.save(); g.translate(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.rotate(a + Math.PI / 2); g.fillText(t[i], 0, 0); g.restore(); }
  return c;
}

/** A chess knight (horse-head piece) silhouette, original drawing. */
function knight(g: CanvasRenderingContext2D, x: number, y: number, s: number, col: string) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col;
  g.beginPath();
  g.moveTo(-38, 62); g.lineTo(42, 62); g.lineTo(36, 44); g.lineTo(26, 40);   // base
  g.bezierCurveTo(30, 10, 34, -18, 20, -40);                                    // back of the neck
  g.lineTo(12, -62); g.lineTo(4, -46);                                          // ear
  g.bezierCurveTo(-14, -50, -36, -30, -44, -8);                                 // forehead to muzzle
  g.lineTo(-40, 4); g.bezierCurveTo(-30, 8, -20, 2, -10, -2);                   // muzzle and jaw
  g.bezierCurveTo(-18, 14, -26, 26, -24, 40); g.lineTo(-34, 44);                // chest
  g.closePath(); g.fill();
  g.fillStyle = '#141210'; g.beginPath(); g.arc(4, -24, 5, 0, Math.PI * 2); g.fill(); // eye
  g.restore();
}
/** Moribund's tired horse: a drooping, wingless nag (original drawing). */
function tiredHorse(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#c4261e';
  g.beginPath();
  g.ellipse(0, 10, 70, 30, 0, 0, Math.PI * 2); g.fill();                       // body
  g.beginPath(); g.moveTo(55, 0); g.quadraticCurveTo(85, 10, 95, 55); g.lineTo(80, 62); g.quadraticCurveTo(70, 30, 48, 18); g.fill(); // drooping neck and head
  for (const lx of [-50, -30, 30, 48]) g.fillRect(lx, 30, 9, 52);              // legs
  g.beginPath(); g.moveTo(-68, 0); g.quadraticCurveTo(-90, 20, -84, 60); g.lineTo(-78, 58); g.quadraticCurveTo(-80, 24, -62, 10); g.fill(); // tail
  g.restore();
}
/** The roll-up door, 512 x 512. */
export function rollDoor(g: CanvasRenderingContext2D, r: () => number) {
  g.fillStyle = '#b9bab4'; g.fillRect(0, 0, 512, 512);
  const n = 9, sh = 512 / n;
  for (let k = 0; k < n; k++) {
    const y = k * sh, gr = g.createLinearGradient(0, y, 0, y + sh);
    gr.addColorStop(0, '#d2d3cd'); gr.addColorStop(0.15, '#c3c4be'); gr.addColorStop(0.85, '#a9aaa4'); gr.addColorStop(1, '#6e6f6a');
    g.fillStyle = gr; g.fillRect(0, y, 512, sh);
    g.fillStyle = '#4a4a46'; g.fillRect(0, y + sh - 3, 512, 3);
  }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(70,62,52,${0.08 + r() * 0.18})`; const x = r() * 512, y = 380 + r() * 130; g.fillRect(x, y, 6 + r() * 40, 2 + r() * 5); } // scuffs low down
  g.fillStyle = 'rgba(80,70,58,0.25)'; g.fillRect(0, 470, 512, 42); // road grime along the sill
  g.fillStyle = '#3a3a38'; g.fillRect(236, 440, 40, 14); g.fillRect(250, 300, 12, 150); // handle and strap
  g.fillStyle = '#2a2a28'; g.font = `600 30px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('NO RIDERS  •  KEEP BACK 50 FT', 256, 120, 470);
  g.fillText(`TRUCK No. ${100 + Math.floor(r() * 899)}`, 256, 175, 470);
}
/** Fleet livery lettering per brand (brands.json names; art notes as listed there). */
/** A cab's medallion number (door, fender and roof light all draw it from the same seed): digit, letter, two digits. */
function medallion(r: () => number) { return `${1 + Math.floor(r() * 9)}${String.fromCharCode(65 + Math.floor(r() * 12))}${Math.floor(10 + r() * 89)}`; }
/** The middle of a cab's roof light, 256 x 128 px: clear letters in a black face, lit from behind while the cab is free. */
function cabSign(g: CanvasRenderingContext2D, text: string) {
  g.fillStyle = '#0b0a09'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#e8d8a8'; g.font = `bold 108px ${GOTHIC}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(text, 128, 69, 222);
  g.fillStyle = '#6b655a'; g.fillRect(0, 12, 4, 104); g.fillRect(252, 12, 4, 104); // the bars between the three windows
}
/** The lamp either side of it, 137 x 128 px: OFF or DUTY in amber, hardly there until it is lit. */
function offDutyLens(g: CanvasRenderingContext2D, word: string) {
  g.fillStyle = '#000'; g.fillRect(0, 0, 137, 128); // (true black: the lit lamp's gain would show any gray)
  g.fillStyle = '#6a4420'; g.font = `bold 62px ${GOTHIC}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(word, 68, 67, 112);
}
/** The whole roof light in one strip, 256 x 62 px, for the traffic atlas. */
function cabSignStrip(g: CanvasRenderingContext2D) {
  const part = (x: number, w: number, W: number, f: () => void) => { g.save(); g.translate(x, 0); g.scale(w / W, 62 / 128); f(); g.restore(); };
  part(0, 66, 137, () => offDutyLens(g, 'OFF')); part(190, 66, 137, () => offDutyLens(g, 'DUTY')); part(66, 124, 256, () => cabSign(g, 'TAXI'));
}
/** The Stalemate Cab door roundel, 256 px square, 120 px radius. */
function cabRoundel(g: CanvasRenderingContext2D) {
  g.fillStyle = '#141210'; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e8c23a'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
  knight(g, 128, 120, 1.0, '#e8c23a');
  g.fillStyle = '#e8c23a'; g.font = `30px ${GOTHIC}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('STALEMATE', 128, 206);
}
let rearOpenTex: THREE.Texture | null = null;
/** Rows of the rear-open texture (canvas px; v = 1 - row / REAR_TEX_H): the opening, the step tread, the step riser. */
export const REAR_TEX = { W: 256, H: 320, opening: [0, 256], tread: [256, 300], riser: [300, 320] } as const;
/**
 * The open load space behind a box truck's or step van's raised roll-up door (traffic `rearOpen`, delivery stops),
 * plus the pull-out step's diamond plate. Working, not factory-new: the rolled door drum under the header with its
 * pull strap hanging, scuffed and stained planks with a worn path, E-track rails on both walls, cartons with tape and
 * stencils, grime at the sill and a worn sill plate. One shared texture.
 */
export function rearOpenTexture(): THREE.Texture {
  if (rearOpenTex) return rearOpenTex;
  if (typeof document === 'undefined') { const t = new THREE.DataTexture(new Uint8Array([40, 36, 30, 255]), 1, 1); t.needsUpdate = true; return (rearOpenTex = t); } // headless tests
  const W = REAR_TEX.W, H = REAR_TEX.H, c = canvas(W, H), g = c.getContext('2d')!, r = rng(4471);
  const OH = REAR_TEX.opening[1];
  const band = 34, sill = 12, top = band, bot = OH - sill;
  const fx0 = 80, fx1 = 176, fy0 = top + 30, fy1 = bot - 72;
  const quad = (pts: number[][], col: string | CanvasGradient) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const grad = (x0: number, y0: number, x1: number, y1: number, a: string, b: string) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  // shell: ceiling, walls (plywood lining), floor, the front wall far in
  quad([[0, top], [W, top], [fx1, fy0], [fx0, fy0]], grad(0, top, 0, fy0, '#57514a', '#26221d'));
  quad([[0, top], [fx0, fy0], [fx0, fy1], [0, bot]], grad(0, 0, fx0, 0, '#5a4c3a', '#211c16'));
  quad([[W, top], [fx1, fy0], [fx1, fy1], [W, bot]], grad(W, 0, fx1, 0, '#554836', '#1f1a15'));
  quad([[0, bot], [fx0, fy1], [fx1, fy1], [W, bot]], grad(0, bot, 0, fy1, '#6e5c45', '#2a241c'));
  g.fillStyle = '#1b1915'; g.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  // a point on the floor at (u across, t toward the front wall), and on a wall at (t, h up the wall)
  const floorAt = (u: number, t: number): [number, number] => { const xl = t * fx0, xr = W - t * (W - fx1), y = bot - t * (bot - fy1); return [xl + u * (xr - xl), y]; };
  const wallAt = (side: number, t: number, h: number): [number, number] => { const x = side ? W - t * (W - fx1) : t * fx0, yb = bot - t * (bot - fy1), yt = top + t * (fy0 - top); return [x, yb + h * (yt - yb)]; };
  // floor planks: seams converging, every plank its own tone, a worn lighter path down the middle, stains and scuffs
  for (let k = 0; k < 9; k++) {
    const u0 = k / 9, u1 = (k + 1) / 9, tone = (r() - 0.5) * 0.18;
    const a = floorAt(u0, 0), b = floorAt(u1, 0), cc = floorAt(u1, 1), d = floorAt(u0, 1);
    quad([a, b, cc, d], `rgba(${tone > 0 ? '255,240,210' : '0,0,0'},${Math.abs(tone)})`);
  }
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1;
  for (let k = 1; k < 9; k++) { const a = floorAt(k / 9, 0), b = floorAt(k / 9, 1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  quad([floorAt(0.36, 0), floorAt(0.64, 0), floorAt(0.56, 1), floorAt(0.44, 1)], 'rgba(230,214,180,0.13)'); // hand-truck path
  for (let k = 0; k < 14; k++) {
    const [x, y] = floorAt(r(), Math.pow(r(), 1.6) * 0.9), rr = 3 + r() * 10;
    const st = g.createRadialGradient(x, y, 0, x, y, rr); st.addColorStop(0, `rgba(${r() < 0.3 ? '60,40,20' : '15,12,8'},${0.35 + r() * 0.3})`); st.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = st; g.beginPath(); g.ellipse(x, y, rr * 1.4, rr * 0.45, 0, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(20,16,12,0.35)';
  for (let k = 0; k < 18; k++) { const [x, y] = floorAt(r(), r() * 0.7), l = 6 + r() * 14; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * l, y - r() * 4); g.stroke(); }
  // E-track: two galvanised rails along each wall, slots every few px, receding
  for (const side of [0, 1]) for (const h of [0.36, 0.66]) {
    const a = wallAt(side, 0, h), b = wallAt(side, 1, h), a2 = wallAt(side, 0, h + 0.045), b2 = wallAt(side, 1, h + 0.045);
    quad([a, b, b2, a2], 'rgba(150,150,142,0.85)');
    g.fillStyle = 'rgba(10,10,10,0.7)';
    for (let t = 0.02; t < 1; t += 0.045 + t * 0.02) { const p = wallAt(side, t, h + 0.0225), sz = 2.4 * (1 - t * 0.75); g.fillRect(p[0] - sz * 0.3, p[1] - sz, sz * 0.6, sz * 2); }
  }
  // cartons along both sides, nearest (largest) at the door; a lighter top face, tape, the odd stencil, a crushed corner
  const carton = (x: number, y: number, w: number, h: number) => {
    const tone = 0.8 + r() * 0.35, col = (v: number) => `rgb(${Math.round(138 * v * tone)},${Math.round(104 * v * tone)},${Math.round(66 * v * tone)})`;
    g.fillStyle = col(1); g.fillRect(x, y, w, h);
    g.fillStyle = col(1.22); g.fillRect(x, y - h * 0.16, w, h * 0.16);
    g.fillStyle = 'rgba(214,196,150,0.75)'; g.fillRect(x + w * 0.46, y - h * 0.16, w * 0.08, h * 0.42);
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y - h * 0.16 + 0.5, w - 1, h * 1.16 - 1);
    if (r() < 0.5) { g.fillStyle = 'rgba(30,26,20,0.6)'; g.fillRect(x + w * 0.15, y + h * 0.45, w * 0.35, h * 0.1); g.fillRect(x + w * 0.15, y + h * 0.62, w * 0.25, h * 0.08); }
    if (r() < 0.35) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w - w * 0.25, y); g.lineTo(x + w, y + h * 0.3); g.fill(); }
  };
  for (const side of [0, 1]) {
    for (let d = 3; d >= 0; d--) {
      const s = 1 - d * 0.2, cw = 44 * s, ch = 32 * s, base = bot - d * 15, x = side ? W - 6 - cw - d * 16 : 6 + d * 16;
      const rows = 1 + Math.floor(r() * 3);
      for (let k = 0; k < rows; k++) carton(x + (r() - 0.5) * 4, base - ch * (k + 1) * 1.16, cw, ch);
    }
  }
  // lit from the door only
  const v = g.createRadialGradient(W / 2, OH * 0.55, 20, W / 2, OH * 0.55, 170); v.addColorStop(0, 'rgba(0,0,0,0.38)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v; g.fillRect(0, top, W, bot - top);
  // grime at the sill: tracked-in dirt in the first metre of floor
  g.fillStyle = grad(0, bot, 0, bot - 26, 'rgba(30,24,16,0.55)', 'rgba(30,24,16,0)'); g.fillRect(0, bot - 26, W, 26);
  // the rolled door: the drum under the header (slats wound round, shaded as a cylinder), its bottom rail and pull strap
  const drum = g.createLinearGradient(0, 0, 0, band);
  drum.addColorStop(0, '#5f5e59'); drum.addColorStop(0.35, '#b3b2ab'); drum.addColorStop(0.7, '#8a8983'); drum.addColorStop(1, '#3d3c38');
  g.fillStyle = drum; g.fillRect(0, 0, W, band);
  g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 3; y < band - 6; y += 5) g.fillRect(0, y, W, 1.2);
  g.fillStyle = '#2c2b28'; g.fillRect(0, band - 6, W, 4); // bottom rail
  g.fillStyle = '#b9b8b1'; g.fillRect(0, band - 6, W, 1);
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, band - 2, W, 2);
  const sx = W * 0.5 + 6; g.fillStyle = '#1e1d1a'; g.fillRect(sx, band - 3, 5, 46); // pull strap
  g.fillStyle = '#3a3935'; g.fillRect(sx - 1, band + 41, 7, 5);
  // sill plate: diamond tread, worn bright along its edge, dirty in the corners
  g.fillStyle = '#9d9c95'; g.fillRect(0, bot, W, sill);
  g.fillStyle = 'rgba(0,0,0,0.28)'; for (let x = 2; x < W; x += 6) for (let y = bot + 2; y < OH - 2; y += 5) { g.save(); g.translate(x + ((y / 5) % 2) * 3, y); g.rotate(0.6); g.fillRect(-2, -0.6, 4, 1.2); g.restore(); }
  g.fillStyle = 'rgba(235,235,228,0.55)'; g.fillRect(0, bot, W, 1.5);
  g.fillStyle = grad(0, 0, 40, 0, 'rgba(25,20,14,0.6)', 'rgba(25,20,14,0)'); g.fillRect(0, bot, 40, sill);
  g.fillStyle = grad(W, 0, W - 40, 0, 'rgba(25,20,14,0.6)', 'rgba(25,20,14,0)'); g.fillRect(W - 40, bot, 40, sill);
  // the pull-out step: diamond plate tread, then its dark riser
  const [t0, t1] = REAR_TEX.tread, [r0, r1] = REAR_TEX.riser;
  g.fillStyle = '#8f8e87'; g.fillRect(0, t0, W, t1 - t0);
  g.fillStyle = 'rgba(0,0,0,0.3)'; for (let x = 2; x < W; x += 7) for (let y = t0 + 2; y < t1 - 1; y += 5) { g.save(); g.translate(x + ((y / 5) % 2) * 3.5, y); g.rotate(0.6); g.fillRect(-2.5, -0.7, 5, 1.4); g.restore(); }
  g.fillStyle = 'rgba(30,24,16,0.35)'; g.fillRect(W * 0.3, t0, W * 0.4, t1 - t0); // boot wear
  g.fillStyle = 'rgba(240,240,232,0.5)'; g.fillRect(0, t1 - 2, W, 2);
  g.fillStyle = '#2a2926'; g.fillRect(0, r0, W, r1 - r0);
  g.fillStyle = 'rgba(160,40,30,0.8)'; for (let x = 0; x < W; x += 24) g.fillRect(x, r0 + 4, 12, r1 - r0 - 8); // reflector strip
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (rearOpenTex = t);
}
const atlases = new Map<number, THREE.CanvasTexture>();
/** Slots in the fleet atlas, top to bottom in canvas space (one per FLEET_LIVERIES entry). */
export const FLEET_ATLAS_SLOTS = FLEET_LIVERIES.length + 1;
/** The atlas slot after the box trucks' liveries: the cab's door roundel, in the middle quarter of the 4:1 strip. */
export const CAB_ROUNDEL_SLOT = FLEET_LIVERIES.length;
/** The cab's roof sign face in the same strip (of 1024 x 256, y down), right of the roundel. */
export const CAB_SIGN = { x: 680, y: 87, w: 336, h: 81, /** share of the width each OFF DUTY lamp takes */ lamp: 66 / 256 } as const;
/**
 * Every fleet livery in one shared texture for the instanced LOD1 boxes: 512x128 a slot (~3.4 MB with mips),
 * or 256x64 (~0.85 MB) when `half` (Low). Drawn at half or a quarter of the decal's scale, redrawn once the period fonts load.
 */
export function fleetAtlas(half = false): THREE.CanvasTexture {
  const key = half ? 1 : 0, hit = atlases.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined') { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; atlases.set(key, t as unknown as THREE.CanvasTexture); return t as unknown as THREE.CanvasTexture; } // headless tests
  const W = half ? 256 : 512, H = half ? 64 : 128, c = canvas(W, H * FLEET_ATLAS_SLOTS), g = c.getContext('2d')!;
  const paint = () => {
    g.clearRect(0, 0, W, H * FLEET_ATLAS_SLOTS);
    FLEET_LIVERIES.forEach((id, k) => { g.save(); g.translate(0, k * H); g.scale(W / 1024, H / 256); fleetLivery(g, id, rng(k * 131 + 17)); g.restore(); });
    g.save(); g.translate(0, CAB_ROUNDEL_SLOT * H); g.scale(W / 1024, H / 256); g.translate(384, 0); cabRoundel(g); g.translate(CAB_SIGN.x - 384, CAB_SIGN.y); g.scale(CAB_SIGN.w / 256, CAB_SIGN.h / 62); cabSignStrip(g); g.restore();
  };
  paint();
  const atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = half ? 2 : 4;
  atlases.set(key, atlas);
  loadDecalFonts().then(() => { paint(); atlas.needsUpdate = true; }).catch(() => {});
  return atlas;
}
/**
 * Painted fleet numbers: only 555-0100..0199 is reserved for fiction, so liveries draw from that block,
 * skipping narrative's allocations (0100 0105 0109 0122 0131 0133 0147 0151 0168 0176) and 0199 (subway ad).
 */
const NARRATIVE_LINES = new Set([100, 105, 109, 122, 131, 133, 147, 151, 168, 176, 199]);
const LIVERY_LINES = Array.from({ length: 100 }, (_, k) => 100 + k).filter((n) => !NARRATIVE_LINES.has(n));
/** Paint darker than this (linear luminance) takes cream lettering. */
export const DARK_PAINT = 0.18;
function fleetLivery(g: CanvasRenderingContext2D, id: string, r: () => number, onDark = false) {
  // on dark paint a sign writer reaches for cream (the traffic shader does the same: boxSkinLook)
  const ink = (c: string) => (onDark ? (c === '#f4f0e6' ? '#1a1712' : '#eadfbe') : c);
  const name = brandName(id);
  const phone = 'NEW YORK, N.Y.  •  KLondike 5-0' + LIVERY_LINES[Math.floor(r() * LIVERY_LINES.length)];
  g.textBaseline = 'middle'; g.textAlign = 'center';
  if (id === 'brand.mercys') {
    // red slab-serif caps and a red price ticket: a tag with a pointed end and a punched hole, tilted a little (no star or rays)
    g.fillStyle = ink('#b8161e');
    g.save(); g.translate(142, 122); g.rotate(-0.2);
    g.beginPath(); g.moveTo(-92, 0); g.lineTo(-50, -48); g.lineTo(84, -48); g.lineTo(84, 48); g.lineTo(-50, 48); g.closePath();
    g.moveTo(-43, 0); g.arc(-54, 0, 11, 0, Math.PI * 2); g.fill('evenodd');
    g.restore();
    g.font = `900 120px Rockwell, "Courier New", serif`; g.fillText(name.toUpperCase(), 590, 110, 760);
    g.font = `600 36px ${GROT}`; g.fillText((brandLivery(id) ?? 'HERALD SQUARE  •  DELIVERY').toUpperCase(), 590, 205, 760);
    return;
  }
  if (id === 'brand.confused_edison') {
    // blue-and-white utility type; a lightbulb with a question mark in it
    g.fillStyle = ink('#1d4f9a');
    g.beginPath(); g.arc(130, 105, 62, 0, Math.PI * 2); g.fill(); g.fillRect(104, 160, 52, 40);
    g.fillStyle = ink('#f4f0e6'); g.font = `900 90px ${GROT}`; g.fillText('?', 130, 108);
    g.fillStyle = ink('#1d4f9a'); g.font = `800 92px ${GROT}`; g.fillText(name.toUpperCase(), 600, 105, 760);
    g.font = `600 36px ${GROT}`; g.fillText((brandLivery(id) ?? 'GAS  •  ELECTRIC  •  STEAM').toUpperCase(), 600, 200, 760);
    return;
  }
  if (id === 'brand.daily_ticker') {
    g.fillStyle = ink('#121212'); g.font = `900 110px "Old English Text MT", Georgia, serif`; g.fillText(name, 512, 100, 960);
    g.fillStyle = ink('#b8161e'); g.fillRect(80, 172, 864, 8);
    g.fillStyle = ink('#121212'); g.font = `600 36px ${GROT}`; g.fillText((brandLivery(id) ?? '').toUpperCase(), 512, 212, 900);
    return;
  }
  if (id === 'brand.cola_coma' || id === 'brand.shafter') {
    g.fillStyle = ink(id === 'brand.cola_coma' ? '#b8161e' : '#1d2c4a');
    g.font = `italic 900 128px Georgia, serif`; g.fillText(name, 512, 108, 960);
    g.font = `600 36px ${GROT}`; g.fillText((brandLivery(id) ?? '').toUpperCase(), 512, 206, 940);
    return;
  }
  if (id === 'brand.komodo_color') {
    // Kodger Color: burnt orange and cream, a squinting old man's head in a circle (never yellow with red, no lizard)
    const O = '#b4501c', C = '#f0e4c8';
    g.fillStyle = O; g.beginPath(); g.arc(140, 120, 96, 0, Math.PI * 2); g.fill();
    g.fillStyle = C;
    g.beginPath(); g.ellipse(140, 122, 50, 62, 0, 0, Math.PI * 2); g.fill();                                      // head
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(140 + sx * 52, 126, 11, 18, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(140 + sx * 50, 98, 15, 13, 0, 0, Math.PI * 2); g.fill(); } // ears, tufts
    g.strokeStyle = O; g.lineCap = 'round'; g.lineWidth = 6;
    const line = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
    line(104, 118, 116, 111, 130, 119); line(176, 118, 164, 111, 150, 119);                                      // eyes screwed up
    g.lineWidth = 9; line(100, 104, 116, 95, 132, 106); line(180, 104, 164, 95, 148, 106);                       // brows
    g.lineWidth = 4; line(118, 82, 140, 76, 162, 82); line(122, 72, 140, 67, 158, 72);                           // forehead
    g.lineWidth = 5; line(140, 118, 126, 146, 142, 146);                                                         // nose
    g.fillStyle = O; g.beginPath(); g.moveTo(140, 150); g.quadraticCurveTo(108, 152, 104, 170); g.quadraticCurveTo(126, 164, 140, 162); g.quadraticCurveTo(154, 164, 176, 170); g.quadraticCurveTo(172, 152, 140, 150); g.fill(); // mustache
    g.fillStyle = ink(O); g.font = `800 100px ${GROT}`; g.fillText(name, 620, 100, 720);
    g.font = `600 36px ${GROT}`; g.fillText((brandLivery(id) ?? '').toUpperCase(), 620, 196, 720);
    return;
  }
  // hand-lettered: a hand of its own per firm, a drop shade, and a swelled rule under the name
  const col = ink(['#7a1d16', '#1d2c4a', '#2a3d22', '#5a3a1a'][Math.floor(r() * 4)]), k = [...id].reduce((h, c) => h + c.charCodeAt(0), 0) % 3;
  const text = k === 1 ? name : name.toUpperCase();
  g.font = [`italic 800 92px ${GROT}`, 'italic 700 104px Georgia, "Times New Roman", serif', `124px ${GOTHIC}`][k];
  g.fillStyle = col; g.globalAlpha = 0.35; g.fillText(text, 517, 101, 960); g.globalAlpha = 1; g.fillText(text, 512, 96, 960);
  const w = Math.min(960, g.measureText(text).width) * 0.46;
  g.beginPath(); g.moveTo(512 - w, 160); g.quadraticCurveTo(512, 151, 512 + w, 160); g.quadraticCurveTo(512, 169, 512 - w, 160); g.fill();
  g.font = `600 40px ${GROT}`; g.fillText(brandLivery(id) ? `${brandLivery(id)!.toUpperCase()}  •  ${phone.split('•')[1].trim()}` : phone, 512, 206, 940);
}

/** Build the decal meshes for a vehicle. `seed` picks the lettering (unit numbers, routes). */
export function buildDecals(anchors: DecalAnchor[], seed: number, opKind: 'bus' | 'garbage' | 'ladder' | 'other', shared = false, deepCabin = false, paint = 0xffffff): { group: THREE.Group; setLit(on: boolean, cab?: { roof: boolean; offDuty: boolean }): void; dispose(): void } {
  const group = new THREE.Group();
  group.name = 'decals';
  const pc = new THREE.Color(paint), onDark = pc.r * 0.299 + pc.g * 0.587 + pc.b * 0.114 < DARK_PAINT;
  const mats: THREE.Material[] = [], texs: THREE.Texture[] = [], lit: THREE.Mesh[] = [], geos: THREE.BufferGeometry[] = [];
  for (const a of anchors) {
    const s = a.kind === 'operator' ? (opKind === 'bus' ? 1 : 0) : a.kind === 'fireDept' && opKind === 'ladder' ? -1 - seed : a.kind === 'riders' && a.normal[0] < 0 ? seed + 7 : seed; // each side its own riders
    const deep = deepCabin && a.kind === 'riders'; // High/Ultra cabin in depth (its own material, shared sets or not): no flat card to paint
    const { c, emissive } = deep ? { c: canvas(1, 1), emissive: true } : draw(a.kind, s, onDark && a.kind === 'vanSide');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const practical = a.kind === 'hatchIce' || a.kind === 'hatchCoffee'; // a warm bulb that is always on
    const dayLit = a.kind === 'destSign' || a.kind === 'route'; // backlit signs: on by day, brighter with the lamps
    const cabin = a.kind === 'riders' || a.kind === 'busCab'; // the coach's fluorescent cabin: dark by day, a soft glow at night
    let m: THREE.Material;
    if (shared && !deep) m = sharedDecalMaterial(emissive); // one material for every car's decals; the mesh brings its texture
    else if (deep) {
      // High/Ultra: the cabin in depth across to the far side's card (busInterior); the flat card is the fallback
      const cab = busInteriorMaterial(a.w, a.h, Math.abs(a.pos[0]) * 2, [riderRow(s * 3 + 1), riderRow(s * 3 + 2, 0.72)]);
      cab.material.emissiveIntensity = 0;
      mats.push(cab.material); texs.push(...cab.textures); m = cab.material;
    } else {
      const own = new THREE.MeshStandardNodeMaterial({ map: tex, transparent: !emissive, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: emissive });
      if (emissive) { own.emissive = new THREE.Color(0xffffff); own.emissiveMap = tex; own.emissiveIntensity = practical ? 0.55 : dayLit ? DAY_LIT : 0.0; }
      mats.push(own); m = own;
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.h), m);
    if (deep) mesh.userData.ownMat = true;
    else if (shared) { bindTex(mesh, tex); if (emissive) bindNum(mesh, 'objEmis', practical ? 0.55 : dayLit ? DAY_LIT : 0); }
    if (emissive && !practical) { lit.push(mesh); mesh.userData.sign = a.kind; if (a.kind === 'offLamp' || a.kind === 'dutyLamp') mesh.userData.litLevel = 8; if (a.kind === 'taxiSign') mesh.userData.litLevel = 1.6; if (dayLit) mesh.userData.dayLit = true; if (cabin) mesh.userData.litLevel = deep ? BUS_CABIN.nightLit : CABIN_LIT; }
    geos.push(mesh.geometry);
    mesh.position.set(...a.pos);
    mesh.lookAt(a.pos[0] + a.normal[0], a.pos[1] + a.normal[1], a.pos[2] + a.normal[2]);
    mesh.renderOrder = 2;
    group.add(mesh);
    texs.push(tex);
  }
  // geometries are tracked here, not found by walking the group: door lettering is re-parented onto
  // the door pivots (Vehicle), so a group walk missed those and leaked them
  const setLit = (on: boolean, cab?: { roof: boolean; offDuty: boolean }) => {
    for (const l of lit) {
      const k = l.userData.sign, up = on && (k === 'taxiSign' ? !cab || (cab.roof && !cab.offDuty) : k === 'offLamp' || k === 'dutyLamp' ? !!cab?.offDuty : true);
      const v = up ? (l.userData.litLevel ?? 1.2) : l.userData.dayLit ? DAY_LIT : 0;
      if (shared && !l.userData.ownMat) bindNum(l, 'objEmis', v);
      else (l.material as THREE.MeshStandardNodeMaterial).emissiveIntensity = v;
    }
  };
  return { group, setLit, dispose() { for (const m of mats) m.dispose(); for (const t of texs) t.dispose(); for (const g of geos) g.dispose(); } };
}

/**
 * New York passenger plate as issued 1973–80 (the base on the street in 1974): embossed dark-blue
 * serial on reflective orange, a border line, "NEW YORK" centred at the bottom, no slogan, and a
 * bordered (never used) sticker spot at the bottom right; revalidation was a windshield decal.
 * Serials are digits-dash-letters, 12-ABC / 123-ABC (state.ts plateFor). Commercial vehicles use
 * the same base here (their 1974 variants are not verified, so no invented legend).
 * New Jersey (ABC-123): black on buff, N.J. above and GARDEN STATE below, 1959-79. Connecticut (AB-1234): white on blue
 * (its layout is ours: not verified). Every plate has its bolts, road film and a rust run, by its own serial.
 */
export function drawPlate(text: string, _opts: { commercial?: boolean } = {}): HTMLCanvasElement {
  const c = canvas(256, 128), g = c.getContext('2d')!;
  const nj = /^[A-Z]{3}-\d{3}$/.test(text), ct = /^[A-Z]{2}-\d{4}$/.test(text);
  const INK = nj ? '#15130f' : ct ? '#dfe3e4' : '#1c2850';
  g.fillStyle = nj ? '#cfbd8e' : ct ? '#22417c' : '#e08a2a'; g.fillRect(0, 0, 256, 128);
  if (!nj && !ct) { // reflective sheeting sheen
    const sh = g.createLinearGradient(0, 0, 256, 128); sh.addColorStop(0, 'rgba(255,230,180,0.18)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,50,0,0.12)');
    g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
  }
  g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(7, 7, 242, 114);
  if (!nj && !ct) { g.lineWidth = 2; g.strokeRect(206, 96, 36, 20); } // sticker spot (unused in New York)
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${nj ? 66 : 78}px ${GOTHIC}`; g.fillText(text, 128, nj ? 65 : 58, 232);
  g.font = `700 17px ${GROT}`; g.fillText(nj ? 'GARDEN STATE' : ct ? 'CONNECTICUT' : 'NEW YORK', 128, 107);
  if (nj) { g.font = `700 15px ${GROT}`; g.fillText('N.J.', 128, 22); }
  // road film from below, two bolts at the top, a rust run under one of them
  let h = 7; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const film = g.createLinearGradient(0, 128, 0, 20), k = 0.12 + (h % 100) / 260;
  film.addColorStop(0, `rgba(58,48,36,${k})`); film.addColorStop(1, 'rgba(58,48,36,0)'); g.fillStyle = film; g.fillRect(0, 0, 256, 128);
  for (const [x, on] of [[50, h & 1], [206, h & 2]] as const) {
    if (on) { const run = g.createLinearGradient(0, 18, 0, 70); run.addColorStop(0, 'rgba(96,48,20,0.6)'); run.addColorStop(1, 'rgba(96,48,20,0)'); g.fillStyle = run; g.fillRect(x - 3, 18, 6, 52); }
    g.fillStyle = '#4c4840'; g.beginPath(); g.arc(x, 18, 6, 0, 7); g.fill(); g.fillStyle = '#8b867a'; g.beginPath(); g.arc(x - 1, 17, 3.4, 0, 7); g.fill();
  }
  return c;
}
