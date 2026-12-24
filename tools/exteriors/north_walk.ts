/** The real player on the Library's terrace, in the running game: npx tsx tools/exteriors/north_walk.ts <out dir> [port]. Puts the lead on the sidewalk,
 *  holds the forward key towards the doors, prints the feet and takes a picture at the top; then tries the wall beside the steps.
 *  With RAY="x,y,z,yaw,pitch,ndcX,ndcY" it also names what is drawn along that line of sight (for finding stray geometry). */
import fs from 'node:fs'; import { chromium } from 'playwright';
const [out, port = '8812'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(600_000); p.on('pageerror', (e) => console.log('pageerror', e.message));
  const cam = (process.env.RAY ?? '-14,12.65,-1463,85.2,9.9').split(',').map(Number);
  await p.goto(`http://localhost:${port}/?webgl=1&quality=high&fresh=1&title=0&hud=0&minimap=0&time=12:00&weather=clear&seed=1974&autoq=0&asynclink=0&cam=${cam.slice(0, 5).join(',')}`);
  await p.waitForFunction('window.__T74'); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(8000);
  if (process.env.RAY) console.log(await p.evaluate(`(() => { const T = window.__T74, sc = T.scene, V = T.camera.position.constructor, c = T.camera; c.updateMatrixWorld(); const o = c.position.clone(), d = new V(${cam[5]}, ${cam[6]}, 0.5).unproject(c).sub(o).normalize(), hits = []; const a = new V(), e = new V(), f = new V(), u = new V(), w = new V(), h = new V(), t = new V(), q = new V();
    sc.traverseVisible((m) => { if (!m.isMesh || !m.geometry.index) return; const P = m.geometry.attributes.position, I = m.geometry.index; if (!P.array.length || !I.array.length) return; const n = m.isInstancedMesh ? m.count : 1; for (let k = 0; k < Math.min(n, 3000); k++) { const M = m.matrixWorld.clone(); if (m.isInstancedMesh) { const L = M.clone(); m.getMatrixAt(k, L); M.multiply(L); } const inv = M.clone().invert(), oo = o.clone().applyMatrix4(inv), dd = o.clone().add(d).applyMatrix4(inv).sub(oo);
      if (m.geometry.boundingSphere) { const s = m.geometry.boundingSphere, x = s.center.clone().sub(oo), tt = x.dot(dd) / dd.lengthSq(); if (x.sub(dd.clone().multiplyScalar(tt)).length() > s.radius) continue; }
      const end = Math.min(I.count, m.geometry.drawRange.start + m.geometry.drawRange.count); for (let i = m.geometry.drawRange.start; i + 2 < end; i += 3) { a.fromBufferAttribute(P, I.getX(i)); e.fromBufferAttribute(P, I.getX(i + 1)); f.fromBufferAttribute(P, I.getX(i + 2)); u.subVectors(e, a); w.subVectors(f, a); h.crossVectors(dd, w); const g = u.dot(h); if (Math.abs(g) < 1e-9) continue; t.subVectors(oo, a); const r = t.dot(h) / g; if (r < 0 || r > 1) continue; q.crossVectors(t, u); const s = dd.dot(q) / g; if (s < 0 || r + s > 1) continue; const l = w.dot(q) / g; if (l > 0.3) { let y = m, nm = ''; while (y) { nm += (y.name || y.type) + '<'; y = y.parent; } hits.push([+l.toFixed(2), nm.slice(0, 120), m.material.name || m.material.type, o.clone().addScaledVector(d, l).toArray().map((z) => +z.toFixed(2)).join(' ')]); } } } });
    return hits.sort((x, y) => x[0] - y[0]).slice(0, 8).map((x) => x.join(' | ')).join('\\n'); })()`));
  else {
    const feet = () => p.evaluate('(() => { const q = window.__T74.player.pos; return [q.x, q.y, q.z].map((v) => +v.toFixed(2)); })()') as Promise<number[]>;
    const go = async (x: number, z: number, s: number, tag: string) => { // heading +90 degrees: facing west (-x)
      await p.evaluate(`(() => { const T = window.__T74; T.setMode('onfoot'); T.player.teleport(${x}, T.heightAt ? T.heightAt(${x}, ${z}) + 0.2 : 11.2, ${z}, Math.PI / 2); })()`); await p.waitForTimeout(3000); const track = [await feet()]; await p.keyboard.down('KeyA') /* the camera looks up the avenue: its left is west */; const t0 = Date.now(); while (Date.now() - t0 < s * 1000) { await p.waitForTimeout(3000); track.push(await feet()); const n = track.length; if (n > 4 && Math.hypot(track[n - 1][0] - track[n - 4][0], track[n - 1][2] - track[n - 4][2]) < 0.05) break; } await p.keyboard.up('KeyA');
      console.log(tag, track.map((q) => q.join(' ')).join(' -> ')); await p.screenshot({ path: `${out}/walk_${tag}.jpg`, type: 'jpeg', quality: 85, timeout: 300_000 }); };
    await go(-44.5, -1466.2, 240, 'steps'); await go(-44.5, -1482.2, 240, 'steps_north'); await go(-45, -1440, 90, 'wall');
  }
} finally { await b.close(); }
