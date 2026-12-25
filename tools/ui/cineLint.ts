/**
 * Lints every laid-out cutscene against docs/CINE_LANGUAGE.md (src/cinematics/grammar.ts).
 *   npx tsx tools/ui/cineLint.ts [id]     exit 1 on errors
 */
import fs from 'node:fs';
import path from 'node:path';
import { applyLayout, type Cutscene, type CutsceneLayout } from '../../src/cinematics/schema';
import { lint, type LintIssue } from '../../src/cinematics/grammar';
import { buildingAt } from './footprints';
import { legs, type Key } from './walks';
import { asDrawn, inCrown, leavesBetween, type V3 } from './treesInShot';
import { Timeline } from '../../src/cinematics/Timeline';
import { setTerrainData, heightAt } from '../../src/shared/terrain';

const ROOT = path.resolve(import.meta.dirname, '../..');
const tb = fs.readFileSync(path.join(ROOT, 'public/data/terrain.bin'));
setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
// actors stand on the sidewalk (kerb height above the road surface)
const ground = (x: number, z: number) => heightAt(x, z) + 0.15;
/** A street scene's marks, walks and cameras stand outside every building (m01_offer played inside the Corwin's wall for weeks:
 *  the city's buildings only load round the player, so no capture showed it). */
function inWalls(scene: Cutscene): LintIssue[] {
  const out: LintIssue[] = [], say = (shot: string, text: string) => out.push({ level: 'error', shot, rule: 'wall', text } as LintIssue);
  for (const s of scene.shots) {
    for (const [who, tr] of Object.entries(s.actors ?? {})) {
      const keys = Array.isArray(tr) ? tr : tr.keys ?? [];
      keys.forEach((k, i) => { const n = keys[i + 1] ?? k; for (let u = 0; u < 1; u += 0.1) { const x = k.x + (n.x - k.x) * u, z = k.z + (n.z - k.z) * u, b = buildingAt(x, z, k.y ?? 0); if (b) { say(s.id, `${who} at ${x.toFixed(1)}, ${z.toFixed(1)} (from ${k.t} s) is inside building ${b.id}`); break; } } });
    }
    s.camera?.keys?.forEach((k, i, all) => {
      if ((s.camera!.fromGameplay && i === 0) || (s.camera!.toGameplay && i === all.length - 1 && !k.pos[0] && !k.pos[2])) return; // the gameplay pose stands in here
      const b = buildingAt(k.pos[0], k.pos[2], k.pos[1] - ground(k.pos[0], k.pos[2])); if (b) say(s.id, `the camera at ${k.t} s is inside building ${b.id} (${Math.round(b.h)} m)`);
    });
  }
  return out;
}
const TREES = asDrawn((JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/parks.json'), 'utf8')) as { trees: number[][] }).trees);
/** The lens, ten times a second through every outdoor shot: never in a tree, and what the shot is of (camera.sees) is in frame and not
 *  behind leaves. M1's crane ended inside the park's new trees, and only its middle had been looked at. */
export function lensPath(scene: Cutscene): LintIssue[] {
  const out: LintIssue[] = [], say = (shot: string, text: string) => { if (!out.some((o) => o.shot === shot && o.text.slice(0, 24) === text.slice(0, 24))) out.push({ level: 'error', shot, rule: 'lens path', text } as LintIssue); };
  const tl = new Timeline(scene, () => undefined as never, undefined, 'all');
  tl.shots.forEach((s, i) => {
    if (!s.camera?.keys?.length || s.camera.fromGameplay || s.camera.toGameplay || s.screen) return;
    for (let t = 0; t <= s.durationSec - 0.05; t += 0.1) {
      const c = tl.camera(tl.shotStart[i] + t), b = inCrown(c.pos, TREES, heightAt); if (b) say(s.id, `the lens is in the tree at ${b[0]}, ${b[1]} from ${t.toFixed(1)} s`);
      const f = c.look.map((v, k) => v - c.pos[k]), L = Math.hypot(...f), F = f.map((v) => v / L), rl = Math.hypot(F[0], F[2]) || 1, R = [-F[2] / rl, 0, F[0] / rl], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]], ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (16 / 9);
      // from above, no wall in its face: nothing solid within 25 m over more than one fifth of the frame
      if (c.pos[1] - ground(c.pos[0], c.pos[2]) > 10 && Math.round(t * 10) % 10 === 0) { let wall = 0; for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) for (let r = 2; r <= 25; r += 1.5) { const at = [0, 1, 2].map((k) => c.pos[k] + (F[k] + R[k] * u * tx) * r); if (at[1] < ground(at[0], at[2])) break; if (buildingAt(at[0], at[2], at[1] - ground(at[0], at[2]))) { wall++; break; } } if (wall > 1) say(s.id, `a wall fills ${wall * 20}% of the view at ${t.toFixed(1)} s`); }
      for (const q of s.camera.sees ?? []) {
        if (t < (q.from ?? 0) || t > (q.until ?? 1e9) || ('actor' in q && q.joint) /* a hand is where the body puts it: cineCheck asks the game */) continue; let at: V3, name: string;
        if ('at' in q) { at = q.at; name = q.name; } else { const a = tl.actor(q.actor, tl.shotStart[i] + t); if (!a) { say(s.id, `${q.actor} is not on the set`); continue; } const tr = s.actors?.[q.actor], clip = ((tr && !Array.isArray(tr) ? tr.clips : undefined) ?? []).filter((k) => (k.t ?? 0) <= t).at(-1)?.clip ?? ''; at = [a.x, (a.y ?? ground(a.x, a.z)) + (/Driving/.test(clip) ? 0.75 /* the seat, not the floor */ : /Sitting/.test(clip) ? 1.2 : 1.5), a.z]; name = q.actor; }
        const d = at.map((v, k) => v - c.pos[k]), dot = (p: number[]) => d[0] * p[0] + d[1] * p[1] + d[2] * p[2], z = dot(F), x = dot(R) / (z * tx), y = dot(U) / (z * ty * ((16 / 9) / 2.39));
        if (z <= 0) say(s.id, `${name} is behind the lens at ${t.toFixed(1)} s`); else if (Math.abs(x) > 0.95 || Math.abs(y) > 0.97) say(s.id, `${name} is out of frame at ${t.toFixed(1)} s (x ${x.toFixed(2)}, y ${y.toFixed(2)})`);
        else { const m = leavesBetween(c.pos, at, TREES, heightAt); if (m > 2) say(s.id, `${name} is behind ${Math.round(m)} m of leaves at ${t.toFixed(1)} s`); }
      }
    }
  });
  return out;
}
const GAIT = /^(Walk|Walk_Formal|Walk_Carry|Jog_Fwd|Sprint)_Loop$/;
/** A walk is 1 to 1.5 m/s, faces where it goes, and never needs a jog the script didn't ask for (characters, Dec 2026). */
function walking(scene: Cutscene): LintIssue[] {
  const out: LintIssue[] = [], say = (shot: string, text: string) => out.push({ level: 'error', shot, rule: 'walk', text } as LintIssue);
  for (const s of scene.shots) for (const [who, tr] of Object.entries(s.actors ?? {})) {
    const keys = (Array.isArray(tr) ? tr : tr.keys ?? []) as Key[], clips = Array.isArray(tr) ? [] : tr.clips ?? [];
    for (const l of legs(keys)) {
      if (clips.some((c) => /run|jog|sprint/i.test(c.clip ?? '')) && l.v < 5.5) continue;
      if (l.v > 2.05) say(s.id, `${who} covers ${l.d.toFixed(1)} m in ${(l.b.t - l.a.t).toFixed(1)} s from ${l.a.t} s (${l.v.toFixed(1)} m/s)`);
      // the legs come from the gait clip he plays (Character walks a gait at the speed the marks move him); any other full-body clip slides
      const mid = (l.a.t + l.b.t) / 2, at = clips.filter((c) => (c.t ?? 0) <= mid && !c.layer);
      if (!clips.some((c) => (c.t ?? 0) <= mid && GAIT.test(c.clip ?? ''))) say(s.id, `${who} slides ${l.d.toFixed(1)} m on ${at[at.length - 1]?.clip ?? 'no clip'} from ${l.a.t} s`);
      if (l.off > 0.6) say(s.id, `${who} walks ${Math.round((l.off * 180) / Math.PI)} degrees off his path from ${l.a.t} s`);
    }
  }
  return out;
}
/** A hand target holds until a key lets go of it, over cuts too: the next shot's body kept the last one's arm in the air (opening s6). */
function heldHands(scene: Cutscene): LintIssue[] {
  const out: LintIssue[] = [], held = new Map<string, { shot: string; key: string }>();
  for (const s of scene.shots) for (const [who, tr] of Object.entries(s.actors ?? {})) {
    if (Array.isArray(tr)) continue; const ik = [...(tr.ik ?? [])].sort((a, b) => a.t - b.t);
    for (const chain of ['hand_l', 'hand_r']) {
      const id = `${who}.${chain}`, mine = ik.filter((k) => k.chain === chain), h = held.get(id);
      if (h && !mine.length) { out.push({ level: 'error', shot: s.id, rule: 'hand', text: `${who}'s ${chain} is still held where ${h.shot} left it` } as LintIssue); held.delete(id); }
      const last = mine[mine.length - 1]; if (last) { if (last.at) held.set(id, { shot: s.id, key: chain }); else held.delete(id); }
    }
  }
  return out;
}
/** Where each named interior stands today: a scene staged in one that has since moved plays under the street (m09, Penn). */
const UNITS = (() => { const m = new Map<string, [number, number]>(), walk = (v: unknown): void => { if (Array.isArray(v)) { if (typeof v[13] === 'string' && v[13].startsWith('interior.')) m.set(v[13], [v[1], v[2]]); v.forEach(walk); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8'))); return m; })();
function inItsRoom(scene: Cutscene): LintIssue[] {
  const u = scene.interior ? UNITS.get(scene.interior) : undefined, a = scene.anchor; if (!u || !a) return [];
  const d = Math.hypot(a.x - u[0], a.z - u[1]); return d > 60 ? [{ level: 'error', shot: scene.shots[0].id, rule: 'moved', text: `${scene.interior} is ${Math.round(d)} m from the marks: it moved` } as LintIssue] : [];
}
export function lintAll(only?: string): Record<string, LintIssue[]> {
  const res: Record<string, LintIssue[]> = {};
  const dir = path.join(ROOT, 'content/cutscenes/layout');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.layout.json'))) {
    const id = f.replace('.layout.json', ''); if (only && id !== only) continue;
    const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/cutscenes', `${id}.json`), 'utf8')) as Cutscene;
    const layout = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as CutsceneLayout;
    const scene = applyLayout(script, layout).scene; res[id] = lint(scene, ground); res[id].push(...heldHands(scene), ...inItsRoom(scene));
    if (!scene.interior) res[id].push(...inWalls(scene), ...lensPath(scene));
    res[id].push(...walking(scene));
  }
  return res;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const all = lintAll(process.argv[2]); let errs = 0;
  for (const [id, issues] of Object.entries(all)) {
    console.log(`${id}: ${issues.filter((i) => i.level === 'error').length} errors, ${issues.filter((i) => i.level === 'warn').length} warnings`);
    for (const i of issues) { console.log(`  ${i.level === 'error' ? 'ERROR' : 'warn '} ${i.shot} [${i.rule}] ${i.text}`); if (i.level === 'error') errs++; }
  }
  process.exit(errs ? 1 : 0);
}
