/** Is there a street in the picture? Mean brightness (0 to 255) and share of black pixels in its lower third (oversight, 24 December: High on WebGPU showed
 *  people on black, without an error anywhere). The page decodes the picture, so no image library is needed. */
import fs from 'node:fs'; import type { Page } from 'playwright';
export const lowerThird = async (page: Page, file: string): Promise<{ mean: number; black: number }> => page.evaluate(async (b64) => {
  const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode(); const c = document.createElement('canvas'), h = Math.floor(im.height / 3); c.width = im.width; c.height = h;
  const x = c.getContext('2d')!; x.drawImage(im, 0, im.height - h, im.width, h, 0, 0, im.width, h); const d = x.getImageData(0, 0, c.width, h).data; let s = 0, k = 0; const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; if (l < 4) k++; } return { mean: +(s / n).toFixed(1), black: +(k / n).toFixed(3) };
}, fs.readFileSync(file).toString('base64'));
/** hardly any light, or a third of it pure black: no ground (a street without one measured 16 at 21:50; streets with one 26 to 70, a truck in front included) */
export const noStreet = (q: { mean: number; black: number }): boolean => q.mean < 20 || q.black > 0.33;
