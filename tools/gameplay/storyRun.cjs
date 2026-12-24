/**
 * Story run: the main missions, one after another, in the built game (gameplay; oversight's release condition).
 *   node tools/gameplay/storyRun.cjs <built checkout> <out dir> [from=1] [to=9] [minutes=150]
 * A software renderer gives well under 1 fps, so the bot does not travel: it JUMPS to each step's place (every jump, clock
 * change and rigged fight is written down as such). What a step asks is then done for real: talk, choose, take the
 * picture, get hold of the runner, be put into the next lead's shoes. At each dialogue it looks for everyone who speaks,
 * by name, in the scene near the player: the check no headless test can make.
 * Out: story.md (a row a step), story.json, NN_*.jpg, diag in every row (errors, memory per process).
 * BOT_PLAY=1: it plays. Walks, goes in by the doors, takes the elevator, is driven by the sim's debug driver and fights with its fists
 * (legs.cjs); what it cannot do is jumped and counted. A mission is then PLAYED, PLAYED WITH n SKIPPED STEPS, or FAILED.
 * BOT_QUIT=o4: the page is closed in that step, opened again, and he goes on with Continue on the title (a mission passes only if that works).
 * BOT_DRAW_MS (5000): how often a frame is drawn while he travels (1e9: never).
 * BOT_MEM=1: a line of the page's memory every 15 s (run.log, '  mem').
 * BOT_NEAR=x,z: set down there before the walk to a mission's start (for finding a fault; written as JUMPED).
 * BOT_SAVE=file: a save written by startSaves.cjs is put in the browser's store and the title's Continue is pressed; the way to the first mission
 *   is walked (the save stands on the day of the job, 'Go there now' on the card already pressed).
 * BOT_PICK="part of an answer|part of another": the answers to give where they are offered (else the first open one). A number: at every choice that
 *   open answer (or the last there is).
 * BOT_IDLE=o6b: at that step he does nothing the first time, so that it fails; the card's Retry is then pressed, and what came back is written down.
 * BOT_URL=lampspots=4: more for the page's address (on Low no street lamp lights a person without that one).
 * Env: BOT_SEED (1974), BOT_DPR (0.5), BOT_QUALITY (low).
 */
