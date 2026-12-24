/**
 * Whom each shot is of: the people the script names in its framing or gives a performance, held in frame by the layout's `camera.sees` from
 * when they come in until they leave (cineLint.ts and cineCheck.ts then keep them there). A person the script names and the lens never holds is reported.
 *   npx tsx tools/ui/subjects.ts [ids]     writes the layouts (m01_opening's are set by hand)
 */
import fs from 'node:fs'; import path from 'node:path';
import { setTerrainData, heightAt } from '../../src/shared/terrain';
import { Timeline } from '../../src/cinematics/Timeline'; import { applyLayout } from '../../src/cinematics/schema';
import type { V3 } from './treesInShot';
const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'content/cutscenes'), LAY = path.join(DIR, 'layout');
const tb = fs.readFileSync(path.join(ROOT, 'public/data/terrain.bin')); setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
const SEAT = /Sitting|Driving|sleep|lie/i;
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--')), all = fs.readdirSync(LAY).map((f) => f.replace('.layout.json', '')).filter((f) => f !== 'm01_opening' && (!ids.length || ids.includes(f)));
for (const id of all) {
  const file = path.join(LAY, `${id}.layout.json`), script = JSON.parse(fs.readFileSync(path.join(DIR, `${id}.json`), 'utf8')), layout = JSON.parse(fs.readFileSync(file, 'utf8'));
  const scene = applyLayout(script, layout).scene, tl = new Timeline(scene, () => undefined as never, undefined, 'all'); let n = 0;
  tl.shots.forEach((s, i) => {
    const L = layout.shots[s.id], raw = script.shots.find((q: { id: string }) => q.id === s.id); if (!L?.camera?.keys?.length || s.screen || /insert/i.test(raw.type)) return;
    const text = `${raw.framing ?? ''}`.toLowerCase(), cast = Object.entries(layout.cast ?? {}) as [string, { cast: string }][];
    const want = cast.filter(([a, c]) => (raw.performance ?? []).some((p: { who: string }) => p.who === c.cast) || (/^char\./.test(c.cast) && c.cast.replace('char.', '').split('_').some((w) => w.length > 3 && new RegExp(`\\b${w}\\b`).test(text))) || new RegExp(`\\b${a}\\b`).test(text)).map(([a]) => a);
    const from0 = L.camera.fromGameplay ? L.camera.keys[1]?.t ?? 1.2 : 0, end = s.durationSec - (L.camera.toGameplay && !L.camera.keys.at(-1).pos[0] ? L.camera.keys.at(-1).t - (L.camera.keys.at(-2)?.t ?? 0) : 0) - 0.05, sees: object[] = [];
    for (const who of want) {
      const a0 = L.actors?.[who]; if (!a0) { console.log(`${id} ${s.id}: the script has ${who}, the set does not`); continue; }
      const spans: [number, number][] = []; let on: number | null = null, last = 0;
      for (let t = Math.ceil(from0 * 10) / 10; t <= end; t += 0.1) {
        const T = tl.shotStart[i] + t, c = tl.camera(T), a = tl.actor(who, T); if (!a) break;
        const clip = (a0.clips ?? []).filter((q: { t: number }) => q.t <= t).at(-1)?.clip ?? '', at: V3 = [a.x, (a.y ?? heightAt(a.x, a.z) + 0.15) + (/Driving/.test(clip) ? 0.75 : SEAT.test(clip) ? 1.2 : 1.55), a.z];
        const f = c.look.map((v, k) => v - c.pos[k]), l = Math.hypot(...f), F = f.map((v) => v / l), rl = Math.hypot(F[0], F[2]) || 1, R = [-F[2] / rl, 0, F[0] / rl], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]], ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (16 / 9);
        const d = at.map((v, k) => v - c.pos[k]), dot = (p: number[]) => d[0] * p[0] + d[1] * p[1] + d[2] * p[2], z = dot(F), x = dot(R) / (z * tx), y = dot(U) / (z * ty * ((16 / 9) / 2.39));
        const ok = z > 0.2 && Math.abs(x) < 0.9 && Math.abs(y) < 0.9; last = t; if (ok && on === null) on = t; if (!ok && on !== null) { spans.push([on, t - 0.1]); on = null; }
      }
      if (on !== null) spans.push([on, last]);
      const held = spans.filter(([a, b]) => b - a > 0.8 || b - a > 0.6 * (end - from0)); if (!held.length) { console.log(`${id} ${s.id}: ${who} is never in the frame, and the script's framing has them`); continue; }
      for (const [a, b] of held) sees.push({ actor: who, ...(a > 0.05 ? { from: +a.toFixed(1) } : {}), ...(b < last - 0.15 ? { until: +b.toFixed(1) } : {}) });
    }
    const hand = (L.camera.sees ?? []).filter((q: { at?: unknown; joint?: string }) => q.at || q.joint); if (sees.length || hand.length) { L.camera.sees = [...hand, ...sees]; n += sees.length; } else delete L.camera.sees;
  });
  fs.writeFileSync(file, `${JSON.stringify(layout, null, 1)}\n`); console.log(`${id}: ${n} subjects`);
}
