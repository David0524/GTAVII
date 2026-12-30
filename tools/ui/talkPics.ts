/** Every line of a talk of a job, photographed in the running game, with who speaks and where he is in the picture. The player is put near them, as if he had walked up.
 *    npx tsx tools/ui/talkPics.ts mission.dusk_on_broadway#o5,mission.dusk_on_broadway#o7 [--quality low] [--from 3.6] --port 5281 --out DIR
 *  --from: metres off when he arrives; from farther than 3 the mark and the key are photographed first, and then pressed. A fight: a picture every second for 8 s. */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, OUT = path.resolve(arg('--out', 'shots/talk')), FROM = Number(arg('--from', '3.6')); fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900_000);
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200))); p.on('console', (m) => { if (/\[mission\]/.test(m.text())) console.log('  ', m.text().slice(0, 200)); });
  await p.addInitScript('Element.prototype.requestPointerLock = async function () {}; globalThis.__name = (f) => f;'); await p.goto(`${base}/?title=0&autoq=0&quality=${arg('--quality', 'low')}&look=hdr&time=${arg('--time', '21:00')}`);
  await p.waitForFunction(() => { const T = (window as any).__T74; return T?.missions?.missions && T.ui?.cinema?.host?.actors && (T.ui.cinema.playing || T.ui.state === 'play'); }, null, { polling: 1000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const T = (window as any).__T74; if (T.ui.cinema.playing) T.ui.cinema.stop(true); const h = T.missions.host, say = h.say; (window as any).__line = null; h.say = (l: any, s: string) => { (window as any).__line = { id: `${s}#${l.id}`, by: l.speaker, text: l.text }; return say.call(h, l, s); }; });
  const snap = async (n: string) => { await p.screenshot({ path: path.join(OUT, `${n}.png`), timeout: 240_000 }); };
  for (const job of a[0].split(',')) {
    const [mid, oid] = job.split('#'), tag = `${mid.replace('mission.', '')}_${oid}`;
    const got = await p.evaluate(({ mid, oid }) => { const M = (window as any).__T74.missions, m = M.missions.get(mid), i = m?.objectives.findIndex((o: any) => o.id === oid) ?? -1; if (i < 0) return null; if (M.active) M.abandon(); (window as any).__line = null; if (m.playAs && (window as any).__T74.party.activeId !== m.playAs) void M.host.switchLead?.(m.playAs, null, 'cut'); M.begin(m, i); const o = m.objectives[i], w = M.where(o.place ?? o.marker ?? o.at); return { type: o.type, w }; }, { mid, oid });
    if (!got) { console.log(job, 'no such step'); bad++; continue; } console.log(job, got.type);
    if (got.w) await p.evaluate(({ w }: any) => { const T = (window as any).__T74; T.player.teleport(w.x, (T.surfaceAt?.(w.x, w.z) ?? T.player.pos.y) + 0.05, w.z, T.player.heading); }, got as any);
    // to the people: those who are staged, by the runtime's own wish; into the room by its places
    const near = await p.waitForFunction(({ from }) => { const T = (window as any).__T74, M = T.missions, W = M.wantsMark, room = M.roomWanted; if (M.active?.busy) return { d: -1 }; if (W) { (window as any).__at ??= 0; const y = W.y, k = [...Array(24)].map((_, i) => i * Math.PI / 12).map((q) => ({ x: W.x + Math.sin(q) * from, z: W.z + Math.cos(q) * from })).find((q) => { const L = Math.hypot(W.x - q.x, W.z - q.z), R = T.physics.world.castRay(new T.RAPIER.Ray({ x: q.x, y: y + 1.2, z: q.z }, { x: (W.x - q.x) / L, y: 0, z: (W.z - q.z) / L }), L - 0.5, true); return !R; }); if (k && W.d > from + 0.8) { T.player.teleport(k.x, y + 0.05, k.z, Math.atan2(-(W.x - k.x), -(W.z - k.z))); return false; } return { d: W.d, label: W.label }; }
      const slots = room ? T.interiors?.slots(room) ?? [] : [], P = T.player.pos, s = slots.find((q: any) => /lobby|public|stand/.test(q.role)) ?? slots[0]; // not in the room yet: one of its places
      if (s && !T.interiors.inside(P.x, P.y + 1, P.z)) T.player.teleport(s.x, s.y + 0.05, s.z, 0); return false; }, { from: FROM }, { polling: 1500, timeout: 240_000 }).then((h) => h.jsonValue() as Promise<{ d: number; label?: string }>).catch(() => null);
    console.log('  near', JSON.stringify(near));
    if (near && near.d > 0) { await p.waitForTimeout(2500); await snap(`${tag}_0_wait`); console.log('  on screen:', await p.evaluate(() => `${(document.querySelector('.u-ctx.on') as HTMLElement | null)?.innerText?.replace(/\s+/g, ' ') ?? 'no key'}; mark ${!!document.querySelector('.wt-goal')}`)); await p.evaluate(() => (window as any).__T74.missions.talkNow()); }
    if (got.type !== 'dialogue') { for (let k = 0; k < 8; k++) { await p.waitForTimeout(1000); await snap(`${tag}_f${k}`); } console.log('  fight photographed'); continue; }
    let last = ''; const T0 = Date.now(); let n = 0;
    while (Date.now() - T0 < 420_000) {
      const s = await p.evaluate(() => { const T = (window as any).__T74, l = (window as any).__line, A = T.missions.active; return { l, on: !!A?.busy, choice: !!document.querySelector('.u-choices .ch-btn') }; });
      if (s.choice) { await p.keyboard.press('1', { delay: 120 }); await p.waitForTimeout(600); continue; } if (!s.on && n) break;
      if (!s.l || s.l.id === last) { await p.waitForTimeout(150); continue; } last = s.l.id; await p.waitForTimeout(1300);
      const q = await p.evaluate((by) => { const T = (window as any).__T74, lead = T.party.activeId; let o: any = null; if (by === lead) o = T.body; else { const w = T.castWho?.(by); o = w ?? null; } if (!o) { const nm = `character:${by}:`; T.scene.traverse((x: any) => { if (!o && x.name?.startsWith(nm) && x.visible) o = { object: x }; }); } if (!o) return 'NOT IN THE WORLD'; const v = new T.THREE.Vector3(); if (o.jointWorld) o.jointWorld('Head', v); else { o.object.getWorldPosition(v); v.y += 1.6; } const at = v.clone(), c = T.camera, d = at.distanceTo(c.position); v.project(c); const inside = v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, dir = at.clone().sub(c.position).normalize(), hit = T.physics.world.castRay(new T.RAPIER.Ray(c.position, dir), d - 0.35, true, T.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS | T.RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC); return `${inside && !hit ? 'IN' : 'OUT'} (${v.x.toFixed(2)}, ${v.y.toFixed(2)}) ${d.toFixed(1)} m${hit ? ', something before him' : ''}${T.orbit.shot ? '' : ', no cut'}`; }, s.l.by);
      if (!q.startsWith('IN')) bad++; await snap(`${tag}_${String(++n).padStart(2, '0')}`); console.log(`  ${s.l.id} ${s.l.by} ${q} | ${s.l.text?.slice(0, 60)}`);
    }
    if (!n) { console.log('  NO TALK'); bad++; }
  }
  await b.close();
}); console.log(`${bad} pictures without who speaks`); process.exit(0);
