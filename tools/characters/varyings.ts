/** Fragment inputs of every character material as WebGPU builds them (default device limit: 16, front_facing included). Scenes run on
 *  WebGPU (SwiftShader); each fragment shader's user inputs and front_facing are counted from its WGSL, failed pipelines are listed.
 *   npx tsx tools/characters/varyings.ts [--base http://localhost:5822] [--urls "/?characters=1&scene=cast&ids=...|..."] [--max 15] */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const C = '/?characters=1&asynclink=0&autoq=0&focus=0&t=1';
const urls = opt('urls', [`${C}&scene=cast&ids=nick,teddy,delphine,char.tina_mercado,char.delroy_tate,char.eleni_varelas,char.nora_finch`, `${C}&scene=skirts&s=1,5,20,36&v=1.3`, `${C}&scene=skirts&s=1,5&clip=walk&ph=0.4`, `${C}&scene=warmup`].join('|')).split('|'), max = +opt('max', '15');
let base = opt('base', ''), srv: ReturnType<typeof spawn> | null = null;
if (!base) { const port = 5700 + Math.floor(Math.random() * 90); srv = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'pipe', detached: true }); process.on('exit', () => { try { process.kill(-srv!.pid!, 'SIGKILL'); } catch { /* gone */ } }); await new Promise<void>((r) => srv!.stdout!.on('data', (d) => /Local:/.test(String(d)) && r())); base = `http://localhost:${port}`; }
const b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const best = new Map<string, { n: number; ff: number; vars: string }>(), failed: string[] = []; let backend = '';
for (const u of urls) {
  const p = await b.newPage({ viewport: { width: 320, height: 240 } }); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript(`(() => { const W = window.__v = { sh: [], bad: [] }; if (!globalThis.GPUDevice) return; const D = GPUDevice.prototype, code = new WeakMap(), sm = D.createShaderModule, a = D.createRenderPipelineAsync, s = D.createRenderPipeline;
    const C = GPUCanvasContext.prototype, conf = new WeakMap(); C.configure = function (c) { conf.set(this, { c, tex: null }); }; C.unconfigure = function () { conf.delete(this); }; C.getConfiguration = function () { return conf.get(this)?.c ?? null; };
    C.getCurrentTexture = function () { const s = conf.get(this), { width, height } = this.canvas; if (!s.tex || s.tex.width !== width || s.tex.height !== height) { s.tex?.destroy(); s.tex = s.c.device.createTexture({ size: [width, height], format: s.c.format, usage: (s.c.usage ?? 16) | 17 }); } return s.tex; };
    D.createShaderModule = function (d) { const m = sm.call(this, d); code.set(m, d.code); return m; };
    const note = (d) => { const f = code.get(d.fragment?.module); if (f) W.sh.push([d.label ?? '', f]); }, bad = (l, e) => W.bad.push(l + ': ' + String(e.message).slice(0, 220));
    D.createRenderPipelineAsync = function (d) { const l = d.label ?? ''; note(d); const r = a.call(this, d); r.catch((e) => bad(l, e)); return r; };
    D.createRenderPipeline = function (d) { const l = d.label ?? ''; note(d); this.pushErrorScope('validation'); const r = s.call(this, d); this.popErrorScope().then((e) => e && bad(l, e)); return r; }; })()`);
  await p.goto(base + u); await p.waitForFunction('window.__CHAR && window.__CHAR.ready', null, { timeout: 600000 }).catch(() => console.log('not ready', u)); await p.waitForTimeout(15000);
  const r = await p.evaluate('({ sh: window.__v.sh, bad: window.__v.bad, be: window.__CHAR?.report?.backend })') as { sh: [string, string][]; bad: string[]; be: string }; backend = r.be; failed.push(...r.bad);
  for (const [l, code] of r.sh) { const head = /fn main\(([\s\S]*?)\)\s*->/.exec(code)?.[1] ?? '', vars = [...head.matchAll(/@location\(\s*\d+\s*\)\s*(?:@interpolate\([^)]*\)\s*)?(\w+)\s*:\s*([\w<>]+)/g)].map((m) => `${m[1]}:${m[2]}`), ff = /front_facing/.test(head) ? 1 : 0, key = `${l.replace(/_\d+$/, '')}|${vars.join(',')}`; if (!best.has(key)) best.set(key, { n: vars.length, ff, vars: vars.join(' ') }); }
  console.log('done', u.slice(0, 110), 'shaders', r.sh.length, 'failed', r.bad.length); await p.close();
}
console.log('backend', backend);
const rows = [...best].sort((x, y) => y[1].n + y[1].ff - x[1].n - x[1].ff); let over = 0;
for (const [k, v] of rows) { if (v.n > max) over++; if (args.includes('--all') || v.n + v.ff >= 12) console.log(`${v.n}${v.ff ? '+front_facing' : ''}  ${k.split('|')[0]}  ${v.vars}`); }
console.log(`materials ${rows.length}, over ${max}: ${over}, failed pipelines ${failed.length}`); for (const f of [...new Set(failed)].slice(0, 8)) console.log('  ', f);
await b.close(); process.exit(over || failed.length || backend !== 'webgpu' ? 1 : 0);
