#!/usr/bin/env node
/**
 * FIRST-HOUR PLAYTHROUGH BOT (oversight 2026-12-03, after the user's playtest found floating heads, no prompts, horns).
 * Plays the real built game the way a player does: title → New game → hold Enter through scenes → M1 → M3, with real
 * keyboard input (W/Shift/F/E/Space/1-4/Enter, CDP-trusted) and mouse look. Reads the game only the way a player reads
 * the screen: the objective's target and the minimap's pencilled route (T.ui.model.route), the prompt, the HUD.
 *
 *   node tools/gameplay/firstHourBot.cjs <built checkout (dist/)> <out dir> [webgl|webgpu] [minutes cap = 45] [quality: low|medium|high]
 *
 * Mouse look: Chromium's CDP mouse events carry no movementX under pointer lock, so look deltas are dispatched as
 * `mousemove` events with movementX on the locked element: the engine's own Input handler takes them exactly as a mouse.
 * Every other input is a real CDP key/mouse event.
 *
 * At every objective (and on a stall): a screenshot plus checks:
 *   player   the lead's body is drawn, full height (Box3 >= 1.5 m), head and feet inside the frame
 *   peds     every rendered character within 40 m in view is full height (>= 1.3 m) and on the ground (feet < 0.4 m up)
 *   prompt   when gameplay offers a context action, the prompt (.u-ctx) is on screen with a key glyph
 *   caption  a visible caption (.u-sub) is >= 16 px at 720p
 *   frame    p50 / p95 frame ms since the last step (FrameStats)
 *   black    the 3D view isn't black (mean luminance of the screenshot > 12)
 *   errors   console errors / page errors since the last step
 * Output: <out>/steps.json, <out>/steps.md (the table), <out>/contact.png (the contact sheet), <out>/NN_*.jpg.
 * Each failure carries the owning stream (engine, ui, gameplay, sim, characters, narrative, vehicles, interiors).
 * A stuck objective (no progress within its time box) is a FAIL; the bot then teleports past it so the rest of the
 * hour still gets checked, and says so in the notes ("skipped by teleport").
 */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const [W, OUT, BACKEND = 'webgl', CAP_MIN = '45', QUALITY = ''] = process.argv.slice(2);
