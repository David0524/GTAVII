/**
 * Looks at delivered pieces without Unreal: puts a block together from unreal/Data and asset.json only, the way unreal/Scripts/build_level.py does.
 *   npx tsx tools/unreal/preview.ts --shot=fifth_23rd_night_2230 --out=x.png       the whole block through a fixed camera
 *   npx tsx tools/unreal/preview.ts --piece=unreal/Import/<chat>/<piece> --out=x.png   one piece alone
 * Plain daylight, on purpose: this checks position, turn, scale and which way faces look. It says nothing about the look in Unreal. Faces seen from behind are drawn magenta.
 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { build } from 'esbuild'; import { chromium } from 'playwright';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?(.*)$/.exec(a)!; return [m[1], m[2]]; })), ROOT = process.cwd(), OUT = opt.out ?? 'preview.png';
const find = (d: string): string[] => fs.existsSync(path.join(d, 'asset.json')) ? [d] : fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).flatMap((e) => find(path.join(d, e.name)));
const pieces = new Map<string, { dir: string; a: any }>();
for (const d of opt.piece ? [opt.piece] : find('unreal/Import')) { const a = JSON.parse(fs.readFileSync(path.join(d, 'asset.json'), 'utf8')), had = pieces.get(a.id); if (!had || (had.a.draft && !a.draft)) pieces.set(a.id, { dir: d, a }); }
const list: { url: string; mats: any; p: number[]; yaw: number; hide?: string[] }[] = [], add = (id: string, p: number[], yaw: number, hide?: string[]) => { const q = pieces.get(id); if (q) list.push({ url: '/' + path.relative(ROOT, path.resolve(q.dir, q.a.mesh)), mats: q.a.materials, p, yaw, hide }); return !!q; };
let cam: any = null, size = [1280, 720]; const missing = new Map<string, number>();
if (opt.piece) add([...pieces.keys()][0], [0, 0, 0], 0);
else {
  const shot = JSON.parse(fs.readFileSync('unreal/Data/shots.json', 'utf8'))[opt.shot], block = JSON.parse(fs.readFileSync(`unreal/Data/blocks/${shot.area}.json`, 'utf8')); cam = shot; size = shot.size;
  const built: string[] = []; for (const b of block.buildings) if (b.asset && pieces.has(b.asset)) { const pl = pieces.get(b.asset)!.a.place; add(b.asset, pl.p, pl.yaw); built.push(`b_${b.game_id}`); }
  add(`sm_ground_${shot.area}`, [0, 0, 0], 0); add(`sm_shells_${shot.area}`, [0, 0, 0], 0, built);
  for (const q of block.put) if (!add(q.asset, q.p, q.yaw)) missing.set(q.asset, (missing.get(q.asset) ?? 0) + 1);
}
const page$ = `import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.run = async (list, cam, size) => {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(size[0], size[1]); document.body.appendChild(r.domElement); r.toneMapping = THREE.AgXToneMapping;
  const s = new THREE.Scene(); s.background = new THREE.Color(0.35, 0.45, 0.6); s.add(new THREE.HemisphereLight(0xbfd0ff, 0x807060, 2)); const sun = new THREE.DirectionalLight(0xffffff, 3); sun.position.set(60, 80, 40); s.add(sun);
  const load = new GLTFLoader(), files = new Map(); for (const u of new Set(list.map((q) => q.url))) files.set(u, await load.loadAsync(u)); const back = new THREE.MeshBasicMaterial({ color: 0xff00ff, side: THREE.BackSide }), made = new Map();
  for (const q of list) { const g = files.get(q.url).scene.clone(); for (const n of [...g.children]) if (q.hide?.includes(n.name) || /^U(CX|BX|SP|CP)_/.test(n.name)) g.remove(n);
    const add = []; g.traverse((m) => { if (!m.isMesh) return; const name = m.material.name, a = q.mats[name] ?? {}, key = q.url + name; if (!made.has(key)) made.set(key, new THREE.MeshStandardMaterial({ color: new THREE.Color().fromArray(a.color ?? [0.5, 0.5, 0.5]), roughness: a.rough ?? 0.8, metalness: 0, vertexColors: a.vertex_color === 'tint' && !!m.geometry.attributes.color, transparent: a.type === 'glass', opacity: a.type === 'glass' ? 0.35 : 1, side: a.two_sided ? THREE.DoubleSide : THREE.FrontSide })); m.material = made.get(key); if (!a.two_sided && a.type !== 'glass') { const b = new THREE.Mesh(m.geometry, back); add.push([m, b]); } });
    for (const [m, b] of add) m.add(b); g.position.fromArray(q.p); g.rotation.y = q.yaw * Math.PI / 180; s.add(g); }
  const c = new THREE.PerspectiveCamera(cam ? cam.fov_v : 40, size[0] / size[1], 0.1, 5000);
  if (cam) { c.position.fromArray(cam.p); c.lookAt(...cam.to); } else { const b = new THREE.Box3().setFromObject(s), m = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()).length() * 1.15; c.position.set(m.x + d * 0.6, m.y + d * 0.4, m.z + d * 0.7); c.lookAt(m); }
  r.render(s, c); return { triangles: r.info.render.triangles, box: new THREE.Box3().setFromObject(s) };
};`;
const js = (await build({ stdin: { contents: page$, resolveDir: ROOT, loader: 'js' }, bundle: true, write: false, format: 'iife', logLevel: 'error' })).outputFiles[0].text;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url!.split('?')[0]); if (u === '/') return void r.writeHead(200, { 'content-type': 'text/html' }).end('<body style="margin:0"><script src="/_.js"></script>'); if (u === '/_.js') return void r.writeHead(200, { 'content-type': 'text/javascript' }).end(js);
  const f = path.join(ROOT, u); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) return void r.writeHead(404).end(); fs.createReadStream(f).pipe(r.writeHead(200)); });
await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } }); page.on('pageerror', (e) => console.log(`page: ${e.message}`)); page.setDefaultTimeout(110_000);
  await page.goto(`http://127.0.0.1:${(srv.address() as { port: number }).port}/`); const info = await page.evaluate(([l, c, z]) => (window as any).run(l, c, z), [list, cam, size] as const);
  await page.screenshot({ path: OUT }); console.log(`${OUT}: ${list.length} pieces, ${info.triangles} triangles drawn`, [...missing].map(([k, n]) => `${n} x ${k} not delivered`).join(', '));
} finally { await browser.close(); srv.close(); }
