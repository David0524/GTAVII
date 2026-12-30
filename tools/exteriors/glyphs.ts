// Triangulates tools/exteriors/glyphs.py's contours into src/world/exteriors/glyphs.ts.
import { ShapeUtils, Vector2 } from 'three'; import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync(0, 'utf8')) as Record<string, { w: number; c: [number, number][][] }>;
/** some fonts let an outline cross itself in its inner corners (Josefin's V, 7, Z, 3), which fills the letter when cut into triangles: the small loop goes, the crossing stays */
function uncross(c: [number, number][]): [number, number][] {
  for (let again = true; again; ) { again = false; const n = c.length;
    find: for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if ((j + 1) % n === i) continue; const [a, b, p, q] = [c[i], c[i + 1], c[j], c[(j + 1) % n]], rx = b[0] - a[0], ry = b[1] - a[1], sx = q[0] - p[0], sy = q[1] - p[1], d = rx * sy - ry * sx; if (Math.abs(d) < 1e-9) continue;
      const t = ((p[0] - a[0]) * sy - (p[1] - a[1]) * sx) / d, u = ((p[0] - a[0]) * ry - (p[1] - a[1]) * rx) / d; if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const x: [number, number] = [Math.round(a[0] + rx * t), Math.round(a[1] + ry * t)], size = (l: [number, number][]) => Math.abs(l.reduce((m, e, k) => { const f = l[(k + 1) % l.length]; return m + e[0] * f[1] - f[0] * e[1]; }, 0)), A = [x, ...c.slice(i + 1, j + 1)], B = [...c.slice(0, i + 1), x, ...c.slice(j + 1)]; c = size(A) > size(B) ? A : B; again = true; break find; } }
  return c;
}
const out: string[] = []; let tris = 0;
for (const [ch, g] of Object.entries(src)) {
  const cs = g.c.map((c) => uncross(c).map(([x, y]) => new Vector2(x, y))), area = cs.map((c) => ShapeUtils.area(c));
  // TrueType: outer contours run clockwise (negative area), holes the other way
  const outer = cs.filter((_, i) => area[i] < 0), holes = cs.filter((_, i) => area[i] > 0), pts: Vector2[] = [], idx: number[] = [], loops: number[] = [];
  for (const o of outer) {
    const within = (q: Vector2) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i].y > q.y !== o[j].y > q.y && q.x < ((o[j].x - o[i].x) * (q.y - o[i].y)) / (o[j].y - o[i].y) + o[i].x) c = !c; return c; }, inside = outer.length > 1 ? holes.filter((h) => within(h[0])) : holes, /* (an R drawn as bowl and leg keeps its hole) */ oo = [...o].reverse(), hh = inside.map((h) => [...h].reverse()), base = pts.length;
    for (const t of ShapeUtils.triangulateShape(oo, hh)) idx.push(...t.map((k) => k + base));
    for (const l of [oo, ...hh]) { pts.push(...l); loops.push(l.length); }
  }
  tris += idx.length / 3; out.push(`  ${JSON.stringify(ch)}: [${g.w}, [${pts.map((p) => `${p.x},${p.y}`).join(',')}], [${idx.join(',')}], [${loops.join(',')}]],`);
}
const [outA, nameA, credit] = process.argv.slice(2);
if (outA) fs.writeFileSync(outA, `/** Letters as triangles (tools/exteriors/glyphs.py + glyphs.ts; ${credit}), laid out as in glyphs.ts. */\nimport type { GLYPHS } from './glyphs';\nexport const ${nameA}: typeof GLYPHS = {\n${out.join('\n')}\n};\n`);
else fs.writeFileSync('src/world/exteriors/glyphs.ts', `/** Capitals as triangles (tools/exteriors/glyphs.py + glyphs.ts; Liberation Sans Bold, SIL OFL 1.1): cap height 1000.\n *  [advance, points x,y…, triangle indices, contour lengths (outer counter-clockwise, holes clockwise)] */\nexport const GLYPHS: Record<string, [number, number[], number[], number[]]> = {\n${out.join('\n')}\n};\n`);
console.log('glyphs', out.length, 'front tris', tris);
