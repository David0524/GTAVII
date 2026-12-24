/** Show-card lettering as strokes: capitals, figures and a little punctuation on a 4 by 6 grid, about 8 triangles a letter (a real typeface's
 *  outlines cost three times that). Each letter: polylines "x y x y …", separated by "/". */
const F: Record<string, string> = {
  A: '0 0 2 6 4 0/0.7 2 3.3 2', B: '0 0 0 6 3 6 3.8 4.6 3 3.2 0 3.2/3 3.2 4 1.6 3 0 0 0', C: '4 5 3 6 1 6 0 4.8 0 1.2 1 0 3 0 4 1', D: '0 0 0 6 2.6 6 4 4.5 4 1.5 2.6 0 0 0', E: '4 0 0 0 0 6 4 6/0 3.2 3 3.2', F: '0 0 0 6 4 6/0 3.2 3 3.2',
  G: '4 5 3 6 1 6 0 4.8 0 1.2 1 0 4 0 4 2.8 2.4 2.8', H: '0 0 0 6/4 0 4 6/0 3 4 3', I: '0.4 0 0.4 6', J: '3.4 6 3.4 1.2 2.4 0 1 0 0 1.2', K: '0 0 0 6/4 6 0 2.6/1.4 3.8 4 0', L: '0 6 0 0 3.8 0', M: '0 0 0 6 2 2 4 6 4 0', N: '0 0 0 6 4 0 4 6',
  O: '1 0 0 1.2 0 4.8 1 6 3 6 4 4.8 4 1.2 3 0 1 0', P: '0 0 0 6 3 6 4 5 4 3.8 3 2.8 0 2.8', Q: '1 0 0 1.2 0 4.8 1 6 3 6 4 4.8 4 1.2 3 0 1 0/2.6 1.6 4.2 -0.4', R: '0 0 0 6 3 6 4 5 4 3.9 3 3 0 3/2 3 4 0', S: '4 5 3 6 1 6 0 4.8 1 3.4 3 2.7 4 1.4 3 0 1 0 0 1',
  T: '0 6 4 6/2 6 2 0', U: '0 6 0 1.2 1 0 3 0 4 1.2 4 6', V: '0 6 2 0 4 6', W: '0 6 1 0 2 4 3 0 4 6', X: '0 0 4 6/0 6 4 0', Y: '0 6 2 3 4 6/2 3 2 0', Z: '0 6 4 6 0 0 4 0',
  0: '1 0 0 1.2 0 4.8 1 6 3 6 4 4.8 4 1.2 3 0 1 0', 1: '0.8 4.8 2 6 2 0', 2: '0 4.8 1 6 3 6 4 4.8 0 0 4 0', 3: '0 6 4 6 2 3.6 3.4 3.2 4 1.6 3 0 1 0 0 1', 4: '3 0 3 6 0 2 4 2', 5: '4 6 0.4 6 0 3.2 3 3.6 4 1.8 3 0 0 0.4', 6: '3.4 6 1.2 4.4 0 1.8 1 0 3 0 4 1.6 3 3.2 0.4 2.6', 7: '0 6 4 6 1.4 0',
  8: '1 3.2 0.2 4.6 1 6 3 6 3.8 4.6 3 3.2 1 3.2 0 1.6 1 0 3 0 4 1.6 3 3.2', 9: '3.6 3.4 1 2.8 0 4.4 1 6 3 6 4 4.2 2.8 1.6 0.6 0', $: '4 4.8 3 5.6 1 5.6 0 4.5 1 3.4 3 2.7 4 1.5 3 0.4 1 0.4 0 1.2/2 6.6 2 -0.6', '.': '0.2 0 0.2 0.7', ',': '0.4 0.6 0 -0.8', '·': '0.9 2.5 0.9 3.3', ':': '0.2 0.8 0.2 1.5/0.2 3.2 0.2 3.9', '-': '0.6 2.8 3 2.8', "'": '0.3 6 0.3 4.6', '?': '0 5 1 6 3 6 4 4.8 2 2.8 2 1.8/2 0.6 2 0',
  '&': '4 0 0.8 4.4 1.2 6 2.4 6 2.8 4.8 0 2 0.6 0 2.2 0 4 2.4', '¢': '3.6 3.6 2.6 4.4 1 4 0.4 2.4 1 0.9 2.6 0.6 3.6 1.4/2 5.4 2 -0.4',
};
const WIDE: Record<string, number> = { ' ': 2.6, I: 2.2, '.': 1.4, ',': 1.4, '·': 3.2, ':': 1.6, "'": 1.4, '-': 4, 1: 3.8, L: 5, J: 4.8 };
const W = (c: string) => WIDE[c] ?? 5.4;
const polylines = new Map<string, number[][]>(Object.entries(F).map(([c, d]) => [c, d.split('/').map((p) => p.split(' ').map(Number))]));

/** width of a line set `h` tall */
export const strokeWidth = (text: string, h: number) => ([...text].reduce((n, c) => n + W(c), 0) - 1.4) * (h / 6);
/** calls `quad` with the four corners (u right, v up, from the line's bottom left) of every stroke, counter-clockwise; `t` the pen's width */
export function strokes(text: string, h: number, t: number, quad: (q: [number, number][]) => void) {
  const k = h / 6; let x = 0;
  for (const c of text) {
    for (const p of polylines.get(c) ?? []) for (let i = 0; i + 3 < p.length; i += 2) {
      const a = [x + p[i] * k, p[i + 1] * k], b = [x + p[i + 2] * k, p[i + 3] * k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = [((b[0] - a[0]) / l) * t * 0.5, ((b[1] - a[1]) / l) * t * 0.5], n = [-e[1], e[0]];
      quad([[a[0] - e[0] * 0.6 - n[0], a[1] - e[1] * 0.6 - n[1]], [b[0] + e[0] * 0.6 - n[0], b[1] + e[1] * 0.6 - n[1]], [b[0] + e[0] * 0.6 + n[0], b[1] + e[1] * 0.6 + n[1]], [a[0] - e[0] * 0.6 + n[0], a[1] - e[1] * 0.6 + n[1]]]);
    }
    x += W(c) * k;
  }
}
