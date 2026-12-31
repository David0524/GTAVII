/** Does a front hidden by the houses in between (sight.ts) switch while any of it is in view? The camera goes round a corner step by step. At every step the picture is taken with the answers
 *  given at the step before (as stale as the game's can be: 16 frames), and again with every front in full; people, cars and clouds stand still, so only a front that switched late can differ.
 *    npx tsx tools/exteriors/walkpop.ts <tier> [case]   from a built tree; writes OUT/<case>_<step>_{sight,full}.jpg and prints the pixels that differ */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
const [tier = 'high', only] = process.argv.slice(2), PORT = +(process.env.PORT ?? 8795), OUT = process.env.OUT ?? 'shots/exteriors/survey';
interface Case { path: [number, number][]; to: [number, number]; step: number; ring: number }
/** walking: 0.75 m in 16 frames at 30 a second; driving: 8 m, and the ring that ExteriorHeroes takes at that speed */
const CASES: Record<string, Case> = {
  walk_29_5: { path: [[-30, -462], [-30, -430]], to: [-120, -430], step: 1.5, ring: 5 }, walk_31_6: { path: [[-336, -700], [-336, -660]], to: [-250, -664], step: 1.5, ring: 5 },
  drive_29_5: { path: [[-22, -520], [-22, -400]], to: [-110, -430], step: 8, ring: 12 }, drive_31_6: { path: [[-332, -730], [-332, -640]], to: [-240, -664], step: 8, ring: 12 } };
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 90; i++) { if (await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try { for (const [id, c] of Object.entries(CASES)) { if (only && !only.split(',').includes(id)) continue;
  const [A, B] = c.path, L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / c.step), at = (i: number) => { const x = A[0] + ((B[0] - A[0]) * i) / n, z = A[1] + ((B[1] - A[1]) * i) / n, dx = c.to[0] - x, dz = c.to[1] - z; return [+x.toFixed(2), +(heightAt(x, z) + 1.85).toFixed(2), +z.toFixed(2), +((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(1), 8]; };
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(1_200_000);
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=12:00&weather=clear&seed=1974&autoq=0&asynclink=0&sim=0&look=hdr&cam=${at(0).join(',')}`);
  await p.waitForFunction('window.__T74'); await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas{visibility:visible!important}' }); await p.evaluate('window.__T74.whenIdle()');
  await p.waitForFunction(`(() => { const h = window.__T74.world.heroes, n = h.heroIds.size + '/' + !!h.nextBuild, w = window.__hw ??= { n: '', t: 0 }; if (n !== w.n) { w.n = n; w.t = performance.now(); } return !h.nextBuild && h.heroIds.size > 0 && performance.now() - w.t > 10000; })()`, null, { timeout: 600000, polling: 1000 });
  await p.evaluate(`(() => { const T = window.__T74, h = T.world.heroes; for (const o of T.scene.children) if (/traffic|vehicle|crowd|people|character|npc|pedestrian|cloud|bird/i.test(o.name)) o.visible = false; const own = h.updateNear.bind(h); window.__own = own; h.updateNear = function () {};
    window.__ask = (x, z, on) => { h.sight = on; h.ring = ${c.ring}; h.was.x = NaN; for (const q of h.heroes.values()) q.hid = undefined; own({ x, z }); window.__hid = [...h.heroes.values()].filter((q) => q.hid).map((q) => q.id); return window.__hid; }; })()`);
  const frames = async (k: number) => { const f = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames > ${f + k}`); };
  let last: string[] = [];
  for (let i = 1; i <= n; i++) { const a = at(i - 1), q = at(i); await p.evaluate(`window.__T74.setCamera(${q.join(',')})`); await frames(4);
    const hid = await p.evaluate(`window.__ask(${a[0]}, ${a[2]}, true)`) as string[], gone = last.filter((v) => !hid.includes(v)), come = hid.filter((v) => !last.includes(v)); last = hid; await frames(3); const s1 = await p.screenshot({ type: 'png', timeout: 600000 });
    await p.evaluate(`window.__ask(${a[0]}, ${a[2]}, false)`); await frames(3); const s2 = await p.screenshot({ type: 'png', timeout: 600000 });
    const d = await p.evaluate(`(async ([a, b]) => { const im = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }; const p = await im(a), q = await im(b); let n = 0, m = 0; for (let i = 0; i < p.length; i += 4) { const e = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (e > 12) n++; if (e > m) m = e; } return [n, m]; })(${JSON.stringify([s1.toString('base64'), s2.toString('base64')])})`) as [number, number];
    fs.writeFileSync(`${OUT}/${id}_${String(i).padStart(2, '0')}.png`, s1); if (d[0] > 40) fs.writeFileSync(`${OUT}/${id}_${String(i).padStart(2, '0')}_full.png`, s2);
    console.log(id, `step ${i}/${n}`, `at ${q[0]},${q[2]}`, `hidden ${hid.length}`, gone.length ? `now in full: ${gone.join(' ')}` : '', come.length ? `now far: ${come.join(' ')}` : '', `| pixels that differ ${d[0]}, by at most ${d[1]}`); }
  await p.close(); } } finally { await b.close(); process.kill(-srv.pid!); }
