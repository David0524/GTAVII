/**
 * The whole side of a vending van (ice cream, coffee) as one see-through picture over its painted box: sheet seams with
 * their rivets, the rub rail, lettering, a price board and stickers beside the hatch, rust below the hatch and the
 * seams, dirt thrown up from the wheels. Drawn by us; brand and prices are Narrative's.
 */
export interface VendorSide { livery: 'icecream' | 'coffee'; hatch: boolean }
/** The box side in meters, and the rear axle from its front edge (models.ts scoop, van_coffee). */
const BOX = { icecream: { L: 3.68, HGT: 1.8, axle: 1.83 }, coffee: { L: 3.08, HGT: 1.7, axle: 1.53 } };
/** The hatch in it, from the front edge and the bottom (gen/body.ts serviceWindow). */
const HATCH = { x: 0.5, w: 1.3, y: 0.65, h: 0.6 };
/** Where the serving hatch sits in the kerb side's picture: x, y (down), width, height as shares of it. */
export function hatchRect(livery: VendorSide['livery']): [number, number, number, number] { const { L, HGT } = BOX[livery]; return [(L - HATCH.x - HATCH.w) / L, 1 - (HATCH.y + HATCH.h) / HGT, HATCH.w / L, HATCH.h / HGT]; }
type G = CanvasRenderingContext2D;

