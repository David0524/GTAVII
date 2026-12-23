/**
 * The loading screen's picture (oversight, after a peer game's lead; our own design): Manhattan at dusk seen from the
 * Hudson, drawn from our own data. Every tall building in public/data/skyline.bin plus the landmark heroes, projected on
 * the true north–south axis as you'd see them from the Jersey shore looking east (north on the left); far towers fade
 * into the haze; windows light up at random; the whole skyline reflects in the river with a slow ripple. The progress
 * bar is a yellow cab driving the riverfront (Twelfth Avenue: the elevated West Side Highway closed in 1973).
 */
import { TRUE_NORTH } from '../shared/geo';

interface Box { u: number; d: number; w: number; h: number; hero?: string }
const HERO_SHAPE: Record<string, 'spire' | 'pyramid' | 'crown'> = { 'lm.empire_state': 'spire', 'lm.ny_life': 'pyramid', 'lm.met_life': 'crown' };

export class LoadingSkyline {
  readonly canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private boxes: Box[] = [];
  private city: HTMLCanvasElement | null = null; // the skyline layer (sky + buildings), redrawn on resize only
  private t = 0; private p = 0; private shown = 0;
  private raf = 0; private last = 0;

  constructor(private baseUrl: string, private heroes: { id?: string; x: number; z: number; height?: number }[] = []) {
    this.canvas.className = 't74-skyline';
    void this.load();
  }

  private async load() {
    const N: [number, number] = TRUE_NORTH, E: [number, number] = [-N[1], N[0]]; // east = north rotated -90°
    try {
      const dv = new DataView(await (await fetch(`${this.baseUrl}data/skyline.bin`)).arrayBuffer());
      const n = dv.getUint32(0, true);
      for (let k = 0, o = 4; k < n; k++, o += 12) {
        const x = dv.getInt16(o, true) * 2, z = dv.getInt16(o + 2, true) * 2, sx = dv.getUint16(o + 4, true) / 10, sz = dv.getUint16(o + 6, true) / 10, h = dv.getUint16(o + 10, true) / 10;
        this.boxes.push({ u: x * N[0] + z * N[1], d: x * E[0] + z * E[1], w: Math.max(18, Math.max(sx, sz) * 0.8), h });
      }
    } catch { /* heroes alone still make a skyline */ }
    for (const h of this.heroes) if (h.height && h.height > 60) this.boxes.push({ u: h.x * N[0] + h.z * N[1], d: h.x * E[0] + h.z * E[1], w: 46, h: h.height, hero: h.id });
    this.boxes.sort((a, b) => b.d - a.d); // far first
    this.city = null;
  }

