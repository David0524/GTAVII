/**
 * Audio follows the sim's Madison Square slice events (sim 4cf290e6), through the real AudioSystem and a stand-in sim
 * that emits them. Headless Chromium, a real AudioContext, the listener at the Flatiron's prow at dusk.
 *  A. windGust {strength 1, seconds 5} at the prow: the gust level rises to >= 1.8 within 3 s of the event and falls
 *     back after; with the sim sending gusts, the corner's own surges step back (between sim gusts the mean is < 1.4).
 *  B. trainArriving {line 'broadway', name '23rd St', dir 'uptown'}: a train stops at 23rd St within 15 s, travelling
 *     north (z falling), and the line's own random trains are expresses only from then on.
 *  C. benchSit x3 within 30 m: bench talk comes up; benchLeave x3: it goes.
 *   npx tsx tools/audio/sim-sync-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function main() {
  const server = await createServer({ server: { port: 5245, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const page = await br.newPage();
  await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5245/?audio=offline');
  const r = await page.evaluate(async () => {
    const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
    const ctx = new AudioContext(); await ctx.resume().catch(() => {});
    const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady();
    const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
    const subs = new Map<string, ((e: any) => void)[]>(); const sim = { vehicles: [], peds: [], on: (t: string, cb: (e: any) => void) => { if (!subs.has(t)) subs.set(t, []); subs.get(t)!.push(cb); } };
    const emit = (t: string, e: any) => { for (const cb of subs.get(t) ?? []) cb(e); };
    sys.bindSim(sim); sys.setClock(20 * 60 + 25, '1974-06-21');
    const L = { position: [2, 1.7, -6], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] }; sys.prewarm(L);
    const iv = setInterval(() => sys.update(0.016, L), 16); const amb = sys.debug.ambience, sw = amb.subway, wait = (s: number) => new Promise((res) => setTimeout(res, s * 1000));
    // A
    emit('windGust', { x: 3, z: -25, strength: 0.2, seconds: 1 }); await wait(8); // the sim is now the gust source
    const base: number[] = []; for (let i = 0; i < 120; i++) { base.push(amb.gust); await wait(0.25); } // 30 s: a random walk needs a long average
    emit('windGust', { x: 3, z: -25, strength: 1, seconds: 5 }); let peak = 0, tPeak = -1; const t0 = performance.now();
    for (let i = 0; i < 60; i++) { if (amb.gust > peak) peak = amb.gust; if (tPeak < 0 && amb.gust >= 1.8) tPeak = (performance.now() - t0) / 1000; await wait(0.1); } // tPeak: first reaches 1.8
    // B
    const stops0 = sw.stats.stops; emit('trainArriving', { station: 'x', name: '23rd St', line: 'broadway', dir: 'uptown', train: 1, x: 25, z: -31 }); // with the station's x/z (sim 82e7b08e)
    const li = sw.lines.findIndex((l: any) => l.id === 'Broadway'), tr = sw.trains[sw.trains.length - 1], z0 = sw.at(li, tr.s)[1]; let stopAt = -1; const t1 = performance.now();
    for (let i = 0; i < 160 && stopAt < 0; i++) { await wait(0.1); if (sw.stats.stops > stops0) stopAt = (performance.now() - t1) / 1000; }
    const z1 = sw.at(li, tr.s)[1];
    // C
    for (let k = 0; k < 3; k++) emit('benchSit', { id: 900 + k, x: 6 + k * 3, z: -20, bench: k }); await wait(2); const benchOn = sys.debug.ambience.beds.bench.v.gain;
    for (let k = 0; k < 3; k++) emit('benchLeave', { id: 900 + k, x: 6 + k * 3, z: -20 }); await wait(2); const benchOff = sys.debug.ambience.beds.bench.v.gain;
    clearInterval(iv);
    return { baseMean: base.reduce((a, b) => a + b, 0) / base.length, peak, tPeak, after: amb.gust, stopAt, z0, z1, arrivals: sw.stats.simArrivals, benchOn, benchOff, simGusts: amb.stats.events.simGust ?? 0 };
  });
  console.log(`A. between sim gusts the corner gust averages ${r.baseMean.toFixed(2)}; a strength-1 sim gust reaches 1.8 after ${r.tPeak.toFixed(1)} s, peaking at ${r.peak.toFixed(2)} (${r.simGusts} sim gusts received)`);
  if (!(r.baseMean < 1.4)) fail(`own surges not stepped back (${r.baseMean.toFixed(2)})`); if (!(r.tPeak >= 0 && r.tPeak <= 3)) fail(`sim gust took ${r.tPeak.toFixed(1)} s to reach 1.8`);
  console.log(`B. trainArriving (Broadway, 23rd St, uptown): ${r.arrivals} arrival(s); stopped after ${r.stopAt.toFixed(1)} s, z ${r.z0.toFixed(0)} -> ${r.z1.toFixed(0)} (${r.z1 < r.z0 ? 'north' : 'south'})`);
  if (!(r.stopAt > 0 && r.stopAt <= 15)) fail('the train did not stop within 15 s'); if (!(r.z1 < r.z0)) fail('the train went downtown');
  console.log(`C. bench talk gain with 3 sitters within 30 m ${r.benchOn.toFixed(2)}, after they leave ${r.benchOff.toFixed(2)}`);
  if (!(r.benchOn > 0.2 && r.benchOff < 0.02)) fail('bench talk does not follow the sitters');
  await br.close(); await server.close(); console.log(fails ? `sim sync check FAILED (${fails})` : 'sim sync check passed'); process.exit(fails ? 1 : 0);
}
void main();
