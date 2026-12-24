// Triangulates tools/exteriors/glyphs.py's contours into src/world/exteriors/glyphs.ts.
import { ShapeUtils, Vector2 } from 'three'; import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync(0, 'utf8')) as Record<string, { w: number; c: [number, number][][] }>;
const out: string[] = []; let tris = 0;
for (const [ch, g] of Object.entries(src)) {
  const cs = g.c.map((c) => c.map(([x, y]) => new Vector2(x, y))), area = cs.map((c) => ShapeUtils.area(c));
  // TrueType: outer contours run clockwise (negative area), holes the other way
  const outer = cs.filter((_, i) => area[i] < 0), holes = cs.filter((_, i) => area[i] > 0), pts: Vector2[] = [], idx: number[] = [], loops: number[] = [];
  for (const o of outer) {
    const inside = outer.length > 1 ? [] : holes, oo = [...o].reverse(), hh = inside.map((h) => [...h].reverse()), base = pts.length;
    for (const t of ShapeUtils.triangulateShape(oo, hh)) idx.push(...t.map((k) => k + base));
    for (const l of [oo, ...hh]) { pts.push(...l); loops.push(l.length); }
  }
  tris += idx.length / 3; out.push(`  ${JSON.stringify(ch)}: [${g.w}, [${pts.map((p) => `${p.x},${p.y}`).join(',')}], [${idx.join(',')}], [${loops.join(',')}]],`);
}
const [outA, nameA, credit] = process.argv.slice(2);
if (outA) fs.writeFileSync(outA, `/** Letters as triangles (tools/exteriors/glyphs.py + glyphs.ts; ${credit}), laid out as in glyphs.ts. */\nimport type { GLYPHS } from './glyphs';\nexport const ${nameA}: typeof GLYPHS = {\n${out.join('\n')}\n};\n`);
else fs.writeFileSync('src/world/exteriors/glyphs.ts', `/** Capitals as triangles (tools/exteriors/glyphs.py + glyphs.ts; Liberation Sans Bold, SIL OFL 1.1): cap height 1000.\n *  [advance, points x,y…, triangle indices, contour lengths (outer counter-clockwise, holes clockwise)] */\nexport const GLYPHS: Record<string, [number, number[], number[], number[]]> = {\n${out.join('\n')}\n};\n`);
console.log('glyphs', out.length, 'front tris', tris);