  start() { if (this.raf) return; this.last = performance.now(); const loop = (now: number) => { this.frame((now - this.last) / 1000); this.last = now; this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  progress(p: number) { this.p = Math.max(this.p, Math.min(1, p)); }

  /** Sky, haze and the buildings with their windows, once per size. */
  private drawCity(W: number, horizon: number) {
    const c = document.createElement('canvas'); c.width = W; c.height = horizon; const g = c.getContext('2d')!;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#141a2a'); sky.addColorStop(0.45, '#3a3550'); sky.addColorStop(0.8, '#a8604a'); sky.addColorStop(1, '#e09a5a');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon);
    if (!this.boxes.length) { this.city = c; return; }
    const us = this.boxes.map((b) => b.u), u0 = Math.min(...us), u1 = Math.max(...us), ds = this.boxes.map((b) => b.d), d0 = Math.min(...ds), d1 = Math.max(...ds);
    const span = u1 - u0 || 1, sx = (W * 1.08) / span, maxH = Math.max(...this.boxes.map((b) => b.h));
    const sy = (horizon * 0.62) / maxH;
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const b of this.boxes) {
      const far = (b.d - d0) / (d1 - d0 || 1); // 1 = far (east side), 0 = near the river
      const x = W * 1.04 - (b.u - u0) * sx, w = Math.max(3, b.w * sx * (1.1 - far * 0.35)), h = b.h * sy * (1 - far * 0.18);
      const tone = Math.round(14 + far * 34);
      g.fillStyle = `rgb(${tone + 6},${tone + 4},${tone + 12})`;
      const top = horizon - h;
      g.fillRect(x - w / 2, top, w, h);
      const shape = b.hero ? HERO_SHAPE[b.hero] : undefined;
      if (shape === 'spire') { g.fillRect(x - w * 0.22, top - h * 0.1, w * 0.44, h * 0.1); g.beginPath(); g.moveTo(x - w * 0.08, top - h * 0.1); g.lineTo(x, top - h * 0.24); g.lineTo(x + w * 0.08, top - h * 0.1); g.fill(); }
      if (shape === 'pyramid') { g.beginPath(); g.moveTo(x - w * 0.35, top); g.lineTo(x, top - h * 0.12); g.lineTo(x + w * 0.35, top); g.fill(); }
      if (shape === 'crown') { g.fillRect(x - w * 0.3, top - h * 0.08, w * 0.6, h * 0.08); }
      // lit windows: warm, sparse, more on the near (west) towers
      const cols = Math.max(1, Math.floor(w / 3.2)), rows = Math.max(1, Math.floor(h / 4.2)), lit = 0.16 - far * 0.08;
      for (let r = 1; r < rows; r++) for (let q = 0; q < cols; q++) {
        if (rnd() > lit) continue;
        g.fillStyle = rnd() > 0.85 ? 'rgba(255,236,190,.9)' : `rgba(255,${180 + Math.round(rnd() * 40)},110,${0.55 + rnd() * 0.35})`;
        g.fillRect(x - w / 2 + 1 + q * 3.2, top + r * 4.2, 1.4, 1.6);
      }
    }
    // haze at the waterline
    const hz = g.createLinearGradient(0, horizon - 40, 0, horizon); hz.addColorStop(0, 'rgba(224,154,90,0)'); hz.addColorStop(1, 'rgba(224,154,90,.22)');
    g.fillStyle = hz; g.fillRect(0, horizon - 40, W, 40);
    this.city = c;
  }

  private frame(dt: number) {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.city = null; }
    const g = this.g, horizon = Math.round(H * 0.64);
    if (!this.city) this.drawCity(W, horizon);
    this.t += dt; this.shown += (this.p - this.shown) * Math.min(1, dt * 3);
    g.drawImage(this.city!, 0, 0);
    // the riverfront road and its kerb light
    const road = horizon + Math.round(H * 0.018);
    g.fillStyle = '#0b0c10'; g.fillRect(0, horizon, W, road - horizon + 2);
    // water: the city flipped, in strips that sway, darkening with depth
    const water = H - road;
    g.fillStyle = '#0a0d14'; g.fillRect(0, road, W, water);
    for (let y = 0; y < water; y += 2 * dpr) {
      const src = horizon - y * 0.9; if (src < 0) break;
      const sway = Math.sin(this.t * 0.8 + y * 0.045) * (0.8 + y * 0.012) * dpr;
      g.globalAlpha = 0.4 * (1 - y / water);
      g.drawImage(this.city!, 0, src, W, 2 * dpr, sway, road + y, W, 2 * dpr);
    }
    g.globalAlpha = 1;
    // the cab on the riverfront: its position is the load (left to right), headlights ahead
    const cx = W * (0.06 + 0.88 * this.shown), cy = road - 1 * dpr, s = Math.max(1, dpr) * (W > 1400 ? 1.4 : 1);
    const glow = g.createRadialGradient(cx + 18 * s, cy - 3 * s, 0, cx + 18 * s, cy - 3 * s, 40 * s);
    glow.addColorStop(0, 'rgba(255,230,170,.55)'); glow.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = glow; g.fillRect(cx - 22 * s, cy - 43 * s, 80 * s, 80 * s);
    g.fillStyle = '#e8a317'; g.fillRect(cx - 12 * s, cy - 6 * s, 26 * s, 5 * s); g.fillRect(cx - 6 * s, cy - 10 * s, 13 * s, 4 * s);
    g.fillStyle = '#fff3c8'; g.fillRect(cx - 1.5 * s, cy - 12 * s, 3 * s, 2 * s); // roof light
    g.fillStyle = '#ffe9b0'; g.fillRect(cx + 13 * s, cy - 5 * s, 2 * s, 2 * s); // headlight
    g.fillStyle = '#c8361f'; g.fillRect(cx - 13 * s, cy - 5 * s, 1.5 * s, 2 * s); // tail light
    // its reflection
    g.globalAlpha = 0.35; g.fillStyle = '#e8a317'; g.fillRect(cx - 12 * s, cy + 4 * s, 26 * s, 3 * s); g.globalAlpha = 1;
  }
}
