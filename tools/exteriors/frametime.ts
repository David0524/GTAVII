/** Two built trees, one view, traffic and people held still: milliseconds a frame, taking turns so that a busy machine hits both alike. On a software renderer only the ratio says
 *  anything, and it weighs pixels far more than a graphics card does.
 *    npx tsx tools/exteriors/frametime.ts <distA> <distB> <tier,tier> <x,z,yaw,pitch> [time] [rounds] */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import { loadTerrain, heightAt } from '../../src/shared/terrain';
const [A, B, tiers, at, time = '12:00', rounds = '4'] = process.argv.slice(2), [x, z, yaw, pitch] = at.split(',').map(Number);
const up = async (dir: string, port: number) => { const s = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore', detached: true }); for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${port}/`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); } return s; };
const srv = [await up(A, 8851), await up(B, 8852)]; await loadTerrain('http://localhost:8851/data/terrain.bin'); const y = (heightAt(x, z) + 1.85).toFixed(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try { for (const tier of tiers.split(',')) { const ms: number[][] = [[], []];
  for (let r = 0; r < +rounds; r++) for (const k of r % 2 ? [1, 0] : [0, 1]) { const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(900_000);
    await p.goto(`http://localhost:${8851 + k}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${time}&weather=clear&seed=1974&autoq=0&asynclink=0&look=hdr&gi=1&clouds=clear&sim=0&cam=${x},${y},${z},${yaw},${pitch}`); await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(25000);
    ms[k].push(await p.evaluate(`(async () => { const T = window.__T74, n = T.drawnFrames, t = performance.now(); while (T.drawnFrames < n + 25) await new Promise((r) => setTimeout(r, 5)); return (performance.now() - t) / (T.drawnFrames - n); })()`) as number); await p.close(); }
  const med = (a: number[]) => [...a].sort((q, w) => q - w)[a.length >> 1], [a, c] = ms.map(med); console.log(`${tier} ${time}: A ${a.toFixed(0)} ms, B ${c.toFixed(0)} ms, B/A ${(c / a).toFixed(3)} | A ${ms[0].map((v) => v.toFixed(0))} | B ${ms[1].map((v) => v.toFixed(0))}`); } }
finally { await b.close(); for (const s of srv) try { process.kill(-s.pid!); } catch { /* gone already */ } }
