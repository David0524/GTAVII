import { rng } from './rng';
import { LETTER, paintSideLay, seeded, skinLay } from './boxSkin';
import { brandLivery, brandName, FLEET_LIVERIES } from '../brands';

/**
 * A truck's painted side: sheets, rivets, rails and the firm's lettering. No page needed, so the vehicle worker paints it
 * too (sidePaint.ts); fonts are the project's OFL period faces.
 */
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Canvas = HTMLCanvasElement | OffscreenCanvas;
export const GOTHIC = '"T74 Heros Cn", "Arial Narrow", Impact, sans-serif';
export const GROT = '"Libre Franklin", Helvetica, Arial, sans-serif';
/** The faces the lettering is set in (public/fonts, the interface's own): family, file, weights. */
export const FACES: [string, string, FontFaceDescriptors?][] = [
  ['T74 Heros Cn', 'T74HerosCn-700.woff2', { weight: '700' }], ['T74 Cursor', 'T74Cursor-400.woff2'], ['Libre Franklin', 'LibreFranklin-500-900.woff2', { weight: '500 900' }],
];
export type SideKind = 'boxSide' | 'vanSide';
/** The livery is picked as the instanced trucks pick theirs (fleetLiveryIndex); lettering first, the years over it. */
export function paintFleetSide(kind: SideKind, seed: number, onDark: boolean, canvas: (w: number, h: number) => Canvas): Canvas {
  const k = kind === 'boxSide' ? 'box' : 'van', W = k === 'box' ? 1536 : 1280, H = k === 'box' ? 644 : 366, l = LETTER[k];
  const c = canvas(W, H), g = c.getContext('2d') as Ctx, r2 = rng(seed * 7919 + 'fleet'.length), t = canvas(1024, 256), tg = t.getContext('2d') as Ctx;
  const id = FLEET_LIVERIES[Math.floor(r2() * FLEET_LIVERIES.length)];
  fleetLivery(tg, id, r2, onDark); signWriterWear(tg, 1024, 256, r2);
  g.drawImage(t, l.x * W, l.y * H, l.w * W, l.h * H);
  const L = k === 'box' ? 5.8 : 4.64, D = k === 'box' ? 2.43 : 1.33;
  g.scale(W / L, H / D); paintSideLay(g as CanvasRenderingContext2D, L, D, k, () => seeded(k === 'box' ? 41 : 97), skinLay(seed));
  return c;
}

/**
 * Painted fleet numbers: only 555-0100..0199 is reserved for fiction, so liveries draw from that block,
 * skipping narrative's allocations (0100 0105 0109 0122 0131 0133 0147 0151 0168 0176) and 0199 (subway ad).
 */
const NARRATIVE_LINES = new Set([100, 105, 109, 122, 131, 133, 147, 151, 168, 176, 199]);
const LIVERY_LINES = Array.from({ length: 100 }, (_, k) => 100 + k).filter((n) => !NARRATIVE_LINES.has(n));
/** Paint darker than this (linear luminance) takes cream lettering. */
export const DARK_PAINT = 0.18;
export function fleetLivery(g: Ctx, id: string, r: () => number, onDark = false) {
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


/**
 * Sign-writer enamel after a few years of washes (oversight): the lettering a touch faded toward the base, pin chips
 * and short horizontal scuffs at loading height, and the odd brushed-out edge. Only removes paint (destination-out).
 */
export function signWriterWear(g: Ctx, W: number, H: number, r: () => number) {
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

