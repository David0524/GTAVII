import { all } from './fpx'; import fs from 'node:fs';
const d = all()!; const f = (r: any) => r.map((p: any) => [+p[0].toFixed(1), +p[1].toFixed(1)]);
fs.writeFileSync('../city.json', JSON.stringify({ B: d.B.map((b) => [f(b.r), +b.h.toFixed(1), +b.m.toFixed(1)]), G: d.G.map((g) => [g.k, f(g.r)]) })); console.log(d.B.length, d.G.length);
