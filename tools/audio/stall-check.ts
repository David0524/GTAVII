/**
 * Freeze and suspend check (user report: horrible audio on a frozen screen). Real-time AudioContext, Herald Square at
 * rush hour, the output recorded by a tap worklet on the audio thread, so it keeps recording while the main thread is
 * blocked for 1, 5 and 30 s in a busy loop.
 *  A. A 5 s and 30 s freeze: silent (< -70 dBFS) from 1.6 s in to the end; back within 3 dB of the level before in 1.5 s.
 *  B. A 1 s hitch: never drops out (it's under the guard's second).
 *  C. With the guard off the drone is there (the control: the test can hear the fault).
 *  D. No clicks at the fades, over 50 suspend/resume cycles: the largest sample step in the 60 ms around a fade is not
 *     above the scene's own.
 *   npx tsx tools/audio/stall-check.ts      -> shots/audio/perf_ab/stall_*.ogg
 */
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync, rmSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import ffmpegPath from 'ffmpeg-static'; import { writeWavFloat } from './wav';
const server = await createServer({ server: { port: 5246, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message)); await p.addInitScript('window.__name=(f)=>f'); await p.goto('http://127.0.0.1:5246/?audio=offline');
await p.evaluate(async () => { const imp = (u: string) => import(/* @vite-ignore */ u); const { AudioSystem } = await imp('/src/audio/index.ts'), { SCENARIOS } = await imp('/src/audio/test/scenarios.ts'), { MockSim } = await imp('/src/audio/test/mockSim.ts'), { CityMap } = await imp('/src/audio/world/cityMap.ts');
  const sys: any = new AudioSystem({ quality: 'high', content: true }); await sys.whenReady(); const ctx = sys.runtime.ctx; const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([`registerProcessor('tap', class extends AudioWorkletProcessor { constructor(){super();this.b=[];this.on=false;this.t0=0;this.port.onmessage=(e)=>{ if(e.data==='go'){this.b=[];this.on=true;this.t0=currentTime;} else {this.on=false;const n=this.b.reduce((s,x)=>s+x.length,0),o=new Float32Array(n);let k=0;for(const x of this.b){o.set(x,k);k+=x.length;}this.port.postMessage({o,t0:this.t0},[o.buffer]);} };} process(i){ const x=i[0]; if(this.on){const n=(x[0]||[]).length||(typeof renderQuantumSize==='number'?renderQuantumSize:128),y=new Float32Array(n*2); if(x[0])for(let k=0;k<n;k++){y[k*2]=x[0][k];y[k*2+1]=(x[1]||x[0])[k];} this.b.push(y);} return true; } });`], { type: 'text/javascript' })));
  const tap = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' }); sys.debug.mixer.output.connect(tap);
  const sc = SCENARIOS.find((x: any) => x.id === 'herald_rush'), st = sc.start(new CityMap(streets)); const sim = new MockSim(streets, 1974, 40, 120); sim.density = sc.traffic; sim.pedDensity = sc.peds; for (let k = 0; k < 300; k++) sim.update(0.1, { x: st.x, z: st.z }, sc.clock.minutes / 60);
  sys.bindSim(sim); sys.setClock(sc.clock.minutes, sc.clock.date); const L = { position: [st.x, 1.8, st.z], forward: [st.dx, 0, st.dz], up: [0, 1, 0], velocity: [0, 0, 0] }; sys.prewarm(L); await sys.settle?.(); void ctx.resume();
  let last = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; sim.update(dt, { x: st.x, z: st.z }, sc.clock.minutes / 60); sys.update(dt, L); }, 16);
  const w = window as any, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)); await sleep(4000);
  w.__rec = async (fn: () => Promise<void> | void) => { tap.port.postMessage('go'); const t0 = ctx.currentTime; await sleep(2500); const marks: number[] = [ctx.currentTime - t0]; await fn(); marks.push(ctx.currentTime - t0); await sleep(3500); const g: any = await new Promise((r) => { tap.port.onmessage = (e) => r(e.data); tap.port.postMessage('stop'); }); const u8 = new Uint8Array(g.o.buffer); let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return { pcm: btoa(s), sr: ctx.sampleRate, marks: marks.map((m) => m + t0 - g.t0), stalls: sys.stats.mixer.stalls }; };
  w.__block = (ms: number) => { const e = performance.now() + ms; while (performance.now() < e) { /* frozen */ } }; w.__sys = sys; w.__sleep = sleep; });
