/**
 * Vegetation cost profile (15x directive): per category, triangles, draws, shadow-caster triangles and overdraw
 * (fragments shaded per covered pixel) from a game camera.
 *   npx tsx tools/vegetation/overdraw.ts "<name>|<query>" ...   [--port 5179] [--w 1280 --h 720]
 * Overdraw: only the vegetation root renders, every material swapped to an additive count (emissive 1, no discard, no
 * depth write or test) into a half-float target, read back. That counts every fragment the GPU rasterises for the
 * category (alpha-tested leaf fragments are shaded before they are discarded), so it is an upper bound on shading
 * work: real depth testing against buildings would reject some. Pixels: 1280x720 at DPR 1.
 */
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const port = Number(opt('port', '5179')), W = Number(opt('w', '1280')), H = Number(opt('h', '720'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const s of args) {
  const [name, q] = s.split('|');
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(600000);
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; }); // tsx's name helper inside evaluate
  await page.goto(`http://localhost:${port}/?webgl=1&fresh=1&title=0&hud=0&minimap=0&camrel=1&timescale=0&asynclink=0&autoq=0&${q}`, { timeout: 180000 });
  await page.waitForFunction(() => (window as any).__T74, null, { timeout: 300000, polling: 1000 });
  await page.evaluate(() => (window as any).__T74.whenIdle());
  await page.waitForFunction(() => { let f: any = null; (window as any).__T74.scene.traverse((o: any) => { if (o.userData?.field) f = o.userData.field; }); return !f || f.complete; }, null, { timeout: 120000, polling: 1000 });
  await page.waitForTimeout(2500);
  const out = await page.evaluate(async () => {
    const T = (window as any).__T74, THREE = T.THREE, TSL = THREE.TSL, renderer = T.renderer, camera = T.camera;
    let field: any = null; T.scene.traverse((o: any) => { if (o.userData?.field) field = o.userData.field; });
    const root = field.root;
    const cat = (o: any): string => {
      const n: string = o.name ?? '';
      if (n.startsWith('tree:shadow')) return 'shadowProxy';
      if (n.includes('impost')) return 'impostor';
      if (n.startsWith('vegetation:dress')) return 'furniture';
      if (n === 'vegetation:litter') return 'litter';
      if (n === 'vegetation:tufts') return 'tufts';
      if (n === 'vegetation:lawn' || n === 'vegetation:walks') return 'lawn+walks';
      if (n === 'vegetation:wear' || n.includes('pit') || n.includes('edge') || n.includes('dirt')) return 'ground';
      const m = o.material; if (m && (m.side === THREE.DoubleSide) && m.alphaTest > 0) return 'leaves';
      return 'bark';
    };
    const meshes: any[] = []; root.traverse((o: any) => { if (o.isMesh && o.visible) meshes.push(o); });
    const catOf = new Map<any, string>(meshes.map((o) => [o, cat(o)]));
    // triangle and caster counts
    const tri: Record<string, number> = {}, casters: Record<string, number> = {}, draws: Record<string, number> = {};
    for (const o of meshes) {
      const g = o.geometry, base = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const inst = o.isInstancedMesh ? o.count : (g.instanceCount ?? 1);
      if (!inst) continue;
      const c = catOf.get(o)!, t = base * (Number.isFinite(inst) ? inst : 1);
      tri[c] = (tri[c] ?? 0) + t; draws[c] = (draws[c] ?? 0) + 1;
      if (o.castShadow) casters[c] = (casters[c] ?? 0) + t;
    }
    // overdraw: swap to additive count materials, one category at a time
    const parent = root.parent, idx = parent.children.indexOf(root);
    const tmp = new THREE.Scene(); tmp.add(root);
    const rt = new THREE.RenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType });
    const saved = new Map<any, any>();
    for (const o of meshes) {
      const m = o.material; saved.set(o, { m, vis: o.visible });
      const c = m.clone(); // node materials clone their nodes (position/wind/instancing kept)
      c.colorNode = TSL.vec3(0, 0, 0); c.emissiveNode = TSL.vec3(1, 1, 1); c.opacityNode = TSL.float(1); c.alphaTest = 0;
      c.normalNode = null; c.maskShadowNode = null; c.lights = false;
      c.transparent = true; c.blending = THREE.AdditiveBlending; c.depthWrite = false; c.depthTest = true; c.colorWrite = true; c.polygonOffset = false;
      c.fog = false; c.toneMapped = false;
      o.material = c;
    }
    const counts: Record<string, { covered: number; frags: number; avg: number; max: number }> = {};
    const cats = [...new Set(meshes.map((o) => catOf.get(o)!))].filter((c) => c !== 'shadowProxy');
    renderer.setRenderTarget(rt);
    const ac = renderer.autoClear; renderer.autoClear = false;
    for (const cname of [...cats, 'ALL']) {
      for (const o of meshes) o.visible = cname === 'ALL' ? catOf.get(o) !== 'shadowProxy' : catOf.get(o) === cname;
      // depth pre-pass: the city without the vegetation (buildings, engine ground), then count vegetation fragments
      // that pass the depth test against it (no vegetation self-occlusion: alpha-tested cards defeat early-z anyway)
      renderer.setClearColor(0x000000, 0); renderer.clear();
      renderer.render(T.scene, camera);
      renderer.clearColor();
      renderer.render(tmp, camera);
      const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, rt.width, rt.height);
      let covered = 0, frags = 0, mx = 0;
      const toF = (h: number) => { const s = (h & 0x8000) >> 15, e = (h & 0x7c00) >> 10, f = h & 0x03ff; return (s ? -1 : 1) * (e === 0 ? 6.103515625e-5 * (f / 1024) : Math.pow(2, e - 15) * (1 + f / 1024)); };
      for (let i = 0; i < px.length; i += 4) { const v = px instanceof Uint16Array ? toF(px[i]) : px[i]; if (v > 0.5) { covered++; frags += v; mx = Math.max(mx, v); } }
      counts[cname] = { covered: +(covered / (rt.width * rt.height) * 100).toFixed(1), frags: Math.round(frags), avg: +(frags / Math.max(1, covered)).toFixed(2), max: Math.round(mx) };
    }
    renderer.setRenderTarget(null); renderer.autoClear = ac;
    for (const [o, s] of saved) { o.material.dispose(); o.material = s.m; o.visible = s.vis; }
    parent.children.splice(idx, 0, root); root.parent = parent; tmp.children.length = 0;
    rt.dispose();
    return { tri, draws, casters, overdraw: counts, screenPx: window.innerWidth * window.innerHeight, stats: field.stats };
  });
  console.log(name, JSON.stringify(out));
  await page.close();
}
await browser.close();
