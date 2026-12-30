/** Does an object whose pipeline the graphics device refused come back? A small WebGPU scene (four boxes, two materials) with one pipeline spoiled on purpose.
 *  npx tsx tools/dev/refusedLink.ts [--exe=chrome] [--times=1] [--warm: through compileAsync first]      --times=9: spoiled every time, must be given up after two tries, and the other boxes stay */
import http from 'node:http'; import path from 'node:path'; import { build } from 'esbuild'; import { chromium } from 'playwright';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, exe = arg('exe', ''), times = +arg('times', '1');
const js = await build({ bundle: true, write: false, format: 'esm', target: 'es2022', stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
import * as THREE from 'three/webgpu'; import { positionWorld, uniform, sin, vec3 } from 'three/tsl'; import { installAsyncLinks } from './src/render/asyncLinks';
const r = new THREE.WebGPURenderer({ antialias: false }); r.setSize(256, 128); r.setClearColor(0x000000, 1); document.body.append(r.domElement); await r.init();
const dev = (r.backend as any).device, orig = dev.createRenderPipelineAsync; let left = ${times};
dev.createRenderPipelineAsync = function (d: any) { if (d.label.includes('victim') && left-- > 0) return orig.call(this, { ...d, layout: dev.createPipelineLayout({ bindGroupLayouts: [] }) }); return orig.call(this, d); };
const links = installAsyncLinks(r), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 2, 0.1, 50); cam.position.z = 8; scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 3));
const mat = (n: string, c: number) => { const m = new THREE.MeshStandardNodeMaterial({ color: c, name: n }); m.positionNode = vec3(0, sin(uniform(0)), 0).add((THREE as any).TSL?.positionLocal ?? positionWorld); return m; };
const V = mat('victim', 0xff2020), H = mat('healthy', 0x20ff20); H.side = THREE.DoubleSide; // (its own pipeline: with the same shaders and state the two would share one)
const g = new THREE.BoxGeometry(1.5, 1.5, 1.5);
[V, H, V, H].forEach((m, i) => { const o = new THREE.Mesh(g, m); o.position.x = -4.5 + i * 3; scene.add(o); });
(window as any).run = async (n: number) => { ${process.argv.includes('--warm') ? 'await r.compileAsync(scene, cam);' : ''} let drawn = 0; for (let i = 0; i < n; i++) { links.run(() => r.render(scene, cam)); drawn = r.info.render.drawCalls; await new Promise((q) => setTimeout(q, 60)); }
  return { drawn, refused: links.stats.refusals.length, rebuilt: links.stats.rebuilt, webgpu: !!(r.backend as any).isWebGPUBackend }; };
dev.lost.then((l: any) => console.log('asyncLinks: device lost', l.reason, l.message)); (window as any).ready = true;` } });
const srv = http.createServer((q, a) => { if (q.url === '/a.js') { a.setHeader('content-type', 'text/javascript'); a.end(js.outputFiles[0].text); } else { a.setHeader('content-type', 'text/html'); a.end('<!doctype html><body><script type=module src=/a.js></script>'); } }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const b = await chromium.launch({ ...(exe ? { executablePath: path.resolve(exe) } : {}), args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-gpu-sandbox'] }), p = await b.newPage();
p.on('console', (m) => { if (/asyncLinks|failed/.test(m.text())) console.log(' ', m.text().slice(0, 220)); }); p.on('pageerror', (e) => console.log('page:', e.message));
await p.addInitScript({ path: path.join(import.meta.dirname, '../load/wgpuProbe.js') }); // (the software card dies when it has to show a canvas)
await p.goto(`http://127.0.0.1:${(srv.address() as { port: number }).port}/`); await p.waitForFunction('window.ready', undefined, { timeout: 60_000 });
const r = (await p.evaluate('run(40)')) as { drawn: number; refused: number; rebuilt: number; webgpu: boolean };
const shot = (await p.evaluate('__wgpu.readCanvas()')) as string;
const boxes = (await p.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!; x.drawImage(im, 0, 0, 256, 128); return [0, 1, 2, 3].map((i) => [...x.getImageData(Math.round(128 + ((-4.5 + i * 3) / (8 * Math.tan((25 * Math.PI) / 180))) * 64), 64, 1, 1).data].slice(0, 3)); }, `data:image/png;base64,${shot}`)) as number[][]; console.log(JSON.stringify({ ...r, boxes }));
const seen = boxes.map((c) => Math.max(...c) - Math.min(...c) > 60), ok = r.webgpu && (times < 3 ? seen.every(Boolean) && r.rebuilt === times : seen[1] && seen[3] && !seen[0] && r.rebuilt === 2);
console.log(ok ? 'PASS' : 'FAIL'); await b.close(); srv.close(); process.exit(ok ? 0 : 1);
