// Fragment inputs per material in the running game (WebGPU allows 16, front_facing included).
//   node tools/exteriors/varyings.mjs [ultra|high|low] [cam=x,y,z,yaw,pitch]    run from a built tree (vite preview of dist)
import { chromium } from 'playwright'; import { spawn } from 'node:child_process';
const q = process.argv[2] ?? 'ultra', cam = (process.argv[3] ?? 'cam=20,2,-30,0,0').slice(4), PORT = 8797;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.setDefaultTimeout(900000);
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${q}&fresh=1&title=0&hud=0&minimap=0&timescale=0&time=21:50&seed=1974&autoq=0&asynclink=0&sim=0&clearhold=0&cam=${cam}`);
  await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(8000);
  const out = await p.evaluate(`new Promise((res) => {
    const T = window.__T74, B = T.renderer.backend, rec = {}, orig = B.createRenderPipeline;
    B.createRenderPipeline = function (ro, pr) {
      try { const s = ro.getNodeBuilderState().fragmentShader, m = ro.material, o = ro.object;
        const ins = [...s.matchAll(/^\\s*(?:flat |centroid |smooth )*in\\s+(\\w+)\\s+(\\w+);/gm)].map((x) => x[1] + ' ' + x[2]), n = ins.length + (/gl_FrontFacing/.test(s) ? 1 : 0);
        const k = (o.name || o.parent?.name || o.type) + ' / ' + m.type + (o.isInstancedMesh ? ' inst' : ''); if (!rec[k] || rec[k].n < n) rec[k] = { n, ff: /gl_FrontFacing/.test(s), ins }; } catch (e) { rec['err ' + e.message] = { n: 0, ins: [] }; }
      return orig.call(this, ro, pr); };
    const seen = new Set(); T.scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (!seen.has(m)) { seen.add(m); m.needsUpdate = true; } });
    let n = 0; const f = () => (++n > 12 ? res(rec) : requestAnimationFrame(f)); requestAnimationFrame(f); })`);
  const rows = Object.entries(out).sort((a, c) => c[1].n - a[1].n);
  for (const [k, v] of rows) if (/^ext_|^prop|streetprop/i.test(k) || v.n >= 13) console.log(String(v.n).padStart(3), k, v.ff ? '(+front_facing)' : '');
  const ex = rows.filter(([k]) => k.startsWith('ext_'))[0]; if (ex) console.log('largest ext:', ex[0], ex[1].ins.join(', '));
} finally { await b.close(); process.kill(-srv.pid); }
