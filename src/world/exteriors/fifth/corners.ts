/** Closes a row building's corners. fronts.ts gives the short returns between two street faces (`fills`), but the generator dropped the shortest
 *  pieces, and the sky showed through where a chain broke. This walks each chain from the end of one face to the start of the next and links it up. */
import type { RowFront } from '../rowFronts';

/** 320 Fifth: the map draws its round corner in steps that stand outside any straight filler; two plain returns meeting square cover them */
const SQUARE: Record<number, number[][]> = { 2460: [[-37.38, -753.56, -35.73, -753.56], [-35.73, -753.56, -35.73, -755.81]] };
const near = (a: number[], b: number[], d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

export function closeCorners(f: RowFront): RowFront {
  if (SQUARE[f.id]) return { ...f, fills: SQUARE[f.id] };
  const add: number[][] = [];
  for (const p of f.faces) for (const q of f.faces) {
    if (p === q) continue; const end = [q[0], q[1]]; let at = [p[2], p[3]]; if (near(at, end, 0.03) || !near(at, end, 3) || f.lots.some((l) => near([l[0], l[1]], at, 0.03))) continue;
    const left = f.fills.filter((w) => near([w[0], w[1]], at, 3) && near([w[2], w[3]], end, 3));
    while (!near(at, end, 0.03)) {
      const n = left.sort((a, b) => Math.hypot(a[0] - at[0], a[1] - at[1]) - Math.hypot(b[0] - at[0], b[1] - at[1])).shift(), to = n ? [n[0], n[1]] : end;
      if (!near(at, to, 0.03)) add.push([at[0], at[1], to[0], to[1]]); at = n ? [n[2], n[3]] : end;
    }
  }
  return add.length ? { ...f, fills: [...f.fills, ...add] } : f;
}
