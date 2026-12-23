/**
 * Painted fronts for the slice's hero shops (gen/sliceHero.ts), art ids '*.shop_<kind>', text = seed or 'a|b|c' rows:
 *   snacks     a clip strip of chip and nut bags (cut out)          candy     an open counter display of candy bars
 *   board      a menu / price board, rows 'ITEM~price'              hair      a framed salon photograph of a 1974 set
 *   pegboard   a pegboard panel hung with pledged tools and cameras  brass     horns, clocks, straps and cases on hooks
 *   guitars    guitars hung by the neck (cut out)
 *   salon      a shelf of salon products, packed (cut out)          racks     newspapers and magazines, faces out
 * Drawn at the caller's size (long edge, 512 px at most); generic trade words only, no brands. Deterministic from the text.
 */
type G = CanvasRenderingContext2D;
const FONT = '"Arial Narrow", "Helvetica Neue Condensed", Helvetica, Arial, sans-serif';
export const isShopArt = (art: string) => /\.shop_[a-z]+/.test(art);

export function drawShopArt(art: string, text: string, aspect: number, M = 512): HTMLCanvasElement {
  const kind = /\.shop_([a-z]+)/.exec(art)![1], W = Math.round(aspect >= 1 ? M : M * aspect), H = Math.round(aspect >= 1 ? M / aspect : M);
  const cv = document.createElement('canvas'); cv.width = Math.max(16, W); cv.height = Math.max(16, H); const g = cv.getContext('2d')!;
  let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const R = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 16777216; };
  (PAINT[kind] ?? PAINT.board)(g, cv.width, cv.height, R, text); return cv;
}
/** The 3D goods within reach of the player (gen/sliceHero.ts realGoods): shape, front or label, size in metres, colours. The
 *  gen builds the body in `c`; 'shop_pack' with text = the index paints the front. Generic goods, three registered brands. */
