/** Fifth Avenue, the Empire State and Madison Avenue in the running game (chat 4's north_shots.ts with this area's views): cameras stand on the
 *  sidewalk, the sim runs, nothing is hidden or moved but the HUD.
 *    npx tsx tools/exteriors/fifth_shots.ts <out dir> <HH:MM> <view,view…|all> [port] [tier] [extra query]     (DIST=<built tree>)
 *  WGPU_PROBE=<path to wgpuProbe.js> draws with WebGPU: each frame waits for the GPU to finish the one before. */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
type P3 = [number, number, number];
export const VIEWS: Record<string, { at: P3; to: P3 }> = {
  // the Empire State: the corner of W 33rd and Fifth, its door across the avenue, the shops on 34th, and from far off
  esb33: { at: [-7, 1.7, -808], to: [-70, 62, -862] }, esb33_up: { at: [-9, 1.7, -812], to: [-88, 160, -860] }, esb_door: { at: [-9, 1.7, -863], to: [-37, 9, -863] }, esb_close: { at: [-28, 1.7, -846], to: [-37, 4, -857] },
  esb34: { at: [-150, 1.7, -920], to: [-105, 20, -880] }, esb_madsq: { at: [20, 1.7, -87], to: [-101, 215, -860] }, esb_herald: { at: [-320, 1.7, -923], to: [-101, 130, -860] }, esb_34w: { at: [-620, 1.7, -923], to: [-101, 150, -860] },
  esb_mad34: { at: [143, 1.7, -924], to: [-101, 160, -860] }, esb_bryant: { at: [-292, 1.7, -1558], to: [-101, 210, -860] },
  store: { at: [-30, 1.7, -897], to: [15, 20, -945] }, f31e: { at: [-33, 1.65, -664], to: [-7, 16, -700] }, f32w: { at: [-8, 1.65, -742], to: [-36, 17, -776] }, f32e: { at: [-33, 1.65, -748], to: [-5, 11, -778] }, f33e: { at: [-33, 1.65, -826], to: [-6, 15, -856] }, f35w: { at: [-8, 1.65, -955], to: [-37, 15, -985] }, f31shops: { at: [-13, 1.65, -683], to: [-7, 3.4, -694] }, st31: { at: [-2, 1.65, -664], to: [60, 9, -652] }, m33e: { at: [121, 1.65, -826], to: [150, 15, -858] }, m33w: { at: [151, 1.65, -826], to: [120, 15, -858] }, m34e: { at: [121, 1.65, -908], to: [150, 15, -940] }, m35w: { at: [151, 1.65, -1006], to: [121, 15, -975] }, m34shops: { at: [142, 1.65, -935], to: [150, 3.4, -946] }, f277: { at: [-26.5, 1.65, -589.5], to: [1, 8.2, -566.5] }, f277x: { at: [-31.5, 1.65, -575.5], to: [-2, 9.2, -568] }, f277n: { at: [-30.5, 1.65, -559.9], to: [-5, 10.6, -559.9] }, store38: { at: [-12, 1.65, -1237], to: [-47, 15, -1208] }, store38c: { at: [-27.5, 1.65, -1201], to: [-37, 3.2, -1196] }, wilb: { at: [-6, 1.65, -572], to: [-47, 13.5, -601] }, wilbs: { at: [-34, 1.65, -585], to: [-56, 6.5, -598] }, f277s: { at: [-10.2, 1.6, -561.2], to: [-5.1, 3.5, -559.7] }, f277c: { at: [-28.4, 1.65, -559.9], to: [-5, 9.6, -559.9] }, esb_side: { at: [-108, 1.65, -906], to: [-101, 3.4, -897] }, f292: { at: [-7, 1.65, -637.6], to: [-35, 10.4, -637.6] }, f292s: { at: [-8, 1.65, -607], to: [-36, 10, -636] }, f277st: { at: [-9, 1.65, -593], to: [12, 5.5, -577] }, win_garden: { at: [-11.5, 1.65, -978.2], to: [-5.3, 2.1, -979.7] }, win_shore: { at: [-11.5, 1.65, -941.5], to: [-5.3, 2.1, -940] }, esb_lobby: { at: [-31.6, 1.65, -861.2], to: [-45, 2.1, -864.3] }, store_door: { at: [-10, 1.7, -940], to: [-3, 4.5, -954] }, mad34: { at: [130, 1.7, -830], to: [128, 24, -940] }, mad31: { at: [147, 1.7, -640], to: [120, 26, -760] }, mad28: { at: [130, 1.7, -400], to: [150, 24, -520] }, fifth28: { at: [-26, 1.7, -400], to: [-8, 28, -520] },
  fifth31: { at: [-7, 1.7, -640], to: [-30, 22, -790] }, fifth34s: { at: [-26, 1.7, -905], to: [-14, 16, -740] },
};
const [out, time, names, port = '8811', tier = 'high', extra = ''] = process.argv.slice(2), PORT = +port, PROBE = process.env.WGPU_PROBE;
fs.mkdirSync(out, { recursive: true });
// one preview server per tree: use the one that is up (several of these can share it), or start our own
const up = async () => { try { return (await fetch(`http://localhost:${PORT}/data/world.json`)).ok; } catch { return false; } };
const srv = (await up()) ? null : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', ...(process.env.OUTDIR ? ['--outDir', process.env.OUTDIR] : [])], { stdio: 'ignore', detached: true, cwd: process.env.DIST ?? process.cwd() });
for (let k = 0; k < 60 && !(await up()); k++) await new Promise((r) => setTimeout(r, 500));
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`);
const b = await chromium.launch({ args: [...(PROBE ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pose = (n: string) => { const v = VIEWS[n], [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y; return [x, +y.toFixed(2), z, +((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(1), +((Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI).toFixed(1)]; };
  const vs = names === 'all' ? Object.keys(VIEWS) : names.split(',');
  const p = await b.newPage({ viewport: { width: Number(process.env.WIDTH ?? 1280), height: Math.round((Number(process.env.WIDTH ?? 1280) * 9) / 16) } }); p.setDefaultTimeout(Number(process.env.WAIT ?? 600) * 1000); p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (/exteriors|hero/i.test(m.text()) && m.type() !== 'log') console.log(m.type(), m.text().slice(0, 300)); });
  if (PROBE) await p.addInitScript({ path: PROBE });
  await p.goto(`http://localhost:${PORT}/?${PROBE ? 'webgpu=1' : 'webgl=1'}&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${time}&weather=${process.env.WEATHER ?? 'clear'}&seed=1974&autoq=0&asynclink=0&look=hdr&clearhold=0&cam=${pose(vs[0]).join(',')}${extra ? '&' + extra : ''}`);
  await p.waitForFunction('window.__T74'); await p.evaluate(`window.__T74.renderer.domElement.id = 'surveycv'`); await p.addStyleTag({ content: 'body *{visibility:hidden!important}#surveycv{visibility:visible!important}' });
  // STORY=<flag>: every view twice, the second time after the story sets that flag in the same running game (needs a build whose debug object has narrative())
  const STORY = process.env.STORY, turns = vs.flatMap((n) => (STORY ? [[n, ''], [n, '_story']] : [[n, '']]));
  for (const [n, turn] of turns) {
    if (turn) { await p.evaluate(`window.__T74.narrative().flags['${STORY}'] = true`); } else if (STORY) await p.evaluate(`delete window.__T74.narrative().flags['${STORY}']`);
    const t0 = Date.now(); await p.evaluate(`window.__T74.setCamera(${pose(n).join(',')})`); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(4000);
    const say = process.env.WAIT ? setInterval(() => { p.evaluate(`(() => { const T = window.__T74, h = T.world.heroes; return JSON.stringify({ frames: T.drawnFrames, wanted: h.heroIds.size, building: !!h.nextBuild, next: !!h.next, waiting: [...h.heroes].filter(([, q]) => !q.group || q.pending !== undefined).map(([id, q]) => id + (q.group ? ' pending ' + q.pending : ' none')).slice(0, 8) }); })()`).then((r) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, r), () => {}); }, 60_000) : undefined; // WAIT=<s>: a longer wait, and what it is waiting for, once a minute
    await p.waitForFunction(`(() => { const h = window.__T74.world.heroes; if (!h) return true; const n = h.heroIds.size + '/' + !!h.nextBuild, w = window.__hw ??= { n: '', t: 0 }; if (n !== w.n) { w.n = n; w.t = performance.now(); } return !h.nextBuild && !h.next && [...h.heroes.values()].every((q) => q.group && q.pending === undefined) && performance.now() - w.t > 6000; })()`); clearInterval(say);
    const f0 = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${f0 + 4}`);
    const file = `${out}/${n}_${time.replace(':', '')}${turn}${process.env.WEATHER ? '_' + process.env.WEATHER : ''}${PROBE ? '_webgpu' : ''}.jpg`;
    if (!PROBE) await p.screenshot({ path: file, type: 'jpeg', quality: 86, timeout: 300_000 });
    else {
      const url = (await p.evaluate(`(async () => { const W = window.__wgpu, t = W.canvasTex, d = W.dev, w = t.width, h = t.height, row = Math.ceil((w * 4) / 256) * 256, b = d.createBuffer({ size: row * h, usage: 9 }), e = d.createCommandEncoder();
        e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [w, h]); d.queue.submit([e.finish()]); await b.mapAsync(1); const a = new Uint8Array(b.getMappedRange()), o = new ImageData(w, h), bgr = t.format.startsWith('bgra');
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * row + x * 4, j = (y * w + x) * 4; o.data[j] = a[i + (bgr ? 2 : 0)]; o.data[j + 1] = a[i + 1]; o.data[j + 2] = a[i + (bgr ? 0 : 2)]; o.data[j + 3] = 255; }
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(o, 0, 0); return c.toDataURL('image/jpeg', 0.86); })()`)) as string;
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log(await p.evaluate(`JSON.stringify({ errors: window.__wgpu.errorCount, first: window.__wgpu.errors[0], lost: window.__wgpu.lost, failed: window.__wgpu.failed.map((f) => f.label) })`));
    }
    const load = await p.evaluate(`(() => { const t = window.__T74, i = t.renderer.info.render; const n = { facade: 0, casters: 0, road: 0 }; let draws = 0; t.scene.traverse((o) => { if (!o.isMesh || !o.geometry.index) return; let q = o, v = true, r = ''; while (q) { v = v && q.visible; if (/^exteriors_/.test(q.name || '')) r = q.name; q = q.parent; } if (!v || !r) return; const c = Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3; if (o.name === 'ext_caster') n.casters += c; else if (r === 'exteriors_road') n.road += c; else { n.facade += c; if (c) draws++; } }); for (const k in n) n[k] = Math.round(n[k]); return JSON.stringify({ calls: i.drawCalls ?? i.calls, tris: i.triangles, ...n, facadeDraws: draws }); })()`);
    console.log(n + turn, time, tier, pose(n).join(','), load, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally { await b.close(); if (srv) process.kill(-srv.pid!); }
