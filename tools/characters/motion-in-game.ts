/** Films the lead in the real game in fixed time steps (curb, stairs, turn, jog; cutscene shots). Needs a game tree whose main.ts carries
 *  the __steps/__side hooks (tools/characters/motion-in-game.patch): apply it to a throwaway worktree, never to a branch. */
// @ts-nocheck
import { chromium } from 'playwright';
import fs from 'node:fs';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const base = arg('base', 'http://localhost:5811'), OUT = arg('out', '/tmp/x'), old = args.includes('--old'), mode = arg('mode', 'game'), only = arg('only', '');
fs.mkdirSync(OUT, { recursive: true });
const log = (...a: unknown[]) => { const s = `${new Date().toISOString().slice(11, 19)} ${a.join(' ')}`; fs.appendFileSync(`${OUT}/run.log`, s + '\n'); console.log(s); };
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await br.newPage({ viewport: { width: 640, height: 1200 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(1200000);
page.on('pageerror', (e) => log('pageerror', e.message)); page.on('console', (m) => { if (m.type() === 'error') log('err', m.text().slice(0, 200)); });
const q = 'title=0&quality=high&autoq=0&asynclink=0&hud=0&minimap=0&time=15:00&timescale=0&fresh=1' + (mode === 'game' ? `&at=${arg('at', '-10,-60,0')}` : '') + (old ? '&oldgait=1&oldalign=1&oldmarks=1&oldskirt=1&oldturn=1' : '');
await page.goto(`${base}/?${q}`); await page.waitForFunction('window.__T74 && window.__T74.ui', null);
await page.waitForFunction('window.__T74.ui.state !== "loading"'); log('state', await page.evaluate('window.__T74.ui.state'));
await page.evaluate('window.__T74.whenIdle()'); log('idle');
await page.waitForFunction('!!window.__T74.ui.cinema && !!window.__T74.ui.cinema.host && !!window.__T74.ui.cinema.host.actors', null, { polling: 1000 });
await page.waitForFunction('!!(window.__T74.body && window.__T74.body.bones)', null, { polling: 1000 }); log('cast');
await page.addStyleTag({ content: 'body > *:not(#app):not(canvas){visibility:hidden!important} canvas{visibility:hidden!important} #app > canvas:first-of-type{visibility:visible!important}' });
await page.evaluate(`(() => { const W = window; W.__run = (n, dt) => new Promise((r) => { W.__stepDt = dt; W.__steps = n; const p = () => (W.__steps <= 0 ? requestAnimationFrame(() => r()) : setTimeout(p, 4)); p(); }); })()`);
const run = (n: number, dt = 1 / 30) => page.evaluate(`window.__run(${n}, ${dt})`);
if (mode === 'game') {
  if (args.includes('--scan')) {
    log(await page.evaluate(`(() => { const T = window.__T74, p = T.player, P = T.physics, R = 70, st = 0.4, N = Math.round(2 * R / st), H = new Float32Array(N * N);
      const y0 = p.pos.y; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const d = P.ray(p.pos.x - R + i * st, y0 + 2.2, p.pos.z - R + j * st, 0, -1, 0, 7, p.collider); H[i * N + j] = d === null ? NaN : y0 + 2.2 - d; }
      const out = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const [a, b, h] of [[1, 0, -90], [-1, 0, 90], [0, 1, 180], [0, -1, 0]]) { const L = 5, i2 = i + a * L, j2 = j + b * L; if (i2 < 0 || j2 < 0 || i2 >= N || j2 >= N) continue; const g = (k) => H[(i + a * k) * N + j + b * k]; const d = g(L) - g(0); let mono = true, mx = 0; for (let k = 1; k <= L; k++) { const s = g(k) - g(k - 1); if (!(s > 0.02)) mono = false; mx = Math.max(mx, s); }
        if (d > 0.08 && d < 1.8 && (mono || (d < 0.2 && mx > 0.11 && mx < 0.2 && Math.abs(g(0) - g(1)) < 0.03 && Math.abs(g(L) - g(L - 1)) < 0.03))) out.push([mono ? 'slope' : 'curb', +(p.pos.x - R + i * st).toFixed(1), +g(0).toFixed(2), +(p.pos.z - R + j * st).toFixed(1), h, +d.toFixed(2)]); }
      const S = out.filter((o) => o[0] === 'slope').sort((a, b) => b[5] - a[5]), C = out.filter((o) => o[0] === 'curb'); return JSON.stringify({ pos: p.pos, nS: S.length, S: S.filter((_, i) => i % Math.max(1, S.length >> 4) === 0).slice(0, 18), nC: C.length, C: C.filter((_, i) => i % Math.max(1, C.length >> 3) === 0).slice(0, 10) }); })()`));
  }
}
const calm = () => page.evaluate(`(() => { const T = window.__T74; try { T.worldClock.minutes = 14 * 60; T.worldClock.weather = 'clear'; } catch {} T.scene.traverse((o) => { if (o.userData && o.userData.crowdStats) o.visible = false; }); const cv = T.renderer.domElement; for (const e of document.querySelectorAll('canvas')) e.style.setProperty('visibility', e === cv ? 'visible' : 'hidden', 'important'); })()`);
const measure = (who: string | null) => page.evaluate(`(() => { const T = window.__T74, who = ${JSON.stringify(who)}; const A = T.ui.cinema.host.actors, j = (n) => who ? A.joint(who, n).slice() : T.body.jointWorld(n).toArray(); const o = {}; for (const n of ['thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r','pelvis']) o[n] = j(n); return o; })()`) as Promise<Record<string, number[]>>;
const summary = (rows: Record<string, number[]>[], dt: number) => {
  let hi = -99, lo = 99, kn = 0; const slide: number[] = []; let dist = 0;
  rows.forEach((r, i) => { const pv = rows[i - 1]; if (!pv) return; const dx = r.pelvis[0] - pv.pelvis[0], dz = r.pelvis[2] - pv.pelvis[2], L = Math.hypot(dx, dz); dist += L; const fx = L > 1e-3 ? dx / L : 0, fz = L > 1e-3 ? dz / L : 0;
    for (const s of ['l', 'r']) { const a = r[`thigh_${s}`], b = r[`calf_${s}`], c = r[`foot_${s}`]; const p = Math.atan2((b[0] - a[0]) * fx + (b[2] - a[2]) * fz, a[1] - b[1]) * 57.3; hi = Math.max(hi, p); lo = Math.min(lo, p); const u = a.map((v, k) => v - b[k]), w = c.map((v, k) => v - b[k]); kn = Math.max(kn, 180 - Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)))) * 57.3); }
    const low = r.ball_l[1] < r.ball_r[1] ? 'ball_l' : 'ball_r'; slide.push(Math.hypot(r[low][0] - pv[low][0], r[low][2] - pv[low][2]) / dt); });
  slide.sort((a, b) => a - b); return `thigh ${lo.toFixed(0)}..${hi.toFixed(0)} knee ${kn.toFixed(0)} speed ${(dist / dt / Math.max(1, rows.length - 1)).toFixed(2)} lower-foot slide median ${(slide[slide.length >> 1] ?? 0).toFixed(2)} m/s`;
};
const film = async (name: string, who: string | null, n = 6, every = 5, dt = 1 / 30, act?: (k: number) => Promise<void>) => { const rows: Record<string, number[]>[] = []; for (let f = 0; f < n; f++) { if (act) await act(f); for (let e = 0; e < every; e++) { await run(1, dt); rows.push(await measure(who)); } await page.screenshot({ path: `${OUT}/${name}_${f}.png`, timeout: 600000 }); } log(name, summary(rows, dt)); fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(rows)); };
const want = (n: string) => !only || only.split(',').includes(n);
if (mode === 'game' && !args.includes('--scan')) {
  const C = JSON.parse(fs.readFileSync(arg('cases', 'cases.json'), 'utf8')) as { name: string; x: number; y: number; z: number; h: number; pre: number; move: [number, number]; sprint?: boolean; bag?: string; turn?: number; stopAt?: number; startAt?: number; n?: number; every?: number; side?: number; d?: number; fov?: number }[];
  for (const c of C) if (want(c.name)) {
    await page.evaluate(`(() => { const T = window.__T74, h = ${c.h} * Math.PI / 180; T.input.touchMove.x = T.input.touchMove.y = 0; T.player.teleport(${c.x}, ${c.y}, ${c.z}, h); T.orbit.snap(T.player.pos, h); T.orbit.yaw = h; if (T.body.attachProp) T.body.attachProp(${c.bag ? JSON.stringify(c.bag) : 'null'}); window.__side = { a: h + ${(c.side ?? 90)} * Math.PI / 180, d: ${c.d ?? 3.6}, h: 1.1, look: 0.92, fov: ${c.fov ?? 34} }; })()`);
    await calm(); await run(20); const mv = (x: number, y: number) => page.evaluate(`(() => { const T = window.__T74; T.input.touchMove.x = ${x}; T.input.touchMove.y = ${y}; T.orbit.yaw = ${c.h} * Math.PI / 180; })()`);
    if (c.startAt === undefined) await mv(...c.move); await run(c.pre);
    await film(c.name, null, c.n ?? 6, c.every ?? 5, 1 / 30, async (f) => { if (f === c.startAt) await mv(...c.move); if (f === c.stopAt) await mv(0, 0); if (f === c.turn) await mv(c.move[0], -c.move[1]); if (c.startAt === undefined || f > c.startAt) { /* hold the heading the keys are relative to */ await page.evaluate(`window.__T74.orbit.yaw = ${c.h} * Math.PI / 180`); } });
    if (c.name === 'walk' || c.name === 'curb_up') log(c.name, 'ground', await page.evaluate(`(() => { const T = window.__T74, b = T.body, V = b.object.position.constructor, R = new (T.THREE_RAY ?? Object)(); const p = T.player.pos; const phys = T.physics.ray(p.x, p.y + 1, p.z, 0, -1, 0, 3, T.player.collider); let best = null, nm = ''; const o = new V(p.x, p.y + 1.0, p.z), v0 = new V(), v1 = new V(), v2 = new V(); T.scene.traverse((m) => { if (!m.isMesh || !m.visible || m.isSkinnedMesh || m.isInstancedMesh || !m.geometry?.attributes?.position) return; const g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count; if (n > 900000) return; if (!g.boundingSphere) g.computeBoundingSphere(); const c = g.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); if (Math.hypot(c.x - o.x, c.z - o.z) > g.boundingSphere.radius * 1.5 + 1) return; for (let i = 0; i < n; i += 3) { const ix = (k) => I ? I.getX(i + k) : i + k; v0.fromBufferAttribute(P, ix(0)).applyMatrix4(m.matrixWorld); v1.fromBufferAttribute(P, ix(1)).applyMatrix4(m.matrixWorld); v2.fromBufferAttribute(P, ix(2)).applyMatrix4(m.matrixWorld); const d = (v1.z - v2.z) * (v0.x - v2.x) + (v2.x - v1.x) * (v0.z - v2.z); if (Math.abs(d) < 1e-9) continue; const a = ((v1.z - v2.z) * (o.x - v2.x) + (v2.x - v1.x) * (o.z - v2.z)) / d, bb = ((v2.z - v0.z) * (o.x - v2.x) + (v0.x - v2.x) * (o.z - v2.z)) / d; if (a < 0 || bb < 0 || a + bb > 1) continue; const y = a * v0.y + bb * v1.y + (1 - a - bb) * v2.y; if (y < o.y && (best === null || y > best)) { best = y; nm = m.name || m.material?.name || m.parent?.name; } } }); return JSON.stringify({ player: +p.y.toFixed(3), bodyRoot: +b.object.position.y.toFixed(3), collider: phys === null ? null : +(p.y + 1 - phys).toFixed(3), drawnGround: best === null ? null : +best.toFixed(3), mesh: nm }); })()`));
    log(c.name, 'at', await page.evaluate('JSON.stringify(window.__T74.player.pos)'));
  }
}
if (mode === 'cine' || arg('scenes', '')) for (const spec of arg('scenes', '').split(',')) {
  const [sc, shot, who, t0, side] = spec.split(':');
  await page.evaluate(`void window.__T74.ui.playCutscene('${sc}', { paused: true })`); await page.waitForFunction('window.__T74.ui.cinema && window.__T74.ui.cinema.tl'); log(sc, 'loaded');
  await page.evaluate(`delete window.__steps`);
  const st = await page.evaluate(`(() => { const c = window.__T74.ui.cinema, i = c.tl.shots.findIndex((s) => s.id === '${shot}'); return c.tl.shotStart[i]; })()`) as number;
  // stream the place in at the shot, then play it from its first frame
  await page.evaluate(`(() => { const c = window.__T74.ui.cinema; c.setPaused(false); window.__iv = setInterval(() => c.seek(${st + 0.05}), 300); })()`); await page.waitForTimeout(25000); await page.evaluate(`window.__T74.whenIdle && Promise.race([window.__T74.whenIdle(), new Promise((r) => setTimeout(r, 120000))])`);
  await page.evaluate(`(() => { clearInterval(window.__iv); const c = window.__T74.ui.cinema; c.seek(${st + 0.02}); c.setPaused(false); })()`);
  await page.evaluate(`(() => { const T = window.__T74; for (const e of document.querySelectorAll('canvas')) e.style.setProperty('visibility', e === T.renderer.domElement ? 'visible' : 'hidden', 'important'); })()`); await page.evaluate('window.__side = undefined'); await run(Math.round(+t0 * 30));
  // the shot's own camera, then from the side
  await page.setViewportSize({ width: 1600, height: 900 }); await run(1); await page.screenshot({ path: `${OUT}/${sc}_${shot}_cam.png`, timeout: 600000 }); await page.setViewportSize({ width: 640, height: 1200 });
  const p0 = await measure(who); await run(2); const p1 = await measure(who); const yaw = Math.atan2(p1.pelvis[0] - p0.pelvis[0], p1.pelvis[2] - p0.pelvis[2]);
  await page.evaluate(`window.__side = { a: ${yaw} + ${+(side ?? 90)} * Math.PI / 180, d: 4.2, h: 1.15, look: 0.92, fov: 34, who: '${who}' }`);
  await film(`${sc}_${shot}`, who, 6, 5); await page.evaluate(`(() => { window.__side = undefined; delete window.__steps; window.__T74.ui.cinema.skip?.(); })()`); await page.waitForTimeout(3000);
}
log('done'); await br.close(); process.exit(0);