// BOT_SEED: one seed for the run (sim spawns, gameplay Rng, economy) once main.ts reads ?seed; quoted in every report
const SEED = Number(process.env.BOT_SEED ?? 1974) >>> 0;
// oversight 2026-12-17: the live New Game freeze (P0) slipped past the bots because they started at quality=low, dpr=0.5.
// A first-hour run now starts as a player does (no quality or dpr override; tools/tests/newgame.ts's criteria);
// BOT_PLAYER_START=0 keeps the old start. Scenario runs (drive, descent, m1fail) keep their overrides.
const PLAYER_START = process.env.BOT_PLAYER_START ? process.env.BOT_PLAYER_START === '1' : !process.env.BOT_SCENARIO;
const NG_BUDGET_S = Number(process.env.NG_BUDGET_S ?? 330);
const QS = (extra = '') => { const q = [BACKEND === 'webgl' ? 'webgl=1' : '', QUALITY && !PLAYER_START ? `quality=${QUALITY}` : '', process.env.BOT_DPR && !PLAYER_START ? `dpr=${process.env.BOT_DPR}` : '', `seed=${SEED}`, extra].filter(Boolean).join('&'); return q ? `?${q}` : ''; };
if (!W || !OUT) { console.error('usage: firstHourBot.cjs <built checkout> <out dir> [webgl|webgpu] [minutes]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4300 + Math.floor(Math.random() * 300);
const MAIN = ['M1', 'M2', 'M3'];
const LOOK_K = 0.0022;
const VIEW = (process.env.BOT_VIEW || '1280x720').split('x').map(Number);
const RSS_CAP_MB = Number(process.env.BOT_RSS_CAP_MB || 11000);
/** resident memory of every headless Chromium process, MB (the tab's real footprint under SwiftShader) */
// resident MB per Chromium process type (fh26: 11 GB summed, with no way to tell the GPU process from the page)
const chromeRssBy = () => { try { const by = {}; for (const l of require('child_process').execSync('ps -eo rss,comm,args', { maxBuffer: 1 << 24 }).toString().split('\n')) { const m = l.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/); if (!m || !/chrom/i.test(m[2])) continue; const k = m[3].match(/--type=([a-z-]+)/)?.[1] ?? 'browser'; by[k] = (by[k] ?? 0) + Number(m[1]) / 1024; } for (const k in by) by[k] = Math.round(by[k]); return by; } catch { return null; } };
const chromeRssMb = () => { try { const out = require('child_process').execSync("ps -eo rss,comm | grep -i chrome | awk '{s+=$1} END {print s}'").toString().trim(); return Math.round(Number(out || 0) / 1024); } catch { return null; } }; // rad per movementX px (measured: +200 px turned the camera -0.44 rad)

(async () => {
  // BOT_URL: play a deployed build (e.g. the live site) instead of a local vite preview of <W>/dist
  const BASE = process.env.BOT_URL ? process.env.BOT_URL.replace(/\/?$/, '/') : `http://localhost:${PORT}/`;
  const srv = process.env.BOT_URL ? null : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true });
  const killSrv = () => { try { if (srv) process.kill(-srv.pid); } catch {} };
  process.on('exit', killSrv);
  for (let i = 0; i < 90; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }
  const args = [...(BACKEND === 'webgpu' ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']), '--enable-precise-memory-info']; // precise: performance.memory is bucketed without it
  const browser = await chromium.launch({ args });
  const p = await browser.newPage({ viewport: { width: VIEW[0], height: VIEW[1] } });
  // stall diagnostics (oversight, pass 10 stalled at 34 min): frames, long main-thread tasks, JS heap, sampled each minute
  await p.addInitScript(() => {
    const D = window.__diag = { raf: 0, long: 0, longMs: 0, maxLong: 0, maxLongAt: 0 };
    const tick = () => { D.raf++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { D.long++; D.longMs += e.duration; if (e.duration > D.maxLong) { D.maxLong = e.duration; D.maxLongAt = performance.now(); } } }).observe({ type: 'longtask', buffered: true }); } catch {}
  });
  const cdp = await p.context().newCDPSession(p);
  let errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 180)));
  const ngFails = []; // newgame.ts's console criteria, judged on the New game step
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error') errs.push('console: ' + t.slice(0, 180)); if (/GL_INVALID|WebGPU Device Lost|castReady did not resolve/.test(t)) ngFails.push(`console: ${t.slice(0, 200)}`); });
  p.on('pageerror', (e) => ngFails.push(`page error: ${String(e).slice(0, 300)}`));
  // which resources fail (the console line has no URL): the first of each, by path
  const badUrls = new Set(); p.on('response', (r) => { if (r.status() >= 400) { const u = r.url().replace(/^https?:\/\/[^/]+/, ''); if (!badUrls.has(u)) { badUrls.add(u); errs.push(`http ${r.status()} ${u.slice(0, 160)}`); } } });
  const t0 = Date.now(), el = () => (Date.now() - t0) / 1000, log = (s) => console.log(`[${el().toFixed(0)}s] ${s}`);
  const deadline = t0 + Number(CAP_MIN) * 60000;
  const steps = []; let shotN = 0;
  // every page call has a deadline: a tab starved by a software renderer must not hang the bot
  let starved = 0;
  const ev = (fn, a) => { let timer; return Promise.race([
    p.evaluate(fn, a).catch((e) => ({ __err: e.message.slice(0, 160) })),
    new Promise((r) => { timer = setTimeout(() => { starved++; r({ __err: 'page did not answer in 30 s' }); }, 30000); }),
  ]).then((v) => { clearTimeout(timer); if (!(v && v.__err === 'page did not answer in 30 s')) starved = 0; if (starved >= 4) throw new Error(`STARVED: the page stopped answering (${starved} calls in a row timed out; ${BACKEND}${QUALITY ? ` ${QUALITY}` : ''})`); return v; }); };
  const sleep = (ms) => p.waitForTimeout(ms);

  // ------------------------------------------------------------------ screenshot + checks
  const snap = async (name) => {
    // oversight 12-17: since engine's async links (0ded4a8a), a SwiftShader still can be empty or part-drawn while pipelines
    // link. whenIdle() waits for links.pending() === 0 (and streaming); wait for it, capped at 30 s wall, and say if it didn't settle
    const settled = await Promise.race([p.evaluate(() => (window.__T74?.whenIdle ? window.__T74.whenIdle().then(() => true) : 'no whenIdle')), sleep(30000).then(() => false)]).catch(() => false);
    // UI's veil (.t74-veil.on: black by design until the cast is drawn; engine's warm passes run behind it) can still be up
    // after screen says 'cutscene': ~18 s wall on SwiftShader High (burst on 9.3.4). Wait for it to lift, up to 60 s, and
    // never call a veiled frame "black" (fh26's luminance-0 opening frame was the veil)
    let veil = await ev(() => !!document.querySelector('.t74-veil.on')).catch(() => false);
    for (let k = 0; veil === true && k < 30; k++) { await sleep(2000); veil = await ev(() => !!document.querySelector('.t74-veil.on')).catch(() => false); }
    // BOT_SHOT_UNTIL_S (perf, memory climb): no captures after this many wall seconds, to rule the bot's own out
    if (process.env.BOT_SHOT_UNTIL_S && el() > Number(process.env.BOT_SHOT_UNTIL_S)) return { file: null, lum: null, settled: settled === true ? true : settled, veil: veil === true };
    const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }).catch(() => null);
    const file = `${String(++shotN).padStart(2, '0')}_${name.replace(/[^a-z0-9]+/gi, '_').slice(0, 40)}.jpg`;
    if (!r) return { file: null, lum: null };
    fs.writeFileSync(path.join(OUT, file), Buffer.from(r.data, 'base64'));
    // luminance of the middle of the frame (HUD-free band), via an <img> in the page
    const lum = await ev(async (b64) => { const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(img, 0, img.height * 0.2, img.width, img.height * 0.5, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0, hi = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += y; s2 += y * y; if (y > 60) hi++; } const m = s / n; return { m, sd: Math.sqrt(Math.max(0, s2 / n - m * m)), hi: hi / n }; }, r.data);
    return { file, lum: lum && typeof lum.m === 'number' ? +lum.m.toFixed(1) : null, lumSd: lum && typeof lum.sd === 'number' ? +lum.sd.toFixed(1) : null, lit: lum && typeof lum.hi === 'number' ? +lum.hi.toFixed(3) : null, settled: settled === true ? true : settled, veil: veil === true };
  };
  const checks = () => ev(() => {
    const T = window.__T74, g = T.gameplay?.g, cam = T.camera, V = cam.position.constructor;
    const out = { issues: [] };
    const f = T.frames.summary(); out.p50 = +(f.p50 ?? 0).toFixed(0); out.p95 = +(f.p95 ?? 0).toFixed(0); T.frames.reset?.();
    const B = (o) => { const bb = { min: new V(Infinity, Infinity, Infinity), max: new V(-Infinity, -Infinity, -Infinity) }; o.updateWorldMatrix(true, true); o.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry) return; if (!m.geometry.boundingBox) { const pa = m.geometry.attributes?.position, d = pa?.data; if (d && d.array.length < d.count * d.stride) return; /* characters' releaseAfterFirstDraw emptied it (engine: Character.ts:888): bounds would be NaN */ m.geometry.computeBoundingBox(); } if (!m.geometry.boundingBox || Number.isNaN(m.geometry.boundingBox.min.x)) return; const b = m.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const v = new V(x, y, z).applyMatrix4(m.matrixWorld); bb.min.min(v); bb.max.max(v); } }); return bb; };
    const ndc = (x, y, z) => new V(x, y, z).project(cam);
    const pp = T.player.pos, inCar = !!T.driving?.driving;
    if (T.screen !== 'play') { out.screen = T.screen; return out; } // the world checks are for play
    // the lead's body: the rendered character nearest the player
    let body = null, bd = 2.5; const chars = [];
    T.scene.traverse((o) => { if (!/^character:/.test(o.name || '')) return; const w = new V(); o.getWorldPosition(w); chars.push({ o, w }); const d = Math.hypot(w.x - pp.x, w.z - pp.z); if (d < bd) { bd = d; body = o; } });
    if (!inCar) {
      if (!body) out.issues.push({ owner: 'characters', what: 'the lead has no rendered body near the player' });
      else {
        let vis = true; for (let q = body; q; q = q.parent) if (q.visible === false) vis = false;
        const bb = B(body), h = bb.max.y - bb.min.y; out.playerH = +h.toFixed(2);
        // the player's own feet and head (the body's mesh bounds reach below the ground: a bad frame test)
        const head = ndc(pp.x, pp.y + 1.7, pp.z), feet = ndc(pp.x, pp.y + 0.05, pp.z);
        out.camPitch = +(Math.asin(new V(0, 0, -1).applyQuaternion(cam.quaternion).y) * 57.3).toFixed(0);
        const inF = (v) => v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
        if (!vis) out.issues.push({ owner: 'characters', what: 'the lead body is hidden' });
        if (h < 1.5) out.issues.push({ owner: 'characters', what: `the lead is ${h.toFixed(2)} m tall on screen (floating head / missing body?)` });
        if (!inF(head) || !inF(feet)) out.issues.push({ owner: 'engine', what: `the lead isn't fully in frame (head ${inF(head)}, feet ${inF(feet)}; camera pitch ${out.camPitch}°)` });
        if (out.camPitch > 25) out.issues.push({ owner: 'engine', what: `the play camera is pitched ${out.camPitch}° up at the sky` });
      }
    }
    // peds: rendered characters within 40 m in view
    let peds = 0, short = 0, floating = 0;
    for (const c of chars) {
      if (c.o === body) continue; const d = Math.hypot(c.w.x - pp.x, c.w.z - pp.z); if (d > 40) continue;
      const n = ndc(c.w.x, c.w.y + 1, c.w.z); if (n.z >= 1 || Math.abs(n.x) > 1 || Math.abs(n.y) > 1) continue;
      let vis = true; for (let q = c.o; q; q = q.parent) if (q.visible === false) vis = false; if (!vis) continue;
      const bb = B(c.o); if (!isFinite(bb.min.y)) continue; peds++;
      const h = bb.max.y - bb.min.y; if (h < 1.3) short++;
      const ground = T.world?.groundY?.(c.w.x, c.w.z) ?? T.physics?.groundAt?.(c.w.x, c.w.z) ?? null;
      if (ground !== null && bb.min.y - ground > 0.4) floating++;
    }
    out.peds = peds;
    // story characters near the lead (hero bodies: character:char.*), and the mission's people who should be there
    { const heroes = []; for (const c of chars) { const m = /^character:(char\.[a-z_]+)/.exec(c.o.name || ''); if (!m || c.o === body) continue; const d = Math.hypot(c.w.x - pp.x, c.w.z - pp.z); if (d > 30) continue; const n = ndc(c.w.x, c.w.y + 1, c.w.z); heroes.push({ id: m[1], d: +d.toFixed(1), inFrame: n.z < 1 && Math.abs(n.x) <= 1 && Math.abs(n.y) <= 1 }); }
      out.heroes = heroes;
      const ms = T.missions, a = ms?.active, o = a?.def.objectives[a.idx];
      const want = o && (o.type === 'escort' || o.type === 'follow') ? (o.who ?? o.target ?? o.character) : o && o.type === 'dialogue' && a.idx === 0 ? a.def.start?.who : null;
      if (want && /^char\./.test(want)) { const h = heroes.find((x) => x.id === want); out.wantHero = { id: want, found: !!h, d: h?.d ?? null, inFrame: h?.inFrame ?? false };
        if (!h) out.issues.push({ owner: 'engine', what: `${want} is not in the world (${o.type} "${(o.text ?? '').slice(0, 40)}")` });
        else if ((o.type === 'escort' || o.type === 'follow') && h.d > 4) out.issues.push({ owner: 'engine', what: `${want} is ${h.d} m away at the ${o.type}` });
        else if (!h.inFrame) out.issues.push({ owner: 'engine', what: `${want} is ${h.d} m away but out of frame` }); } } if (short) out.issues.push({ owner: 'characters', what: `${short}/${peds} peds in view under 1.3 m tall` }); if (floating) out.issues.push({ owner: 'characters', what: `${floating}/${peds} peds floating > 0.4 m` });
    // the context prompt
    const ca = g?.contextAction?.(); const ctx = document.querySelector('.u-ctx');
    const shown = !!ctx && getComputedStyle(ctx).display !== 'none' && +getComputedStyle(ctx).opacity > 0.05 && (ctx.textContent || '').trim().length > 0;
    const txt = ctx ? (ctx.textContent || '').replace(/\s+/g, ' ').trim() : '';
    out.context = ca ? ca.label : null; out.prompt = shown ? txt.slice(0, 60) : null;
    if (ca && !inCar && !shown) { let ni = null; try { const n = g?.nearestInteractable?.(); ni = n ? { verb: n.verb ?? n.kind, label: n.label, worldPos: n.worldPos ?? null } : null; } catch {} const sub = !!document.querySelector('.u-sub, .u-subtitle')?.textContent?.trim(); out.issues.push({ recheck: 'prompt', owner: 'ui', what: `gameplay offers "${ca.label}" but no prompt is on screen (nearestInteractable ${JSON.stringify(ni)}; device ${g?.pc?.device ?? '?'}; subtitle ${sub})` }); }
    if (ca && shown && !/\b[A-Z]\b|\[[A-Z]\]|⌨|[ⒶⒷⓍⓎ]/.test(ctx.innerHTML.replace(/<[^>]+>/g, ' '))) out.issues.push({ owner: 'ui', what: `prompt "${txt.slice(0, 40)}" has no key glyph` });
    // captions
    const sub = document.querySelector('.u-sub');
    if (sub && +getComputedStyle(sub).opacity > 0.05 && (sub.textContent || '').trim()) { const px = parseFloat(getComputedStyle(sub).fontSize); out.captionPx = px; if (px < 16) out.issues.push({ owner: 'ui', what: `caption ${px}px at 720p (< 16)` }); }
    // stars are out of the brief (no stars)
    const stars = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /★/.test(e.textContent || '')).length;
    if (stars) out.issues.push({ owner: 'ui', what: `${stars} star glyphs on the HUD (brief: no stars)` });
    out.heat = g?.searchView?.().tierName ?? null; out.phase = g?.searchView?.().phase ?? null;
    return out;
  });
  let nanProbed = false;
  const step = async (name, pass, notes = '', extra = {}) => {
    try { if (typeof wrapLines === 'function') { await wrapLines(); await drainLines(); await drainFails(); } } catch {}
    const s = await snap(name); const c = await checks();
    const issues = [...(c.issues ?? [])];
    // UI (12-16, cfa47443): the prompt reads nearestInteractable()'s frame-cached answer and can lag a fresh contextAction()
    // by a UI frame (~250 ms+ on SwiftShader); on touch an unanchored prompt hides on purpose and .tc-id-ctx carries the
    // verb. Re-check after two frames against what the player sees; drop the issue if it was only that window.
    for (let i = issues.length - 1; i >= 0; i--) if (issues[i].recheck === 'prompt') {
      const still = await ev(() => new Promise((res) => { let n = 0; const tick = () => (++n >= 2 ? res(check()) : requestAnimationFrame(tick)); setTimeout(() => res(check()), 4000); requestAnimationFrame(tick);
        function check() { const g = window.__T74.gameplay?.g; let ni = null; try { ni = g?.nearestInteractable?.() ?? null; } catch {} if (!ni) return null;
          const touch = g?.pc?.device === 'touch'; const el = document.querySelector(touch ? '.tc-id-ctx' : '.u-ctx');
          const shown = !!el && getComputedStyle(el).display !== 'none' && +getComputedStyle(el).opacity > 0.05 && (el.textContent || '').trim().length > 0;
          return shown ? null : { label: ni.label, verb: ni.verb ?? ni.kind, touch }; } })).catch(() => null);
      if (!still) issues.splice(i, 1); else { delete issues[i].recheck; issues[i].what += ` (still hidden two frames later: ${JSON.stringify(still)})`; }
    }
    { const held = await ev(() => { const o = window.__sayOpen; return o ? { s: +(performance.now() / 1000 - o.t).toFixed(0), who: o.speaker, text: (o.text || '').slice(0, 50), id: `${o.scriptId}/${o.lineId}` } : null; }); if (held && held.s > 40) issues.push({ owner: 'engine/audio (dialogue)', what: `the same line for ${held.s} s: ${held.id} "${held.who}: ${held.text}" (say() never returned)` }); }
    if (s.lum !== null && s.lum < 12 && (s.lumSd ?? 0) < 4 && (s.lit ?? 0) < 0.002 && !s.veil) issues.push({ owner: 'engine', what: `3D view black (luminance ${s.lum}, sd ${s.lumSd}, lit ${s.lit}, ${BACKEND}${s.settled === true ? ', links settled' : `, links NOT settled in 30 s: may be the async-link rig effect`})` });
    const e = errs.splice(0); if (e.length) issues.push({ owner: 'engine', what: `${e.length} console/page errors: ${e[0]}` });
    // fh17: 'computeBoundingBox(): ... NaN' from 'in play' on: name the geometries with NaN positions, once per run
    if (e.some((x) => /NaN/.test(x)) && !nanProbed) { nanProbed = true; const bad = await ev(() => { const T = window.__T74, out = []; T.scene.traverse((o) => { const pa = o.geometry?.attributes?.position; if (!pa) return; const a = pa.array; for (let i = 0; i < a.length; i++) if (Number.isNaN(a[i])) { let n = o, path = []; while (n && path.length < 5) { path.push(n.name || n.type); n = n.parent; } out.push({ name: o.name || o.type, path: path.join(' < '), verts: pa.count, firstNaN: i }); break; } }); return out.slice(0, 12); }).catch((x) => String(x).slice(0, 80));
      issues.push({ owner: 'engine', what: `NaN geometry: ${JSON.stringify(bad)}` }); try { fs.writeFileSync(path.join(OUT, 'nan_geometry.json'), JSON.stringify(bad, null, 1)); } catch {} }
    const rss = chromeRssMb(); if (rss && rss > RSS_CAP_MB * 0.8) issues.push({ owner: 'engine', what: `browser at ${rss} MB resident (${BACKEND}${QUALITY ? `, ${QUALITY}` : ''})` });
    const ok = pass && !issues.length;
    // oversight: a step whose only problems are the frame checks (black view / lead framing) in a logic pass is not a gameplay fail
    const frameOnly = !ok && pass && issues.every((i) => /3D view black|isn't fully in frame/.test(i.what));
    const verdict = ok ? 'PASS' : frameOnly ? 'FAIL frame-check (logic pass)' : 'FAIL';
    const where = await ev(() => { const T = window.__T74, P = T?.player?.pos, C = T?.camera?.position; return P ? { player: [P.x, P.y, P.z].map((v) => +v.toFixed(2)), camera: C ? [C.x, C.y, C.z].map((v) => +v.toFixed(2)) : null } : null; }).catch(() => null);
    const row = { step: name, pass: ok, verdict, objectivePass: pass, at: where?.player ?? null, cam: where?.camera ?? null, camPitch: c.camPitch, rssMb: rss, t: +el().toFixed(0), p50: c.p50, p95: c.p95, shot: s.file, notes, issues, prompt: c.prompt, context: c.context, heroes: c.heroes, wantHero: c.wantHero, captionPx: c.captionPx, peds: c.peds, playerH: c.playerH, heat: c.heat, phase: c.phase, ...extra };
    steps.push(row); log(`${verdict} ${name} ${notes} ${issues.map((i) => `[${i.owner}] ${i.what}`).join('; ')}`);
    fs.writeFileSync(path.join(OUT, 'steps.json'), JSON.stringify(steps, null, 1));
    return row;
  };

  // ------------------------------------------------------------------ inputs
  const look = async (dx, dy = 0) => {
    const n = Math.max(1, Math.ceil(Math.abs(dx) / 60));
    for (let i = 0; i < n; i++) await ev(([mx, my]) => { const t = document.pointerLockElement || document.querySelector('canvas'); t.dispatchEvent(new MouseEvent('mousemove', { movementX: mx, movementY: my, bubbles: true })); }, [dx / n, dy / n]);
  };
  const camYaw = () => ev(() => { const T = window.__T74, d = new T.camera.position.constructor(); T.camera.getWorldDirection(d); return Math.atan2(d.x, d.z); });
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // game seconds (gameplay's clock): waits that mean game time must not use the wall clock (WebGL here runs ~2 fps)
  const gameT = () => ev(() => window.__T74.gameplay?.g?.time ?? performance.now() / 1000).catch(() => 0);
  // a door by its interior id: walk to it, the use key, then straight through until inside (up to 12 s)
  // line up square to a door before walking in (fh17: the bot came along the facade and pushed diagonally into the
  // jamb: door open, no leaf collider, rays toward the door hit the city's brick at 0 m). Door yaw gives the normal.
  // hold a key for `gs` GAME seconds (fh22: fps fell to 0.7 by the sleep step, and a 2.6 s wall hold was under 2 s of
  // walking), wall-capped; stops early when `until()` resolves true. Returns game seconds held.
  const holdGame = async (key, gs, until = null, wallCapS = Math.max(20, gs * 8)) => {
    const g0 = await gameT(), w0 = Date.now(); await p.keyboard.down(key);
    try { while ((await gameT()) - g0 < gs && Date.now() - w0 < wallCapS * 1000) { await sleep(250); if (until && await until()) break; } }
    finally { await p.keyboard.up(key); }
    return +((await gameT()) - g0).toFixed(1);
  };
  const waitGame = async (gs, wallCapS = Math.max(20, gs * 8)) => { const g0 = await gameT(), w0 = Date.now(); while ((await gameT()) - g0 < gs && Date.now() - w0 < wallCapS * 1000) await sleep(150); };
  const pos = () => ev(() => { const P = window.__T74.player.pos; return [P.x, P.z]; });
  const lock = async () => { if (!(await ev(() => !!document.pointerLockElement))) { await p.mouse.click(640, 360); await sleep(300); } };
  const tap = async (k, ms = 120) => { await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); };
  const screen = () => ev(() => window.__T74.screen);
  // answer whatever modal is up the way a player would: hold Enter through scenes, pick the first choice (twice for a weighty one)
  const handleModals = async () => {
    for (let i = 0; i < 12; i++) {
      const s = await screen();
      const choices = await ev(() => { const c = document.querySelector('.u-choices'); return !!c && getComputedStyle(c).display !== 'none' && !!c.querySelector('.ch-btn'); });
      if (choices) { await tap('1'); await sleep(400); await tap('1'); await sleep(800); continue; }
      if (s === 'cutscene') { await p.keyboard.down('Enter'); await sleep(2500); await p.keyboard.up('Enter'); await sleep(500); continue; }
      if (s && s !== 'play' && s !== 'hud' && s !== 'loading') { await tap('Escape'); await sleep(800); continue; }
      return;
    }
  };

  // ------------------------------------------------------------------ what the player reads: objective, target, route
  const objective = () => ev(() => {
    const T = window.__T74, m = T.missions; if (!m) return null;
    const a = m.active;
    const where = (r) => { try { return r ? m.where(r) : null; } catch { return null; } };
    if (a) {
      const o = a.def.objectives[a.idx]; if (!o) return { mission: a.def.id, idx: a.idx, done: true };
      const ref = o.route?.length ? o.route[a.leg ?? 0] : o.to ?? o.herd?.to ?? o.at ?? o.marker;
      const w = where(ref);
      return { mission: a.def.id, number: a.def.number, title: a.def.title, idx: a.idx, leg: a.leg ?? 0, legs: o.route?.length ?? 0, ref: o.to ?? o.marker ?? o.at ?? null, id: o.id, type: o.type, vehicle: o.vehicle ?? null, text: o.text ?? '', target: w ? [w.x, w.z] : null, radius: o.radius ?? 15, busy: a.busy, witness: o.witness ? { timeoutS: o.witness.timeoutS ?? 40 } : null };
    }
    // no mission running: the next main story mission the map shows
    const mains = [...m.missions.values()].filter((d) => d.kind !== 'side' && (d.number ?? 99) <= 3 && m.status(d.id) === 'available').sort((x, y) => (x.number ?? 99) - (y.number ?? 99));
    const d = mains[0]; if (!d) return { none: true, statuses: [...m.missions.values()].filter((x) => x.kind !== 'side' && (x.number ?? 99) <= 3).map((x) => `${x.number}:${x.id}:${m.status(x.id)}`) };
    const w = where(d.start.at ?? d.start.marker);
    return { start: true, mission: d.id, number: d.number, title: d.title, type: d.start.type, target: w ? [w.x, w.z] : null, radius: 6 };
  });
  const route = () => ev(() => { const r = window.__T74.ui?.model?.route; return r ? r.pts : null; });

  // walk (or drive) to a point: follow the minimap route if there is one, else head straight; unstick by side-stepping
  // drive (fh6 'Pick up the fare': walking keys in a cab went 91 m short in 300 s): hold W, steer with A/D toward
  // the route's next point by the car's heading taken from its own motion; learn which key turns which way; back
  // out and turn when stuck. Returns like goTo.
  const floorCrumbs = []; // [x, z, y] walked from an elevator, for the way back
  let driveRigged = false; const legTries = {};
  // a point `ahead` metres along a flat [x0, z0, x1, z1, ...] polyline from the projection of (x, z) onto its nearest segment
  const lookAhead = (pts, x, z, ahead) => {
    let bs = 0, bt = 0, bd = Infinity;
    for (let i = 0; i + 3 < pts.length; i += 2) { const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; bs = i; bt = t; } }
    let left = ahead, i = bs, t = bt;
    while (i + 3 < pts.length) { const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, L = Math.hypot(dx, dz), rest = L * (1 - t);
      if (rest >= left) { const u = t + left / (L || 1e-9); return [ax + dx * u, az + dz * u]; } left -= rest; i += 2; t = 0; }
    return [pts[pts.length - 2], pts[pts.length - 1]];
  };
  const driveTo = async (target, radius, budgetS) => {
    // game seconds, as goTo (dr4: a 300 s wall budget at ~0.7 fps covered 86 m of a 725 m fare at up to 28 m/s); 6x wall cap
    const until = Date.now() + budgetS * 6000, gStart = await gameT(); let best = Infinity, flip = 1, lastErr = null, lastKey = null, prev = await pos(), stuck = 0; const trace = []; let tLogG = -99, stuckS = 0, deadS = 0, spHist = [], wedges = 0, reversing = false, lastBody = null, flipVotes = 0, flipLocked = false, prevG = gStart, start = await pos(), d0 = Math.hypot(target[0] - start[0], target[1] - start[1]);
    // missions set no route (dr11, 58b84677: MapModel.route only follows a waypoint the player places), so do what a
    // player does on a 691 m fare: put a pin on the destination on the map. Logged as a map tap, not a debug skip.
    const pinned = await ev(([tx, tz]) => { const m = window.__T74.ui?.model; if (!m?.setWaypoint || m.route) return !!m?.route; const P = window.__T74.player.pos; m.setWaypoint({ x: tx, z: tz }, { x: P.x, z: P.z, inVehicle: true }); return !!m.route; }, target).then((v) => v === true).catch(() => false);
    // vehicles (dr16 follow-up): every 'impact' the car emits, with where and what it hit, for a replay in the city collision
    await ev(() => { const v = window.__T74.driving?.car?.v; if (!v || v.__botImpacts) return; v.__botImpacts = true; window.__impacts = window.__impacts ?? [];
      v.on('impact', (e) => { const o = v.object, m = o.matrixWorld.elements, sh = e.other?.shape; let nm = null; try { const pb = e.other?.parent?.(); nm = pb?.userData?.name ?? pb?.userData?.kind ?? null; } catch {}
        window.__impacts.push({ t: +window.__T74.worldClock?.elapsed?.toFixed?.(2) || performance.now() / 1000, dv: +e.speedChange.toFixed(2), dmg: +e.damage.toFixed(3), sev: e.severity, zone: e.zone, x: +o.position.x.toFixed(2), z: +o.position.z.toFixed(2), head: +Math.atan2(-m[8], -m[10]).toFixed(2), px: +e.point.x.toFixed(2), py: +e.point.y.toFixed(2), pz: +e.point.z.toFixed(2), nx: +e.normal.x.toFixed(2), nz: +e.normal.z.toFixed(2), otherShape: sh ? (sh.type ?? sh.constructor?.name) : null, otherName: nm, otherCar: !!e.otherVehicleId }); }); }).catch(() => {});
    const impacts = async () => { const r = await ev(() => { const a = window.__impacts ?? []; window.__impacts = []; return a; }).catch(() => []); return Array.isArray(r) ? r : []; };
    const allImpacts = [];
    await p.keyboard.down('w');
    try {
      while (Date.now() < until && Date.now() < deadline && (await gameT()) - gStart < budgetS) {
        await sleep(250);
        if (trace.length % 4 === 0) allImpacts.push(...await impacts());
        const [x, z] = await pos(); const d = Math.hypot(target[0] - x, target[1] - z); best = Math.min(best, d);
        if (d <= radius) {
          // pull up at the fare: brake to a stop (released at < 0.5 m/s so it never turns into reverse)
          await p.keyboard.up('w'); const gs0 = await gameT();
          await holdGame('s', 4, () => ev(() => Math.abs(window.__T74.driving?.car?.v?.speed ?? 0) < 0.5).then((r) => r === true).catch(() => true));
          trace.push({ arrived: true, d: +d.toFixed(1), stopGameS: +((await gameT()) - gs0).toFixed(1) });
          allImpacts.push(...await impacts()); try { fs.writeFileSync(path.join(OUT, `drive_${Date.now()}.json`), JSON.stringify({ target, d0, ok: true, trace, impacts: allImpacts }, null, 1)); } catch {} return { ok: true, d, drove: true, pinned, d0: +d0.toFixed(0), gameS: Math.round((await gameT()) - gStart) }; }
        // the route is flat [x0, z0, x1, z1, ...] (MapModel.route.pts); dr10 read it as pairs, never followed a street and drove
        // a straight line into a building 454 m short. Aim at the first route point 12 m past the nearest one.
        const pts = await route().catch(() => null); let aim = target;
        // look-ahead on the polyline (dr17: the nearest VERTEX could be behind the car between two far-apart corners, and the aim
        // flipped between (-593,-743) and (-546,-744) as the cab moved): project onto the nearest segment, then walk 15 m on
        if (Array.isArray(pts) && pts.length >= 4) aim = lookAhead(pts, x, z, 15) ?? aim;
        // one control step per NEW frame (dr25): the loop polls every 250 ms wall but a SwiftShader frame takes ~2 s, so several
        // polls saw one frame, read "speed 0", and four of them made a cab that had just been given the throttle "stuck":
        // full-lock reverse for 2.5 game s from rest. That, not the frame rate, broke dr10-dr25's starts and restarts.
        const gNow = await gameT(); if (gNow - prevG < 0.05) continue;
        const vx = x - prev[0], vz = z - prev[1], dG = gNow - prevG, sp = Math.hypot(vx, vz) / dG; prev = [x, z]; prevG = gNow;
        // speed over at least 0.5 game s (dr21: one-sample sp from a 0.02 s step spiked, the governor braked at a standstill, and
        // S at a standstill is reverse); the governor and the brake read this one
        spHist.push([gNow, x, z]); while (spHist.length > 2 && gNow - spHist[1][0] >= 0.5) spHist.shift();
        const spW = spHist.length > 1 && gNow - spHist[0][0] >= 0.25 ? Math.hypot(x - spHist[0][1], z - spHist[0][2]) / (gNow - spHist[0][0]) : 0;
        // heading from the car body, not its motion (dr12: the route began 2.5 rad behind the cab; steering by motion at
        // walking pace circled into a wall). The body's local z axis, flipped once if motion says forward is -z.
        // forward is the body's -Z (Vehicle.ts: 'forward = body -Z'); dr13 took +Z and drove the first seconds off the route into a wall
        const car = await ev(() => { const v = window.__T74.driving?.car?.v, o = v?.object; if (!o) return null; o.updateMatrixWorld(); const e = o.matrixWorld.elements; return { f: [-e[8], -e[10]], dmg: +(v.damage ?? 0).toFixed(2), stage: v.stage ?? null, eng: v.components?.engine != null ? +v.components.engine.toFixed(2) : null, run: v.engine?.running ?? null, temp: Math.round(v.engine?.temp ?? 0), bat: +(v.engine?.batteryCharge ?? 0).toFixed(2) }; }).catch(() => null);
        const bodyH = car && Array.isArray(car.f) ? Math.atan2(car.f[0], car.f[1]) : null;
        trace.length < 600 && (gNow - tLogG > 4) && (tLogG = gNow, trace.push({ g: Math.round(gNow - gStart), x: +x.toFixed(0), z: +z.toFixed(0), d: +d.toFixed(0), sp: +sp.toFixed(1), spW: +spW.toFixed(1), body: bodyH === null ? null : +bodyH.toFixed(2), aim: aim.map((q) => Math.round(q)), flip, stuck, routed: aim !== target, car: car ? { dmg: car.dmg, stage: car.stage, eng: car.eng, run: car.run, temp: car.temp, bat: car.bat } : null }));
        // an engine that will not restart in 15 game s of throttle: say so and stop (dr26 pushed a dead cab for 200 game s)
        if (car && car.run === false) { deadS += dG; if (deadS > 15) { trace.push({ g: Math.round(gNow - gStart), engineDead: true }); break; } } else deadS = 0;
        if (car?.stage === 'destroyed') { trace.push({ g: Math.round(gNow - gStart), wrecked: true }); break; }
        // the route starts behind: a player backs out on opposite lock first
        if (bodyH !== null && sp < 3 && Math.abs(wrap(Math.atan2(aim[0] - x, aim[1] - z) - bodyH)) > 1.8) {
          const e0 = wrap(Math.atan2(aim[0] - x, aim[1] - z) - bodyH), k = (e0 * flip > 0) ? 'd' : 'a';
          reversing = true; await p.keyboard.up('w'); await p.keyboard.up('a'); await p.keyboard.up('d');
          await p.keyboard.down('s'); await holdGame(k, 2.5); await p.keyboard.up('s'); reversing = false;
          await p.keyboard.down('w'); await holdGame(k === 'a' ? 'd' : 'a', 2); lastBody = null; continue;
        }
        // back off in game seconds (dr14: a 1.4 s wall reverse was under one frame at 0.5 fps; the cab sat on full throttle
        // against a wall for ~180 game s until the engine stalled hot). Three tries per wedge, alternating lock, then rest.
        if (sp < 0.4) { stuckS += Math.min(0.5, dG); if (stuckS >= 2) { stuckS = 0; stuck++; wedges++; await p.keyboard.up('w'); await p.keyboard.up('a'); await p.keyboard.up('d');
          if (wedges % 4 === 0) { await waitGame(6); } else { await p.keyboard.down('s'); await holdGame(wedges % 2 ? 'a' : 'd', 2.5); await p.keyboard.up('s'); }
          await p.keyboard.down('w'); } lastBody = null; continue; }
        stuckS = 0;
        const err = wrap(Math.atan2(aim[0] - x, aim[1] - z) - (bodyH ?? Math.atan2(vx, vz)));
        // which key reduces the error: if the last correction made it worse, the mapping is the other way round
        // which key turns which way: measured from the body's own yaw rate while moving forward on one key (dr16: the old
        // guess from the error flipped after a crash and steered the cab away for 150 game s). Locked after 3 agreeing samples.
        if (bodyH !== null && lastBody !== null && lastKey && !reversing && sp > 2) { const dB = wrap(bodyH - lastBody); if (Math.abs(dB) > 0.03) { const sgn = Math.sign(dB) * (lastKey === 'a' ? 1 : -1); if (!flipLocked) { flipVotes += sgn; if (Math.abs(flipVotes) >= 3) { flip = Math.sign(flipVotes); flipLocked = true; } else flip = sgn; } } }
        else if (bodyH === null && lastErr !== null && lastKey && Math.abs(err) > Math.abs(lastErr) + 0.15 && Math.abs(lastErr) > 0.3) flip = -flip;
        lastBody = bodyH;
        // a cab driver's pace: ~10-12 m/s on these streets, slower into a bend (dr20: 24 m/s down the avenue into a route bend,
        // one 18 m/s impact, cab destroyed). Lift off above the target; brake only when really quick (S slow is reverse).
        // dr22: 0.25 s taps could not hold 12 m/s on the avenue's downhill grade (17-19 m/s), and at ~1 control update per game s
        // the cab overshot the lane into a kerbside pole: 10 m/s straight, and brake in proportion to the overspeed
        const vCap = Math.abs(err) > 0.5 ? 5 : Math.abs(err) > 0.2 ? 8 : 10;
        if (spW > Math.max(vCap + 2, 7)) { await p.keyboard.up('w');
          // dr23: S held past the stop is reverse (the cab stopped, then the reverse-and-turn branch spun it). Release as soon as
          // the car's own speed is under the cap or below 2 m/s, whichever first
          await holdGame('s', Math.min(1.2, 0.15 * (spW - vCap)), () => ev((c) => { const v = window.__T74.driving?.car?.v; const sv = Math.abs(v?.speed ?? 0); return !v || sv < c || sv < 2; }, vCap).then((r) => r === true).catch(() => true)); }
        else if (spW > vCap) await p.keyboard.up('w'); else await p.keyboard.down('w');
        // steer in pulses sized to the error (dr21: a key held a whole loop iteration, 0.5-1 game s here, overshot and weaved)
        await p.keyboard.up('a'); await p.keyboard.up('d'); lastKey = null;
        if (Math.abs(err) > 0.12) { lastKey = (err * flip > 0) ? 'a' : 'd'; await holdGame(lastKey, Math.min(0.4, 0.1 + Math.abs(err) * 0.3)); }
        lastErr = err;
      }
      allImpacts.push(...await impacts()); try { fs.writeFileSync(path.join(OUT, `drive_${Date.now()}.json`), JSON.stringify({ target, d0, trace, impacts: allImpacts }, null, 1)); } catch {}
      return { ok: false, d: best, drove: true, pinned, stuck, d0: +d0.toFixed(0), gameS: Math.round((await gameT()) - gStart), trace: trace.slice(0, 6) };
    } finally { for (const k of ['w', 's', 'a', 'd']) await p.keyboard.up(k).catch(() => {}); }
  };
  const goTo = async (target, radius, budgetS, label) => {
    if (await ev(() => !!window.__T74.driving?.driving || !!window.__T74.gameplay?.g?.pc?.vehicle).catch(() => false)) return driveTo(target, Math.max(radius, 6), budgetS);
    const legAt = (await objective())?.leg ?? 0;
    // the budget is game seconds (fh20: an escort leg 69 m short after 300 s real at ~2 fps); a 4x wall-clock cap still bounds it
    const until = Date.now() + budgetS * 4000, gStart = await gameT();
    let last = await pos(), lastT = Date.now(), stuck = 0, best = Infinity;
    await lock(); await p.keyboard.down('w');
    try {
      while (Date.now() < until && Date.now() < deadline && (await gameT()) - gStart < budgetS) {
        const mem = chromeRssMb(); if (mem && mem > RSS_CAP_MB) throw new Error(`MEMORY: browser at ${mem} MB resident (cap ${RSS_CAP_MB})`);
        await handleModals(); await lock();
        const [x, z] = await pos();
        const d = Math.hypot(target[0] - x, target[1] - z); best = Math.min(best, d);
        if (d < radius) return { ok: true, d };
        const obj = await objective(); if (label && obj && (obj.id !== label || (obj.leg ?? 0) !== legAt)) return { ok: true, d, advanced: true };
        // next route point at least 8 m ahead
        let aim = target; const pts = await route();
        if (pts && pts.length >= 4) aim = lookAhead(pts, x, z, 8) ?? aim; // on the polyline, as driveTo (a9073777)
        const inCar = await ev(() => !!window.__T74.driving?.driving);
        const want = Math.atan2(aim[0] - x, aim[1] - z), err = wrap(want - await camYaw());
        if (inCar) { // steer with the keys; the camera trails the car
          if (Math.abs(err) > 0.12) { const k = err > 0 ? 'a' : 'd'; await p.keyboard.down(k); await sleep(Math.min(500, Math.abs(err) * 400)); await p.keyboard.up(k); }
        } else if (Math.abs(err) > 0.08) await look(-err / LOOK_K);
        if (!inCar && d > 30) await p.keyboard.down('Shift'); else await p.keyboard.up('Shift');
        await sleep(700);
        if (Date.now() - lastT > 3500) {
          const np = await pos(); const moved = Math.hypot(np[0] - last[0], np[1] - last[1]);
          if (moved < 1.5) { stuck++; /* a widening search round the obstacle (a parked car across a doorway is 5.4 m): two tries right, two left, each longer */ const side = Math.floor((stuck - 1) / 2) % 2 ? 'a' : 'd', ms = Math.min(4000, 1300 + 700 * (stuck - 1)); await p.keyboard.up('w'); await p.keyboard.down(side); await tap('Space'); await sleep(ms); await p.keyboard.up(side); await p.keyboard.down('w'); }
          last = np; lastT = Date.now();
        }
      }
      // never measured (fh21: the run cap had passed, so 'Infinity m short'): say so, with where he actually is
      if (best === Infinity) { const [x, z] = await pos(); return { ok: false, d: Math.hypot(target[0] - x, target[1] - z), stuck, cap: true }; }
      return { ok: false, d: best, stuck };
    } finally { await p.keyboard.up('w'); await p.keyboard.up('Shift'); }
  };
  // press the context key when the prompt offers something; tries F (today's 'use') and E (the GTA V PC split)
  const useContext = async (want) => {
    for (let i = 0; i < 6; i++) {
      const c = await ev(() => window.__T74.gameplay?.g?.contextAction?.()?.kind ?? null);
      if (c && (!want || want.test(c))) {
        // GTA V on PC (engine 519a3b18): E interacts, F is the car key; older builds had one F 'use' key
        // did E act? gameplay's own notice for the verb (a door stays the context while you stand at it), else the context changed
        const n0 = await ev(() => (window.__botNotices ||= (window.__T74.gameplay?.g?.on?.('notice', (e) => window.__botNotices.push(e.kind)), [])).length);
        await tap('e'); await sleep(900);
        const acted = await ev((n) => (window.__botNotices ?? []).slice(n).length > 0, n0);
        const still = await ev(() => window.__T74.gameplay?.g?.contextAction?.()?.kind ?? null);
        if (acted !== true && still === c) { await tap('f'); await sleep(900); return `${c} (E did nothing; tried F)`; }
        return c;
      }
      await sleep(600);
    }
    return null;
  };
  let fightLog = null;
  const fight = async (seconds) => { // face the nearest hostile and swing / fire
    const until = Date.now() + seconds * 1000;
    const F = fightLog = { swings: 0, shots: 0, minDist: Infinity, hostiles0: null, hpStart: null, hpEnd: null, myHp: null, lastDist: null, y: null };
    const probe = () => ev(() => { const g = window.__T74.gameplay?.g, P = window.__T74.player.pos; if (!g) return null; const ts = (g.aimTargets?.() ?? []).filter((x) => x.hostile && x.alive); const hp = ts.map((t) => Math.round(g.healthSys?.state?.(t.id)?.hp ?? -1)); const me = g.healthSys?.state?.(g.player?.id); const who = ts.map((t) => { const a = g.ai?.agents?.get?.(t.id); return { id: t.id, st: a?.state ?? null, morale: a ? +a.morale.toFixed(2) : null, d: +Math.hypot(t.chest[0] - P.x, t.chest[2] - P.z).toFixed(1), mission: !!a?.mission || !!a?.squad?.startsWith?.('mission') }; }); return { n: ts.length, hp, who, dy: ts[0] ? +(ts[0].chest[1] - 1.2 - P.y).toFixed(2) : null, myHp: me ? Math.round(me.hp) : null }; });
    { const p0 = await probe(); F.hostiles0 = p0?.n ?? null; F.hpStart = p0?.hp ?? null; F.whoStart = p0?.who ?? null; }
    const done = async (r) => { const p1 = await probe(); F.hpEnd = p1?.hp ?? null; F.whoEnd = p1?.who ?? null; F.myHp = p1?.myHp ?? null; F.y = p1?.dy ?? null; if (!Number.isFinite(F.minDist)) F.minDist = null; else F.minDist = +F.minDist.toFixed(2); return r; };
    while (Date.now() < until) {
      await handleModals(); await lock();
      const t = await ev(() => { const g = window.__T74.gameplay?.g, P = window.__T74.player.pos; const ts = (g?.aimTargets?.() ?? []).filter((x) => x.hostile && x.alive); ts.sort((a, b) => Math.hypot(a.chest[0] - P.x, a.chest[2] - P.z) - Math.hypot(b.chest[0] - P.x, b.chest[2] - P.z)); return ts[0] ? [ts[0].chest[0], ts[0].chest[2], ts.length] : null; });
      if (!t) { // no hostile left: his win, or he went down (fh23 M2.4 logged 'hostiles down' from the hospital screen)
        const down = await ev(() => { const T = window.__T74, g = T.gameplay?.g; return T.screen !== 'play' || !!g?.pc?.downed || (g?.healthSys?.state?.(g?.player?.id)?.hp ?? 1) <= 0; }).catch(() => false);
        F.down = !!down; return done(!down); }
      const [x, z] = await pos(); const err = wrap(Math.atan2(t[0] - x, t[1] - z) - await camYaw());
      if (Math.abs(err) > 0.05) await look(-err / LOOK_K);
      const armed = await ev(() => { const g = window.__T74.gameplay?.g; return !!g && g.reg.weapon(g.pc.weapon).class !== 'melee'; });
      const dist = Math.hypot(t[0] - x, t[1] - z); F.lastDist = +dist.toFixed(2); F.minDist = Math.min(F.minDist, dist);
      if (armed) { F.shots++;
        if (dist > 12) { await p.keyboard.down('w'); await sleep(500); await p.keyboard.up('w'); }
        await p.mouse.down({ button: 'right' }); await p.mouse.down(); await sleep(250); await p.mouse.up(); await p.mouse.up({ button: 'right' });
      } else {
        // fists (Teddy in M1): close in, a light hit (tap V) to stagger, then a heavy (hold V 0.5 s) to knock the gun out
        if (dist > 2.0) { /* gameplay's melee assist reaches 2.2 m; two bodies stop about 1.6 m apart. Hold W and watch the gap (at 2 fps under software GL a short press barely moves him) */ await p.keyboard.down('w'); for (let k = 0; k < 16; k++) { await sleep(250); const q = await pos(); if (Math.hypot(t[0] - q[0], t[1] - q[1]) <= 1.9) break; } await p.keyboard.up('w'); continue; }
        // game-second holds (fh23 M2.4: at ~0.7 fps a 120 ms wall tap can fall between frames and never register)
        F.swings++; await holdGame('v', 0.15); await waitGame(0.3); await holdGame('v', 0.55); await waitGame(0.4);
        // a gun on the floor: pick it up (E) if the prompt offers it
        const ctx = await ev(() => window.__T74.gameplay?.g?.contextAction?.()?.kind ?? null);
        if (ctx === 'pickUp') { await tap('e'); await sleep(800); }
      }
    }
    return done(false);
  };
  // engine teleport is (x, y, z, heading): a target is [x, z]; drop him 1.5 m above his current height and let him land
  // (the old (x, z) call put z in y and left z undefined: NaN positions after a skip, gl5)
  const teleport = (target) => ev((t) => { const T = window.__T74; return T.player.teleport?.(t[0], T.player.pos.y + 1.5, t[1], T.player.heading ?? 0) ?? null; }, target);

  // ------------------------------------------------------------------ the hour
  let crashed = null; p.on('crash', () => { crashed = `page crashed at ${el().toFixed(0)} s`; });
  // narrative's review log: every line the player is shown (and each choice picked), as the mission runtime says it
  const linesFile = path.join(OUT, 'lines.jsonl'); try { fs.writeFileSync(linesFile, ''); } catch {}
  const wrapLines = () => ev(() => { const m = window.__T74?.missions;
    // the voice clip (audio.dialogue.play) and horns (audio.vehicles.horn): when each clip ran, and every horn's time
    const A = window.__T74.audio; window.__horns = window.__horns ?? [];
    // NaN bounds (fh17/fh19): catch the geometry at the moment computeBoundingBox produces NaN, with its name and caller
    { const TH = window.__T74.THREE, BG = TH?.BufferGeometry?.prototype; if (BG && !BG.__nanW) { BG.__nanW = true; const f = BG.computeBoundingBox; window.__nanGeo = []; BG.computeBoundingBox = function () { const r = f.apply(this, arguments); const b = this.boundingBox; if (b && (Number.isNaN(b.min.x) || Number.isNaN(b.max.y)) && window.__nanGeo.length < 20) { const pa = this.attributes?.position; let first = -1; if (pa) for (let i = 0; i < pa.array.length; i++) if (Number.isNaN(pa.array[i])) { first = i; break; } let badIdx = -1; if (pa) for (let i = 0; i < pa.count; i++) { if (Number.isNaN(pa.getX(i)) || Number.isNaN(pa.getY(i)) || Number.isNaN(pa.getZ(i))) { badIdx = i; break; } }
            const morph = Object.fromEntries(Object.entries(this.morphAttributes ?? {}).map(([k, arr]) => [k, arr.map((m) => { let bad = -1; for (let i = 0; i < m.count; i++) if (Number.isNaN(m.getX(i)) || Number.isNaN(m.getY(i)) || Number.isNaN(m.getZ(i))) { bad = i; break; } return { count: m.count, interleaved: !!m.isInterleavedBufferAttribute, firstNaN: bad }; })]));
            window.__nanGeo.push({ t: +(performance.now() / 1000).toFixed(1), name: this.name || null, type: this.type, uuid: this.uuid.slice(0, 8), verts: pa?.count ?? null, firstNaN: first, positionNaNAt: badIdx, posLayout: pa ? { interleaved: !!pa.isInterleavedBufferAttribute, itemSize: pa.itemSize, stride: pa.data?.stride ?? null, offset: pa.offset ?? null, dataLen: (pa.data?.array ?? pa.array)?.length ?? null, normalized: !!pa.normalized } : null, morph, morphRelative: !!this.morphTargetsRelative, drawRange: { ...this.drawRange }, attrs: Object.keys(this.attributes), userData: Object.keys(this.userData ?? {}).slice(0, 5), stack: (new Error().stack || '').split('\n').slice(2, 9).map((l) => l.trim().replace(/https?:\/\/[^/]+/, '')) }); } return r; }; } }
    // falls: any drop over 2.5 m between 250 ms samples, with where it started and what inside() said there (bed2: 11th floor → street on the walk to the bed)
    if (!window.__fallW) { window.__fallW = true; window.__falls = []; let prev = null; setInterval(() => { const T = window.__T74, P = T?.player?.pos; if (!P) return; const cur = { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2) };
      if (prev && prev.y - cur.y > 2.5) { let ins = null; try { ins = T.interiors?.inside?.(prev.x, prev.y, prev.z)?.interiorId ?? null; } catch {} window.__falls.push({ t: +(performance.now() / 1000).toFixed(1), from: [prev.x, prev.y, prev.z], to: [cur.x, cur.y, cur.z], insideAtFrom: ins, elevBusy: !!T.elevators?.busy }); }
      prev = cur; }, 250); }
    const dp = A?.dialogue?.play?.bind(A.dialogue); if (dp && !A.dialogue.__w) { A.dialogue.__w = true; A.dialogue.play = (script, line) => { const rec = window.__sayOpen; const t0 = performance.now() / 1000; const r = dp(script, line); if (rec) { rec.voice = r ? 'clip' : 'none'; Promise.resolve(r).then(() => { rec.audioS = +(performance.now() / 1000 - t0).toFixed(2); }); } return r; }; }
    const hn = A?.vehicles?.horn?.bind(A.vehicles); if (hn && !A.vehicles.__w) { A.vehicles.__w = true; A.vehicles.horn = (...a) => { const r = hn(...a); window.__hornCalls = (window.__hornCalls ?? 0) + 1; if (r !== false) { const t = +(performance.now() / 1000).toFixed(2); if (a[4]?.force) (window.__hornsForced ??= []).push(t); else window.__horns.push(t); } return r; }; } // audio d12f0124: only horns that sounded (horn() returns false when gated/deferred; a deferred one comes back through horn() when it sounds); forced = scripted
    if (m && !m.__failWrapped && typeof m.fail === 'function') { m.__failWrapped = true; window.__fails = window.__fails ?? []; const f = m.fail.bind(m); m.fail = (reason) => { const a = m.active; const g = window.__T74.gameplay?.g; window.__fails.push({ t: +(performance.now() / 1000).toFixed(1), mission: a?.def.id ?? null, objective: a ? `${a.idx}:${a.def.objectives[a.idx]?.id ?? ''}` : null, reason: String(reason), hp: g?.healthSys?.state?.(g.player?.id)?.hp ?? null, phase: g?.policeSys?.phase?.(g.player?.id) ?? null }); return f(reason); }; }
    if (!m || m.__linesWrapped) return !!m; m.__linesWrapped = true; window.__lines = []; const h = m.host;
    const ob = () => { const a = m.active; return a ? `${a.def.id}#${a.idx}` : null; };
    const say = h.say?.bind(h); if (say) h.say = (l, script) => { const rec = { t: +(performance.now() / 1000).toFixed(1), objective: ob(), scriptId: script ?? null, lineId: l?.id ?? null, speaker: l?.speaker ?? null, text: l?.text ?? '', heldS: null }; window.__lines.push(rec); window.__sayOpen = rec; const r = say(l, script); Promise.resolve(r).then(() => { rec.heldS = +(performance.now() / 1000 - rec.t).toFixed(1); if (window.__sayOpen === rec) window.__sayOpen = null; }); return r; };
    const choose = h.choose?.bind(h); if (choose) h.choose = (prompt, choices, last) => { const rec = { t: +(performance.now() / 1000).toFixed(1), objective: ob(), choice: (choices ?? []).map((c) => c.text), picked: null }; window.__lines.push(rec); const r = choose(prompt, choices, last); Promise.resolve(r).then((v) => { rec.picked = v; }); return r; };
    return true; });
  const drainLines = async (all = false) => { const L = await ev((all) => { const x = window.__lines ?? []; const now = performance.now() / 1000; const done = (r) => all || r.heldS != null || r.picked != null || now - r.t > 120; window.__lines = x.filter((r) => !done(r)); return x.filter(done); }, all); if (Array.isArray(L) && L.length) try { fs.appendFileSync(linesFile, L.map((x) => JSON.stringify(x)).join('\n') + '\n'); } catch {} };
  // engine's own record of every line's ending (batch 8 __T74.lines), saved as it grows: independent of the wrapper above
  const endsFile = path.join(OUT, 'line_endings.jsonl'); try { fs.writeFileSync(endsFile, ''); } catch {}
  let endsSeen = 0;
  const failsFile = path.join(OUT, 'fails.jsonl'); try { fs.writeFileSync(failsFile, ''); } catch {}
  const drainFails = async () => { const L = await ev(() => { const x = window.__fails ?? []; window.__fails = []; return x; }); if (Array.isArray(L) && L.length) { for (const f of L) log(`MISSION FAIL ${f.mission} at ${f.objective}: ${f.reason} (hp ${f.hp}, police ${f.phase})`); try { fs.appendFileSync(failsFile, L.map((x) => JSON.stringify(x)).join('\n') + '\n'); } catch {} } };
  const drainEnds = async () => { const L = await ev((n) => (Array.isArray(window.__T74?.lines) ? window.__T74.lines.slice(n) : []), endsSeen); if (Array.isArray(L) && L.length) { endsSeen += L.length; try { fs.appendFileSync(endsFile, L.map((x) => JSON.stringify(x)).join('\n') + '\n'); } catch {} } };
  let hangProbed = false, noAnswer = 0;
  const diag = []; let lastRaf = 0, lastLong = 0, lastLongMs = 0;
  const diagFile = path.join(OUT, 'diag.jsonl');
  const sampleDiag = async () => {
    try { await wrapLines(); await drainLines(); await drainEnds(); await drainFails(); } catch {}
    const t = +el().toFixed(0), rss = chromeRssMb();
    const d = await Promise.race([
      p.evaluate(() => { const D = window.__diag ?? {}, m = performance.memory ?? {}, T = window.__T74, r = T?.renderer?.info; const o = T?.missions?.active; const out = { prof: (() => { try { return T?.prof?.top?.(10) ?? null; } catch { return null; } })(), raf: D.raf, long: D.long, longMs: D.longMs, maxLong: D.maxLong, heap: m.usedJSHeapSize ? Math.round(m.usedJSHeapSize / 1048576) : null, heapTotal: m.totalJSHeapSize ? Math.round(m.totalJSHeapSize / 1048576) : null, geo: r?.memory?.geometries ?? null, tex: r?.memory?.textures ?? null, obj: o ? `${o.def.id}#${o.idx}` : null, actors: T?.gameplay?.g?.actors?.size ?? null, agents: T?.gameplay?.g?.ai?.agents?.size ?? null, gpErrors: T?.gameplay?.g?.frameErrors ? Object.fromEntries([...T.gameplay.g.frameErrors].slice(0, 3)) : null, frameGuard: (() => { const e = T?.frameGuard?.errors; if (!e) return null; try { return JSON.parse(JSON.stringify(e instanceof Map ? Object.fromEntries(e) : e)); } catch { return String(e).slice(0, 120); } })() }; D.maxLong = 0; return out; }).catch((e) => ({ err: e.message.slice(0, 80) })),
      new Promise((r) => setTimeout(() => r({ err: 'no answer in 20 s' }), 20000)),
    ]);
    const row = { t, rss, rssBy: chromeRssBy(), shots: shotN, ...d };
    // a hung page (dr5-dr7: no answer while RSS climbs ~100 MB/s): pause it over CDP once and keep the JS call stack.
    // The inspector interrupts a running JS loop; a native loop shows as no pause in 10 s.
    // fh25 (eb95f5dc, default quality): a single 20-43 s native task outlasted the 20 s diag; the pause the probe queued
    // landed when it ended and nothing resumed it: the bot froze the page for 2 h. Now: probe only after three straight
    // no-answers, resume on every pause however late, and disable the debugger after the probe.
    noAnswer = d.err && /no answer/.test(d.err) ? noAnswer + 1 : 0;
    if (noAnswer >= 3 && !hangProbed) { hangProbed = true;
      const out = { t, rss, paused: false };
      try { const cdp = await p.context().newCDPSession(p);
        let first = true;
        const got = new Promise((res) => cdp.on('Debugger.paused', (e) => { if (first) { first = false; res(e); } else cdp.send('Debugger.resume').catch(() => {}); }));
        await Promise.race([cdp.send('Debugger.enable'), sleep(10000)]); await Promise.race([cdp.send('Debugger.pause'), sleep(10000)]);
        const e = await Promise.race([got, sleep(10000).then(() => null)]);
        if (e) { out.paused = true; out.reason = e.reason; out.frames = e.callFrames.slice(0, 40).map((f) => ({ fn: f.functionName || '(anon)', url: (f.url || '').split('/').pop(), line: f.location.lineNumber + 1, col: f.location.columnNumber + 1 }));
          try { const sc = await cdp.send('Debugger.getScriptSource', { scriptId: e.callFrames[0].location.scriptId }); const L = sc.scriptSource.split('\n')[e.callFrames[0].location.lineNumber] ?? ''; const c = e.callFrames[0].location.columnNumber; out.source0 = L.slice(Math.max(0, c - 300), c + 300); } catch {}
          await cdp.send('Debugger.resume').catch(() => {}); }
        // a late pause must not stick: resume (listener above) and drop the debugger; disabling also resumes
        await Promise.race([cdp.send('Debugger.disable'), sleep(10000)]).catch(() => {});
        if (!e) { out.late = 'pause request may land later; Debugger.disable sent and the session resumes any pause'; setTimeout(() => { cdp.send('Debugger.resume').catch(() => {}); cdp.send('Debugger.disable').catch(() => {}); }, 120000); }
      } catch (err) { out.err = String(err); }
      try { fs.writeFileSync(path.join(OUT, 'hang_stack.json'), JSON.stringify(out, null, 1)); } catch {}
      log(`  (hang probe: ${out.paused ? `paused in ${out.frames?.slice(0, 4).map((f) => `${f.fn}@${f.url}:${f.line}`).join(' < ')}` : `no pause (${out.err ?? 'native or blocked'})`})`);
    }
    if (d.raf != null) { row.fps = +((d.raf - lastRaf) / 60).toFixed(1); row.longN = d.long - lastLong; row.longSumMs = Math.round(d.longMs - lastLongMs); lastRaf = d.raf; lastLong = d.long; lastLongMs = d.longMs; }
    diag.push(row); try { fs.appendFileSync(diagFile, JSON.stringify(row) + '\n'); } catch {}
  };
  try { fs.writeFileSync(diagFile, ''); } catch {}
  const diagTimer = setInterval(() => { void sampleDiag(); }, Number(process.env.BOT_DIAG_S ?? 60) * 1000);
  try {
  await p.goto(`${BASE}${QS()}`, { timeout: 180000 });
  const titled = await p.waitForFunction(() => window.__T74 && window.__T74.screen === 'title', null, { timeout: 600000, polling: 2000 }).then(() => true).catch(() => false);
  await wrapLines();
  await sleep(2500);
  await step('title', titled, `backend ${await ev(() => window.__T74?.backend)}; contextLost ${JSON.stringify(await ev(() => window.__T74?.contextLost ?? null).catch(() => null))}`);
  // the menu's own button, clicked from inside the page (the title warm can keep the main thread busy), as newgame.ts does
  const ngErr0 = ngFails.length;
  await p.getByText(/^new game$/i).first().waitFor({ timeout: 600000 }).catch(() => {});
  const clicked = await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => /^new game$/i.test(x.textContent.trim())); if (!b) return false; b.click(); return true; });
  // fh16-21 judged this 3 s after the click, on the load card (date, time, place, progress bar: luminance 3 by design);
  // wait for the scene itself and say how long the card held. Player start: newgame.ts's pass = castReady:ready and an
  // opening mark inside NG_BUDGET_S, no GL_INVALID / device lost / page error.
  const tClick = Date.now();
  const ngState = () => ev(() => { const T = window.__T74, m = (T.load?.marks ?? []).map((x) => x[0]); return { ready: m.includes('castReady:ready'), opening: m.includes('cutscene') || m.includes('ui:play') || m.includes('playable'), screen: T.screen }; });
  let ng = null;
  while (Date.now() - tClick < (PLAYER_START ? NG_BUDGET_S : 600) * 1000) { await sleep(5000); const s = await ngState(); if (s && !s.__err) { ng = s; if (s.ready && s.opening && ['cutscene', 'play'].includes(s.screen)) break; } }
  const ngSecs = ((Date.now() - tClick) / 1000).toFixed(0);
  const ngMarks = await ev(() => (window.__T74.load?.marks ?? []).filter((x) => /castReady|warm-arrival|new-game|cutscene|ui:|playable/.test(x[0])).map((x) => `${x[0]} @${(x[1] / 1000).toFixed(1)}s`));
  const ngNew = ngFails.slice(ngErr0);
  const intro = !!clicked && !!ng?.ready && !!ng?.opening && ['cutscene', 'play'].includes(ng?.screen) && (!PLAYER_START || ngNew.length === 0);
  await sleep(1500);
  await step(PLAYER_START ? 'New game (player start: no quality/dpr override)' : 'intro scene', intro, `${clicked ? 'menu New game clicked' : 'NO New game button'}; card held ${ngSecs} s wall (budget ${PLAYER_START ? NG_BUDGET_S : 600}); castReady ${ng?.ready ? 'ready' : 'NOT ready'}; opening ${ng?.opening ? 'yes' : 'no'}; screen ${ng?.screen}; quality ${await ev(() => window.__T74.quality)}${ngNew.length ? `; ${ngNew.slice(0, 3).join(' | ')}` : ''}; marks ${Array.isArray(ngMarks) ? ngMarks.join(', ') : '(busy)'}`, intro ? {} : { owner: 'engine' });
  if (!intro && PLAYER_START && !['cutscene', 'play'].includes(ng?.screen)) { const extra = await p.waitForFunction(() => ['cutscene', 'play'].includes(window.__T74.screen), null, { timeout: 600000, polling: 2000 }).then(() => true).catch(() => false); log(`  (past the budget: opening ${extra ? `reached ${((Date.now() - tClick) / 1000).toFixed(0)} s after the click` : 'never reached'})`); }
  await handleModals();
  const inPlay = await p.waitForFunction(() => window.__T74.screen === 'play', null, { timeout: 600000, polling: 2000 }).then(() => true).catch(() => false);
  await lock();
  // engine f0202f49: where New game -> play spent its time (castReady factory/lead/heads/crowd, ui card/cutscene/play)
  const loadMarks = await ev(() => { const T = window.__T74; let cr = null; try { cr = T.castReady?.(); } catch {} return { castReady: cr, marks: T.load?.marks ?? null, text: (() => { try { return T.load?.text?.() ?? null; } catch { return null; } })() }; }).catch(() => null);
  try { fs.writeFileSync(path.join(OUT, 'load_marks.json'), JSON.stringify(loadMarks, null, 1)); } catch {}
  await step('in play', inPlay, `pointer lock ${await ev(() => !!document.pointerLockElement)}; load ${JSON.stringify(loadMarks?.marks ?? null).slice(0, 600)}`);
  // BOT_SCENARIO=drive: straight to Delroy's cab job ('Pick up the fare': the driving objectives), by debug
  if (process.env.BOT_SCENARIO === 'descent') {
    // engine bc956dff (grounded down-velocity -1.5 -> -0.3 m/s for the subway ramp): walk off a kerb and down the BMT
    // well at 23rd St; per frame: y, ground gap (a ray from just under the feet), game t. Flag a float (gap > 0.06 m for
    // more than 0.15 game s) or a bounce (y rising > 0.03 m on the way down).
    const legs = [{ name: 'kerb, Broadway side of 23rd St', from: [36, -40], to: [46, -40] }, { name: 'BMT well (40.4, -43.6), open west end to the landing', from: [37.0, -43.6], to: [42.2, -43.6] }];
    for (const L of legs) {
      await ev((f) => { const T = window.__T74; T.player.teleport(f[0], T.player.pos.y + 1.5, f[1], 0); }, L.from); await waitGame(2.5);
      await ev(() => { const T = window.__T74, R = T.RAPIER, W = T.physics?.world; window.__desc = []; const tick = () => { if (!window.__descOn) return; const P = T.player.pos; let gap = null;
          try { const hit = W?.castRay?.(new R.Ray({ x: P.x, y: P.y - 0.01, z: P.z }, { x: 0, y: -1, z: 0 }), 4, true); gap = hit ? +((hit.timeOfImpact ?? hit.toi ?? 0) - (T.player.footDrop ?? 0)).toFixed(3) : 4; } catch {} // engine a49a6777: the drawn foot drops by footDrop (capsule round on a ramp)
          // oversight (4d9ac4b7): per frame, hands in the body's own frame (an arm snap on entry) and whether head and both feet
          // are inside the camera frame (the well's feet-out-of-frame camera)
          let hands = null, frame = null;
          try { const B = T.body?.object, V = window.__descV ?? (window.__descV = new T.THREE.Vector3());
            if (B) { B.updateMatrixWorld(); const loc = (n) => { const b = B.getObjectByName(n); if (!b) return null; b.getWorldPosition(V); B.worldToLocal(V); return [+V.x.toFixed(3), +V.y.toFixed(3), +V.z.toFixed(3)]; };
              hands = [loc('hand_l'), loc('hand_r')];
              const cam = T.camera; const inF = (n) => { const b = n === 'head' ? (B.getObjectByName('head') ?? B.getObjectByName('Head') ?? B.getObjectByName('neck_01')) : B.getObjectByName(n); if (!b) return null; b.getWorldPosition(V); V.project(cam); return V.z < 1 && Math.abs(V.x) <= 1 && Math.abs(V.y) <= 1 ? 1 : 0; };
              frame = [inF('head'), inF('foot_l'), inF('foot_r')]; } } catch {}
          window.__desc.push([+(T.gameplay?.g?.time ?? 0).toFixed(3), +P.x.toFixed(2), +P.y.toFixed(3), +P.z.toFixed(2), gap, hands, frame]); requestAnimationFrame(tick); }; window.__descOn = true; requestAnimationFrame(tick); });
      const [x, z] = await pos(); const err = wrap(Math.atan2(L.to[0] - x, L.to[1] - z) - await camYaw()); if (Math.abs(err) > 0.05) await look(-err / LOOK_K);
      await holdGame('w', 6, () => ev((t) => { const P = window.__T74.player.pos; return Math.hypot(P.x - t[0], P.z - t[1]) < 0.8; }, L.to));
      await waitGame(1.5);
      const rows = await ev(() => { window.__descOn = false; return window.__desc; });
      let floatS = 0, worstFloat = 0, runStart = null, bounces = 0, prevY = null, minY = Infinity, maxGap = 0;
      for (const [t, , y, , gap] of rows) { if (gap !== null) maxGap = Math.max(maxGap, gap); if (gap !== null && gap > 0.06) { if (runStart === null) runStart = t; worstFloat = Math.max(worstFloat, t - runStart); } else runStart = null;
        if (prevY !== null && y > minY + 0.03 && y > prevY + 0.01 && minY < rows[0][2] - 0.05) bounces++; minY = Math.min(minY, y); prevY = y; }
      floatS = +worstFloat.toFixed(2);
      try { fs.writeFileSync(path.join(OUT, `descent_${legs.indexOf(L)}.json`), JSON.stringify({ leg: L, cols: ['t', 'x', 'y', 'z', 'gap', 'hands body-local [l, r]', 'in frame [head, foot_l, foot_r]'], rows }, null, 0)); } catch {}
      const drop = rows.length ? +(rows[0][2] - Math.min(...rows.map((r) => r[2]))).toFixed(2) : null;
      // arm snap: the largest single-frame jump of either hand in the body's frame, with its game time from the leg's start
      const jumps = []; for (let i = 1; i < rows.length; i++) { const a = rows[i - 1][5], b = rows[i][5]; if (!a || !b) continue; for (const h of [0, 1]) if (a[h] && b[h]) { const dd = Math.hypot(b[h][0] - a[h][0], b[h][1] - a[h][1], b[h][2] - a[h][2]); jumps.push({ t: +(rows[i][0] - rows[0][0]).toFixed(2), dt: +(rows[i][0] - rows[i - 1][0]).toFixed(3), hand: h ? 'r' : 'l', m: +dd.toFixed(3) }); } }
      jumps.sort((p1, p2) => p2.m - p1.m);
      const fr = rows.filter((r) => Array.isArray(r[6])), feetOut = fr.filter((r) => r[6][1] === 0 || r[6][2] === 0).length, headOut = fr.filter((r) => r[6][0] === 0).length;
      // ds4: the walk cycle alone moves a hand ~0.3-0.4 m per 0.1 s frame (p90 0.29 m on the flat kerb), so a fixed threshold
      // flagged ordinary arm swing; a snap is an outlier against this leg's own cycle (> 1.6x its p90, and > 0.25 m)
      const p90 = jumps.length ? [...jumps].map((j) => j.m).sort((a1, b1) => a1 - b1)[Math.floor(jumps.length * 0.9)] : 0;
      const snap = jumps[0] && jumps[0].m > Math.max(0.25, 1.6 * p90) && jumps[0].dt <= 0.25;
      await step(`descent: ${L.name}`, rows.length > 5 && floatS <= 0.15 && bounces === 0, `${rows.length} frames; dropped ${drop} m; longest airborne ${floatS} game s (gap > 0.06 m); max gap ${maxGap.toFixed(2)} m; bounces ${bounces}; in frame per frame: feet out ${feetOut}/${fr.length}, head out ${headOut}/${fr.length}; biggest hand jumps ${JSON.stringify(jumps.slice(0, 3))} (leg p90 ${p90?.toFixed?.(3)} m); descent_${legs.indexOf(L)}.json`, { owner: 'engine (player grounding, bc956dff)' });
      const st = steps.at(-1); if (st) { if (feetOut) st.issues.push({ owner: 'engine (camera)', what: `feet out of frame on ${feetOut}/${fr.length} frames of the ${L.name} leg` }); if (snap) st.issues.push({ owner: 'characters/engine (anim)', what: `arm snap: hand_${jumps[0].hand} jumped ${jumps[0].m} m in ${jumps[0].dt} game s at +${jumps[0].t} s` }); for (const i of st.issues.slice(-2)) log(`  [${i.owner}] ${i.what}`); }
    }
  }
  if (process.env.BOT_SCENARIO === 'drive') {
    // M3 'Hack' as a player meets it (dr2: missions.begin() made it 'active', and MissionRuntime places a talk-start
    // giver only while his mission is 'available' (MissionRuntime.ts:257), so Delroy never appeared). Rig only the date
    // and hour (its window: 1974-06-24+, 19:00-23:00) and set the auto-started M1 aside; then walk up and talk.
    const rig = await ev(() => { const T = window.__T74, m = T.missions, d = m.missions.get('mission.hack'); if (!d) return { ok: false, why: 'no mission.hack' };
      if (m.active) { try { m.fail('bot drive scenario: M1 set aside to reach M3'); } catch (e) { return { ok: false, why: `fail(): ${e}` }; } }
      T.worldClock.date = d.requires?.dateRange?.[0] ?? '1974-06-24'; T.worldClock.minutes = 19 * 60 + 30;
      const ref = d.start?.at ?? d.start?.marker; let at = null; try { at = m.where?.(ref) ?? m.resolve?.(ref); } catch {}
      if (!at) return { ok: false, why: `no position for ${ref}` };
      // 25 m off, so the walk-up and the talk are the player's own
      T.player.teleport(at.x + 25, (at.y ?? 0) + 0.5, at.z, T.player.heading ?? 0);
      return { ok: true, ref, at: [Math.round(at.x), Math.round(at.z)], date: T.worldClock.date, status: m.status('mission.hack') }; });
    await step('drive scenario: date and hour rigged for M3', !!rig?.ok && rig.status === 'available', `${JSON.stringify(rig)} (bot rig: clock only)`, rig?.ok ? {} : { owner: 'bot' });
    if (rig?.ok) {
      const g0 = await gameT(); let giver = null;
      while (!giver && (await gameT()) - g0 < 20) { await sleep(1000); giver = await ev(() => { let w = null; window.__T74.scene.traverse((o) => { if (!w && /^character:char\.delroy_tate/.test(o.name || '')) { const v = new window.__T74.THREE.Vector3(); o.getWorldPosition(v); w = [v.x, v.z]; } }); return w; }); }
      let notes = giver ? `Delroy placed at ${giver.map((v) => v.toFixed(0))}` : 'Delroy not placed within 20 game s';
      if (giver) { const w = await goTo(giver, 1.8, 90, null); notes += `; walked ${w.ok ? 'up' : `to ${w.d?.toFixed(1)} m`}`; 
        // stop beside him: at ~0.5 fps the walk ran on a frame or more past the 1.8 m mark (dr25: 2.4 m off, no prompt)
        for (let k = 0; k < 10; k++) { await waitGame(0.3); const [x, z] = await pos(), dd = Math.hypot(giver[0] - x, giver[1] - z); if (dd < 1.7) break; const err = wrap(Math.atan2(giver[0] - x, giver[1] - z) - await camYaw()); if (Math.abs(err) > 0.1) await look(-err / LOOK_K); await waitGame(0.15); await holdGame('w', 0.1); }
        { const [x, z] = await pos(); notes += ` (${Math.hypot(giver[0] - x, giver[1] - z).toFixed(1)} m)`; }
        notes += `; talk: ${await useContext(/talk|delroy|speak/i) ?? 'no talk prompt'}`; }
      await sleep(2000);
      const act = await ev(() => window.__T74.missions.active?.def.id ?? null);
      await step('drive scenario: M3 begun by talking to Delroy', act === 'mission.hack', `${notes}; active ${act}`, act === 'mission.hack' ? {} : { owner: giver ? 'engine (talk start)' : 'engine (giver placement)' });
    }
  }
  // the first minute: nobody should be after a man who has done nothing
  if (process.env.BOT_SCENARIO !== 'drive') { await p.keyboard.down('w'); await sleep(15000); await p.keyboard.up('w'); } // drive: he is with Delroy
  const wanted = await ev(() => { const g = window.__T74.gameplay?.g; const v = g?.searchView?.() ?? null; const reps = (g?.policeSys?.reports ?? []).map((r) => `${r.kinds.join('+')} (${r.precinct}, heat ${r.heat.toFixed(1)})`); const cc = g?.concealment?.(); return v && { phase: v.phase, tier: v.tierName, reps, gunShows: cc?.visible ?? [], tempF: g?.pc?.tempF }; });
  await step('first minute: not wanted', !!wanted && wanted.phase === 'none', `phase ${wanted?.phase}, ${wanted?.tier}; reports ${wanted?.reps?.join('; ') || 'none'}; visible ${wanted?.gunShows?.join(',') || 'nothing'} at ${wanted?.tempF}°F`, wanted && wanted.phase !== 'none' ? { owner: 'gameplay+narrative' } : {});
  // M1 must be startable from a new game: its time window vs the clock New game leaves you at
  const m1 = await ev(() => { const T = window.__T74, m = T.missions; const d = [...(m?.missions?.values() ?? [])].find((x) => x.number === 1 && x.kind !== 'side'); if (!d) return null; const c = T.gameplay?.g?.clock?.clock; const mins = T.missions.host?.clock?.().minutes ?? c?.minutes; return { id: d.id, status: m.status(d.id), window: d.requires?.timeWindow ?? null, date: d.requires?.dateRange?.[0] ?? null, clock: mins, note: d.start?.note ?? '' }; });
  const hhmm = (x) => (x == null ? '?' : `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(Math.floor(x % 60)).padStart(2, '0')}`);
  const m1ok = m1 && (m1.status === 'available' || m1.status === 'active'); // auto-start missions are already active by now
  const st = process.env.BOT_SCENARIO === 'drive' ? null : await step('new game: M1 can start', !!m1ok, m1 ? `${m1.id} ${m1.status}; window ${m1.window?.join('–')} vs new-game clock ${hhmm(m1.clock)}` : 'no M1', m1ok ? {} : { owner: 'engine (newGame should set the clock to M1\'s dusk start)' });
  if (!m1ok && st) st.issues.push({ owner: 'engine', what: `New game leaves the clock at ${hhmm(m1?.clock)}; M1 needs ${m1?.window?.join('–')} ("${(m1?.note || '').slice(0, 60)}")` });
  if (!m1ok && m1?.window && process.env.BOT_SCENARIO !== 'drive') {
    // carry on at M1's window with the engine's rig parameter, so the rest of the hour still gets played
    const [hh, mm] = m1.window[0].split(':').map(Number), at = `${String(hh).padStart(2, '0')}:${String(mm + 5).padStart(2, '0')}`;
    await p.goto(`${BASE}${QS(`time=${at}`)}`, { timeout: 180000 });
    await p.waitForFunction(() => window.__T74 && window.__T74.screen === 'title', null, { timeout: 600000, polling: 2000 }).catch(() => {});
    await sleep(2000); await p.getByText('New game', { exact: true }).first().click().catch(() => {}); await sleep(3000); await handleModals();
    await p.waitForFunction(() => window.__T74.screen === 'play', null, { timeout: 600000, polling: 2000 }).catch(() => {}); await lock();
    await step(`restart at ${at} (rig ?time=)`, (await screen()) === 'play', 'to test the rest of the hour');
  }

  const restedFor = new Set();
  // sleep until the next main mission's window opens: to the lead's bed (debug placement: the bot doesn't ride the
  // elevator), the use key ('Sleep'), UI's sleep menu stepped to the window's hour, then check the clock and the mission
  // the elevator, as a player takes it: to the doors on this floor, the use key, the floor nearest `y` in the choice
  const rideElevatorTo = async (y, label = null) => {
    // outside every building (fh16 M2.2: Night Desk's marker is on the street, then 'Check on Mr. Hollis, 11th floor'):
    // in through the nearest door first, as a player would, then look for the elevator
    { const out = await ev(() => { const T = window.__T74, P = T.player.pos; try { return !T.interiors?.inside?.(P.x, P.y + 1, P.z); } catch { return false; } });
      if (out) { const near = await ev(() => { const g = window.__T74.gameplay?.g, P = window.__T74.player.pos; if (!g?.doors) return null; const S = g.doors.chunkSize ?? 200; let best = null, bd = 40; for (let i = Math.floor(P.x / S) - 1; i <= Math.floor(P.x / S) + 1; i++) for (let j = Math.floor(P.z / S) - 1; j <= Math.floor(P.z / S) + 1; j++) for (const d of (g.doors.doorsForChunk?.(i, j) ?? [])) { const k = Math.hypot(d.x - P.x, d.z - P.z); if (k < bd && /^interior\./.test(d.id)) { bd = k; best = d.id; } } return best; });
        if (near) { const w = await walkInThrough(near); log(`  (elevator step: outside, in through ${near}: ${w})`); } else log('  (elevator step: outside, no interior door within 40 m)'); } }
    // retrace the way he came from the elevator, if he is on that floor (the corridors defeat a straight line)
    { const py = await ev(() => window.__T74.player.pos.y); if (floorCrumbs.length > 1 && Math.abs(floorCrumbs[0][2] - py) < 1.5) { const n = floorCrumbs.length; for (let i = n - 1; i >= 0; i--) await goTo([floorCrumbs[i][0], floorCrumbs[i][1]], 0.8, 20, null); const [x, z] = await pos(); log(`  (elevator: retraced ${n} crumbs, ${Math.hypot(floorCrumbs[0][0] - x, floorCrumbs[0][1] - z).toFixed(1)} m from where he left the car)`); floorCrumbs.length = 0; } else log(`  (elevator: no crumbs on this floor: ${floorCrumbs.length} crumbs, crumb y ${floorCrumbs[0]?.[2]?.toFixed?.(1) ?? '-'}, he is at y ${py.toFixed(1)})`); }
    // no bank where he stands (inside() is null in parts of the lobby): walk to the nearest live shaft's doors first
    if (!(await ev(() => (window.__T74.elevators?.d?.banks?.() ?? []).length))) {
      const shaft = await ev(() => { const T = window.__T74, I = T.interiors, P = T.player.pos; let best = null; for (const id of (I?.live?.keys?.() ?? [])) for (const m of (I.movers?.(id) ?? [])) { const fx = -Math.sin(m.yaw ?? 0), fz = -Math.cos(m.yaw ?? 0), r = (m.d ?? 2) / 2 + 0.7, sx = m.x + fx * r, sz = m.z + fz * r, d = Math.hypot(sx - P.x, sz - P.z); if (!best || d < best.d) best = { id, stand: [sx, sz], d }; } return best; });
      if (shaft) await goTo(shaft.stand, 0.8, 90, null);
    }
    const bank = await ev(([y, label]) => { const T = window.__T74, E = T.elevators, P = T.player.pos; const banks = E?.d?.banks?.() ?? []; let best = null;
      for (const b of banks) { const from = b.stops.reduce((bi, s, i) => Math.abs(s.y - P.y) < Math.abs(b.stops[bi].y - P.y) ? i : bi, 0); const byLabel = label == null ? -1 : b.stops.findIndex((s) => String(s.label).trim() === String(label)); if (label != null && byLabel < 0) continue; const to = byLabel >= 0 ? byLabel : b.stops.reduce((bi, s, i) => Math.abs(s.y - y) < Math.abs(b.stops[bi].y - y) ? i : bi, 0);
        const fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw), r = b.d / 2 + 0.7, sx = b.x + fx * r, sz = b.z + fz * r, d = Math.hypot(sx - P.x, sz - P.z);
        if (!best || d < best.d) best = { id: b.id, stand: [sx, sz], d, from, to, label: b.stops[to].label, fromY: b.stops[from].y, toY: b.stops[to].y, n: b.stops.length }; }
      return best; }, [y, label]);
    if (!bank) { const seen = await ev(() => { const T = window.__T74, P = T.player.pos; let ins = null; try { ins = T.interiors?.inside?.(P.x, P.y + 1, P.z)?.interiorId ?? null; } catch {} return { at: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)], inside: ins, banks: (T.elevators?.d?.banks?.() ?? []).map((b) => ({ id: b.id, stops: b.stops.map((s) => String(s.label)) })) }; });
      return { ok: false, notes: `no elevator bank${label != null ? ` with a stop '${label}'` : ''} in this interior (${JSON.stringify(seen)})` }; }
    if (bank.from === bank.to) return { ok: true, notes: `already on the bed's floor (${bank.label})` };
    const g = await goTo(bank.stand, 0.6, 60, null);
    let prompt = null;
    // nudge onto the stand point (engine REACH is 1.1 m), checking after every nudge including the last (fh21 nudged
    // into reach on the 8th and never looked again; the HUD showed 'Take the elevator' in the step's own capture)
    let ds = null;
    for (let k = 0; k <= 8 && !prompt; k++) { prompt = await ev(() => window.__T74.elevators?.prompt?.() ?? null); if (prompt || k === 8) break; const [x, z] = await pos(); ds = Math.hypot(bank.stand[0] - x, bank.stand[1] - z); const err = wrap(Math.atan2(bank.stand[0] - x, bank.stand[1] - z) - await camYaw()); if (Math.abs(err) > 0.1) await look(-err / LOOK_K); await p.keyboard.down('w'); await sleep(ds < 1.5 ? 110 : 200); await p.keyboard.up('w'); await sleep(300); }
    if (!prompt) { const st = await ev(() => { const P = window.__T74.player.pos; return [P.x, P.y, P.z]; }); return { ok: false, notes: `elevator ${bank.id}: no prompt at the doors (elevator phase ${await ev(() => window.__T74.elevators?.phase?.k ?? '?')}, busy ${await ev(() => !!window.__T74.elevators?.busy)}; walk ${g.ok ? 'reached' : `${g.d?.toFixed(1)} m short${g.cap ? ', run cap reached before the walk' : ''}`}; last ${ds?.toFixed(2) ?? '-'} m from the stand point, y ${st[1].toFixed(2)} vs stop ${bank.fromY.toFixed(2)})` }; }
    await tap('e'); await sleep(1200);
    let picked = null;
    if (bank.n > 2) {
      // the floor choice (UI's choice list): the button whose text is the stop's label
      picked = await ev((label) => { const bs = [...document.querySelectorAll('.u-choices .ch-btn, .u-choices button')]; const b = bs.find((x) => x.textContent.trim().replace(/^\d+\.?\s*/, '') === label || x.textContent.trim().endsWith(label)); if (b) { b.click(); return b.textContent.trim(); } return bs.map((x) => x.textContent.trim()).join('|') || null; }, bank.label);
      if (!picked || picked.includes('|')) return { ok: false, notes: `elevator ${bank.id}: '${prompt}', floor ${bank.label} not in the choice (${picked})` };
    }
    for (let k = 0; k < 20; k++) { await sleep(500); if (!(await ev(() => window.__T74.elevators?.busy ?? false))) break; }
    const yNow = await ev(() => window.__T74.player.pos.y);
    const ok = Math.abs(yNow - bank.toY) < 1.2;
    return { ok, notes: `elevator ${bank.id}: '${prompt}' → ${bank.label} (y ${bank.fromY.toFixed(1)} → ${yNow.toFixed(1)})${ok ? '' : ` did not arrive (elevator phase ${await ev(() => window.__T74.elevators?.phase?.k ?? '?')}, busy ${await ev(() => !!window.__T74.elevators?.busy)}, choice picked ${JSON.stringify(picked ?? null)})`}` };
  };
  const squareUp = async (ref) => {
    const d = await ev((ref) => { const g = window.__T74.gameplay?.g, P = window.__T74.player.pos; if (!g?.doors) return null; const S = g.doors.chunkSize ?? 200; for (let i = Math.floor(P.x / S) - 2; i <= Math.floor(P.x / S) + 2; i++) for (let j = Math.floor(P.z / S) - 2; j <= Math.floor(P.z / S) + 2; j++) for (const d of (g.doors.doorsForChunk?.(i, j) ?? [])) if (d.id === ref) return { x: d.x, z: d.z, yaw: d.yaw ?? 0, px: P.x, pz: P.z }; return null; }, ref);
    if (!d) return 'no door';
    const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), side = Math.sign((d.px - d.x) * nx + (d.pz - d.z) * nz) || 1;
    const out = [d.x + nx * side * 1.6, d.z + nz * side * 1.6], inn = [d.x - nx * side * 1.8, d.z - nz * side * 1.8];
    const r = await goTo(out, 0.5, 60, null);
    const [x, z] = await pos(); const err = wrap(Math.atan2(inn[0] - x, inn[1] - z) - await camYaw()); if (Math.abs(err) > 0.05) await look(-err / LOOK_K);
    await useContext(/door/).catch(() => {});
    const insideNow = () => ev(() => { const T = window.__T74, P = T.player.pos; return !!T.interiors?.inside?.(P.x, P.y, P.z); });
    await holdGame('w', 3, insideNow);
    return `squared up ${r.ok ? '' : `(${r.d?.toFixed(1)} m off the line) `}and walked in along the door's normal`;
  };
  const walkInThrough = async (ref) => {
    const door = await ev((ref) => { const g = window.__T74.gameplay?.g, P = window.__T74.player.pos; if (!g?.doors) return null; const S = g.doors.chunkSize ?? 200; for (let i = Math.floor(P.x / S) - 2; i <= Math.floor(P.x / S) + 2; i++) for (let j = Math.floor(P.z / S) - 2; j <= Math.floor(P.z / S) + 2; j++) for (const d of (g.doors.doorsForChunk?.(i, j) ?? [])) if (d.id === ref) return [d.x, d.z]; return null; }, ref);
    if (!door) return 'door not found nearby';
    const r = await goTo(door, 1.2, 180, null);
    await useContext(/door/);
    if (!(await ev(() => { const T = window.__T74, P = T.player.pos; try { return !!T.interiors?.inside?.(P.x, P.y + 1, P.z); } catch { return false; } }))) await squareUp(ref);
    const inside = () => ev(() => { const T = window.__T74, P = T.player.pos; return !!T.interiors?.inside?.(P.x, P.y, P.z); });
    let ok = await inside();
    if (!ok) { const [x, z] = await pos(); const err = wrap(Math.atan2(door[0] - x, door[1] - z) - await camYaw()); if (Math.abs(err) > 0.05) await look(-err / LOOK_K); await holdGame('w', 8, inside); ok = await inside(); }
    return `${r.ok ? 'reached the door' : `${r.d?.toFixed(0)} m short`}, ${ok ? 'inside' : 'not inside'}`;
  };
  const sleepToNextWindow = async () => {
    const next = await ev(() => { const T = window.__T74, m = T.missions; const c = m.host.clock(); const ds = [...m.missions.values()].filter((x) => x.kind !== 'side' && m.status(x.id) === 'locked').sort((a, b) => (a.number ?? 99) - (b.number ?? 99)); const d = ds[0]; return d ? { id: d.id, number: d.number, window: d.requires?.timeWindow ?? null, dates: d.requires?.dateRange ?? null, date: c.date, minutes: c.minutes } : null; });
    if (!next?.window) return { ok: false, notes: `no locked main mission with a time window (${JSON.stringify(next)})`, owner: 'narrative?' };
    const target = next.window[0], [th, tm] = target.split(':').map(Number);
    const label12 = `${((th + 11) % 12) + 1}:${String(tm).padStart(2, '0')} ${th < 12 ? 'AM' : 'PM'}`;
    let notes = `${next.id} needs ${next.window.join('–')} ${next.dates ? `from ${next.dates[0]}` : ''}; now ${next.date} ${Math.floor(next.minutes / 60)}:${String(Math.floor(next.minutes % 60)).padStart(2, '0')}`;
    // the lead's bed: try each bed marker in the interior he's in until the engine offers 'Sleep' (home check)
    const beds = await ev(() => { const T = window.__T74, I = T.interiors, P = T.player.pos; const ins = I?.inside?.(P.x, P.y, P.z); if (!ins) return { inside: null, beds: [] }; return { inside: ins.interiorId, beds: (I.markers(ins.interiorId) ?? []).filter((m) => m.type === 'bed').map((m) => [m.x, m.y, m.z, m.name ?? '']) }; });
    if (!beds.inside) {
      // outside (M1 can end on the street): back in through the door of the next mission's start interior, as a player would
      const ref = await ev((id) => { const d = window.__T74.missions.missions.get(id); const r = d?.start?.marker ?? d?.start?.at ?? null; return r && /^interior\./.test(r) ? r : 'interior.corwin_lobby'; }, next.id);
      const back = await walkInThrough(ref);
      notes += `; outside: back in through ${ref} (${back})`;
      Object.assign(beds, await ev(() => { const T = window.__T74, I = T.interiors, P = T.player.pos; const ins = I?.inside?.(P.x, P.y, P.z); if (!ins) return { inside: null, beds: [] }; return { inside: ins.interiorId, beds: (I.markers(ins.interiorId) ?? []).filter((m) => m.type === 'bed').map((m) => [m.x, m.y, m.z, m.name ?? '']) }; }));
      if (!beds.inside) return { ok: false, target, notes: `${notes}; still outside`, owner: 'bot' };
    }
    let atBed = null, how = '';
    // played: ride the elevator to the bed's floor and walk to it; the debug placement is only the fallback
    for (const b of beds.beds) {
      const ride = await rideElevatorTo(b[1]);
      how = ride.notes;
      if (ride.ok) {
        // breadcrumbs from the elevator to the bed (fh19: the walk back to the elevator went 12.6 m short in 9F's corridors)
        const crumbT = setInterval(async () => { try { const [x, z] = await pos(); const y = await ev(() => window.__T74.player.pos.y); const l = floorCrumbs.at(-1); if (!l || Math.hypot(l[0] - x, l[1] - z) > 1.5) floorCrumbs.push([x, z, y]); } catch {} }, 700);
        floorCrumbs.length = 0; { const [x, z] = await pos(); floorCrumbs.push([x, z, await ev(() => window.__T74.player.pos.y)]); }
        const r0 = await goTo([b[0], b[2]], 0.9, 90, null);
        clearInterval(crumbT);
        // last metre in short taps (at ~2 fps a held W stops short or overshoots; fh15 stopped 2.4 m away)
        for (let k = 0; k < 16; k++) { const [x, z] = await pos(); const dd = Math.hypot(b[0] - x, b[2] - z); if (dd <= 0.8) break; const err = wrap(Math.atan2(b[0] - x, b[2] - z) - await camYaw()); if (Math.abs(err) > 0.08) await look(-err / LOOK_K); await p.keyboard.down('w'); await sleep(Math.min(600, 150 + dd * 150)); await p.keyboard.up('w'); await sleep(400); }
        const restLog = []; for (let k = 0; k < 10 && !atBed; k++) { await sleep(400); const r = await ev(() => window.__T74.rest ?? null); const [x, z] = await pos(); restLog.push(`${Math.hypot(b[0] - x, b[2] - z).toFixed(1)}m:${r?.prompt ?? '-'}${r?.atHome ? '' : '(not home)'}`); if (r?.prompt === 'Sleep') atBed = { b, r, played: true }; else if (Math.hypot(b[0] - x, b[2] - z) > 1.0) { const err = wrap(Math.atan2(b[0] - x, b[2] - z) - await camYaw()); if (Math.abs(err) > 0.1) await look(-err / LOOK_K); await p.keyboard.down('w'); await sleep(200); await p.keyboard.up('w'); } else if (Math.hypot(b[0] - x, b[2] - z) < 0.5) { /* on top of the bed: step back off it, as a player stands beside it */ await p.keyboard.down('s'); await sleep(300); await p.keyboard.up('s'); } }
        how += `; at the bed: ${restLog.join(' ')}`;
        if (!atBed) how += `; why (engine's ask): ${await ev(() => { const T = window.__T74, P = T.player.pos, I = T.interiors; return JSON.stringify({ lead: T.party?.activeId ?? null, falls: (window.__falls ?? []).slice(-3), at: [P.x, P.y, P.z].map((v) => +v.toFixed(2)), live: [...(I?.live?.keys?.() ?? [])], inside: I?.inside?.(P.x, P.y + 1, P.z) ?? null, beds: (I?.markers?.('interior.corwin_lobby') ?? []).filter((m) => m.type === 'bed').map((m) => [m.x, m.y, m.z].map((v) => +v.toFixed(2))), rest: T.rest ?? null }); })}`;
        how += `; walked to the bed (${r0.ok ? 'reached' : `${r0.d?.toFixed(1)} m short`})`;
      }
      if (atBed) break;
      await ev((b) => { const T = window.__T74; T.player.teleport(b[0] + 0.6, b[1], b[2], T.player.heading ?? 0); }, b);
      await sleep(1500);
      const r = await ev(() => window.__T74.rest ?? null);
      if (r?.prompt === 'Sleep') { atBed = { b, r, played: false }; break; }
    }
    notes += `; ${beds.beds.length} bed(s) in ${beds.inside}; ${how}; ${atBed ? `'Sleep' offered at ${atBed.b[3] || 'a bed'}${atBed.played ? ' (played: elevator and walk)' : ' (placed by debug: the walk to the bed fell short)'}` : 'no bed offered Sleep'}`;
    if (!atBed) return { ok: false, target, notes, owner: 'engine (rest prompt / home)' };
    const before = await ev(() => { const c = window.__T74.missions.host.clock(); return `${c.date} ${c.minutes}`; });
    let nights = 0, after = null;
    while (nights < 3) {
    nights++;
    // a player told "not tonight" waits it out (fh12: police searching after Lefkowitz's call); the bot logs the
    // bed's own reason (restRefusal) and waits up to 5 min for the search to end before asking again
    { const w0 = Date.now(); let ref = await ev(() => window.__T74.gameplay?.g?.restRefusal?.() ?? (window.__T74.gameplay?.g?.canSleep?.() ? { why: window.__T74.gameplay.g.canSleep(), line: '(no restRefusal on this build)' } : null));
      if (ref) { notes += `; bed refused: ${ref.why} "${ref.line}"${ref.untilS ? ` (~${ref.untilS} s)` : ''}`; const gw0 = await gameT(); while (ref && ref.why === 'police' && (await gameT()) - gw0 < 300 && Date.now() - w0 < 1800000) { await sleep(5000); ref = await ev(() => { const G = window.__T74.gameplay?.g; return G?.canSleep?.() ? { why: G.canSleep() } : null; }); }
        notes += ref ? `; still refused after ${Math.round((await gameT()) - gw0)} s game (${Math.round((Date.now() - w0) / 1000)} s real; ${ref.why})` : `; waited ${Math.round((await gameT()) - gw0)} s game (${Math.round((Date.now() - w0) / 1000)} s real), then the bed allowed it`; } }
    await tap('e'); await sleep(1500);
    const menu = await ev(() => !!document.querySelector('.u-sleep .ts-go') || !!document.querySelector('.u-sleep'));
    if (!menu) return { ok: false, target, notes: `${notes}; E opened no sleep menu (screen ${await screen()})`, owner: 'ui+engine (SleepMenu)' };
    let shown = '';
    for (let i = 0; i < 26; i++) {
      shown = await ev(() => document.querySelector('.u-sleep .ts-time')?.textContent?.trim() ?? '');
      if (shown.replace(/\s+/g, ' ').toUpperCase().startsWith(label12.toUpperCase())) break;
      await ev(() => document.querySelector('.u-sleep .ts-arrow[aria-label="An hour later"]')?.click());
      await sleep(150);
    }
    notes += `; menu set to ${shown}`;
    // what gameplay's sleep() was asked and answered (fh8: 'sleep to 9:00 PM' moved the clock 17 min)
    await ev(() => { const G = window.__T74.gameplay?.g; if (G && !G.__sleepW) { G.__sleepW = true; const f = G.sleep.bind(G); window.__sleeps = []; G.sleep = (h, o) => { const before = { g: G.clock.clock.minutes, day: G.clock.clock.day, w: window.__T74.missions?.host?.clock?.()?.minutes }; const t0 = performance.now(); performance.mark('t74-sleep-start'); const r = f(h, o); const ms = +(performance.now() - t0).toFixed(1); performance.measure('t74-gameplay-sleep', 't74-sleep-start'); window.__sleeps.push({ h, ms, before, r, after: { g: G.clock.clock.minutes, day: G.clock.clock.day, w: window.__T74.missions?.host?.clock?.()?.minutes }, why: G.canSleep?.() }); return r; }; } });
    // perf (12-16): the 3-5 s stall at this step didn't reproduce early in a session; record what runs around the real UI
    // path, in place: long tasks and long-animation-frame script attribution from the click until 20 game s after
    await ev(() => { window.__sleepPerf = { lt: [], loaf: [], t0: performance.now() };
      try { const o1 = new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__sleepPerf.lt.push({ t: +(e.startTime - window.__sleepPerf.t0).toFixed(0), ms: +e.duration.toFixed(0) }); }); o1.observe({ type: 'longtask' }); window.__sleepPerf.o1 = o1; } catch {}
      try { const o2 = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 300) window.__sleepPerf.loaf.push({ t: +(e.startTime - window.__sleepPerf.t0).toFixed(0), ms: +e.duration.toFixed(0), block: +(e.blockingDuration ?? 0).toFixed(0), scripts: (e.scripts ?? []).sort((a, b) => b.duration - a.duration).slice(0, 5).map((x) => ({ ms: +x.duration.toFixed(0), fn: x.sourceFunctionName || x.invoker || '?', src: (x.sourceURL || '').split('/').pop() + ':' + (x.sourceCharPosition ?? ''), type: x.invokerType })) }); }); o2.observe({ type: 'long-animation-frame', buffered: true }); window.__sleepPerf.o2 = o2; } catch (e) { window.__sleepPerf.loafErr = String(e); } });
    await ev(() => document.querySelector('.u-sleep .ts-go')?.click());
    await sleep(4500); await handleModals(); await waitGame(20);
    { const sp = await ev(() => { const P = window.__sleepPerf; try { P.o1?.disconnect(); P.o2?.disconnect(); } catch {} return { lt: P.lt, loaf: P.loaf, loafErr: P.loafErr ?? null, memMb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }; }).catch((e) => ({ err: String(e) }));
      try { fs.writeFileSync(path.join(OUT, `sleep_perf_${Date.now()}.json`), JSON.stringify(sp, null, 1)); } catch {}
      const worst = (sp.loaf ?? []).sort((a, b) => b.ms - a.ms)[0]; log(`  (sleep perf: ${sp.lt?.length ?? 0} long tasks, max ${Math.max(0, ...(sp.lt ?? []).map((x) => x.ms))} ms; worst LoAF ${worst ? `${worst.ms} ms: ${JSON.stringify(worst.scripts?.slice(0, 2))}` : 'none'})`); }
    notes += `; sleep() calls ${JSON.stringify(await ev(() => (window.__sleeps ?? []).slice(-1)))}`;
    // fh9: sleep() was never called, so the rest action refused first: which rule, and the police picture
    notes += `; canSleep ${JSON.stringify(await ev(() => { const G = window.__T74.gameplay?.g; if (!G) return null; const id = G.player?.id; return { why: G.canSleep(), inMission: !!G.clock?.inMission, phase: id ? G.policeSys.phase(id) : null, reports: G.policeSys.reports.map((r) => ({ heat: +r.heat.toFixed(2), kinds: r.kinds, via: r.via ?? null, since: Math.round(r.sinceSighting ?? -1) })), atHome: !!G.pc?.atHome, toast: [...document.querySelectorAll('.u-note, .u-toast, [class*=toast]')].map((e) => e.textContent.trim()).filter(Boolean).slice(-2) }; }))}`;
    after = await ev((id) => { const T = window.__T74, m = T.missions, c = m.host.clock(); return { date: c.date, minutes: c.minutes, status: m.status(id), active: m.active?.def.id ?? null }; }, next.id);
    notes += `; night ${nights}: → ${after.date} ${Math.floor(after.minutes / 60)}:${String(Math.floor(after.minutes % 60)).padStart(2, '0')}, ${next.id} ${after.active === next.id ? 'active' : after.status}`;
    // the window is dated (M3 from 24 June): another night if the date hasn't come yet
    if (after.status !== 'locked' || after.active === next.id || !next.dates || after.date >= next.dates[0]) break;
    const still = await ev(() => window.__T74.rest?.prompt ?? null); if (still !== 'Sleep') { notes += `; not at the bed for night ${nights + 1} (${still})`; break; }
    }
    notes = notes.replace('; slept:', '; slept from ' + before + ':');
    return { ok: after.status === 'available' || after.status === 'active' || after.active === next.id, target, notes, owner: 'engine (clock) / narrative (window)' };
  };
  let lastKey = '', stallFor = 0;
  const stuckOn = new Map();
  let scenarioDone = false;
  while (Date.now() < deadline) {
    await handleModals();
    const o = await objective();
    if (!o) { await step('missions runtime', false, 'no mission runtime'); break; }
    if (o.none && !restedFor.has(o.statuses?.join())) {
      // between missions: the next one waits for its window (M2: 21:00 from 22 June). A player turns in: Teddy's bed in
      // Corwin 9F, the sleep menu, 'Until…' the window's hour (engine request 24: sleep reaches the world clock)
      restedFor.add(o.statuses?.join());
      const r = await sleepToNextWindow();
      await step(`sleep to the next window (${r.target ?? '?'})`, !!r.ok, r.notes, r.ok ? {} : { owner: r.owner ?? 'engine+ui (sleep)' });
      if (r.ok) continue;
    }
    if (o.none) { await step('next main mission', false, `none available: ${o.statuses?.join(', ')}`); break; }
    const num = o.number ?? 0;
    if (!o.start && num > 3) break;
    if (o.start && num > 3) break;
    const key = o.start ? `start:${o.mission}` : `${o.mission}#${o.idx}.${o.leg ?? 0}`;
    if (key === lastKey) { if (++stallFor > 2) { await step(`${o.mission} ${o.id ?? 'start'} stalled`, false, `no progress on "${o.text ?? ''}" (${o.type})`, { owner: 'gameplay?' }); if (o.target) await teleport(o.target); stallFor = 0; } }
    else { lastKey = key; stallFor = 0; }
    if (o.start) {
      // walk to the giver / start marker, then talk
      if (!o.target) { await step(`M${num} start`, false, `no start location for ${o.mission}`); break; }
      // a start inside a building (Night Desk: the Corwin lobby): in through its door as a player would, not a
      // straight line into the wall (fh14: '16 m short', then a debug teleport left him outside for M2.2)
      { const startRef = await ev((id) => { const d = window.__T74.missions.missions.get(id); const r = d?.start?.marker ?? d?.start?.at ?? null; return r && /^interior\./.test(r) ? r.split(':')[0] : null; }, o.mission);
        const inThere = startRef ? await ev((ref) => { const T = window.__T74, P = T.player.pos; try { return T.interiors?.inside?.(P.x, P.y + 1, P.z)?.interiorId === ref; } catch { return false; } }, startRef) : true;
        if (startRef && !inThere) { const w = await walkInThrough(startRef); await step(`M${num} start: into ${startRef}`, /inside/.test(w) && !/not inside/.test(w), w); }
        // in the building but on another floor (fh16: he wakes on 9F, Night Desk starts in the lobby): the elevator down first
        const ty = await ev((id) => { const m = window.__T74.missions, d = m.missions.get(id); const r = d?.start?.marker ?? d?.start?.at ?? null; try { const w = r ? m.where?.(r) ?? m.resolve?.(r) : null; return w?.y ?? null; } catch { return null; } }, o.mission);
        const py = await ev(() => window.__T74.player.pos.y);
        if (startRef && inThere && Math.abs(py - (ty ?? 0.8)) > 2.5) { const ride = await rideElevatorTo(ty ?? 0.8); await step(`M${num} start: elevator to the start's floor`, ride.ok, ride.notes); }
        // stand in the start interior 30 game s: an enter_interior start should begin here (fh23: MissionRuntime:260 tests
        // start.at ('loc.corwin_hotel') before start.marker, so from inside it never fires; engine told 12-16)
        if (startRef) { const isIn = () => ev((ref) => { const T = window.__T74, P = T.player.pos; try { return T.interiors?.inside?.(P.x, P.y, P.z)?.interiorId === ref; } catch { return false; } }, startRef);
          if (await isIn()) { const g0 = await gameT(); let st = null;
            while ((await gameT()) - g0 < 30) { await sleep(1000); st = await ev((id) => window.__T74.missions.status(id), o.mission); if (st === 'active') break; }
            const facts = await ev(() => { const T = window.__T74, P = T.player.pos; let hp = null; try { hp = T.missions.host.player(); } catch {} return { at: [+P.x.toFixed(1), +P.y.toFixed(2), +P.z.toFixed(1)], inside: T.interiors?.inside?.(P.x, P.y, P.z)?.interiorId ?? null, where: hp?.where ?? null, interior: hp?.interior ?? null }; });
            await step(`M${num} start: begins inside ${startRef}`, st === 'active', `stood ${((await gameT()) - g0).toFixed(0)} game s; status ${st}; ${JSON.stringify(facts)}`, st === 'active' ? {} : { owner: 'engine (MissionRuntime:260 start.at before start.marker)' }); } } }
      const r = await goTo(o.target, 5, 240, null);
      let notes = `walked to start (${r.ok ? 'reached' : `${r.d?.toFixed(0)} m short`})`;
      if (!r.ok) { await teleport(o.target); notes += '; skipped by teleport'; }
      if (o.type === 'talk') notes += `; context ${await useContext(/talk|greet/)}`;
      await sleep(2000); await handleModals();
      let started = await ev((id) => window.__T74.missions?.active?.def.id === id, o.mission);
      if (started !== true) {
        // it should have begun at its marker: a FAIL with the facts, then begin it by debug so the rest of the hour gets played
        const why = await ev((id) => { const m = window.__T74.missions, d = m.missions.get(id), hp = m.host.player(), at = m.where(d.start.at ?? d.start.marker); return { status: m.status(id), hostPlayer: [Math.round(hp.x), Math.round(hp.z)], body: [Math.round(window.__T74.player.pos.x), Math.round(window.__T74.player.pos.z)], at: at && [Math.round(at.x), Math.round(at.z)] }; }, o.mission);
        await step(`M${num} start: ${o.title}`, false, `${notes}; did not begin at its marker: ${JSON.stringify(why)}`, { owner: 'engine (mission start)' });
        await ev((id) => { const m = window.__T74.missions; m.begin(m.missions.get(id)); }, o.mission);
        await sleep(2000); started = await ev((id) => window.__T74.missions?.active?.def.id === id, o.mission);
        await step(`M${num} begun by debug`, started === true, 'missions.begin (bot fallback, not a player action)');
        continue;
      }
      await step(`M${num} start: ${o.title}`, r.ok && started, notes);
      continue;
    }
    if (o.done) { await sleep(2000); continue; }
    const label = `M${num}.${o.idx}${o.legs ? `.leg${o.leg + 1}/${o.legs}` : ''} ${o.type}: ${o.text.slice(0, 40)}`;
    // BOT_SCENARIO=m1fail (UI board 16): fail M1 mid-escort by debug, choose Carry on, and watch 12 s. Mayhew should be
    // released (no longer at the lead's side), no stale line should play, and M1 should not restart while Teddy stands still.
    if (process.env.BOT_SCENARIO === 'm1fail' && !scenarioDone && o.mission === 'mission.dusk_on_broadway' && o.type === 'escort' && (o.leg ?? 0) >= 1) {
      scenarioDone = true;
      const mayhew = () => ev(() => { const T = window.__T74, P = T.player.pos; let w = null; T.scene.traverse((x) => { if (!w && /^character:char\.carl_mayhew/.test(x.name || '')) { const v = new T.THREE.Vector3(); x.getWorldPosition(v); w = v; } }); const m = T.missions; const st = m.missions.get('mission.dusk_on_broadway'); const at = st && m.resolve?.(st.start.at ?? st.start.marker); return { d: w ? +Math.hypot(w.x - P.x, w.z - P.z).toFixed(1) : null, fromMark: w && at ? +Math.hypot(w.x - at.x, w.z - at.z).toFixed(1) : null, active: m.active ? `${m.active.def.id}#${m.active.idx}` : null, status: m.status('mission.dusk_on_broadway') }; });
      const before = await mayhew();
      await ev(() => window.__T74.missions.fail('bot test: forced fail (BOT_SCENARIO m1fail)'));
      await sleep(2500);
      const carry = await ev(() => { const b = document.querySelector('.mc-go') ?? document.querySelector('.rl-go'); if (b) { b.click(); return b.textContent.trim(); } const card = document.querySelector('.mc-btns'); return card ? `(card buttons: ${[...card.querySelectorAll('button')].map((x) => x.textContent.trim()).join('|')})` : null; });
      const linesBefore = await ev(() => (window.__lines ?? []).length);
      const samples = [];
      for (let k = 0; k < 6; k++) { await sleep(2000); samples.push(await mayhew()); }
      const linesAfter = await ev(() => (window.__lines ?? []).length);
      const last = samples.at(-1);
      const released = last.d === null || last.d > 6;
      const noRestart = samples.every((x) => !x.active);
      await step('M1 fail mid-escort (UI board 16)', released && noRestart && linesAfter === linesBefore, `before ${JSON.stringify(before)}; fail card: ${carry ?? 'no Carry on button'}; after 12 s: ${samples.map((x) => `${x.d ?? '-'}m/${x.fromMark ?? '-'}m from mark/${x.active ?? x.status}`).join(' ')}; new lines ${linesAfter - linesBefore}`, released ? {} : { owner: 'engine (MissionRuntime.fail keeps the companion)' });
      break;
    }
    let ok = true, notes = '';
    const before = Date.now();
    switch (o.type) {
      case 'dialogue': { for (let i = 0; i < 40 && (await objective())?.idx === o.idx && (await objective())?.mission === o.mission; i++) { await handleModals(); await sleep(1500); } notes = `dialogue ${((Date.now() - before) / 1000).toFixed(0)} s`; break; }
      case 'enter_vehicle': {
        // the cars a player can get into are the engine's (Driving.candidate: own cars, stopped non-police traffic, parked
        // cars); dr3 walked to a gameplay record in the road ('to the car (reached)', no car prompt)
        // a bound role (engine 35c6b2cd: vehicle_role.* is placed at the start and only that car passes): walk to that one
        // dr15 (eb95f5dc): 2.4 m from the cab, the engine's candidate (nearest by edge distance) was a stopped traffic car;
        // F took it ('Take the car') and a witness ran for the call box. Walk to the cab's driver door, as a player would.
        const role = o.vehicle && /^vehicle_role\./.test(o.vehicle) ? await ev((r) => { const o2 = window.__T74.driving?.roleCars?.get?.(r); if (!o2?.v?.object) return null; let q = o2.v.object.position; try { q = o2.v.entryPoints().doors.find((e) => e.seat === 'driver')?.door ?? q; } catch {} return [q.x, q.z, `role ${r}`]; }, o.vehicle) : null;
        const isRole = () => o.vehicle && role ? ev((r) => { const D = window.__T74.driving; const c = D?.candidate?.(); return !!c && c.kind === 'own' && c.o === D.roleCars?.get?.(r); }, o.vehicle).then((v) => v === true) : Promise.resolve(true);
        const car = role ?? await ev(() => { const T = window.__T74, D = T.driving, P = T.player.pos; if (!D) return null; let best = null, bd = 80;
          const consider = (x, z, kind) => { const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; best = [x, z, kind]; } };
          for (const o of D.cars ?? []) { const q = o.v?.object?.position; if (q) consider(q.x, q.z, 'own'); }
          for (const v of T.sim?.vehicles ?? []) if (v.speed < 1 && v.vclass !== 'police' && v.vclass !== 'bus') consider(v.x, v.z, 'traffic');
          try { for (const q of D.d?.parked?.() ?? []) if (!D.takenParked?.has?.(q.id)) consider(q.x, q.z, 'parked'); } catch {}
          return best; });
        if (car) { const r = await goTo(car, 2.2, 120, o.id); notes = `to the car (${r.ok ? 'reached' : `${r.d?.toFixed(1)} m short`})`; }
        if (o.vehicle) notes += `; wants ${o.vehicle} (${role ? 'bound car found' : 'no bound car: pre-35c6b2cd builds accept any car'})`;
        const inCar = () => ev(() => !!window.__T74.driving?.driving || !!window.__T74.gameplay?.g?.pc?.vehicle);
        if (car) notes += ` (${car[2]})`; else notes = 'no enterable car within 80 m (own, stopped traffic, parked)';
        // close the last metre until the engine offers the car (ENTER_R 3.2 m less the body), then the car key
        for (let k = 0; k < 8 && car && !((await ev(() => !!window.__T74.driving?.nearestCar?.())) && await isRole()); k++) { const [x, z] = await pos(); if (Math.hypot(car[0] - x, car[1] - z) < 0.6) break; const err = wrap(Math.atan2(car[0] - x, car[1] - z) - await camYaw()); if (Math.abs(err) > 0.1) await look(-err / LOOK_K); await holdGame('w', 0.4); }
        const offered = await ev(() => { const n = window.__T74.driving?.nearestCar?.(); const c = window.__T74.gameplay?.g?.contextAction?.(); return `${n ? `car ${n.kind} '${n.label}'` : 'no car offered'}${c ? `, gameplay ${c.kind}: ${c.label}` : ''}`; });
        // F: the car key (GTA V on PC); the get-in plays out in game seconds (dr2: 2.5 s wall at <1 fps was not enough)
        const rightCar = await isRole();
        if (!rightCar) { notes += `; context ${offered ?? 'none'}; the car on offer is not ${o.vehicle} at its driver door: F not pressed (a player here would take the wrong car)`; ok = false; break; }
        await tap('f'); { const g0 = await gameT(), w0 = Date.now(); while (!(await inCar()) && (await gameT()) - g0 < 4 && Date.now() - w0 < 40000) await sleep(500); }
        ok = await inCar(); notes += `; context ${offered ?? 'none'}` + (ok ? '; in the car (F)' : '; F did not get him in');
        break;
      }
      case 'combat': { ok = await fight(150); notes = `${ok ? 'hostiles down' : fightLog.down ? 'he went down: lost the fight' : 'fight timed out'}; fight ${JSON.stringify(fightLog)}`; break; }
      case 'enter_interior': {
        // a floor of the building he's in (interior.corwin_floor11): the elevator to that stop, as a player would
        const floorNo = /floor_?(\d+)/i.exec(o.ref ?? '')?.[1];
        if (floorNo && await ev(() => { const I = window.__T74.interiors; return (window.__T74.elevators?.d?.banks?.() ?? []).length > 0 || [...(I?.live?.keys?.() ?? [])].some((id) => (I.movers?.(id) ?? []).length); })) { // a bank, or a live shaft to walk to (inside() is null in parts of the lobby)
          const ride = await rideElevatorTo(0, floorNo);
          notes = ride.notes;
          const advancedF = async () => { const ob = await objective(); return !ob || ob.mission !== o.mission || ob.idx !== o.idx; };
          ok = false; for (let i = 0; i < 6 && !ok; i++) { await sleep(1000); ok = await advancedF(); }
          if (!ok && ride.ok) { await p.keyboard.down('w'); for (let i = 0; i < 8 && !ok; i++) { await sleep(500); ok = await advancedF(); } await p.keyboard.up('w'); notes += '; stepped out of the lift'; }
          if (!ok) notes += `; not on ${o.ref} (${await ev(() => JSON.stringify(window.__T74.missions?.host?.player?.().where ?? null))})`;
          break;
        }
        // to the door itself (its reach is ~1.8 m), then the interact key
        // the objective's own door: its id is the interior's (the Corwin's 'hero' door is 1.2 m further from the marker than a pawnshop's in the same building)
        const door = await ev(([t, ref]) => { const g = window.__T74.gameplay?.g; if (!g) return null; const S = g.doors?.chunkSize ?? 200; let best = null; for (let i = Math.floor(t[0] / S) - 1; i <= Math.floor(t[0] / S) + 1; i++) for (let j = Math.floor(t[1] / S) - 1; j <= Math.floor(t[1] / S) + 1; j++) for (const d of (g.doors?.doorsForChunk?.(i, j) ?? [])) if (d.id === ref) best = d; const d = best ?? g.nearestDoor?.(t[0], t[1], 40); return d ? [d.x, d.z, d.id] : null; }, [o.target ?? [0, 0], o.ref]);
        // on another floor of the building (back to the lobby from the 11th): the elevator down to the door's level first
        let rideNote = '';
        if (door) { const lv = await ev((ref) => { const T = window.__T74, g = T.gameplay?.g, P = T.player.pos; const S = g?.doors?.chunkSize ?? 200; let dy = null; for (let i = Math.floor(P.x / S) - 1; i <= Math.floor(P.x / S) + 1; i++) for (let j = Math.floor(P.z / S) - 1; j <= Math.floor(P.z / S) + 1; j++) for (const d of (g?.doors?.doorsForChunk?.(i, j) ?? [])) if (d.id === ref) dy = d.y; return { inside: !!T.interiors?.inside?.(P.x, P.y, P.z), y: P.y, doorY: dy }; }, door[2]);
          if (lv.inside && lv.doorY != null && Math.abs(lv.y - lv.doorY) > 2) { const ride = await rideElevatorTo(lv.doorY); rideNote = `; ${ride.notes}`; } }
        const r = await goTo(door ? [door[0], door[1]] : o.target, door ? 1.2 : 4, 300, o.id); notes = `${door ? `to door ${door[2]}` : 'to the marker'} (${r.ok ? 'reached' : `${r.d?.toFixed(0)} m short`})${rideNote}`;
        // at the door: nudge in until gameplay offers it (log what it offers on the way), then E
        const seen = [];
        for (let k = 0; k < 8 && door; k++) {
          const c = await ev(() => { const g = window.__T74.gameplay?.g; const P = g?.player?.position?.(); return { kind: g?.contextAction?.()?.kind ?? null, d: P ? null : null }; });
          const [x, z] = await pos(); const dd = Math.hypot(door[0] - x, door[1] - z); seen.push(`${c.kind ?? '-'}@${dd.toFixed(1)}m`);
          if (c.kind === 'door') break;
          const err = wrap(Math.atan2(door[0] - x, door[1] - z) - await camYaw()); if (Math.abs(err) > 0.05) await look(-err / LOOK_K);
          await p.keyboard.down('w'); await sleep(400); await p.keyboard.up('w'); await sleep(300);
        }
        notes += `; context on approach ${seen.join(' ')}`;
        const used = await useContext(/door/); notes += `; used ${used}`;
        // opening the door doesn't put him inside: walk through it (toward the door and on, 3 s)
        // the engine counts the door's zone as inside (M1 o4 completes at the door): check first, step in a little only if needed
        const advanced = async () => { const ob = await objective(); return !ob || ob.mission !== o.mission || ob.idx !== o.idx; };
        ok = false; for (let i = 0; i < 5 && !ok; i++) { await sleep(1000); ok = await advanced(); }
        // inside means past the door line (the engine's interior volume): aim once at the door, then straight on through
        if (!ok && door) {
          const [x, z] = await pos(); const err = wrap(Math.atan2(door[0] - x, door[1] - z) - await camYaw()); if (Math.abs(err) > 0.05) await look(-err / LOOK_K);
          await p.keyboard.down('w');
          for (let k = 0; k < 20 && !ok; k++) { await sleep(600); ok = await advanced(); } // up to 12 s: at 2 fps (software GL) the walk through is slow
          await p.keyboard.up('w');
          for (let k = 0; k < 3 && !ok; k++) { await sleep(1000); ok = await advanced(); }
          if (!ok) notes += `; inside volume: ${await ev(() => window.__T74.missions?.host?.player?.().interior ?? null)}`;
          // not in yet: line up square to the door and walk in along its normal, as a player would (fh17: jammed on the jamb)
          if (!ok && door) { notes += `; ${await squareUp(door[2])}`; for (let k = 0; k < 4 && !ok; k++) { await sleep(800); ok = await advanced(); } if (ok) notes += '; in after squaring up'; }
          // why not inside: is the interior streamed in (live), and does inside() hit 2 m past the door line?
          if (!ok) notes += `; interiors ${JSON.stringify(await ev(([d, ref]) => { const T = window.__T74, I = T.interiors, P = T.player.pos; if (!I) return { interiors: null }; const L = Math.hypot(d[0] - P.x, d[1] - P.z) || 1, x = d[0] + (d[0] - P.x) / L * 2, z = d[1] + (d[1] - P.z) / L * 2; const live = [...(I.live?.keys?.() ?? [])]; return { live: live.length, refLive: live.some((k) => k === ref || k.includes(String(ref).replace(/^interior\./, ''))), at2m: I.inside?.(x, P.y, z)?.interiorId ?? null, liveIds: live.slice(0, 6) }; }, [door, o.ref]))}`;
          if (!ok) {
            // interiors 7a11eedc asks: where exactly he stops, what is in front of him, and whether it's a frame stall
            const stall = await (async () => {
              const track = [];
              await p.keyboard.down('w');
              for (let k = 0; k < 10; k++) { await sleep(250); track.push(await ev(() => { const T = window.__T74, P = T.player.pos; return [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2), Math.round(performance.now())]; })); }
              await p.keyboard.up('w');
              const ahead = await ev((d) => { const T = window.__T74, P = T.player.pos, g = T.gameplay?.g; const dx = d[0] - P.x, dz = d[1] - P.z, L = Math.hypot(dx, dz) || 1; const dir = [dx / L, 0, dz / L];
                const hits = [0.3, 1.0, 1.7].map((h) => { const r = g?.world?.ray?.([P.x, P.y + h, P.z], dir, 2.5); return r ? { h, t: +r.t.toFixed(2), id: r.id, material: r.material } : { h, t: null }; });
                const rap = T.physics?.castRay ? (() => { try { return T.physics.castRay([P.x, P.y + 1, P.z], dir, 2.5); } catch (e) { return String(e).slice(0, 60); } })() : 'no physics ray on __T74';
                return { at: [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2)], door: d, toDoorM: +L.toFixed(2), gameplayRay: hits, physicsRay: rap }; }, door);
              const moved = track.length > 1 ? +Math.hypot(track.at(-1)[0] - track[0][0], track.at(-1)[2] - track[0][2]).toFixed(2) : null;
              const doorState = await ev((ref) => { try { return window.__T74.interiors?.doorState?.(ref) ?? 'no doorState on this build'; } catch (e) { return String(e).slice(0, 80); } }, o.ref ?? 'interior.corwin_lobby');
              return { ...ahead, doorState, pushedForwardFor: '2.5 s', movedM: moved, track };
            })();
            notes += `; stall ${JSON.stringify(stall)}`;
            try { fs.writeFileSync(path.join(OUT, `door_stall_${o.idx}.json`), JSON.stringify(stall, null, 1)); } catch {}
            // blocked at the threshold (no door-open in the binding, 2026-12-09): FAIL logged by this step; carry on 1 m inside by debug
            await step(`${o.mission} door blocked`, false, `${notes}; walked into the doorway and stopped short`, { owner: 'interiors+engine (door cannot be opened)' });
            await ev((d) => { const T = window.__T74, P = T.player.pos, L = Math.hypot(d[0] - P.x, d[1] - P.z) || 1; T.player.teleport(d[0] + (d[0] - P.x) / L * 1.0, P.y, d[1] + (d[1] - P.z) / L * 1.0, T.player.heading ?? 0); }, door);
            for (let k = 0; k < 5 && !ok; k++) { await sleep(1000); ok = await advanced(); }
            notes += ok ? '; placed 1 m inside by debug (bot fallback)' : '; still not inside after debug placement';
          }
        }
        if (!ok) notes += '; not inside';
        break;
      }
      case 'wait': { for (let i = 0; i < 20 && (await objective())?.idx === o.idx; i++) { await handleModals(); await tap('Enter'); await sleep(1500); } break; }
      default: {
        // BOT RIG (oversight 12-17, approved after dr10-dr19): the bot cannot steer the cab out of the Penn Station rank at
        // ~0.5 fps (rankAudit: a 40-60 m corridor, no level fault). After M3.1 passed legitimately, the bound cab is moved
        // onto the avenue just past the rank, facing the fare (+z; forward is the body's -Z, so yaw = pi), then driven.
        // Logged as a bot rig, not a player action. Once per run, M3's first fare leg only.
        const rigFrom = process.env.BOT_RIG_FIRST ? 0 : 1; // BOT_RIG_FIRST=1: option (a) from the first try
        const legKey = `${o.mission}:${o.idx}`, legTry = legTries[legKey] = (legTries[legKey] ?? 0) + 1; // the rigs are a fallback: the first try of a leg is the real drive
        if (process.env.BOT_SCENARIO === 'drive' && legTry > rigFrom && !driveRigged && o.idx === 2 && o.mission === 'mission.hack' && o.type === 'goto' && o.target) {
          const rig = await ev(() => { const T = window.__T74, D = T.driving, v = D?.car?.v, R = T.RAPIER, W = T.physics?.world; if (!v || !v.setPose) return { err: !v ? 'not in a car' : 'no setPose' };
            const role = D.roleCars?.get?.('vehicle_role.cab'); if (role && D.car !== role) return { err: 'in a car that is not the bound cab' };
            const gy = (x, z) => { const h = W.castRay(new R.Ray({ x, y: 30, z }, { x: 0, y: -1, z: 0 }), 60, true, undefined, undefined, undefined, v.physics?.body); return h ? 30 - (h.timeOfImpact ?? h.toi) : null; };
            const p0 = v.object.position, off = p0.y - (gy(p0.x, p0.z) ?? p0.y), to = { x: -605, z: -665 }, g = gy(to.x, to.z);
            if (g === null) return { err: 'no ground at the rig point' };
            const from = [+p0.x.toFixed(1), +p0.z.toFixed(1)];
            v.setPose({ x: to.x, y: g + Math.max(off, 0.3) + 0.15, z: to.z, yaw: Math.PI });
            return { ok: true, from, to: [to.x, to.z], y: +(g + off).toFixed(2) }; }).catch((e) => ({ err: String(e).slice(0, 80) }));
          driveRigged = true; await waitGame(1.5);
          await step(`M${o.number}.${o.idx} BOT RIG: cab moved onto the avenue past the rank`, !!rig?.ok, `bot rig, not a player action: ${JSON.stringify(rig)}`, { owner: 'bot rig' });
        }
        // FARE-ARRIVAL RIG (oversight 12-17, option a, after dr20-dr24): at ~0.5 fps the bot cannot hold a lane for a whole
        // fare, so each M3 drive leg is a clean run of up to 45 game s (distance and impacts logged), then the cab is moved
        // 30 m short of the target along the map route, facing it (bot rig, not a player action); the bot drives the arrival
        // and the stop, and the step verifies the objective completes and the next leg starts.
        if (process.env.BOT_SCENARIO === 'drive' && legTry > rigFrom && o.mission === 'mission.hack' && o.target && await ev(() => !!window.__T74.driving?.driving).catch(() => false)) {
          // dr26: the cab's engine had died on the first try and every later leg "drove" a dead car. Restore it first, labelled.
          const fixCab = async (when) => { const st = await ev(() => { const v = window.__T74.driving?.car?.v; if (!v) return null; const b = { run: v.engine?.running, dmg: +(v.damage ?? 0).toFixed(2), stage: v.stage, temp: Math.round(v.engine?.temp ?? 0), battery: +(v.engine?.batteryCharge ?? 0).toFixed(2) };
            if (b.run && b.dmg < 0.3) return { before: b, fixed: false }; v.repair(); v.engine.temp = 85; v.engine.batteryCharge = 1; v.engine.flooded = false; v.engine.crankFails = 0; v.engine.running = true; return { before: b, fixed: true, run: v.engine.running }; }).catch((e) => ({ err: String(e).slice(0, 80) }));
            if (!st || st.err || st.fixed) await step(`M${o.number}.${o.idx} BOT RIG: cab repaired ${when}`, !!st?.run, `bot rig, not a player action: ${JSON.stringify(st)}`, { owner: 'bot rig' }); };
          await fixCab('before the clean run');
          const run = await driveTo(o.target, Math.max(6, Math.min(o.radius ?? 15, 15) - 2), 45);
          const ran = (run.d0 ?? 0) - Math.round(run.d ?? run.d0 ?? 0); // dr26 passed this row for 2 m and 0 m
          await step(`M${o.number}.${o.idx} clean run: ${o.text}`, run.ok || ran >= 50, `${run.ok ? 'ARRIVED on the run itself' : `drove ${Math.max(0, (run.d0 ?? 0) - Math.round(run.d ?? 0))} m of ${run.d0} m in ${run.gameS} game s`}; impacts and trace in the drive file`, { owner: 'bot rig (measure)' });
          if (!run.ok && (await objective())?.idx === o.idx) {
            await fixCab('before the arrival');
            let rig = null; for (let hop = 0; hop < 6; hop++) { rig = await ev(([tx, tz, back]) => { const T = window.__T74, D = T.driving, v = D?.car?.v, R = T.RAPIER, W = T.physics?.world; if (!v?.setPose) return { err: 'not in a car' };
              // the route the map shows (the bot's pin or the objective's), else the straight line
              let pts = T.ui?.model?.route?.pts; const P = v.object.position;
              if (!Array.isArray(pts) || pts.length < 4) pts = [P.x, P.z, tx, tz];
              let left = 30 + back, i = pts.length - 2, x = pts[i], z = pts[i + 1], hx = 0, hz = 1;
              while (i >= 2) { const ax = pts[i - 2], az = pts[i - 1], dx = pts[i] - ax, dz = pts[i + 1] - az, L = Math.hypot(dx, dz) || 1e-9; hx = dx / L; hz = dz / L; if (L >= left) { x = pts[i] - hx * left; z = pts[i + 1] - hz * left; left = 0; break; } left -= L; i -= 2; x = ax; z = az; }
              const gy = (qx, qz) => { const h = W.castRay(new R.Ray({ x: qx, y: 30, z: qz }, { x: 0, y: -1, z: 0 }), 60, true, undefined, undefined, undefined, v.physics?.body); return h ? 30 - (h.timeOfImpact ?? h.toi) : null; };
              const g = gy(x, z); if (g === null) return { err: 'no ground at the rig point' };
              const off = Math.max(0.3, P.y - (gy(P.x, P.z) ?? P.y)), from = [+P.x.toFixed(1), +P.z.toFixed(1)];
              // forward is the body's -Z: yaw so that (-sin, -cos) points along (hx, hz)
              v.setPose({ x, y: g + off + 0.15, z, yaw: Math.atan2(-hx, -hz) });
              return { ok: true, from, to: [+x.toFixed(1), +z.toFixed(1)], toTarget: +Math.hypot(tx - x, tz - z).toFixed(1), heading: [+hx.toFixed(2), +hz.toFixed(2)] }; }, [...o.target, 0]).catch((e) => ({ err: String(e).slice(0, 80) }));
              if (rig?.ok || rig?.err !== 'no ground at the rig point') break;
              // not streamed yet: go to a nearer point on the route, wait for its collision, try again
              const hopped = await ev(([tx, tz]) => { const T = window.__T74, D = T.driving, v = D?.car?.v, R = T.RAPIER, W = T.physics.world, P = v.object.position; let pts = T.ui?.model?.route?.pts; if (!Array.isArray(pts) || pts.length < 4) pts = [P.x, P.z, tx, tz];
                const gy = (x, z) => { const h = W.castRay(new R.Ray({ x, y: 30, z }, { x: 0, y: -1, z: 0 }), 60, true, undefined, undefined, undefined, v.physics?.body); return h ? 30 - (h.timeOfImpact ?? h.toi) : null; };
                const off = Math.max(0.3, P.y - (gy(P.x, P.z) ?? P.y)); let bestP = null, run = 0;
                for (let i = 0; i + 3 < pts.length; i += 2) { const dx = pts[i + 2] - pts[i], dz = pts[i + 3] - pts[i + 1], L = Math.hypot(dx, dz) || 1e-9; for (let s = 0; s < L; s += 20) { if (run + s > 300) break; const x = pts[i] + dx / L * s, z = pts[i + 1] + dz / L * s, g = gy(x, z); if (g !== null && run + s > 30) bestP = { x, z, g, hx: dx / L, hz: dz / L, m: Math.round(run + s) }; } run += L; if (run > 300) break; }
                if (!bestP) return null; v.setPose({ x: bestP.x, y: bestP.g + off + 0.15, z: bestP.z, yaw: Math.atan2(-bestP.hx, -bestP.hz) }); return bestP.m; }, o.target).catch(() => null);
              console.log(`rig hop ${hop + 1}: ${hopped ?? 'no point with ground'} m along the route`); if (hopped === null) break; await waitGame(3); }
            await waitGame(1.5);
            await step(`M${o.number}.${o.idx} BOT RIG: cab moved 30 m short of the target`, !!rig?.ok, `bot rig, not a player action: ${JSON.stringify(rig)}`, { owner: 'bot rig' });
          }
        }
        if (o.target) { const r = await goTo(o.target, Math.max(3, Math.min(o.radius ?? 15, 15) - 2), 300, o.id); ok = r.ok; notes = r.ok ? `reached in ${((Date.now() - before) / 1000).toFixed(0)} s` : `${r.d?.toFixed(0)} m short after 300 s (stuck ${r.stuck})${r.drove ? `; drove from ${r.d0} m; trace ${JSON.stringify(r.trace ?? [])}` : ""}`; if (!r.ok) { await teleport(o.target); notes += '; skipped by teleport'; } }
        else if (o.witness) {
          // a witness chase (M1 o7b): the bot plays "let him call" and waits for the runtime to resolve it (gameplay request 29; timeout = called)
          const t0 = Date.now(); let moved = false; const wtrace = [];
          const wsnap = () => ev(() => { const g = window.__T74.gameplay?.g, P = window.__T74.player.pos; if (!g) return null; const mw = [...(g.missionWits ?? new Map()).entries()].map(([k, m]) => { const q = g.port?.ped?.(m.ped); const w = g.witnesses?.list?.get?.(m.ped); return { k, ped: m.ped, out: m.outcome, t: +m.t.toFixed(1), st: w?.state ?? null, to: w?.target ? [w.target.kind, w.target.id, +w.target.x.toFixed(1), +w.target.z.toFixed(1)] : null, at: q ? [+q.x.toFixed(1), +q.z.toFixed(1)] : null, dLead: q ? +Math.hypot(q.x - P.x, q.z - P.z).toFixed(1) : null }; }); const pts = [...(g.witnesses?.points?.values?.() ?? [])]; const kinds = {}; for (const r of pts) kinds[r.kind] = (kinds[r.kind] ?? 0) + 1; const boxes = pts.filter((r) => r.kind === 'callbox' && !r.broken).map((r) => Math.hypot(r.x - P.x, r.z - P.z)).sort((a, b) => a - b).slice(0, 3).map((d) => +d.toFixed(0)); return { points: pts.length, kinds, nearestBoxesM: boxes, mw }; });
          const g0 = await gameT(); const tmo = await ev(() => { const g = window.__T74.gameplay?.g; const k = [...(g?.missionWits?.keys?.() ?? [])].pop(); return k ? g.missionWitnessInfo(k)?.timeoutS ?? null : null; }).catch(() => null);
          while ((await gameT()) - g0 < (tmo ?? o.witness.timeoutS) + 15 && Date.now() - t0 < 900000 && !moved) { await sleep(2000); moved = (await objective())?.idx !== o.idx; if (wtrace.length < 60) wtrace.push(await wsnap().catch(() => null)); }
          try { fs.writeFileSync(path.join(OUT, 'witness_trace.json'), JSON.stringify(wtrace, null, 1)); } catch {}
          const fl = await ev(() => { const f = window.__T74.missions?.host?.state?.()?.flags ?? {}; return Object.keys(f).filter((k) => /witness/.test(k) && f[k]); });
          notes = `witness: let him call; first ${JSON.stringify(wtrace[0])}; last ${JSON.stringify(wtrace.at(-1))}; ${moved ? `resolved in ${((Date.now() - t0) / 1000).toFixed(0)} s real, ${((await gameT()) - g0).toFixed(0)} s game` : 'did not resolve'}; flags ${fl.join(',') || 'none'}`; ok = moved;
        }
        else { await sleep(4000); notes = 'no target: waited'; }
        const ctx = await ev(() => window.__T74.gameplay?.g?.contextAction?.()?.kind ?? null);
        if (ctx && /pickUp|talk|buy|collect|douse/.test(ctx)) notes += `; used ${await useContext()}`; // not doors: a door press here walked Teddy out of the Corwin after M1.7
      }
    }
    await sleep(1500); await handleModals();
    const after = await objective();
    const advanced = !after || after.start || after.mission !== o.mission || after.idx !== o.idx || (after.leg ?? 0) !== (o.leg ?? 0);
    await step(label, ok && advanced, `${notes}${advanced ? '' : '; objective did not advance'}`);
    // the same objective failing twice: skip it by debug (labelled) so the rest of the hour still gets played
    if (!advanced && !o.start) {
      const key = `${o.mission}#${o.idx}`; stuckOn.set(key, (stuckOn.get(key) ?? 0) + 1);
      if (stuckOn.get(key) >= 2) {
        const moved = await ev(([id, idx]) => { const m = window.__T74.missions; const a = m.active; if (!a || a.def.id !== id || a.idx !== idx) return false; m.begin(a.def, idx + 1); return true; }, [o.mission, o.idx]);
        await step(`M${num}.${o.idx} skipped by debug`, false, `objective failed twice; missions.begin(def, ${o.idx + 1}) (bot fallback, not a player action): ${moved ? 'moved on' : 'could not move on'}`, { owner: 'bot fallback' });
      }
    }
    if (!o.start && num === 3 && after && (after.start ? after.number > 3 : after.mission !== o.mission)) break;
  }
  await step('end', true, `hour capped at ${CAP_MIN} min; ran ${(el() / 60).toFixed(1)} min`);
  } catch (e) {
    const memStop = /^MEMORY|^STARVED/.test(e.message);
    steps.push({ step: crashed ? 'PAGE CRASHED' : memStop ? (/^STARVED/.test(e.message) ? 'PAGE STARVED' : 'MEMORY CAP') : 'bot error', pass: false, t: +el().toFixed(0), shot: null, notes: (crashed ?? e.message).slice(0, 200), issues: [{ owner: crashed || memStop ? 'engine' : 'bot', what: memStop ? e.message : crashed ? `the tab crashed (${BACKEND}${QUALITY ? `, quality ${QUALITY}` : ''}): out of memory under SwiftShader?` : e.message.slice(0, 160) }] });
    log(`FAIL ${steps.at(-1).step}: ${steps.at(-1).notes}`);
  }

  // ------------------------------------------------------------------ table + contact sheet
  // an empty capture must never pass (oversight: gl6's 'no held lines' was an empty log): dialogue ran, 0 lines = FAIL
  try { await drainLines(true); await drainEnds(); } catch {}
  { const nLines = (() => { try { return fs.readFileSync(linesFile, 'utf8').split('\n').filter((x) => x.includes('"text"')).length; } catch { return 0; } })();
    const nEnds = (() => { try { return fs.readFileSync(endsFile, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } })();
    const dlgSteps = steps.filter((x) => /dialogue/.test(x.step)).length;
    steps.push({ step: 'dialogue capture', pass: nLines > 0 || dlgSteps === 0, objectivePass: true, t: +el().toFixed(0), shot: null, notes: `${nLines} lines in lines.jsonl, ${nEnds} engine endings, over ${dlgSteps} dialogue steps`, issues: nLines > 0 || dlgSteps === 0 ? [] : [{ owner: 'bot', what: 'dialogue ran but no line was captured: the held-line checks did not run' }] });
    log(`${nLines > 0 || dlgSteps === 0 ? 'PASS' : 'FAIL'} dialogue capture ${nLines} lines, ${nEnds} endings, ${dlgSteps} dialogue steps`); }
  const md = ['| # | step | pass | t (s) | frame p50/p95 ms | browser MB | notes | issues (owner) |', '|---|---|---|---|---|---|---|---|',
    ...steps.map((s, i) => `| ${i + 1} | ${s.step.replace(/\|/g, '/')} | ${s.verdict ?? (s.pass ? 'PASS' : 'FAIL')} | ${s.t} | ${s.p50 ?? '—'}/${s.p95 ?? '—'} | ${s.rssMb ?? '—'} | ${(s.notes || '').replace(/\|/g, '/')} | ${s.issues.map((x) => `${x.what} (${x.owner})`).join('; ').replace(/\|/g, '/')} |`)];
  clearInterval(diagTimer);
  try { await drainLines(true); } catch {}
  try {
    const horns = await ev(() => window.__horns ?? []); try { fs.writeFileSync(path.join(OUT, 'horns.json'), JSON.stringify({ traffic: horns, forced: await ev(() => window.__hornsForced ?? []) })); } catch {} const hornsForced = await ev(() => window.__hornsForced ?? []); const hornCalls = await ev(() => window.__hornCalls ?? 0);
    const rows = fs.readFileSync(linesFile, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)).filter((r) => r.text !== undefined);
    const late = rows.filter((r) => r.audioS != null && r.heldS != null && r.heldS - r.audioS > 1);
    const hornHit = rows.filter((r) => Array.isArray(horns) && horns.some((h) => h >= r.t && h <= r.t + (r.heldS ?? 3)));
    md.push('', `Dialogue (lines.jsonl): ${rows.length} lines, ${rows.filter((r) => r.voice === 'clip').length} voiced; held over 1 s past the clip's end: ${late.length}${late.length ? ` (${late.slice(0, 5).map((r) => `${r.scriptId}/${r.lineId} +${(r.heldS - r.audioS).toFixed(1)} s`).join(', ')})` : ''}; never ended: ${rows.filter((r) => r.heldS == null).length}; overlapping a horn: ${hornHit.length}${hornHit.length ? ` (${hornHit.slice(0, 5).map((r) => `${r.scriptId}/${r.lineId}`).join(', ')})` : ''}; horns sounded: ${Array.isArray(horns) ? horns.length : '?'} traffic + ${hornsForced.length} forced/scripted, of ${hornCalls} horn() calls; traffic horn onsets while a line is spoken (clip + 0.5 s, audio's hold window): ${horns.filter((h) => rows.some((r) => h >= r.t && h <= r.t + (r.audioS ?? r.heldS ?? 3) + 0.5)).length} (target 0); while its subtitle is still up after the clip: ${horns.filter((h) => !rows.some((r) => h >= r.t && h <= r.t + (r.audioS ?? r.heldS ?? 3) + 0.5) && rows.some((r) => h >= r.t && h <= r.t + (r.heldS ?? 3))).length}; forced during a line: ${hornsForced.filter((h) => rows.some((r) => h >= r.t && h <= r.t + (r.heldS ?? 3))).length}.`);
    // oversight batch 9 gate: after a choice only the chosen branch plays (narrative pass13: every branch played in file order)
    try {
      const all = fs.readFileSync(linesFile, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x));
      const lineIf = (e, f) => !e || e.split('&&').every((r) => { let t = r.trim(), n = false; while (t.startsWith('!')) { n = !n; t = t.slice(1).trim(); } return n ? !f[t] : !!f[t]; });
      const bad = [], checked = [];
      all.forEach((c, ci) => {
        if (!c.choice) return;
        const after = []; for (let k = ci + 1; k < all.length && !all[k].choice; k++) if (all[k].objective === c.objective && all[k].scriptId) after.push(all[k]);
        const script = (after[0] ?? [...all.slice(0, ci)].reverse().find((r) => r.objective === c.objective && r.scriptId))?.scriptId; if (!script) return;
        let d; try { d = JSON.parse(fs.readFileSync(path.join(W, 'content/dialogue', `${String(script).replace(/^dlg\./, '')}.json`), 'utf8')); } catch { return; }
        const L = d.lines ?? [], byId = new Map(L.map((l, i) => [l.id, i]));
        const ci2 = L.findIndex((l) => l.choices?.length && l.choices.map((x) => x.text).join('|') === c.choice.join('|')); if (ci2 < 0) return;
        // every line the chosen path can reach (flags unknown here, so both sides of an `if` count as allowed)
        const ok = new Set(), seen = new Set(); const pick = +c.picked || 0;
        const walk = (i) => { while (i >= 0 && i < L.length && !seen.has(i)) { seen.add(i); const l = L[i]; ok.add(l.id); if (l.choices?.length) { l.choices.forEach((x) => { if (x.goto && byId.has(x.goto)) walk(byId.get(x.goto)); }); return; } const nx = l.goto && byId.has(l.goto) ? byId.get(l.goto) : i + 1; if (l.if && !l.goto) { walk(i + 1); return; } i = nx; } };
        const g = L[ci2].choices[pick]?.goto; walk(g && byId.has(g) ? byId.get(g) : ci2 + 1);
        const played = after.filter((r) => r.scriptId === script).map((r) => r.lineId);
        const extra = played.filter((id) => !ok.has(id));
        checked.push(`${script}#${pick}`);
        if (extra.length) bad.push(`${script} picked ${pick} '${c.choice[pick]}': also played ${extra.join(',')}`);
      });
      steps.push({ step: 'dialogue branches', pass: bad.length === 0, objectivePass: true, t: +el().toFixed(0), shot: null, notes: bad.length ? bad.join('; ') : `${checked.length} choice(s) checked: ${checked.join(', ') || 'none'}`, issues: bad.length ? 'engine (MissionRuntime line goto, gameplay request 28)' : '' });
      md.push('', `Dialogue branches (after each choice, only the chosen branch's lines): ${bad.length ? 'FAIL — ' + bad.join('; ') : `PASS (${checked.length} checked)`}`);
      log(`${bad.length ? 'FAIL' : 'PASS'} dialogue branches ${bad.length ? bad.join('; ') : checked.length + ' checked'}`);
    } catch (e) { md.push('', `Dialogue branch check failed: ${e.message}`); }
    // engine's own record of how each line ended (batch 8: voice / reading / cap / error)
    try { await drainEnds(); } catch {}
    const ends = (() => { try { return fs.readFileSync(endsFile, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; } })();
    const dlgText = (script, line) => { try { const d = JSON.parse(fs.readFileSync(path.join(W, 'content/dialogue', `${String(script).replace(/^dlg\./, '')}.json`), 'utf8')); const l = (d.lines ?? []).find((x) => x.id === line); return l ? { speaker: l.speaker ?? null, text: l.text ?? '' } : {}; } catch { return {}; } };
    for (const e of ends) Object.assign(e, dlgText(e.script, e.line));
    if (Array.isArray(ends) && ends.length) { const by = {}; for (const e of ends) by[e.how] = (by[e.how] ?? 0) + 1; md.push('', `Line endings (engine __T74.lines): ${ends.length} lines, ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(', ')}`); try { fs.writeFileSync(path.join(OUT, 'line_endings.json'), JSON.stringify(ends)); } catch {} }
  } catch (e) { md.push('', `Dialogue summary failed: ${e.message}`); }
  if (diag.length) {
    const ok = diag.filter((d) => d.heap != null), mx = (k) => Math.max(...diag.map((d) => d[k] ?? 0));
    md.push('', `Diagnostics (each minute, ${diag.length} samples, diag.jsonl): JS heap ${ok[0]?.heap ?? '?'} → ${ok.at(-1)?.heap ?? '?'} MB (max ${mx('heap')}); browser RSS max ${mx('rss')} MB; fps min ${Math.min(...ok.map((d) => d.fps ?? 99))}; longest main-thread task ${Math.round(mx('maxLong'))} ms; long-task time max ${mx('longSumMs')} ms/min; geometries ${ok.at(-1)?.geo ?? '?'}, textures ${ok.at(-1)?.tex ?? '?'}; unanswered samples ${diag.filter((d) => d.err).length}.`);
  }
  { let sha = '?'; try { sha = require('child_process').execSync('git rev-parse --short=8 HEAD', { cwd: W }).toString().trim(); } catch {}
    const honoured = await ev(() => { const q = new URLSearchParams(location.search); return { seed: window.__T74?.seed ?? null, fixed: window.__T74?.fixedStep ?? false, q: q.get('seed') }; }).catch(() => ({}));
    const lost = await ev(() => window.__T74?.contextLost ?? null).catch(() => null);
    // oversight: a run whose renderer died is not evidence of what a player sees: it fails, whatever else passed
    if (lost) { steps.push({ step: 'renderer alive', pass: false, objectivePass: false, t: +el().toFixed(0), shot: null, notes: `__T74.contextLost ${JSON.stringify(lost)}`, issues: [{ owner: 'environment/engine', what: 'renderer lost' }] }); log(`FAIL renderer alive ${JSON.stringify(lost)}`); }
    md.unshift(`renderer: ${BACKEND}${lost ? ` LOST at ${lost.at ?? '?'} (${lost.reason ?? '?'}): logic-only run, frames and draw-gated marks are not evidence` : ' alive for the whole run'}`);
    md.unshift(`seed=${SEED} build=${sha} step=${honoured?.fixed ? 'fixed' : 'real'} seedHonoured=${honoured?.seed === SEED ? 'yes' : 'no (sim 1974, gameplay 0x1974 hard-coded)'} scenario=${process.env.BOT_SCENARIO ?? 'firstHour'}`, ''); }
  try { const ng = await ev(() => window.__nanGeo ?? []); fs.writeFileSync(path.join(OUT, 'nan_bounds.json'), JSON.stringify(ng, null, 1)); md.push('', `NaN bounds caught (computeBoundingBox hook): ${ng.length}${ng.length ? ' — ' + ng.slice(0, 3).map((g) => `${g.name ?? g.type}/${g.uuid} verts ${g.verts} firstNaN ${g.firstNaN} at ${g.stack[0] ?? '?'}`).join('; ') : ''}`); } catch {}
  try { md.push('', `Context lost (engine a5fd66a9, __T74.contextLost): ${JSON.stringify(await ev(() => window.__T74?.contextLost ?? null))}`); } catch {}
  try { const mw = await ev(() => { const g = window.__T74.gameplay?.g; return g?.missionWitnessInfo ? [...(g.missionWits?.keys?.() ?? [])].map((k) => ({ k, ...g.missionWitnessInfo(k) })) : null; }); md.push('', `Mission witnesses (request 29): ${mw === null ? 'gameplay has no missionWitnessInfo' : mw.length ? mw.map((w) => `${w.k}: ${w.outcome} (${w.why ?? '-'}) after ${w.t} s, started ${w.startDist ?? '?'} m from the lead, ped ${w.ped}`).join('; ') : 'none enlisted'}`); } catch {}
  try { const falls = await ev(() => window.__falls ?? []); md.push('', `Falls over 2.5 m (250 ms samples): ${falls.length}${falls.length ? ' — ' + falls.slice(0, 8).map((f) => `t${f.t} y ${f.from[1]}→${f.to[1]} at (${f.from[0]}, ${f.from[2]}) in ${f.insideAtFrom ?? 'outside'}${f.elevBusy ? ' [elevator busy]' : ''}`).join('; ') : ''}`); } catch {}
  fs.writeFileSync(path.join(OUT, 'steps.md'), md.join('\n') + '\n');
  const cells = steps.filter((s) => s.shot).map((s, i) => `<figure class="${s.pass ? 'ok' : 'bad'}"><img src="file://${path.resolve(OUT, s.shot)}"><figcaption><b>${i + 1}. ${s.pass ? 'PASS' : 'FAIL'}</b> ${s.step.replace(/</g, '&lt;')}</figcaption></figure>`).join('');
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await sheet.setContent(`<style>body{margin:8px;background:#111;color:#ddd;font:12px system-ui}main{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}figure{margin:0;border:3px solid #2a6}figure.bad{border-color:#c33}img{width:100%;display:block}figcaption{padding:3px 4px;background:#000}</style><h3>First-hour bot · ${BACKEND} · ${new Date().toISOString()}</h3><main>${cells}</main>`);
  await sheet.waitForTimeout(1500);
  const h = await sheet.evaluate(() => document.body.scrollHeight);
  await sheet.setViewportSize({ width: 1600, height: Math.min(8000, h + 20) });
  const sc = await (await sheet.context().newCDPSession(sheet)).send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'contact.png'), Buffer.from(sc.data, 'base64'));
  log(`done: ${steps.filter((s) => s.pass).length}/${steps.length} pass, ${steps.filter((s) => s.verdict === 'FAIL frame-check (logic pass)').length} frame-check only, ${steps.filter((s) => !s.pass && s.verdict !== 'FAIL frame-check (logic pass)').length} real fails → ${OUT}/steps.md, contact.png`);
  await browser.close(); killSrv(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
