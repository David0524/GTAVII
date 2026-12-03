/**
 * Lists every mesh within 4 m of the cutscene camera at a time (name, parent, world position, distance, visible chain,
 * frustumCulled, layers, material): for "why is this frame a wall" questions.
 *   npx tsx tools/ui/cineProbe.ts m17_two_bankers 8.3
 */
import { chromium } from 'playwright';
import { withServer } from './shots';
const [id, at] = [process.argv[2], Number(process.argv[3])];
await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage();
  await page.goto(`${base}/?title=0&quality=low`);
  await page.waitForFunction(() => (window as any).__T74?.ui?.cinema && (window as any).__T74.ui.state !== 'loading', null, { timeout: 240_000 });
  await page.waitForFunction(() => !!(window as any).__T74.ui.cinema.host?.actors, null, { timeout: 720_000, polling: 2000 });
  // SC=mission.a,mission.b forces sideComplete for those missions (showIf {sideComplete})
  if (process.env.SC) await page.evaluate(`(() => { const h = window.__T74.ui.cinema.host, ids = ${JSON.stringify((process.env.SC ?? '').split(','))}; const o = h.sideComplete?.bind(h); h.sideComplete = (m) => ids.includes(m) || !!o?.(m); })()`);
  await page.evaluate(`void window.__T74.ui.playCutscene(${JSON.stringify(id)}, { paused: true })`);
  await page.waitForFunction(() => (window as any).__T74?.ui?.cinema?.tl, null, { timeout: 240_000 });
  await page.evaluate(`(() => { const c = window.__T74.ui.cinema; c.setPaused(false); c.seek(${at}); })()`);
  await page.waitForTimeout(4000);
  await page.evaluate(`window.__T74.ui.cinema.setPaused(true)`);
  const r = await page.evaluate(`(() => {
    const T = window.__T74, cam = T.camera, sc = T.scene;
    const out = { cam: cam.position.toArray(), dir: null, hits: [], cast: [] };
    const THREE = T.THREE || null;
    const v = cam.getWorldDirection(cam.position.clone()); out.dir = v.toArray();
    // every mesh within 4 m of the camera: name, world position, visible chain, layers
    const tmp = cam.position.clone();
    sc.traverse((o) => { if (!o.isMesh) return; const p = o.getWorldPosition(tmp.clone()); const d = p.distanceTo(cam.position); if (d < ${Number(process.env.R ?? 4)}) { let vis = true, q = o; while (q) { if (!q.visible) vis = false; q = q.parent; } out.hits.push([o.name || o.type, o.parent && o.parent.name, p.toArray().map((n) => +n.toFixed(2)), +d.toFixed(2), vis, o.frustumCulled, o.layers.mask, o.material && o.material.name]); } });
    out.hits.sort((a, b) => a[3] - b[3]); out.hits = out.hits.slice(0, 40);
    out.camLayers = cam.layers.mask; out.near = cam.near; out.far = cam.far;
    const c = T.ui.cinema; out.shot = c.tl.shots[c.tl.shotIndexAt(c.t)].id; out.t = c.t; out.pose = c.pose;
    out.heads = Object.fromEntries((c.tl.actorIds ?? []).map((id) => [id, c.host.actors?.joint?.(id, 'Head'), ]));
    const ray = c.host.cameraRay; out.rayAhead = ray ? ray(cam.position.toArray(), v.toArray(), 12) : 'no ray';
    return out; })()`);
  console.log(JSON.stringify(r, null, 0));
  await page.screenshot({ path: `shots/cine/probe_${id}_${at}.png` });
  await browser.close();
});
process.exit(0);
