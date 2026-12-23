// Live check of The Runaway from the Garden in the REAL build: the engine's MissionRuntime starts the herd objective,
// gameplay binds Duchess through the sim, the player stands on her north side and she should move off south; and
// what is DRAWN where she is (the horse body is the vehicles stream's). Screenshot looking at her.
// node tools/gameplay/liveHorse.cjs <engine checkout with dist/> <out dir>
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const W = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4190', '--strictPort'], { cwd: W, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 8000));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 874, height: 402 } });
  const cdp = await p.context().newCDPSession(p);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  const t0 = Date.now(), log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  await p.goto('http://localhost:4190/?title=0', { timeout: 120000 });
  await p.waitForFunction(() => !!(window.__T74?.gameplay?.g && window.__T74?.missions?.missions), null, { timeout: 480000, polling: 2000 });
  const begin = await p.evaluate(() => {
    const M = window.__T74.missions, m = M.missions.get('mission.side_garden_runaway'); if (!m) return { error: 'no mission.side_garden_runaway in this build' };
    const idx = m.objectives.findIndex((o) => o.type === 'herd'); if (idx < 0) return { error: 'no herd objective' };
    M.begin(m, idx); return { idx, text: m.objectives[idx].text };
  });
  log('begin ' + JSON.stringify(begin));
  const out = { begin, samples: [] };
  if (!begin.error) {
    await p.waitForTimeout(15000);
    for (let i = 0; i < 6; i++) {
      // stand 4 m north of her (north = -z in this city? use the herd's own from→to: stand on the side away from `to`)
      const s = await p.evaluate(() => {
        const T = window.__T74, g = T.gameplay.g, hs = T.sim.horseStates ?? [], h = hs[0], st = g.herdState();
        if (h && st) {
          const herd = g.horse?.herd?.spec; const to = herd ? herd.to : [h.x, h.z + 100];
          const dx = h.x - to[0], dz = h.z - to[1], L = Math.hypot(dx, dz) || 1; // from her, away from the target
          const px = h.x + dx / L * 4, pz = h.z + dz / L * 4;
          T.player.teleport(px, T.player.pos.y, pz, 0);
        }
        return { horse: h ? { x: +h.x.toFixed(1), z: +h.z.toFixed(1), state: h.state, calm: h.calm } : null, herd: st };
      });
      out.samples.push(s); log(`sample ${i}: ${JSON.stringify(s)}`);
      await p.waitForTimeout(12000);
    }
    // what is drawn at her
    out.drawn = await p.evaluate(() => { const T = window.__T74, h = (T.sim.horseStates ?? [])[0]; if (!h) return null; const V = new T.camera.position.constructor(), names = []; T.scene.traverse((o) => { if (!(o.isMesh || o.isSkinnedMesh || o.isGroup) || !o.parent) return; o.getWorldPosition(V); if (Math.hypot(V.x - h.x, V.z - h.z) < 2.5 && o.parent !== T.scene && !/^(world|parks|streetFurniture|signal|vehicle|skyline|streetLights)/.test(o.parent.name || '')) names.push(`${o.parent.name || '?'}/${o.name || o.type}`); }); return [...new Set(names)].slice(0, 20); });
    log('drawn near her: ' + JSON.stringify(out.drawn));
    const h0 = out.samples[0]?.horse, h1 = out.samples.at(-1)?.horse;
    out.moved = h0 && h1 ? +Math.hypot(h1.x - h0.x, h1.z - h0.z).toFixed(1) : null;
    try { await p.evaluate(() => { const T = window.__T74, h = (T.sim.horseStates ?? [])[0]; if (h) T.setCamera(h.x, 3, h.z + 7, 0, -20); }); await p.waitForTimeout(6000); const r = await Promise.race([cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 150000))]); fs.writeFileSync(`${OUT}/horse.jpg`, Buffer.from(r.data, 'base64')); out.shot = 'horse.jpg'; } catch (e) { out.shot = 'none: ' + e.message; }
  }
  out.pageErrors = errs.slice(0, 10);
  fs.writeFileSync(`${OUT}/horse.json`, JSON.stringify(out, null, 1));
  log(`moved ${out.moved} m; herd ${JSON.stringify(out.samples?.at(-1)?.herd ?? null)}; page errors ${errs.length}`);
  await b.close(); srv.kill();
})().catch((e) => { console.error('failed', e); process.exit(1); });
