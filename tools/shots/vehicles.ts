/**
 * Vehicle screenshot + measurement rig (vehicles workstream). Serves the built game, drives the
 * ?vehicles=1 test lot through window.__VEH, writes PNG contact sheets and report.json to
 * shots/vehicles/.
 *   npm run build && npm run shots:vehicles [-- --only turntable,lineup,drive,damage,traffic,metrics]
 * Numbers are measured in headless Chromium (SwiftShader software GL when no GPU): physics/CPU
 * timings are meaningful, frame times are NOT.
 */
import { chromium, type Page } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const only = new Set(arg('only', 'turntable,lineup,drive,damage,visual,visual2,hero,vendors,parts,doors,systems,bikes,subway,traffic,metrics').split(','));
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'shots', 'vehicles');
fs.mkdirSync(OUT, { recursive: true });
const prevReport = fs.existsSync(path.join(OUT, 'report.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'report.json'), 'utf8')) : {};
const report: Record<string, unknown> = { ...prevReport, date: new Date().toISOString(), note: 'Headless Chromium; WebGL2 via SwiftShader (software). CPU/physics timings meaningful, frame times are not.' };

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const window: any;

/** Contact sheet, committed as JPEG (q85, at most 1600 px wide) to keep git history small. */
async function sheet(page: Page, shots: Buffer[], cols: number, w: number, h: number, file: string, labels: string[] = []) {
  const prev = page.viewportSize()!;
  if (w * cols > 1600) { const k = 1600 / (w * cols); w = Math.floor(w * k); h = Math.floor(h * k); }
  await page.setViewportSize({ width: w * cols, height: h * Math.ceil(shots.length / cols) });
  const cells = shots.map((s, i) => `<div style="position:relative"><img style="display:block;width:${w}px;height:${h}px;object-fit:cover" src="data:image/${s[0] === 0xff ? 'jpeg' : 'png'};base64,${s.toString('base64')}">` +
    (labels[i] ? `<div style="position:absolute;left:8px;top:6px;font:600 14px/1.2 sans-serif;color:#f0e8d8;text-shadow:0 1px 3px #000">${labels[i]}</div>` : '') + '</div>');
  await page.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(${cols},${w}px)">${cells.join('')}</body>`);
  await page.screenshot({ path: path.join(OUT, file), fullPage: true, type: 'jpeg', quality: 85 });
  await page.setViewportSize(prev);
}

async function open(page: Page, query: string) {
  await page.goto(`http://localhost:4173/?vehicles=1&webgl=1&hud=0&${query}`, { timeout: 180000, waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__VEH, null, { timeout: 180000 });
  await page.evaluate(() => window.__VEH.pause());
}
const snap = async (page: Page) => Buffer.from((await page.evaluate(() => window.__VEH.capture())).split(',')[1], 'base64');

/** Camera relative to the player: [dx, y, dz] in the vehicle's frame, looking at its centre. */
async function camRel(page: Page, rel: [number, number, number], fov = 38, lookY = 0.45) {
  await page.evaluate(([rel, fov, lookY]: [number[], number, number]) => {
    const V = window.__VEH, o = V.player.object, g = V.player.asset.lod0;
    const zc = (g.maxZ + g.minZ) / 2;
    const c = o.localToWorld(new o.position.constructor(rel[0], rel[1], rel[2] + zc));
    const t = o.localToWorld(new o.position.constructor(0, g.height * lookY, zc));
    V.setCamera(c.x, c.y, c.z, t.x, t.y, t.z, fov);
  }, [rel, fov, lookY] as [number[], number, number]);
}

async function main() {
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4173', '--strictPort'], { cwd: ROOT, stdio: 'pipe' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  // tsx (esbuild keepNames) wraps functions passed to evaluate() in __name(); provide it in the page
  await page.addInitScript('window.__name = (f) => f;');
  try {
    await open(page, 'mode=turntable&quality=high');
    const pick = arg('models', '');
    const models: { id: string; displayName: string }[] = (await page.evaluate(() => window.__VEH.factory.models)).filter((m: { id: string; class: string }) => !['motorcycle', 'bicycle', 'tricycle'].includes(m.class) && (!pick || pick.split(',').includes(m.id)));

    // ------------------------------------------------------------------ turntables
    if (only.has('turntable')) {
      const all: Buffer[] = [], labels: string[] = [], tris: Record<string, unknown> = {};
      for (const m of models) {
        const shots: Buffer[] = [];
        for (const variant of [0]) {
          const got = await page.evaluate(([id, v]: [string, number]) => { const V = window.__VEH; V.setModel(id, v); V.player.setLights({ head: false }); V.simulate(1); return V.player.modelId; }, [m.id, variant] as [string, number]);
          if (got !== m.id) throw new Error(`setModel(${m.id}) gave ${got}`);
          const d = await page.evaluate(() => { const g = window.__VEH.player.asset.lod0; return Math.max(6.5, (g.maxZ - g.minZ) * 1.15); });
          for (const rel of [[d * 0.62, 1.6, -d * 0.78], [d, 1.2, 0], [-d * 0.62, 1.9, d * 0.78], [0, 1.3, -d]] as [number, number, number][]) {
            await camRel(page, rel);
            shots.push(await snap(page));
          }
        }
        await sheet(page, shots, 2, 800, 450, `turntable_${m.id}.jpg`);
        all.push(shots[0]); labels.push(m.displayName);
        tris[m.id] = await page.evaluate(() => { const a = window.__VEH.player.asset; const t = (g: any) => (g ? (g.index ? g.index.count : g.getAttribute('position').count) / 3 : 0); return { lod0: a.lod0.tris, lod1: a.lod1.tris, lod2: t(a.lod2) }; });
        console.log('turntable', m.id);
      }
      await sheet(page, all, 4, 480, 270, 'turntable_all.jpg', labels);
      // variants of the sedan: paint, vinyl roof, wheel covers, grime
      const vars: Buffer[] = [];
      for (let v = 0; v < 8; v++) {
        await page.evaluate((v: number) => { const V = window.__VEH; V.setModel('bancroft', v); V.player.setLights({ head: false }); V.simulate(0.6); }, v);
        await camRel(page, [4.2, 1.5, -5.4]);
        vars.push(await snap(page));
      }
      await sheet(page, vars, 4, 400, 225, 'variants_bancroft.jpg', [...Array(8)].map((_, i) => `variant ${i}`));
      report.triangles = tris;
    }

    // ------------------------------------------------------------------ period street lineup
    if (only.has('lineup')) {
      await open(page, 'mode=lineup&quality=high');
      await page.evaluate(() => window.__VEH.simulate(1.5));
      const shots: Buffer[] = [];
      // framed like the reference photos: camera relative to a specific parked car (local frame)
      const framings: [string, number[]][] = [
        ['tiverton', [-2.7, 1.1, -3.8, 0.4, 0.7, 1.4, 52]], // 549851: low rear three-quarter, driver side, close
        ['bancroft_cab', [-1.6, 1.25, -5.2, 0.4, 0.7, 0.6, 48]], // 554331: cab front three-quarter from the lane
        ['ct40', [-2.2, 1.55, -9.5, 0.2, 1.6, -3.5, 50]], // 549921: bus front three-quarter at the stop
      ];
      for (const [id, c] of framings) {
        await page.evaluate(([id, c]: [string, number[]]) => {
          const V = window.__VEH; const v = V.parked.find((p: any) => p.modelId === id); const o = v.object;
          const a = o.localToWorld(new o.position.constructor(c[0], c[1], c[2])), t = o.localToWorld(new o.position.constructor(c[3], c[4], c[5]));
          V.setCamera(a.x, a.y, a.z, t.x, t.y, t.z, c[6]);
        }, [id, c] as [string, number[]]);
        shots.push(await snap(page));
      }
      await sheet(page, shots, 3, 640, 360, 'lineup_street.jpg');
      // side by side with reference photos (public domain, references/catalog.json)
      const refs = ['documerica_549851.jpg', 'documerica_554331.jpg', 'documerica_549921.jpg'].map((f) => fs.readFileSync(path.join(ROOT, 'references/img', f)));
      await sheet(page, [shots[0], refs[0], shots[1], refs[1], shots[2], refs[2]], 2, 640, 420, 'lineup_vs_references.jpg',
        ['render: Valmonde Tiverton, framed like 549851', 'ref: DOCUMERICA 549851 (public domain)', 'render: Bancroft cab, framed like 554331', 'ref: DOCUMERICA 554331 (taxis, Lexington Ave)', 'render: CT-40 bus, framed like 549921', 'ref: DOCUMERICA 549921 (bus)']);
      console.log('lineup');
    }

    // ------------------------------------------------------------------ driving: skid + handbrake
    if (only.has('drive')) {
      await open(page, 'mode=drive&quality=high');
      const frames: Buffer[] = [], labels: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('fareway', 3, { x: -110, z: 160, yaw: 0 }); V.player.setLights({ head: true }); V.setAuto({ throttle: 1, brake: 0, steer: 0, handbrake: false }); V.simulate(5.5); });
      const seq: [string, any, number][] = [
        ['full-throttle launch: wheelspin marks', null, 0],
        ['panic stop from 40 mph: locked wheels', { throttle: 0, brake: 1, steer: 0, handbrake: false }, 1.0],
        ['handbrake turn', { throttle: 0.4, brake: 0, steer: 1, handbrake: true }, 0.9],
        ['power-on exit: tail slides', { throttle: 1, brake: 0, steer: -0.6, handbrake: false }, 1.2],
      ];
      for (const [label, input, secs] of seq) {
        if (input) await page.evaluate(([i, s]: [any, number]) => { const V = window.__VEH; V.setAuto(i); V.simulate(s); }, [input, secs] as [any, number]);
        await camRel(page, [7, 5, 9], 50, 0.2);
        frames.push(await snap(page));
        labels.push(`${label} — ${await page.evaluate(() => (Math.abs(window.__VEH.player.speed) * 2.237).toFixed(0))} mph`);
      }
      // the brake sequence again from a fresh run, from the side, to show nose dive
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 1, { x: -60, z: 40, yaw: -Math.PI / 2 }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.5); V.player.body.setLinvel({ x: 22, y: 0, z: 0 }, true); V.simulate(0.05); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false }); V.simulate(0.45); });
      await camRel(page, [7, 1.0, 0], 40, 0.4); frames.push(await snap(page)); labels.push('nose dive under braking (side view)');
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 1, { x: -60, z: 40, yaw: 0 }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.5); V.player.body.setLinvel({ x: 0, y: 0, z: -14 }, true); V.simulate(0.05); V.setAuto({ throttle: 0.3, brake: 0, steer: 0.8, handbrake: false }); V.simulate(1.2); });
      await camRel(page, [0, 1.2, -9], 40, 0.4); frames.push(await snap(page)); labels.push('body roll in a 30 mph turn (front view)');
      // hills: crest of the 8% climb, parked on the 12% descent with the handbrake, crowned street
      await page.evaluate(() => { const V = window.__VEH, H = V.hill; V.setModel('bancroft_cab', 4, { x: H.x - 2, z: 70, yaw: 0 }); V.setAuto({ throttle: 0.7, brake: 0, steer: 0, handbrake: false }); V.simulate(9.2); });
      await camRel(page, [6, 1.2, 2], 40, 0.4); frames.push(await snap(page)); labels.push(`climbing the 8% grade — ${await page.evaluate(() => (window.__VEH.player.speed * 2.237).toFixed(0))} mph`);
      await page.evaluate(() => { const V = window.__VEH, H = V.hill; V.setModel('bancroft', 5, { x: H.x - 2.5, z: -70, yaw: Math.PI }); V.player.setPose({ x: H.x - 2.5, y: H.heightAt(H.x - 2.5, -70) + 0.4, z: -70, yaw: Math.PI }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: true }); V.simulate(3); });
      await camRel(page, [7, 1.3, 0], 40, 0.4); frames.push(await snap(page)); labels.push('parked on the 12% descent, handbrake on');
      await page.evaluate(() => { const V = window.__VEH, H = V.hill; V.setModel('fareway', 2, { x: H.x + 2.5, z: 140, yaw: Math.PI }); V.player.setPose({ x: H.x + 2.5, y: H.heightAt(H.x + 2.5, 140) + 0.4, z: 140, yaw: Math.PI }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: true }); V.simulate(2); });
      await camRel(page, [0, 1.4, -9], 40, 0.4); frames.push(await snap(page)); labels.push('parked on a crowned street with 5% cross-fall');
      await sheet(page, frames, 3, 640, 360, 'drive_skids.jpg', labels);
      console.log('drive');
    }

    // ------------------------------------------------------------------ damage: 30 mph wall + stages
    if (only.has('damage')) {
      await open(page, 'mode=drive&quality=high');
      const frames: Buffer[] = [], labels: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 2, { x: 36, z: 30, yaw: -Math.PI / 2 }); V.player.setLights({ head: true }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.5); });
      const shotAt = async (label: string) => { await camRel(page, [-5.4, 1.8, -1.2], 44, 0.35); frames.push(await snap(page)); labels.push(label); };
      await shotAt('intact');
      const crash = await page.evaluate(() => {
        const V = window.__VEH, ev: any[] = [];
        V.player.on('impact', (e: any) => ev.push({ speedChange: +e.speedChange.toFixed(2), zone: e.zone, damage: +e.damage.toFixed(3) }));
        V.player.body.setLinvel({ x: 13.41, y: 0, z: 0 }, true);
        V.simulate(1.6);
        return { impacts: ev, ...V.stats() };
      });
      report.crash30mph = crash;
      await shotAt(`30 mph into the wall: ${crash.stage} (${(crash.damage * 100).toFixed(0)}%)`);
      await page.evaluate(() => { const V = window.__VEH; V.player.applyDamage('left', 0.5); V.simulate(1.2); });
      await shotAt('+ side hit: dented doors');
      await page.evaluate(() => { const V = window.__VEH; V.player.applyDamage('right', 0.45); V.simulate(2.5); });
      await shotAt(`smoking (${await page.evaluate(() => window.__VEH.player.stage)})`);
      await page.evaluate(() => { const V = window.__VEH; V.player.applyDamage('rear', 0.4); V.simulate(3); });
      await shotAt(`burning (${await page.evaluate(() => window.__VEH.player.stage)})`);
      await page.evaluate(() => window.__VEH.simulate(9));
      await shotAt(`burnt out (${await page.evaluate(() => window.__VEH.player.stage)})`);
      await sheet(page, frames, 3, 640, 360, 'damage_stages.jpg', labels);
      // close-up of the crumple from the front three-quarter
      await page.evaluate(() => { const V = window.__VEH; V.setModel('fareway', 1, { x: 36, z: 30, yaw: -Math.PI / 2 }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.4); V.player.body.setLinvel({ x: 13.41, y: 0, z: 0 }, true); V.simulate(1.9); V.player.setPose({ x: 30, y: 0.2, z: 30, yaw: Math.PI / 2 }); V.simulate(0.6); });
      const close: Buffer[] = [];
      await camRel(page, [3.8, 1.5, -5.5], 40, 0.35); close.push(await snap(page));
      await camRel(page, [-3.8, 1.5, -5.5], 40, 0.35); close.push(await snap(page));
      await sheet(page, close, 2, 640, 360, 'damage_crumple_closeup.jpg', ['taxi after a 30 mph wall hit', 'other side']);
      console.log('damage');
    }

    // ------------------------------------------------------------------ visual bar: contact shadows, lights that light, local dents
    if (only.has('visual')) {
      const toggleShadows = (on: boolean) => page.evaluate((on: boolean) => { window.__VEH.scene.traverse((o: any) => { if (o.name === 'contact-shadow') o.visible = on; }); }, on);
      // 1. contact shadows, off vs on, in flat afternoon light (the case the sun shadow alone fails)
      await open(page, 'mode=lineup&quality=high');
      const cs: Buffer[] = [];
      await page.evaluate(() => window.__VEH.setCamera(-1.5, 1.15, -50, 5, 0.5, -60, 42));
      await toggleShadows(false); cs.push(await snap(page));
      await toggleShadows(true); cs.push(await snap(page));
      await page.evaluate(() => window.__VEH.setCamera(-2.5, 0.9, -32, 4.5, 0.35, -28, 40));
      await toggleShadows(false); cs.push(await snap(page));
      await toggleShadows(true); cs.push(await snap(page));
      await sheet(page, cs, 2, 800, 450, 'visual_contact_shadows.jpg', ['contact shadow OFF', 'contact shadow ON', 'OFF (low, tyres)', 'ON (low, tyres)']);
      // 2. night: headlights and brake lamps that light the road
      await open(page, 'mode=drive&quality=high&night=1');
      const nt: Buffer[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 3, { x: 0, z: -10, yaw: 0 }); V.player.setLights({ head: true }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: true }); V.simulate(1); });
      const chase = () => page.evaluate(() => { const V = window.__VEH, o = V.player.object; const c = o.localToWorld(new o.position.constructor(0.9, 3.4, 6.5)), t = o.localToWorld(new o.position.constructor(0, 0, -14)); V.setCamera(c.x, c.y, c.z, t.x, t.y, t.z, 55); });
      await chase(); nt.push(await snap(page));
      await camRel(page, [-4.5, 1.1, -9], 46, 0.25); nt.push(await snap(page));
      await page.evaluate(() => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false }); V.simulate(0.3); });
      await camRel(page, [2.2, 1.2, 6], 46, 0.3); nt.push(await snap(page));
      await page.evaluate(() => { const V = window.__VEH; V.carLights.headIntensity = 0; });
      await page.evaluate(() => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: true }); V.simulate(0.3); });
      await chase(); nt.push(await snap(page));
      await page.evaluate(() => { const V = window.__VEH; V.carLights.headIntensity = 220; });
      await sheet(page, nt, 2, 800, 450, 'visual_night_lights.jpg', ['night: low beams light the road and the block', 'oncoming view', 'braking: tail lamps glow on the asphalt', 'same car, real headlight disabled (emissive only)']);
      // traffic at night: real lights on the nearest, cheap pools on the rest
      await open(page, 'mode=traffic&quality=high&n=150&night=1');
      const tr = await page.evaluate(() => { const V = window.__VEH; V.moveTraffic(1 / 60); V.setCamera(-20, 9, -20, 10, 0, -70, 55); return V.carLights.budget; });
      const tshot = await snap(page);
      report.lights = { budget: { low: { spots: 1, glows: 1 }, medium: { spots: 3, glows: 2 }, high: tr, ultra: { spots: 8, glows: 6 } } };
      await sheet(page, [tshot], 1, 800, 450, 'visual_night_traffic.jpg', ['150 traffic cars at night: nearest get real lights, the rest ground pools']);
      // 3. local dents: wall crash, door hit, scripted dents
      await open(page, 'mode=drive&quality=high');
      const dn: Buffer[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('tiverton', 2, { x: 36, z: 30, yaw: -Math.PI / 2 }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.4); V.player.body.setLinvel({ x: 11, y: 0, z: 0 }, true); V.simulate(2.2); V.player.setPose({ x: 30, y: 0.2, z: 30, yaw: Math.PI / 2 }); V.simulate(0.6); });
      await camRel(page, [3.2, 1.3, -5.2], 40, 0.35); dn.push(await snap(page));
      await page.evaluate(() => { const V = window.__VEH; const o = V.player.object, g = V.player.asset.lod0; o.updateMatrixWorld(); const zc = (g.minZ + g.maxZ) / 2; V.player.applyHit({ type: 'impact', point: o.localToWorld(new o.position.constructor(g.halfW, 0.7, zc - 0.3)), impulse: V.player.physics.mass * 9, source: 'tester' }); V.simulate(0.3); });
      await camRel(page, [5.5, 1.4, 0.5], 40, 0.4); dn.push(await snap(page));
      const moved = await page.evaluate(() => { const V = window.__VEH; const g = V.player.asset.lod0; const t0 = performance.now(); const n = V.dentAt(-g.halfW, 0.85, g.maxZ - 0.6, 0.18, 0.55); const t1 = performance.now(); return { vertices: n + V.dentAt(-0.3, g.height * 0.62, g.minZ + 0.7, 0.08, 0.55), msPerDent: +(t1 - t0).toFixed(2), bodyVertices: V.player.asset.lod0.body.getAttribute('position').count }; });
      await camRel(page, [-4.5, 1.8, 3.5], 40, 0.4); dn.push(await snap(page));
      await page.evaluate(() => { const V = window.__VEH; V.player.repair(); V.simulate(0.2); });
      await camRel(page, [-4.5, 1.8, 3.5], 40, 0.4); dn.push(await snap(page));
      report.dents = moved;
      await sheet(page, dn, 2, 800, 450, 'visual_dents.jpg', ['25 mph wall hit: zone crumple + local dent', 'door hit (applyHit impact)', 'scripted dents: quarter panel, hood', 'repair() restores the shared geometry']);
      console.log('visual');
    }

    // ------------------------------------------------------------------ visual bar 2: surface detail, wet paint, LOD crossfade
    if (only.has('visual2')) {
      await open(page, 'mode=turntable&quality=high');
      // pick a metallic variant with a vinyl roof for the Tiverton, and a plain one for the Bancroft
      const pickVar = (id: string, want: { metallic?: boolean; vinyl?: boolean }) => page.evaluate(([id, want]: [string, any]) => {
        const V = window.__VEH; const m = V.factory.models.find((x: any) => x.id === id);
        for (let v = 0; v < 60; v++) { const r = V.variantOf(id, v); if ((want.metallic === undefined || r.metallic === want.metallic) && (want.vinyl === undefined || (r.vinyl !== 'none') === want.vinyl)) return v; }
        void m; return 0;
      }, [id, want] as [string, any]);
      const vT = await pickVar('tiverton', { metallic: true, vinyl: true });
      const dt: Buffer[] = [];
      await page.evaluate((v: number) => { const V = window.__VEH; V.setModel('tiverton', v, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: false }); V.simulate(0.8); }, vT);
      // camera and target in the car's local frame; 'w' = front-right wheel centre, 'f' = front bumper centre
      const camLocal = (c: number[], t: number[], fov: number, ref: 'w' | 'f' | 'o' = 'o') => page.evaluate(([c, t, fov, ref]: [number[], number[], number, string]) => {
        const V = window.__VEH, o = V.player.object, g = V.player.asset.lod0;
        const w = g.wheels.find((x: any) => x.front && x.side > 0);
        const r = ref === 'w' ? [w.x, w.y, w.z] : ref === 'f' ? [0, 0, g.minZ] : [0, 0, 0];
        const C = o.localToWorld(new o.position.constructor(r[0] + c[0], r[1] + c[1], r[2] + c[2])), T = o.localToWorld(new o.position.constructor(r[0] + t[0], r[1] + t[1], r[2] + t[2]));
        V.setCamera(C.x, C.y, C.z, T.x, T.y, T.z, fov);
      }, [c, t, fov, ref] as [number[], number[], number, string]);
      await camLocal([0.55, 0.0, -1.0], [0.05, -0.06, 0], 34, 'w'); dt.push(await snap(page)); // front tyre, tread side
      await camLocal([0.55, 0.62, -1.25], [0.05, 0.55, 0.05], 34, 'f'); dt.push(await snap(page)); // grille + bumper chrome
      await camLocal([1.3, 2.05, 0.9], [0, 1.25, -0.4], 30); dt.push(await snap(page)); // vinyl roof + metallic paint
      await camRel(page, [3.4, 1.25, 3.0], 34, 0.45); dt.push(await snap(page)); // rear quarter
      await sheet(page, dt, 2, 800, 450, 'visual_detail.jpg', ['tyre: tread blocks, grooves, sidewall rings', 'egg-crate grille, pitted chrome', `vinyl grain, metallic flake (variant ${vT})`, 'orange peel in the reflections']);
      // wet paint
      const wt: Buffer[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 4, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: false }); V.simulate(0.8); });
      await camRel(page, [4.2, 1.7, -4.4], 38, 0.4); wt.push(await snap(page));
      await page.evaluate(() => { window.__VEH.player.setWetness(1, 2); });
      wt.push(await snap(page));
      await page.evaluate(() => { window.__VEH.player.setWetness(0); });
      await camRel(page, [0.9, 1.5, -2.8], 30, 0.75); wt.push(await snap(page));
      await page.evaluate(() => { window.__VEH.player.setWetness(1, 2); });
      wt.push(await snap(page));
      await sheet(page, wt, 2, 800, 450, 'visual_wet.jpg', ['dry', 'wet: darker paint, sharper clearcoat, beads', 'hood, dry', 'hood, wet']);
      // LOD crossfade: slow the fade down and catch it mid-switch (telephoto so the car stays large)
      const lf: Buffer[] = [], ll: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.player.setWetness(0); V.setModel('bancroft', 4, { x: 0, z: 30, yaw: 0.9 }); V.simulate(0.5); V.player.object.traverse((o: any) => { if (o.fadeTime !== undefined) { o.fadeTime = 4; o.constructor.cutGap = 1e9; } }); });
      const at = (d: number) => page.evaluate((d: number) => { const V = window.__VEH, p = V.player.object.position; V.setCamera(p.x + d * 0.7, 1.2 + d * 0.05, p.z - d * 0.7, p.x, 0.6, p.z, 6.5); }, d);
      await at(36); await snap(page); lf.push(await snap(page)); ll.push('LOD0 at 36 m');
      await at(47); await snap(page); lf.push(await snap(page)); ll.push('crossing 44 m: dither starts');
      await page.waitForTimeout(1600); lf.push(await snap(page)); ll.push('mid-fade');
      await page.waitForTimeout(3000); lf.push(await snap(page)); ll.push('LOD1 settled');
      await sheet(page, lf, 2, 800, 450, 'visual_lod_fade.jpg', ll);
      console.log('visual2');
    }

    // ------------------------------------------------------------------ item 0: hero model fidelity (player car + near ring)
    if (only.has('hero')) {
      await open(page, 'mode=turntable&quality=high');
      const camLocal = (c: number[], t: number[], fov: number, ref: 'w' | 'c' | 'o' = 'c') => page.evaluate(([c, t, fov, ref]: [number[], number[], number, string]) => {
        const V = window.__VEH, o = V.player.object, g = V.player.asset.lod0;
        const w = g.wheels.find((x: any) => x.front && x.side > 0);
        const r = ref === 'w' ? [w.x, w.y, w.z] : ref === 'c' ? [0, 0, (g.minZ + g.maxZ) / 2] : [0, 0, 0];
        o.updateMatrixWorld();
        const C = o.localToWorld(new o.position.constructor(r[0] + c[0], r[1] + c[1], r[2] + c[2])), T = o.localToWorld(new o.position.constructor(r[0] + t[0], r[1] + t[1], r[2] + t[2]));
        V.setCamera(C.x, C.y, C.z, T.x, T.y, T.z, fov);
      }, [c, t, fov, ref] as [number[], number[], number, string]);
      const setCar = (id: string, v: number, yaw = 0.5) => page.evaluate(([id, v, yaw]: [string, number, number]) => { const V = window.__VEH; V.setModel(id, v, { x: 0, z: 30, yaw }); V.player.setLights({ head: false }); V.simulate(0.8); return { tris: V.player.isHero ? null : 0 }; }, [id, v, yaw] as [string, number, number]);
      const hero = (on: boolean) => page.evaluate(async (on: boolean) => { window.__VEH.setHeroRing(on); if (on) await window.__VEH.heroReady(); }, on);
      const refImg = (f: string) => fs.readFileSync(path.join(ROOT, 'references/img', f));
      // 1. standard LOD0 vs hero, same frame
      const hv: Buffer[] = [], hl: string[] = [];
      for (const [id, v] of [['tiverton', 2], ['bancroft_cab', 1]] as [string, number][]) {
        await setCar(id, v);
        for (const on of [false, true]) { await hero(on); await camLocal([3.4, 1.15, -4.4], [0, 0.6, -0.4], 38); hv.push(await snap(page)); hl.push(`${id}: ${on ? 'HERO (~40k tris)' : 'standard LOD0 (~9k)'}`); }
      }
      await sheet(page, hv, 2, 800, 450, 'hero_vs_standard.jpg', hl);
      // 2. details: wheel, gauges, crest + shut lines, fender emblem + handle
      const dt: Buffer[] = [];
      await setCar('tiverton', 2); await hero(true);
      await camLocal([0.75, 0.12, -0.75], [0, 0, 0], 32, 'w'); dt.push(await snap(page));
      const drv = await page.evaluate(() => { const s = window.__VEH.player.asset.spec; return { d: s.seats.driver, belt: s.beltY, front: s.gh.sA0 - (s.sF + s.wheelbase / 2) }; });
      await camLocal([-0.9, 1.75, 4.6], [0, 0.85, 2.4], 32); dt.push(await snap(page));
      await camLocal([0.9, 1.5, -3.6], [0, 0.85, -2.3], 30); dt.push(await snap(page));
      await camLocal([2.1, 1.0, -1.0], [0.9, 0.75, -1.2], 34); dt.push(await snap(page));
      await sheet(page, dt, 2, 800, 450, 'hero_details.jpg', ['48-segment wheel: tyre tread + sidewall geometry, fluted cover', 'deck lid: shut lines + crest (invented)', 'hood crest (invented), hood shut lines', 'fender emblem, door handle with lock barrel, shut line']);
      // 2b. interior: over the driver's shoulder, and through the side glass from outside
      const it: Buffer[] = [];
      await camLocal([drv.d[0] + 0.12, drv.belt + 0.42, drv.d[2] + 0.12], [drv.d[0] + 0.08, drv.belt - 0.04, drv.d[2] - 0.6], 60, 'o'); it.push(await snap(page));
      await camLocal([-2.4, 1.45, drv.d[2] + 0.4], [0, 0.85, drv.d[2]], 40, 'o'); it.push(await snap(page));
      await camLocal([-0.3, drv.belt + 0.17, drv.d[2] + 0.2], [-0.2, drv.belt + 0.62, drv.d[2] - 1.8], 75, 'o'); it.push(await snap(page));
      await camLocal([0.2, drv.belt + 0.22, drv.d[2] + 0.1], [-2, drv.belt + 0.17, drv.d[2] - 0.3], 70, 'o'); it.push(await snap(page));
      await sheet(page, it, 2, 800, 450, 'hero_interior.jpg', ['over the shoulder: gauges, 3-spoke wheel, radio, column shift', 'through the side glass: bench seats under the glass, opera window', 'inside, looking up and out: headliner, A-pillars, header, mirror', 'inside, looking out the side: solid C-pillar with the opera window']);
      // 3. glass: bullet into the windscreen (laminated web) and a side window (tempered dice)
      const gl: Buffer[] = [];
      const geo = await page.evaluate(() => { const s = window.__VEH.player.asset.spec, m = s.sF + s.wheelbase / 2; return { zF: (s.gh.sA0 + s.gh.sA1) / 2 - m, yF: (s.beltY + s.gh.roofY) / 2, zS: (s.gh.sA1 + s.gh.sC1) / 2 - m, hw: window.__VEH.player.asset.lod0.halfW }; });
      await page.evaluate((g: any) => { const V = window.__VEH; V.shoot({ x: -0.35, y: g.yF + 0.05, z: g.zF - 0.05 }); V.shoot({ x: g.hw - 0.05, y: g.yF, z: g.zS - 0.3 }); V.simulate(0.1); }, geo);
      await camLocal([0.3, 1.5, -4.2], [0, 1.05, -1.2], 32); gl.push(await snap(page));
      await camLocal([2.6, 1.25, -0.6], [0.6, 1.05, -0.4], 36); gl.push(await snap(page));
      await sheet(page, gl, 2, 800, 450, 'hero_glass.jpg', ['windscreen hit: radial spokes + rings from the impact (laminated)', 'side window hit: dice cracks spreading from the impact (tempered)']);
      // 4. dent near the arch: clamped (no tearing, wheel stays outside)
      const da: Buffer[] = [];
      await setCar('tiverton', 2); await hero(true);
      await page.evaluate(() => { const V = window.__VEH, g = V.player.asset.lod0, w = g.wheels.find((x: any) => x.front && x.side > 0); V.dentAt(g.halfW, 0.72, w.z + 0.75, 0.16, 0.7); V.dentAt(g.halfW, 0.6, w.z - 0.05, 0.16, 0.6); });
      await camLocal([2.8, 0.95, -0.3], [0.8, 0.6, -0.9], 40); da.push(await snap(page));
      await camLocal([3.6, 1.3, 2.5], [0, 0.6, -0.2], 38); da.push(await snap(page));
      await sheet(page, da, 2, 800, 450, 'hero_dent_arch.jpg', ['door + fender dents next to the arch: the arch lip holds', 'same car, further back']);
      // 5. class close-ups beside period photos (shape only)
      const pairs: [string, number, number[], number[], number, string, string][] = [
        ['tiverton', 2, [-2.6, 1.1, 3.4], [0.3, 0.7, -1.6], 50, 'documerica_549851.jpg', 'big sedan vs 549851 (large car, Manhattan traffic)'],
        ['bancroft_cab', 1, [3.0, 1.15, -0.9], [0, 0.8, 0.5], 46, 'documerica_549869.jpg', 'taxi vs 549869 (Herald Square)'],
        ['b60', 0, [-1.5, 1.6, 7.5], [0, 1.6, 0], 46, 'documerica_554299.jpg', 'box truck vs 554299 (47th Street)'],
        ['ct40', 0, [2.2, 1.4, -8.5], [0, 1.6, -3], 46, 'documerica_549921.jpg', 'bus vs 549921 (Lower Manhattan)'],
      ];
      const cl: Buffer[] = [], cll: string[] = [];
      for (const [id, v, c, t, fov, ref, label] of pairs) {
        await setCar(id, v, 0.3); await hero(true);
        await camLocal(c, t, fov); cl.push(await snap(page)); cll.push(`render (hero): ${label.split(' vs ')[0]}`);
        cl.push(refImg(ref)); cll.push(`ref: DOCUMERICA ${label.split(' vs ')[1]}`);
      }
      await setCar('bancroft', 4); await hero(true);
      await camLocal([0.8, 0.15, -0.6], [0, 0, 0], 34, 'w'); cl.push(await snap(page)); cll.push('render (hero): sedan wheel, hubcap + whitewall');
      cl.push(refImg('documerica_555907.jpg')); cll.push('ref: DOCUMERICA 555907 (wheel and hubcap, Hell\'s Kitchen)');
      await sheet(page, cl, 2, 640, 420, 'hero_classes_vs_period.jpg', cll);
      // 6. cost
      const cost = await page.evaluate(async () => {
        const V = window.__VEH, out: Record<string, unknown> = {};
        for (const id of ['bancroft', 'tiverton', 'ct40', 'courier']) {
          V.setModel(id, 0, { x: 0, z: 30, yaw: 0 }); V.setHeroRing(false); await V.heroReady(); V.setHeroRing(false); V.renderOnce(); const ts = performance.now(); V.renderOnce(); const stdMs = performance.now() - ts;
          const std = V.renderer.info.render.triangles;
          V.setHeroRing(true);
          // (hero mesh already built by the worker above: this times the swap + first draw only)
          const t0 = performance.now(); V.renderOnce(); const ms = performance.now() - t0;
          const t1 = performance.now(); V.renderOnce(); (out as any)[id + '_heroSteadyDrawMs'] = +(performance.now() - t1).toFixed(1);
          out[id] = { frameTrisStandard: std, frameTrisHero: V.renderer.info.render.triangles, swapAndDrawMs: +ms.toFixed(1), standardDrawMs: +stdMs.toFixed(1), hero: V.player.isHero };
        }
        out.workerGenMs = (await V.heroReady()).map((x: number) => +x.toFixed(0));
        return out;
      });
      report.hero = cost;
      report.movementAnchors = await page.evaluate(() => {
        const V = window.__VEH, out: Record<string, unknown> = {};
        for (const id of ['bancroft', 'ct40', 'b60', 'walkin']) {
          V.setModel(id, 0, { x: 0, z: 30, yaw: 0 }); V.simulate(0.5);
          const a = V.player.movementAnchors();
          out[id] = { doors: a.doors.map((d: any) => `${d.seat}:${d.side}`), surfaces: a.surfaces.map((x: any) => `${x.name} ${x.top.toFixed(2)} m ${x.kind}`) };
        }
        return out;
      });
      console.log('anchors', JSON.stringify(report.movementAnchors));
      console.log('hero', cost);
    }

    // ------------------------------------------------------------------ street-vendor props: look, hit, tip, spill
    if (only.has('vendors')) {
      await open(page, 'mode=vendors&quality=high');
      const vs: Buffer[] = [], vl: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.simulate(1); V.setModel('bancroft', 3, { x: -2.2, z: 6, yaw: 0 }); V.player.setLights({ head: false }); V.simulate(0.3); });
      await page.evaluate(() => window.__VEH.setCamera(-3.2, 1.9, -11, -8.6, 0.9, -19, 46)); vs.push(await snap(page)); vl.push('carts: hot dog (umbrella, steam), pretzel/knish, ices, nuts, coffee');
      await page.evaluate(() => window.__VEH.setCamera(3.4, 1.9, -11, 8.8, 0.9, -19, 46)); vs.push(await snap(page)); vl.push('stands: news kiosk, flowers, fruit, shoeshine, peddler case, monte box');
      // drive the car into the hot-dog cart (stall0 at x -7.2, z -14): steer onto the sidewalk at ~20 mph
      const res = await page.evaluate(() => {
        const V = window.__VEH, ev: string[] = [];
        V.vendors.on('cartHit', (e: any) => ev.push(`cartHit ${e.id} ${e.prop} by=${e.byVehicle} ${(e.speed * 2.237).toFixed(0)}mph`));
        V.vendors.on('tipped', (e: any) => ev.push(`tipped ${e.id}`));
        V.vendors.on('spill', (e: any) => ev.push(`spill ${e.id} x${e.count}`));
        V.player.driverId = 'player';
        // straight down the sidewalk line (x -8.2, clear of the corner post at x -6.6), up the kerb at z -12
        V.player.setPose({ x: -8.2, y: 0.3, z: -2, yaw: 0 });
        V.player.body.setLinvel({ x: 0, y: 0, z: -9 }, true);
        V.setAuto({ throttle: 0.3, brake: 0, steer: 0, handbrake: false });
        V.simulate(1.35);
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false });
        V.simulate(0.15);
        return { ev, goods: V.vendors.liveGoods };
      });
      await page.evaluate(() => window.__VEH.setCamera(-2.0, 2.2, -19, -7.2, 0.4, -12, 46)); vs.push(await snap(page)); vl.push('20 mph into the hot-dog cart: it tips, goods fly');
      await page.evaluate(() => { const V = window.__VEH; V.simulate(2.5); });
      await page.evaluate(() => { const V = window.__VEH, it = V.vendors.items.get('stall0'), p = it.body.translation(); V.setCamera(p.x + 4.2, 2.4, p.z - 4.5, p.x - 0.5, 0.2, p.z + 0.5, 46); }); vs.push(await snap(page)); vl.push(`settled: franks and cans on the sidewalk (${res.goods} goods live)`);
      const righted = await page.evaluate(() => { const V = window.__VEH; V.vendors.right('stall0'); V.simulate(1); return V.vendors.liveGoods; });
      // night: the hot-dog and nut carts' bare bulbs light the sidewalk
      await page.evaluate(() => { const V = window.__VEH; V.setNight(1); V.simulate(0.1); V.setCamera(-3.0, 1.9, -10.5, -8.4, 0.8, -18.5, 48); });
      vs.push(await snap(page)); vl.push('night: bare bulbs on the hot-dog and nut carts');
      await page.evaluate(() => { const V = window.__VEH; V.setNight(0); });
      await page.evaluate(() => window.__VEH.setCamera(11.5, 1.7, -12.0, 7.4, 0.9, -17.0, 44)); vs.push(await snap(page)); vl.push('stands from the sidewalk: kiosk racks and papers, flower buckets, fruit crates');
      report.vendors = { events: res.ev, goodsLive: res.goods, afterRight: righted };
      await sheet(page, vs, 2, 800, 450, 'vendors.jpg', vl);
      console.log('vendors', res);
    }

    // ------------------------------------------------------------------ detachable parts + glass shards
    if (only.has('parts')) {
      await open(page, 'mode=drive&quality=high');
      const ps: Buffer[] = [], pl: string[] = [];
      const r = await page.evaluate(() => {
        const V = window.__VEH, ev: string[] = [];
        V.setModel('bancroft', 3, { x: 36, z: 30, yaw: -Math.PI / 2 });
        V.player.on('component', (e: any) => ev.push(`${e.kind}:${e.detail}`));
        V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.4);
        V.player.body.setLinvel({ x: 13.41, y: 0, z: 0 }, true); V.simulate(1.9);
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(2.0);
        const p = V.player.object.position;
        return { ev, detached: V.player.detachedParts, at: [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)] };
      });
      const side = () => page.evaluate(() => { const V = window.__VEH, p = V.player.object.position; V.setCamera(p.x - 4.5, 2.2, p.z - 4.2, p.x + 1.5, 0.6, p.z, 44); });
      await side(); ps.push(await snap(page)); pl.push(`30 mph into the wall: ${r.detached.join(' + ') || 'nothing'} off, engine bay open`);
      await page.evaluate(() => { const V = window.__VEH, p = V.player.object.position; V.setCamera(p.x - 3, 3.4, p.z - 6, p.x + 4, 0.3, p.z, 50); }); ps.push(await snap(page)); pl.push('the hood and bumper on the ground (physics debris)');
      await page.evaluate(() => { const V = window.__VEH; V.player.breakWindow('right'); V.player.breakWindow('left'); V.simulate(2.5); });
      await camRel(page, [2.6, 0.9, 0.4], 46, 0.15); ps.push(await snap(page)); pl.push('smashed side windows: tempered-glass cubes on the ground');
      await page.evaluate(() => { const V = window.__VEH; V.player.repair(); V.simulate(0.3); });
      await side(); ps.push(await snap(page)); pl.push('repair(): parts back on, glass in');
      report.parts = r;
      await sheet(page, ps, 2, 800, 450, 'damage_parts.jpg', pl);
      console.log('parts', r);
    }

    // ------------------------------------------------------------------ doors: open for enter/exit, ajar after side damage, torn off
    if (only.has('doors')) {
      await open(page, 'mode=drive&quality=high');
      const ds: Buffer[] = [], dl: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 4, { x: 0, z: 30, yaw: 0.4 }); V.player.setLights({ head: false }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(0.5);
        for (const s of ['driver', 'passenger', 'rearLeft', 'rearRight']) V.player.setDoor(s, 1); V.simulate(1.2); });
      await camRel(page, [-4.6, 2.1, -4.2], 42, 0.35); ds.push(await snap(page)); dl.push('setDoor(seat, 1): all four doors open (front-hinged, ~70°)');
      await page.evaluate(() => { const V = window.__VEH; V.player.closeAllDoors(); V.player.setDoor('passenger', 0.5); V.simulate(1); });
      await camRel(page, [4.2, 1.6, -4.0], 42, 0.35); ds.push(await snap(page)); dl.push('passenger door half open (exit animation)');
      const r = await page.evaluate(() => {
        const V = window.__VEH; V.player.closeAllDoors(); V.simulate(0.6);
        V.player.applyDamage('left', 0.36); V.player.applyDamage('left', 0.36); // unlatched (zone > 0.55), each hit below the tear-off severity
        V.setAuto({ throttle: 0.7, brake: 0, steer: 0, handbrake: false }); V.simulate(2.0);
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false }); V.simulate(0.45);
        return { ajar: V.player.doorOpen('driver') };
      });
      await camRel(page, [-4.6, 1.8, -2.5], 42, 0.35); ds.push(await snap(page)); dl.push(`side damage unlatched the left doors: braking swings them open (${(r.ajar * 70).toFixed(0)}°)`);
      const r2 = await page.evaluate(() => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.5); V.player.applyDamage('right', 0.75); V.simulate(2.5); return V.player.detachedParts; });
      await camRel(page, [4.6, 2.0, -3.0], 42, 0.35); ds.push(await snap(page)); dl.push(`hard right-side hit: ${r2.filter((x: string) => x.startsWith('door')).length} door torn off`);
      // trunk lid for trunk access, and fender-bender scuffs
      await page.evaluate(() => { const V = window.__VEH; V.setModel('tiverton', 2, { x: 0, z: 30, yaw: 0.4 }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(0.5); V.player.setTrunkLid(1); V.simulate(1.2); });
      await camRel(page, [-3.0, 2.3, 5.6], 42, 0.4); ds.push(await snap(page)); dl.push('setTrunkLid(1): deck lid open for trunk access');
      await page.evaluate(() => { const V = window.__VEH; V.player.setTrunkLid(0); V.simulate(2.5); V.player.fenderBender('rear', 'veh-b'); V.player.fenderBender('left', 'veh-c'); V.simulate(0.5); });
      await camRel(page, [-3.2, 1.3, 4.2], 36, 0.3); ds.push(await snap(page)); dl.push('fenderBender(): shallow dents + scuffs on the rear and left');
      // truck cab doors: driver door open on the box truck, ambulance cab with the wheel turned
      await page.evaluate(() => { const V = window.__VEH; V.setModel('b60', 0, { x: 0, z: 30, yaw: 0.4 }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(0.5); V.player.setDoor('driver', 1); V.simulate(1.2); });
      await camRel(page, [-5.2, 2.4, -6.5], 42, 0.4); ds.push(await snap(page)); dl.push('box truck: driver cab door open (cab interior: bench, dash, wheel)');
      const tr = await page.evaluate(() => { const V = window.__VEH; V.setModel('medic', 0, { x: 0, z: 30, yaw: 0.4 }); V.setAuto({ throttle: 0, brake: 1, steer: -1, handbrake: true }); V.simulate(1.0); V.player.setDoor('passenger', 1); V.simulate(1.2); const p = V.player.steeringWheelPose(); return { turn: +p.turn.toFixed(2) }; });
      await camRel(page, [3.8, 2.3, -4.8], 40, 0.55); ds.push(await snap(page)); dl.push(`ambulance: passenger door open, wheel turned ${tr.turn} rad (seen through the glass)`);
      report.doors = { ajarAfterBraking: r.ajar, detached: r2, truckWheelTurn: tr.turn };
      await sheet(page, ds, 2, 640, 360, 'doors.jpg', dl);
      console.log('doors', report.doors);
    }

    // ------------------------------------------------------------------ cabin close-ups (hero mesh): seats, gauges, shifter, door cards, headliner, mirror
    if (only.has('cabin')) {
      await open(page, 'mode=turntable&quality=ultra');
      const cs: Buffer[] = [], cl: string[] = [];
      await page.evaluate(async () => {
        const V = window.__VEH; V.setModel('bancroft', 3, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: false }); V.simulate(0.8);
        V.setHeroRing(true); await V.heroReady(); V.player.setDoor('driver', 1); V.player.setDoor('rearLeft', 1); V.simulate(1.2);
      });
      const view = async (c: number[], t: number[], fov: number, label: string) => {
        await page.evaluate(([c, t, fov]: [number[], number[], number]) => {
          const V = window.__VEH, o = V.player.object, s = V.player.asset.spec, d = s.seats.driver; o.updateMatrixWorld();
          const C = o.localToWorld(new o.position.constructor(d[0] + c[0], d[1] + c[1], d[2] + c[2])), T = o.localToWorld(new o.position.constructor(d[0] + t[0], d[1] + t[1], d[2] + t[2]));
          V.setCamera(C.x, C.y, C.z, T.x, T.y, T.z, fov);
        }, [c, t, fov] as [number[], number[], number]);
        cs.push(await snap(page)); cl.push(label);
      };
      await view([0.02, 0.5, 0.1], [0.05, 0.25, -1.0], 62, 'driver eye: three-spoke wheel, dials with needles, shift quadrant, vents, radio');
      await view([-1.5, 0.45, -0.1], [0.2, 0.0, 0.05], 52, 'through the open door: tuck-and-roll bench, piping, door card with pleats and pocket');
      await view([0.0, 0.48, 1.25], [0.2, 0.3, -0.6], 64, 'from the back seat: the front bench from behind, headliner seams, dome light');
      await view([0.78, 0.44, 0.05], [0.1, 0.18, -0.95], 64, 'from the passenger seat: dash with vents, radio, ashtray; column shifter and quadrant');
      await sheet(page, cs, 2, 760, 430, 'cabin.jpg', cl);
      // interior colours by seed: the same view of four cars (private cars often match the paint; cabs black or tan; police grey or blue)
      const ic: Buffer[] = [], il: string[] = [];
      for (const [id, n] of [['bancroft', 1], ['bancroft', 7], ['tiverton', 2], ['bancroft_cab', 4]] as [string, number][]) {
        const col = await page.evaluate(async ([id, n]: [string, number]) => {
          const V = window.__VEH; V.setModel(id, n, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: false }); V.simulate(0.6);
          V.setHeroRing(true); await V.heroReady(); V.player.setDoor('driver', 1); V.simulate(1.2);
          return '#' + V.variantOf(id, n).interior.toString(16).padStart(6, '0');
        }, [id, n] as [string, number]);
        await view([-1.5, 0.45, -0.1], [0.2, 0.0, 0.05], 52, `${id} #${n}: interior ${col}`);
        ic.push(cs.pop()!); il.push(cl.pop()!);
      }
      await sheet(page, ic, 2, 760, 430, 'cabin_colours.jpg', il);
    }

    // ------------------------------------------------------------------ close-up tier: high (512² maps, standard hero) vs ultra (2048² maps, flake map, denser hero)
    if (only.has('closeup')) {
      const cs: Buffer[] = [], cl: string[] = [];
      const views: [string, number[], number[], number][] = [
        ['front fender and wheel', [1.6, 0.9, -1.0], [0.4, 0.45, -1.9], 30],
        ['driver seat and dash through the open door', [-2.0, 1.15, -0.2], [-0.2, 0.7, -0.6], 44],
        ['metallic flake on the hood, grazing light', [0.9, 1.15, -2.6], [0.0, 0.9, -1.4], 26],
      ];
      for (const q of ['high', 'ultra']) {
        await open(page, `mode=turntable&quality=${q}`);
        const info = await page.evaluate(async () => {
          const V = window.__VEH; let mv = 6; for (let n = 0; n < 200; n++) { const vv = V.variantOf('tiverton', n); if (vv.metallic && vv.wear.age < 0.3 && !vv.wear.mismatch) { mv = n; break; } } V.setModel('tiverton', mv, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: false }); V.simulate(0.8);
          V.setHeroRing(true); await V.heroReady(); V.player.setDoor('driver', 1); V.simulate(1.2);
          const v = V.player; let tris = 0; v.object.traverse((m: any) => { if (m.isMesh && m.visible && m.geometry.index) tris += m.geometry.index.count / 3; });
          return { tris: Math.round(tris), hero: v.isHero };
        });
        for (const [label, c, t, fov] of views) {
          await page.evaluate(([c, t, fov]: [number[], number[], number]) => {
            const V = window.__VEH, o = V.player.object, g = V.player.asset.lod0, zc = (g.minZ + g.maxZ) / 2; o.updateMatrixWorld();
            const C = o.localToWorld(new o.position.constructor(c[0], c[1], c[2] + zc)), T = o.localToWorld(new o.position.constructor(t[0], t[1], t[2] + zc));
            V.setCamera(C.x, C.y, C.z, T.x, T.y, T.z, fov);
          }, [c, t, fov] as [number[], number[], number]);
          cs.push(await snap(page)); cl.push(`${q}: ${label} (hero ${info.hero ? 'on' : 'off'}, ${(info.tris / 1000).toFixed(0)}k tris visible set)`);
        }
      }
      // order: high | ultra side by side per view
      await sheet(page, [cs[0], cs[3], cs[1], cs[4], cs[2], cs[5]], 2, 700, 400, 'closeup_tiers.jpg', [cl[0], cl[3], cl[1], cl[4], cl[2], cl[5]]);
    }

    // ------------------------------------------------------------------ lights that light: beacons sweeping the street, wet-road streaks
    if (only.has('nightlights')) {
      await open(page, 'mode=drive&quality=high&night=1');
      const ns: Buffer[] = [], nl: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft_patrol', 1, { x: 0, z: -12, yaw: 0 }); V.player.setLights({ head: true, beacon: true }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: true }); V.simulate(0.5); });
      for (const t of [0.0, 0.2]) {
        await page.evaluate((t) => window.__VEH.simulate(0.12 + t), t);
        await camRel(page, [-7.5, 2.6, 9], 52, 0.3); ns.push(await snap(page)); nl.push(`patrol beacon: a red beam sweeps the street and the walls (frame ${ns.length})`);
      }
      await page.evaluate(() => { const V = window.__VEH; V.setWet(0.9); V.simulate(0.2); });
      await camRel(page, [0.6, 1.3, -16], 46, 0.25); ns.push(await snap(page)); nl.push('wet road: headlamps streak toward the camera');
      await page.evaluate(() => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false }); V.simulate(0.3); });
      await camRel(page, [0.4, 1.2, 14], 46, 0.25); ns.push(await snap(page)); nl.push('wet road, braking: red streaks from the brake lamps; beacon on the wet asphalt');
      await page.evaluate(() => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: true }); V.setPuddles(true); V.simulate(0.3); });
      await camRel(page, [0.6, 1.3, -16], 46, 0.25); ns.push(await snap(page)); nl.push('with a puddle mask: the left lamp sits on a dry patch (no streak); the right streak breaks up and shimmers');
      await page.evaluate(() => window.__VEH.setPuddles(false));
      await sheet(page, ns, 2, 800, 450, 'night_beacons_wet.jpg', nl);
    }

    // ------------------------------------------------------------------ static car on a garage lift (interiors: Dukes' garage)
    if (only.has('lift')) {
      await open(page, 'mode=drive&quality=high');
      const ls: Buffer[] = [], ll: string[] = [];
      await page.evaluate(() => {
        const V = window.__VEH;
        V.setModel('bancroft', 0, { x: -60, z: 120, yaw: 0 });
        const p = { x: 30, y: 1.65, z: -60, yaw: 0.5 };
        V.liftCar = V.factory.createStaticCar(V.scene, 'tiverton', p, { variant: 4, wheels: 'hanging', hoodOpen: 0.9, dirt: 0.85 });
        V.liftCar2 = V.factory.createStaticCar(V.scene, 'bancroft', { x: 36, y: 1.65, z: -60, yaw: 0.5 }, { variant: 9, wheels: 'off', hoodOpen: 0 });
      });
      await page.evaluate(() => window.__VEH.setCamera(27, 2.2, -54.5, 31.5, 1.7, -60, 46)); ls.push(await snap(page)); ll.push('static Tiverton on a lift: wheels hanging at full droop, hood up, dirty (body underside at 1.65 m)');
      await page.evaluate(() => window.__VEH.setCamera(36.5, 0.6, -55.5, 36, 1.5, -60, 50)); ls.push(await snap(page)); ll.push('wheels off: bare brake drums, seen from below');
      await sheet(page, ls, 2, 640, 400, 'static_lift.jpg', ll);
    }

    // ------------------------------------------------------------------ flat tyres on static cars (UI cutscenes: m10 slashed fronts, m32 sedan on the sidewalk)
    if (only.has('flats')) {
      await open(page, 'mode=drive&quality=high');
      const fs: Buffer[] = [], fl: string[] = [];
      await page.evaluate(() => {
        const V = window.__VEH;
        V.setModel('bancroft', 0, { x: -60, z: 120, yaw: 0 });
        V.flat1 = V.factory.createStaticCar(V.scene, 'b60', { x: 30, y: 0, z: -60, yaw: Math.PI / 2 }, { variant: 2, onGround: true, flat: [0, 1], dirt: 0.4 });
        V.flat2 = V.factory.createStaticCar(V.scene, 'bancroft', { x: 30, y: 0, z: -48, yaw: 0.3 }, { variant: 6, onGround: true, flat: [0] });
        V.flat3 = V.factory.createStaticCar(V.scene, 'bancroft', { x: 36, y: 0, z: -48, yaw: 0.3 }, { variant: 6, onGround: true });
      });
      await page.evaluate(() => window.__VEH.setCamera(23.0, 1.5, -61.5, 29, 0.6, -60.5, 46)); fs.push(await snap(page)); fl.push('box truck, both fronts slashed: nose down, rims a sidewall off the road');
      await page.evaluate(() => window.__VEH.setCamera(25.5, 0.7, -57.5, 28.2, 0.45, -59.2, 40)); fs.push(await snap(page)); fl.push('the slashed front tyre: squashed under the rim, sidewall bulge');
      await page.evaluate(() => window.__VEH.setCamera(31.0, 1.3, -54.5, 33, 0.6, -48.5, 44)); fs.push(await snap(page)); fl.push('sedan with a flat front-left (left) beside the same sedan on four good tyres');
      await page.evaluate(() => window.__VEH.setCamera(27.2, 0.6, -50.2, 29.0, 0.4, -49.2, 40)); fs.push(await snap(page)); fl.push('sedan flat, close');
      await sheet(page, fs, 2, 640, 400, 'static_flats.jpg', fl);
    }

    // ------------------------------------------------------------------ traffic -> physics hand-off on a damaging hit
    if (only.has('handoff')) {
      await open(page, 'mode=traffic&quality=high&n=60');
      const hs: Buffer[] = [], hl: string[] = [];
      const run = (sec: number) => page.evaluate((sec) => { const V = window.__VEH; for (let k = 0; k < Math.round(sec * 60); k++) { V.simulate(1 / 60); V.moveTraffic(1 / 60); } }, sec);
      // the nearest car-class instance ahead of a street-level camera
      const pick = await page.evaluate(() => {
        const V = window.__VEH; V.setModel('bancroft', 0, { x: -400, z: 400, yaw: 0 });
        const ok = new Set(['sedan', 'taxi', 'hardtop', 'wagon', 'compact', 'box_truck']);
        const c = V.tcars.filter((c: any) => c.axis === 0 && ok.has(c.vclass) && c.z > -120 && c.z < 0).sort((a: any, b: any) => Math.abs(a.z + 60) - Math.abs(b.z + 60))[0];
        return { id: c.id, vclass: c.vclass, x: c.x, z: c.z, dir: c.dir };
      });
      const follow = (dx: number, dy: number, dz: number) => page.evaluate(([id, dx, dy, dz]) => {
        const V = window.__VEH, v = V.handoff.vehicleOf(id), c = V.tcars[id];
        const p = v ? v.object.position : { x: c.x, y: 0, z: c.z };
        V.setCamera(p.x + dx, 1.6 + dy, p.z + dz, p.x, 0.7, p.z, 46);
      }, [pick.id, dx, dy, dz] as [number, number, number, number]);
      await follow(-7, 0.6, 5); hs.push(await snap(page)); hl.push(`traffic ${pick.vclass} #${pick.id}: an instanced proxy, no physics body`);
      const shot = await page.evaluate((id) => { const V = window.__VEH; const r = V.handoff.tyreShot({ vehicleId: 'traffic:' + id, wheel: 1, source: 'player' }, V.tcars); return { component: r?.component, promoted: V.handoff.isPromoted(id), model: r?.vehicle.modelId }; }, pick.id);
      await run(0.1); await follow(-7, 0.6, 5); hs.push(await snap(page)); hl.push(`tyreShot wheel 1: promoted to a physics ${shot.model} (same paint and wear), component ${shot.component}`);
      await run(2.5); await follow(6, -0.4, -3); hs.push(await snap(page)); hl.push('2.5 s later: driver braked to a stop on the flat, hazards on');
      // a hard ram on a second car: impulse over the threshold promotes and dents it
      const two = await page.evaluate((first) => {
        const V = window.__VEH;
        const c = V.tcars.filter((c: any) => c.id !== first && c.axis === 0 && ['sedan', 'taxi', 'hardtop', 'wagon'].includes(c.vclass) && c.z > -140 && c.z < 20)[0];
        const soft = V.handoff.contact(c.id, 1500, { x: c.x, y: 0.6, z: c.z }, V.tcars, 'player');
        const hard = V.handoff.contact(c.id, 26000, { x: c.x + 0.9, y: 0.6, z: c.z }, V.tcars, 'player');
        return { id: c.id, soft: !!soft, hard: !!hard, stage: hard?.vehicle.stage, damage: hard?.vehicle.damage };
      }, pick.id);
      await run(0.6);
      await page.evaluate((id) => { const V = window.__VEH, p = V.handoff.vehicleOf(id).object.position; V.setCamera(p.x + 5.5, 1.5, p.z - 3, p.x, 0.7, p.z, 46); }, two.id);
      hs.push(await snap(page)); hl.push(`contact: 1500 N·s ignored (${two.soft ? 'promoted!' : 'stays a proxy'}), 26000 N·s promotes and dents it (${two.stage})`);
      // walk away: both demote once far, unseen and stopped
      const dem = await page.evaluate(([a, b]) => {
        const V = window.__VEH; V.setCamera(300, 40, 300, 400, 0, 400, 50); V.renderOnce();
        let t = 0; while (t < 8 && V.handoff.live.size) { V.simulate(1 / 60); V.moveTraffic(1 / 60); t += 1 / 60; }
        return { left: V.handoff.live.size, t, a: V.handoff.isPromoted(a), b: V.handoff.isPromoted(b), dbg: [...V.handoff.live.values()].map((e: any) => ({ s: e.v.speed, u: e.unseen, p: e.v.object.position.toArray() })) };
      }, [pick.id, two.id]);
      await sheet(page, hs, 2, 640, 400, 'traffic_handoff.jpg', hl);
      report.handoff = { pick, shot, two, demote: dem };
      console.log('handoff', report.handoff);
    }

    // ------------------------------------------------------------------ handling: body roll in a steady turn, by class
    if (only.has('handling')) {
      await open(page, 'mode=drive&quality=high');
      const hs: Buffer[] = [], hl: string[] = [];
      for (const [id, label] of [['bancroft', 'land yacht'], ['bancroft_patrol', 'police package'], ['b60', 'box truck'], ['bancroft_cab', 'fleet cab']] as const) {
        const r = await page.evaluate((id) => {
          const V = window.__VEH;
          V.setModel(id, 2, { x: 200, z: 260, yaw: 0 }); V.player.setLights({ head: false }); // open asphalt beyond the blocks
          V.setAuto({ throttle: 0.8, brake: 0, steer: 0, handbrake: false });
          let t = 0; while (t < 20 && Math.hypot(V.player.body.linvel().x, V.player.body.linvel().z) < 14) { V.simulate(0.1); t += 0.1; }
          // steer for a 40 m circle (left, into the open lot): about 0.5 g at 14 m/s
          const spec = V.player.asset.spec, sp0 = Math.hypot(V.player.body.linvel().x, V.player.body.linvel().z);
          const steer = -Math.atan(spec.wheelbase / 40) / spec.physics.maxSteer * (1 + sp0 / 22);
          for (let k = 0; k < 30; k++) { const v = Math.hypot(V.player.body.linvel().x, V.player.body.linvel().z); V.setAuto({ throttle: Math.max(0, Math.min(1, (14 - v) * 0.5 + 0.3)), brake: 0, steer, handbrake: false }); V.simulate(0.1); }
          const q = V.player.body.rotation(), v = V.player.body.linvel(), w = V.player.body.angvel();
          const roll = Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.z * q.z + q.x * q.x)) * 180 / Math.PI;
          const sp = Math.hypot(v.x, v.z);
          return { roll: Math.abs(roll), g: Math.abs(w.y) * sp / 9.81, mph: sp * 2.237 };
        }, id);
        const len = await page.evaluate(() => { const g = window.__VEH.player.asset.lod0; return g.maxZ - g.minZ; });
        await camRel(page, [0, 1.4 + len * 0.12, 4 + len * 1.05], 36, 0.45); hs.push(await snap(page));
        hl.push(`${label} (${id}): ${r.roll.toFixed(1)}° roll at ${r.g.toFixed(2)} g, ${r.mph.toFixed(0)} mph`);
      }
      await sheet(page, hs, 2, 640, 360, 'handling_roll.jpg', hl);
    }

    // ------------------------------------------------------------------ garage mods (mod slots for gameplay)
    if (only.has('mods')) {
      await open(page, 'mode=drive&quality=high');
      const ms: Buffer[] = [], ml: string[] = [];
      const desc = (d: any) => `${d.colour}${d.vinylRoof ? ', ' + d.vinylRoof + ' vinyl roof' : ''}, ${d.wheels}${d.whitewalls ? ' whitewalls' : ''}${d.tintedGlass ? ', tinted' : ''}${d.cbAntenna ? ', CB whip' : ''}, plate ${d.plate}`;
      const before = await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 5, { x: 0, z: 30, yaw: 0.4 }); V.player.setLights({ head: false }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.0); return V.player.description(); });
      await camRel(page, [-5.0, 1.8, -3.0], 40, 0.4); ms.push(await snap(page)); ml.push('stock: ' + desc(before));
      const after = await page.evaluate(() => {
        const V = window.__VEH;
        for (const m of ['rebuiltV8', 'fourBarrel', 'hdSuspension', 'policeBrakes', 'radialTyres', 'tintedGlass', 'cbRadio', 'vinylRoof', 'magWheels', 'whitewallSwap', 'plateSwap']) V.player.installMod(m);
        V.rebuildPlayer(); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.0);
        return V.player.description();
      });
      await camRel(page, [-5.0, 1.8, -3.0], 40, 0.4); ms.push(await snap(page)); ml.push('modded: ' + desc(after));
      await page.evaluate(() => {
        const V = window.__VEH, o = V.player.object, w = V.player.asset.lod0.wheels.find((x: any) => x.front && x.side < 0);
        const t = o.localToWorld(new o.position.constructor(w.x, w.y, w.z)), c = o.localToWorld(new o.position.constructor(w.x - 1.3, w.y + 0.3, w.z - 0.9));
        V.setCamera(c.x, c.y, c.z, t.x, t.y, t.z, 36);
      });
      ms.push(await snap(page)); ml.push('slotted mag wheel, whitewall swapped');
      await camRel(page, [3.2, 2.2, 4.6], 42, 0.5); ms.push(await snap(page)); ml.push('rear: CB whip on the deck, tinted glass, new plate');
      // performance: 0-60 mph and 60-0 stopping, stock vs modded
      const perf = await page.evaluate(() => {
        const V = window.__VEH;
        const run = () => {
          V.player.body.setTranslation({ x: 0, y: 0.6, z: 60 }, true); V.player.body.setLinvel({ x: 0, y: 0, z: 0 }, true); V.player.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          V.setAuto({ throttle: 1, brake: 0, steer: 0, handbrake: false });
          let t = 0; while (t < 25 && Math.hypot(V.player.body.linvel().x, V.player.body.linvel().z) < 26.82) { V.simulate(0.05); t += 0.05; }
          V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false });
          const p0 = V.player.body.translation(); let s = 0; while (s < 15 && Math.hypot(V.player.body.linvel().x, V.player.body.linvel().z) > 0.3) { V.simulate(0.05); s += 0.05; }
          const p1 = V.player.body.translation();
          return { zeroTo60: +t.toFixed(1), stop60: +Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(1) };
        };
        const modded = run();
        V.setModel('bancroft', 5, { x: 0, z: 60, yaw: 0 }); V.simulate(0.5);
        const stock = run();
        return { stock, modded };
      });
      report.mods = { before, after, perf };
      console.log('mods', JSON.stringify(report.mods));
      await sheet(page, ms, 2, 640, 360, 'mods.jpg', ml);
    }

    // ------------------------------------------------------------------ wear: seeded age, rust, fade, mismatched panels, dings, dirty whitewalls
    if (only.has('wear')) {
      await open(page, 'mode=drive&quality=high');
      const ws: Buffer[] = [], wl: string[] = [];
      // pick variants that show each kind of wear (deterministic: the same seeds every run)
      const pick = async (id: string, test: string) => page.evaluate(([id, test]: [string, string]) => {
        const V = window.__VEH; const f = new Function('w', 'v', 'return ' + test) as (w: any, v: any) => boolean;
        for (let n = 0; n < 400; n++) { const v = V.variantOf(id, n); if (f(v.wear, v)) return { n, wear: v.wear, dirt: v.dirt }; }
        return { n: 0, wear: V.variantOf(id, 0).wear, dirt: 0 };
      }, [id, test] as [string, string]);
      const show = async (id: string, n: number, rel: [number, number, number], lookY: number, fov: number, label: string) => {
        await page.evaluate(([id, n]: [string, number]) => { const V = window.__VEH; V.setModel(id, n, { x: 0, z: 30, yaw: 0.4 }); V.player.setLights({ head: false }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.0); }, [id, n] as [string, number]);
        await camRel(page, rel, fov, lookY); ws.push(await snap(page)); wl.push(label);
      };
      const cab = await pick('bancroft_cab', 'w.rust > 0.75 && w.age > 0.7');
      await show('bancroft_cab', cab.n, [-3.2, 0.9, 1.6], 0.25, 36, `cab #${cab.n}: rust ${cab.wear.rust.toFixed(2)} at the arch lips and rockers, age ${cab.wear.age.toFixed(2)}`);
      const sed = await pick('tiverton', 'w.mismatch && w.mismatch.part === "hood" && w.mismatch.color === 0x6e3a2a && w.dents > 0');
      await show('tiverton', sed.n, [-4.2, 2.6, -5.0], 0.5, 40, `sedan #${sed.n}: red-oxide primer replacement hood, ${sed.wear.dents} dings`);
      const old = await pick('homestead', 'w.age > 0.8 && !w.mismatch && v.vinyl === "none"');
      await show('homestead', old.n, [-3.8, 3.6, -4.6], 0.6, 40, `old wagon #${old.n}: sun-faded, chalky roof and hood (age ${old.wear.age.toFixed(2)})`);
      const ww = await pick('bancroft', 'v.whitewall && v.dirt > 0.6');
      await show('bancroft', ww.n, [-4, 1, -2], 0.3, 40, '');
      ws.pop(); wl.pop();
      await page.evaluate(() => {
        const V = window.__VEH, o = V.player.object, w = V.player.asset.lod0.wheels.find((x: any) => x.front && x.side < 0);
        const t = o.localToWorld(new o.position.constructor(w.x, w.y - 0.05, w.z)), c = o.localToWorld(new o.position.constructor(w.x - 1.5, w.y + 0.25, w.z - 1.1));
        V.setCamera(c.x, c.y, c.z, t.x, t.y, t.z, 34);
      });
      ws.push(await snap(page)); wl.push(`whitewalls with road dirt (dirt ${ww.dirt.toFixed(2)})`);
      const tr = await pick('b60', 'w.rust > 0.6');
      await show('b60', tr.n, [-5.6, 1.7, 1.5], 0.3, 44, `box truck #${tr.n}: fleet grime low on the body, rusted arches`);
      const pol = await pick('bancroft_patrol', 'true');
      await show('bancroft_patrol', pol.n, [-4.8, 1.4, -2.4], 0.35, 40, `patrol car: kept cleaner (age ${pol.wear.age.toFixed(2)}, rust ${pol.wear.rust.toFixed(2)})`);
      // cargo boxes: rain streaks, soot along the top edge, dirty corner posts
      const wk = await pick('walkin', 'w.rust > 0.4');
      await show('walkin', wk.n, [5.8, 2.4, 3.2], 0.55, 44, `step van #${wk.n}: rain streaks, soot on the top edge, grimy corner posts`);
      await show('b60', tr.n, [6.4, 2.6, 5.6], 0.6, 44, `box truck #${tr.n}: the box side and rear corner posts`);
      // collision scuffs accumulate: scrape the right side along the crash wall
      const sc = await page.evaluate(() => {
        const V = window.__VEH;
        let vn = 0; for (let n = 0; n < 60; n++) { const c = V.variantOf('tiverton', n).paint; const l = ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255); if (l > 520 && !V.variantOf('tiverton', n).wear.mismatch) { vn = n; break; } }
        V.setModel('tiverton', vn, { x: 52.0, z: 50, yaw: -0.12 }); V.player.setLights({ head: false });
        V.setAuto({ throttle: 0.7, brake: 0, steer: 0.22, handbrake: false }); V.simulate(3.6);
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.0);
        V.player.body.setTranslation({ x: 46, y: 0.6, z: V.player.body.translation().z }, true); V.simulate(0.6);
        return { scuffs: V.player.scuffs.count };
      });
      await page.evaluate(() => { const V = window.__VEH, o = V.player.object, g = V.player.asset.lod0;
        const t = o.localToWorld(new o.position.constructor(g.halfW, 0.55, g.minZ + 1.2)), c = o.localToWorld(new o.position.constructor(g.halfW + 2.2, 1.0, g.minZ + 2.2));
        V.setCamera(c.x, c.y, c.z, t.x, t.y, t.z, 40); });
      ws.push(await snap(page)); wl.push(`scraped along a wall: ${sc.scuffs} scuff/scratch streaks laid along the slide`);
      report.wear = { cab, sed, old, ww, tr, pol, scrapeScuffs: sc.scuffs };
      // before / after: the same seeds factory-clean (wear off) and worn
      const ab: Buffer[] = [], abl: string[] = [];
      const abCars: [string, number][] = [['bancroft_cab', cab.n], ['tiverton', sed.n], ['homestead', old.n], ['b60', tr.n]];
      for (const on of [false, true]) for (const [id, n] of abCars) {
        await page.evaluate(([id, n, on]: [string, number, boolean]) => { const V = window.__VEH; V.setWear(on); V.setModel(id, n, { x: 0, z: 30, yaw: 0.4 }); V.player.setLights({ head: false }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.0); }, [id, n, on] as [string, number, boolean]);
        const d = await page.evaluate(() => { const g = window.__VEH.player.asset.lod0; return Math.max(6, (g.maxZ - g.minZ) * 1.1); });
        await camRel(page, [-d * 0.62, 1.7, -d * 0.62], 38, 0.4); ab.push(await snap(page)); abl.push(`${on ? 'AFTER' : 'BEFORE'}: ${id} #${n}`);
      }
      await page.evaluate(() => window.__VEH.setWear(true));
      await sheet(page, ab, 4, 400, 260, 'wear_before_after.jpg', abl);
      await sheet(page, ws, 3, 520, 320, 'wear.jpg', wl);
      // the same seeds' share of wear across the fleet (100 variants per model)
      report.wearStats = await page.evaluate(() => {
        const V = window.__VEH; const out: Record<string, unknown> = {};
        for (const id of ['bancroft', 'bancroft_cab', 'tiverton', 'b60', 'bancroft_patrol']) {
          let age = 0, rust = 0, mm = 0, dents = 0;
          for (let n = 0; n < 100; n++) { const w = V.variantOf(id, n).wear; age += w.age; rust += w.rust; mm += w.mismatch ? 1 : 0; dents += w.dents; }
          out[id] = { age: +(age / 100).toFixed(2), rust: +(rust / 100).toFixed(2), mismatchPct: mm, dentsAvg: +(dents / 100).toFixed(2) };
        }
        return out;
      });
      console.log('wear', report.wearStats);
    }

    // ------------------------------------------------------------------ crash bench: deformation, glass, parts, lamps, pull, fire, repair; per-impact cost by tier
    if (only.has('crash')) {
      const results: Record<string, unknown> = {};
      for (const q of ['low', 'high'] as const) {
        await open(page, `mode=drive&quality=${q}`);
        const imgs: Buffer[] = [], labs: string[] = [];
        const run = (name: string) => page.evaluate((name: string) => {
          const V = window.__VEH, P = () => V.player;
          const times: number[] = [];
          const sim = (sec: number) => { const n = Math.round(sec * 60); for (let k = 0; k < n; k++) { V.simulate(1 / 60); times.push(P().stepMs); } };
          // remove the extra cars earlier scenarios spawned (a leftover car under a new spawn launches it)
          for (const o of (V.__benchExtra ?? [])) { o.dispose(); const i = V.parked.indexOf(o); if (i >= 0) V.parked.splice(i, 1); }
          V.__benchExtra = [];
          const extra = (o: any) => { V.parked.push(o); V.__benchExtra.push(o); return o; };
          const fresh = (id: string, pose: any) => { V.setModel(id, 2, pose); P().setLights({ head: true }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.4); times.length = 0; };
          if (name.startsWith('front')) {
            const mph = Number(name.slice(5)); fresh('bancroft', { x: 44, z: 30, yaw: -Math.PI / 2 }); // 7 m run-up to the wall face (x 53.8)
            P().body.setLinvel({ x: mph * 0.447, y: 0, z: 0 }, true); sim(1.8);
          } else if (name === 'tbone') {
            fresh('bancroft', { x: 0, z: 70, yaw: 0 });
            const o = extra(V.factory.spawn(V.world, V.scene, 'tiverton', { x: -14, y: 0.3, z: 70, yaw: -Math.PI / 2 }, 3));
            o.body.setLinvel({ x: 13.4, y: 0, z: 0 }, true); sim(1.8);
          } else if (name === 'wheeloff') {
            // a heavy hit square on the front wheel: it tears off, the corner drops, the hub drags
            fresh('bancroft', { x: 0, z: 70, yaw: 0 });
            const fw = P().physics.wheels.find((w: any) => w.front && w.side < 0);
            const ob: any = P().object; ob.updateMatrixWorld(); const wz = ob.localToWorld(new ob.position.constructor(fw.hp.x, 0, fw.hp.z)).z;
            const o = extra(V.factory.spawn(V.world, V.scene, 'tiverton', { x: -16, y: 0.3, z: wz, yaw: -Math.PI / 2 }, 1));
            o.body.setLinvel({ x: 21, y: 0, z: 0 }, true); sim(1.2);
            // then roll it forward: the bare hub drags and throws sparks, and the car pulls to that side
            V.setAuto({ throttle: 0.3, brake: 0, steer: 0, handbrake: false }); sim(1.0);
          } else if (name === 'rear') {
            fresh('bancroft', { x: 44, z: 20, yaw: Math.PI / 2 });
            P().body.setLinvel({ x: 9, y: 0, z: 0 }, true); sim(1.8);
          } else if (name === 'rollover') {
            fresh('bancroft', { x: -20, z: 90, yaw: 0.3 });
            const t = P().body.translation(); P().body.setTranslation({ x: t.x, y: 2.6, z: t.z }, true);
            P().body.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true); P().body.setLinvel({ x: 0, y: -2, z: 0 }, true); sim(2.5);
          } else if (name === 'pileup') {
            // five parked cars nose to tail; the player ploughs into the last at 35 mph
            fresh('bancroft', { x: 16, z: 110, yaw: -Math.PI / 2 });
            const line: any[] = [];
            for (let k = 0; k < 5; k++) { const o = extra(V.factory.spawn(V.world, V.scene, k % 2 ? 'tiverton' : 'bancroft', { x: 26 + k * 5.9, y: 0.3, z: 110, yaw: -Math.PI / 2 }, 10 + k)); line.push(o); }
            V.simulate(0.3); times.length = 0;
            P().body.setLinvel({ x: 15.6, y: 0, z: 0 }, true);
            let peakSum = 0, peakDeforming = 0, pend = 0;
            const all = () => [P(), ...line];
            for (let k = 0; k < 180; k++) {
              V.simulate(1 / 60);
              const sum = all().reduce((a: number, v: any) => a + v.stepMs, 0);
              peakSum = Math.max(peakSum, sum); times.push(sum);
              peakDeforming = Math.max(peakDeforming, P().constructor.deformingNow);
              pend = Math.max(pend, all().reduce((a: number, v: any) => a + v.pendingDents, 0));
            }
            (globalThis as any).__pile = { peakFrameMs: +peakSum.toFixed(2), peakDeforming, peakQueued: pend, hitCars: line.filter((o: any) => o.damage > 0.01).length, leftQueued: all().reduce((a: number, v: any) => a + v.pendingDents, 0) };
          } else if (name === 'fire') {
            fresh('bancroft', { x: 44, z: 30, yaw: -Math.PI / 2 });
            P().body.setLinvel({ x: 26.8, y: 0, z: 0 }, true); sim(1.5);
            for (let k = 0; k < 6 && P().stage !== 'burning' && P().stage !== 'destroyed'; k++) { P().applyDamage('front', 0.2); sim(0.3); }
            sim(2.0);
          }
          const v = P(), c = v.components;
          const sorted = [...times].sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] ?? 0;
          return {
            zones: Object.fromEntries(Object.entries(v.zones).map(([k, x]: any) => [k, +x.toFixed(2)])), damage: +v.damage.toFixed(2), stage: v.stage,
            glass: { ...c.glass }, headlampsBroken: c.headlamps, taillampsBroken: c.taillamps, detached: [...(c.detached ?? [])], roofCrush: +v.roofCrushed.toFixed(2),
            pull: +v.physics.mods.steerBias.toFixed(3), engine: +c.engine.toFixed(2), radiator: +c.radiator.toFixed(2),
            stepMsMedian: +med.toFixed(3), stepMsMax: +Math.max(...times).toFixed(2),
            ...(name === 'pileup' ? { pileup: (globalThis as any).__pile } : {}),
          };
        }, name);
        const scen = ['front15', 'front30', 'front45', 'tbone', 'wheeloff', 'rear', 'rollover', 'pileup', 'fire'];
        const out: Record<string, unknown> = {};
        for (const sc of scen) {
          out[sc] = await run(sc);
          if (q === 'high') {
            const rel: Record<string, [number, number, number]> = { wheeloff: [-4.5, 1.4, -3.8], pileup: [-6, 3.2, -9], front15: [-4.4, 1.7, -4.2], front30: [-4.4, 1.7, -4.2], front45: [-4.4, 1.7, -4.2], tbone: [-5, 2, 1.5], rear: [-4.2, 1.8, 4.2], rollover: [-5, 2.2, -3], fire: [-5, 2.2, -4.5] };
            if (sc === 'rollover') await page.evaluate(() => { const V = window.__VEH, t = V.player.body.translation(); V.setCamera(t.x - 5, 2.6, t.z + 4.5, t.x, 0.6, t.z, 46); }); // the car is upside down: a world-space camera
            else await camRel(page, rel[sc], 46, 0.3);
            imgs.push(await snap(page));
            const r: any = out[sc];
            labs.push(`${sc}: ${r.stage}, dmg ${r.damage}, zones F${r.zones.front} R${r.zones.rear} L${r.zones.left} Rt${r.zones.right}${r.roofCrush ? ', roof ' + r.roofCrush + ' m' : ''}${r.detached.length ? ', off: ' + r.detached.join('/') : ''}${r.headlampsBroken ? ', lamps out' : ''}`);
          }
        }
        // repair restores everything
        out.repair = await page.evaluate(() => {
          const V = window.__VEH, v = V.player; v.repair(); V.simulate(0.5);
          const c = v.components;
          const hinges = v.asset.lod0.doors.map((d: any) => d.hinge);
          const doorsHome = v.doors.every((d: any, i: number) => Math.hypot(d.pivot.position.x - hinges[i][0], d.pivot.position.y - hinges[i][1], d.pivot.position.z - hinges[i][2]) < 1e-3);
          return { stage: v.stage, damage: v.damage, zones: { ...v.zones }, glass: { ...c.glass }, headlampsBroken: c.headlamps, detached: [...(c.detached ?? [])], roofCrush: v.roofCrushed, engine: c.engine, pull: +v.physics.mods.steerBias.toFixed(3), doorsHome };
        });
        if (q === 'high') { await camRel(page, [-5, 2.2, -4.5], 46, 0.3); imgs.push(await snap(page)); labs.push('repair(): body, glass, parts, lamps, roof and engine restored'); }
        results[q] = out;
        if (q === 'high') await sheet(page, imgs, 4, 440, 280, 'crash_bench.jpg', labs);
      }
      report.crash = results;
      console.log('crash', JSON.stringify(results));
    }

    // ------------------------------------------------------------------ sim's coffee van view: a parked vending vehicle + hatch anchors
    if (only.has('vendorvan')) {
      await open(page, 'mode=vendors&quality=high');
      const a = await page.evaluate(() => {
        const V = window.__VEH;
        V.player.body.setTranslation({ x: -30, y: 0.5, z: 60 }, true);
        // kerb lane on the east side of the street (kerb at x = 6), hatch (+x) to the kerb
        V.vendorViews.push({ id: 'van1', prop: 'van_coffee', cartX: 4.7, cartZ: -48, cartYaw: 0, open: true, umbrella: false, variant: 0, state: 'open' });
        V.simulate(1.0);
        const an = V.vendors.anchors('van1');
        return { vendor: [an.vendor.x, an.vendor.y, an.vendor.z].map((n: number) => +n.toFixed(2)), counterY: +an.counterY.toFixed(2), queue0: [an.queue[0].x, an.queue[0].z].map((n: number) => +n.toFixed(2)), parked: !!V.vendors.vehicle('van1') };
      });
      console.log('vendorvan', JSON.stringify(a));
      report.vendorVan = a;
      await page.evaluate(() => window.__VEH.setCamera(9.5, 2.2, -44.5, 5.2, 1.4, -47.5, 50));
      await sheet(page, [await snap(page)], 1, 900, 500, 'vendor_van.jpg', [`sim view prop 'van_coffee': a parked van; vendor stands at (${a.vendor.join(', ')}), counter at ${a.counterY} m`]);
    }

    // ------------------------------------------------------------------ foreshadow.json vehicle-owned props + side-quest physics props
    if (only.has('foreshadow')) {
      await open(page, 'mode=vendors&quality=high');
      const fs: Buffer[] = [], fl: string[] = [];
      const cam = async (c: number[], t: number[], fov = 40) => { await page.evaluate(([c, t, fov]: [number[], number[], number]) => window.__VEH.setCamera(c[0], c[1], c[2], t[0], t[1], t[2], fov), [c, t, fov] as [number[], number[], number]); };
      const step = async (sec: number) => page.evaluate((sec) => window.__VEH.simulate(sec), sec);
      // Whose Corner Is It? before: one dented cart cut in two, two umbrellas (Big Cyrus / Dominick's)
      await page.evaluate(() => {
        const V = window.__VEH;
        V.player.body.setTranslation({ x: -30, y: 0.5, z: 60 }, true);
        V.vendorViews.push(
          { id: 'pf_cyrus', prop: 'cart_hot_dog', cartX: 7.25, cartZ: -40, cartYaw: 0, open: true, umbrella: true, variant: 0, state: 'open', dress: { half: 'front', dented: true, bodyVariant: 0 } },
          { id: 'pf_dom', prop: 'cart_hot_dog', cartX: 7.25, cartZ: -38.2, cartYaw: 0, open: true, umbrella: true, variant: 1, state: 'open', dress: { half: 'rear', dented: true, bodyVariant: 0 } },
          { id: 'pf_after', prop: 'cart_hot_dog', cartX: 7.25, cartZ: -52, cartYaw: 0, open: true, umbrella: true, variant: 0, state: 'open', dress: { sewnWith: 1, umbrellaText: 'DOMINICK & CYRUS', dented: true } },
          { id: 'vito', prop: 'cart_ices', cartX: 7.2, cartZ: -60, cartYaw: 0, open: true, umbrella: true, variant: 0, state: 'open', dress: { apron2: true } },
        );
        V.simulate(0.6);
      });
      await step(0.5);
      await cam([12.6, 2.6, -35.4], [7.3, 1.2, -39.2], 44); fs.push(await snap(page)); fl.push('Whose Corner (before): one dented cart cut in two, two umbrellas');
      await cam([10.4, 1.4, -39.0], [7.25, 0.7, -39.0], 40); fs.push(await snap(page)); fl.push('the two cut faces: bolted plywood plates, improvised legs, a salvaged wheel');
      await cam([10.8, 4.6, -49.6], [7.0, 1.7, -52], 48); fs.push(await snap(page)); fl.push("Whose Corner (after, brothers): sewn umbrella 'DOMINICK & CYRUS'");
      await cam([8.6, 1.3, -57.9], [7.2, 0.85, -59.6], 42); fs.push(await snap(page)); fl.push('Vito Again: a second apron on the handle');
      // Four Pianos before: stake bed with a piano under a tarp, a frayed rope coiled on the tailgate
      const deck = await page.evaluate(() => {
        const V = window.__VEH;
        V.setModel('stakebed', 0, { x: -30, z: 20, yaw: 0.5 }); V.player.setLights({ head: false });
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(0.8);
        const piano = V.street.spawnOnDeck('piano', V.player, { tarp: true }, 0.25);
        const coil = V.street.spawnOnDeck('rope_coil', V.player, { frayed: true }, 1.0, 0.45);
        V.simulate(1.0);
        return { piano, coil };
      });
      await camRel(page, [-5.5, 4.2, 7.8], 44, 0.55); fs.push(await snap(page)); fl.push('Four Pianos (before): stake bed, piano under a lashed tarp, frayed rope on the tailgate');
      // drive off with it: the load rides (friction + stake sides)
      const ride = await page.evaluate((ids) => {
        const V = window.__VEH, b = V.street.body(ids.piano), p0 = b.translation(), v0 = V.player.body.translation();
        const rel0 = { x: p0.x - v0.x, z: p0.z - v0.z };
        V.setAuto({ throttle: 0.5, brake: 0, steer: 0, handbrake: false }); V.simulate(4);
        V.setAuto({ throttle: 0, brake: 0.6, steer: 0, handbrake: false }); V.simulate(3);
        const p1 = b.translation(), v1 = V.player.body.translation();
        const shift = Math.hypot(p1.x - v1.x - rel0.x, p1.z - v1.z - rel0.z);
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true });
        return { shiftOnDeck: +shift.toFixed(2), pianoY: +(p1.y - v1.y).toFixed(2) };
      }, deck);
      // the hoist: a piano on a block and tackle up a facade; the frayed rope snaps
      const hz = await page.evaluate(() => {
        const V = window.__VEH;
        V.setModel('bancroft', 0, { x: -40, z: 60, yaw: 0 });
        const top = V.addFacade(30, -70, 9, 12);
        const id = V.street.spawn('piano', { x: top.x, z: top.z, yaw: 0 });
        V.street.hoist(id, top, { x: top.x + 1.6, y: 0, z: top.z + 3 }, 9.5);
        V.simulate(1.0);
        for (let k = 0; k < 40; k++) { V.street.setHoistLength(id, 9.5 - k * 0.15); V.simulate(0.1); }
        V.simulate(1.5);
        return { id, top, y: +V.street.body(id).translation().y.toFixed(2) };
      });
      await cam([hz.top.x + 7.5, 3.2, hz.top.z + 9.5], [hz.top.x, hz.y + 0.5, hz.top.z], 46); fs.push(await snap(page)); fl.push(`Four Pianos: hoisted ${hz.y} m up the facade on a block and tackle`);
      const fall = await page.evaluate((id) => {
        const V = window.__VEH; const ev: string[] = [];
        V.street.on('ropeSnapped', (e: any) => ev.push(`snapped at ${e.height.toFixed(1)} m`));
        V.street.on('smashed', (e: any) => ev.push(`smashed at ${e.speed.toFixed(1)} m/s`));
        V.street.on('landed', (e: any) => ev.push(`landed ${e.speed.toFixed(1)} m/s`));
        V.street.snapRope(id); V.simulate(2.5);
        return ev;
      }, hz.id);
      await cam([hz.top.x + 6.5, 2.4, hz.top.z + 7.5], [hz.top.x, 0.5, hz.top.z], 46); fs.push(await snap(page)); fl.push(`the frayed rope snaps: ${fall.join(', ')}`);
      // Runaway Rack: a garment rack with a broken wheel lock, tied to a pole with string, on the hill
      const rk = await page.evaluate(() => {
        const V = window.__VEH, x = V.hill.x + 3.6, z = 24;
        const y0 = V.addPole(x + 0.95, z, 3.4);
        const id = V.street.spawn('garment_rack', { x, z, yaw: 0 }, { brokenLock: true, variant: 1 });
        V.street.setLocked(id, false);
        V.street.tie(id, { x: x + 0.95, y: y0 + 0.95, z }, 0.35);
        V.simulate(1.5);
        const p = V.street.body(id).translation();
        return { id, x, z, y0, p: { x: p.x, y: p.y, z: p.z } };
      });
      await cam([rk.x + 4.5, rk.y0 + 2.2, rk.z - 4.5], [rk.x, rk.y0 + 0.9, rk.z], 42); fs.push(await snap(page)); fl.push('Runaway Rack (before): broken wheel lock, tied to a pole with string, on an 8% grade');
      const run = await page.evaluate((rk) => {
        const V = window.__VEH; let loose = 0;
        V.street.on('loose', () => loose++);
        V.street.cut(rk.id); V.simulate(4);
        const p = V.street.body(rk.id).translation(), v = V.street.body(rk.id).linvel();
        return { loose, dist: +Math.hypot(p.x - rk.p.x, p.z - rk.p.z).toFixed(1), speed: +Math.hypot(v.x, v.z).toFixed(1), p: { x: p.x, y: p.y, z: p.z } };
      }, rk);
      await cam([run.p.x + 5, run.p.y + 2.5, run.p.z + 5], [run.p.x, run.p.y + 0.8, run.p.z - 1], 46); fs.push(await snap(page)); fl.push(`string cut: it runs away downhill (${run.dist} m in 4 s, ${run.speed} m/s)`);
      // Bulldog Scoop: bundles off the back of a moving truck at dawn
      const bd = await page.evaluate(() => {
        const V = window.__VEH; const landed: number[] = [];
        V.street.on('landed', (e: any) => { if (e.kind === 'bundle') landed.push(+e.speed.toFixed(1)); });
        V.setModel('walkin', 0, { x: 0, z: 60, yaw: Math.PI });
        V.setAuto({ throttle: 0.6, brake: 0, steer: 0, handbrake: false }); V.simulate(3);
        const ids = V.street.dropBundles(V.player, 3);
        V.simulate(0.9);
        return { ids, landed, v: +Math.hypot(V.player.body.linvel().x, V.player.body.linvel().z).toFixed(1), p: V.street.body(ids[1]).translation() };
      });
      await cam([bd.p.x + 4.5, 2.2, bd.p.z + 3.5], [bd.p.x, 0.3, bd.p.z - 2.5], 50); fs.push(await snap(page)); fl.push(`Bulldog Scoop: wire-tied bundles thrown off a truck at ${(bd.v * 2.237).toFixed(0)} mph, landing ${bd.landed.join(', ')} m/s`);
      report.foreshadow = { ride, hoistY: hz.y, fall, rack: run, bundles: bd.landed };
      console.log('foreshadow', report.foreshadow);
      await sheet(page, fs, 3, 520, 300, 'foreshadow.jpg', fl);
    }

    // ------------------------------------------------------------------ coffee van vs the soft-serve truck (same chassis)
    if (only.has('coffee')) {
      await open(page, 'mode=drive&quality=high');
      const fs: Buffer[] = [], fl: string[] = [];
      for (const [id, name] of [['van_coffee', 'van_coffee (Sunrise Coffee & Roll)'], ['scoop', 'scoop (soft-serve), for comparison']] as const) {
        await page.evaluate((id) => { const V = window.__VEH; V.setModel(id, 0, { x: 0, z: 30, yaw: 0.4 }); V.player.setLights({ head: false }); V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); V.simulate(1.0); }, id);
        await camRel(page, [6.2, 2.4, 1.0], 44, 1.2); fs.push(await snap(page)); fl.push(name + ': kerb side, serving hatch');
        await camRel(page, [-5.0, 3.2, -6.8], 44, 1.2); fs.push(await snap(page)); fl.push(name + ': front three-quarter, roof sign');
      }
      await sheet(page, fs, 2, 640, 360, 'coffee.jpg', fl);
    }

    // ------------------------------------------------------------------ horse: body, coats, tack, gaits
    // ------------------------------------------------------------------ park carriage (hansom-style) behind a harnessed horse
    // ------------------------------------------------------------------ street cars up close (sedans + the yellow cab): seams, chrome, glass, sidewall, dirt; LOD1 parity
    if (only.has('streetcars')) {
      await open(page, 'mode=turntable&quality=high');
      const cs: Buffer[] = [], cl: string[] = [];
      const place = (model: string, v: number, dirt: number, hero: boolean) => page.evaluate(async ([model, v, dirt, hero]) => {
        const V = window.__VEH; V.setHeroRing(false); V.setModel(model, v, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: false }); V.simulate(0.5);
        if (hero) { V.setHeroRing(true); await V.heroReady(); }
        V.player.mats.u.dirt.value = dirt; V.simulate(0.3);
      }, [model, v, dirt, hero] as [string, number, number, boolean]);
      const view = async (c: number[], t: number[], fov: number, lod = -1) => {
        await page.evaluate(([c, t, fov, lod]: [number[], number[], number, number]) => {
          const V = window.__VEH, o = V.player.object, g = V.player.asset.lod0, zc = (g.minZ + g.maxZ) / 2; o.updateMatrixWorld();
          if (lod >= 0) V.player.lod.levels.forEach((l: any, i: number) => { l.distance = i === lod ? 0 : i < lod ? -1 : 1e5; });
          const C = o.localToWorld(new o.position.constructor(c[0], c[1], c[2] + zc)), T = o.localToWorld(new o.position.constructor(t[0], t[1], t[2] + zc));
          V.setCamera(C.x, C.y, C.z, T.x, T.y, T.z, fov);
        }, [c, t, fov, lod] as [number[], number[], number, number]);
        return snap(page);
      };
      await place('bancroft', 3, 0.55, true);
      cs.push(await view([3.6, 1.6, -3.8], [0, 0.6, 0], 40)); cl.push('sedan (bancroft, old and rusty, dirt 0.55): arch spray, rocker splash, grime in the shut lines');
      cs.push(await view([1.8, 0.7, 1.9], [0.6, 0.45, 1.2], 40)); cl.push('rear arch: radial mud fan behind the wheel, arched liner, weatherstripped door edge, sidewall lettering');
      await place('fareway', 3, 0.55, true);
      cs.push(await view([2.1, 0.5, -1.0], [0.85, 0.35, -1.45], 30)); cl.push('yellow cab tyre: moulded sidewall lettering (generic, no brand), kerb scuffs, road dust');
      cs.push(await view([0.7, 0.55, -3.6], [0.1, 0.4, -2.5], 38)); cl.push('cab bumper: chrome water spots, road film low down, pitting on old plating');
      await place('bancroft_cab', 3, 0.55, true);
      cs.push(await view([0.3, 1.75, -2.6], [0.0, 1.05, -0.9], 40)); cl.push('windscreen: two wiped arcs from the parked wiper pivots, grime crescents, dirty belt edge');
      cs.push(await view([3.2, 1.0, 0.0], [0, 0.6, 0.0], 50)); cl.push('cab side: livery, shut lines, chrome side moulding, dusty whitewall-free tyres');
      await place('bancroft_cab', 3, 0.45, false);
      cs.push(await view([6, 2.2, -6], [0, 0.6, 0], 30, 0)); cl.push('LOD0 (15k tris) at the swap distance');
      cs.push(await view([6, 2.2, -6], [0, 0.6, 0], 30, 1)); cl.push('LOD1 (1.5k body + wheels): same livery, side moulding, round lamps (was: no decals, square lamps)');
      await sheet(page, cs, 2, 800, 500, 'streetcars_closeup.jpg', cl);
    }

    // ------------------------------------------------------------------ street cars 2: clearcoat + reflections (A/B), grille, lamps, wear, brake dust
    if (only.has('streetcars2')) {
      await open(page, 'mode=turntable&quality=high');
      const cs: Buffer[] = [], cl: string[] = [];
      const place = (model: string, clean: boolean, dirt: number, night = 0) => page.evaluate(async ([model, clean, dirt, night]) => {
        const V = window.__VEH; V.setHeroRing(false); V.setNight(night);
        let mv = 3; if (clean) for (let n = 0; n < 400; n++) { const vv = V.variantOf(model, n); if (vv.wear.age < 0.35 && vv.wear.rust < 0.15 && !vv.wear.mismatch) { mv = n; break; } }
        V.setModel(model, mv, { x: 0, z: 30, yaw: 0.5 }); V.player.setLights({ head: night > 0.3 }); V.simulate(0.5); V.setHeroRing(true); await V.heroReady(); V.player.mats.u.dirt.value = dirt; V.simulate(0.3);
      }, [model, clean, dirt, night] as [string, boolean, number, number]);
      const view = async (c: number[], t: number[], fov: number, env = true) => {
        await page.evaluate(([c, t, fov, env]: [number[], number[], number, boolean]) => {
          const V = window.__VEH; V.vehicleEnv(env); const o = V.player.object, g = V.player.asset.lod0, zc = (g.minZ + g.maxZ) / 2; o.updateMatrixWorld();
          const C = o.localToWorld(new o.position.constructor(c[0], c[1], c[2] + zc)), T = o.localToWorld(new o.position.constructor(t[0], t[1], t[2] + zc));
          V.setCamera(C.x, C.y, C.z, T.x, T.y, T.z, fov);
        }, [c, t, fov, env] as [number[], number[], number, boolean]);
        return snap(page);
      };
      const EYE: [number[], number[], number] = [[2.9, 1.65, -2.3], [0.5, 0.75, -0.9], 62];
      const SIDE: [number[], number[], number] = [[3.0, 1.2, 0.3], [0, 0.7, 0], 58];
      await place('bancroft', true, 0.12);
      for (const env of [false, true]) { cs.push(await view(...EYE, env)); cl.push(`clean sedan, eye level 2 m, day: vehicle reflection env ${env ? 'ON (clearcoat reflects the street canyon)' : 'off (before)'}`); }
      await place('bancroft_cab', true, 0.12);
      for (const env of [false, true]) { cs.push(await view(...SIDE, env)); cl.push(`clean cab, side, day: env ${env ? 'ON: skyline streak along the shoulder, city in the glass' : 'off (before)'}`); }
      await place('bancroft', true, 0.12, 0.55);
      for (const env of [false, true]) { cs.push(await view(...EYE, env)); cl.push(`clean sedan, dusk: env ${env ? 'ON (scaled with the time of day)' : 'off (before)'}`); }
      await place('bancroft_cab', false, 0.5);
      cs.push(await view([0.9, 0.8, -4.2], [0.25, 0.6, -2.6], 34)); cl.push('cab front: recessed egg-crate grille (blades, back plate, deep chrome surround), sealed-beam lamps');
      cs.push(await view([0.95, 0.75, -3.4], [0.7, 0.62, -2.7], 30)); cl.push('sealed beams: rolled bezel, parabolic reflector and bulb under a prismatic glass lens');
      await place('bancroft', false, 0.55);
      cs.push(await view([2.1, 0.5, -1.0], [0.85, 0.35, -1.45], 30)); cl.push('worn sedan: brake dust on the hubcap toward the rim, kerb-scuffed lettered tyre');
      cs.push(await view([1.7, 1.0, 0.1], [0.9, 0.85, 0.35], 34)); cl.push('worn sedan: scratches through the clear, fingernail scuffs at the handle, edges rubbed to primer');
      await sheet(page, cs, 2, 800, 500, 'streetcars_reflections_wear.jpg', cl);
      await page.evaluate(() => { window.__VEH.setNight(0); window.__VEH.vehicleEnv(true); });
    }

    if (only.has('hansom')) {
      await open(page, 'mode=drive&quality=high');
      const cam = async (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 34) => { await page.evaluate(([a, b, c, d, e, f, g]) => window.__VEH.setCamera(a, b, c, d, e, f, g), [x, y, z, lx, ly, lz, fov]); return snap(page); };
      const aspect = await page.evaluate(() => window.__VEH.camera.aspect);
      const camH = (x: number, y: number, z: number, lx: number, ly: number, lz: number, hfov: number) => cam(x, y, z, lx, ly, lz, 2 * Math.atan(Math.tan(hfov * Math.PI / 360) / aspect) * 180 / Math.PI);
      const hs: Buffer[] = [], hl: string[] = [];
      const setup = (input: { speed: number; state: string }, turn = 0, secs = 0.6, livery = 0) => page.evaluate(([input, turn, secs, livery]) => {
        const V = window.__VEH as any; V.setModel('bancroft', 0, { x: -80, z: 160, yaw: 0 }); V.player.setLights({ head: false }); V.clearHorses();
        const e = V.addHorse({ seed: 5, lod: 0, tack: 'carriage' }, { x: 0, z: 30, yaw: Math.PI / 2 }, input); e.turn = turn;
        const c = V.addCarriage(e, { livery }); V.simulate(secs);
        const p = e.h.object.position, k = c.object.position;
        return { hx: p.x, hz: p.z, kx: k.x, kz: k.z, yaw: e.h.object.rotation.y };
      }, [input, turn, secs, livery] as [any, number, number, number]);
      await setup({ speed: 0, state: 'stand' });
      hs.push(await camH(1.3, 1.9, 38.2, 1.3, 1.2, 30, 60)); hl.push('standing at the rank: near side (original park carriage, deep green with primrose wheels)');
      hs.push(await camH(-5.2, 2.1, 35.4, 1.0, 1.25, 30, 56)); hl.push('front three-quarter: driver\'s box, dash, lamps, shafts in the tugs');
      hs.push(await camH(6.6, 2.4, 34.6, 2.3, 1.15, 30, 52)); hl.push('rear three-quarter: calash hood up, tufted seat for two, step');
      hs.push(await camH(0.9, 1.75, 32.9, 0.1, 1.15, 30.2, 56)); hl.push('harness: collar and hames, shaft through the tug, trace, terret, reins to the box');
      hs.push(await camH(1.25, 1.95, 31.8, 2.1, 1.45, 30.4, 50)); hl.push('driver\'s box: cushioned seat, brass rail, leather dash, whip socket, lamp');
      hs.push(await camH(2.9, 0.85, 32.0, 3.72, 0.55, 30.67, 46)); hl.push('rear wheel: 14 dished spokes, iron tyre, hub bands, elliptic springs');
      const w = await setup({ speed: 1.5, state: 'walk' }, 0, 3.0);
      hs.push(await camH(w.hx + 1.6, 1.8, w.hz + 7.6, w.hx + 1.6, 1.15, w.hz, 60)); hl.push('at a walk, 1.5 m/s: wheels roll, traces taut, the body rides its springs');
      const t = await setup({ speed: 3.2, state: 'trot' }, 0.32, 3.0, 1);
      { const mx = (t.hx + t.kx) / 2, mz = (t.hz + t.kz) / 2, f = [-Math.sin(t.yaw), -Math.cos(t.yaw)], r = [-f[1], f[0]]; hs.push(await camH(mx + r[0] * 6.5 + f[0] * 3.2, 3.0, mz + r[1] * 6.5 + f[1] * 3.2, mx, 1.0, mz, 58)); } hl.push('trotting through a turn (black and carmine livery): the front axle turns with the shafts');
      await sheet(page, hs, 2, 640, 400, 'hansom.jpg', hl);
      // vs RDR2: four of the same frames, described against their carriages (their images aren't ours to use)
      const rl = [
        'ours, at the rank (RDR2: the Saint Denis hire carriages and the Valentine buggy at the hitching rail)',
        'ours, front three-quarter (RDR2: walking up to a parked coach to board it)',
        'ours, harness close-up (RDR2: the harness is modelled but rarely seen this close)',
        'ours, at a walk (RDR2: riding alongside a carriage in town)',
      ];
      await sheet(page, [hs[0], hs[1], hs[3], hs[6]], 2, 640, 400, 'hansom_vs_rdr2.jpg', rl);
      // wear, buckles and the runaway: a sedan left across the road; the horse walks into it, spooks and bolts
      const ws: Buffer[] = [], wl: string[] = [];
      await setup({ speed: 0, state: 'stand' });
      ws.push(await camH(2.3, 1.05, 33.0, 3.72, 0.55, 30.67, 52)); wl.push('wear: road mud thick on the felloe and tyre, grime at the hub, dust up the lower panel');
      ws.push(await camH(2.6, 1.15, 32.1, 3.4, 0.95, 30.5, 44)); wl.push('wear: polish swirls and dirt in the varnish, creased leather fender, tarnished brass');
      ws.push(await camH(0.45, 1.3, 32.5, 0.15, 1.0, 30.3, 46)); wl.push('buckles: bellyband to the shaft tug, breeching and hip-strap buckles behind');
      { const tg = await page.evaluate(() => { const V = window.__VEH as any, e = V.horses[0], t = e.h.anchors().tugL; return { x: t.x, y: t.y, z: t.z }; });
        ws.push(await camH(tg.x + 0.12, tg.y - 0.1, tg.z + 0.62, tg.x, tg.y - 0.17, tg.z, 34)); } wl.push('stitching: two rows of waxed thread along each strap edge (fades out past ~6 m)');
      const run = (secs: number) => page.evaluate(([secs]) => {
        const V = window.__VEH as any; V.setModel('bancroft', 0, { x: -9, z: 30, yaw: 0 }); V.player.setLights({ head: false }); V.clearHorses(); V.resetParked();
        V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: true }); // parked, handbrake on
        const e = V.addHorse({ seed: 5, lod: 0, tack: 'carriage' }, { x: 0, z: 30, yaw: Math.PI / 2 }, { speed: 1.5, state: 'walk' });
        V.addCarriage(e, { livery: 2 }); V.simulate(secs);
        const p = e.h.object.position; return { hx: p.x, hz: p.z, yaw: e.h.object.rotation.y, bolt: e.runaway.bolting, state: e.h.gait.v, lock: e.carriage.front.rotation.y };
      }, [secs] as [number]);
      let r = { hx: 0, hz: 0, yaw: 0, bolt: false, state: 0, lock: 0 }, t0 = 0;
      for (let t = 3; t <= 8; t += 0.25) { r = await run(t); if (r.bolt) { t0 = t; break; } }
      if (!t0) throw new Error('hansom runaway: the horse never hit the car');
      r = await run(t0 + 0.3);
      ws.push(await camH(r.hx + 1.5, 2.2, r.hz + 7.5, r.hx - 0.8, 1.0, r.hz, 62)); wl.push(`impact at ${t0.toFixed(2)} s: chest, legs and head are colliders, so it stops dead at the sedan and throws its head up`);
      r = await run(t0 + 1.4);
      ws.push(await camH(r.hx + 5.5, 2.0, r.hz + 6.5, r.hx, 1.1, r.hz, 62)); wl.push(`runaway: spooked, it bolts at ${r.state.toFixed(1)} m/s, veering, the cab swinging behind`);
      { const y = r.yaw, fx = -Math.sin(y), fz = -Math.cos(y); ws.push(await camH(r.hx + fx * 7 + fz * 2.5, 1.6, r.hz + fz * 7 - fx * 2.5, r.hx, 1.2, r.hz, 50)); } wl.push('runaway, from ahead: head up, ears pinned, the cab swinging behind');
      { let mx = r; for (const t of [0.7, 0.9, 1.1]) { const q = await run(t0 + t); if (Math.abs(q.lock) > Math.abs(mx.lock)) mx = q; } r = mx; }
      ws.push(await camH(r.hx + 0.5, 9.5, r.hz + 0.6, r.hx + 0.4 * Math.sin(r.yaw), 0.8, r.hz + 0.4 * Math.cos(r.yaw), 60)); wl.push(`the swerve from above: fifth wheel at ${(Math.abs(r.lock) * 180 / Math.PI).toFixed(0)} deg (lock 37), the dash clear of the quarters`);
      await page.evaluate(() => (window.__VEH as any).setAuto(null));
      await sheet(page, ws, 2, 640, 400, 'hansom_wear_runaway.jpg', wl);
    }

    // ------------------------------------------------------------------ coat up close: fresh, then hot after a bolt; the gallop's hind extension
    if (only.has('horsecoat')) {
      await open(page, 'mode=drive&quality=high');
      const aspect = await page.evaluate(() => window.__VEH.camera.aspect);
      const camH = async (x: number, y: number, z: number, lx: number, ly: number, lz: number, hfov: number) => { await page.evaluate(([a, b, c, d, e, f, g]) => window.__VEH.setCamera(a, b, c, d, e, f, g), [x, y, z, lx, ly, lz, 2 * Math.atan(Math.tan(hfov * Math.PI / 360) / aspect) * 180 / Math.PI]); return snap(page); };
      const put = (sweat: number, input: { speed: number; state: string }, secs: number) => page.evaluate(([sweat, input, secs]) => {
        const V = window.__VEH as any; V.setModel('bancroft', 0, { x: 40, z: 160, yaw: 0 }); V.player.setLights({ head: false }); V.clearHorses();
        const e = V.addHorse({ seed: 5, lod: 0, tack: 'carriage' }, { x: 0, z: 30, yaw: Math.PI / 2 }, input); e.h.sweat = sweat; V.simulate(secs);
        const p = e.h.object.position; return { x: p.x, z: p.z, sweat: e.h.sweat };
      }, [sweat, input, secs] as [number, any, number]);
      const cs: Buffer[] = [], cl: string[] = [];
      let r = await put(0.2, { speed: 0, state: 'stand' }, 0.6);
      cs.push(await camH(-0.35, 1.45, 31.35, -0.65, 1.2, 30.2, 44)); cl.push('fresh (sweat 0.2): hair grain at three scales along the lie of the coat, soft sheen');
      r = await put(1, { speed: 0, state: 'stand' }, 0.6);
      cs.push(await camH(-0.35, 1.45, 31.35, -0.65, 1.2, 30.2, 44)); cl.push('after a bolt (sweat 1): the neck and shoulder dark and wet, lather where the reins and collar rub');
      cs.push(await camH(0.65, 1.15, 31.2, 0.6, 0.95, 30.2, 46)); cl.push('after a bolt: lather at the girth and between the hind legs, wet flanks');
      const runs: { x: number; z: number; sweat: number }[] = [];
      for (const t of [3.0, 3.12, 3.24]) runs.push(await put(0.4, { speed: 9, state: 'bolt' }, t));
      for (const [i, q] of runs.entries()) { cs.push(await camH(q.x - 0.3, 1.0, q.z + 6.2, q.x - 0.3, 0.85, q.z, 50)); cl.push(['gallop, 9 m/s: hind leg reaching under at landing', 'gallop: push-off, the hind leg extended behind (hock ~160 deg)', 'gallop: the swing, hock folded ~95 deg'][i]); }
      r = await put(0.4, { speed: 9, state: 'bolt' }, 3.36);
      cs.push(await camH(r.x - 0.3, 1.0, r.z + 6.2, r.x - 0.3, 0.85, r.z, 50)); cl.push('gallop: suspension');
      r = await put(0.4, { speed: 9, state: 'bolt' }, 3.48);
      cs.push(await camH(r.x - 4.5, 1.3, r.z + 3.5, r.x - 0.3, 0.9, r.z, 48)); cl.push('gallop from ahead: hind legs reaching under, head up');
      void r;
      await sheet(page, cs, 2, 640, 400, 'horse_coat_gallop.jpg', cl);
    }

    // ------------------------------------------------------------------ horse on uneven ground: the hill's 8% road and a 15 cm kerb
    if (only.has('horseground')) {
      await open(page, 'mode=drive&quality=high');
      const aspect = await page.evaluate(() => window.__VEH.camera.aspect);
      const camH = async (x: number, y: number, z: number, lx: number, ly: number, lz: number, hfov: number) => { await page.evaluate(([a, b, c, d, e, f, g]) => window.__VEH.setCamera(a, b, c, d, e, f, g), [x, y, z, lx, ly, lz, 2 * Math.atan(Math.tan(hfov * Math.PI / 360) / aspect) * 180 / Math.PI]); return snap(page); };
      const put = (x: number, z: number, yaw: number, input: { speed: number; state: string }, secs: number) => page.evaluate(([x, z, yaw, input, secs]) => {
        const V = window.__VEH as any; V.setModel('bancroft', 0, { x: 40, z: 160, yaw: 0 }); V.player.setLights({ head: false }); V.clearHorses();
        const e = V.addHorse({ seed: 3, lod: 0, tack: 'halter' }, { x, z, yaw }, input); V.simulate(secs);
        const p = e.h.object.position; return { x: p.x, y: p.y, z: p.z, slope: e.h.gait.slope };
      }, [x, z, yaw, input, secs] as [number, number, number, any, number]);
      const gs: Buffer[] = [], gl: string[] = [];
      let r = await put(-100, 20, 0, { speed: 0, state: 'stand' }, 1.5);
      gs.push(await camH(r.x + 7, r.y + 0.55, r.z - 0.3, r.x, r.y + 0.75, r.z - 0.3, 50)); gl.push(`standing on the hill road, facing uphill (8%): trunk pitched ${(r.slope * 180 / Math.PI).toFixed(1)} deg, all four hooves on the slope`);
      r = await put(-100, 26, 0, { speed: 1.4, state: 'walk' }, 3);
      gs.push(await camH(r.x + 7, r.y + 0.55, r.z - 0.3, r.x, r.y + 0.75, r.z - 0.3, 50)); gl.push('walking uphill: planted hooves on the road surface, the topline follows the grade');
      r = await put(6.05, -20, -Math.PI / 2, { speed: 0, state: 'stand' }, 1.5);
      gs.push(await camH(r.x + 0.2, r.y + 0.45, r.z + 5.6, r.x + 0.2, r.y + 0.7, r.z, 50)); gl.push('standing at the kerb: fore feet up on the 15 cm sidewalk, hind feet in the road');
      r = await put(2.0, -20, -Math.PI / 2, { speed: 1.4, state: 'walk' }, 3.1);
      gs.push(await camH(r.x + 0.2, r.y + 0.45, r.z + 5.6, r.x + 0.2, r.y + 0.7, r.z, 50)); gl.push('stepping up the kerb at a walk: each hoof lifts clear of the edge and lands on top');
      await sheet(page, gs, 2, 640, 400, 'horse_ground.jpg', gl);
    }

    // ------------------------------------------------------------------ horse anatomy close-ups (fast iteration board)
    if (only.has('anatomy')) {
      await open(page, 'mode=drive&quality=high');
      const as: Buffer[] = [], al: string[] = [];
      const cam = async (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 34) => { await page.evaluate(([a, b, c, d, e, f, g]) => window.__VEH.setCamera(a, b, c, d, e, f, g), [x, y, z, lx, ly, lz, fov]); return snap(page); };
      const seed = Number(arg('seed', '3'));
      await page.evaluate((sd) => { const V = window.__VEH; V.setModel('bancroft', 0, { x: -80, z: 160, yaw: 0 }); V.player.setLights({ head: false }); V.clearHorses(); const e = V.addHorse({ seed: sd[0], lod: 0 }, { x: 0, z: 30, yaw: Math.PI / 2 }); V.simulate(0.5); let i = 0; e.h.object.traverse((c: any) => { if (c.isMesh) { if (i === sd[1]) c.visible = false; i++; } }); }, [seed, Number(arg('hide', '-1'))]);
      as.push(await cam(0.3, 1.3, 35.2, 0, 1.05, 30)); al.push('side');
      as.push(await cam(-3.6, 1.6, 33.4, 0, 1.05, 30)); al.push('front three-quarter');
      as.push(await cam(3.8, 1.7, 33.2, 0, 1.0, 30)); al.push('rear three-quarter');
      as.push(await cam(-1.45, 1.72, 31.25, -1.45, 1.62, 30, 34)); al.push('head, side');
      as.push(await cam(-2.55, 1.85, 31.0, -1.35, 1.62, 30, 32)); al.push('head, front three-quarter');
      as.push(await cam(-2.9, 1.75, 30.05, -1.3, 1.62, 30, 30)); al.push('head, front');
      as.push(await cam(-0.6, 0.65, 31.7, -0.45, 0.55, 30, 40)); al.push('forelegs: knee, cannon, fetlock');
      as.push(await cam(1.1, 0.8, 31.8, 0.6, 0.7, 30, 40)); al.push('hind legs: gaskin, hock');
      as.push(await cam(-1.0, 2.1, 28.4, -0.75, 1.65, 30, 40)); al.push('off side: mane over the crest');
      as.push(await cam(2.6, 1.3, 30.6, 0.9, 1.0, 30, 38)); al.push('tail from behind');
      await sheet(page, as, 2, 640, 400, 'horse_anatomy.jpg', al);
      // RDR2-style close-up framings (their images aren't ours to use: the framing is described in the docs)
      const rs: Buffer[] = [], rl: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.clearHorses(); V.addHorse({ ...V.DUCHESS, seed: 1974, lod: 0 }, { x: 0, z: 30, yaw: Math.PI / 2 }); V.simulate(0.5); });
      // the page is portrait and the sheet keeps a centered 640x400 crop: give these cells a true horizontal fov
      const aspect = await page.evaluate(() => window.__VEH.camera.aspect);
      const camH = (x: number, y: number, z: number, lx: number, ly: number, lz: number, hfov: number) => cam(x, y, z, lx, ly, lz, 2 * Math.atan(Math.tan(hfov * Math.PI / 360) / aspect) * 180 / Math.PI);
      rs.push(await camH(-3.0, 1.75, 31.7, -1.4, 1.55, 30, 42)); rl.push('ours (Duchess): head three-quarter at ~2.3 m, eye level (RDR2: the stable/brushing close-up)');
      rs.push(await camH(-1.35, 1.65, 32.1, -1.35, 1.55, 30, 40)); rl.push('ours: head side at ~2 m (RDR2: the mount/inspect camera)');
      rs.push(await camH(-2.6, 1.6, 33.6, -0.5, 1.2, 30, 50)); rl.push('ours: leading by the halter, ~4 m off the shoulder (RDR2: leading a horse on foot)');
      rs.push(await camH(3.4, 1.7, 33.4, 0.2, 1.1, 30, 50)); rl.push('ours: quarters and tail at ~4.5 m (RDR2: walking past a hitched horse)');
      rs.push(await camH(-0.5, 1.25, 34.2, -0.5, 1.05, 30, 52)); rl.push('ours: Duchess side on at ~4 m (the Standardbred side-view check)');
      await page.evaluate(() => { const V = window.__VEH; V.clearHorses(); V.addHorse({ seed: 3, lod: 0 }, { x: 0, z: 30, yaw: Math.PI / 2 }); V.simulate(0.5); });
      rs.push(await camH(-0.5, 1.25, 34.2, -0.5, 1.05, 30, 52)); rl.push('ours: a full-maned working horse, same camera');
      await sheet(page, rs, 2, 640, 400, 'horse_vs_rdr2.jpg', rl);
    }

    if (only.has('horse')) {
      await open(page, 'mode=drive&quality=high');
      const hs: Buffer[] = [], hl: string[] = [];
      const cam = async (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 34) => { await page.evaluate(([a, b, c, d, e, f, g]) => window.__VEH.setCamera(a, b, c, d, e, f, g), [x, y, z, lx, ly, lz, fov]); return snap(page); };
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 0, { x: -80, z: 160, yaw: 0 }); V.player.setLights({ head: false }); V.clearHorses(); V.addHorse({ seed: 3, lod: 0 }, { x: 0, z: 30, yaw: Math.PI / 2 }); V.simulate(0.5); });
      hs.push(await cam(0.3, 1.3, 35.2, 0, 1.05, 30)); hl.push('light build, halter-less, stand (side)');
      hs.push(await cam(-3.6, 1.6, 33.4, 0, 1.05, 30)); hl.push('front three-quarter');
      hs.push(await cam(3.8, 1.7, 33.2, 0, 1.0, 30)); hl.push('rear three-quarter');
      hs.push(await cam(-2.2, 1.85, 30.9, -1.2, 1.6, 30, 30)); hl.push('head close-up');
      await sheet(page, hs, 2, 640, 400, 'horse_body.jpg', hl);
      // tack
      const ts: Buffer[] = [], tl: string[] = [];
      for (const [tack, seed, label] of [['police', 4, 'police: saddle on a navy pad, breastplate, irons, rolled raincoat, reins to the pommel'], ['carriage', 6, 'carriage (draft build): collar and brass hames, harness saddle, breeching, blinkers, plume, traces, lines'], ['halter', 9, 'loose horse in a headcollar']] as const) {
        await page.evaluate(([t, sd]) => { const V = window.__VEH; V.clearHorses(); V.addHorse({ seed: sd, tack: t, lod: 0 }, { x: 0, z: 30, yaw: Math.PI / 2 }); V.simulate(0.3); }, [tack, seed] as [string, number]);
        ts.push(await cam(-3.2, 1.7, 33.6, 0, 1.15, 30)); tl.push(label);
        if (tack !== 'halter') { ts.push(await cam(2.6, 2.3, 32.6, 0, 1.3, 30)); tl.push(tack + ': from behind the near side'); }
      }
      await sheet(page, ts, 2, 640, 400, 'horse_tack.jpg', tl);
      // gaits and states, side on, mid-stride
      const gs: Buffer[] = [], gl: string[] = [];
      for (const [state, speed, label] of [['stand', 0, 'stand: a hind leg cocked'], ['graze', 0, 'graze: neck down, a foreleg forward'], ['walk', 1.4, 'walk 1.4 m/s (4-beat)'], ['trot', 3.2, 'trot 3.2 m/s (diagonal pairs)'], ['bolt', 5.6, 'bolt at 5.6 m/s: canter'], ['bolt', 8, 'bolt at 8 m/s: gallop, head up, ears pinned, tail up'], ['eat', 0, 'eat: sugar from a hand at 1.05 m'], ['led', 1.3, 'led: head low and turned']] as const) {
        const r = await page.evaluate(([st, sp]) => { const V = window.__VEH; V.clearHorses(); const e = V.addHorse({ seed: 2, lod: 0, tack: 'halter' }, { x: 0, z: 30, yaw: Math.PI / 2 }, { speed: sp, state: st }); V.simulate(st === 'stand' ? 8 : 3.2); const p = e.h.object.position; return { x: p.x, z: p.z }; }, [state, speed] as [string, number]);
        gs.push(await cam(r.x - 0.6, 1.25, r.z + 5.6, r.x - 0.6, 0.95, r.z, 36)); gl.push(label);
      }
      await sheet(page, gs, 2, 640, 400, 'horse_gaits.jpg', gl);
      // coats
      const cs: Buffer[] = [], cl: string[] = [];
      await page.evaluate(() => { const V = window.__VEH; V.clearHorses(); for (let i = 0; i < 6; i++) V.addHorse({ seed: 20 + i * 3, lod: 1 }, { x: -7.5 + i * 3, z: 30, yaw: Math.PI / 2 + 0.25 }); V.simulate(0.3); });
      cs.push(await cam(0, 2.2, 39, 0, 1.0, 30, 48)); cl.push('coats by seed: ' + (await page.evaluate(() => window.__VEH.horses.map((e: any) => e.h.coat.id + (e.h.coat.face !== 'none' ? ' ' + e.h.coat.face : '')).join(', '))));
      await sheet(page, cs, 1, 1280, 520, 'horse_coats.jpg', cl);
      // LOD tiers and cost
      const lods = await page.evaluate(() => { const V = window.__VEH; V.clearHorses(); const out: any[] = []; for (const l of [0, 1, 2, 3]) { const t0 = performance.now(); const e = V.addHorse({ seed: 100 + l, lod: l, build: 'light' }, { x: -4.5 + l * 3, z: 30, yaw: Math.PI / 2 }); const ms = performance.now() - t0; let tris = 0; e.h.object.traverse((c: any) => { if (c.isMesh && c.visible && c.parent.visible) tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; }); out.push({ lod: l, tris: Math.round(tris), buildMs: +ms.toFixed(0) }); } const t0 = performance.now(); for (let i = 0; i < 120; i++) V.simulate(1 / 120); return { lods: out, updateMsPerFrame4: +((performance.now() - t0) / 120).toFixed(3) }; });
      report.horse = lods;
      const ls: Buffer[] = [];
      ls.push(await cam(0, 1.6, 37, 0, 0.95, 30, 44));
      await sheet(page, ls, 1, 1280, 480, 'horse_lods.jpg', ['LOD 0-3 (left to right): ' + lods.lods.map((x: any) => x.tris + ' tris').join(' / ')]);
      // Duchess (narrative: side.garden_runaway): show mare, plaits, red show halter, snapped lead
      const ds: Buffer[] = [], dl: string[] = [];
      for (const [state, speed, label, extra] of [['stand', 0, 'Duchess: chestnut show mare, blaze, near-hind sock, plaits, red show halter, snapped lead', 0], ['look', 0, 'look: stands and looks back over her shoulder', 1], ['soothe', 0, 'soothed: head low, ears forward', 0], ['eat', 0, 'noses at a planter (muzzle at 0.7 m)', 0.7], ['trot', 3.4, 'trot (herded / bolting)', 0], ['led', 1.3, 'led at a walk on a short lead', 0]] as const) {
        const r = await page.evaluate(([st, sp, ex]) => { const V = window.__VEH; V.clearHorses(); const e = V.addHorse({ ...V.DUCHESS, seed: 1974, lod: 0 }, { x: 60, z: 20, yaw: Math.PI / 2 }, { speed: sp, state: st, look: st === 'look' ? 1 : 0, handY: st === 'eat' ? ex : undefined }); if (st === 'led') { V.simulate(1.0); const p = e.h.object.position; e.h.leadTo = new p.constructor(p.x - 2.6, 1.0, p.z - 0.35); } V.simulate(st === 'trot' || st === 'led' ? 2.2 : 3); const p = e.h.object.position; if (st === 'led') e.h.leadTo = new p.constructor(p.x - 2.4, 1.0, p.z - 0.35); V.simulate(1 / 60); return { x: p.x, z: p.z }; }, [state, speed, extra] as [string, number, number]);
        const close = state === 'stand' || state === 'soothe';
        ds.push(await cam(r.x - (close ? 2.6 : 0.6), close ? 1.75 : 1.4, r.z + (close ? 3.2 : 5.4), r.x - (close ? 0.9 : 0.6), close ? 1.35 : 1.0, r.z, close ? 34 : 36)); dl.push(label);
      }
      await sheet(page, ds, 2, 640, 400, 'horse_duchess.jpg', dl);
      // the sim's views (species 'horse'): HorseViews builds meshes in the worker and shows each horse once ready
      await page.evaluate(() => { const V = window.__VEH; V.clearHorses(); V.horseViewList.push(
        { id: 900000, species: 'horse', x: -3, y: 0, z: 26, yaw: 0.6, speed: 0, state: 'graze', variant: 0 },
        { id: 900001, species: 'horse', x: 2, y: 0, z: 27, yaw: -0.4, speed: 3.2, state: 'trot', variant: 1 },
        { id: 900002, species: 'pigeon', x: 0, y: 0, z: 25, yaw: 0, speed: 0, state: 'peck', variant: 0 }); V.simulate(0.1); });
      for (let i = 0; i < 40 && !(await page.evaluate(() => [...window.__VEH.horseViews.horses.values()].every((e: any) => e.h.ready))); i++) { await page.waitForTimeout(250); await page.evaluate(() => window.__VEH.simulate(1 / 60)); }
      const vs = await page.evaluate(() => { const V = window.__VEH; V.simulate(1.0); return [...V.horseViews.horses.values()].map((e: any) => ({ ready: e.h.ready, lod: e.h.currentLod, coat: e.h.coat.id })); });
      report.horseViews = vs;
      const vv: Buffer[] = [await cam(0, 2.4, 36, 0, 0.9, 26, 46)];
      await page.evaluate(() => { window.__VEH.horseViewList.length = 0; window.__VEH.simulate(1 / 60); });
      await sheet(page, vv, 1, 1280, 480, 'horse_views.jpg', ['sim views via HorseViews (worker-built meshes): ' + vs.map((x: any) => `${x.coat} LOD${x.lod}`).join(', ')]);
    }

    // ------------------------------------------------------------------ systems: bullets, heat, theft, respray, plates + measurements
    if (only.has('systems')) {
      await open(page, 'mode=drive&quality=high');
      const frames: Buffer[] = [], labels: string[] = [];
      const shot = async (label: string, rel: [number, number, number], lookY = 0.4, fov = 40) => { await camRel(page, rel, fov, lookY); frames.push(await snap(page)); labels.push(label); };
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft', 6, { x: -20, z: 40, yaw: 0 }); V.player.setLights({ head: false }); V.simulate(0.5);
        const g = V.player.asset.lod0, w = V.player.physics.wheels.find((x: any) => x.front && x.side < 0);
        for (let i = 0; i < 7; i++) V.shoot({ x: -1.0, y: 0.45 + (i % 3) * 0.12, z: -0.6 + i * 0.25 }); // door panel holes
        V.shoot({ x: -0.75, y: 1.15, z: 0.4 }); V.shoot({ x: -0.75, y: 1.1, z: 0.5 }); // left glass: crack then shatter
        V.shoot({ x: w.hp.x - 0.1, y: w.hp.y - w.len, z: w.hp.z }); // front-left tyre
        V.shoot({ x: 0, y: 1.15, z: g.minZ + 2.4 }); // windshield crack
        V.simulate(1); });
      await shot('bullets: door holes, shattered side glass, cracked windshield, flat front tyre', [-5.2, 1.4, -2.5]);
      await page.evaluate(() => { const V = window.__VEH; const g = V.player.asset.lod0; V.shoot({ x: 0, y: 0.55, z: g.minZ + 0.25 }); V.shoot({ x: 0.2, y: 0.6, z: g.minZ + 0.25 }); V.player.engine.temp = 121; V.player.engine.overheating = true; V.simulate(2.5); });
      await shot(`radiator holed: overheating, steam (${await page.evaluate(() => window.__VEH.player.engine.temp.toFixed(0))} °C)`, [3.5, 1.8, -6.5], 0.5);
      await page.evaluate(() => { const V = window.__VEH; V.setModel('fareway', 8, { x: -20, z: 40, yaw: 0 }); V.player.security.keysIn = false; V.player.lock(); V.simulate(0.3); V.player.breakWindow('left'); V.player.hotwire(); V.simulate(0.5); });
      await shot('theft: window smashed (loud), hot-wired', [-4.5, 1.5, -1.5]);
      await page.evaluate(() => { const V = window.__VEH; V.player.respray(0x1f2a40); V.player.setPlate('KFZ 219'); V.simulate(0.2); });
      await shot('chop shop: respray + new plates (description and plate history stay with gameplay)', [3.5, 1.2, 6.5], 0.3);
      await page.evaluate(() => { const V = window.__VEH; V.setModel('bancroft_patrol', 1, { x: -20, z: 40, yaw: 0 }); V.player.setLights({ beacon: true, head: true }); V.simulate(0.2); });
      await shot('police package: beacon, spotlight, HD suspension', [4.5, 1.6, -6], 0.4);
      await sheet(page, frames, 3, 640, 360, 'systems.jpg', labels);
      report.systems = await page.evaluate(() => {
        const V = window.__VEH, DT = 1 / 60, o: any = {};
        const run = (id: string, v: number) => { V.setModel(id, v, { x: -300, z: 1500, yaw: 0 }); V.player.failureRate = 0; V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.5); V.setAuto({ throttle: 1, brake: 0, steer: 0, handbrake: false }); let t = 0, t60 = 0, top = 0; while (t < 40) { V.simulate(DT); t += DT; if (!t60 && V.player.speed > 26.82) t60 = t; top = Math.max(top, V.player.speed); } return { variant: v, trim: V.player.trim, mileage: Math.round(V.player.mileage), t0_60s: +t60.toFixed(1), topMph: +(top * 2.237).toFixed(0) }; };
        o.police = [0, 1, 2].map((v) => run('bancroft_patrol', v));
        o.civilian = [0, 1, 2, 3, 4, 5].map((v) => run('bancroft', v));
        const stop = (wet: number, mins: number, radial: boolean) => { V.setModel('bancroft', 1, { x: -300, z: 1500, yaw: 0 }); if (radial) V.player.install('radialTyres'); V.player.setWetness(wet, mins); V.simulate(0.3); V.player.body.setLinvel({ x: 0, y: 0, z: -17.9 }, true); V.simulate(DT); const z0 = V.player.object.position.z; V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false }); let k = 0; while (k < 900 && Math.abs(V.player.speed) > 0.2) { V.simulate(DT); k++; } V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); return +(Math.abs(V.player.object.position.z - z0) * 3.281).toFixed(0); };
        o.brake40to0_ft = { dry: stop(0, 999, false), wetFirstMinutes: stop(1, 1, false), wetLater: stop(1, 30, false), wetRadials: stop(1, 30, true) };
        V.setModel('bancroft', 2, { x: -300, z: 1500, yaw: 0 }); V.player.condition.alignment = 0; V.simulate(0.5);
        const w = V.player.physics.wheels.find((x: any) => x.front && x.side > 0); V.shoot({ x: w.hp.x + 0.12, y: w.hp.y - w.len, z: w.hp.z });
        V.player.body.setLinvel({ x: 0, y: 0, z: -17.9 }, true); V.setAuto({ throttle: 0.35, brake: 0, steer: 0, handbrake: false }); const x0 = V.player.object.position.x; V.simulate(3); o.flatFrontRightDrift3s_m = +(V.player.object.position.x - x0).toFixed(2);
        V.setModel('tiverton', 4, { x: -300, z: 1500, yaw: 0 }); const A = V.player; V.simulate(0.5); A.applyDamage('left', 0.4, 'x'); V.shoot(); V.shoot(); A.install('hdSuspension'); A.respray(0x2c3a5a); A.setPlate('NIK 974'); A.trunkAdd({ id: 'briefcase', qty: 1, meta: { cash: 5000 } }); V.simulate(2);
        const s1 = A.serialize(), json = JSON.stringify(s1); const R = V.factory.restore(V.world, V.scene, JSON.parse(json)); const s2 = R.serialize();
        const diff: string[] = []; const cmp = (a: any, b: any, p: string) => { if (typeof a === 'number' && typeof b === 'number') { if (Math.abs(a - b) > 1e-4) diff.push(p); } else if (a && typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b || {})])) cmp(a[k], b?.[k], p + '.' + k); } else if (a !== b) diff.push(p); };
        cmp(s1, s2, 'save'); o.saveRoundTrip = { diffs: diff, bytes: json.length, physicsIdentical: JSON.stringify(R.physics.p) === JSON.stringify(A.physics.p) }; R.dispose();
        return o;
      });
      console.log('systems', JSON.stringify(report.systems));
    }

    // ------------------------------------------------------------------ two-wheelers
    if (only.has('bikes')) {
      await open(page, 'mode=drive&quality=high');
      const frames: Buffer[] = [], labels: string[] = [];
      const bikes: string[] = ['calder650', 'calder_patrol', 'wexford_roadster', 'wexford_carrier'];
      for (const id of bikes) for (const rel of [[2.4, 1.3, -2.8], [3.4, 1.0, 0], [-2.4, 1.6, 2.8]] as [number, number, number][]) {
        const d = await page.evaluate(([id, rel]: [string, number[]]) => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false }); for (const b of V.bikes.splice(0)) b.dispose(); const bk = V.rideBike(id, { x: 0, z: 30, yaw: 0 }, 1); V.simulate(0.6); const o = bk.object.position; V.setCamera(o.x + rel[0], rel[1], o.z + rel[2], o.x, 0.6, o.z, 40); return [V.capture(), bk.spec.displayName]; }, [id, rel] as [string, number[]]);
        frames.push(Buffer.from(d[0].split(',')[1], 'base64')); labels.push(d[1]);
      }
      const lean = await page.evaluate(() => { const V = window.__VEH; for (const b of V.bikes.splice(0)) b.dispose(); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); const bk = V.rideBike('calder650', { x: -300, z: 1500, yaw: 0 }, 2); V.simulate(0.3); bk.body.setLinvel({ x: 0, y: 0, z: -15 }, true); V.setAuto({ throttle: 0.4, brake: 0, steer: 0.45, handbrake: false }); V.simulate(1.2); const o = bk.object.position, f = new o.constructor(0, 0, -1).applyQuaternion(bk.object.quaternion); V.setCamera(o.x + f.x * 4.5, 1.0, o.z + f.z * 4.5, o.x, 0.7, o.z, 40); return [V.capture(), (bk.lean * 57.3).toFixed(0)]; });
      frames.push(Buffer.from(lean[0].split(',')[1], 'base64')); labels.push(`leaning ${lean[1]}° at 34 mph`);
      const crash = await page.evaluate(() => { const V = window.__VEH; V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); const bk = V.rideBike('calder650', { x: 40, z: 30, yaw: -Math.PI / 2 }, 3); let ev: any = null; bk.on('crash', (e: any) => (ev = e)); V.simulate(0.3); bk.body.setLinvel({ x: 12, y: 0, z: 0 }, true); V.simulate(2.5); const o = bk.object.position; V.setCamera(o.x - 4, 1.6, o.z - 3, o.x, 0.4, o.z, 45); return [V.capture(), ev ? `${ev.cause}, rider thrown at ${(ev.speed * 2.237).toFixed(0)} mph` : 'no crash']; });
      frames.push(Buffer.from(crash[0].split(',')[1], 'base64')); labels.push(`wall crash: ${crash[1]}`);
      await sheet(page, frames, 3, 480, 300, 'bikes.jpg', labels);
      report.bikes = await page.evaluate(() => {
        const V = window.__VEH, DT = 1 / 60, o: any = {};
        for (const id of ['calder650', 'calder_patrol', 'wexford_roadster', 'wexford_carrier']) {
          for (const b of V.bikes.splice(0)) b.dispose(); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false });
          const bk = V.rideBike(id, { x: -300, z: 1500, yaw: 0 }); V.simulate(0.5); V.setAuto({ throttle: 1, brake: 0, steer: 0, handbrake: false });
          let t = 0, t30 = 0, top = 0; while (t < 25) { V.simulate(DT); t += DT; if (!t30 && bk.speed > 13.41) t30 = t; top = Math.max(top, bk.speed); }
          const t1 = performance.now(); for (let k = 0; k < 600; k++) bk.update(DT);
          o[id] = { t0_30s: t30 ? +t30.toFixed(1) : null, topMph: +(top * 2.237).toFixed(0), updateMs: +((performance.now() - t1) / 600).toFixed(3) };
        }
        return o;
      });
      console.log('bikes', JSON.stringify(report.bikes));
    }

    // ------------------------------------------------------------------ subway
    if (only.has('subway')) {
      await open(page, 'mode=subway&quality=high');
      const frames: Buffer[] = [], labels: string[] = [];
      const cap = async (label: string, fn: () => string) => { frames.push(Buffer.from((await page.evaluate(fn)).split(',')[1], 'base64')); labels.push(label); };
      await cap('three-quarter, doors closed', () => { const V = window.__VEH; V.trainSim.t = 0; V.simulate(0.2); const c = V.train.cars[0].group.position; V.setCamera(c.x + 12, 2.2, c.z - 14, c.x - 4, 2, c.z, 45); return V.capture(); });
      await cap('side: whole-car pieces, throw-ups, tags', () => { const V = window.__VEH; const c = V.train.cars[1].group.position; V.setCamera(c.x, 1.8, c.z - 13, c.x, 2, c.z, 50); return V.capture(); });
      await cap('dwell: doors open (graffiti slides with the leaves)', () => { const V = window.__VEH; V.trainSim.t = 0; V.simulate(4); const c = V.train.cars[0].group.position; V.setCamera(c.x - 1, 1.9, c.z - 5, c.x - 1, 2, c.z, 55); return V.capture(); });
      await cap('interior: benches, poles, straps, fluorescents, car cards', () => { const V = window.__VEH; const g = V.train.cars[1].group; const a = g.localToWorld(new g.position.constructor(0.3, 2.3, -7.2)), t = g.localToWorld(new g.position.constructor(0, 1.9, 6)); V.setCamera(a.x, a.y, a.z, t.x, t.y, t.z, 62); return V.capture(); });
      await cap('cab end', () => { const V = window.__VEH; const g = V.train.cars[0].group; const a = g.localToWorld(new g.position.constructor(2.5, 2.2, -14)), t = g.localToWorld(new g.position.constructor(0, 2, -7)); V.setCamera(a.x, a.y, a.z, t.x, t.y, t.z, 45); return V.capture(); });
      await cap('running', () => { const V = window.__VEH; V.trainSim.t = 20; V.simulate(6); const c = V.train.cars[2].group.position; V.setCamera(c.x + 8, 1.6, c.z - 10, c.x - 5, 2, c.z, 50); return V.capture(); });
      await sheet(page, frames, 3, 640, 360, 'subway.jpg', labels);
      report.subway = await page.evaluate(() => { const V = window.__VEH; const t0 = performance.now(); for (let i = 0; i < 300; i++) V.train.update(); return { cars: V.train.cars.length, updateMs: +((performance.now() - t0) / 300).toFixed(3) }; });
      console.log('subway', JSON.stringify(report.subway));
    }

    // ------------------------------------------------------------------ traffic renderer
    if (only.has('traffic')) {
      const res: Record<string, unknown> = {};
      for (const [q, n] of [['high', 150], ['low', 40]] as const) {
        await open(page, `mode=traffic&quality=${q}&n=${n}`);
        const r = await page.evaluate(() => {
          const V = window.__VEH; const t: number[] = [];
          for (let k = 0; k < 120; k++) { V.moveTraffic(1 / 60); t.push(V.trafficMs()); }
          t.sort((a, b) => a - b);
          V.setCamera(-40, 30, 30, 0, 0, -60, 50);
          return { instances: V.scene.getObjectByName('vehicle-traffic').children.reduce((s: number, m: any) => s + (m.visible && m.name === 'traffic-paint' ? m.count : 0), 0), setInstancesMsAvg: t.reduce((a, b) => a + b, 0) / t.length, setInstancesMsP95: t[Math.floor(t.length * 0.95)] };
        });
        await page.waitForTimeout(500);
        const draw = await page.evaluate(() => { window.__VEH.renderOnce(); const i = window.__VEH.renderer.info.render; return { drawCalls: i.drawCalls, triangles: i.triangles }; });
        res[`${q}_${n}`] = { ...r, ...draw };
        if (q === 'high') { const img = await snap(page); await sheet(page, [img], 1, 800, 450, 'traffic_150.jpg'); }
      }
      report.traffic = res;
      console.log('traffic', res);
    }

    // ------------------------------------------------------------------ driving metrics + physics cost
    if (only.has('metrics')) {
      await open(page, 'mode=drive&quality=low');
      const ids = models.map((m) => m.id);
      report.driving = await page.evaluate((ids: string[]) => {
        const V = window.__VEH, DT = 1 / 60, out: Record<string, any> = {};
        const eul = () => { const e = new V.player.object.rotation.constructor().setFromQuaternion(V.player.object.quaternion, 'YXZ'); return { pitch: e.x * 57.3, roll: e.z * 57.3 }; };
        const fresh = (yaw = 0) => { V.setModel(id, 0, { x: -200, z: 1500, yaw }); V.setAuto({ throttle: 0, brake: 0, steer: 0, handbrake: false }); V.simulate(0.8); };
        let id = '';
        for (id of ids) {
          const r: any = {};
          fresh();
          V.setAuto({ throttle: 1, brake: 0, steer: 0, handbrake: false });
          let t = 0, t30 = 0, squat = 0, top = 0;
          while (t < 45) { V.simulate(DT); t += DT; if (!t30 && V.player.speed > 13.41) t30 = t; if (!r.t0_60s && V.player.speed > 26.82) r.t0_60s = +t.toFixed(1); squat = Math.max(squat, eul().pitch); top = Math.max(top, V.player.speed); }
          r.t0_30s = +t30.toFixed(1); r.topMph = +(top * 2.237).toFixed(0); r.squatDeg = +squat.toFixed(1);
          fresh(); V.player.body.setLinvel({ x: 0, y: 0, z: -26.82 }, true); V.simulate(DT);
          const z0 = V.player.object.position.z; let dive = 0, lock = 0; t = 0;
          V.player.on('skid', (e: any) => { if (e.wheels.some((w: any) => w.locked)) lock++; });
          V.setAuto({ throttle: 0, brake: 1, steer: 0, handbrake: false });
          while (t < 15 && V.player.speed > 0.2) { V.simulate(DT); t += DT; dive = Math.min(dive, eul().pitch); }
          r.brake60to0_ft = +(Math.abs(V.player.object.position.z - z0) * 3.281).toFixed(0); r.diveDeg = +(-dive).toFixed(1); r.lockedFrames = lock;
          fresh(); V.player.body.setLinvel({ x: 0, y: 0, z: -13.41 }, true); V.simulate(DT);
          V.setAuto({ throttle: 0.35, brake: 0, steer: 0.6, handbrake: false });
          let roll = 0, lat = 0;
          for (let k = 0; k < 240; k++) { V.simulate(DT); roll = Math.max(roll, Math.abs(eul().roll)); lat = Math.max(lat, Math.abs(V.player.body.angvel().y * V.player.speed) / 9.81); }
          r.rollDeg = +roll.toFixed(1); r.maxLatG = +lat.toFixed(2);
          // cost: player update alone, and update + world.step
          const t1 = performance.now(); for (let k = 0; k < 600; k++) V.player.update(DT); r.updateMs = +((performance.now() - t1) / 600).toFixed(3);
          const t2 = performance.now(); for (let k = 0; k < 600; k++) { V.player.update(DT); V.world.step(); } r.updatePlusWorldStepMs = +((performance.now() - t2) / 600).toFixed(3);
          out[id] = r;
        }
        return out;
      }, ids);
      console.log('metrics', report.driving);
    }
  } finally {
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    await browser.close();
    server.kill();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
