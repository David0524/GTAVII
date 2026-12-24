/** The pedestrian signal's words as a one-channel mask (DONT over WALK in the upper half, WALK in the lower), drawn from
 *  the exteriors' capital outlines in plain code: no canvas, no font to wait for. Rows run bottom-up (texture v). */
import { GLYPHS } from '../exteriors/glyphs';

const W = 128, H = 192, SS = 3;
export function pedWordMask(): { data: Uint8Array; width: number; height: number } {
  const w = W * SS, h = H * SS, hit = new Uint8Array(w * h);
  /** one line: baseline `y` and cap height `cap` in mask texels, squeezed to `width` around the middle */
  const line = (word: string, y: number, cap: number, width: number) => {
    const adv = [...word].reduce((a, ch) => a + GLYPHS[ch][0], 0), sx = (width / adv) * SS, sy = (cap / 1000) * SS;
    let pen = ((W - width) / 2) * SS;
    for (const ch of word) {
      const [a, pts, tri] = GLYPHS[ch];
      for (let t = 0; t < tri.length; t += 3) {
        const [ax, ay, bx, by, cx, cy] = [tri[t], tri[t + 1], tri[t + 2]].flatMap((k) => [pen + pts[k * 2] * sx, y * SS + pts[k * 2 + 1] * sy]);
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-6) continue;
        for (let py = Math.max(0, Math.floor(Math.min(ay, by, cy))); py < Math.min(h, Math.ceil(Math.max(ay, by, cy))); py++) for (let px = Math.max(0, Math.floor(Math.min(ax, bx, cx))); px < Math.min(w, Math.ceil(Math.max(ax, bx, cx))); px++) {
          const x = px + 0.5, q = py + 0.5, u = ((bx - ax) * (q - ay) - (by - ay) * (x - ax)) / area, v = ((cx - bx) * (q - by) - (cy - by) * (x - bx)) / area, r = ((ax - cx) * (q - cy) - (ay - cy) * (x - cx)) / area;
          if (u >= 0 && v >= 0 && r >= 0) hit[py * w + px] = 1;
        }
      }
      pen += a * sx;
    }
  };
  line('DONT', 96 + 51, 36, 114); line('WALK', 96 + 9, 36, 114); line('WALK', 24, 48, 114);
  const data = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) n += hit[(y * SS + j) * w + x * SS + i];
    data[y * W + x] = Math.round((n / (SS * SS)) * 255);
  }
  return { data, width: W, height: H };
}