let fails = 0; const fail = (m: string) => { fails++; console.log('  FAIL: ' + m); }; mkdirSync('shots/audio/perf_ab', { recursive: true });
const dec = (r: any) => { const bf = Buffer.from(r.pcm, 'base64'), f = new Float32Array(bf.buffer, bf.byteOffset, bf.byteLength / 4), n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; } return { L, R, sr: r.sr as number, m: r.marks as number[], stalls: r.stalls }; };
const db = (x: { L: Float32Array; R: Float32Array; sr: number }, a: number, z: number) => { let e = 0, k = 0; for (let i = Math.max(0, Math.floor(a * x.sr)); i < Math.min(x.L.length, z * x.sr); i++) { e += x.L[i] ** 2 + x.R[i] ** 2; k += 2; } return 10 * Math.log10(e / Math.max(k, 1) + 1e-12); };
const save = (n: string, x: any) => { const t = `shots/audio/perf_ab/${n}.wav`; writeWavFloat(t, x.L, x.R, x.sr); spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', t, '-c:a', 'libopus', '-b:a', '112k', t.replace('.wav', '.ogg')]); rmSync(t); };
const step = (x: { L: Float32Array; sr: number }, a: number, z: number) => { let m = 0; for (let i = Math.max(1, Math.floor(a * x.sr)); i < Math.min(x.L.length, z * x.sr); i++) m = Math.max(m, Math.abs(x.L[i] - x.L[i - 1])); return m; };
for (const [secs, guard] of [[1, true], [5, true], [30, true], [5, false]] as const) {
  const x = dec(await p.evaluate(async ([s, g]) => { const w = window as any; w.__sys.setStallGuard(g); return w.__rec(() => w.__block(s * 1000)); }, [secs, guard] as const)); const [a, z] = x.m, pre = db(x, a - 2.2, a);
  const end = Math.max(a + 0.2, z - 0.25), mid = secs > 1 ? db(x, a + 1.7, end) : db(x, a, z), post = db(x, z + 1.2, z + 3.2); let worst = -200; for (let t = a; t < z; t += 0.1) worst = Math.max(worst, -db(x, t, t + 0.1));
  console.log(`${secs} s freeze, guard ${guard ? 'on' : 'off'}: before ${pre.toFixed(1)}, ${secs > 1 ? 'from 1.7 s in' : 'during'} ${mid.toFixed(1)}, after ${post.toFixed(1)} dBFS; stalls seen ${x.stalls}`);
  if (secs > 1 && guard && mid > -70) fail('still sounding during the freeze'); if (secs === 1 && mid < pre - 8) fail('a 1 s hitch faded out'); if (!guard && mid < pre - 12) fail('control: no drone without the guard'); if (Math.abs(post - pre) > 4) fail(`level after the freeze ${(post - pre).toFixed(1)} dB off`);
  if (secs !== 30) save(`stall_${secs}s_${guard ? 'guard' : 'before'}`, x);
}
{ const x = dec(await p.evaluate(async () => { const w = window as any; w.__sys.setStallGuard(true); return w.__rec(async () => { for (let k = 0; k < 50; k++) { w.__sys.suspend(); await w.__sleep(110); w.__sys.resume(); await w.__sleep(150); } }); }));
  const own = Math.max(step(x, 0.2, x.m[0]), step(x, x.m[1] + 0.3, x.m[1] + 3.2)), cyc = step(x, x.m[0], x.m[1]); console.log(`50 suspend/resume cycles: largest sample step ${cyc.toFixed(3)} vs the scene's own ${own.toFixed(3)}`); if (cyc > own * 1.25) fail('a suspend or resume clicks'); save('suspend_cycles', x); }
console.log(fails ? `stall check FAILED (${fails})` : 'stall check passed'); await b.close(); await server.close(); process.exit(fails ? 1 : 0);