export interface Pack { k: 'box' | 'can' | 'jar' | 'bottle'; t: string; b?: string; c: string; ink: string; w: number; h: number; pic: string }
export const PACKS: Pack[] = [
  { k: 'box', t: 'CORN CRUNCHIES', c: '#c4291b', ink: '#f7e2a0', w: 0.19, h: 0.28, pic: '#e8b84a' }, { k: 'box', t: 'CRACKERS', c: '#d8a432', ink: '#7a1c14', w: 0.15, h: 0.22, pic: '#c98a3c' }, { k: 'box', t: 'SOAP POWDER', c: '#2a5c98', ink: '#f6efdc', w: 0.17, h: 0.24, pic: '#e4eef4' }, { k: 'box', t: 'LONG GRAIN RICE', c: '#e2d6b4', ink: '#a02a1c', w: 0.12, h: 0.18, pic: '#f4eedc' }, { k: 'box', t: 'PANCAKE MIX', c: '#ece2c6', ink: '#24507e', w: 0.14, h: 0.2, pic: '#c8873a' }, { k: 'box', t: 'TEA BAGS', c: '#2f6a48', ink: '#f2e4b4', w: 0.15, h: 0.1, pic: '#b06a2a' }, { k: 'box', t: 'SPAGHETTI', c: '#254a86', ink: '#f6e7b0', w: 0.09, h: 0.26, pic: '#e6bf5a' }, { k: 'box', t: 'BAKING SODA', c: '#d8742a', ink: '#fbf0d6', w: 0.08, h: 0.12, pic: '#f3ead2' },
  { k: 'can', t: 'TOMATOES', b: 'DEL VISTA', c: '#a8a69e', ink: '#1f5a34', w: 0.1, h: 0.115, pic: '#c8301e' }, { k: 'can', t: 'BLACK BEANS', b: 'DEL VISTA', c: '#a8a69e', ink: '#7a1c14', w: 0.075, h: 0.11, pic: '#2a1c1a' }, { k: 'can', t: 'CLING PEACHES', b: 'DEL VISTA', c: '#a8a69e', ink: '#1f5a34', w: 0.1, h: 0.115, pic: '#e89a34' }, { k: 'can', t: 'GARDEN PEAS', c: '#a8a69e', ink: '#f2ead0', w: 0.075, h: 0.11, pic: '#5c9a3a' }, { k: 'can', t: 'CHICKEN SOUP', c: '#a8a69e', ink: '#a8241a', w: 0.067, h: 0.1, pic: '#e0b050' }, { k: 'can', t: 'EVAP. MILK', c: '#a8a69e', ink: '#24507e', w: 0.075, h: 0.1, pic: '#f2ecdc' }, { k: 'can', t: 'COFFEE', c: '#8a2018', ink: '#f4e4b8', w: 0.13, h: 0.15, pic: '#5a2f16' }, { k: 'can', t: 'TUNA', c: '#a8a69e', ink: '#1c4a78', w: 0.085, h: 0.045, pic: '#7aa8bc' },
  { k: 'jar', t: 'MAYONNAISE', c: '#ece6d0', ink: '#24507e', w: 0.09, h: 0.15, pic: '#f3e9b0' }, { k: 'jar', t: 'GRAPE JELLY', c: '#4a1c40', ink: '#5a2450', w: 0.08, h: 0.12, pic: '#6a2c62' }, { k: 'jar', t: 'DILL PICKLES', c: '#6f7a34', ink: '#2f5a2c', w: 0.1, h: 0.17, pic: '#7d9440' }, { k: 'jar', t: 'MUSTARD', c: '#d0a01e', ink: '#8a1c14', w: 0.07, h: 0.11, pic: '#e6b830' },
  { k: 'bottle', t: 'KETCHUP', b: 'KETCHWELL', c: '#96180f', ink: '#96180f', w: 0.06, h: 0.24, pic: '#c8301e' }, { k: 'bottle', t: 'CIDER VINEGAR', c: '#a8702a', ink: '#5a2c14', w: 0.075, h: 0.26, pic: '#c88a3a' }, { k: 'bottle', t: 'CORN OIL', c: '#d8a93a', ink: '#8a1c14', w: 0.08, h: 0.27, pic: '#e8c04a' }, { k: 'bottle', t: 'BLEACH', c: '#e4e2da', ink: '#24507e', w: 0.11, h: 0.27, pic: '#7aa8d0' },
];
const pick = <T,>(R: () => number, a: T[]) => a[Math.floor(R() * a.length)];
function word(g: G, t: string, x: number, y: number, w: number, px: number, col: string, style = 'bold') { g.font = `${style} ${Math.max(5, px)}px ${FONT}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(t).width; g.save(); g.translate(x, y); if (m > w) g.scale(w / m, 1); g.fillText(t, 0, 0); g.restore(); }
/** a rounded body lit from the upper left, with a dark core on the far side */
function body(g: G, x: number, y: number, w: number, h: number, col: string, r = 2) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill();
  const s = g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, 'rgba(0,0,0,.3)'); s.addColorStop(.25, 'rgba(255,255,255,.22)'); s.addColorStop(.5, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = s; g.fill();
}
const shadow = (g: G, b = 5) => { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = b; g.shadowOffsetX = b * .5; g.shadowOffsetY = b * .7; };
const flat = (g: G) => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = g.shadowOffsetY = 0; };

const PAINT: Record<string, (g: G, W: number, H: number, R: () => number, text: string) => void> = {
  snacks(g, W, H, R) {
    const n = 6, bh = H / n; g.fillStyle = '#8a8880'; g.fillRect(W * .47, 0, W * .06, H);
    const K: [string, string, string][] = [['POTATO CHIPS', '#c22a1c', '#f3d44c'], ['PRETZELS', '#26507e', '#f0e6c8'], ['CORN CHIPS', '#d9902a', '#7a1a10'], ['PEANUTS', '#7a5226', '#f3e2a8'], ['CHEESE PUFFS', '#e0b02c', '#b02a18'], ['PORK RINDS', '#8c2a3c', '#f4ead0']];
    for (let i = 0; i < n; i++) {
      const [t, a, b] = K[Math.floor(R() * K.length)], y = i * bh + bh * .05, w = W * (.84 + R() * .1), x = (W - w) / 2, hh = bh * .9;
      g.save(); g.translate(W / 2, y + hh / 2); g.rotate((R() - .5) * .09); g.translate(-W / 2, -(y + hh / 2));
      g.beginPath(); g.moveTo(x, y); for (let q = 0; q <= 10; q++) g.lineTo(x + w * q / 10, y + (q % 2) * hh * .025); g.quadraticCurveTo(x + w * 1.02, y + hh / 2, x + w, y + hh); for (let q = 10; q >= 0; q--) g.lineTo(x + w * q / 10, y + hh - (q % 2) * hh * .025); g.quadraticCurveTo(x - w * .02, y + hh / 2, x, y); g.fillStyle = a; g.fill(); g.clip();
      g.fillStyle = b; g.beginPath(); g.ellipse(W / 2, y + hh * .42, w * .42, hh * .2, 0, 0, 7); g.fill(); word(g, t, W / 2, y + hh * .43, w * .72, hh * .17, a);
      for (let c = 0; c < 7; c++) { g.fillStyle = `rgba(${225 + R() * 30},${170 + R() * 40},80,.9)`; g.beginPath(); g.ellipse(x + w * (.2 + R() * .6), y + hh * (.7 + R() * .16), w * .09, hh * .05, R() * 3, 0, 7); g.fill(); }
      for (let f = 0; f < 6; f++) { g.strokeStyle = f % 2 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.28)'; g.lineWidth = W * .02; const fx = x + w * R(); g.beginPath(); g.moveTo(fx, y); g.lineTo(fx + (R() - .5) * w * .3, y + hh * (.15 + R() * .25)); g.stroke(); }   // foil creases
      g.restore();
    }
  },
  pack(g, W, H, R, text) {
    const p = PACKS[+text] ?? PACKS[0], box = p.k === 'box', pale = box ? p.c : p.k === 'can' && /^#[ef]/.test(p.ink) ? p.pic : p.k === 'can' && p.t === 'COFFEE' ? p.c : '#ece0c0', u = Math.min(W, H);
    g.fillStyle = pale; g.fillRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (!box) { g.fillStyle = p.ink === '#f2ead0' ? '#24522c' : p.ink; g.fillRect(0, 0, W, H * .09); g.fillRect(0, H * .91, W, H * .09); }
    const cx = W / 2, py = H * (H > W * 1.1 ? .66 : .68), pr = u * (H > W * 1.1 ? .3 : .24);   // the picture: a heap, bowl or cup of the thing itself
    if (box) { g.fillStyle = 'rgba(255,248,225,.92)'; g.beginPath(); g.ellipse(cx, py + pr * .1, W * .42, pr * 1.05, 0, 0, 7); g.fill(); }
const blob = (x: number, y: number, rx: number, ry: number, a: number, c: string) => { const r = Math.max(rx, ry), b = g.createRadialGradient(x - r * .3, y - r * .4, r * .05, x, y, r * 1.05); b.addColorStop(0, '#fff3d4'); b.addColorStop(.3, c); b.addColorStop(1, 'rgba(30,12,2,.85)'); g.fillStyle = b; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
    if (/PANCAKE/.test(p.t)) { for (let i = 0; i < 5; i++) blob(cx, py + pr * (.55 - i * .24), pr * 1.05, pr * .26, 0, i === 4 ? '#d89a4a' : p.pic); g.fillStyle = '#f6e08a'; g.fillRect(cx - pr * .17, py - pr * .58, pr * .34, pr * .18); }
    else if (/CRACKERS/.test(p.t)) for (let i = 0; i < 6; i++) { g.save(); g.translate(cx + (i - 2.5) * pr * .36, py + (i % 2) * pr * .2); g.rotate((R() - .5) * .8); g.fillStyle = '#7a4a18'; g.fillRect(-pr * .33, -pr * .31, pr * .7, pr * .7); g.fillStyle = '#e0b060'; g.fillRect(-pr * .35, -pr * .35, pr * .7, pr * .7); g.fillStyle = '#8a5a24'; for (let q = 0; q < 9; q++) g.fillRect(-pr * .24 + (q % 3) * pr * .22, -pr * .24 + Math.floor(q / 3) * pr * .22, pr * .05, pr * .05); g.restore(); }
    else if (/TEA|COFFEE|SOUP/.test(p.t)) { blob(cx, py + pr * .5, pr * 1.05, pr * .2, 0, '#d8d2c2'); g.fillStyle = '#efe9da'; g.beginPath(); g.moveTo(cx - pr * .8, py - pr * .35); g.quadraticCurveTo(cx - pr * .7, py + pr * .55, cx, py + pr * .55); g.quadraticCurveTo(cx + pr * .7, py + pr * .55, cx + pr * .8, py - pr * .35); g.fill(); blob(cx, py - pr * .35, pr * .8, pr * .2, 0, p.pic); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = pr * .07; for (const q of [-.3, .05, .4]) { g.beginPath(); g.moveTo(cx + pr * q, py - pr * .55); g.quadraticCurveTo(cx + pr * (q + .2), py - pr * .8, cx + pr * q, py - pr * 1.05); g.stroke(); } }
    else if (/SPAGHETTI/.test(p.t)) { g.lineWidth = Math.max(1, pr * .07); for (let i = 0; i < 40; i++) { g.strokeStyle = R() < .5 ? p.pic : '#b8862c'; g.beginPath(); g.ellipse(cx + (R() - .5) * pr * .5, py + (R() - .5) * pr * .4, pr * (.3 + R() * .55), pr * (.15 + R() * .35), R() * 3, 0, 5); g.stroke(); } }
    else if (/SOAP|BLEACH|SODA|MILK/.test(p.t)) { g.fillStyle = p.k === 'box' ? '#e8a020' : p.ink; g.beginPath(); for (let i = 0; i < 24; i++) { const q = i / 24 * 6.283, r = pr * (i % 2 ? .62 : 1.08); g.lineTo(cx + Math.cos(q) * r, py + Math.sin(q) * r * .8); } g.fill(); word(g, /MILK/.test(p.t) ? 'RICH' : 'NEW!', cx, py, pr * 1.1, pr * .5, '#fff8e4'); }
    else { const small = /RICE|MUSTARD|MAYO|OIL|VINEGAR/.test(p.t), big = /TOMATO|PEACH|PICKLE/.test(p.t); for (let i = 0, n = small ? 90 : big ? 9 : 30; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * pr, r = pr * (small ? .07 : big ? .38 : .17) * (.85 + R() * .35); blob(cx + Math.cos(a) * d * (big ? .85 : 1.2), py + Math.sin(a) * d * (big ? .42 : .62), r, r * (/PICKLE/.test(p.t) ? .4 : .85), a, p.pic); } }
    const ws = p.t.split(' '), top = H * (box ? .07 : .13), lh = Math.min(H * (H > W * 1.1 ? .17 : .2), W * .3); if (p.b) word(g, p.b, cx, top + lh * .28, W * .8, lh * .5, p.ink === '#f2ead0' ? '#fff' : '#8a1c14');
    ws.forEach((t, i) => { const y = top + (p.b ? lh * .62 : 0) + lh * (i + .5); g.save(); g.lineWidth = lh * .1; word(g, t, cx, y, W * .88, lh * .98, p.ink); g.restore(); });
    word(g, box ? 'NET WT. 16 OZ.' : 'NET WT. 14 OZ.', cx, H * (box ? .955 : .87), W * .6, H * .045, p.ink); if (box) { g.fillStyle = '#c8301e'; g.beginPath(); g.arc(W * .82, H * .9, u * .09, 0, 7); g.fill(); word(g, pick(R, ['39c', '49c', '59c']), W * .82, H * .9, u * .15, u * .08, '#fff'); }
    for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,250,235' : '40,25,10'},${.12 + R() * .15})`; g.lineWidth = 1; const x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * W * .3, y + (R() - .5) * H * .2); g.stroke(); }   // handling
  },
  candy(g, W, H, R) {
    const T = ['CARAMEL', 'NOUGAT', 'MINTS', 'LICORICE', 'PEANUT BAR', 'TAFFY', 'GUM', 'COCONUT'], C = ['#7a2418', '#264a80', '#2f6e42', '#c8902a', '#59306a', '#b8b2a2'];
    g.fillStyle = '#2b1b12'; g.fillRect(0, 0, W, H); const n = Math.max(2, Math.round(W / H * 2.2)), cw = W / n;
    for (let i = 0; i < n; i++) { const col = pick(R, C), t = pick(R, T), x = i * cw + 2, w = cw - 4;
      for (let r = 3; r >= 0; r--) { const y = H * (.06 + r * .13); body(g, x + w * .05, y, w * .9, H * .3, col, 3); word(g, t, x + w / 2, y + H * .065, w * .78, H * .1, '#f4ead0'); }
      body(g, x, H * .62, w, H * .38, '#e6dcc0', 1); g.fillStyle = col; g.fillRect(x, H * .66, w, H * .16); word(g, t, x + w / 2, H * .74, w * .9, H * .13, '#f8f0da'); word(g, pick(R, ['10c', '15c', '2 / 25c']), x + w / 2, H * .91, w * .8, H * .12, '#a01c14'); }
  },
  board(g, W, H, R, text) {
    const rows = text.split('|'), dark = /^#/.test(rows[0]); const title = rows.shift()!.replace(/^#/, '');
    g.fillStyle = dark ? '#191a17' : '#d9cfb0'; g.fillRect(0, 0, W, H); g.strokeStyle = dark ? '#6a5a3a' : '#7a2418'; g.lineWidth = H * .02; g.strokeRect(H * .03, H * .03, W - H * .06, H - H * .06);
    const lh = (H * .9) / (rows.length + 1.5), ink = dark ? '#e6e2d2' : '#2a2620'; word(g, title, W / 2, H * .06 + lh * .7, W * .86, lh * .95, dark ? '#d8a83c' : '#8e1c14');
    rows.forEach((r, i) => { const [a, b] = r.split('~'), y = H * .06 + lh * (i + 1.95), px = lh * .66; g.font = `bold ${px}px ${FONT}`; g.fillStyle = ink; g.textBaseline = 'middle'; g.textAlign = b ? 'left' : 'center'; const mw = W * (b ? .6 : .86), m = g.measureText(a).width; g.save(); g.translate(b ? W * .07 : W / 2, y); if (m > mw) g.scale(mw / m, 1); g.fillText(a, 0, 0); g.restore(); if (b) { g.textAlign = 'right'; g.fillText(b, W * .93, y); } });
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,40,15,${R() * .07})`; g.beginPath(); g.arc(R() * W, R() * H, R() * H * .16, 0, 7); g.fill(); }
  },
  hair(g, W, H, R) {
    const bw = R() < .45, bg = bw ? ['#a8a59c', '#55534e'] : pick(R, [['#c79a5a', '#6a4020'], ['#7f9a96', '#2e4644'], ['#c58a7a', '#6a322a']]), hair = bw ? pick(R, ['#1c1b1a', '#c2bfb6', '#5a5853']) : pick(R, ['#2a1710', '#7a4420', '#c89a4e', '#15100e', '#8e3a1c']), skin = bw ? pick(R, ['#c9c5bb', '#8b8880']) : pick(R, ['#dcab86', '#a06c48', '#6b432b', '#e6bd9c']);
    g.fillStyle = '#2a2018'; g.fillRect(0, 0, W, H); const m = W * .05; g.save(); g.beginPath(); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip();
    const b = g.createRadialGradient(W * .38, H * .3, 0, W * .5, H * .5, H * .7); b.addColorStop(0, bg[0]); b.addColorStop(1, bg[1]); g.fillStyle = b; g.fillRect(0, 0, W, H);
    const cx = W * .5, cy = H * .44, r = W * .19, st = Math.floor(R() * 4);
    g.fillStyle = hair; g.beginPath();   // the back of the hair: an afro, a shag, a bouffant, long and parted
    if (st === 0) for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.moveTo(cx, cy); g.arc(cx + Math.cos(a) * r * 1.15, cy - r * .3 + Math.sin(a) * r * 1.1, r * .62, 0, 7); }
    else if (st === 1) { for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, q = i / 26; g.moveTo(cx + s * r * .5, cy - r); g.quadraticCurveTo(cx + s * r * (1.5 + R() * .3), cy + r * (q - .3), cx + s * r * (1.1 + q * .5), cy + r * (.4 + q * 1.8)); g.quadraticCurveTo(cx + s * r * .9, cy + r * q, cx + s * r * .4, cy - r); } g.moveTo(cx + r * 1.2, cy - r * .4); g.arc(cx, cy - r * .4, r * 1.2, 0, 7); }
    else if (st === 2) { g.ellipse(cx, cy - r * .85, r * 1.45, r * 1.35, 0, 0, 7); g.moveTo(cx + r * 1.7, cy + r * .5); g.ellipse(cx, cy + r * .3, r * 1.5, r * .9, 0, 0, 7); }
    else { g.ellipse(cx, cy - r * .2, r * 1.35, r * 1.4, 0, 0, 7); g.rect(cx - r * 1.35, cy - r * .2, r * 2.7, H * .42); }
    g.fill(); g.fillStyle = skin; g.fillRect(cx - r * .38, cy + r * .7, r * .76, r * 1.1); g.beginPath(); g.ellipse(cx, H * 1.0, W * .4, H * .24, 0, 0, 7); g.fillStyle = bw ? '#e4e0d6' : pick(R, ['#7a2430', '#e8d8b4', '#2c4a50']); g.fill();
    g.fillStyle = skin; g.beginPath(); g.ellipse(cx, cy, r * .86, r * 1.14, 0, 0, 7); g.fill(); const sh = g.createLinearGradient(cx - r, 0, cx + r, 0); sh.addColorStop(0, 'rgba(255,240,215,.22)'); sh.addColorStop(.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = sh; g.fill();
    for (const s of [-1, 1]) { g.fillStyle = '#231a16'; g.beginPath(); g.ellipse(cx + s * r * .36, cy - r * .08, r * .17, r * .07, 0, 0, 7); g.fill(); g.strokeStyle = '#231a16'; g.lineWidth = r * .05; g.beginPath(); g.arc(cx + s * r * .36, cy + r * .02, r * .32, 3.9, 5.5); g.stroke(); }
    g.strokeStyle = 'rgba(70,30,20,.5)'; g.beginPath(); g.moveTo(cx + r * .04, cy); g.lineTo(cx + r * .1, cy + r * .36); g.stroke(); g.fillStyle = bw ? '#4a4642' : '#9c3430'; g.beginPath(); g.ellipse(cx, cy + r * .62, r * .25, r * .09, 0, 0, 7); g.fill();
    g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy - r * .95, r * 1.0, r * .5, st === 1 ? .25 : 0, 0, 7); g.fill();   // the fringe
    g.lineWidth = 1; for (let i = 0; i < 90; i++) { const a = -3.14 * R(), q = r * (1 + R() * .55); g.strokeStyle = R() < .5 ? 'rgba(255,235,200,.13)' : 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(cx, cy - r * .3, q, a, a + .35); g.stroke(); }
    g.restore(); const gl = g.createLinearGradient(0, 0, W, H); gl.addColorStop(.2, 'rgba(255,255,255,0)'); gl.addColorStop(.32, 'rgba(255,255,255,.14)'); gl.addColorStop(.42, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(m, m, W - 2 * m, H - 2 * m);
  },
  pegboard(g, W, H, R) {
    g.fillStyle = '#8d7352'; g.fillRect(0, 0, W, H); const p = H / 26; g.fillStyle = '#3b2c1c'; for (let y = p / 2; y < H; y += p) for (let x = p / 2; x < W; x += p) { g.beginPath(); g.arc(x, y, p * .13, 0, 7); g.fill(); }
    const cell = H / 3; for (let r = 0; r < 3; r++) for (let x = cell * .5; x < W - cell * .3; x += cell * (.62 + R() * .3)) {
      const y = cell * (r + .5), u = cell * .42; g.save(); g.translate(x, y); g.rotate((R() - .5) * .12); shadow(g);
      const steel = '#9a9a94', wd = pick(R, ['#8a5428', '#a8682e', '#6a3a1c']);
      switch (Math.floor(R() * 7)) {
        case 0: g.fillStyle = steel; g.beginPath(); g.moveTo(-u, -u * .12); g.lineTo(u * .5, -u * .3); g.lineTo(u * .5, u * .34); g.lineTo(-u, u * .08); g.fill(); flat(g); body(g, u * .4, -u * .36, u * .5, u * .74, wd, u * .15); break;                 // handsaw
        case 1: body(g, -u * .08, -u * .5, u * .16, u * 1.4, wd, 3); body(g, -u * .4, -u * .74, u * .8, u * .3, '#4c4c4a', 3); break;                                                                    // hammer
        case 2: body(g, -u * .6, -u * .5, u * 1.0, u * .42, pick(R, ['#7a7c78', '#8e2a1c', '#2c5a4a']), 6); flat(g); body(g, u * .36, -u * .4, u * .42, u * .2, steel, 1); body(g, -u * .42, -u * .1, u * .28, u * .7, '#262422', 4); break;   // drill
        case 3: body(g, -u * .62, -u * .36, u * 1.24, u * .74, '#1d1c1b', 5); flat(g); body(g, -u * .62, -u * .36, u * 1.24, u * .2, '#b0aea6', 3); g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(0, u * .08, u * .32, 0, 7); g.fill(); g.strokeStyle = '#a8a69e'; g.lineWidth = u * .06; g.stroke(); g.fillStyle = 'rgba(120,150,190,.6)'; g.beginPath(); g.arc(-u * .1, -u * .02, u * .1, 0, 7); g.fill(); break;   // camera
        case 4: g.strokeStyle = steel; g.lineWidth = u * .13; for (let q = -3; q <= 3; q++) { g.beginPath(); g.moveTo(q * u * .22, -u * .6); g.lineTo(q * u * .22, u * (.7 - Math.abs(q) * .1 - q * .05)); g.stroke(); } break;                      // wrenches
        case 5: g.strokeStyle = pick(R, ['#b86a1c', '#1c1b1a', '#7a2418']); g.lineWidth = u * .09; for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(0, 0, u * (.5 - q * .05), u * (.62 - q * .07), .1 * q, 0, 7); g.stroke(); } break;      // cord
        default: body(g, -u * .5, -u * .5, u * .44, u * .95, '#201f1e', 6); body(g, u * .06, -u * .5, u * .44, u * .95, '#201f1e', 6); flat(g); g.fillStyle = '#3e4a5c'; for (const s of [-.28, .28]) { g.beginPath(); g.arc(u * s, u * .36, u * .17, 0, 7); g.fill(); }   // binoculars
      }
      flat(g); g.restore(); g.fillStyle = '#e6dcb6'; g.fillRect(x + u * .3, y + u * .55, u * .4, u * .26); g.fillStyle = '#5a2018'; g.font = `bold ${u * .22}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(4 + Math.floor(R() * 40)), x + u * .5, y + u * .69);   // the tag
    }
  },
  brass(g, W, H, R) {
    const bk = g.createLinearGradient(0, 0, 0, H); bk.addColorStop(0, '#3a2c22'); bk.addColorStop(1, '#241a14'); g.fillStyle = bk; g.fillRect(0, 0, W, H); g.fillStyle = '#5a4230'; g.fillRect(0, H * .06, W, H * .03); g.fillRect(0, H * .55, W, H * .03);
    const gold = (x: number, w: number) => { const l = g.createLinearGradient(x - w, 0, x + w, 0); l.addColorStop(0, '#6a4614'); l.addColorStop(.35, '#f0cf74'); l.addColorStop(.6, '#b8862c'); l.addColorStop(1, '#4e320e'); return l; };
    for (let x = H * .16; x < W - H * .1; x += H * (.24 + R() * .06)) { const s = H * .17; g.save(); g.translate(x, H * .1); shadow(g, 6);
      const k = Math.floor(R() * 4);
      if (k === 0) { g.strokeStyle = gold(0, s * .5); g.lineCap = 'round'; g.lineWidth = s * .16; g.beginPath(); g.moveTo(s * .2, 0); g.lineTo(-s * .06, s * .2); g.stroke(); g.lineWidth = s * .26; g.beginPath(); g.moveTo(-s * .06, s * .25); g.lineTo(-s * .06, s * 1.5); g.stroke(); g.lineWidth = s * .36; g.beginPath(); g.arc(s * .24, s * 1.6, s * .3, 3.14, 0, true); g.stroke(); g.fillStyle = gold(s * .54, s * .36); g.beginPath(); g.moveTo(s * .38, s * 1.55); g.lineTo(s * .2, s * .9); g.lineTo(s * .95, s * .82); g.lineTo(s * .72, s * 1.6); g.fill(); flat(g); g.fillStyle = '#f6e2a0'; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(-s * .06, s * (.45 + q * .17), s * .07, 0, 7); g.fill(); } }   // saxophone
      else if (k === 1) { g.strokeStyle = gold(0, s * .4); g.lineWidth = s * .1; g.beginPath(); g.roundRect(-s * .22, s * .5, s * .44, s * .85, s * .2); g.stroke(); g.beginPath(); g.moveTo(-s * .12, 0); g.lineTo(-s * .12, s * 1.4); g.stroke(); g.fillStyle = gold(-s * .12, s * .4); g.beginPath(); g.moveTo(-s * .18, s * 1.3); g.lineTo(-s * .06, s * 1.3); g.lineTo(s * .22, s * 1.85); g.lineTo(-s * .46, s * 1.85); g.fill(); }   // trumpet
      else if (k === 2) { body(g, -s * .5, s * .3, s, s * 1.25, pick(R, ['#17151a', '#4a2418', '#2c3440']), s * .3); flat(g); g.strokeStyle = 'rgba(210,190,150,.5)'; g.lineWidth = 2; g.strokeRect(-s * .4, s * .45, s * .8, s * .95); body(g, -s * .1, s * .22, s * .2, s * .14, '#b89a4a', 1); }   // instrument case
      else { g.fillStyle = '#6a4224'; g.beginPath(); g.arc(0, s * .7, s * .56, 0, 7); g.fill(); body(g, -s * .24, s * 1.15, s * .48, s * .62, '#6a4224', 4); flat(g); g.fillStyle = '#e8dfc4'; g.beginPath(); g.arc(0, s * .7, s * .43, 0, 7); g.fill(); g.strokeStyle = '#1c1814'; g.lineWidth = s * .05; const a = R() * 6; g.beginPath(); g.moveTo(Math.cos(a) * s * .24, s * .7 + Math.sin(a) * s * .24); g.lineTo(0, s * .7); g.lineTo(0, s * .38); g.stroke(); for (let q = 0; q < 12; q++) { const t = q / 12 * 6.283; g.fillStyle = '#1c1814'; g.fillRect(Math.cos(t) * s * .36 - 1.5, s * .7 + Math.sin(t) * s * .36 - 1.5, 3, 3); } }   // pendulum clock
      flat(g); g.restore(); }
    for (let x = H * .08; x < W - H * .16;) { const w = H * (.14 + R() * .16), hh = H * (.16 + R() * .17), y = H * .97 - hh; shadow(g, 4); const c = pick(R, ['#26282a', '#5e3a22', '#8a8478', '#70261c', '#31465a']); body(g, x, y, w, hh, c, 4); flat(g); const t = R();
      if (t < .4) { g.fillStyle = '#12100e'; for (let q = 0; q < 6; q++) g.fillRect(x + w * .08, y + hh * (.15 + q * .12), w * .5, hh * .05); g.fillStyle = '#d8c890'; g.fillRect(x + w * .64, y + hh * .18, w * .28, hh * .2); g.beginPath(); g.arc(x + w * .78, y + hh * .68, hh * .12, 0, 7); g.fill(); }   // radio
      else if (t < .75) { g.fillStyle = '#3f4c48'; g.beginPath(); g.roundRect(x + w * .08, y + hh * .12, w * .64, hh * .72, 8); g.fill(); g.fillStyle = 'rgba(210,230,225,.2)'; g.fillRect(x + w * .14, y + hh * .18, w * .2, hh * .2); g.fillStyle = '#cfc8b4'; for (const q of [.28, .56]) { g.beginPath(); g.arc(x + w * .86, y + hh * q, w * .06, 0, 7); g.fill(); } }   // portable TV
      else { g.fillStyle = '#c8b070'; g.fillRect(x + w * .44, y + hh * .02, w * .12, hh * .1); g.strokeStyle = 'rgba(255,230,180,.3)'; g.strokeRect(x + 3, y + 3, w - 6, hh - 6); }   // a suitcase
      x += w + H * .015; }
  },
  guitars(g, W, H, R) {
    const n = Math.max(1, Math.round(W / H * 2.7)), cw = W / n;
    for (let i = 0; i < n; i++) { const x = cw * (i + .5), u = H * .155, el = R() < .4, c = el ? pick(R, ['#8e1c14', '#1a1a1c', '#d8c49a', '#23507a']) : pick(R, ['#c07a34', '#8a4a20', '#d8a050', '#5a2c14']);
      g.save(); g.translate(x, H * .02); g.rotate((R() - .5) * .05); shadow(g, 5); body(g, -u * .13, 0, u * .26, u * .7, '#2a1a10', 3); g.fillStyle = '#d8d0b8'; for (let q = 0; q < 3; q++) { g.fillRect(-u * .24, u * (.12 + q * .19), u * .1, u * .08); g.fillRect(u * .14, u * (.12 + q * .19), u * .1, u * .08); }
      body(g, -u * .08, u * .65, u * .16, u * 2.7, '#3a2416', 1); g.beginPath();
      if (el) { g.moveTo(-u * .2, u * 3.5); g.quadraticCurveTo(-u * .75, u * 2.8, -u * .72, u * 3.7); g.quadraticCurveTo(-u * .45, u * 4.3, -u * .85, u * 5.0); g.quadraticCurveTo(-u * .7, u * 6.0, 0, u * 5.95); g.quadraticCurveTo(u * .8, u * 6.0, u * .82, u * 5.0); g.quadraticCurveTo(u * .45, u * 4.3, u * .68, u * 3.6); g.quadraticCurveTo(u * .66, u * 3.0, u * .2, u * 3.5); }
      else { g.moveTo(0, u * 3.15); g.bezierCurveTo(-u * .95, u * 3.05, -u * .95, u * 4.0, -u * .58, u * 4.35); g.bezierCurveTo(-u * 1.35, u * 4.75, -u * 1.15, u * 6.1, 0, u * 6.05); g.bezierCurveTo(u * 1.15, u * 6.1, u * 1.35, u * 4.75, u * .58, u * 4.35); g.bezierCurveTo(u * .95, u * 4.0, u * .95, u * 3.05, 0, u * 3.15); }
      const b = g.createRadialGradient(-u * .25, u * 4.5, 0, 0, u * 4.7, u * 1.7); b.addColorStop(0, 'rgba(255,225,170,.5)'); b.addColorStop(.45, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(20,5,0,.75)'); g.fillStyle = c; g.fill(); flat(g); g.fillStyle = b; g.fill(); g.strokeStyle = '#1c100a'; g.lineWidth = u * .05; g.stroke();
      if (el) { g.fillStyle = '#e8e2d0'; g.beginPath(); g.ellipse(u * .08, u * 4.7, u * .42, u * .75, .2, 0, 7); g.fill(); g.fillStyle = '#1a1816'; for (const q of [4.2, 4.65, 5.05]) g.fillRect(-u * .26, u * q, u * .52, u * .13); } else { g.fillStyle = '#120a06'; g.beginPath(); g.arc(0, u * 4.25, u * .3, 0, 7); g.fill(); g.strokeStyle = '#e8d0a0'; g.lineWidth = u * .04; g.stroke(); g.fillStyle = '#24140a'; g.fillRect(-u * .42, u * 5.2, u * .84, u * .16); }
      body(g, -u * .08, u * 2.9, u * .16, u * (el ? 1.1 : 1.1), '#3a2416', 1); g.strokeStyle = 'rgba(235,230,210,.6)'; g.lineWidth = 1; for (const q of [-.05, 0, .05]) { g.beginPath(); g.moveTo(u * q, u * .5); g.lineTo(u * q, u * 5.25); g.stroke(); } g.restore(); }
  },
  salon(g, W, H, R) {
    const T = ['SHAMPOO', 'SETTING LOTION', 'COLD CREAM', 'WAVE SET', 'CREME RINSE', 'TINT', 'HAIR SPRAY', 'BRILLIANTINE'], C = ['#c86a86', '#e2c25a', '#5a9a90', '#e6ddc8', '#7a4a86', '#c8502c', '#3c6a96'];
    for (let x = 2; x < W - 6;) { const c = pick(R, C), t = pick(R, T), k = Math.floor(R() * 4), run = 2 + Math.floor(R() * 4), dark = c === '#e6ddc8' || c === '#e2c25a' ? '#7a1c34' : '#f8f0de';
      for (let i = 0; i < run && x < W - 6; i++) { const w = H * [.24, .2, .32, .3][k], hh = H * [.86, .92, .42, .62][k], y = H - hh;
        if (k === 1) { body(g, x, y + hh * .12, w, hh * .88, c, 3); body(g, x + w * .14, y, w * .72, hh * .14, '#d8d4c8', 3); } else if (k === 0) { body(g, x, y + hh * .26, w, hh * .74, c, w * .25); body(g, x + w * .3, y, w * .4, hh * .3, '#ece4d0', 2); } else if (k === 2) { body(g, x, y + hh * .3, w, hh * .7, c, 5); body(g, x - 1, y, w + 2, hh * .34, '#e8e2d2', 3); } else body(g, x, y, w, hh, c, 1);
        g.fillStyle = dark; g.globalAlpha = .9; g.fillRect(x + w * .08, y + hh * .5, w * .84, 1.5); g.globalAlpha = 1; word(g, t, x + w / 2, y + hh * .62, w * .84, Math.min(H * .1, w * .42), dark); x += w + 2; }
      if (R() < .15) x += H * .3; }
  },
  racks(g, W, H, R) {
    g.fillStyle = '#1a1512'; g.fillRect(0, 0, W, H); const rows = Math.max(2, Math.round(H / W * 2.4)), rh = H / rows, C = ['#a8241a', '#e0b838', '#22466e', '#e8e0cc', '#33704e', '#d8742a', '#1a1a1c', '#8a3a5a'], T = ['HOME', 'MOTOR', 'SPORT', 'TRUE CRIME', 'SCREEN', 'BRIDE', 'RADIO', 'WEEKEND', 'STYLE', 'BOXING'];
    for (let r = 0; r < rows; r++) { const n = Math.max(3, Math.round(W / rh * 1.25)), w = W / n; for (let i = 0; i < n; i++) { const x = i * w + 2, y = r * rh + rh * .06, ww = w * 1.02, hh = rh * .86, c = pick(R, C), ink = c === '#e8e0cc' || c === '#e0b838' ? '#8e1c14' : '#f4ecd6';
        g.fillStyle = c; g.fillRect(x, y, ww, hh); const s = g.createLinearGradient(x, y, x + ww, y + hh); s.addColorStop(0, pick(R, ['#c89a70', '#7a9aa8', '#b0705a'])); s.addColorStop(1, pick(R, ['#3a241c', '#22323a', '#54302a'])); g.fillStyle = s; g.fillRect(x + ww * .06, y + hh * .26, ww * .88, hh * .56);
        g.fillStyle = pick(R, ['#d8a47e', '#8a5a3c', '#e4bd9a']); g.beginPath(); g.ellipse(x + ww * .5, y + hh * .48, ww * .14, hh * .12, 0, 0, 7); g.fill(); g.fillStyle = pick(R, ['#241612', '#8a5a2a', '#1c2c3c']); g.beginPath(); g.ellipse(x + ww * .5, y + hh * .41, ww * .18, hh * .09, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + ww * .5, y + hh * .82, ww * .3, hh * .22, 0, 3.14, 0); g.fill();
        word(g, pick(R, T), x + ww / 2, y + hh * .13, ww * .86, hh * .19, ink); for (let q = 0; q < 2; q++) { g.fillStyle = ink; g.globalAlpha = .75; g.fillRect(x + ww * .1, y + hh * (.87 + q * .06), ww * (.4 + R() * .4), hh * .025); g.globalAlpha = 1; } }
      g.fillStyle = '#8a8880'; g.fillRect(0, (r + 1) * rh - rh * .2, W, 2); }
  },
};
