/**
 * Is any material built without the scene's lights (pure black for the whole run; render/shaderOutputs.ts, rule 1)? Starts the game anew each time and reads every shader it made.
 *   npx tsx tools/streets/blackCheck.ts <dist> [runs = 8] [view = jam_night] [time = 12:30]
 * Each run also forces the case: a mesh of a new plain material is thrown away before its first shader, then a second one of that kind is drawn. Done twice, with
 * the guard and with three's own method back in its place: the first must come out lit, the second shows what the guard prevents.
 */
import { chromium } from 'playwright';
import { serve } from './serve'; import { VIEWS } from './views'; import { heightAt, loadTerrain } from '../../src/shared/terrain';
const [dist, runs = '8', view = 'jam_night', time = '12:30'] = process.argv.slice(2), srv = await serve(dist); await loadTerrain(`${srv.base}/data/terrain.bin`);
const v = VIEWS[view], [x, h, z] = v.at, y = h + heightAt(x, z), dx = v.to[0] - x, dz = v.to[2] - z, cam = [x, y.toFixed(3), z, ((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(2), 2].join(',');
let bad = 0, idle = 0; // idle: nothing was thrown away before its first shader, so the run says nothing about the fault
for (let n = 1; n <= +runs; n++) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now();
  try {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(400_000); await p.addInitScript('globalThis.__name = (f) => f;');
    await p.goto(`${srv.base}/?webgl=1&quality=high&fresh=1&title=0&hud=0&minimap=0&time=${time}&timescale=0&weather=clear&seed=1974&autoq=0&adaptive=0&warm=0&look=hdr&sun=1.5&daylook=1&adapt=2&gi=1&sound=0&cam=${cam}`); await p.waitForFunction('window.__T74');
    await p.evaluate('Promise.race([window.__T74.whenIdle(), new Promise((r) => setTimeout(r, 200000))])'); await p.waitForTimeout(4000);
    const r = await p.evaluate(() => { const T = (window as any).__T74, c = T.renderer._nodes.nodeBuilderCache as Map<unknown, { fragmentShader?: string }>; let all = 0, dark = 0; for (const s of c.values()) { all++; if (/vec3\( 0\.0, 0\.0, 0\.0 \) \+ EmissiveColor/.test(s.fragmentShader ?? '')) dark++; } return { all, dark, spared: T.shaderOutputs?.spared, wrong: T.shaderOutputs?.wrong?.length }; });
    const forced = await p.evaluate(async () => {
      const T = (window as any).__T74, R = T.renderer, N = R._nodes, G = R._geometries, B = R.backend, draw = B.draw, frames = (n: number) => new Promise<void>((r) => { const at = T.drawnFrames + n, t = () => (T.drawnFrames >= at ? r() : requestAnimationFrame(t)); t(); });
      let ro: any = null; B.draw = function (o: any, i: any) { if (!ro && o.material.name === 'streetPoles' && o.camera.isPerspectiveCamera) ro = o; return draw.call(this, o, i); }; await frames(3); B.draw = draw; if (!ro) return null;
      const Geo = ro.geometry.constructor, Mesh = Object.getPrototypeOf(ro.object.constructor), dark = (s: any) => /vec3\( 0\.0, 0\.0, 0\.0 \) \+ EmissiveColor/.test(s?.fragmentShader ?? '');
      const go = async (kind: number) => { // `kind`: a depth offset factor nobody else uses, so the material has a key of its own
        const make = () => { const g = new Geo(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, ro.geometry.attributes[k].clone()); g.setIndex(ro.geometry.index.clone()); g.computeBoundingSphere(); const m = ro.material.clone(); m.name = 'forced'; m.alphaTest = kind; const o = new Mesh(g, m); o.position.set(R_X, 0, R_Z); o.receiveShadow = kind > 0.0015; return o; };
        const R_X = ro.camera.position.x, R_Z = ro.camera.position.z - 6, a = make(); ro.scene.add(a); a.updateMatrixWorld(true); const early = R._objects.get(a, a.material, ro.scene, ro.camera, ro.lightsNode, ro.context, ro.clippingContext, ro.passId), key = N.getForRenderCacheKey(early), before = N.nodeBuilderCache.has(key);
        const lights = ro.lightsNode.getLights(); ro.lightsNode.setLights([]); /* as three leaves it between two pictures early in a run */ a.geometry.dispose(); ro.lightsNode.setLights(lights); a.removeFromParent(); const left = N.nodeBuilderCache.get(key); return { before, builtOutside: !!left, unlit: dark(left) }; };
      const withGuard = await go(0.001), own = G.deleteNodeAttributes; delete G.deleteNodeAttributes; const without = await go(0.002); G.deleteNodeAttributes = own; return { withGuard, without, guard: own !== Object.getPrototypeOf(G).deleteNodeAttributes };
    }); console.log(`run ${n} forced:`, JSON.stringify(forced)); if (!forced?.guard || forced.withGuard.builtOutside || !forced.without.unlit) bad++; // (without the guard it must fail, or the test proves nothing)
    if (r.dark || r.all < 100) bad++; if (!r.spared) idle++; console.log(`run ${n}: ${r.dark} of ${r.all} shaders without light, ${r.spared} stray builds spared, ${r.wrong} wrong outputs, ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) { bad++; console.log(`run ${n} FAILED`, (e as Error).message.slice(0, 200)); } finally { await b.close(); }
}
srv.close(); console.log(bad ? `${bad} bad` : 'all clean', idle ? `, but ${idle} of them never met the case` : ''); process.exit(bad ? 1 : 0);
