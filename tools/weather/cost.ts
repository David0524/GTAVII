/** What the weather adds to the shaders, counted in the game's own generated GLSL: npx tsx tools/weather/cost.ts <dist> [tier]
 *  A count, not a time. Loop bodies are counted once; code behind a uniform branch is counted although it is skipped when the branch is off. */
import { chromium } from 'playwright'; import { serve } from './serve';
const [dist, tier = 'high'] = process.argv.slice(2), { base, close } = await serve(dist);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const count = (src: string) => ({ tex: (src.match(/\btexture(Lod|Grad|Size)?\s*\(/g) ?? []).length - (src.match(/\btextureSize\s*\(/g) ?? []).length, ops: (src.match(/[-+*/]|\b(exp|exp2|sin|cos|pow|sqrt|length|normalize|dot|mix|smoothstep|clamp|min|max|inversesqrt|log2)\b\s*\(/g) ?? []).length, noise: (src.match(/\bmx_\w*noise\w*\s*\(/g) ?? []).length, branches: (src.match(/\bif\s*\(/g) ?? []).length });
const row = async (name: string, q: string) => {
  const p = await b.newPage({ viewport: { width: 192, height: 108 } }); p.setDefaultTimeout(300_000); await p.addInitScript('globalThis.__name = (f) => f;');
  await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, own = G.shaderSource, all: string[] = []; (window as never as { __src: string[] }).__src = all; G.shaderSource = function (s, t) { all.push(t); return own.call(this, s, t); }; });
  await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&sim=0&time=13:00&weather=clear&seed=1974&autoq=0&warm=0&look=hdr&sun=1.5&daylook=1&cam=-20,1.7,-70,0,0${q}`); await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(3000);
  const src = await p.evaluate('window.__src') as string[]; await p.close(); return { name, src };
};
const strip = (s: string) => s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').replace(/^#.*$/gm, '').replace(/^(uniform|layout|in|out|precision)[^\n]*$/gm, '');
const pick = (src: string[]) => { const f = src.filter((s) => /void main/.test(s) && /fragColor|out vec4|pc_fragColor|layout\s*\(\s*location = 0\s*\) out/.test(s)).map(strip).map((s) => ({ n: s.length, c: count(s) })); const sum = (k: 'tex' | 'ops' | 'noise' | 'branches') => f.reduce((a, x) => a + x.c[k], 0) / Math.max(1, f.length); return { shaders: f.length, tex: +sum('tex').toFixed(2), ops: +sum('ops').toFixed(1), noise: +sum('noise').toFixed(2), branches: +sum('branches').toFixed(2) }; };
const on = pick((await row('all on', '')).src); console.log(tier, 'mean fragment shader, everything on', JSON.stringify(on));
for (const [name, q] of [['haze, mist and dawn fog (?air=0)', '&air=0'], ['cloud shadows and lightning light (?cloudshade=0)', '&cloudshade=0']] as const) { const off = pick((await row(name, q)).src); console.log(`${name}: per material +${(on.tex - off.tex).toFixed(2)} texture reads, +${(on.ops - off.ops).toFixed(0)} operations, +${(on.noise - off.noise).toFixed(2)} noise calls, +${(on.branches - off.branches).toFixed(2)} branches (${off.shaders} shaders)`); }
await b.close(); close();