const { chromium } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [W, OUT, FROM = '1', TO = '9', CAP = '150'] = process.argv.slice(2);
if (!W || !OUT) { console.error('usage: storyRun.cjs <built checkout> <out dir> [from] [to] [minutes]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4700 + Math.floor(Math.random() * 200), SEED = Number(process.env.BOT_SEED ?? 1974) >>> 0;
const read = (f) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
const staging = new Map((fs.existsSync(path.join(W, 'content/scene_staging.json')) ? read('content/scene_staging.json').scenes : []).map((s) => [`${s.mission}#${s.objective}`, s]));
const mine = () => { const P = new Map(); for (const l of execSync('ps -eo pid,ppid,rss,args', { maxBuffer: 1 << 26 }).toString().split('\n')) { const m = l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/); if (m) P.set(+m[1], { up: +m[2], mb: +m[3] / 1024, args: m[4] }); } return [...P.entries()].filter(([id]) => { for (let q = P.get(id), n = 0; q && n++ < 20; q = P.get(q.up)) if (q.up === process.pid) return true; return false; }).map(([, q]) => q); }; // this run's own processes: another run's browser is not its memory
const memory = () => { try { return Math.round(mine().filter((q) => /chrom/i.test(q.args)).reduce((a, q) => a + q.mb, 0)); } catch { return null; } };

(async () => {
  // (vite lets one preview server run per folder; several runs of one build at a time only read the same files. A server that ends is said, not waited for)
  let up = false; const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: W, stdio: ['ignore', 'ignore', 'pipe'], detached: true }); let said = ''; srv.stderr.on('data', (d) => { said += d; }); srv.on('exit', (c) => { if (!up) { console.log(`FAIL the server ended (${c}): ${said.slice(0, 400)}`); process.exit(1); } });
  const kill = () => { try { process.kill(-srv.pid); } catch {} }; process.on('exit', kill);
  const BASE = `http://localhost:${PORT}/`;
  for (let i = 0; i < 90; i++) { try { if ((await fetch(BASE)).ok) { up = true; break; } } catch {} await new Promise((r) => setTimeout(r, 1000)); }
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }), cdp = await p.context().newCDPSession(p);
  let errs = []; p.on('pageerror', (e) => errs.push(`page: ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); else if (/^\[(mission|stage|agents|combat|characters)\]|^characters/.test(m.text())) errs.push(`warn ${m.text().slice(0, 200)}`); if (m.type() === 'warning' || m.type() === 'error') fs.appendFileSync(path.join(OUT, 'console.txt'), `[${Math.round(process.uptime())}s] ${m.type()} ${m.text().slice(0, 400).replace(/\n/g, ' ')}\n`); });
  const t0 = Date.now(), el = () => Math.round((Date.now() - t0) / 1000), deadline = t0 + Number(CAP) * 60000, sleep = (ms) => p.waitForTimeout(ms);
  // a page that does not answer is asked, by the debugger, what it is doing (frozen.txt, and the log), and a run that eats the machine's memory
  // is ended while it can still say so: M3's first run froze at Penn Station, was killed at 14 GB, and its log said nothing
  const dbg = await p.context().newCDPSession(p); await dbg.send('Debugger.enable').catch(() => {}); let heard = Date.now(), dogT = null, told = 0, cutOff = false;
  dbg.on('Debugger.paused', (e) => { const k = e.callFrames.slice(0, 16).map((c) => `${c.functionName || '(anon)'}@${c.url.split('/').pop()}:${c.location.lineNumber}:${c.location.columnNumber}`).join(' < '); dbg.send('Debugger.resume').catch(() => {}); fs.appendFileSync(path.join(OUT, 'frozen.txt'), `[${el()}s] ${k}\n`); if (told++ < 6) console.log(`[${el()}s] FROZEN in ${k}`); });
  const alive = async () => { for (;;) { const v = await p.evaluate(() => 1).catch(() => 0); if (v) heard = Date.now(); else if (p.isClosed()) return; await new Promise((r) => setTimeout(r, 1000)); } }; alive();
  dogT = setInterval(() => { const quiet = (Date.now() - heard) / 1000, mb = memory(); if (quiet > 12) { console.log(`[${el()}s] SILENT for ${quiet.toFixed(0)} s, browser ${mb} MB`); dbg.send('Debugger.pause').catch(() => {}); } if (mb > 9500 || quiet > 240) { console.log(`[${el()}s] FAIL ended by the watchdog: silent ${quiet.toFixed(0)} s, browser ${mb} MB`); clearInterval(dogT); cutOff = true; fs.appendFileSync(path.join(OUT, 'story.md'), `\nENDED BY THE WATCHDOG at ${el()} s (silent ${quiet.toFixed(0)} s, browser ${mb} MB): not finished, whatever the rows say.\n`); browser.close().catch(() => {}); kill(); process.exit(1); } }, 5000);
  // BOT_MEM=1: every 15 s what the page's memory is made of (script objects, the buffers they hold, the browser's own part), where he is and what is loaded
  let memT = null; if (process.env.BOT_MEM) { const hp = await p.context().newCDPSession(p), rend = () => Math.round(mine().filter((r) => /--type=renderer/.test(r.args)).reduce((q, r) => q + r.mb, 0)); let busy = false;
    memT = setInterval(async () => { const r = rend(); if (busy) { console.log(`  mem [${el()}s] rss ${r} (page does not answer)`); return; } busy = true; try { const h = await hp.send('Runtime.getHeapUsage'), M = (v) => (v === undefined ? null : Math.round(v / 1048576)), w = await p.evaluate(() => { const T = window.__T74, P = T?.driving?.driving ? T.driving.car.v.object.position : T?.player?.pos, i = T?.renderer?.info; return { at: P && [Math.round(P.x), Math.round(P.z)], geo: i?.memory?.geometries, tex: i?.memory?.textures, live: T?.interiors?.live?.size, col: T?.physics?.world?.colliders?.len?.(), noDraw: !!window.__noDraw }; }); const by = {}; for (const q of mine()) { const k = q.args.match(/--type=([a-z-]+)/)?.[1] ?? 'browser'; by[k] = Math.round((by[k] ?? 0) + q.mb); } console.log(`  mem [${el()}s] ${JSON.stringify(by)} page rss ${r} heap ${M(h.usedSize)}/${M(h.totalSize)} buffers ${M(h.backingStorageSize)} embedder ${M(h.embedderHeapUsedSize)} ${JSON.stringify(w)}`); } catch {} busy = false; }, 15000); }
  p.on('crash', () => { console.log(`[${el()}s] FAIL the page crashed`); process.exit(1); });
  let starved = 0;
  const ev = async (fn, a) => { let timer; const v = await Promise.race([p.evaluate(fn, a).catch((e) => ({ __err: e.message.slice(0, 200) })), new Promise((r) => { timer = setTimeout(() => r({ __err: 'no answer in 60 s' }), 60000); })]); clearTimeout(timer);
    if (v && v.__err === 'no answer in 60 s') { if (++starved >= 4) throw new Error('STARVED: the page stopped answering'); } else starved = 0; return v; };
  const rows = []; let n = 0;
  // Drawing takes most of a frame here, and nobody looks while the bot waits: the picture is left out then (the game, its clock, people,
  // physics and scripts all run on; only postfx.render is skipped) and comes back for every photograph of the screen and every key press that aims
  const draw = (on) => ev((v) => { const f = window.__T74.postfx; if (!f) return false; if (!f.__real) { f.__real = f.render; f.render = function (...a) { const t = performance.now(); if (window.__noDraw && t - (window.__drawn ?? 0) < (window.__drawEvery ?? 5000)) return undefined; window.__drawn = t; return f.__real.apply(f, a); }; } window.__noDraw = !v; /* nobody looks: the page is not put on the screen either. Its compositor could not keep up (1.5 s a frame, or gigabytes waiting for it) */ if (!window.__showAlways) document.documentElement.style.visibility = v ? '' : 'hidden'; return true; }, on);
  const shot = async (name) => { await draw(true); await sleep(1800); const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }).catch(() => null); if (!r) { await draw(false); return null; } const f = `${String(++n).padStart(3, '0')}_${name.replace(/[^a-z0-9]+/gi, '_').slice(0, 48)}.jpg`; fs.writeFileSync(path.join(OUT, f), Buffer.from(r.data, 'base64'));
    // indoors, who is in the picture and what each of them is sitting or standing on (people were seen sitting on air)
    const who = await ev(() => { const T = window.__T74, P = T.player.pos, I = T.interiors, n = I?.inside(P.x, P.y, P.z); if (!n) return null; const near = (x, y, z) => Math.hypot(x - P.x, z - P.z) < 10 && Math.abs(y - P.y) < 2.5, floor = (x, y, z) => { const d = T.physics.ray(x, y + 1.2, z, 0, -1, 0, 3); return d === null ? null : +(y + 1.2 - d - P.y).toFixed(2); };
      const out = { cell: n.cell, lens: +T.orbit.debug.arm.toFixed(2), staged: [], occupants: [] }; T.scene.traverse((o) => { const m = /^character:([^:]+):/.exec(o.name || ''); if (!m) return; const v = new T.THREE.Vector3(); o.getWorldPosition(v); if (near(v.x, v.y, v.z)) out.staged.push([m[1], +(v.x - P.x).toFixed(1), +(v.y - P.y).toFixed(2), +(v.z - P.z).toFixed(1), floor(v.x, v.y, v.z), o.visible]); });
      for (const a of T.sim?.occupants ?? []) if (near(a.x, a.y, a.z)) out.occupants.push([a.role ?? a.slot ?? a.id, a.pose ?? a.state ?? null, +(a.x - P.x).toFixed(1), +(a.y - P.y).toFixed(2), +(a.z - P.z).toFixed(1), floor(a.x, a.y, a.z)]); return out; });
    if (who) fs.appendFileSync(path.join(OUT, 'people.jsonl'), JSON.stringify({ f, ...who }) + '\n'); await draw(false); return f; };
  /** what was said and what was picked, in order (narrative reads it): spoken.jsonl */
  const spoken = (o) => fs.appendFileSync(path.join(OUT, 'spoken.jsonl'), JSON.stringify({ t: el(), ...o }) + '\n');
  const lines = async () => { const L = await ev(() => { const a = window.__T74?.lines ?? [], out = a.filter((x) => !x.__told); out.forEach((x) => { x.__told = true; }); return out.map((x) => ({ script: x.script, line: x.line, how: x.how })); }).catch(() => null); if (Array.isArray(L)) for (const l of L) spoken(l); };
  /** what the police were told since the last step, and why: a search nobody can explain is a fault */
  const crimes = () => ev(() => { const g = window.__T74?.gameplay?.g; if (!g?.policeSys) return ''; if (!window.__crimes) { window.__crimes = []; g.policeSys.on('reportFiled', (e) => window.__crimes.push(`${e.report.kinds.join('+')} (${e.via})`)); } const c = window.__crimes.splice(0); return c.length ? `; REPORTED to the police: ${c.join(', ')}` : ''; }).catch(() => '');
  const step = async (name, ok, notes, pic = true) => {
    await lines(); const told = await crimes(); if (typeof told === 'string') notes += told;
    const file = pic ? await shot(name) : null, e = errs.splice(0), row = { t: el(), step: name, ok: !!ok, notes, shot: file, errors: e, mb: memory() };
    rows.push(row); console.log(`[${row.t}s] ${ok ? 'PASS' : 'FAIL'} ${name} | ${notes}${e.length ? ` | ${e.length} errors: ${e.slice(0, 3).join(' // ')}` : ''}`);
    fs.writeFileSync(path.join(OUT, 'story.json'), JSON.stringify(rows, null, 1));
    fs.writeFileSync(path.join(OUT, 'story.md'), [`Story run: missions ${FROM} to ${TO}, seed ${SEED}. Jumps, clock changes and rigged fights are the bot's; see the script's header.`, '', '| t (s) | step | result | notes | errors | MB |', '|---|---|---|---|---|---|', ...rows.map((r) => `| ${r.t} | ${r.step} | ${r.ok ? 'PASS' : 'FAIL'} | ${String(r.notes).replace(/\|/g, '/')} | ${r.errors.slice(0, 3).join('; ').replace(/\|/g, '/')} | ${r.mb} |`)].join('\n') + '\n');
  };
  const gameT = () => ev(() => window.__T74.gameplay?.g?.time ?? 0).then((v) => (typeof v === 'number' ? v : 0));
  const tap = async (k) => { await p.keyboard.down(k); await sleep(150); await p.keyboard.up(k); };
  const hold = async (k, gs, until) => { const g = await gameT(), w = Date.now(); await p.keyboard.down(k); try { while ((await gameT()) - g < gs && Date.now() - w < gs * 12000 + 20000) { await sleep(300); if (until && await until()) break; } } finally { await p.keyboard.up(k); } };
  /** choices: the first open one, twice for a weighty one; a scene: Enter held; any other screen: Escape */
  const PLAY = !!process.env.BOT_PLAY;
  const picked = (i) => ev((k) => { const b = [...document.querySelectorAll('.u-choices .ch-btn')]; return { of: b.map((x) => x.textContent.trim().replace(/^\d+\s*/, '')), took: b[k]?.textContent.trim().replace(/^\d+\s*/, '') ?? null }; }, i);
  /** a cutscene, watched to its end as a player would: one picture of every shot (the film stands still while it is taken), and a row of its own */
  const watch = async () => {
    const see = () => ev(() => { const T = window.__T74, c = T.ui?.cinema; if (T.screen !== 'cutscene' || !c) return null; const sh = c.tl?.shots ?? [], t = c.t ?? 0, at = c.tl?.shotStart ?? []; let i = -1; for (let k = 0; k < sh.length; k++) if ((at[k] ?? 0) <= t + 1e-3) i = k; const n = at[i + 1] ?? c.tl?.duration ?? t; return { id: c.playingId, t: +t.toFixed(1), i, n: sh.length, sid: sh[i]?.id ?? String(i), from: at[i] ?? 0, to: n, dur: c.tl?.duration ?? 0, line: String(c.lastLine ?? '').replace(/^\u0000$/, '').trim() }; });
    const st0 = (await state()) ?? {}, w0 = Date.now(), got = new Set(); let v = null, last = null, id = null, said = '';
    await draw(false);
    while (Date.now() - w0 < 1500000) {
      v = await see(); if (!v || v.__err) break; last = v; id = v.id ?? id;
      { const open = await ev(() => { const c = document.querySelector('.u-choices'); return !!c && getComputedStyle(c).display !== 'none' ? window.__pick([...c.querySelectorAll('.ch-btn')]) : -1; }); if (open >= 0) { spoken({ film: v.id, choice: await picked(open) }); await tap(String(open + 1)); await sleep(500); await tap(String(open + 1)); await sleep(700); continue; } }
      if (v.line && v.line !== said) { said = v.line; spoken({ film: v.id, shot: v.sid, text: v.line }); }
      if (v.id && v.i >= 0 && !got.has(v.sid) && v.t > v.from + Math.min(2.2, (v.to - v.from) * 0.45)) { got.add(v.sid); await ev(() => { window.__T74.ui.cinema.paused = true; }); await shot(`M${missionNum(st0.mission)} ${st0.id ?? ''} scene ${v.id} ${v.sid}`); await ev(() => { window.__T74.ui.cinema.paused = false; }); await draw(false); }
      await sleep(150);
    }
    await draw(true); if (id) await step(`M${missionNum(st0.mission)}.${st0.id ?? 'start'} cutscene: ${id}`, true, `watched to the end, ${got.size} of ${last?.n ?? '?'} shots photographed, ${last?.dur?.toFixed?.(0) ?? '?'} s long`, false);
  };
  const missionNum = (id) => { for (const f of fs.readdirSync(path.join(W, 'content/missions'))) if (f.endsWith('.json')) { const m = JSON.parse(fs.readFileSync(path.join(W, 'content/missions', f), 'utf8')); if (m.id === id) return m.number; } return 1; };
  let opening = Number(FROM) > 1; // M1's film before a run that does not play M1: held Enter, as a player who has seen it
  const modals = async () => { for (let i = 0; i < 8; i++) {
    const s = await ev(() => { const c = document.querySelector('.u-choices'), open = !!c && getComputedStyle(c).display !== 'none' ? window.__pick([...c.querySelectorAll('.ch-btn')]) : -1; return { screen: window.__T74.screen, open, card: !!document.querySelector('.u-mcard.on') }; });
    if (s?.open >= 0) { await lines(); spoken({ choice: await picked(s.open) }); await tap(String(s.open + 1)); await sleep(500); await tap(String(s.open + 1)); await sleep(900); continue; }
    if (s?.screen === 'cutscene' && PLAY && !opening) { await watch(); continue; }
    if (s?.screen === 'cutscene') { await p.keyboard.down('Enter'); await sleep(2500); await p.keyboard.up('Enter'); await sleep(500); continue; }
    if (s?.screen && !['play', 'hud', 'loading'].includes(s.screen)) { await tap('Escape'); await sleep(900); continue; }
    return;
  } };
  const state = () => ev(() => { const T = window.__T74, m = T.missions, a = m?.active, P = T.player.pos, o = a?.def.objectives[a.idx];
    return { mission: a?.def.id ?? null, idx: a?.idx ?? -1, id: o?.id ?? null, type: o?.type ?? null, text: o?.text ?? '', script: o?.script ?? null, busy: a?.busy ?? false, held: a?.held ?? null, leg: a?.leg ?? 0, x: P.x, z: P.z, inCar: !!T.driving?.driving, act: null, screen: T.screen, hud: document.querySelector('.u-objective .txt')?.textContent ?? '', lead: T.party?.activeId ?? null }; });
  /** a labelled jump. room: into it (the cell that carries its id, else just inside its street door) */
  const jump = async (at, room, off = 0) => {
    const g = await ev(([x, z, d]) => { const T = window.__T74; if (T.driving?.driving) return 'car'; const P = T.player.pos; window.__streetY ??= P.y; if (!T.interiors?.inside(P.x, P.y, P.z)) window.__streetY = P.y; T.player.teleport(x + d, window.__streetY + 1.5, z, T.player.heading ?? 0); T.player.active = false; return 'foot'; }, [at[0], at[1], off]);
    if (g === 'car') await ev(([x, z]) => window.__carTo(x, z), [at[0] + off, at[1]]);
    for (let i = 0; i < 90; i++) { await sleep(1000); const ok = await ev(() => (window.__T74.driving?.driving ? !window.__carHeld : window.__T74.player.active)); if (ok === true) break; }
    // the street's height differs from block to block: down to the ground if it is under him, up to it if he is under it
    await ev(() => { const T = window.__T74, P = T.player.pos; if (T.driving?.driving) return; const up = T.physics.ray(P.x, P.y + 4, P.z, 0, -1, 0, 30, T.player.collider); if (up === null) { const h = T.physics.ray(P.x, P.y + 25, P.z, 0, -1, 0, 60, T.player.collider); if (h !== null) T.player.teleport(P.x, P.y + 25 - h + 0.3, P.z, 0); } });
    if (!room) return true;
    for (let i = 0; i < 90; i++) {
      const w = await ev((ref) => { const T = window.__T74, I = T.interiors; if (!I) return null; const V = T.camera.position.constructor;
        for (const [id, L] of I.live) { const c = L.built.cells.find((q) => q.unit === ref); if (c) { const v = new V((c.box[0] + c.box[3]) / 2, c.box[1] + 0.1, (c.box[2] + c.box[5]) / 2).applyMatrix4(L.matrix); return { x: v.x, y: v.y, z: v.z, by: 'cell' }; } if (id === ref) { const d = I.streetDoors(id)[0]; if (d) return { ...d, by: 'door' }; } }
        return null; }, room);
      if (w && !w.__err) { await ev(([x, y, z]) => { const T = window.__T74; T.player.teleport(x, y + 0.15, z, T.player.heading ?? 0); T.player.active = false; }, [w.x, w.y, w.z]); for (let k = 0; k < 30; k++) { await sleep(1000); if (await ev(() => window.__T74.player.active) === true) break; } return w.by; }
      await sleep(1000);
    }
    return false;
  };
  const target = () => ev(() => { const m = window.__T74.missions, a = m.active; if (!a) return null; const o = a.def.objectives[a.idx], ref = o.route?.length ? o.route[a.leg ?? 0] : o.to ?? o.race?.to ?? o.herd?.to ?? o.at ?? o.marker, w = ref ? m.where(ref) : null; const room = m.roomWanted ?? [o.marker, o.to, o.at].find((r) => r?.startsWith?.('interior.')) ?? null; return { ref: ref ?? null, at: w ? [w.x, w.z] : null, room, radius: o.radius ?? 15 }; });
  /** who is in the scene near the player, by the name on the body */
  const around = (r) => ev((R) => { const T = window.__T74, P = T.player.pos, out = {}; T.scene.traverse((o) => { const m = /^character:([^:]+):/.exec(o.name || ''); if (!m) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const v = new T.THREE.Vector3(); o.getWorldPosition(v); const d = Math.hypot(v.x - P.x, v.z - P.z); if (d < R && Math.abs(v.y - P.y) < 4) out[m[1]] = Math.min(out[m[1]] ?? 99, +d.toFixed(1)); }); return out; }, r).then((v) => { if (v?.__err) throw new Error(`people check: ${v.__err}`); return v; });
  const needs = (id, o, lead) => { if (o?.type !== 'dialogue') return [];
    const st = staging.get(`${id}#${o.id}`), f = path.join(W, 'content/dialogue', `${o.script?.slice(4)}.json`), lines = o.script && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).lines : [];
    return st?.mode === 'voice' ? [] : (st?.people?.filter((q) => !q.if).map((q) => q.who) ?? [...new Set(lines.map((l) => l.speaker).filter((q) => /^(char|npc)\./.test(q ?? '')))]).filter((q) => q !== lead && !(st?.offstage ?? []).includes(q)); };
  /** the room he is really in: its cell, size and floor above the street, and the furniture places (slots) in it. A name that matches is not
   *  a room: Feld's ninth-floor loft was a bare stairwell on the street, and passed (sr5) */
  const roomNow = (room) => ev((ref) => { const T = window.__T74, I = T.interiors, P = T.player.pos, n = I?.inside(P.x, P.y, P.z); if (!n) return null; const L = I.live.get(n.interiorId), c = L?.built.cells.find((q) => q.name === n.cell), b = c?.box, d = I.streetDoors(n.interiorId)[0];
    const slots = I.slots(n.interiorId).filter((q) => I.inside(q.x, q.y + 0.1, q.z)?.cell === n.cell).length; return { unit: n.unit, cell: n.cell, area: b ? Math.round((b[3] - b[0]) * (b[5] - b[2])) : 0, up: d ? +(P.y - d.y).toFixed(1) : null, slots, match: n.unit === ref || n.interiorId === ref || n.cell === ref }; }, room);
  const L = require('./legs.cjs')({ p, ev, sleep, gameT, tap, draw: (on) => draw(on) });
  /** on the way to a step's place: by his own legs or the cab where he plays, else (or when that fails) by a jump that is written down */
  const travel = async (at, room, off, radius, stop, run = true) => {
    if (PLAY) {
      const w = await L.where(); let r, how = '';
      if (room) { r = await L.goIn(room, { stop: null }); how = 'WALKED in'; }
      else if (w.car) { r = await L.drive({ x: at[0], z: at[1] }, { radius: Math.max(5, radius - 3), stop }); how = 'AI-DRIVEN'; }
      else { r = w.in ? await L.goOut() : { ok: true }; if (r.ok) r = await L.walkTo({ x: at[0], z: at[1] }, { radius: Math.max(2, radius - 4), stop, run }); how = 'WALKED'; }
      if (r.ok) return `${how} ${r.path ?? 0} m in ${r.s ?? 0} game s; ${r.note ?? ''}`;
      const j = await jump(at, room, off); return `SKIPPED the way there (${r.why}${r.path ? `, after ${r.path} m` : ''}), JUMPED${room ? ` (${j})` : ''}; `;
    }
    const j = await jump(at, room, off); return room ? `JUMPED into ${room} (${j}); ` : 'JUMPED there; ';
  };
  const face = (x, z) => ev(([X, Z]) => { const T = window.__T74, P = T.player.pos, o = T.orbit; if (!o) return false; o.yaw = Math.atan2(-(X - P.x), -(Z - P.z)); o.pitch = -0.02; return true; }, [x, z]);

  try {
    await p.addInitScript(() => { Element.prototype.requestPointerLock = async function () {}; }); // the headless browser floods a page that holds the mouse with move events: frames fall to a quarter and its memory grows without end (perf)
    await p.addInitScript((w) => { window.__pick = (B) => { const open = (b) => b.getAttribute('aria-disabled') !== 'true', nth = w.length === 1 && /^\d+$/.test(w[0]) ? +w[0] : 0; if (nth) { const o = B.map((b, i) => (open(b) ? i : -1)).filter((i) => i >= 0); return o[Math.min(o.length, nth) - 1] ?? -1; } const k = B.findIndex((b) => open(b) && w.some((q) => b.textContent.toLowerCase().includes(q))); return k >= 0 ? k : B.findIndex(open); }; }, (process.env.BOT_PICK ?? '').toLowerCase().split('|').filter(Boolean));
    const SAVE = process.env.BOT_SAVE ? JSON.parse(fs.readFileSync(process.env.BOT_SAVE, 'utf8')) : null;
    if (SAVE) { // the player's own browser store, as the game writes it (IdbSaveStore)
      await p.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>.</title>' })); await p.goto(`${BASE}blank.html`);
      await p.evaluate((d) => new Promise((res, rej) => { const o = indexedDB.open('t74-saves', 1); o.onupgradeneeded = () => { o.result.createObjectStore('profiles', { keyPath: 'id' }); o.result.createObjectStore('blobs', { keyPath: 'key' }); o.result.createObjectStore('pointers', { keyPath: 'key' }); }; o.onerror = () => rej(o.error);
        o.onsuccess = () => { const t = o.result.transaction(['profiles', 'blobs', 'pointers'], 'readwrite'), json = JSON.stringify(d); t.objectStore('profiles').put({ id: 'p1', name: 'Player 1', createdAt: d.savedAt, lastPlayedAt: d.savedAt }); t.objectStore('blobs').put({ key: 'p1/auto-1/g1', json }); t.objectStore('pointers').put({ key: 'p1/auto-1', blob: 'p1/auto-1/g1', meta: { slot: 'auto-1', label: d.label, savedAt: d.savedAt, playtimeSec: d.playtimeSec, version: d.version, bytes: json.length } }); t.oncomplete = () => { o.result.close(); res(true); }; t.onerror = () => rej(t.error); }; }), SAVE);
    }
    await p.goto(`${BASE}?webgl=1&quality=${process.env.BOT_QUALITY ?? 'low'}&dpr=${process.env.BOT_DPR ?? 0.5}&seed=${SEED}${process.env.BOT_URL ? `&${process.env.BOT_URL}` : ''}`, { timeout: 180000 });
    await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 600000, polling: 2000 });
    const START = SAVE ? 'continue' : 'new game';
    await p.waitForFunction((t) => [...document.querySelectorAll('button')].some((x) => x.textContent.trim().toLowerCase().startsWith(t)), START, { timeout: 600000, polling: 1000 }).catch(() => {});
    await ev((t) => { [...document.querySelectorAll('button')].find((x) => x.textContent.trim().toLowerCase().startsWith(t))?.click(); }, START);
    await p.waitForFunction(() => ['cutscene', 'play'].includes(window.__T74.screen), null, { timeout: 600000, polling: 3000 }).catch(() => {});
    for (let i = 0; i < 40 && (await state())?.screen !== 'play'; i++) await modals();
    opening = false;
    const arm = async () => {
    // a car set down somewhere: held above the spot, frame by frame, until the ground there exists (it is built a chunk at a time), then
    // put on it. Without the hold it fell through the city (sr4). The street's height is the last one he really stood at
    await ev(() => { let run = 0; window.__carTo = (x, z) => { const T = window.__T74, v = T.driving.car.v, W = T.physics.world, R = T.RAPIER, me = ++run, y0 = window.__carY ?? v.object.position.y, yaw = v.object.rotation.y; let n = 0;
      const gy = (top) => { const h = W.castRay(new R.Ray({ x, y: top, z }, { x: 0, y: -1, z: 0 }), 60, true, undefined, undefined, undefined, v.physics?.body); return h ? top - (h.timeOfImpact ?? h.toi) : null; };
      window.__carHeld = true; const f = () => { if (me !== run || !T.driving.driving) { window.__carHeld = false; return; } const g = gy(y0 + 12);
        if (g !== null && T.physics.readyAround(x, z, T.world.manifest.chunkSize) && ++n > 2) { window.__carY = g + 0.8; v.setPose({ x, y: g + 0.8, z, yaw }); window.__carHeld = false; return; }
        v.setPose({ x, y: y0 + 1, z, yaw }); requestAnimationFrame(f); }; f(); }; });
    await p.mouse.click(640, 360); await sleep(1500);
    // on the way a frame every 5 s is drawn all the same: with none for minutes the page's memory grew to 6 GB and it stood still (perf is testing it)
    await ev((n) => { window.__drawEvery = n; }, Number(process.env.BOT_DRAW_MS ?? 5000));
    };
    await arm();
    const has = await ev(() => { const T = window.__T74; return Object.fromEntries(['missions', 'player', 'party', 'driving', 'interiors', 'gameplay', 'sim', 'physics', 'orbit', 'worldClock'].map((k) => [k, !!T[k]])); });
    await step(SAVE ? 'Continue to play' : 'New Game to play', (await state())?.screen === 'play', `${SAVE ? `save "${SAVE.label}" (${path.basename(process.env.BOT_SAVE)}); ` : ''}debug handles ${JSON.stringify(has)}`);

    for (let num = Number(FROM); num <= Number(TO) && Date.now() < deadline; num++) {
      const id = await ev((k) => [...window.__T74.missions.missions.values()].find((m) => m.number === k && m.kind !== 'side')?.id ?? null, num); if (!id) break;
      let s = await state();
      if (s.mission !== id) {
        if (s.mission) await ev(() => window.__T74.missions.abandon());
        // clock to the opening of its window on its first day, everything before it done; then to its start, by jump
        for (let i = 0; i < 4 && (await state()).inCar; i++) { await tap('KeyF'); await sleep(4000); } // the last job's car stays where it is
        // the game's own way to the next job: the card "The next job is on Saturday", and its button. The bot turned the clock behind it before
        let card = ''; if (PLAY && num > Number(FROM)) { const up = () => ev(() => { const m = document.querySelector('.u-gap'), b = m && getComputedStyle(m).display !== 'none' ? [...m.querySelectorAll('.ts-btns button')][0] : null, q = b?.getBoundingClientRect(); return q && q.width ? { x: q.x + q.width / 2, y: q.y + q.height / 2, text: m.textContent.replace(/\s+/g, ' ').trim().slice(0, 140) } : null; });
          await draw(true); let c = null; for (let i = 0; i < 40 && !c; i++) { await sleep(1000); c = await up(); if (c?.__err) c = null; } if (c) { await shot(`M${num} the way to it`); const d0 = await ev(() => window.__T74.worldClock.date); await draw(true); await p.mouse.click(c.x, c.y); for (let i = 0; i < 30 && (await ev(() => window.__T74.worldClock.date)) === d0; i++) await sleep(500); await sleep(5000); card = (await ev(() => window.__T74.worldClock.date)) !== d0 ? `by the card "${c.text}", Go there now; ` : 'the card did not take him there; '; } else card = 'no card led him to it; '; await draw(false); }
        const r = await ev((mid) => { const T = window.__T74, m = T.missions, d = m.missions.get(mid), q = d.requires ?? {}, st = m.host.state(), t0 = `${T.worldClock.date} ${Math.floor(T.worldClock.minutes / 60)}:${String(Math.floor(T.worldClock.minutes % 60)).padStart(2, '0')}`; const earlier = [...m.missions.values()].filter((x) => x.kind !== 'side' && x.number < d.number && !String(st.missions[x.id] ?? '').startsWith('done')).map((x) => x.number); for (const x of m.missions.values()) if (x.kind !== 'side' && x.number < d.number) st.missions[x.id] ??= 'done', st.missions[x.id] = 'done';
          if (m.status(mid) !== 'available' && m.active?.def.id !== mid) { if (q.dateRange && T.worldClock.date < q.dateRange[0]) T.worldClock.date = q.dateRange[0]; if (q.timeWindow) { const [h, mm] = q.timeWindow[0].split(':').map(Number); T.worldClock.minutes = h * 60 + mm + 5; } }
          const lead = d.playAs && T.party.activeId !== d.playAs ? d.playAs : null; const at = m.where(d.start.at ?? d.start.marker); return { t0, t1: `${T.worldClock.date} ${Math.floor(T.worldClock.minutes / 60)}:${String(Math.floor(T.worldClock.minutes % 60)).padStart(2, '0')}`, rigged: earlier, date: T.worldClock.date, status: m.status(mid), lead, at: at ? [at.x, at.z] : null, type: d.start.type, who: d.start.who ?? null, room: d.start.type === 'enter_interior' ? d.start.marker : null, act: st.act }; }, id);
        if (r.lead) { const sw = await ev((l) => window.__T74.missions.host.switchLead(l, null, 'hard').then((v) => v), r.lead); await step(`M${num} play as ${r.lead.slice(5)}`, sw === true && (await state()).lead === r.lead, 'as the lead picker does'); }
        // to its start as a player goes, on foot and in by the door; this was a jump that nobody wrote down
        let talked = card + (r.t0 !== r.t1 ? `CLOCK set by the bot, ${r.t0} to ${r.t1}; ` : '');
        if (process.env.BOT_NEAR) { await jump(process.env.BOT_NEAR.split(',').map(Number)); talked += `JUMPED to ${process.env.BOT_NEAR} (BOT_NEAR); `; }
        if (r.at) { if (PLAY) { /* no job is on, so no route is drawn: a cross on the map, as a player pencils it */ const pin = (at) => ev((q) => { const T = window.__T74, P = T.player.pos; T.ui.model.setWaypoint(q ? { x: q[0], z: q[1] } : null, { x: P.x, z: P.z, inVehicle: !!T.driving?.driving }); return !!T.ui.model.route; }, at); talked += `waypoint on the map${await pin(r.at) === true ? '' : ' (no route yet)'}; to its start: ${await travel(r.at, r.room, r.type === 'talk' ? 14 : 0, r.type === 'talk' ? 14 : 6, async () => (await state()).mission === id)}`; await pin(null); } else await jump(r.at, r.room, r.type === 'talk' ? 14 : 0); }
        if (r.type === 'talk') { let g = null; for (let i = 0; i < 60 && !g; i++) { await sleep(1500); const a = await around(60); g = a?.[r.who] !== undefined ? a : null; } talked += g ? `${r.who.slice(5)} stands ${g[r.who]} m off; ` : `${r.who} NOT in the world; `;
          const gv = PLAY ? await ev((mid) => { const g = window.__T74.missions.givers.get(mid); return g ? { x: g.x, z: g.z } : null; }, id) : null, gw = gv && !gv.__err ? await L.walkTo(gv, { radius: 1.8, budget: 60, run: false, route: false }) : null; if (gw) talked += gw.ok ? `WALKED up to him, ${gw.path} m; ` : `(${gw.why}) `;
          if (!gw?.ok) { if (PLAY) talked += 'JUMPED up to him; '; await ev((mid) => { const m = window.__T74.missions, g = m.givers.get(mid); if (g) window.__T74.player.teleport(g.x + 1.4, window.__T74.player.pos.y, g.z, 0); }, id); } await sleep(gw?.ok ? 800 : 3000); const lab = await ev(() => window.__T74.gameplay.g.contextAction()?.kind ?? null); talked += `context ${lab}; `; if (lab !== 'talk') talked += `NO TALK offered: ${JSON.stringify(await ev((mid) => { const T = window.__T74, m = T.missions, g = m.givers.get(mid), P = T.player.pos, w = g?.at?.() ?? null, n = m.nearestTalkable(P.x, P.z, 30), r = (v) => +v.toFixed(1); return { screen: T.screen, me: [r(P.x), r(P.z)], giver: g && { x: r(g.x), z: r(g.z), down: g.down, really: w && [r(w.x), r(w.z)] }, nearest: n && [n.id, r(Math.hypot(n.x - P.x, n.z - P.z))], active: m.active?.def.id ?? null }; }, id))}; `; if (lab === 'talk') await tap('KeyE'); await sleep(2500); if ((await state()).mission !== id) { await ev((mid) => window.__T74.missions.talk(mid), id); talked += 'begun by missions.talk (bot) ; '; } }
        for (let i = 0; i < 40 && (await state()).mission !== id; i++) {
          await sleep(1500); await modals(); const o = (await state()).mission;
          if (o && o !== id) { talked += `${o} had begun instead (dropped by the bot); `; await ev(() => window.__T74.missions.abandon()); if (r.type === 'talk') await ev((mid) => window.__T74.missions.talk(mid), id); }
        }
        s = await state(); await step(`M${num} ${id.slice(8)} begins`, s.mission === id, `${talked}${r.status}, act ${r.act}, ${r.date}${r.rigged.length ? `; NOT played before it: ${r.rigged}` : ''}`);
        if (s.mission !== id) continue;
      }
      // BOT_AT=o4: begin at that step (for finding a fault; such a run proves nothing about the steps before it and is marked)
      if (process.env.BOT_AT) { const w = await ev(([mid, at]) => { const m = window.__T74.missions, d = m.active.def, i = d.objectives.findIndex((o) => o.id === at), prev = d.objectives[i - 1]; m.begin(d, i); const q = prev && m.where(prev.route?.at(-1) ?? prev.to ?? prev.at ?? prev.marker ?? prev.place ?? ''); return q ? [q.x, q.z] : null; }, [id, process.env.BOT_AT]); if (Array.isArray(w)) await jump(w); await sleep(4000); await step(`M${num}.${process.env.BOT_AT} started here`, true, 'JUMPED: BOT_AT, not a played mission'); s = await state(); }
      const tries = {}; let end = null, quitDone = false, idled = false;
      while (Date.now() < deadline) {
        s = await state(); if (s.mission !== id) { end = await ev((mid) => ({ status: window.__T74.missions.host.state().missions[mid], act: window.__T74.missions.host.state().act }), id); break; }
        // oversight's check, 24 Dec: at BOT_QUIT=o4 the page is closed in the middle of the step and opened again, and he goes on with Continue
        if (process.env.BOT_QUIT && process.env.BOT_QUIT === s.id && !quitDone) { quitDone = true; await sleep(6000); const was = await ev(() => { const T = window.__T74, g = T.gameplay?.g, P = T.player.pos, A = T.missions.active; return { mission: A?.def.id, step: A?.def.objectives[A.idx]?.id, at: [Math.round(P.x), Math.round(P.z)], inCar: !!T.driving?.driving, indoors: !!T.interiors?.inside(P.x, P.y, P.z), clock: `${T.worldClock.date} ${Math.floor(T.worldClock.minutes / 60)}:${String(Math.floor(T.worldClock.minutes % 60)).padStart(2, '0')}`, money: g?.inv?.ensure?.(T.party.activeId)?.money ?? null }; }); await shot(`M${num}.${s.id} before quitting`);
          await p.reload({ timeout: 180000 }); await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 600000, polling: 2000 }); await sleep(3000); const offered = await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => /^continue/i.test(x.textContent.trim())); if (b) b.click(); return b ? b.textContent.trim().slice(0, 80) : null; });
          await p.waitForFunction(() => ['cutscene', 'play'].includes(window.__T74.screen), null, { timeout: 600000, polling: 3000 }).catch(() => {}); for (let i = 0; i < 40 && (await state())?.screen !== 'play'; i++) await modals(); await arm(); for (let i = 0; i < 40 && (await state()).mission !== id; i++) await sleep(1500);
          const now = await ev(() => { const T = window.__T74, g = T.gameplay?.g, P = T.player.pos, A = T.missions.active; return { mission: A?.def.id ?? null, step: A?.def.objectives[A.idx]?.id ?? null, at: [Math.round(P.x), Math.round(P.z)], inCar: !!T.driving?.driving, indoors: !!T.interiors?.inside(P.x, P.y, P.z), clock: `${T.worldClock.date} ${Math.floor(T.worldClock.minutes / 60)}:${String(Math.floor(T.worldClock.minutes % 60)).padStart(2, '0')}`, money: g?.inv?.ensure?.(T.party.activeId)?.money ?? null }; });
          await step(`M${num}.${s.id} QUIT and Continue`, !!offered && now?.mission === id, `Continue ${offered ? `"${offered}"` : 'NOT OFFERED'}; before ${JSON.stringify(was)}; after ${JSON.stringify(now)}`); if (now?.mission !== id) { end = { status: 'gone after Continue' }; break; } continue; }
        const key = `${s.idx}.${s.leg}`, name = `M${num}.${s.id} ${s.type}: ${s.text}`; tries[key] = (tries[key] ?? 0) + 1;
        if (tries[key] > 2) { await step(name, false, 'twice without getting on; moved past it by the bot (missions.next)'); await ev(() => window.__T74.missions.next()); continue; }
        const room0 = (await target())?.room; if (room0 && s.inCar) { for (let i = 0; i < 4 && (await state()).inCar; i++) { await tap('KeyF'); await sleep(4000); } s = await state(); }
        let police = ''; if (/^Lose the police/.test(s.hud) || (s.type !== 'evade' && await ev(() => !!window.__T74.missions.current?.()?.requireNoHeat && !!window.__T74.missions.host.wanted?.()) === true)) {
          // where he plays he waits it out, out of sight indoors where he is, up to ten game minutes; only then are they called off
          const hot = () => ev(() => window.__T74.missions.host.wanted?.() === true), g0 = await gameT(), w0 = Date.now(); if (PLAY) { await draw(false); while (await hot() === true && (await gameT()) - g0 < 600 && Date.now() - w0 < 1200000 && (await state()).mission === id) { await modals(); await sleep(3000); } await draw(true); }
          if (await hot() !== true) { police = `the police looked for him for ${((await gameT()) - g0).toFixed(0)} game s and gave up; `; await sleep(2000); }
          else { const k = await ev(() => { const P = window.__T74.gameplay.g.policeSys, R = [...P.reports]; for (const r of R) P.clear(r, 'bribe'); return R.length; }); await sleep(4000); police = `POLICE called off by the bot (${k} reports)${PLAY ? ` after ${((await gameT()) - g0).toFixed(0)} game s of waiting` : ''}; `; }
          s = await state(); if (s.mission !== id) continue; }
        // the step wants its car and he is out of it (after a chase on foot): back to it, by jump, and in with F
        let back = ''; for (let i = 0; i < 3 && /^Get back in/.test((await state()).hud); i++) {
          await ev(() => { const T = window.__T74, m = T.missions, a = m.active; let r = null; for (let k = a.idx; k >= 0 && !r; k--) r = a.def.objectives[k].vehicle ?? null; const c = r && m.host.missionVehicle(r); if (c) T.player.teleport(c.x + 1.9, T.player.pos.y + 0.3, c.z, 0); });
          await sleep(4000); await tap('KeyF'); await sleep(4500); back = 'JUMPED back to the car, in with F; '; } if (back) s = await state();
        const T = await target(); const gs0 = await gameT(); const roomy = !['dialogue', 'enter_interior'].includes(s.type) ? await ev(() => { const a = window.__T74.missions.active; return typeof a?.said === 'string' && a.said.startsWith('interior.') ? a.said : null; }) : null;
        const wayIn = roomy ? `HUD "${s.hud}"; ${await travel(T?.at ?? [s.x, s.z], roomy, 0, 2, null)}` : ''; let notes = police + back + wayIn, ok = true; const left = async () => { const q = await state(); return q.mission !== id || q.idx !== s.idx || q.leg !== s.leg; };
        const until = async (sec, each) => { for (const w = Date.now(); Date.now() - w < sec * 1000;) { if (await left()) return true; if (!each) { for (let i = 0; i < 5; i++) { await sleep(250); if (await left()) return true; } } await modals(); if (each) { await each(); await sleep(1500); } } return left(); };
        // the marker is on another room of this floor (the corridor, room 1112) or on the desk: to it, as a player would
        // somebody has begun to talk to him: he stops and listens (he walked on past Mr. Hollis, and there was no picture of him)
        const spoken = async () => s.type === 'dialogue' && (await ev(() => { const m = window.__T74.missions, a = m.active; return !!a?.busy; })) === true;
        // a wait: the card 'Wait until 11:00 PM', then the clock running once he has said yes. Both are photographed
        let waited = false; const asks = async () => s.type === 'wait' && (await ev(() => [...document.querySelectorAll('.u-wait:not(.u-gap)')].some((m) => getComputedStyle(m).display !== 'none' && /Wait until/.test(m.textContent)))) === true;
        const waitPictures = async () => { if (waited || !PLAY || s.type !== 'wait') return; await draw(true); for (let i = 0; i < 40 && !(await asks()) && !(await left()); i++) await sleep(250); if (!(await asks())) { notes += 'NO PICTURE of the wait: no card came; '; return; } waited = true; await shot(`${name} the card`); await draw(true); await tap('Enter'); await sleep(200); await shot(`${name} waiting`); };
        const marked = async () => { if (!PLAY || !T?.room) return; for (let i = 0; i < 3 && !(await left()); i++) {
          const q = await ev(() => { const m = window.__T74.missions, a = m.active, o = a?.def.objectives[a.idx], P = window.__T74.player.pos, room = m.roomWanted; if (!o || !room) return null; const w = m.host.player().where?.ids ?? [], c = o.room && !w.includes(o.room) ? m.host.cellSpot?.(room, o.room) : null, d = !c && (o.type === 'wait' || (o.type === 'dialogue' && !m.staged)) && /\bdesk\b/i.test(o.text ?? '') ? m.host.deskSpot?.(room) : null, t = c ?? d; return t && Math.hypot(t.x - P.x, t.z - P.z) > 1.2 ? { x: t.x, z: t.z, what: c ? o.room : 'the desk' } : null; });
          if (!q || q.__err) return; const bare = q.what === 'the desk' ? null : await L.bareIn(q.what), to = bare && !bare.__err ? bare : q; const w = await L.walkTo({ x: to.x, z: to.z }, { radius: bare ? 0.6 : 1, budget: 40, run: false, route: false, stop: async () => (await left()) || (await spoken()) || (await asks()) }); if (await spoken()) { notes += 'spoken to on the way there; '; return; } notes += `walked to ${q.what}, ${w.path ?? 0} m${w.ok ? '' : ` (${w.why})`}; `; if (await asks()) return; if (w.ok) return; } }; // (at once: the clock has run to eleven in two seconds)
        await sleep(1200); await marked(); await waitPictures();
        if (s.type === 'dialogue') {
          if (s.held && T.room) { notes += `HUD "${s.hud}"; ${await travel(T.at ?? [s.x, s.z], T.room, 0, 2, null)}`; for (let i = 0; i < 20 && (await state()).held; i++) await sleep(1500); }
          // the police came looking while he was here and the scene waits for them to give up: so does he, indoors
          if (PLAY && s.held && (await ev(() => !!window.__T74.missions.current?.()?.requireNoHeat && window.__T74.missions.host.wanted?.() === true)) === true) { const g = await gameT(), w = Date.now(); await draw(false); while (Date.now() - w < 1200000 && (await gameT()) - g < 600 && (await ev(() => window.__T74.missions.host.wanted?.() === true)) === true) { await modals(); await sleep(2500); } notes += `waited ${((await gameT()) - g).toFixed(0)} game s for the police to give up; `; }
          const want = needs(id, s, s.lead);
          for (let i = 0; i < 12 && (await state()).held && (PLAY || !T.room); i++) { const q = await ev(() => { const m = window.__T74.missions, P = window.__T74.player.pos, L = [...(m.staged?.who ?? [])].map((w) => m.host.stagedAt?.(w)).filter(Boolean).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); return L[0] ? { ...L[0], d: Math.hypot(L[0].x - P.x, L[0].z - P.z) } : null; });
            if (T.room && (!q || i > 5)) { const c = await L.roomPoint(T.room); if (c) { const w = await L.walkTo({ x: c.x, z: c.z }, { radius: 0.8, budget: 30, run: false, route: false, stop: async () => !(await state()).held }); notes += `to the middle of the room${w.ok ? '' : ` (${w.why})`}; `; } await sleep(1500); if (!q || i > 8) continue; }
            if (!q) { await sleep(2000); continue; } if (i === 0) notes += `the scene waited; walked up from ${q.d.toFixed(0)} m; `; if (PLAY && i < 3) { const car = (await state()).inCar, go = async () => !(await state()).held, w = car ? (q.d < 30 ? await L.creep({ x: q.x, z: q.z }, { stop: go }) : await L.drive({ x: q.x, z: q.z }, { radius: 10, budget: 120, stop: go })) : await L.walkTo({ x: q.x, z: q.z }, { radius: T.room ? 1.6 : 4.5, budget: 90, run: false, route: false, stop: go }); if (car && q.d < 30) notes += `DRIVEN up to them with the keys, ${w.path ?? 0} m; `; if (w.ok) { await sleep(1500); continue; } notes += `(${w.why}) `; if (i < 2) continue; } if ((await state()).inCar) { notes += 'JUMPED the car up to them; '; await ev(([x, z, d]) => { const P = window.__T74.driving.car.v.object.position, L = d || 1; window.__carTo(x + (P.x - x) / L * 7, z + (P.z - z) / L * 7); }, [q.x, q.z, q.d]); await sleep(5000); continue; } await face(q.x, q.z); await hold('KeyW', Math.min(6, Math.max(0.6, (q.d - 4) / 3.4)), async () => !(await state()).held || (await ev(([x, z]) => Math.hypot(x - window.__T74.player.pos.x, z - window.__T74.player.pos.z) < 4, [q.x, q.z])) === true); if (i > 8 && q.d > 5 && !T.room) { notes += 'JUMPED up to them; '; await jump([q.x + 2, q.z + 2]); } }
          // it may play as a film: then the film is the scene, shot by shot, and afterwards its people may be gone
          if (PLAY) { let film = false; for (let i = 0; i < 14 && !film && !(await left()); i++) { if ((await state())?.screen === 'cutscene') { film = true; await watch(); } else await sleep(200); }
            if (film) { const done = await until(60); await step(name, done, `${notes}played as a cutscene${done ? '' : '; the step did not finish'}`, false); if (!done) tries[key] = 3; continue; } }
          const caught = await ev(() => window.__T74.missions.heldAgent ?? null), R = s.inCar ? 32 : 16; let seen = {}, looks = 0; for (let i = 0; i < 24 && (i === 0 || !(await left())); i++) { const was = !(await left()); seen = { ...(await around(R)) }; if (was) looks++; if (want.every((q) => seen[q] !== undefined)) break; await sleep(1500); }
          const front = want.length ? await ev((ids) => { const T = window.__T74, P = T.player.pos; let b = null, bd = 99; T.scene.traverse((o) => { const m = /^character:([^:]+):/.exec(o.name || ''); if (!m || !ids.includes(m[1]) || !o.visible) return; const v = new T.THREE.Vector3(); o.getWorldPosition(v); const d = Math.hypot(v.x - P.x, v.z - P.z); if (d < bd && Math.abs(v.y - P.y) < 3) { bd = d; b = [v.x, v.z]; } }); return b; }, want) : null; if (PLAY && want.length && !(await left())) { // as it begins, with every speaker's place in the picture, his clothes, and whether anything stands before him: names, not guesses
            const who = await ev((ids) => { const T = window.__T74, P = T.player.pos, C = T.camera, out = []; T.scene.traverse((o) => { const m = /^character:([^:]+):/.exec(o.name || ''); if (!m || !ids.includes(m[1])) return; const v = new T.THREE.Vector3(); o.getWorldPosition(v); const h = v.clone(); h.y += 1.6; const q = h.clone().project(C), d = h.distanceTo(C.position), u = h.clone().sub(C.position).normalize(), hit = T.physics.ray(C.position.x, C.position.y, C.position.z, u.x, u.y, u.z, Math.max(0.1, d - 0.5), T.player.collider); const parts = []; o.traverse((c) => { if (c.isMesh && c.visible) parts.push(c.name || c.material?.name || '?'); }); out.push({ who: m[1], shown: o.visible, m: +Math.hypot(v.x - P.x, v.z - P.z).toFixed(1), x: Math.round((q.x + 1) * 640), y: Math.round((1 - q.y) * 360), inFront: q.z < 1, blockedAt: hit === null ? null : +hit.toFixed(1), parts: [...new Set(parts)].slice(0, 24) }); }); return out; }, [...want, s.lead].filter(Boolean));
            fs.appendFileSync(path.join(OUT, 'speakers.jsonl'), JSON.stringify({ step: name, file: await shot(`${name} begins`), who }) + '\n'); }
          if (PLAY) { const g = await gameT(); for (let i = 0; i < 30 && (await gameT()) - g < 3 && !(await left()); i++) await sleep(300); } // the game's own framing is what the picture has to show: no hand on the camera
          else if (Array.isArray(front)) await face(front[0], front[1]);
          const miss = want.filter((q) => seen[q] === undefined), held = caught, really = miss.filter((q) => q !== held); await shot(`${name} people`);
          notes += `${want.length ? want.map((q) => `${q} ${seen[q] !== undefined ? `${seen[q]} m` : q === held ? 'is the one caught' : looks ? 'MISSING' : 'not looked for in time'}`).join(', ') : 'nobody to see'}; `; ok = !really.length || !looks;
          const inRoom = T.room ?? (await ev((k) => window.__T74.missions.placeBefore?.(window.__T74.missions.active?.def ?? { objectives: [], start: {} }, k) ?? null, s.idx)); if (typeof inRoom === 'string' && inRoom.startsWith('interior.')) { const q = await roomNow(inRoom), high = /(\d+)(st|nd|rd|th)[ -]floor/i.exec(read('content/interiors.json').interiors.find((i) => i.id === inRoom)?.address ?? '');
            notes += q ? `room ${q.cell} (${q.unit}): ${q.area} m2, ${q.slots} places, ${q.up} m above the street; ` : 'NOT IN ANY ROOM; '; const named = await ev(() => { const m = window.__T74.missions, a = m.active; return a?.def.objectives[a.idx]?.room ?? null; }); // (the step names the very room, a corridor: that is its room, furniture or not)
            if (!q || !q.match || q.area < 8 || (!q.slots && q.cell !== named) || (high && Number(high[1]) > 1 && q.up < 2.5)) { ok = false; notes += 'NOT THE ROOM IT SHOULD BE; '; } }
          const done = await until(240); if (!done) { notes += 'lines did not end; '; ok = false; }
        } else if (s.type === 'photo') {
          let how = ''; if (PLAY) how = await travel(T.at, T.room, 0, T.radius, left); else await jump(T.at, null, 0); const o = await ev(() => { const m = window.__T74.missions, a = m.active, q = a.def.objectives[a.idx]; return { subject: q.subject, with: q.with ?? null }; }); let took = false, why = '';
          for (let i = 0; i < 45 && !(await left()); i++) { await modals();
            const b = await ev((q) => { const a = window.__T74.gameplay.g.photoFind(q.subject); if (!a) return null; const w = a.pos, P = window.__T74.player.pos; return { x: w[0], y: w[1], z: w[2], d: Math.hypot(w[0] - P.x, w[2] - P.z), ready: window.__T74.gameplay.g.photoReady() }; }, o);
            if (!b || b.__err) { why = 'subject not in the world'; await sleep(1500); continue; }
            if (PLAY && i % 9 === 0) { const a0 = Math.atan2((await L.where()).x - b.x, (await L.where()).z - b.z) + (i / 9) * 0.7, w = await L.walkTo({ x: b.x + Math.sin(a0) * 9, z: b.z + Math.cos(a0) * 9 }, { radius: 1.5, budget: 60, run: false, route: false, stop: left }); how += w.ok ? `walked round to it, ${w.path} m; ` : `(${w.why}) `; }
            else if (i % 9 === 0) await ev(([x, y, z, k]) => { const a = k * 0.7; window.__T74.player.teleport(x + Math.sin(a) * 11, y + 0.1, z + Math.cos(a) * 11, 0); }, [b.x, b.y, b.z, i / 9]);
            await face(b.x, b.z); await sleep(1200); const c = await ev(() => ({ kind: window.__T74.gameplay.g.contextAction()?.kind ?? null, miss: window.__T74.gameplay.g.photoMiss?.() ?? null })); why = `context ${c.kind}, picture ${c.miss ?? 'good'}`;
            if (c.kind === 'photo') { await shot(`${name} framed`); await tap('KeyE'); await sleep(2000); took = await left(); }
          }
          notes = `${how}${o.subject}${o.with ? ` with ${o.with}` : ''}: ${took ? 'photographed with E' : `NOT taken (${why})`}`; ok = took;
        } else if (s.type === 'switch_to') { const w = Date.now(); await until(90); const q = await state(); ok = q.lead !== s.lead; notes = `${s.lead} → ${q.lead} by itself in ${Math.round((Date.now() - w) / 1000)} s, at ${q.x.toFixed(0)},${q.z.toFixed(0)}`; }
        else if (s.type === 'enter_vehicle') {
          let way = ''; if (PLAY) { let c = null; for (let i = 0; i < 20 && !c && !(await left()); i++) { c = await ev(() => { const m = window.__T74.missions, o = m.active?.def.objectives[m.active.idx]; return (o && m.host.missionVehicle(o.vehicle)) || null; }); if (!c || c.__err) { c = null; await sleep(1500); } }
            if (!c) way = 'NO mission car in the world; '; else { const ready = () => ev(() => window.__T74.driving?.nearestCar?.()?.kind === 'own').then((v) => v === true), w = (await ready()) ? { ok: true, path: 0 } : await L.walkTo({ x: c.x, z: c.z }, { radius: 1.6, budget: 120, stop: async () => (await left()) || (await ready()) }); way = w.ok ? `WALKED to it, ${w.path} m; ` : `(${w.why}) `;
              for (let i = 0; i < 4 && !(await left()) && await ready(); i++) { await shot(`${name} at the car`); await tap('KeyF'); await sleep(3500); } } if (!(await left())) way += 'JUMPED to the car; '; }
          for (let i = 0; i < 4 && !(await left()); i++) { await ev(() => { const T = window.__T74, m = T.missions, o = m.active.def.objectives[m.active.idx], c = m.host.missionVehicle(o.vehicle); if (c) T.player.teleport(c.x + 1.9, T.player.pos.y + 0.2, c.z, 0); }); await sleep(3500); await tap('KeyF'); await sleep(3500); }
          ok = await left(); notes = way + (ok ? 'in the mission car with F' : 'F did not board it');
        } else if ((s.type === 'chase' || s.type === 'follow' || s.type === 'evade') && !(await ev(() => !!window.__T74.missions.active.def.objectives[window.__T74.missions.active.idx].witness))) {
          let out = ''; if (PLAY && (await L.where()).in) { const x = await L.goOut(); out = x.ok ? `out to the street; ${x.note ?? ''}` : `SKIPPED the way out (${x.why}), JUMPED; `; if (!x.ok) { const e = await ev(() => { const w = window.__T74.interiors.inside(window.__T74.player.pos.x, window.__T74.player.pos.y, window.__T74.player.pos.z), q = w && window.__T74.interiors.entrance(w.interiorId); return q ? [q.x, q.z] : null; }); if (e) await jump(e); } }
          let a = null; for (let i = 0; i < 40 && !a && !(await left()); i++) { await sleep(1000); a = await ev(() => { const v = window.__T74.missions.host.agentState?.(); return v && v !== 'failed' ? { d: v.distance, state: v.state, x: v.x, z: v.z } : null; }); }
          const kind = await ev(() => window.__T74.missions.active?.chase?.kind ?? null), g0 = await gameT(); notes = out + (a ? `${kind}: he is there, ${a.d.toFixed(0)} m; ` : 'NOBODY appeared; '); ok = !!a;
          const fair = !!process.env.BOT_FAIR && (kind === 'catch' || kind === 'tail'); if (a) { if (fair) await draw(true); else { await face(a.x, a.z); await shot(`${name} on`); } let far = a.d; for (let i = 0; i < (fair ? 0 : kind === 'race' && !process.env.BOT_FAIR ? 40 : process.env.BOT_FAIR ? 1 : 8) && !(await left()); i++) { await sleep(2500); const v = await ev(() => window.__T74.missions.host.agentState?.()); if (v?.distance) far = Math.max(far, v.distance); } notes += `up to ${far.toFixed(0)} m off after ${((await gameT()) - g0).toFixed(0)} game s; `;
            // BOT_FAIR, a race: the sim's debug driver takes the wheel. It drives a cab of its own from here to the finish by the streets, the
            // lights and the traffic, at a cab's speed, and the player's cab is set where it is, frame by frame. No jump, but not a hand on
            // the wheel either: it shows whether the race can be won at an ordinary pace, and is written down as AI-driven
            if (process.env.BOT_FAIR && kind === 'race' && !(await left())) {
              const g1 = await gameT(), w1 = Date.now(), ok1 = await ev(() => { const T = window.__T74, m = T.missions, c = m.active.chase, v = T.driving.car?.v, S = T.sim; if (!v || !c?.dest || !S.enableDebugDriver) return 'no car, no finish or no debug driver'; S.enableDebugDriver(true); const p = v.object.position;
                S.startAgent({ id: 'bot', role: 'driver', body: 'car', vclass: 'taxi', x: p.x, z: p.z, route: [{ x: c.dest.x, z: c.dest.z }], ghost: true });
                window.__ai = { on: true, path: 0, seen: 0, state: '' }; let last = null, y = p.y; const R = T.RAPIER, W = T.physics.world;
                const f = () => { const A = window.__ai; if (!A.on || !T.driving.driving) return; requestAnimationFrame(f); const q = S.agentStates?.find((k) => k.id === 'bot'); if (!q) return; A.seen++; A.state = q.state;
                  const h = W.castRay(new R.Ray({ x: q.x, y: y + 5, z: q.z }, { x: 0, y: -1, z: 0 }), 20, true, undefined, undefined, undefined, v.physics?.body); if (h) y = y + 5 - (h.timeOfImpact ?? h.toi);
                  if (last) A.path += Math.hypot(q.x - last.x, q.z - last.z); last = { x: q.x, z: q.z }; v.setPose({ x: q.x, y: y + 0.6, z: q.z, yaw: q.yaw }); }; f(); return 'ok'; });
              await draw(false); let rival = '', rt = 0; while (ok1 === 'ok' && !(await left()) && (await gameT()) - g1 < 420 && Date.now() - w1 < 1500000) { const v = await ev(() => window.__T74.missions.host.agentState?.()?.state ?? ''); if (v === 'arrived' && !rival) rival = `the rival got there first, after ${((await gameT()) - g1).toFixed(0)} s; `; if (process.env.BOT_TRACE && Date.now() - rt > 8000) { rt = Date.now(); console.log('  trace race', JSON.stringify(await ev(() => { const T = window.__T74, S = T.sim, q = S.agentStates?.find((k) => k.id === 'bot'), v = T.missions.host.agentState?.(), c = T.missions.active?.chase, r = (n) => (typeof n === 'number' ? +n.toFixed(0) : n); return { gs: r(T.gameplay.g.time), me: q && [r(q.x), r(q.z), q.state], left: q && c?.dest && r(Math.hypot(q.x - c.dest.x, q.z - c.dest.z)), rival: v && [r(v.x), r(v.z), v.state], rivalLeft: v && c?.dest && r(Math.hypot(v.x - c.dest.x, v.z - c.dest.z)) }; }))); } await sleep(1200); }
              const A = await ev(() => { const a = window.__ai; if (a) a.on = false; window.__T74.sim.stopAgent?.('bot', 'remove'); return a && { path: Math.round(a.path), seen: a.seen, state: a.state }; });
              notes += ok1 === 'ok' ? `AI-DRIVEN by the sim's debug driver: ${A?.path} m in ${((await gameT()) - g1).toFixed(0)} game s (${A?.state}); ${rival || 'the rival was not there first; '}${(await left()) ? 'finished without a jump; ' : 'did not finish; '}` : `no debug driver (${ok1}); `;
            }
            // BOT_FAIR: after him on foot with the player's own keys. The camera turns to the farthest point of his trail in plain sight,
            // once a frame, as a hand on the mouse would; no teleport, no speed but the lead's own
            if (fair && !(await left())) {
              for (let i = 0; i < 6 && (await state()).inCar; i++) { await tap('KeyF'); await sleep(1500); }
              await ev(() => { const T = window.__T74, trail = []; window.__fair = { on: true, path: 0, min: 1e9 }; let last = null; const f = () => { const F = window.__fair; if (!F.on) return; requestAnimationFrame(f);
                const v = T.missions.host.agentState?.(), P = T.player.pos; if (!v || v === 'failed') return; const e = trail[trail.length - 1]; if (!e || Math.hypot(e.x - v.x, e.z - v.z) > 1.5) trail.push({ x: v.x, z: v.z });
                if (last) F.path += Math.hypot(P.x - last.x, P.z - last.z); last = { x: P.x, z: P.z }; F.min = Math.min(F.min, v.distance);
                let t = trail[0]; for (let i = trail.length - 1; i >= 0; i--) { const q = trail[i], dx = q.x - P.x, dz = q.z - P.z, L = Math.hypot(dx, dz) || 1; if (L < 1 || T.physics.ray(P.x, P.y + 0.6, P.z, dx / L, 0, dz / L, L, T.player.collider) === null) { t = q; trail.splice(0, i); break; } }
                T.orbit.yaw = Math.atan2(-(t.x - P.x), -(t.z - P.z)); }; f(); });
              const g1 = await gameT(), w1 = Date.now(); await draw(false); if (kind === 'catch') { await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); }
              // a tail: W while he is more than 15 m off, let go under 12. Else flat out
              let on = false; while (!(await left()) && (await gameT()) - g1 < (kind === 'tail' ? 900 : 90) && Date.now() - w1 < 1500000) {
                if (kind !== 'tail') { await sleep(800); continue; }
                const d = await ev(() => window.__T74.missions.host.agentState?.()?.distance ?? 0); if (!on && d > 15) { on = true; await p.keyboard.down('KeyW'); } else if (on && d < 12) { on = false; await p.keyboard.up('KeyW'); } await sleep(250); }
              await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); const F = await ev(() => { window.__fair.on = false; return { path: Math.round(window.__fair.path), min: +window.__fair.min.toFixed(1) }; });
              notes += `${kind === 'tail' ? 'WALKED behind him with W' : 'RAN after him with W and Shift'}: ${F?.path} m in ${((await gameT()) - g1).toFixed(0)} game s, nearest ${F?.min} m; ${(await left()) ? ((await state()).mission === id ? (kind === 'tail' ? 'FOLLOWED to the end without a jump' : 'CAUGHT without a jump') : 'he GOT AWAY or saw it') : 'not over'}; `;
            }
            // somebody is after him and he has to lose him: to a safe place, as fast as his legs or the car go; from there on to the next, until he is rid of him
            if (PLAY && kind === 'shake' && !(await left())) { const spots = await ev(() => { const P = window.__T74.player.pos; return (window.__T74.missions.active?.chase?.safe ?? []).map((q) => ({ x: q.x, z: q.z, d: Math.hypot(q.x - P.x, q.z - P.z) })).sort((u, v) => u.d - v.d); }), g1 = await gameT(); let k = 0;
              const pin = (q) => ev((w) => { const T = window.__T74, P = T.player.pos; T.ui.model.setWaypoint(w, { x: P.x, z: P.z, inVehicle: !!T.driving?.driving }); }, q);
              for (const q of Array.isArray(spots) ? [...spots, ...spots] : []) { if (await left() || (await gameT()) - g1 > 600) break; await pin({ x: q.x, z: q.z }); const w = (await state()).inCar ? await L.drive(q, { radius: 8, budget: 240, stop: left }) : await L.walkTo(q, { radius: 2.5, budget: 240, run: true, stop: left }); k++; notes += `${(await state()).inCar ? 'AI-DRIVEN' : 'RAN'} to a safe place, ${w.path ?? 0} m${w.ok ? '' : ` (${w.why})`}; `; for (let i = 0; i < 12 && !(await left()); i++) await sleep(1500); }
              await pin(null); const D = await ev(() => window.__T74.missions.host.agentState?.()?.distance ?? null); notes += (await left()) ? `LOST him without a jump in ${((await gameT()) - g1).toFixed(0)} game s; ` : `still after him, ${typeof D === 'number' ? D.toFixed(0) : '?'} m off, after ${k} places; `; }
            if (!(await left())) { notes += 'then JUMPED '; if (kind === 'catch' && (await state()).inCar) { await tap('KeyF'); await sleep(5000); notes += (await state()).inCar ? '(still in the car) ' : '(out of the car) '; } for (let i = 0, g2 = await gameT(); (i < 30 || (kind === 'tail' && (await gameT()) - g2 < 420 && i < 500)) && !(await left()); i++) { await ev((k) => { const T = window.__T74, m = T.missions, c = m.active?.chase, v = m.host.agentState?.(); if (!c || !v || v === 'failed') return; const P = T.player, go = (x, z) => { if (T.driving?.driving) { if (!window.__carHeld) window.__carTo(x, z); } else P.teleport(x, P.pos.y + 0.2, z, 0); };
                if (k === 'catch') go(v.x + 1.5, v.z); else if (k === 'tail') { if (v.distance > 25) { const L = Math.hypot(P.pos.x - v.x, P.pos.z - v.z) || 1; go(v.x + (P.pos.x - v.x) / L * 17, v.z + (P.pos.z - v.z) / L * 17); } } else if (k === 'race' && c.dest) go(c.dest.x, c.dest.z); else if (k === 'shake') { const q = c.safe[0]; if (q) go(q.x, q.z); else go(P.pos.x + 160, P.pos.z + 90); } }, kind); await sleep(2500); } notes += kind === 'catch' ? 'to him' : kind === 'tail' ? 'along behind him' : kind === 'race' ? 'to the finish' : 'to safety'; } }
          if (!(await left())) { ok = false; notes += '; not over'; }
        } else if (process.env.BOT_IDLE === s.id && !idled) { // he stands there, so that the step fails and Retry can be seen
          idled = true; const snap = () => ev(() => { const T = window.__T74, P = T.player.pos, g = T.gameplay.g, v = g.inv.of(T.party.activeId), n = (x) => +x.toFixed(1); return { at: [n(P.x), n(P.y), n(P.z)], clock: `${T.worldClock.date} ${Math.floor(T.worldClock.minutes / 60)}:${String(Math.floor(T.worldClock.minutes % 60)).padStart(2, '0')}`, lead: T.party.activeId, money: v.money, step: T.missions.active?.def.objectives[T.missions.active.idx]?.id ?? null, hp: g.hud?.()?.health ?? null }; });
          const b4 = await snap(), g0 = await gameT(), w0 = Date.now(); await draw(false); if (PLAY && s.type === 'combat' && (await L.where()).car) await tap('KeyF');
          while (!(await left()) && (await gameT()) - g0 < 240 && Date.now() - w0 < 900000) await sleep(1000);
          const f = await ev(() => window.__T74.missions.lastFailed ?? null); if (f !== id) { await step(`M${num}.${s.id} left alone on purpose`, false, `it did not fail in ${((await gameT()) - g0).toFixed(0)} game s of doing nothing`); continue; }
          await step(`M${num}.${s.id} left alone on purpose`, true, `failed after ${((await gameT()) - g0).toFixed(0)} game s, as meant`); for (let i = 0; i < 6 && (await state()).mission !== id; i++) { await draw(true); await tap('Enter'); await sleep(3500); }
          await sleep(2500); const now = await snap(), off = Math.hypot(now.at[0] - b4.at[0], now.at[2] - b4.at[2]), same = now.step === b4.step && now.lead === b4.lead && off < 4 && Math.abs(now.at[1] - b4.at[1]) < 1.5 && now.money === b4.money;
          await step(`Retry of M${num}.${s.id}`, same, `before ${JSON.stringify(b4)}, after Retry ${JSON.stringify(now)}, ${off.toFixed(1)} m apart`); if ((await state()).mission !== id) break; continue;
        } else if (s.type === 'combat') {
          if (PLAY && T?.room && (await ev(() => window.__T74.missions.host.inDoorway?.() === true)) === true) { const c = await L.roomPoint(T.room); if (c) await L.walkTo({ x: c.x, z: c.z }, { radius: 1.5, budget: 30, run: false, route: false, stop: left }); }
          let e = null; for (let i = 0; i < 25 && !e && !(await left()); i++) { await sleep(1500); e = await ev(() => { const c = window.__T74.gameplay.g.combatObjectiveState?.(); return c && c.alive ? c : null; }); } notes = e ? `${e.alive} of them, ${e.mode}; ` : 'NOBODY came; '; ok = !!e || await left();
          if (e && PLAY) { await shot(`${name} them`); let met = false; const f = await L.fight({ stop: left, snap: async () => { met = true; await shot(`${name} face to face`); } }); notes += met ? '' : 'NO PICTURE face to face; '; notes += f.ok ? `FOUGHT with fists: ${f.blows} blows in ${f.s} game s; ` : `SKIPPED the fight (${f.why}); `; }
          if (e && !(await left())) { if (!PLAY) await shot(`${name} them`); for (let i = 0; i < 12 && !(await left()); i++) { await ev(() => { const g = window.__T74.gameplay.g; for (const a of g.ai.agents.values()) if (a.alive && a.faction !== 'muscle' && !a.knockedOut) g.ai.knockOut(a.id); }); await sleep(3000); } notes += 'put down by the bot (RIGGED)'; }
        } else {
          const room = T?.room ?? null; if (T?.at) {
            // the scene after this step: a player who walks gives its people the time to be there; a jump does not. So: short of it, wait for them, then in
            const nx = await ev(() => { const a = window.__T74.missions.active, o = a?.def.objectives[a.idx], q = a?.def.objectives[a.idx + 1]; return !o?.route || (a.leg ?? 0) >= o.route.length - 1 ? q ?? null : null; }), want = needs(id, nx, s.lead);
            if (want.length && !room && !PLAY) { await jump(T.at, null, T.radius + 14); const w0 = Date.now(), g0 = await gameT(); let near = {}; while (Date.now() - w0 < 90000 && !(await left())) { near = await around(70); if (want.every((q) => near[q] !== undefined)) break; await sleep(2000); } notes += `the next scene's people from ${T.radius + 14} m off: ${want.map((q) => `${q} ${near[q] !== undefined ? 'there' : 'NOT there'}`).join(', ')} (${((Date.now() - w0) / 1000).toFixed(0)} s, ${((await gameT()) - g0).toFixed(0)} game s); `; }
            notes += `to ${T.ref}: ${await travel(T.at, room, room ? 0 : s.inCar ? 0 : 9, T.radius, left, s.type !== 'escort')}`; if (!room && !s.inCar && T.at && !PLAY) { await face(T.at[0], T.at[1]); await hold('KeyW', 3, left); } }
          // a witness on his way to a call box: 40 game seconds, which a slow renderer takes minutes over
          const wit = s.type === 'chase' ? await gameT() : null; if (wit !== null) { for (const w = Date.now(); Date.now() - w < 600000 && (await gameT()) - wit < 60 && !(await left());) await sleep(3000); notes += `${((await gameT()) - wit).toFixed(0)} game s, nobody stopped him; `; }
          if (s.type === 'wait' && !PLAY && !(await left())) await shot(`${name} waiting`);
          await until(s.type === 'wait' ? 120 : 45, async () => { if (s.type === 'wait') await tap('Enter'); }); const q = await state(); notes += `HUD "${q.hud}"`;
          if (!(await left()) && T?.at) { await jump(T.at, room); await until(30); notes += '; then JUMPED on the spot'; }
          ok = await left();
        }
        notes += ` [${((await gameT()) - gs0).toFixed(0)} game s]`; const over = await left(); await step(name, ok && over, `${notes}${over ? '' : '; the step did not finish'}`, s.type !== 'dialogue');
        const failed = await ev(() => ({ last: window.__T74.missions.lastFailed ?? null, card: document.querySelector('.u-mcard')?.textContent?.replace(/\s+/g, ' ').slice(0, 120) ?? '' }));
        if (failed?.last === id && (await state()).mission !== id) { await step(`M${num} failed at ${s.id}`, false, `card "${failed.card}"; retried`); for (let i = 0; i < 6 && (await state()).mission !== id; i++) { await draw(true); await tap('Enter'); await sleep(3500); } await step(`M${num} Retry on the card`, (await state()).mission === id, 'Enter on the fail card'); if ((await state()).mission !== id) break; }
      }
      const mine = rows.filter((q) => q.step.startsWith(`M${num}.`) || q.step.startsWith(`M${num} failed`) || (q.step.startsWith(`M${num} `) && q.step.endsWith(' begins'))), cut = [...new Set(mine.filter((q) => /JUMPED|SKIPPED|RIGGED|moved past it|POLICE called off|begun by missions/.test(q.notes)).map((q) => (q.step.endsWith(' begins') ? 'its start' : q.step.split(' ')[0])))], bad = [...new Set(mine.filter((q) => !q.ok).map((q) => q.step.split(' ').slice(0, 2).join(' ')))], done = String(end?.status).startsWith('done');
      const verdict = !done ? 'FAILED' : cut.length ? `PLAYED WITH ${cut.length} SKIPPED STEPS (${cut.join(', ')})` : 'PLAYED'; await step(`M${num} ${id.slice(8)} ends`, done, `${verdict}${bad.length ? `; steps with a fault: ${bad.join(', ')}` : ''}${mine.some((q) => /CLOCK set/.test(q.notes)) ? '; the clock was set by the bot at its start' : ''}; before anyone has looked at the pictures; ${JSON.stringify(end)}`);
      await sleep(8000); await modals();
    }
  } catch (e) { await step('bot error', false, String(e).slice(0, 300)).catch(() => {}); }
  if (cutOff) process.exit(1); const bad = rows.filter((r) => !r.ok); console.log(`[${el()}s] done: ${rows.length - bad.length}/${rows.length} pass; errors in ${rows.filter((r) => r.errors.length).length} rows`);
  clearInterval(dogT); clearInterval(memT); await browser.close().catch(() => {}); kill(); process.exit(0);
})();