export function paintVendorSide(o: VendorSide, r: () => number, font: string, canvas: (w: number, h: number) => HTMLCanvasElement): HTMLCanvasElement {
  const { L, HGT, axle } = BOX[o.livery], W = 1024, H = 512, c = canvas(W, H), g = c.getContext('2d') as G, px = W / L, py = H / HGT;
  const X = (m: number) => m * px, Y = (up: number) => H - up * py; // meters from the left edge as seen, meters up from the box's floor
  const coffee = o.livery === 'coffee', ink = coffee ? '#b04c14' : '#7a2a4a';
  // the kerb side is seen with the van's front at the right
  const hx = L - HATCH.x - HATCH.w;
  // sheets: each a shade off its neighbor, a dark lap joint with a lit lip, rivets down both sides of it
  const seams = [L / 4, L / 2, (3 * L) / 4];
  for (let k = 0; k < 4; k++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(60,48,30,${0.02 + 0.05 * r()})` : `rgba(255,255,250,${0.03 + 0.05 * r()})`; g.fillRect(X((k * L) / 4), 0, X(L / 4), H); }
  // broad soft unevenness of thin sheet between its ribs
  for (let k = 0; k < 9; k++) {
    const x = X(r() * L), y = H * r(), R = 50 + 90 * r(), q = g.createRadialGradient(x, y, 4, x, y, R), dark = r() < 0.55;
    q.addColorStop(0, dark ? 'rgba(70,60,45,0.07)' : 'rgba(255,255,255,0.09)'); q.addColorStop(1, 'rgba(120,110,90,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  const rivet = (x: number, y: number) => { g.fillStyle = 'rgba(40,34,26,0.5)'; g.fillRect(x - 1, y, 3, 2); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x - 1, y - 1, 2, 1); };
  const inHatch = (x: number, y: number) => o.hatch && x > X(hx) - 8 && x < X(hx + HATCH.w) + 8 && y > Y(HATCH.y + HATCH.h) - 8 && y < Y(HATCH.y) + 8;
  for (const s of seams) {
    for (let y = 0; y < H; y += 4) if (!inHatch(X(s), y)) { g.fillStyle = 'rgba(38,32,26,0.62)'; g.fillRect(X(s) - 1, y, 2, 4); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(X(s) + 1, y, 1, 4); }
    for (const d of [-7, 8]) for (let y = 12; y < H; y += 17) if (!inHatch(X(s) + d, y)) rivet(X(s) + d, y);
  }
  // the roof's rolled edge and its drip rail, rivets along the top
  const top = g.createLinearGradient(0, 0, 0, 26); top.addColorStop(0, 'rgba(255,255,255,0.5)'); top.addColorStop(0.45, 'rgba(255,255,255,0.12)'); top.addColorStop(0.6, 'rgba(40,34,28,0.5)'); top.addColorStop(1, 'rgba(40,34,28,0)');
  g.fillStyle = top; g.fillRect(0, 0, W, 26);
  for (let x = 10; x < W; x += 17) rivet(x, 32);
  // the rub rail along the floor line: ribbed aluminum with its shadow
  const ry = Y(0.13); g.fillStyle = '#a9a9a4'; g.fillRect(0, ry - 8, W, 15); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, ry - 7, W, 2); g.fillStyle = 'rgba(60,58,54,0.7)'; g.fillRect(0, ry - 2, W, 1); g.fillRect(0, ry + 2, W, 1);
  g.fillStyle = 'rgba(20,16,12,0.5)'; g.fillRect(0, ry + 7, W, 5);
  for (let x = 24; x < W; x += 68) rivet(x, ry);

  g.textBaseline = 'middle'; g.textAlign = 'center';
  const name = coffee ? 'Sunrise, Regardless' : 'Soft Ice Cream', line = coffee ? 'COFFEE  ·  BUTTERED ROLL  ·  DANISH' : 'CONES  ·  SUNDAES  ·  SHAKES';
  const sun = (x: number, y: number, R: number) => { g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.fill(); for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 7; g.fillRect(x + Math.cos(a) * R * 1.25 - 3, y + Math.sin(a) * R * 1.25 - 3, 6, 6); } g.fillRect(x - R * 1.3, y + 3, R * 2.6, 5); };
  g.fillStyle = ink;
  if (o.hatch) {
    g.font = `italic 800 ${coffee ? 46 : 62}px ${font}`; g.fillText(name, W / 2 + (coffee ? 20 : 0), coffee ? 58 : 72, W * 0.78); if (coffee) sun(W * 0.24, 68, 22); // clear of the awning
    // the hatch's frame, and the shade under the awning
    const x0 = X(hx), x1 = X(hx + HATCH.w), y0 = Y(HATCH.y + HATCH.h), y1 = Y(HATCH.y);
    const sh = g.createLinearGradient(0, y0 - 8, 0, y0 + 90); sh.addColorStop(0, 'rgba(25,20,16,0.55)'); sh.addColorStop(1, 'rgba(25,20,16,0)');
    g.fillStyle = sh; g.fillRect(x0 - 26, y0 - 8, 26, 98); g.fillRect(x1, y0 - 8, 26, 98);
    g.strokeStyle = '#8f8f8a'; g.lineWidth = 7; g.strokeRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.strokeRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12);
    // the price board left of it, screwed on above the box's rail
    const bw = Math.min(236, X(hx) - 44), bx = (X(hx) - 12 - bw) / 2, by = Y(coffee ? 1.36 : 1.44), bh = coffee ? 180 : 196, rows = coffee ? [['COFFEE', '20¢'], ['BUTTERED ROLL', '15¢'], ['DANISH', '30¢']] : [['CONE', '15¢'], ['DOUBLE', '25¢'], ['SUNDAE', '40¢'], ['SHAKE', '45¢']];
    g.fillStyle = 'rgba(20,16,12,0.45)'; g.fillRect(bx + 3, by + 4, bw, bh); g.fillStyle = '#f4efdf'; g.fillRect(bx, by, bw, bh); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(bx + 5, by + 5, bw - 10, bh - 10);
    rows.forEach(([a, b], i) => { const y = by + (bh * (i + 0.75)) / (rows.length + 0.5); g.fillStyle = '#2a2420'; g.font = `700 ${coffee ? 23 : 28}px ${font}`; g.textAlign = 'left'; g.fillText(a, bx + 18, y, 150); g.textAlign = 'right'; g.fillStyle = '#a02020'; g.fillText(b, bx + bw - 18, y); });
    g.textAlign = 'center';
    // picture stickers the supplier hands out, sun-faded, one with a torn corner
    const pics = coffee ? ['#d8661e', '#7a4a24', '#e0b050'] : ['#d98aa6', '#6fa8c0', '#e0c060', '#9a6a40'];
    pics.forEach((p, i) => {
      const x = x1 + 22 + (i % 2) * 58, y = y0 + 18 + Math.floor(i / 2) * 84 + r() * 6, sw = 48, sh2 = 70; g.save(); g.translate(x + sw / 2, y + sh2 / 2); g.rotate((r() - 0.5) * 0.07);
      g.fillStyle = '#efe8d6'; g.fillRect(-sw / 2, -sh2 / 2, sw, sh2); g.fillStyle = p; g.fillRect(-sw / 2 + 4, -sh2 / 2 + 4, sw - 8, sh2 - 24);
      if (coffee) { g.fillStyle = '#f7f0e0'; g.fillRect(-9, -14, 18, 20); g.fillRect(9, -9, 5, 9); } else { g.fillStyle = '#c99a58'; g.beginPath(); g.moveTo(-8, -6); g.lineTo(8, -6); g.lineTo(0, 14); g.fill(); g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(0, -11, 9, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#7a2020'; g.fillRect(-12, sh2 / 2 - 14, 24, 7); g.fillStyle = 'rgba(240,235,220,0.25)'; g.fillRect(-sw / 2, -sh2 / 2, sw, sh2); g.restore();
    });
  } else {
    g.font = `italic 800 104px ${font}`; g.fillText(name, W / 2 + (coffee ? 46 : 0), 150, W * 0.82); if (coffee) sun(82, 172, 44);
    g.font = `600 38px ${font}`; g.fillText(line, W / 2, 236, W * 0.86);
  }
  g.globalCompositeOperation = 'source-over';
  // rust: from rivets low on the seams and from the hatch's sill, thin runs that fade out
  const run = (x: number, y: number, len: number, a: number) => { const q = g.createLinearGradient(0, y, 0, y + len); q.addColorStop(0, `rgba(122,62,24,${a})`); q.addColorStop(1, 'rgba(122,62,24,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + r() * 2.5, len); };
  for (const s of seams) for (let k = 0; k < 3; k++) { const y = H * (0.55 + 0.3 * r()); if (!inHatch(X(s), y)) run(X(s) + (r() < 0.5 ? -7 : 8), y, 26 + r() * 50, 0.4 + 0.3 * r()); }
  if (o.hatch) for (let k = 0; k < 11; k++) run(X(hx + HATCH.w * r()), Y(HATCH.y) + 12, 30 + r() * 70, 0.18 + 0.4 * r());
  for (let k = 0; k < 14; k++) run(W * r(), ry + 8, 14 + r() * 24, 0.3 + 0.4 * r());
  // rain streaks from the drip rail, dust everywhere, road dirt from the floor up and thickest over the rear wheel
  for (let k = 0; k < 60; k++) { const x = W * r(), len = 40 + 200 * r() * r(); const q = g.createLinearGradient(0, 24, 0, 24 + len); q.addColorStop(0, `rgba(58,50,40,${0.06 + 0.13 * r()})`); q.addColorStop(1, 'rgba(58,50,40,0)'); g.fillStyle = q; g.fillRect(x, 24, 1 + r() * 4, len); }
  const dirt = g.createLinearGradient(0, H, 0, H * 0.45); dirt.addColorStop(0, 'rgba(66,56,44,0.7)'); dirt.addColorStop(0.35, 'rgba(70,60,48,0.28)'); dirt.addColorStop(1, 'rgba(70,60,48,0)'); g.fillStyle = dirt; g.fillRect(0, 0, W, H);
  const wx = o.hatch ? X(L - axle) : X(axle), wheel = g.createRadialGradient(wx, H + 20, 20, wx, H + 20, 210); wheel.addColorStop(0, 'rgba(50,42,33,0.6)'); wheel.addColorStop(1, 'rgba(50,42,33,0)'); g.fillStyle = wheel; g.fillRect(wx - 210, H - 200, 420, 200);
  for (let k = 0; k < 900; k++) { const y = H * (1 - 0.5 * r() * r()); g.fillStyle = `rgba(48,40,32,${0.15 + 0.35 * r()})`; g.fillRect(W * r(), y, 1 + r() * 2, 1 + r() * 2); }
  if (o.hatch) g.clearRect(X(hx) + 1, Y(HATCH.y + HATCH.h) + 1, X(HATCH.w) - 2, HATCH.h * py - 2); // the hatch itself is its own lit picture
  return c;
}
