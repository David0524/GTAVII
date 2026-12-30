/**
 * Blocks cutscenes from narrative's scripts with the camera grammar (src/cinematics/grammar.ts solve()):
 * per scene, the actors' marks and, per shot, who the shot is about and the side of the line. Writes
 * content/cutscenes/layout/<id>.layout.json (this stream's layer; the script is never touched), then lints it.
 * The ?cine= tool is for finishing touches; this gets every scene to a grammatical first cut.
 *   npx tsx tools/ui/cineBlock.ts m01_offer
 */
import fs from 'node:fs';
import path from 'node:path';
import { setTerrainData, heightAt } from '../../src/shared/terrain';
import { faceThePath, type Key } from './walks';
import { solve, EYE, type ShotKind } from '../../src/cinematics/grammar';
import type { V3, CamKey } from '../../src/cinematics/schema';

const ROOT = path.resolve(import.meta.dirname, '../..');
const tb = fs.readFileSync(path.join(ROOT, 'public/data/terrain.bin'));
setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
const SIDEWALK = 0.15;

type XZ = [number, number];
const norm = (v: XZ): XZ => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const add = (a: XZ, b: XZ, k = 1): XZ => [a[0] + b[0] * k, a[1] + b[1] * k];
/** Engine heading (0 = facing -z) that faces from a toward b. */
const facing = (a: XZ, b: XZ) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
const r2 = (v: number) => Math.round(v * 100) / 100;

/** `second`: this mark is the far end of the scene's line (first→second), so a shot about it flips the side. */
export interface Mark { at: XZ; y?: number; indoor?: boolean; second?: boolean }
const groundY = (m: Mark) => m.y ?? heightAt(m.at[0], m.at[1]) + SIDEWALK;
const eye = (m: Mark, h = EYE): V3 => [m.at[0], groundY(m) + h, m.at[1]];

/** A key solved for a kind, optionally pushed in (coverMul < 1 at the end) for a slow push. */
/** A cut inside one shot of the script (an answer said by somebody the first framing has its back to): the second set-up from `at` seconds. */
function cutTo<K extends { t: number }>(a: K[], at: number, b: K[]): K[] { return [...a.filter((k) => k.t < at), { ...a[a.length - 1], t: r2(at - 0.02) }, ...b.map((k, i) => ({ ...k, t: r2(k.t + at), ...(i ? {} : { ease: 'hold' }) }))]; }
function shot(kind: ShotKind, subject: Mark, other: Mark | null, side: 1 | -1, lens: number, dur: number, o: { push?: number; drift?: number; height?: number; cover?: number; subjectH?: number } = {}): CamKey[] {
  const s = eye(subject, o.subjectH), ot = other ? eye(other) : null;
  side = (subject.second ? -side : side) as 1 | -1; // side is defined against the scene's line, first→second
  const a = solve(kind, s, ot, side, lens, { height: o.height !== undefined ? groundY(subject) + o.height : undefined, coverM: o.cover });
  if (!o.push && !o.drift) return [{ ...a, t: 0 }, { ...a, t: dur, ease: 'linear' }];
  const b = solve(kind, s, ot, side, lens, { height: o.height !== undefined ? groundY(subject) + o.height : undefined, coverM: (o.cover ?? (a.focusM! * 2 * Math.tan((12 / lens)))) * (1 - (o.push ?? 0)) });
  if (o.drift) { b.pos = [r2(b.pos[0] + o.drift), b.pos[1], r2(b.pos[2])]; }
  return [{ ...a, t: 0 }, { ...b, t: dur, ease: 'inOut' }];
}
const still = (id: string, m: Mark, toward: Mark, clip: string, extra: Record<string, unknown> = {}) => ({
  [id]: { keys: [{ t: 0, x: r2(m.at[0]), z: r2(m.at[1]), heading: r2(facing(m.at, toward.at)) }], clips: [{ t: 0, clip, loop: true }], look: [{ t: 0, at: { actor: Object.keys(extra)[0] === '_' ? '' : extra.lookAt ?? '' }, blend: 0 }], lips: 'auto', ...extra },
});
void still;

/** A hand-placed camera: a fixed lens on a look point with a slow drift (rooms too small for the solver). */
function fixCam(pos: V3, look: V3, lens: number, dur: number, drift: V3 = [0, 0, 0]): CamKey[] {
  const f = r2(Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]));
  return [{ t: 0, pos, look, lensMm: lens, focusM: f, fStop: 2.8 },
    { t: dur, pos: [r2(pos[0] + drift[0]), r2(pos[1] + drift[1]), r2(pos[2] + drift[2])], look, lensMm: lens, focusM: f, fStop: 2.8, ease: 'linear' } as CamKey];
}
function actor(m: Mark, toward: Mark, clip: string, lookAt: string | null, more: Record<string, unknown> = {}) {
  return {
    keys: [{ t: 0, x: r2(m.at[0]), z: r2(m.at[1]), heading: r2(facing(m.at, toward.at)), ...(m.y !== undefined ? { y: m.y } : {}) }],
    clips: [{ t: 0, clip, loop: true }],
    ...(lookAt ? { look: [{ t: 0, at: { actor: lookAt }, blend: 0 }] } : {}),
    lips: 'auto',
    ...more,
  };
}

// ------------------------------------------------------------------------------------------------ scenes
const SCENES: Record<string, () => Record<string, unknown>> = {
  /** M1 "The offer": under a wholesaler's awning, west side of Broadway just north of W 31st; the Empire Estate NE. */
  m01_offer: () => {
    const up = norm([-30.9, -79.5]) /* Broadway, uptown */, west: XZ = [-up[1] * -1 * -1, up[0]] ;
    const wn = norm([-0.932, 0.362]); void west;
    const P: XZ = [-270.4, -695.93]; // under SANTOS LUNCHEONETTE's awning on Broadway, on the sidewalk (exteriors 1f8e12bd). The old marks were inside the Corwin's building
    const esb = norm([-131 - P[0], -861 - P[1]]);
    const teddy: Mark = { at: add(P, esb, -0.62) }, mayhew: Mark = { at: add(P, esb, 0.62), second: true };
    const S = 1 as const; // camera keeps Teddy's left / Mayhew's right of the line
    const g = groundY(teddy);
    // the crane: over Broadway a little uptown, where the whole tower is clear above the roofs, down to the roadway, looking up
    // the sidewalk to the two of them in the luncheonette's light
    const top: V3 = [-262, r2(g + 80), -719], down: V3 = [-261.8, r2(g + 1.7), -686];
    // over Teddy's shoulder on the line from the corner's lamp post (about -270.0, -702.1) through his head: it stood between the two men
    const over = (lens: number, dur: number, push: number): CamKey[] => { const back = norm([teddy.at[0] + 270.0, teddy.at[1] + 702.1]), look: V3 = [r2(mayhew.at[0] - 0.12), r2(g + 1.64), r2(mayhew.at[1] + 0.14)];
      return [0, 1].map((u) => { const c = add(teddy.at, back, 1.2 - push * u); return { t: u * dur, pos: [r2(c[0]), r2(g + 1.68), r2(c[1])], look, lensMm: lens, focusM: r2(Math.hypot(c[0] - mayhew.at[0], c[1] - mayhew.at[1])), fStop: 2.8, ease: 'linear' } as CamKey; }); };
    return {
      anchor: { x: r2(P[0]), z: r2(P[1]) },
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, mayhew: { cast: 'char.carl_mayhew', height: 1.86, after: 'despawn' } },
      shots: {
        // the crane down (script: the Empire State lit up above the rooftops). It opens 80 m over
        // Broadway (nearer the corner a 137 m tower hides the Empire State, and from the sidewalk nothing holds both) and comes
        // down Broadway to street level, the pair under the awning ahead. Opens on a cut with the place card (a blend from play would fly the lens up out of the
        // gameplay camera)
        s1: { camera: { free: true /* the crane comes down past roofs: the ray to its look point pulled it 44 m */, keys: [{ t: 0, pos: top, look: [-131, 262, -861], lensMm: 24, focusM: 230, fStop: 8 },
          { t: 0.8, pos: top, look: [-131, 262, -861], lensMm: 24, focusM: 230, fStop: 8, ease: 'linear' },
          { t: 2.2, pos: [-262, 45, -719], look: [-240, 30, -760], lensMm: 28, focusM: 60, fStop: 8, ease: 'inOut' }, // down the middle of Broadway: straight from the tower to the pair it swung across a wall at arm's length
          { t: 3.8, pos: down, look: [r2(P[0]), r2(g + 1.7), r2(P[1])], lensMm: 32, focusM: 13, fStop: 5.6, ease: 'inOut' },
          { t: 5, pos: down, look: [r2(P[0]), r2(g + 1.7), r2(P[1])], lensMm: 32, focusM: 13, fStop: 5.6, ease: 'linear' }] },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew'), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy') },
          cards: [{ t: 1.4, text: 'Broadway & W 31st St', style: 'lower', seconds: 2.6 }], film: { grain: 0.8, weave: 0.4 } },
        // Mayhew over Teddy's shoulder, the tower's lights behind him; slow push as he lowers his voice
        s2: { camera: { free: true, keys: over(50, 10, 0.22) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew'), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy', { expr: [{ t: 0, name: 'brow_raise', w: 0.25, blend: 0 }, { t: 5, name: 'smirk', w: 0.3, blend: 0.6 }] }) } },
        // Teddy, unblinking
        s3: { camera: { keys: shot('close', teddy, mayhew, S, 85, 3) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew', { expr: [{ t: 0, name: 'lip_press', w: 0.45, blend: 0 }], blinks: false }), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy') } },
        // profile two-shot, the awning edge cutting the top of frame
        s4: { camera: { keys: shot('medium', { at: P }, mayhew, S, 40, 9.4, { cover: 1.9, height: 1.5 }) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew'), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy') } },
        // the choice: Teddy's face, Mayhew soft behind; room on frame-left for the list
        s5: { camera: { keys: shot('choice', teddy, mayhew, S, 85, 6, { drift: 0.15 }) }, // narrative: 85 mm on the deciding face
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew', { expr: [{ t: 0, name: 'brow_furrow', w: 0.3, blend: 0 }] }), mayhew: actor(mayhew, teddy, 'idle_pockets', 'teddy') } },
        // the three answers (narrative's showIf branches), all on the scene's side of the line
        // s5a "the old cop voice": a profile two-shot a foot too close; Teddy doesn't step back
        s5a: { camera: { keys: shot('medium', { at: P }, mayhew, S, 40, 6.4, { cover: 1.7, height: 1.5, push: 0.1 }) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew', { expr: [{ t: 0, name: 'jaw_clench', w: 0.35, blend: 0.2 }] }), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy', { expr: [{ t: 0, name: 'smile', w: 0.3, blend: 0.4 }] }) } },
        // s5b "a door half-shut": Teddy half-turned toward 31st and checks his watch; Mayhew amused
        s5b: { camera: { keys: shot('medium', { at: P }, mayhew, S, 40, 5.6, { cover: 1.8, height: 1.5 }) },
          actors: { teddy: { ...actor(teddy, { at: add(add(teddy.at, up, -2), esb, 2.6) }, 'idle_relaxed', 'mayhew'), clips: [{ t: 0, clip: 'idle_relaxed', loop: true }, { t: 0.6, clip: 'cs.m01.teddy_check_watch', layer: 'upper', blend: 0.3 }] },
            mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy', { expr: [{ t: 0, name: 'smirk', w: 0.4, blend: 0.3 }] }) } },
        // s5c "who's buying": over Teddy's shoulder, Mayhew pleased the question came, tapping the notice in his breast pocket
        s5c: { camera: { free: true, keys: [...over(55, 5.0, 0), ...shot('close', teddy, mayhew, S, 65, 1.4).map((k, i) => ({ ...k, t: r2(k.t + 5.02), ...(i ? {} : { ease: 'hold' as const }) }))] /* a cut to Teddy for his answer: it was said with his back to us */ },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew', { look: [{ t: 0.8, at: [r2(mayhew.at[0]), r2(g + 1.4), r2(mayhew.at[1])], blend: 0.3 }] }),
            mayhew: { ...actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy', { expr: [{ t: 0, name: 'smile', w: 0.6, blend: 0.3 }] }), ik: [{ t: 1.0, chain: 'hand_r', at: [r2(mayhew.at[0] - esb[0] * 0.18), r2(g + 1.42), r2(mayhew.at[1] - esb[1] * 0.18)], blend: 0.35 }, { t: 2.4, chain: 'hand_r', at: null, blend: 0.4 }] } } },
        // Mayhew says it to his face, then walks off downtown past him; the camera cranes up after him; hands back
        // to play. (The first cut looked down 31st from the start: Mayhew spoke with neither man in frame)
        s6: { camera: { toGameplay: true, keys: ((): CamKey[] => { const c = [r2(P[0] + up[0] * 4.5 - wn[0] * 1.2), r2(P[1] + up[1] * 4.5 - wn[1] * 1.2)], two: V3 = [r2(P[0] + 0.5), r2(g + 1.4), r2(P[1] + 0.4)], go: V3 = [r2(P[0] + 0.8), r2(g + 1.3), r2(P[1] + 3)], down: V3 = [r2(mayhew.at[0] - up[0] * 7), r2(g + 1.6), r2(mayhew.at[1] - up[1] * 7)]; // down Broadway after him: the Corwin is round the corner, and a look point inside it pulled the lens in with it
          return [{ t: 0, pos: [c[0], r2(g + 1.6), c[1]], look: two, lensMm: 28, focusM: 4.9, fStop: 4 }, { t: 3.6, pos: [c[0], r2(g + 1.6), c[1]], look: go, lensMm: 28, focusM: 5.5, fStop: 4, ease: 'inOut' },
            { t: 5.9, pos: [c[0], r2(g + 3.2), c[1]], look: down, lensMm: 28, focusM: 14, fStop: 4, ease: 'inOut' }]; })() },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', null, { look: [{ t: 0, at: { actor: 'mayhew' }, blend: 0 }] }),
            mayhew: (() => { const h0 = r2(facing(mayhew.at, teddy.at)), h1 = r2(facing(mayhew.at, add(mayhew.at, up, -10))), x = r2(mayhew.at[0]), z = r2(mayhew.at[1]);
              return { keys: [{ t: 0, x, z, heading: h0 }, { t: 2.9, x, z, heading: h0 }, { t: 3.4, x: r2(x - up[0] * 0.5), z: r2(z - up[1] * 0.5), heading: h1 }, { t: 8.2, x: r2(x - up[0] * 7), z: r2(z - up[1] * 7), heading: h1 }],
                clips: [{ t: 0, clip: 'idle_pockets', loop: true }, { t: 2.9, clip: 'Walk_Loop', loop: true, blend: 0.3 }], look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }, { t: 3.1, at: null, blend: 0.4 }], lips: 'auto' }; })() } },
      },
    };
  },
  /**
   * M09 "Concourse" (end of Act 1): the 1968 Penn Station concourse under the Garden, 22:40 on the Fourth (interiors'
   * pennStation.ts; local s/d -> world x = -895.46 - s, z = -226.67 - d, the concourse floor at y -10.05, probed with
   * tools/ui/interiorProbe.ts). They come out of the 8th Ave passage (its mouth at local -10.4/10) into the low eggcrate
   * hall; the clad columns stand on an 8 x 9 m grid (local x -7, 1, 9 ..., z 19, 28 ...). Delphine puts her back to the
   * column at local 1/19 (the shuttered concourse newsstand beside it); Teddy faces her with his back to the way they came,
   * so her eyes on "the stairs she came down" go past him. They leave toward the 7th Ave passage (local 22/64).
   */
  m09_concourse: () => {
    // the unit's frame in the world (public/data/interiors/index.json): Penn is back at the Garden, on 8th Ave (interiors b9317e9d)
    const Y = -7.75, O: XZ = [-862.39, -721.1], yaw = -1.6838;
    const W = (s: number, d: number): XZ => [r2(O[0] + s * Math.cos(yaw) - d * Math.sin(yaw)), r2(O[1] + s * Math.sin(yaw) + d * Math.cos(yaw))];
    const del: Mark = { at: W(1.0, 18.3), y: Y }, teddy: Mark = { at: W(0.75, 17.35), y: Y, second: true };
    const mouth = W(-10.4, 10), runIn = W(-10.4, 5.5);
    const S = 1 as const; // the hall side of the line (toward the board), the long room behind them
    const D = (extra: Record<string, unknown> = {}) => actor(del, teddy, 'idle_relaxed', 'teddy', extra);
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, del, 'idle_relaxed', 'delphine', extra);
    const mid: XZ = [r2((del.at[0] + teddy.at[0]) / 2), r2((del.at[1] + teddy.at[1]) / 2)];
    // the envelope low in his right hand, between them
    const toward = norm([del.at[0] - teddy.at[0], del.at[1] - teddy.at[1]]), right: XZ = [-toward[1], toward[0]];
    const low: V3 = [r2(teddy.at[0] + toward[0] * 0.3 + right[0] * 0.18), r2(Y + 0.95), r2(teddy.at[1] + toward[1] * 0.3 + right[1] * 0.18)];
    const out: V3 = [r2(mid[0] + right[0] * 0.1), r2(Y + 1.1), r2(mid[1] + right[1] * 0.1)];
    const chest: V3 = [r2(teddy.at[0] + toward[0] * 0.18 - right[0] * 0.08), r2(Y + 1.32), r2(teddy.at[1] + toward[1] * 0.18 - right[1] * 0.08)];
    const env = (t: number) => ({ t, prop: 'bank_envelope', attach: 'hand_r' });
    // the walk out: side by side toward the 7th Ave passage, 9 m in the shot
    const exitDir = norm([W(22, 64)[0] - mid[0], W(22, 64)[1] - mid[1]]);
    const walkEnd = (m: Mark): XZ => [r2(m.at[0] + exitDir[0] * 8.5), r2(m.at[1] + exitDir[1] * 8.5)];
    const walk = (m: Mark, delay: number) => ({ keys: [{ t: 0, x: m.at[0], y: Y, z: m.at[1], heading: r2(facing(m.at, walkEnd(m))) }, { t: delay, x: m.at[0], y: Y, z: m.at[1], heading: r2(facing(m.at, walkEnd(m))) }, { t: delay + 6.2, x: walkEnd(m)[0], y: Y, z: walkEnd(m)[1], heading: r2(facing(m.at, walkEnd(m))) }],
      clips: [{ t: 0, clip: 'idle_relaxed', loop: true }, { t: delay, clip: 'Walk_Loop', blend: 0.4, loop: true }], lips: 'auto' });
    const run = (m: Mark, side: number) => { const a: XZ = [r2(runIn[0] + right[0] * side), r2(runIn[1] + right[1] * side)], b: XZ = [r2(mouth[0] + (m.at[0] - mouth[0]) * 0.62), r2(mouth[1] + (m.at[1] - mouth[1]) * 0.62)];
      return { keys: [{ t: 0, x: a[0], y: Y, z: a[1], heading: r2(facing(a, m.at)) }, { t: 2.4, x: b[0], y: Y, z: b[1], heading: r2(facing(a, m.at)) }, { t: 5, x: m.at[0], y: Y, z: m.at[1], heading: r2(facing(b, m.at)) }],
        clips: [{ t: 0, clip: 'Jog_Fwd_Loop', loop: true }, { t: 2.2, clip: 'Walk_Loop', blend: 0.5, loop: true }, { t: 4.8, clip: 'idle_relaxed', blend: 0.4, loop: true }], lips: 'auto' }; };
    // both sightlines checked against the column grid (s1's first spot had them behind the column at 1/19)
    const cam = W(6, 32), s6cam = W(13, 40);   // s6 south of the retail island (12.6..23.4 / 42..50.5: a lens inside it is pushed out onto the actors), between the 9/37 and 9/28 columns
    return {
      // a 4 m clear round the subjects (interiors: the 12 m default emptied the hall's benches, queue and newsstand)
      film: { grade: 'fluorescent', exposureEV: -0.1 }, interior: 'interior.penn_station_concourse', anchor: { x: mid[0], z: mid[1] }, setRadius: 4,
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, delphine: { cast: 'char.delphine_moore', height: 1.7 } },
      shots: {
        // the concourse wide from inside the hall, back at the passage mouth: the shuttered newsstand, the clad columns, the
        // tubes; they come out of the passage at a run and slow to a walk (her heels in her hand)
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, ...fixCam([cam[0], r2(Y + 1.55), cam[1]], [mouth[0], r2(Y + 1.3), mouth[1]], 24, 5).map((k) => ({ ...k, t: k.t + 0.8, fStop: 4 }))] },
          actors: { teddy: run(teddy, -0.5), delphine: run(del, 0.5) },
          cards: [{ t: 0.6, text: 'Independence night, 1974 · Penn Station', style: 'lower', seconds: 3.4 }] },
        // both at the column, breathing; Teddy pats his jacket for the envelopes
        s2: { film: { exposureEV: 0.4 }, camera: { handheld: 0.3, keys: shot('medium', { at: mid, y: Y }, teddy, S, 35, 8, { cover: 2.0, height: 1.45 }) },
          actors: { delphine: D({ look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }] }), teddy: T({ look: [{ t: 0, at: low, blend: 0 }, { t: 3.5, at: { actor: 'delphine' }, blend: 0.5 }], ik: [{ t: 0.6, chain: 'hand_r', at: chest, blend: 0.3 }, { t: 2.6, chain: 'hand_r', at: null, blend: 0.4 }] }) } },
        // Delphine close, eyes past him at the way she came
        s3: { film: { exposureEV: 0.4 }, camera: { keys: shot('close', del, teddy, S, 85, 4.6) },
          actors: { delphine: D({ look: [{ t: 0, at: [mouth[0], r2(Y + 1.6), mouth[1]], blend: 0 }], expr: [{ t: 0.4, name: 'smirk', w: 0.3, blend: 0.4 }] }), teddy: T() } },
        // Teddy close, the laugh that doesn't make it out
        s4: { camera: { keys: shot('close', teddy, del, S, 85, 4) },
          actors: { delphine: D(), teddy: T({ expr: [{ t: 0.3, name: 'smile', w: 0.25, blend: 0.4 }] }) } },
        // the choice: Teddy frame-right, the envelope low in his hand, room frame-left for the list
        // hand-placed 55 deg off the line (the solver's choice angle looked through Delphine's head), aimed left of him
        // 2.6 s before the list: his eyes go down to the envelope and come up to her, and the frame freezes on that
        s5: { durationSec: 2.6, camera: { keys: fixCam([W(2.69, 18.06)[0], r2(Y + 1.55), W(2.69, 18.06)[1]], [W(0.65, 17.63)[0], r2(Y + 1.42), W(0.65, 17.63)[1]], 65, 2.6, [0.01, 0, 0.01]) },
          actors: { delphine: D(), teddy: T({ props: [env(0)], ik: [{ t: 0, chain: 'hand_r', at: low, blend: 0 }], look: [{ t: 0, at: low, blend: 0 }, { t: 1.4, at: { actor: 'delphine' }, blend: 0.6 }] }) } },
        // give: he holds it out; she weighs it without opening it
        s5a: { film: { exposureEV: 0.4 }, camera: { keys: shot('medium', { at: mid, y: Y }, teddy, S, 40, 7.8, { cover: 1.8, height: 1.45 }) },
          actors: { teddy: T({ props: [env(0), { t: 2.4, prop: 'bank_envelope', attach: null }], ik: [{ t: 0, chain: 'hand_r', at: low, blend: 0 }, { t: 0.6, chain: 'hand_r', at: out, blend: 0.5 }, { t: 2.6, chain: 'hand_r', at: null, blend: 0.4 }], look: [{ t: 0, at: out, blend: 0 }] }),
            delphine: D({ props: [{ t: 2.4, prop: 'bank_envelope', attach: 'hand_r' }], ik: [{ t: 1.6, chain: 'hand_r', at: out, blend: 0.4 }, { t: 2.6, chain: 'hand_r', at: [r2(del.at[0] - toward[0] * 0.3), r2(Y + 1.05), r2(del.at[1] - toward[1] * 0.3)], blend: 0.4 }], look: [{ t: 0, at: out, blend: 0 }, { t: 3.4, at: { actor: 'teddy' }, blend: 0.5 }], expr: [{ t: 3.6, name: 'smile', w: 0.3, blend: 0.6 }] }) } },
        // keep: it goes back inside his jacket; she watches it go
        s5b: { film: { exposureEV: 0.4 }, camera: { keys: shot('medium', { at: mid, y: Y }, teddy, S, 40, 7.8, { cover: 1.8, height: 1.45 }) },
          actors: { teddy: T({ props: [env(0), { t: 1.6, prop: 'bank_envelope', attach: null }], ik: [{ t: 0, chain: 'hand_r', at: low, blend: 0 }, { t: 0.5, chain: 'hand_r', at: chest, blend: 0.5 }, { t: 1.8, chain: 'hand_r', at: null, blend: 0.4 }] }),
            delphine: D({ look: [{ t: 0, at: chest, blend: 0 }, { t: 2.2, at: { actor: 'teddy' }, blend: 0.5 }], expr: [{ t: 1.0, name: 'lip_press', w: 0.3, blend: 0.5 }] }) } },
        // the two of them small in the long hall, walking to 7th Ave; the lens opens out 1.5x; the act card over it, then play
        s6: { camera: { toGameplay: true, keys: [
          // the look rides the pair's midpoint on their walk's timing (a look out ahead of them put Teddy on the ray back to
          // the lens, and the player's unblock cheated the camera up to his chest)
          { t: 0, pos: [s6cam[0], r2(Y + 2.2), s6cam[1]], look: [mid[0], r2(Y + 1.2), mid[1]], lensMm: 60, focusM: 20, fStop: 4 },
          { t: 0.6, pos: [s6cam[0], r2(Y + 2.2), s6cam[1]], look: [mid[0], r2(Y + 1.2), mid[1]], lensMm: 58, focusM: 20, fStop: 4, ease: 'linear' },
          { t: 6.8, pos: [s6cam[0], r2(Y + 2.2), s6cam[1]], look: [r2(mid[0] + exitDir[0] * 8.5), r2(Y + 1.2), r2(mid[1] + exitDir[1] * 8.5)], lensMm: 40, focusM: 13, fStop: 4, ease: 'linear' },
          { t: 8, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { delphine: { ...walk(del, 0.6), look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }] }, teddy: { ...walk(teddy, 0.6), look: [{ t: 0, at: { actor: 'delphine' }, blend: 0 }] } },
          cards: [{ t: 5.4, text: 'HEAT', label: 'ACT TWO', style: 'title', seconds: 2.4 }] },
      },
    };
  },
  /**
   * M10 "Five A.M." (Act 2 opener): Moretti & Sons, W 28th St between 6th and 7th, south side, 4:50 a.m. The world is
   * grid-aligned (north -z, east +x): W 28th's centreline is z -429.6 (10.4 m roadway), the building line z -415.6, so
   * the sidewalk is z -424.4..-415.6. The palms wall the shopfront; the cameras live on the street side, looking south.
   */
  m10_five_am: () => {
    // on the sidewalk of 132 W 28th: house front at z -421.6 (x -467.0 to -459.2), curb at -424.5, so three meters: plants along both, the path between
    const shop: XZ = [-463.9, -422.0], teddyC: Mark = { at: [-462.7, -423.3], second: true }, midC: XZ = [-463.35, -423.15]; // for the money and the palm he has stepped up to her: at his first mark (3.5 m off) no two-shot holds both
    const anna: Mark = { at: [-464.0, -423.0] }, teddy: Mark = { at: [-460.6, -423.2], second: true };
    // the truck at the kerb (prop at -472.6, -423.9, long axis east-west): its east wheel faces the sidewalk at z -423.0
    const tyre: XZ = [-470.26, -425.24]; // seen in the game
    const S = -1 as const; // street side: the palms and the shopfront behind them
    const g = groundY(anna);
    const A = (extra: Record<string, unknown> = {}) => actor(anna, teddy, 'idle_relaxed', 'teddy', extra);
    const TC = (extra: Record<string, unknown> = {}) => actor(teddyC, anna, 'idle_relaxed', 'anna', extra);
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, anna, 'idle_relaxed', 'anna', extra);
    // hosing the palms: hands low toward the shopfront, eyes on the work
    const hosing = { props: [{ t: 0, prop: 'hose_nozzle', attach: 'hand_r' }], ik: [{ t: 0, chain: 'hand_r', at: [r2(anna.at[0] - 0.2), r2(g + 0.85), r2(anna.at[1] + 0.55)], blend: 0 }, { t: 0, chain: 'hand_l', at: [r2(anna.at[0] - 0.05), r2(g + 0.95), r2(anna.at[1] + 0.4)], blend: 0 }], look: [{ t: 0, at: [r2(anna.at[0] + 0.9), r2(g + 0.45), r2(anna.at[1] + 0.25)], blend: 0 }] }; // eyes on the hose in front of her: a look at the palms (90° off) turned her face from the street-side lens
    const letGo = { props: [{ t: 0, prop: 'hose_nozzle', attach: 'hand_r' }] /* kinked, still in her hand */, ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0.3 }, { t: 0, chain: 'hand_l', at: null, blend: 0.3 }], look: [{ t: 0, at: { actor: 'teddy' }, blend: 0.3 }] };
    // Moretti & Sons sells from the sidewalk: palms and ferns along the house wall either side of the door, more at the curb, buckets of gladiolus, the hose out of the door and the stone wet where she works
    const P = (kind: string, x: number, z: number, state: string, heading = 0) => ({ kind, at: { x, y: r2(g), z }, state, heading });
    const palms = [[-466.7, -422.05, 2.0], [-465.8, -422.0, 2.3], [-465.05, -422.1, 1.7], [-462.6, -422.05, 1.9], [-461.8, -422.0, 2.4], [-460.9, -422.1, 2.0], [-460.0, -422.0, 2.3], [-459.2, -422.05, 1.8], /* the curb */ [-458.9, -424.15, 2.1], [-458.0, -424.2, 1.8]].map(([x, z, h]) => P('prop:palm', x, z, `${h},0.5`, r2(x * 1.7))); // tied up for the street: loose they reach across it
    const buckets = [[-465.45, -422.55, '#b8324a'], [-465.0, -422.6, '#e8dcc8'], [-462.75, -422.55, '#d98a3a'], [-462.3, -422.6, '#c8506a'], [-461.85, -422.5, '#e8dcc8'], [-460.4, -422.55, '#7a3a78'], [-459.7, -424.2, '#b8324a'], [-466.0, -424.2, '#e0b83a']].map(([x, z, c]) => P('prop:flower_bucket', x as number, z as number, c as string, (x as number) * 2));
    const market = [...palms, ...buckets, P('prop:hose', -463.75, -422.75, '', 0), P('fx:wet', -463.4, -423.1, '3.6'), P('fx:wet', -470.2, -424.9, '2.0') /* the water pooling under the rim */];
    return {
      film: { grade: 'dawn', exposureEV: 0.7 }, anchor: { x: shop[0], z: shop[1] },
      props: [{ kind: 'delivery_truck', at: { x: -472.0, z: -426.0 }, heading: r2(Math.PI / 2), state: 'flat' }, ...market],
      cast: { anna: { cast: 'char.anna_moretti', height: 1.66, after: 'ambient' }, teddy: { cast: 'char.teddy_arce', height: 1.78 } },
      shots: {
        // opens on a cut (the act card): from past the truck, the palms walling the sidewalk; Teddy walks in from Sixth
        s1: { camera: { keys: [{ t: 0, pos: [-468.3, r2(g + 2.0), -424.2], look: [-459.5, r2(g + 1.15), -423.0], lensMm: 28, focusM: 12, fStop: 4 },
          { t: 6, pos: [-467.5, r2(g + 1.75), -424.15], look: [-460.4, r2(g + 1.2), -423.1], lensMm: 28, focusM: 5, fStop: 4, ease: 'linear' }] },
          actors: { anna: A(hosing), teddy: { keys: [{ t: 0, x: -453.6, z: -423.3, heading: r2(facing([-453.6, -423.3], teddy.at)) }, { t: 5.6, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, anna.at)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 5.4, clip: 'idle_relaxed', blend: 0.4, loop: true }] } },
          cards: [{ t: 0.4, text: 'Monday, July 8, 1974 · W 28th St', style: 'lower', seconds: 3.4 }] },
        // Moretti hosing, sleeves rolled, not looking up
        s2: { camera: { keys: shot('medium', anna, teddy, S, 40, 5.5) }, actors: { anna: A(hosing), teddy: T() } },
        // over her shoulder: Teddy stops at the edge of the wet
        s3: { camera: { keys: shot('ots', teddy, anna, S, 55, 4.2) }, actors: { anna: A(hosing), teddy: T({ expr: [{ t: 0, name: 'lip_press', w: 0.25, blend: 0 }] }) } },
        // she kinks the hose and faces him
        s4: { camera: { keys: shot('medium', anna, teddy, S, 45, 3.9) }, actors: { anna: A({ ...letGo, expr: [{ t: 0, name: 'brow_furrow', w: 0.4, blend: 0.3 }] }), teddy: T() } },
        // the slashed tyre, water pooling under the rim
        s5: { film: { exposureEV: 1.6 }, camera: { keys: fixCam([r2(tyre[0] + 1.8), r2(g + 0.7), r2(tyre[1] + 3.85)], [r2(tyre[0] - 0.12), r2(g + 0.24), tyre[1]], 85, 5.2, [-0.06, -0.03, -0.1]) }, // from the sidewalk, low, onto the flat
          actors: { anna: A(letGo), teddy: T() } },
        // the choice: Teddy frame-right, the palms behind him
        // hand-placed 40° off the line: the solver's choice angle put Anna's head in the near frame
        s6: { camera: { keys: [{ t: 0, pos: [-462.15, r2(g + 1.62), -424.55], look: [teddy.at[0], r2(g + 1.62), teddy.at[1]], lensMm: 85, focusM: 2.05, fStop: 2.8 }, { t: 6, pos: [-462.1, r2(g + 1.62), -424.5], look: [teddy.at[0], r2(g + 1.62), teddy.at[1]], lensMm: 85, focusM: 2.0, fStop: 2.8, ease: 'linear' }] }, actors: { anna: A(letGo), teddy: T({ expr: [{ t: 0, name: 'brow_furrow', w: 0.25, blend: 0 }] }) } },
        // "take it": his hand out, she slaps the bills into it, then the hose back on at his shoes
        s7a: { camera: { keys: shot('medium', { at: midC }, teddyC, S, 40, 8.1, { cover: 2.3, height: 1.45 }).map((q) => ({ ...q, look: [r2(q.look[0] - 0.55), q.look[1], r2(q.look[2] + 0.06)] as V3 })) },
          actors: { anna: A({ ...letGo, props: [{ t: 0, prop: 'bills', attach: 'hand_r' }, { t: 2.6, prop: 'bills', attach: null }], ik: [{ t: 1.2, chain: 'hand_r', at: [r2(midC[0]), r2(g + 1.05), r2(midC[1])], blend: 0.25 }, { t: 2.4, chain: 'hand_r', at: null, blend: 0.3 }], expr: [{ t: 0, name: 'jaw_clench', w: 0.4, blend: 0.2 }] }),
            teddy: TC({ ik: [{ t: 0.4, chain: 'hand_r', at: [r2(midC[0] + 0.1), r2(g + 1.0), r2(midC[1])], blend: 0.3 }, { t: 3.2, chain: 'hand_r', at: null, blend: 0.4 }] }) } },
        // "keep it": she pushes a potted palm into his arms; he holds it like a baby he didn't ask for
        s7b: { camera: { keys: shot('medium', { at: midC }, teddyC, S, 40, 7.4, { cover: 2.3, height: 1.45 }).map((q) => ({ ...q, look: [r2(q.look[0] - 0.55), q.look[1], r2(q.look[2] + 0.06)] as V3 })) },
          actors: { anna: A({ ...letGo, expr: [{ t: 0, name: 'smirk', w: 0.3, blend: 0.3 }] }),
            teddy: TC({ props: [{ t: 1.0, prop: 'potted_palm', attach: '' }], ik: [{ t: 1.0, chain: 'hand_r', at: [r2(teddyC.at[0] - 0.3), r2(g + 1.05), r2(teddyC.at[1] - 0.15)], blend: 0.3 }, { t: 1.0, chain: 'hand_l', at: [r2(teddyC.at[0] - 0.3), r2(g + 1.05), r2(teddyC.at[1] + 0.15)], blend: 0.3 }], expr: [{ t: 1.2, name: 'brow_raise', w: 0.4, blend: 0.3 }] }) } },
        // Moretti, low, eyes up the block past him (Ninth is behind her: a look there showed her kerchief); hold 1 s after
        // the line, then back to play behind Teddy
        s8: { camera: { toGameplay: true, keys: [...shot('close', anna, teddy, S, 85, 3.9), { t: 4.9, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { anna: A({ ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0 }, { t: 0, chain: 'hand_l', at: null, blend: 0 }], look: [{ t: 0, at: [r2(anna.at[0] + 6), r2(g + 1.5), r2(anna.at[1] - 3)], blend: 0.4 }], expr: [{ t: 0, name: 'sad', w: 0.3, blend: 0.4 }] }),
            teddy: T({ ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0.2 }, { t: 0, chain: 'hand_l', at: null, blend: 0.2 }] }) } },
      },
    };
  },
  /**
   * M17 "Two bankers" (midpoint): Nick's penthouse office over his fur vaults, W 30th St (interiors' varelas_office:
   * Nick's chair -463.98/-621.3, his desk -620.5, Eleni's glass office to the west, the office floor at y 70.32, the building
   * x -473..-461). Delphine across the desk with the ledger; Nick at the east windows, then to the desk, then down.
   */
  m17_two_bankers: () => {
    const Y = 70.32; // the office platform (Nick's desk top at 71.11); the cutting floor below the glass is 69.96
    // Nick's office (interiors varelasCo.ts): x -461.55 (east wall) .. -466.41 (the partition to Eleni's), z -618.9 (the
    // half-glazed front over the cutting floor) .. -623.1 (back wall). Too small for the solver's side angles: hand-placed.
    const nickWin: Mark = { at: [-462.4, -619.3], y: Y }, nickDesk: Mark = { at: [-462.85, -620.5], y: Y }, nickChair: Mark = { at: [-463.98, -621.3], y: Y };
    const del: Mark = { at: [-464.5, -619.45], y: Y, second: true };
    const ledger: V3 = [-464.2, r2(Y + 0.79), -620.3];
    const dHead: V3 = [del.at[0], r2(Y + 1.09), del.at[1]] /* seated: 0.64 × 1.7 */, nHead = (m: Mark): V3 => [m.at[0], r2(Y + 1.66), m.at[1]];
    const D = (extra: Record<string, unknown> = {}) => actor(del, { at: [-464.3, -620.5] }, 'Sitting_Idle_Loop', 'nick', extra);
    const N = (m: Mark, clip = 'idle_relaxed', extra: Record<string, unknown> = {}) => actor(m, del, clip, 'delphine', extra);
    return {
      film: { grade: 'day', bloom: 1.2, flare: 0.4 }, interior: 'interior.varelas_office', anchor: { x: nickChair.at[0], z: nickChair.at[1] },
      props: [{ kind: 'prop:ledger', at: { x: ledger[0], y: ledger[1], z: ledger[2] }, heading: 0 }],
      cast: { nick: { cast: 'char.nick_varelas', height: 1.8 }, delphine: { cast: 'char.delphine_moore', height: 1.7 } },
      shots: {
        // the office wide from the back corner: Delphine seated at the desk facing us, Nick at the glass with his back to
        // her, looking down on his cutting floor
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, ...fixCam([-466.05, r2(Y + 1.7), -622.75], [-463.0, r2(Y + 1.05), -619.6], 24, 5, [0.15, 0, 0.1]).map((k) => ({ ...k, t: k.t + 1.2 }))] },
          actors: { delphine: D(), nick: { ...N(nickWin), keys: [{ t: 0, x: nickWin.at[0], y: Y, z: nickWin.at[1], heading: r2(facing(nickWin.at, [-462.4, -610])) }] } } },
        // Nick turns from the window (past her shoulder)
        s2: { camera: { keys: fixCam([-464.75, r2(Y + 1.45), -620.05], nHead(nickWin), 50, 3.9, [0, 0, 0.06]) }, actors: { delphine: D(), nick: N(nickWin) } },
        // Delphine sets the ledger on the desk and turns it to face him
        s3: { camera: { keys: fixCam([-462.95, r2(Y + 1.3), -619.95], dHead, 85, 4, [0, 0, 0.04]) },
          actors: { delphine: D({ ik: [{ t: 0.6, chain: 'hand_r', at: ledger, blend: 0.4 }, { t: 2.6, chain: 'hand_r', at: null, blend: 0.4 }], expr: [{ t: 0, name: 'brow_raise', w: 0.2, blend: 0 }] }), nick: N(nickWin) } },
        // over Delphine: Nick at the desk reading the columns, impressed despite himself
        s4: { camera: { keys: fixCam([-465.05, r2(Y + 1.35), -619.2], [nickDesk.at[0], r2(Y + 1.55), nickDesk.at[1]], 50, 3.6, [0.04, 0, 0]) },
          actors: { delphine: D(), nick: N(nickDesk, 'idle_relaxed', { look: [{ t: 0, at: ledger, blend: 0 }], expr: [{ t: 1.4, name: 'brow_raise', w: 0.35, blend: 0.5 }] }) } },
        s5: { camera: { keys: fixCam([-463.45, r2(Y + 1.35), -620.3], dHead, 75, 4.9, [0.03, 0, 0]) }, actors: { delphine: D({ expr: [{ t: 0, name: 'smirk', w: 0.2, blend: 0.4 }] }), nick: N(nickDesk) } },
        // Nick sits: the desk between them in profile, for the first time level; hold two beats, then back to play
        s6: { cross: true, camera: { toGameplay: true, keys: [...fixCam([-461.85, r2(Y + 1.3), -620.4], [-464.2, r2(Y + 1.0), -620.4], 35, 4.2, [0, 0, 0.05]), { t: 5.2, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { delphine: D(), nick: { ...N(nickChair, 'Sitting_Idle_Loop'), keys: [{ t: 0, x: nickDesk.at[0], y: Y, z: nickDesk.at[1], heading: r2(facing(nickDesk.at, del.at)) }, { t: 1.2, x: nickChair.at[0], y: Y, z: nickChair.at[1], heading: r2(facing(nickChair.at, del.at)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 1.0, clip: 'Sitting_Idle_Loop', blend: 0.4, loop: true }] } } },
      },
    };
  },
  /**
   * The Corwin lobby at night and noon (interiors' corwin_lobby, floor y 0.82): the desk and its cage on the west side
   * (x -284..-283), the sofa and the window seat on the east (x -278.8), the street door at z -674.9, the lobby running
   * back to about z -686. A table mid-lobby for M21, folding chairs facing the desk for M22, the two armchairs by the
   * window for M30.
   */
  m21_page_nine: () => {
    const Y = 0.82;
    // the lobby has no table: the ledger lies open on the front desk's counter (the ledge at y+1.02), Bernard standing over
    // it with the magnifier, Odessa on the lobby sofa pulled round, Teddy at the end of the counter
    const table: XZ = [-283.1, -678.85], top = r2(Y + 1.05); // on the desk window's counter shelf (x -283.37..-282.82, top 1.87), clear of the bell
    const bernard: Mark = { at: [-282.45, -678.85], y: Y }, odessa: Mark = { at: [-278.9, -678.3], y: Y, second: true }, teddy: Mark = { at: [-282.4, -679.75], y: Y, second: true };
    const page: V3 = [r2(table[0] + 0.15), top, table[1]]; // on the lobby side of the cage: a bar stood across the open page
    const S = 1 as const;
    const B = (extra: Record<string, unknown> = {}) => actor(bernard, { at: table }, 'idle_relaxed', null, extra);
    const O = (extra: Record<string, unknown> = {}) => actor(odessa, bernard, 'Sitting_Idle_Loop', null, extra);
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, { at: table }, 'idle_relaxed', null, { look: [{ t: 0, at: page, blend: 0 }], ...extra });
    const reading = { props: [{ t: 0, prop: 'magnifier', attach: 'hand_r' }, { t: 0, prop: 'spectacles', attach: '' }], ik: [{ t: 0, chain: 'hand_r', at: [r2(table[0] + 0.24), r2(top + 0.1), r2(table[1] - 0.12)], blend: 0 }] /* the glass hand at the page's near edge, out of the inserts' frame */, look: [{ t: 0, at: page, blend: 0 }] };
    return {
      film: { grade: 'tungsten', exposureEV: -0.7, vignette: 1.4 }, interior: 'interior.corwin_lobby', anchor: { x: table[0], z: table[1] },
      props: [{ kind: 'prop:ledger', at: { x: page[0], y: top, z: page[2] }, heading: r2(Math.PI / 2) }],
      cast: { bernard: { cast: 'char.bernard_ostrow', height: 1.72 }, odessa: { cast: 'char.odessa_pruitt', height: 1.75 }, teddy: { cast: 'char.teddy_arce', height: 1.78 } },
      shots: {
        // midnight: one lamp, the radio on the desk, the ledger open on the table; Bernard bent over it with a magnifier
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.2, pos: [-279.7, r2(Y + 1.6), -681.4], look: [table[0], r2(Y + 1.25), r2(table[1] + 0.2)], lensMm: 28, focusM: 4.4, fStop: 4 },
          { t: 6, pos: [-279.95, r2(Y + 1.55), -681.15], look: [table[0], r2(Y + 1.2), r2(table[1] + 0.2)], lensMm: 28, focusM: 4.1, fStop: 4, ease: 'linear' }] },
          actors: { bernard: B(reading), odessa: O(), teddy: T() } },
        // the magnifier over typed legal lines
        s2: { camera: { keys: fixCam([r2(page[0] + 0.22), r2(top + 0.5), r2(page[2] + 0.4)], page, 100, 5, [0.02, -0.03, -0.02]) },
          actors: { bernard: B(reading), odessa: O(), teddy: T() } },
        // Bernard lowers the glass and takes off his reading spectacles
        // he turns from the counter to her: the lens on the street-door side of the pair, past the lobby column
        s3: { camera: { free: true /* inside the lobby column, which the pull used to jump past */, keys: fixCam([-281.6, r2(Y + 1.55), -678.22], [r2(bernard.at[0] + 0.02), r2(Y + 1.55), r2(bernard.at[1] - 0.25)], 40, 4.6, [0.04, 0, 0]) }, actors: { bernard: actor(bernard, odessa, 'idle_relaxed', 'odessa', { expr: [{ t: 0.6, name: 'brow_furrow', w: 0.35, blend: 0.4 }] }), odessa: O(), teddy: T() } },
        // Odessa, upright, hands folded on her bag
        s4: { camera: { keys: shot('close', odessa, bernard, S, 85, 4.9, { subjectH: 1.22 }) }, actors: { bernard: B(), odessa: O({ look: [{ t: 0, at: { actor: 'bernard' }, blend: 0 }], expr: [{ t: 0, name: 'lip_press', w: 0.4, blend: 0 }] }), teddy: T() } },
        // Teddy, looking at the table, not at them
        s5: { film: { exposureEV: -0.35 }, camera: { keys: shot('close', teddy, bernard, S, 85, 4.6) }, actors: { bernard: B(), odessa: O(), teddy: T({ expr: [{ t: 0, name: 'jaw_clench', w: 0.3, blend: 0 }] }) } },
        // page one: the dates from OCT 1971, C.M. in the margin, the magnifier face down on it; fade, then on
        s6: { camera: { toGameplay: true, keys: [...fixCam([r2(page[0] + 0.3), r2(top + 0.55), r2(page[2] - 0.25)], page, 90, 3, [-0.02, -0.03, 0.02]), { t: 4, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { bernard: B({ ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0 }] }), odessa: O(), teddy: T() } },
      },
    };
  },
  m22_the_address: () => {
    const Y = 0.82;
    const radio: V3 = [-283.05, r2(Y + 1.15), -678.9]; // the radio's dial, on the counter shelf (top y 1.87)
    const odessa: Mark = { at: [-280.7, -679.9], y: Y }, bernard: Mark = { at: [-280.7, -681.0], y: Y, second: true };
    const manny: Mark = { at: [-284.42, -678.39], y: Y, second: true }, teddy: Mark = { at: [-282.55, -677.7], y: Y };
    const S = -1 as const;
    const face = (m: Mark) => r2(facing(m.at, [-284.4, m.at[1]])); // chairs face the desk (west)
    const seated = (id: string, m: Mark, extra: Record<string, unknown> = {}) => ({ keys: [{ t: 0, x: m.at[0], y: Y, z: m.at[1], heading: face(m) }], clips: [{ t: 0, clip: 'Sitting_Idle_Loop', loop: true }], look: [{ t: 0, at: radio, blend: 0 }], lips: 'auto', ...extra, _id: id });
    const strip = (o: Record<string, unknown>) => { const { _id, ...r } = o; void _id; return r; };
    return {
      film: { grade: 'tungsten', exposureEV: -0.5, vignette: 1.3 }, interior: 'interior.corwin_lobby', anchor: { x: -282, z: -679.5 }, flags: ['cine.m22_lobby'], // interiors' cine_m22_broadcast: the residents in rows, the radio on the counter
      props: [{ kind: 'prop:hollis_radio', at: { x: radio[0], y: r2(radio[1] - 0.1), z: radio[2] }, heading: r2(Math.PI / 2) }, // the dial faces the lobby
        ...[-679.9, -681.0, -682.1].flatMap((z) => [-280.7, -279.8, -278.9].map((x) => ({ kind: 'furniture:folding_chair', at: { x, y: Y, z }, heading: r2(-Math.PI / 2) })))], // seats face the desk (west)
      cast: { odessa: { cast: 'char.odessa_pruitt', height: 1.75 }, bernard: { cast: 'char.bernard_ostrow', height: 1.72 }, manny: { cast: 'char.manny_soto', height: 1.74 }, teddy: { cast: 'char.teddy_arce', height: 1.78 } },
      shots: {
        // the lobby in folding chairs facing the desk, Hollis's radio as the altar; Odessa centre front in her hat
        s1: { camera: { free: true, fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.2, pos: [-278.75, r2(Y + 2.05), -683.1], look: [-283.0, r2(Y + 1.05), -679.0], lensMm: 24, focusM: 5.8, fStop: 4 },
          { t: 6, pos: [-278.95, r2(Y + 2.0), -682.9], look: [-283.0, r2(Y + 1.05), -679.0], lensMm: 24, focusM: 5.6, fStop: 4, ease: 'linear' }] },
          actors: { odessa: strip(seated('odessa', odessa)), bernard: strip(seated('bernard', bernard)), manny: actor(manny, odessa, 'idle_relaxed', null), teddy: actor(teddy, manny, 'idle_relaxed', null) } },
        // the radio's dial glow
        s2: { camera: { keys: fixCam([r2(radio[0] + 0.8), r2(radio[1] + 0.1), r2(radio[2] - 0.45)], [radio[0], r2(radio[1] - 0.02), radio[2]], 75, 7.4, [-0.03, 0, 0.08]) }, // down the counter onto its dial (side on it was a dark box)
          actors: { odessa: strip(seated('odessa', odessa)), bernard: strip(seated('bernard', bernard)), manny: actor(manny, odessa, 'idle_relaxed', null), teddy: actor(teddy, manny, 'idle_relaxed', null) } },
        // Odessa, still
        s3: { camera: { keys: shot('mcu', odessa, manny, S, 50, 4.6, { subjectH: 1.22 }) }, actors: { odessa: strip(seated('odessa', odessa, { expr: [{ t: 0, name: 'lip_press', w: 0.3, blend: 0 }] })), bernard: strip(seated('bernard', bernard)), manny: actor(manny, odessa, 'idle_relaxed', null), teddy: actor(teddy, manny, 'idle_relaxed', null) } },
        // Bernard beside her, a newspaper on his knee
        s4: { camera: { keys: fixCam([-281.75, r2(Y + 1.28), -682.45], [bernard.at[0], r2(Y + 1.05), bernard.at[1]], 45, 5.2, [0, 0, 0.04]) } /* from the desk end, his face */, actors: { odessa: strip(seated('odessa', odessa)), bernard: strip(seated('bernard', bernard, { props: [{ t: 0, prop: 'newspaper', attach: 'hand_l' }] })), manny: actor(manny, odessa, 'idle_relaxed', null), teddy: actor(teddy, manny, 'idle_relaxed', null) } },
        // Manny at the desk holding the phone out over the glass; Teddy; then back to play
        s5: { camera: { toGameplay: true, keys: [...shot('medium', { at: [-283.5, -678.05], y: Y }, odessa, S, 35, 3.2, { cover: 1.9, height: 1.45 }), { t: 4, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { odessa: strip(seated('odessa', odessa)), bernard: strip(seated('bernard', bernard)),
            manny: actor(manny, teddy, 'idle_relaxed', 'teddy', { /* no handset prop until characters' prop models land: it rendered as a black box */ ik: [{ t: 0.3, chain: 'hand_r', at: [-283.2, r2(Y + 1.35), -678.2], blend: 0.3 }] }), teddy: actor(teddy, manny, 'idle_relaxed', 'manny') } },
      },
    };
  },
  m30_lobby_chair: () => {
    const Y = 0.82;
    const odessa: Mark = { at: [-279.55, -677.6], y: Y }, nick: Mark = { at: [-278.55, -677.6], y: Y, second: true };
    const street: XZ = [-279.0, -670];
    const sit = (m: Mark, extra: Record<string, unknown> = {}) => ({ keys: [{ t: 0, x: m.at[0], y: Y, z: m.at[1], heading: r2(facing(m.at, [m.at[0], street[1]])) }], clips: [{ t: 0, clip: 'Sitting_Idle_Loop', loop: true }], look: [{ t: 0, at: [m.at[0], r2(Y + 1.4), street[1]], blend: 0 }], lips: 'auto', ...extra });
    const mid: XZ = [(odessa.at[0] + nick.at[0]) / 2, odessa.at[1]];
    return {
      film: { grade: 'day', exposureEV: 0.2 }, interior: 'interior.corwin_lobby', anchor: { x: mid[0], z: mid[1] },
      cast: { nick: { cast: 'char.nick_varelas', height: 1.8 }, odessa: { cast: 'char.odessa_pruitt', height: 1.75 } },
      shots: {
        // midday: the radio on the desk, the two armchairs by the window; Nick in a good suit crossing to the empty chair
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.2, pos: [-281.0, r2(Y + 1.68), -680.95], look: [mid[0], r2(Y + 1.0), mid[1]], lensMm: 24, focusM: 7, fStop: 4 },
          { t: 6, pos: [-280.9, r2(Y + 1.65), -680.75], look: [mid[0], r2(Y + 1.0), mid[1]], lensMm: 24, focusM: 7, fStop: 4, ease: 'linear' }] },
          actors: { odessa: sit(odessa), nick: { keys: [{ t: 0, x: -282.4, y: Y, z: -679.4, heading: r2(facing([-282.4, -679.4], nick.at)) }, { t: 4.4, x: nick.at[0], y: Y, z: r2(nick.at[1] - 0.6), heading: r2(facing(nick.at, [nick.at[0], street[1]])) }, { t: 5.2, x: nick.at[0], y: Y, z: nick.at[1], heading: r2(facing(nick.at, [nick.at[0], street[1]])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 4.6, clip: 'Sitting_Idle_Loop', blend: 0.5, loop: true }] } } },
        // side by side, facing the street, not each other: from the window, both faces
        s2: { camera: { keys: [{ t: 0, pos: [r2(mid[0] + 0.25), r2(Y + 1.2), -675.4], look: [mid[0], r2(Y + 1.1), mid[1]], lensMm: 40, focusM: 2.2, fStop: 2.8 }, { t: 7.8, pos: [r2(mid[0] + 0.25), r2(Y + 1.2), -675.6], look: [mid[0], r2(Y + 1.1), mid[1]], lensMm: 40, focusM: 2.0, fStop: 2.8, ease: 'linear' }] },
          actors: { odessa: sit(odessa), nick: sit(nick) } },
        s3: { camera: { keys: [{ t: 0, pos: [r2(nick.at[0] - 0.25), r2(Y + 1.18), -676.0], look: [nick.at[0], r2(Y + 1.15), nick.at[1]], lensMm: 85, focusM: 1.6, fStop: 2.8 }] }, actors: { odessa: sit(odessa), nick: sit(nick, { expr: [{ t: 0, name: 'jaw_clench', w: 0.25, blend: 0 }] }) } },
        // Odessa turns her head toward him for the first time
        s4: { camera: { keys: [{ t: 0, pos: [r2(odessa.at[0] + 0.3), r2(Y + 1.18), -676.0], look: [odessa.at[0], r2(Y + 1.15), odessa.at[1]], lensMm: 85, focusM: 1.6, fStop: 2.8 }] },
          actors: { odessa: sit(odessa, { look: [{ t: 0, at: [odessa.at[0], r2(Y + 1.4), street[1]], blend: 0 }, { t: 1.0, at: { actor: 'nick' }, blend: 0.8 }] }), nick: sit(nick) } },
        // the choice: Nick's hands on his knees
        s5: { camera: { keys: [{ t: 0, pos: [r2(nick.at[0] - 0.5), r2(Y + 1.15), r2(nick.at[1] + 1.05)], look: [r2(nick.at[0] - 0.1), r2(Y + 0.6), r2(nick.at[1] + 0.25)], lensMm: 50, focusM: 1.0, fStop: 2.8 }] }, actors: { odessa: sit(odessa), nick: sit(nick) } },
        // the three answers, the same two-shot from the window
        s6a: { camera: { keys: [{ t: 0, pos: [r2(mid[0] + 0.25), r2(Y + 1.35), -675.2], look: [mid[0], r2(Y + 1.3), mid[1]], lensMm: 40, focusM: 2.4, fStop: 2.8 }] },
          actors: { odessa: sit(odessa), nick: { keys: [{ t: 0, x: nick.at[0], y: Y, z: nick.at[1], heading: r2(facing(nick.at, [nick.at[0], street[1]])) }], clips: [{ t: 0, clip: 'Sitting_Idle_Loop', loop: true }, { t: 1.2, clip: 'idle_relaxed', blend: 0.6, loop: true }], look: [{ t: 0, at: { actor: 'odessa' }, blend: 0.4 }] } } },
        s6b: { camera: { keys: [{ t: 0, pos: [r2(mid[0] + 0.25), r2(Y + 1.2), -675.4], look: [mid[0], r2(Y + 1.1), mid[1]], lensMm: 40, focusM: 2.2, fStop: 2.8 }] },
          actors: { odessa: sit(odessa), nick: sit(nick, { ik: [{ t: 1.0, chain: 'hand_r', at: [nick.at[0], r2(Y + 1.45), r2(nick.at[1] + 0.12)], blend: 0.4 }, { t: 2.4, chain: 'hand_r', at: null, blend: 0.4 }] }) } },
        s6c: { camera: { keys: [{ t: 0, pos: [r2(mid[0] + 0.25), r2(Y + 1.2), -675.4], look: [mid[0], r2(Y + 1.1), mid[1]], lensMm: 40, focusM: 2.2, fStop: 2.8 }] },
          actors: { odessa: sit(odessa, { ik: [{ t: 1.2, chain: 'hand_l', at: [r2(nick.at[0] - 0.2), r2(Y + 0.85), r2(nick.at[1] + 0.05)], blend: 0.5 }], look: [{ t: 1.0, at: { actor: 'nick' }, blend: 0.6 }] }), nick: sit(nick) } },
        // the lobby from above: the two chairs, the residents; then back to play
        s7: { camera: { toGameplay: true, keys: [{ t: 0, pos: [-280.9, r2(Y + 1.9), -680.4], look: [mid[0], r2(Y + 0.8), mid[1]], lensMm: 28, focusM: 8, fStop: 4 }, { t: 3, pos: [-280.95, r2(Y + 2.05), -680.5], look: [mid[0], r2(Y + 0.8), mid[1]], lensMm: 28, focusM: 8, fStop: 4, ease: 'linear' }, { t: 4, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { odessa: sit(odessa), nick: sit(nick) } },
      },
    };
  },
  /**
   * M31 "The vote" (finale, Delphine): the closed beauty shop on W 37th St (interiors' beauty_shop: the floor at y -2.32,
   * the papered front window at z -1140.6, the salon chairs in a row along x -843.8 from z -1138 back to -1133, the back
   * room at -1127). A shop 3.5 m wide: the coverage is hand-placed down its length, the women it addresses unseen.
   */
  m31_the_vote: () => {
    const Y = -2.32;
    const del: Mark = { at: [-842.55, -1139.05], y: Y }, misook: Mark = { at: [-843.0, -1130.6], y: Y, second: true };
    const sink: V3 = [-842.2, r2(Y + 0.9), -1139.6];
    const fix = (pos: V3, look: V3, lens: number, dur: number, drift: V3 = [0, 0, 0]) => [
      { t: 0, pos, look, lensMm: lens, focusM: r2(Math.hypot(pos[0] - look[0], pos[2] - look[2])), fStop: 2.8 },
      { t: dur, pos: [r2(pos[0] + drift[0]), r2(pos[1] + drift[1]), r2(pos[2] + drift[2])] as V3, look, lensMm: lens, focusM: r2(Math.hypot(pos[0] - look[0], pos[2] - look[2])), fStop: 2.8, ease: 'linear' }];
    const dHead: V3 = [del.at[0], r2(Y + 1.6), del.at[1]];
    const D = (extra: Record<string, unknown> = {}) => actor(del, { at: [-842.9, -1133] }, 'idle_relaxed', null, extra);
    const M = (m: Mark = misook, extra: Record<string, unknown> = {}) => actor(m, del, 'idle_relaxed', null, extra);
    // the club: a front row on folding chairs with the aisle up the middle left clear (Mi-sook walks it), the rest standing along the walls. All adults
    const ahead: Mark = { at: [del.at[0], -1146] }, win = (extra: Record<string, unknown> = {}) => actor(del, ahead, 'idle_relaxed', null, extra);
    const chairs: Record<string, Mark> = { rita: { at: [-842.5, -1135.25], y: Y } /* on the aisle: at the wall a lamp stood before her */, claudette: { at: [-841.8, -1135.2], y: Y }, w1: { at: [-841.1, -1135.15], y: Y } };
    const walls: Record<string, Mark> = { w2: { at: [-844.6, -1133.3], y: Y }, w3: { at: [-840.3, -1133.2], y: Y } };
    // `up`: when each hand goes up; Rita counts and doesn't vote
    const club = (up?: Record<string, number>, more: Record<string, Record<string, unknown>> = {}) => Object.fromEntries(Object.entries({ ...chairs, ...walls }).map(([id, m]) => { const sit = id in chairs, t = up?.[id];
      return [id, actor(m, { at: [m.at[0], m.at[1] - 5] }, sit ? 'Sitting_Idle_Loop' : 'idle_relaxed', 'delphine', { ...(t !== undefined ? { ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0 }, { t, chain: 'hand_r', at: [r2(m.at[0] + 0.2), r2(Y + (sit ? 1.52 : 1.9)), r2(m.at[1] - 0.14)], blend: 0.55 }] } : {}), ...more[id] })]; }));
    // Rita counting them: the hand ticks the air along the row, her eyes with it, then to Delphine's back
    const tick = (t: number, dx: number): Record<string, unknown> => ({ t, chain: 'hand_r', at: [r2(-842.3 + dx), r2(Y + 1.12), -1135.63], blend: 0.22 });
    const count = () => ({ cross: true, camera: { keys: fix([-843.1, r2(Y + 1.24), -1136.85], [-842.5, r2(Y + 1.17), -1135.29], 85, 4.2) }, actors: { delphine: win(), misook: M(), ...club({ claudette: 0, w1: 0, w2: 0, w3: 0 }, { rita: { ik: [tick(0, 0), tick(0.5, 0.1), tick(1.0, 0.18), tick(1.5, 0.26), { t: 2.3, chain: 'hand_r', at: null, blend: 0.6 }],
      look: [{ t: 0, at: [-841.1, r2(Y + 1.5), -1135.2], blend: 0 }, { t: 1.3, at: [-840.6, r2(Y + 1.6), -1134.4], blend: 0.4 }, { t: 2.4, at: { actor: 'delphine' }, blend: 0.5 }], expr: [{ t: 1.6, name: 'smile', w: 0.4, blend: 0.6 }] } }) } });
    // held up at her right shoulder, out to the side: at eye height in front it covered her face in the frontal medium
    const keyUp = { props: [{ t: 0, prop: 'key_on_string', attach: 'hand_r' }], ik: [{ t: 0.4, chain: 'hand_r', at: [r2(del.at[0] - 0.34), r2(Y + 1.42), r2(del.at[1] + 0.28)], blend: 0.3 }] };
    return {
      film: { grade: 'fluorescent', exposureEV: 0.5 /* the room was lit for its papered window; seen in the game it was two stops down */ }, props: [{ kind: 'furniture:dust_sheets', at: { x: -843.77, y: Y, z: -1136.69 }, state: 'sheeted' }, ...Object.values(chairs).map((m) => ({ kind: 'furniture:folding_chair', at: { x: m.at[0], y: Y, z: m.at[1] }, heading: 0 })), { kind: 'furniture:shampoo_sink', at: { x: -842.2, y: Y, z: -1139.85 } }], interior: 'interior.beauty_shop', anchor: { x: del.at[0], z: r2(del.at[1] + 4) },
      cast: { delphine: { cast: 'char.delphine_moore', height: 1.7 }, misook: { cast: 'char.mi_sook_baek', height: 1.6 }, rita: { cast: 'char.rita_haines', height: 1.65, after: 'despawn' }, claudette: { cast: 'char.claudette_bijou', height: 1.7, after: 'despawn' }, w1: { cast: 'npc.club_member', height: 1.66, after: 'despawn' }, w2: { cast: 'npc.club_member', height: 1.7, after: 'despawn' }, w3: { cast: 'npc.club_member', height: 1.63, after: 'despawn' } },
      shots: {
        // the closed shop from the back: chairs and the dryer under dust sheets, FOR LEASE on the papered glass; Delphine at the front
        s1: { camera: { free: true, fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.2, pos: [-842.62, r2(Y + 1.75), -1131.7], look: [del.at[0], r2(Y + 1.2), del.at[1]], lensMm: 28, focusM: 9, fStop: 4 },
          { t: 6, pos: [-842.62, r2(Y + 1.72), -1132.3], look: [del.at[0], r2(Y + 1.2), del.at[1]], lensMm: 28, focusM: 8.6, fStop: 4, ease: 'linear' }] },
          actors: { delphine: D(), misook: M(), ...club() } },
        // the key on its string in her palm
        // (the palm held out at 0.4 m, the string hanging under the wrist the IK places; the lens looks down onto the hand)
        s2: { camera: { keys: fix([r2(del.at[0] + 0.18), r2(Y + 1.5), r2(del.at[1] + 0.9)], [r2(del.at[0] - 0.08), r2(Y + 1.0), r2(del.at[1] + 0.42)], 85, 2.5, [0, -0.02, -0.03]) },
          actors: { delphine: D({ props: [{ t: 0, prop: 'key_on_string', attach: 'hand_r' }], ik: [{ t: 0, chain: 'hand_r', at: [r2(del.at[0] - 0.08), r2(Y + 1.08), r2(del.at[1] + 0.42)], blend: 0 }], look: [{ t: 0, at: [r2(del.at[0] - 0.08), r2(Y + 1.0), r2(del.at[1] + 0.42)], blend: 0 }] }), misook: M(), ...club() } },
        // she faces the room, holds up the key, then the club ledger: asks for the vote without a word
        s3: { camera: { keys: fix([-842.75, r2(Y + 1.55), -1135.9], dHead, 45, 4) }, actors: { delphine: D(keyUp), misook: M(), ...club() } },
        // the choice: she has turned her face to the papered window so she won't see how they vote; the room behind her, frame left, under the list
        s4: { cross: true, camera: { free: true, keys: fix([-841.05, r2(Y + 1.58), -1140.1], [-842.55, r2(Y + 1.56), -1138.72], 85, 6, [-0.03, 0, 0.03]) }, actors: { delphine: win(), misook: M(), ...club() } },
        // from behind them: Claudette's hand first, then the others, and past them Delphine's back
        s4b: { durationSec: 4.2, cross: true, camera: { free: true, keys: fix([-842.6, r2(Y + 1.78), -1132.35], [-842.3, r2(Y + 1.12), -1139.05], 28, 4.2) }, actors: { delphine: win(), misook: M(), ...club({ claudette: 0.3, w1: 1.0, w2: 1.5, w3: 2.1 }) } },
        s4ca: count(), s4cb: count(), s4cc: count(),
        // the vote comes out three ways
        s5a: { camera: { keys: fix([-842.75, r2(Y + 1.55), -1135.9], dHead, 45, 9) },
          actors: { delphine: D({ ik: [{ t: 2.0, chain: 'hand_l', at: [-843.6, r2(Y + 1.2), -1138.0], blend: 0.4 }, { t: 4.0, chain: 'hand_l', at: null, blend: 0.5 }], expr: [{ t: 0.5, name: 'smile', w: 0.4, blend: 0.6 }] }), misook: M(), ...club() } },
        s5b: { camera: { keys: fix([-842.75, r2(Y + 1.55), -1135.9], dHead, 45, 5) },
          actors: { delphine: D({ ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0.2 }], expr: [{ t: 0.4, name: 'jaw_clench', w: 0.35, blend: 0.4 }] }), misook: M(), ...club() } },
        // Mi-sook's walk up the shop turns the line: a motivated cross
        s5c: { cross: true, camera: { keys: fix([-841.95, r2(Y + 1.5), -1136.6], [-842.75, r2(Y + 1.3), -1139.0], 40, 6) },
          actors: { delphine: D({ look: [{ t: 1.5, at: { actor: 'misook' }, blend: 0.5 }] }), misook: { keys: [{ t: 0, x: misook.at[0], y: Y, z: misook.at[1], heading: r2(facing(misook.at, del.at)) }, { t: 4.2, x: -843.1, y: Y, z: -1138.9, heading: r2(facing([-843.1, -1138.9], [-842.2, -1139.6])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 4.0, clip: 'idle_relaxed', blend: 0.4, loop: true }], ik: [{ t: 4.4, chain: 'hand_r', at: sink, blend: 0.4 }] }, ...club() } },
        // the room breaking into talk; Delphine alone at the front for one beat; then back to play
        s6: { camera: { free: true, toGameplay: true, keys: [{ t: 0, pos: [-842.25, r2(Y + 1.6), -1132.85], look: [del.at[0], r2(Y + 1.2), del.at[1]], lensMm: 28, focusM: 9, fStop: 4 }, { t: 4, pos: [-842.28, r2(Y + 1.6), -1133.1], look: [del.at[0], r2(Y + 1.2), del.at[1]], lensMm: 28, focusM: 9, fStop: 4, ease: 'linear' }, { t: 5, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { delphine: D(), misook: M(), ...club() } },
      },
    };
  },
  /**
   * M32 "The prow" (finale, all three): the Flatiron's north prow at Labor Day dusk, where the game began (Teddy's mark
   * from m01_opening, -2.15/-19.4). Nick's sedan on the sidewalk to the west, Delphine arriving from Fifth. The final
   * shot has four ending moves (narrative N3 §4), s6a-s6d, each gated by its ledger flag.
   */
  m32_prow: () => {
    const teddy: Mark = { at: [-2.15, -19.4] }, nick: Mark = { at: [-5.6, -21.2], second: true }, del: Mark = { at: [-4.4, -22.6] };
    const g = groundY(teddy);
    const S = 1 as const;
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, nick, 'idle_relaxed', null, extra);
    const N = (extra: Record<string, unknown> = {}) => actor(nick, teddy, 'idle_relaxed', null, extra);
    const Dl = (extra: Record<string, unknown> = {}) => actor(del, nick, 'idle_relaxed', null, extra);
    const pairMid: XZ = [(nick.at[0] + del.at[0]) / 2, (nick.at[1] + del.at[1]) / 2];
    return {
      film: { grade: 'dusk', exposureEV: 0.5, bloom: 1.3, flare: 0.6, halation: 0.8 }, anchor: { x: teddy.at[0], z: teddy.at[1] },
      props: [{ kind: 'sedan', at: { x: -5.5, z: -24.5 }, heading: r2(Math.PI * 0.1) }],
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, nick: { cast: 'char.nick_varelas', height: 1.8 }, delphine: { cast: 'char.delphine_moore', height: 1.7 } },
      shots: {
        // Madison Square Park at dusk, the lights coming on: the crane down, the mirror of the game's first shot
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.4, pos: [112, 118, -205], look: [8.5, 40, -15.6], lensMm: 35, focusM: 200, fStop: 8 },
          { t: 8, pos: [30, r2(g + 9), -70], look: [-2.2, r2(g + 2), -20], lensMm: 35, focusM: 60, fStop: 5.6, ease: 'inOut' }] },
          actors: { teddy: T(), nick: N(), delphine: Dl() } },
        // the prow: Nick's sedan on the sidewalk, Delphine arriving on foot
        // she counts it, holds a second, and says no (narrative: the point of the scene; the second is inside the clip)
        s2: { dialogueTiming: { 'dlg.m32_prow#l2c': { beat: 1 } }, camera: { keys: [{ t: 0, pos: [6.5, r2(g + 1.65), -33.5], look: [-3.4, r2(g + 1.3), -20.6], lensMm: 28, focusM: 16, fStop: 4 }, { t: 6.5, pos: [-2.5, r2(g + 1.62), -28.2], look: [-3.7, r2(g + 1.32), -21], lensMm: 32, focusM: 6.5, fStop: 4, ease: 'inOut' }, { t: 14, pos: [-2.55, r2(g + 1.6), -27.8], look: [-3.75, r2(g + 1.34), -21], lensMm: 32, focusM: 6.2, fStop: 4, ease: 'linear' } /* in to the three of them as she reaches them: they said it all sixteen metres off */] },
          actors: { teddy: T(), nick: N(), delphine: { keys: [{ t: 0, x: 8.0, z: -15.0, heading: r2(facing([8, -15], del.at)) }, { t: 7.5, x: del.at[0], z: del.at[1], heading: r2(facing(del.at, nick.at)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 7.3, clip: 'idle_relaxed', blend: 0.4, loop: true }] } } },
        // Teddy, where he stood in the first shot of the game (the opening's close, mirrored)
        // his line, then a cut to the three of them for whichever of the others answers him
        s3: { camera: { free: true, keys: cutTo([{ t: 0, pos: [-1.5, r2(g + 1.62), -22.3] as V3, look: [teddy.at[0], r2(g + 1.58), teddy.at[1]] as V3, lensMm: 60, focusM: 2.95, fStop: 4, ease: 'linear' as const }, { t: 5.5, pos: [-1.55, r2(g + 1.61), -22.1] as V3, look: [teddy.at[0], r2(g + 1.57), teddy.at[1]] as V3, lensMm: 60, focusM: 2.75, fStop: 4, ease: 'linear' as const }], 5.6,
          [{ t: 0, pos: [-2.5, r2(g + 1.6), -27.6] as V3, look: [-3.7, r2(g + 1.34), -21] as V3, lensMm: 38, focusM: 6.2, fStop: 4, ease: 'linear' as const }, { t: 5, pos: [-2.5, r2(g + 1.6), -27.4] as V3, look: [-3.7, r2(g + 1.34), -21] as V3, lensMm: 38, focusM: 6, fStop: 4, ease: 'linear' as const }]) },
          actors: { teddy: T(), nick: N(), delphine: Dl() } },
        // Delphine and Nick
        s4: { camera: { keys: shot('medium', { at: pairMid }, nick, S, 50, 9.7, { cover: 1.9, height: 1.5 }).map((k) => { const f = norm([k.look[0] - k.pos[0], k.look[2] - k.pos[2]]); return { ...k, look: [r2(k.look[0] + f[1] * 0.55), k.look[1], r2(k.look[2] - f[0] * 0.55)] as V3 }; }) }, actors: { teddy: T(), nick: N({ look: [{ t: 0, at: { actor: 'delphine' }, blend: 0 }] }), delphine: Dl({ look: [{ t: 0, at: { actor: 'nick' }, blend: 0 }] }) } },
        // Teddy, hearing what became of the Corwin: a second to take it in, then his line on it, then Carl
        s4t: { cross: true, camera: { free: true, keys: [{ t: 0, pos: [-1.62, r2(g + 1.6), -21.6], look: [teddy.at[0], r2(g + 1.6), teddy.at[1]], lensMm: 65, focusM: 2.3, fStop: 4 }, { t: 10, pos: [-1.66, r2(g + 1.6), -21.42], look: [teddy.at[0], r2(g + 1.6), teddy.at[1]], lensMm: 65, focusM: 2.1, fStop: 4, ease: 'linear' }] },
          actors: { teddy: T({ look: [{ t: 0, at: { actor: 'nick' }, blend: 0 }, { t: 0.5, at: [-3.2, r2(g + 1.1), -22.4], blend: 0.6 }, { t: 1.6, at: { actor: 'nick' }, blend: 0.6 }, { t: 6.5, at: { actor: 'delphine' }, blend: 0.6 }], expr: [{ t: 0.3, name: 'lip_press', w: 0.35, blend: 0.4 }, { t: 1.4, name: 'lip_press', w: 0, blend: 0.4 }] }), nick: N(), delphine: Dl() } },
        // Teddy: "like a fire hydrant", the line from the opening
        s5: { camera: { keys: shot('medium', teddy, nick, S, 40, 5.2, { push: 0.15 }) }, actors: { teddy: T({ expr: [{ t: 0.6, name: 'smirk', w: 0.3, blend: 0.4 }] }), nick: N(), delphine: Dl() } },
        // the final move (Public: Teddy walks uptown, as at the start); the camera stays, he gets small; fade, credits
        // the four endings (narrative N3 §4, one flag each); every one ends the game on a held wide, then the fade and credits
        // s6a Testimony: they walk downtown together, away from the camera, which stays
        s6a: { cross: true, camera: { toGameplay: true, keys: [{ t: 0, pos: [3.5, r2(g + 1.7), -36], look: [-3, r2(g + 1.4), -20], lensMm: 28, focusM: 16, fStop: 4 }, { t: 9, pos: [3.4, r2(g + 1.8), -35.8], look: [-3.5, r2(g + 1.4), -6], lensMm: 28, focusM: 28, fStop: 4, ease: 'linear' }, { t: 10, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { teddy: { keys: [{ t: 0, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, [-4.4, -16])) }, { t: 2.1, x: -4.4, z: -16, heading: r2(facing(teddy.at, [-4, 30])) }, { t: 10, x: -4.4, z: -4, heading: r2(facing(teddy.at, [-4, 30])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }] },
            delphine: { keys: [{ t: 0, x: del.at[0], z: del.at[1], heading: r2(facing(del.at, [-5, 30])) }, { t: 10, x: -5.9, z: -5, heading: r2(facing(del.at, [-5, 30])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }] }, nick: N() } },
        // s6b Public: Teddy walks uptown, as at the start; the camera stays and he gets small
        s6b: { cross: true, camera: { toGameplay: true, keys: [{ t: 0, pos: [-6.5, r2(g + 1.7), -9.5], look: [-2.6, r2(g + 1.4), -24], lensMm: 28, focusM: 14, fStop: 4 }, { t: 9, pos: [-6.4, r2(g + 1.9), -9.3], look: [-3.6, r2(g + 1.6), -34], lensMm: 28, focusM: 24, fStop: 4, ease: 'linear' }, { t: 10, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { nick: N(), delphine: Dl(), teddy: { keys: [{ t: 0, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, [-6, -60])) }, { t: 10, x: -5.4, z: -36, heading: r2(facing(teddy.at, [-6, -60])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }] } } },
        // s6c New Pad: a sedan pulls up to the kerb; he gets in the back (the car is the scene prop; the door is a cut on action)
        s6c: { cross: true, camera: { toGameplay: true, keys: [{ t: 0, pos: [4.5, r2(g + 1.6), -14], look: [-1.5, r2(g + 1.2), -21], lensMm: 35, focusM: 9, fStop: 4 }, { t: 9, pos: [4.6, r2(g + 1.6), -14.2], look: [-1.5, r2(g + 1.1), -21.5], lensMm: 35, focusM: 9, fStop: 4, ease: 'linear' }, { t: 10, pos: [0, 0, 0], look: [0, 0, 0] }] },
          /* the sedan's rear is about (-4.7, -22.0): Delphine stands clear of it, beside the rear door on the camera side (engine d79655af) */
          actors: { nick: N(), delphine: actor({ at: [-3.2, -23.0] }, nick, 'idle_relaxed', null), teddy: { keys: [{ t: 0, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, [-1.0, -23.5])) }, { t: 3.2, x: -1.0, z: -23.0, heading: r2(facing(teddy.at, [-1.0, -23.5])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 3.0, clip: 'idle_relaxed', blend: 0.4, loop: true }] } } },
        // s6d Ashes: the empty prow through a moving cab window, Teddy at the wheel (a car-interior shot: the lens rides past)
        s6d: { cross: true, camera: { toGameplay: true, keys: [{ t: 0, pos: [14, r2(g + 1.25), -8], look: [-2.2, r2(g + 1.5), -19.4], lensMm: 40, focusM: 18, fStop: 2.8 }, { t: 9, pos: [-14, r2(g + 1.25), 2], look: [-2.2, r2(g + 1.5), -19.4], lensMm: 40, focusM: 22, fStop: 2.8, ease: 'linear' }, { t: 10, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { nick: N(), delphine: Dl() } },
      },
    };
  },
  /** M2 "Crullers": the Corwin lobby (interiors' corwin_lobby build: desk clerk slot, the front-desk ledge, the sofa). */
  m02_crullers: () => {
    const Y = 0.82;
    const teddy: Mark = { at: [-284.42, -678.39], y: Y }, prentiss: Mark = { at: [-282.35, -678.45], y: Y, second: true };
    const odessa: Mark = { at: [-278.76, -677.79], y: Y }, door: XZ = [-282.14, -674.9], window: Mark = { at: [-278.76, -674.2], y: Y };
    const ledge: V3 = [-283.2, r2(Y + 1.02), -678.45];
    const S = 1 as const; // the desk side: Prentiss is framed through the night-desk cage, Teddy's point of view (the lobby side breaks the line for the Odessa half)
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, prentiss, 'Sitting_Idle_Loop', 'prentiss', extra); // seated behind the glass (narrative)
    const P = (extra: Record<string, unknown> = {}) => actor(prentiss, teddy, 'Idle_Talking_Loop', 'teddy', extra);
    const O = (extra: Record<string, unknown> = {}) => ({ ...actor(odessa, window, 'Sitting_Idle_Loop', null), ...extra });
    const over: Mark = { at: [-280.35, -677.95], y: Y }, card: V3 = [-279.72, r2(Y + 1.2), -677.85];
    return {
      interior: 'interior.corwin_lobby', anchor: { x: teddy.at[0], z: teddy.at[1] },
      props: [{ kind: 'prop:business_card', at: { x: -282.9, y: 1.873, z: -678.8 } /* on the bare counter past the box, where the frame is open */, heading: 0.78, shots: ['s7', 's8a', 's8b', 's9'] }, { kind: 'prop:business_card', at: { x: r2(card[0] + 0.09), y: r2(card[1] + 0.01), z: card[2] }, heading: 1.57, shots: ['s6'] }],
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, prentiss: { cast: 'char.vic_prentiss', height: 1.8 }, odessa: { cast: 'char.odessa_pruitt', height: 1.75, after: 'ambient' } },
      shots: {
        // from behind the desk glass into the lobby's depth (the script's wide: fan, dead elevator, residents in chairs); the
        // street door and Odessa's window are just out of frame to the right (aimed at them, the wide was mostly street),
        // and Prentiss walks into frame from the door with the bakery box
        // (that lens stood behind the cage, whose bars moved it out into the lounge: it is on the lobby side now, looking down
        // to the street door, the cage and Teddy on the right)
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-282.75, r2(Y + 1.62), -680.7], look: [-282.55, r2(Y + 1.2), -676.5], lensMm: 24, focusM: 4, fStop: 4 }, { t: 4, pos: [-282.75, r2(Y + 1.6), -680.5], look: [-282.6, r2(Y + 1.2), -676.5], lensMm: 24, focusM: 2.6, fStop: 4, ease: 'linear' }] },
          actors: { teddy: T(), odessa: O(), prentiss: { keys: [{ t: 0, x: door[0], y: Y, z: r2(door[1] + 0.6), heading: 0 }, { t: 3.6, x: prentiss.at[0], y: Y, z: prentiss.at[1], heading: r2(facing(prentiss.at, teddy.at)) }], clips: [{ t: 0, clip: 'Walk_Carry_Loop', loop: true }, { t: 3.4, clip: 'Idle_Talking_Loop', blend: 0.4, loop: true }], lips: 'auto' } },
          cards: [{ t: 1, text: 'Saturday evening, June 22, 1974 · Hotel Corwin', style: 'lower', seconds: 2.6 }] },
        s2: { camera: { keys: shot('medium', prentiss, teddy, S, 40, 4.2, { push: 0.2 }) }, actors: { teddy: T(), odessa: O(), prentiss: P({ expr: [{ t: 0, name: 'smile', w: 0.9, blend: 0 }, { t: 0, name: 'brow_raise', w: 0.6, blend: 0 }] }) } },
        s3: { durationSec: 2.5, camera: { keys: shot('close', teddy, prentiss, S, 85, 2.5, { subjectH: 1.28 }) }, actors: { teddy: T({ expr: [{ t: 0, name: 'lip_press', w: 0.3, blend: 0 }] }), odessa: O(), prentiss: P() } },
        s4: { camera: { keys: shot('medium', prentiss, teddy, S, 50, 8.7) }, actors: { teddy: T(), odessa: O(), prentiss: P({ expr: [{ t: 0, name: 'smile', w: 0.6, blend: 0 }] }) } },
        // Odessa by the window, hat on, not turning her head
        s5: { camera: { keys: shot('close', odessa, window, S, 50, 3, { subjectH: 1.2, cover: 0.75 }) }, actors: { teddy: T(), odessa: O({ expr: [{ t: 0, name: 'lip_press', w: 0.5, blend: 0 }], look: [{ t: 0, at: [window.at[0], r2(Y + 1.3), window.at[1]], blend: 0 }] }), prentiss: P() } },
        // Prentiss turns to her with a card; she doesn't take it. Teddy soft behind the glass (handheld)
        s6: { camera: { handheld: 0.25, keys: fixCam([-279.95, r2(Y + 1.45), -675.7], [-279.6, r2(Y + 1.3), -677.9], 35, 4.2) }, // he has crossed to her chair: from his mark at the desk no lens in this room holds them both
          actors: { teddy: T(), odessa: O(), prentiss: { ...actor(over, odessa, 'Idle_Talking_Loop', 'odessa'), ik: [{ t: 0, chain: 'hand_r', at: card, blend: 0 }] } } },
        // the choice hold: the card on the ledge beside the untouched crullers (interiors 0c27b020's cine_m02_crullers box,
        // lid up against the grille), from the lobby side, the box frame-right and the room for the list on the left; Teddy
        // soft through the grille behind
        s7: { durationSec: 2.4, camera: { keys: fixCam([r2(ledge[0] + 0.85), r2(ledge[1] + 0.78), r2(ledge[2] + 0.85)], [r2(ledge[0] + 0.33), r2(ledge[1] + 0.16), r2(ledge[2] + 0.31)], 50, 2.4, [0, 0, 0.01]) } /* down into the open box from over Prentiss's shoulder. The look point stays above the counter top (Y + 1.05): inside it, the unblock pulls the lens onto the box */, actors: { teddy: T({ look: [{ t: 0, at: ledge, blend: 0 }] }), odessa: O(), prentiss: P() } },
        s8a: { camera: { keys: shot('close', teddy, prentiss, S, 85, 3.6, { subjectH: 1.28 }) }, actors: { teddy: T({ ik: [{ t: 0.4, chain: 'hand_r', at: ledge, blend: 0.3 }, { t: 1.6, chain: 'hand_r', at: null, blend: 0.4 }] }), odessa: O(), prentiss: P() } },
        s8b: { camera: { keys: shot('close', teddy, prentiss, S, 85, 4.2, { subjectH: 1.28 }) }, actors: { teddy: T({ ik: [{ t: 0.4, chain: 'hand_r', at: ledge, blend: 0.3 }, { t: 2, chain: 'hand_r', at: null, blend: 0.4 }] }), odessa: O(), prentiss: P() } },
        // Prentiss leaves; nobody moves until the door closes; then back to play behind the desk
        // from the lobby, over the box on the ledge, down to the street door
        s9: { film: { exposureEV: 0.6 }, durationSec: 8 /* he says it to Teddy, then turns: he was already walking away in the middle of his line */, camera: { toGameplay: true, keys: fixCam([-282.75, r2(Y + 1.62), -680.35], [-282.35, r2(Y + 1.25), -676.5], 28, 8) },
          actors: { teddy: T(), odessa: O(), prentiss: { keys: [{ t: 0, x: prentiss.at[0], y: Y, z: prentiss.at[1], heading: r2(facing(prentiss.at, teddy.at)) }, { t: 5.2, x: prentiss.at[0], y: Y, z: prentiss.at[1], heading: r2(facing(prentiss.at, teddy.at)) }, { t: 5.7, x: prentiss.at[0], y: Y, z: prentiss.at[1], heading: r2(facing(prentiss.at, teddy.at)) }, { t: 6.2, x: r2(prentiss.at[0] + 0.05), y: Y, z: r2(prentiss.at[1] + 0.5), heading: r2(facing(prentiss.at, door)) }, { t: 7.8, x: door[0], y: Y, z: r2(door[1] + 0.1), heading: r2(facing(prentiss.at, door)) }], clips: [{ t: 0, clip: 'Idle_Talking_Loop', loop: true }, { t: 5.6, clip: 'Walk_Loop', loop: true, blend: 0.3 }], look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }, { t: 5.4, at: null, blend: 0.4 }], lips: 'auto' } } },
      },
    };
  },

  /** M2 "Shipmate": Room 1112 on the Corwin's 11th floor (interiors: Hollis's room, his radio, the window). */
  /**
   * M7 "Yes": the Shamrock Rail (interiors' slots, tools/ui/probeRoom.ts): the bar runs along the west wall, customers face
   * -x, door at the north end. The back-bar mirror is not a real reflection, so the lens stands where the mirror is: they
   * talk to it, side by side, and don't look at each other until he says yes for the money.
   */
  m07_yes: () => {
    const Y = -2.92, ST = r2(Y + 0.29) /* a 0.76 m stool under a clip that sits at 0.47 */, top = r2(Y + 1.07);
    const mayhew: Mark = { at: [-856.45, -648.0], y: ST, second: true }, teddy: Mark = { at: [-856.45, -648.66], y: ST }, stand: Mark = { at: [-855.75, -649.45], y: Y };
    const midZ = -648.33, mirror = (z: number): V3 => [-858.5, r2(Y + 1.6), z];
    const M = (extra: Record<string, unknown> = {}) => actor(mayhew, { at: [-860, mayhew.at[1]] }, 'Sitting_Idle_Loop', null, { look: [{ t: 0, at: mirror(-648.6), blend: 0 }], ...extra });
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, { at: [-860, teddy.at[1]] }, 'Sitting_Idle_Loop', null, { look: [{ t: 0, at: mirror(-648.05), blend: 0 }], ...extra });
    const photo: V3 = [-857.08, top, -648.36], pic = { kind: 'prop:photograph', at: { x: photo[0], y: photo[1], z: photo[2] }, heading: r2(-Math.PI / 2), shots: ['s5a'] };
    const behind = (z: number, h = 1.58): V3 => [-858.15, r2(Y + h), z];
    return {
      interior: 'interior.shamrock_rail', anchor: { x: teddy.at[0], z: teddy.at[1] },
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, mayhew: { cast: 'char.carl_mayhew', height: 1.8, after: 'ambient' } },
      props: [{ kind: 'prop:beer', at: { x: -857.12, y: top, z: -647.82 }, heading: 0.6 }, { kind: 'prop:beer', at: { x: -857.14, y: top, z: -648.72 }, heading: 2.4, shots: ['s3', 's4', 's5a', 's5b', 's5c', 's6'] },
        pic, { kind: 'prop:pay_envelope', at: { x: -857.06, y: top, z: -648.27 }, heading: r2(-Math.PI / 2 + 0.15), shots: ['s6'] }],
      shots: {
        // the walk is the decision: from just inside the door down the length of the bar, Mayhew at the far end
        s1: { camera: { free: true, fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-855.0, r2(Y + 1.75), -656.1], look: [-856.2, r2(Y + 1.55) /* over the bottles on the tables */, -649.2], lensMm: 28, focusM: 7, fStop: 4 }, { t: 5, pos: [-855.05, r2(Y + 1.73), -655.6], look: [-856.2, r2(Y + 1.52), -649.2], lensMm: 28, focusM: 6.5, fStop: 4, ease: 'linear' }] },
          actors: { mayhew: M(), teddy: { keys: [{ t: 0, x: -855.5, y: Y, z: -654.7, heading: Math.PI }, { t: 4.7, x: stand.at[0], y: Y, z: stand.at[1], heading: r2(facing(stand.at, mayhew.at)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 4.5, clip: 'idle_relaxed', blend: 0.4, loop: true }], lips: 'auto' } },
          cards: [{ t: 1.1, text: 'Monday evening, July 1, 1974 · Penn South', style: 'lower', seconds: 2.6 }] },
        s2: { camera: { keys: shot('ots', { ...mayhew, y: Y }, stand, 1, 50, 3.6, { subjectH: 1.56 }) },
          actors: { mayhew: actor(mayhew, stand, 'Sitting_Idle_Loop', 'teddy', { expr: [{ t: 0, name: 'smile', w: 0.35, blend: 0 }] }), teddy: actor(stand, mayhew, 'idle_relaxed', 'mayhew') } },
        s3: { cross: true, camera: { keys: fixCam(behind(midZ, 1.55), [-856.45, r2(Y + 1.47), midZ], 40, 8.1, [0.06, 0, 0]) }, actors: { mayhew: M(), teddy: T() } },
        s4: { camera: { keys: fixCam(behind(-648.36), [-856.45, r2(Y + 1.5), -648.62], 85, 3, [0.02, 0, 0]) }, actors: { mayhew: M(), teddy: T() } },
        // his palm slides it over; Mayhew's hand comes down on it; then up to Mayhew's face for the rest of the lie
        s5a: { film: { face: { ev: -0.3 } }, camera: { keys: [{ t: 0, pos: [-857.9, r2(Y + 1.98), -648.62], look: [photo[0], r2(top + 0.02), photo[2]], lensMm: 74, focusM: 1.2, fStop: 4 }, { t: 5, pos: [-857.9, r2(Y + 1.96), -648.6], look: [photo[0], r2(top + 0.02), photo[2]], lensMm: 74, focusM: 1.2, fStop: 4, ease: 'linear' },
            { t: 6.6, pos: [-858.15, r2(Y + 1.6), -648.4], look: [mayhew.at[0], r2(Y + 1.5), r2(mayhew.at[1] - 0.12)], lensMm: 74, focusM: 1.75, fStop: 2.8, ease: 'inOut' }, { t: 14.3, pos: [-858.13, r2(Y + 1.6), -648.38], look: [mayhew.at[0], r2(Y + 1.5), r2(mayhew.at[1] - 0.12)], lensMm: 74, focusM: 1.73, fStop: 2.8, ease: 'linear' }, { t: 15.1, pos: [-858.15, r2(Y + 1.58), -648.34], look: [teddy.at[0], r2(Y + 1.5), r2(teddy.at[1] + 0.05)], lensMm: 74, focusM: 1.75, fStop: 2.8, ease: 'inOut' } /* his answer is on him */] },
          actors: { teddy: T({ look: [{ t: 0, at: photo, blend: 0 }, { t: 5, at: { actor: 'mayhew' }, blend: 0.5 }], ik: [{ t: 0, chain: 'hand_r', at: [r2(photo[0] + 0.13), r2(top + 0.05), r2(photo[2] - 0.1)], blend: 0 }, { t: 4.2, chain: 'hand_r', at: null, blend: 0.5 }] }),
            mayhew: M({ look: [{ t: 0, at: photo, blend: 0 }, { t: 5.4, at: mirror(-648.6), blend: 0.4 }, { t: 9.4, at: { actor: 'teddy' }, blend: 0.3 }], expr: [{ t: 3, name: 'brow_furrow', w: 0.5, blend: 0.3 }, { t: 3, name: 'jaw_clench', w: 0.4, blend: 0.3 }], ik: [{ t: 3.1, chain: 'hand_l', at: [r2(photo[0] + 0.1), r2(top + 0.06), r2(photo[2] + 0.06)], blend: 0.25 }, { t: 7.5, chain: 'hand_l', at: null, blend: 0.5 }] }) } },
        s5b: { camera: { keys: fixCam(behind(-648.36), [-856.45, r2(Y + 1.5), -648.62], 85, 3) }, actors: { mayhew: M(), teddy: T({ expr: [{ t: 0, name: 'jaw_clench', w: 0.25, blend: 0.3 }] }) } },
        s5c: { camera: { keys: fixCam([-857.75, r2(Y + 1.58), -647.55], [-856.45, r2(Y + 1.5), -648.6], 85, 3.3) }, actors: { mayhew: M({ look: [{ t: 0, at: { actor: 'teddy' }, blend: 0.4 }] }), teddy: actor(teddy, { at: [-857.4, -648.0] }, 'Sitting_Idle_Loop', 'mayhew') } },
        s6: { film: { fadeOut: 1.2, exposureEV: 0.8 }, camera: { toGameplay: true /* under the cut to black */, keys: [{ t: 0, pos: [-857.95, r2(Y + 1.78), -648.62], look: [-857.08, r2(top + 0.03), -648.28], lensMm: 74, focusM: 1.15, fStop: 4 }, { t: 5.2, pos: [-857.9, r2(Y + 1.74), -648.6], look: [-857.08, r2(top + 0.03), -648.28], lensMm: 74, focusM: 1.1, fStop: 4, ease: 'linear' }] },
          actors: { mayhew: M(), teddy: T() } },
      },
    };
  },
  /**
   * M20 "The meeting": Lisle's conference room on the 11th floor (gen/heroes/lisle.ts: the long table down the room, windows
   * on Fifth behind the head, the city map on the right-hand wall, the credenza on the left). `P` takes the unit's own frame.
   */
  m20_the_meeting: () => {
    const Y = 51.95, P = (x: number, z: number): XZ => [r2(-6.06 + z), r2(-1047.92 - x)], C = (x: number, h: number, z: number): V3 => [P(x, z)[0], r2(Y + h), P(x, z)[1]];
    const lisle: Mark = { at: P(4.775, 2.5), y: Y }, nick: Mark = { at: P(5.6, 4.22), y: Y, second: true }, villalba: Mark = { at: P(5.6, 5.72), y: Y }, augie: Mark = { at: P(3.95, 4.97), y: Y }, wurtz: Mark = { at: P(3.95, 6.47), y: Y }, marjorie: Mark = { at: P(5.85, 1.15), y: Y };
    const across = (m: Mark, x: number): Mark => ({ at: [m.at[0], P(x, 0)[1]] }), down: Mark = { at: P(4.775, 9) };
    const seat = (m: Mark, to: Mark, look: string, extra: Record<string, unknown> = {}) => actor(m, to, 'Sitting_Idle_Loop', look, extra);
    const cast = (o: Record<string, Record<string, unknown>> = {}) => ({
      lisle: seat(lisle, down, 'augie', o.lisle), nick: seat(nick, across(nick, 4), 'lisle', o.nick), villalba: seat(villalba, across(villalba, 4), 'lisle', o.villalba),
      augie: seat(augie, across(augie, 6), 'lisle', o.augie), wurtz: seat(wurtz, across(wurtz, 6), 'lisle', o.wurtz), marjorie: actor(marjorie, { at: P(4.6, 5) }, 'idle_relaxed', 'lisle', o.marjorie) });
    const at = (who: string) => ({ look: [{ t: 0, at: { actor: who }, blend: 0 }] });
    return {
      interior: 'interior.lisle_office', anchor: { x: P(4.775, 5)[0], z: P(4.775, 5)[1] },
      cast: { lisle: { cast: 'char.howard_lisle', height: 1.82 }, nick: { cast: 'char.nick_varelas', height: 1.8 }, augie: { cast: 'char.augie_lomax', height: 1.75 }, villalba: { cast: 'char.hector_villalba', height: 1.72 }, wurtz: { cast: 'char.dennis_wurtz', height: 1.83 }, marjorie: { cast: 'char.marjorie_kell', height: 1.65 } },
      shots: {
        // down the length of the walnut from the door: five men and their folders, Lisle small against the windows, Marjorie in his corner
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: C(4.35, 1.75, 11.2), look: C(4.8, 1.05, 3.2), lensMm: 24, focusM: 8, fStop: 5.6 }, { t: 6, pos: C(4.45, 1.68, 10.4), look: C(4.8, 1.05, 3.2), lensMm: 24, focusM: 7.4, fStop: 5.6, ease: 'linear' }] },
          actors: cast(), cards: [{ t: 1.1, text: 'Thursday, August 1, 1974 · Fifth Avenue', style: 'lower', seconds: 2.8 }] },
        s2: { camera: { keys: fixCam(C(5.15, 1.32, 5.2), C(4.78, 1.2, 2.5), 50, 4.2, [-0.12, 0, 0]) }, actors: cast({ lisle: at('villalba') }) },
        s3: { camera: { keys: fixCam(C(5.1, 1.42, 3.25), C(3.98, 1.18, 4.95), 40, 4.2, [0.05, 0, 0]) }, actors: cast({ augie: { ...at('lisle'), expr: [{ t: 0, name: 'brow_furrow', w: 0.35, blend: 0 }] } }) },
        s4: { camera: { keys: fixCam(C(4.95, 1.3, 4.6), C(4.78, 1.21, 2.5), 50, 4.9, [-0.15, 0, 0]) }, actors: cast({ lisle: { look: [{ t: 0, at: { actor: 'augie' }, blend: 0 }, { t: 1.8, at: { actor: 'nick' }, blend: 0.5 }], expr: [{ t: 2, name: 'smile', w: 0.3, blend: 0.5 }] } }) },
        s5: { durationSec: 2.6, camera: { keys: fixCam(C(3.85, 1.3, 3.45), C(5.58, 1.22, 4.2), 85, 2.6) }, actors: cast({ nick: { ...at('lisle'), expr: [{ t: 0.2, name: 'brow_furrow', w: 0.4, blend: 0.3 }] } }) },
        s6: { camera: { keys: fixCam(C(5.15, 1.4, 4.85), C(3.98, 1.18, 6.45), 40, 4, [0.05, 0, 0]) }, actors: cast({ wurtz: { look: [{ t: 0, at: { actor: 'augie' }, blend: 0 }, { t: 2.2, at: { actor: 'lisle' }, blend: 0.4 }], expr: [{ t: 0, name: 'smirk', w: 0.5, blend: 0 }] } }) },
        // Lisle, and past his shoulder the one person in the room looking at Nick
        s7: { camera: { toGameplay: true, keys: [{ t: 0, pos: C(4.45, 1.38, 4.9), look: C(5.12, 1.28, 2.1), lensMm: 50, focusM: 2.5, fStop: 5.6 }, { t: 6.8, pos: C(4.48, 1.38, 4.7), look: C(5.14, 1.28, 2.1), lensMm: 50, focusM: 2.3, fStop: 5.6, ease: 'linear' }] },
          actors: cast({ lisle: { look: [{ t: 0, at: { actor: 'wurtz' }, blend: 0 }, { t: 4, at: { actor: 'nick' }, blend: 0.5 }] }, marjorie: at('nick') }) },
      },
    };
  },
  /**
   * M06 "The payout table": the Arden's lobby bar, the back table (its centre -912.42 / -1291.08, chairs on three sides; the bar side
   * is open, so every lens stays there). Delphine with her back to the rear wall, Tina across from her with hers to the street,
   * Claudette between them, Rita behind the bar.
   */
  m06_payout_table: () => {
    const Y = -1.45, top = r2(Y + 0.745), del: Mark = { at: [-912.39, -1290.5], y: Y }, tina: Mark = { at: [-912.45, -1291.66], y: Y, second: true }, claud: Mark = { at: [-911.84, -1291.11], y: Y }, rita: Mark = { at: [-915.54, -1292.5], y: Y };
    const book: V3 = [-912.36, top, -1290.88], stack: V3 = [-912.6, r2(top + 0.06), -1290.98], box: V3 = [-912.68, top, -1290.98];
    const sit = 'Sitting_Idle_Loop', count = [{ t: 0, chain: 'hand_r', at: stack, blend: 0 }, { t: 0, chain: 'hand_l', at: [-912.24, r2(top + 0.05), -1290.86], blend: 0 }];
    const D = (extra: Record<string, unknown> = {}) => actor(del, tina, sit, null, { look: [{ t: 0, at: stack, blend: 0 }], ik: count, ...extra });
    const T = (extra: Record<string, unknown> = {}) => actor(tina, del, sit, 'delphine', extra);
    const Cl = (extra: Record<string, unknown> = {}) => actor(claud, { at: [-912.6, -1291.0] }, sit, 'delphine', extra);
    const R = (extra: Record<string, unknown> = {}) => actor(rita, { at: [-912.4, -1291.1] }, 'idle_relaxed', 'tina', { ik: [{ t: 0, chain: 'hand_l', at: [-914.95, r2(Y + 1.1), -1292.55], blend: 0 }, { t: 0, chain: 'hand_r', at: [-914.95, r2(Y + 1.1), -1292.0], blend: 0 }], ...extra });
    const all = (d: Record<string, unknown> = {}, t: Record<string, unknown> = {}) => ({ delphine: D(d), tina: T(t), claudette: Cl(), rita: R() });
    return {
      interior: 'interior.arden_lobby', anchor: { x: del.at[0], z: del.at[1] }, setRadius: 5,
      cast: { delphine: { cast: 'char.delphine_moore', height: 1.7 }, tina: { cast: 'char.tina_mercado', height: 1.62, after: 'ambient' }, claudette: { cast: 'char.claudette_bijou', height: 1.7, after: 'ambient' }, rita: { cast: 'char.rita_haines', height: 1.65, after: 'ambient' } },
      props: [{ kind: 'prop:ledger', at: { x: book[0], y: book[1], z: book[2] }, heading: 0 }, { kind: 'prop:cash_box', at: { x: box[0], y: box[1], z: r2(box[2] - 0.12) }, heading: 0.12 }],
      shots: {
        // down the bar from the street end: Rita behind it, the women at the back table
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-913.55, r2(Y + 1.6), -1295.35] /* inside the door: from the street side of the wall there is no room to see */, look: [-914.1, r2(Y + 1.05), -1291.4], lensMm: 28, focusM: 5, fStop: 4 }, { t: 6, pos: [-913.55, r2(Y + 1.55), -1294.4], look: [-913.6, r2(Y + 1.02), -1291.2], lensMm: 28, focusM: 4, fStop: 4, ease: 'inOut' }] },
          actors: all(), cards: [{ t: 1.2, text: 'Hotel Arden · Sunday evening', style: 'lower', seconds: 2.8 }] },
        s2: { camera: { keys: fixCam([-913.45, r2(Y + 1.5), -1291.25], [rita.at[0], r2(Y + 1.4), rita.at[1]], 40, 3.6) }, actors: { ...all(), rita: R({ expr: [{ t: 0, name: 'smile', w: 0.4, blend: 0 }] }) } },
        s3: { cross: true, camera: { keys: fixCam([-913.52, r2(Y + 1.24), -1292.5], [r2(del.at[0] - 0.12), r2(Y + 1.18), del.at[1]], 65, 10.3, [0.05, 0, 0.09]) /* her eye level, her hair in the picture */ }, actors: all({ look: [{ t: 0, at: stack, blend: 0 }, { t: 8.4, at: { actor: 'claudette' }, blend: 0.6 }], expr: [{ t: 8.4, name: 'smile', w: 0.35, blend: 0.6 }] }) },
        // across the table: she looks up on the line about the powder; Tina's cheek goes away from her
        s4: { camera: { free: true, keys: fixCam([-914.7, r2(Y + 1.36), -1291.45], [-912.42, r2(Y + 1.08), -1291.08], 50, 9.4, [0.4, 0, 0.05]) },
          actors: all({ look: [{ t: 0, at: stack, blend: 0 }, { t: 4.4, at: { actor: 'tina' }, blend: 0.6 }], ik: [...count, { t: 4.6, chain: 'hand_r', at: null, blend: 0.6 }], expr: [{ t: 4.8, name: 'brow_furrow', w: 0.3, blend: 0.5 }] },
            { look: [{ t: 0, at: { actor: 'delphine' }, blend: 0 }, { t: 6.4, at: [-911.6, r2(Y + 1.15), -1290.6], blend: 0.5 }], expr: [{ t: 0, name: 'smirk', w: 0.4, blend: 0 }, { t: 6.4, name: 'smirk', w: 0, blend: 0.4 }] }) },
        s5: { cross: true, camera: { keys: fixCam([-913.2, r2(Y + 1.26), -1290.25], [tina.at[0], r2(Y + 1.18), tina.at[1]], 85, 4.9) }, actors: all({ look: [{ t: 0, at: { actor: 'tina' }, blend: 0 }] }, { expr: [{ t: 0.4, name: 'smile', w: 0.5, blend: 0.5 }, { t: 3.6, name: 'smile', w: 0.1, blend: 0.6 }] }) },
        s6: { cross: true, camera: { toGameplay: true, keys: fixCam([-913.7, r2(Y + 1.4), -1292.45], [del.at[0], r2(Y + 0.98), r2(del.at[1] - 0.1)], 40, 4) },
          actors: all({ look: [{ t: 0, at: book, blend: 0 }, { t: 2.2, at: { actor: 'tina' }, blend: 0.5 }], ik: [{ t: 0, chain: 'hand_r', at: stack, blend: 0 }, { t: 0.8, chain: 'hand_r', at: [-912.45, r2(top + 0.05), -1290.84], blend: 0.5 }, { t: 0, chain: 'hand_l', at: [-912.24, r2(top + 0.05), -1290.86], blend: 0 }] }),
          cards: [{ t: 0.6, text: 'DELPHINE MOORE', style: 'lower', seconds: 3 }] },
      },
    };
  },
  /**
   * M12 "Lunch counter": the Herald Square store's counter. Stools every 0.6 m along x -284.55, facing the counter (-x); the
   * countertop's near edge at -284.97, 1.0 m up; the counterman's aisle at x -286. Calloway near the far end, Teddy beside her,
   * Delphine two stools the other side of him. The closes are shot from the aisle, as M7's are from behind the bar.
   */
  m12_lunch_counter: () => {
    const Y = 2.23, st = r2(Y + 0.255), top = r2(Y + 1.0), X = -284.55;
    const cal: Mark = { at: [X, -884.2], y: st }, teddy: Mark = { at: [X, -884.8], y: st, second: true }, del: Mark = { at: [X, -886.0], y: st };
    const at = (m: Mark, dy = 0): Mark => ({ at: [-290, m.at[1] + dy] }), ahead = (z: number): V3 => [-287.2, r2(Y + 1.5), z], sit = 'Sitting_Idle_Loop';
    const paper = { props: [{ t: 0, prop: 'newspaper', attach: 'hand_r' }], ik: [{ t: 0, chain: 'hand_r', at: [-284.95, r2(top + 0.24), -885.86], blend: 0 }, { t: 0, chain: 'hand_l', at: [-284.95, r2(top + 0.22), -886.16], blend: 0 }] };
    const C = (extra: Record<string, unknown> = {}) => actor(cal, at(cal), sit, null, { look: [{ t: 0, at: ahead(-884.1), blend: 0 }], ...extra });
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, at(teddy), sit, null, { look: [{ t: 0, at: ahead(-884.9), blend: 0 }], ...extra });
    const D = (extra: Record<string, unknown> = {}) => actor(del, at(del), sit, null, { look: [{ t: 0, at: [-285.05, r2(top + 0.22), -886.0], blend: 0 }], ...paper, ...extra });
    const plate: V3 = [-285.16, top, -884.84];
    return {
      interior: 'interior.herald_lunch_counter', anchor: { x: X, z: teddy.at[1] }, setRadius: 2.2,
      cast: { calloway: { cast: 'char.ruth_calloway', height: 1.68, after: 'despawn' }, teddy: { cast: 'char.teddy_arce', height: 1.78 }, delphine: { cast: 'char.delphine_moore', height: 1.7, after: 'ambient' } },
      props: [{ kind: 'prop:sandwich', at: { x: plate[0], y: plate[1], z: plate[2] }, heading: r2(Math.PI / 2) }, { kind: 'prop:sandwich', at: { x: -285.14, y: top, z: -884.22 }, heading: r2(Math.PI / 2 + 0.4) }, { kind: 'prop:accordion_file', at: { x: -285.18, y: top, z: -883.84 }, heading: r2(Math.PI / 2 - 0.1) }],
      shots: {
        // along the stools: Delphine behind her newspaper first, then the two at the end
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-283.6, r2(Y + 1.62), -890.4], look: [-284.9, r2(Y + 1.2), -885], lensMm: 28, focusM: 5, fStop: 4 }, { t: 6, pos: [-283.55, r2(Y + 1.55), -888.6], look: [-284.85, r2(Y + 1.2), -884.6], lensMm: 28, focusM: 3.8, fStop: 4, ease: 'inOut' }] },
          actors: { calloway: C(), delphine: D(), teddy: T() }, cards: [{ t: 1.2, text: 'Monday, July 15, 1974 · Lunchtime, Mercy\'s', style: 'lower', seconds: 2.8 }] },
        s2: { cross: true, camera: { keys: fixCam([-286.4, r2(Y + 1.52), -884.46], [X, r2(Y + 1.42), -884.5], 50, 11, [0.1, 0, 0]) }, actors: { calloway: C(), teddy: T({ look: [{ t: 0, at: ahead(-884.9), blend: 0 }, { t: 3.6, at: { actor: 'calloway' }, blend: 0.4 }, { t: 7.4, at: ahead(-884.9), blend: 0.4 }] }), delphine: D() } },
        s3: { camera: { keys: fixCam([-286.2, r2(Y + 1.54), -884.72], [X, r2(Y + 1.46), -884.22], 85, 14.5, [0.14, 0, 0.04]) },
          actors: { calloway: C({ look: [{ t: 0, at: ahead(-884.5), blend: 0 }, { t: 5.2, at: { actor: 'teddy' }, blend: 0.6 }] }), teddy: T(), delphine: D() } },
        // the rack: Teddy asks; past him the newspaper comes down an inch
        s4: { cross: true, camera: { free: true, heard: ['calloway'] /* said over Delphine, listening */, keys: [{ t: 0, pos: [-285.6, r2(Y + 1.52), -883.6], look: [-284.42, r2(Y + 1.42), -885.24], lensMm: 85, focusM: 1.6, fStop: 1.8 }, { t: 2, pos: [-285.6, r2(Y + 1.52), -883.6], look: [-284.42, r2(Y + 1.42), -885.24], lensMm: 85, focusM: 1.6, fStop: 1.8, ease: 'linear' }, { t: 3, pos: [-285.6, r2(Y + 1.52), -883.6], look: [-284.42, r2(Y + 1.42), -885.24], lensMm: 85, focusM: 2.62, fStop: 1.8, ease: 'inOut' }, { t: 5, pos: [-285.6, r2(Y + 1.52), -883.6], look: [-284.42, r2(Y + 1.42), -885.24], lensMm: 85, focusM: 2.62, fStop: 1.8, ease: 'linear' }] },
          actors: { calloway: C(), teddy: T({ look: [{ t: 0, at: { actor: 'calloway' }, blend: 0 }] }), delphine: D({ ik: [...paper.ik, { t: 2.8, chain: 'hand_r', at: [-284.95, r2(top + 0.12), -885.86], blend: 0.8 }, { t: 2.8, chain: 'hand_l', at: [-284.95, r2(top + 0.1), -886.16], blend: 0.8 }], look: [{ t: 0, at: [-285.05, r2(top + 0.22), -886.0], blend: 0 }, { t: 3, at: { actor: 'teddy' }, blend: 0.6 }] }) } },
        // half a sandwich, his hand beside it; the list's room on the left
        s5: { durationSec: 2.4, camera: { free: true, keys: fixCam([-285.95, r2(Y + 1.62), -884.5], [r2(plate[0] - 0.05), top, r2(plate[2] - 0.12)], 85, 2.4) }, actors: { calloway: C(), teddy: T({ ik: [{ t: 0, chain: 'hand_r', at: [-285.02, r2(top + 0.04), -885.02], blend: 0 }] }), delphine: D() } },
        s6a: { camera: { free: true, keys: cutTo(fixCam([-286.2, r2(Y + 1.53), -884.45], [X, r2(Y + 1.45), -884.8], 85, 5), 5.2, fixCam([-286.95, r2(Y + 1.5), -884.62], [X, r2(Y + 1.42), -884.46], 45, 5)) /* her answer in the two of them: it was heard over his face for five seconds */ }, actors: { calloway: C(), teddy: T({ ik: [{ t: 0, chain: 'hand_r', at: [-285.05, r2(top + 0.05), -884.98], blend: 0 }, { t: 0.6, chain: 'hand_r', at: [-285.2, r2(top + 0.05), -884.98], blend: 0.4 }, { t: 2, chain: 'hand_r', at: null, blend: 0.5 }], look: [{ t: 0, at: plate, blend: 0 }, { t: 0.9, at: { actor: 'calloway' }, blend: 0.5 }] }), delphine: D() } },
        s6b: { camera: { free: true, keys: cutTo(fixCam([-286.2, r2(Y + 1.53), -884.45], [X, r2(Y + 1.45), -884.8], 85, 6), 6.15, fixCam([-286.95, r2(Y + 1.5), -884.62], [X, r2(Y + 1.42), -884.46], 45, 5)) }, actors: { calloway: C(), teddy: T({ look: [{ t: 0, at: plate, blend: 0 }, { t: 1.6, at: ahead(-884.9), blend: 0.6 }], expr: [{ t: 0, name: 'jaw_clench', w: 0.3, blend: 0 }] }), delphine: D() } },
        // she leaves the money and goes behind them, down the room to the door; the newspaper is folded away
        s7: { cross: true, camera: { toGameplay: true, keys: fixCam([-282.45, r2(Y + 1.6), -882.9], [-284.4, r2(Y + 1.25), -885.1], 50, 5.2) },
          actors: { calloway: { keys: [{ t: 0, x: -284.05, y: Y, z: -883.95, heading: r2(Math.PI / 2) }, { t: 2.4, x: -284.05, y: Y, z: -883.95, heading: r2(Math.PI / 2) }, { t: 2.9, x: -283.75, y: Y, z: -884.4, heading: 0 }, { t: 5.2, x: -283.65, y: Y, z: -887.3, heading: 0 }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }, { t: 2.4, clip: 'Walk_Loop', blend: 0.3, loop: true }],
            props: [{ t: 0, prop: 'bills', attach: 'hand_r' }, { t: 1.4, prop: 'bills', attach: null }], ik: [{ t: 0.3, chain: 'hand_r', at: [-284.7, r2(top + 0.06), -884.0], blend: 0.4 }, { t: 1.7, chain: 'hand_r', at: null, blend: 0.4 }], look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }, { t: 2.3, at: null, blend: 0.3 }], lips: 'auto' },
            teddy: T(), delphine: D({ props: [{ t: 0, prop: 'newspaper', attach: 'hand_r' }, { t: 3.9, prop: 'newspaper', attach: null }], ik: [{ t: 0, chain: 'hand_r', at: [-284.95, r2(top + 0.12), -885.86], blend: 0 }, { t: 2.8, chain: 'hand_r', at: [-285.05, r2(top + 0.05), -885.9], blend: 0.6 }] }) } },
      },
    };
  },
  /**
   * M15 "The vault door": the sidewalk at Varelas & Co.'s dock on W 30th (its door at -467.42 / -597.3 in the building line, the
   * north kerb at z -591.85), the brownout. The ice truck stands across the street with its lamps on the dock: they are the scene's only
   * light. Everything is seen from the west side of the line between the two men.
   */
  m15_vault_door: () => {
    const nick: Mark = { at: [-466.95, -595.35] }, teddy: Mark = { at: [-466.45, -593.85], second: true }, yi: Mark = { at: [-465.45, -594.65] }, g = groundY(nick);
    const truck = { at: [-464.4, -584.6] as XZ, heading: 0.28 }, stack: XZ = [-465.5, -596.55];
    const lift = [{ t: 0, chain: 'hand_r', at: [r2(stack[0] - 0.42), r2(g + 0.62), r2(stack[1] + 0.35)], blend: 0 }, { t: 0, chain: 'hand_l', at: [r2(stack[0] - 0.42), r2(g + 0.62), r2(stack[1] - 0.05)], blend: 0 }];
    const N = (extra: Record<string, unknown> = {}) => actor(nick, teddy, 'idle_relaxed', 'teddy', extra), T = (extra: Record<string, unknown> = {}) => actor(teddy, nick, 'idle_relaxed', 'nick', extra);
    const Yi = (extra: Record<string, unknown> = {}) => actor(yi, teddy, 'idle_relaxed', 'nick', extra);
    const men = { ice1: actor({ at: [-464.35, -596.0] }, { at: stack }, 'idle_relaxed', null, { ik: [{ t: 0, chain: 'hand_r', at: [-464.55, r2(g + 0.6), -596.4], blend: 0 }, { t: 0, chain: 'hand_l', at: [-464.7, r2(g + 0.6), -596.2], blend: 0 }] }), ice2: actor({ at: [-467.5, -596.9] }, { at: [-466, -596.6] }, 'idle_relaxed', null) };
    const hand: V3 = [-466.0, r2(g + 1.08), -594.2], away: XZ = [-469.8, -589.4];
    return {
      film: { grade: 'night' }, anchor: { x: nick.at[0], z: nick.at[1] }, setRadius: 14,
      cast: { nick: { cast: 'char.nick_varelas', height: 1.8 }, teddy: { cast: 'char.teddy_arce', height: 1.78, after: 'despawn' }, yiannis: { cast: 'char.yiannis_doukas', height: 1.72, after: 'ambient' }, ice1: { cast: 'npc.ice_house_worker', height: 1.8 }, ice2: { cast: 'npc.ice_house_worker', height: 1.78 } },
      props: [{ kind: 'b60', at: { x: truck.at[0], z: truck.at[1] }, heading: truck.heading, state: 'headlights' }, { kind: 'prop:ice_blocks', at: { x: stack[0], y: r2(g), z: stack[1] }, heading: 0.1, state: '5' }],
      shots: {
        // down from the dark loft windows to the men in the headlamps
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-473.0, r2(g + 6), -586.6], look: [-467.2, r2(g + 5.2), -597.3], lensMm: 28, focusM: 12, fStop: 4 }, { t: 6, pos: [-472.2, r2(g + 1.9), -588.6], look: [-466.4, r2(g + 1.2), -595.6], lensMm: 28, focusM: 9, fStop: 4, ease: 'inOut' }] },
          actors: { ...men, yiannis: Yi(), nick: { ...actor(nick, { at: stack }, 'idle_relaxed', null), ik: lift }, teddy: { keys: [{ t: 0, x: -478.5, z: -588.2, heading: r2(-Math.PI / 2) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }] } },
          cards: [{ t: 1.4, text: 'W 30th St · the brownout', style: 'lower', seconds: 2.8 }] },
        // Nick with his hands on the ice; the collector comes into the beam
        s2: { cross: true, film: { exposureEV: 0.6 }, camera: { keys: fixCam([-469.6, r2(g + 1.5), -593.2], [-466.65, r2(g + 1.25), -594.62], 40, 4) },
          actors: { ...men, yiannis: Yi(), nick: { ...actor(nick, { at: stack }, 'idle_relaxed', null), keys: [{ t: 0, x: nick.at[0], z: nick.at[1], heading: r2(facing(nick.at, stack)) }, { t: 1.1, x: nick.at[0], z: nick.at[1], heading: r2(facing(nick.at, stack)) }, { t: 1.7, x: nick.at[0], z: nick.at[1], heading: r2(facing(nick.at, teddy.at)) }], ik: [...lift, { t: 1.0, chain: 'hand_r', at: null, blend: 0.4 }, { t: 1.0, chain: 'hand_l', at: null, blend: 0.4 }], look: [{ t: 0, at: [stack[0], r2(g + 0.6), stack[1]], blend: 0 }, { t: 1.7, at: { actor: 'teddy' }, blend: 0.4 }] },
            teddy: { keys: [{ t: 0, x: -465.9, z: -590.7, heading: r2(facing([-465.9, -590.7], teddy.at)) }, { t: 2.4, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, nick.at)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 2.2, clip: 'idle_relaxed', blend: 0.4, loop: true }], look: [{ t: 0, at: { actor: 'nick' }, blend: 0 }], lips: 'auto' } } },
        s3: { camera: { keys: cutTo(shot('ots', nick, teddy, 1, 50, 6.2).map((k) => ({ ...k, look: [r2(k.look[0] + 0.14), k.look[1], r2(k.look[2] + 0.02)] as V3 })), 6.25, shot('ots', teddy, nick, 1, 50, 3.6)) /* and round to Teddy for his answer */ }, actors: { ...men, yiannis: Yi(), nick: N({ expr: [{ t: 0, name: 'brow_raise', w: 0.5, blend: 0 }] }), teddy: T() } },
        // profile, the lamps past them; Yiannis pays him without looking at either
        s4: { camera: { keys: fixCam([-469.0, r2(g + 1.5), -596.5], [-466.7, r2(g + 1.35), -594.15], 40, 7, [0.35, 0, 0.32]) },
          actors: { ...men, nick: N({ look: [{ t: 0, at: { actor: 'yiannis' }, blend: 0 }, { t: 1.6, at: { actor: 'teddy' }, blend: 0.5 }] }), teddy: T({ ik: [{ t: 2.6, chain: 'hand_r', at: hand, blend: 0.4 }, { t: 3.8, chain: 'hand_r', at: null, blend: 0.5 }], props: [{ t: 3.2, prop: 'bank_envelope', attach: 'hand_r' }] }),
            yiannis: Yi({ look: [{ t: 0, at: [-465.9, r2(g + 0.6), -592.4], blend: 0 }], props: [{ t: 0, prop: 'bank_envelope', attach: 'hand_r' }, { t: 3.2, prop: 'bank_envelope', attach: null }], ik: [{ t: 1.6, chain: 'hand_r', at: hand, blend: 0.5 }, { t: 3.4, chain: 'hand_r', at: null, blend: 0.5 }] }) } },
        s5: { camera: { keys: shot('close', nick, teddy, 1, 85, 4) }, actors: { ...men, yiannis: Yi(), nick: N({ expr: [{ t: 0, name: 'brow_furrow', w: 0.35, blend: 0 }] }), teddy: T() } },
        // Teddy, and then his back
        s6: { camera: { keys: shot('close', teddy, nick, 1, 85, 4.9) }, actors: { ...men, yiannis: Yi(), nick: N(), teddy: { ...T(), keys: [{ t: 0, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, nick.at)) }, { t: 4.1, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, nick.at)) }, { t: 4.9, x: r2(teddy.at[0] - 0.35), z: r2(teddy.at[1] + 0.5), heading: r2(facing(teddy.at, away)) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }, { t: 4.1, clip: 'Walk_Loop', blend: 0.3, loop: true }] } } },
        // Nick alone in the lamps
        s7: { cross: true, camera: { toGameplay: true, keys: fixCam([-469.2, r2(g + 1.45), -592.9], [nick.at[0], r2(g + 1.2), nick.at[1]], 40, 5) },
          actors: { ice1: men.ice1, ice2: men.ice2, yiannis: actor({ at: [-464.9, -595.2] }, { at: stack }, 'idle_relaxed', null), nick: N({ look: [{ t: 0, at: [away[0], r2(g + 1.4), away[1]], blend: 0 }, { t: 3, at: [-466.6, r2(g + 0.6), -594.4], blend: 0.8 }], expr: [{ t: 0, name: 'sad', w: 0.25, blend: 0 }] }) } },
      },
    };
  },
  /**
   * M25 "The Car": W 35th St just off 8th, 23:30, rain. Mayhew's sedan at the north kerb pointing west (35th runs west: centreline z
   * -992.15, kerbs 5.2 m either side), so Teddy's door is on the sidewalk. `L(x, y, z)`: the car's own frame (x to its right, z back
   * from its middle), its seats 0.38 either side at z 0.45, hips 0.62 up (vehicles' bancroft). There is no room for a lens in the
   * cabin past the front seats: the closes are shot through the wet windshield, the way a car scene is.
   */
  m25_the_car: () => {
    const C: XZ = [-857, -996.1], g = heightAt(C[0], C[1]), L = (x: number, y: number, z: number): V3 => [r2(C[0] + z), r2(g + y), r2(C[1] - x)];
    const west = r2(Math.PI / 2), hip = r2(g + 0.46) /* a tall man slumps: at the H-point (0.62) their heads came through the roof (1.31) */;
    const seat = (x: number, look: string | V3, extra: Record<string, unknown> = {}) => { const p = L(x, 0, 0.45); return { keys: [{ t: 0, x: p[0], z: p[2], y: hip, heading: west }], clips: [{ t: 0, clip: 'Driving_Loop', loop: true }], look: [{ t: 0, at: typeof look === 'string' ? { actor: look } : look, blend: 0 }], lips: 'auto', ...extra }; };
    const road = L(0, 1.05, -20), lap = (x: number) => [{ t: 0, chain: 'hand_l', at: L(x - 0.12, 0.6, 0.1), blend: 0 }, { t: 0, chain: 'hand_r', at: L(x + 0.12, 0.6, 0.1), blend: 0 }];
    const T = (extra: Record<string, unknown> = {}) => seat(0.38, road, { ik: lap(0.38), ...extra }), M = (extra: Record<string, unknown> = {}) => seat(-0.38, road, extra);
    const headM = L(-0.38, 1.04, 0.3), headT = L(0.38, 1.04, 0.3), door = L(1.35, 0, 0.5);
    const lens = (pos: V3, look: V3, mm: number, dur: number, to: V3 = pos) => fixCam(pos, look, mm, dur, [r2(to[0] - pos[0]), r2(to[1] - pos[1]), r2(to[2] - pos[2])]);
    const wide = L(-3.4, 1.35, -8.6), pair = L(0, 0.98, 0.3);
    return {
      film: { grade: 'night' }, anchor: { x: C[0], z: C[1] }, setRadius: 5,
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, mayhew: { cast: 'char.carl_mayhew', height: 1.86, after: 'despawn' } },
      props: [{ kind: 'sedan', at: { x: C[0], z: C[1] }, heading: west, state: 'wet' }, { kind: 'fx:contact', at: { x: C[0], y: r2(g), z: C[1] }, heading: west }, { kind: 'fx:rain', at: { x: C[0], y: r2(g), z: C[1] }, heading: west }],
      shots: {
        // the 1971 still: one parked sedan in the rain, seen from the middle of the street; he walks to the passenger door
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: wide, look: L(0.5, 0.95, 0.5), lensMm: 32, focusM: 9, fStop: 4 }, { t: 6, pos: wide, look: L(0.5, 0.95, 0.5), lensMm: 32, focusM: 9, fStop: 4, ease: 'linear' }] },
          actors: { mayhew: M(), teddy: { keys: [{ t: 0, x: L(1.9, 0, 7.4)[0], z: L(1.9, 0, 7.4)[2], heading: west }, { t: 5.2, x: door[0], z: door[2], heading: 0 }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 5, clip: 'idle_relaxed', blend: 0.3, loop: true }], lips: 'auto' } },
          cards: [{ t: 1.2, text: 'Late Friday night, August 16, 1974 · W 35th St', style: 'lower', seconds: 2.8 }] },
        // the two of them square through the running windshield, nobody looking at anybody. (The script's back seat: this bench's
        // back stands higher than any lens that fits under the roof)
        s2: { cross: true, camera: { keys: lens(L(0, 1.08, -2.15), pair, 28, 7.4, L(0, 1.08, -2.0)) }, film: { face: { ev: -0.7 } }, actors: { teddy: T(), mayhew: M() } },
        // Mayhew, three-quarter through the windshield
        s3: { cross: true, film: { exposureEV: 0.5 }, camera: { keys: lens(L(0.7, 1.2, -1.75), headM, 85, 9) }, actors: { teddy: T(), mayhew: M({ expr: [{ t: 0, name: 'brow_furrow', w: 0.25, blend: 0 }] }) } },
        s4: { film: { exposureEV: 0.5 }, camera: { keys: lens(L(0.35, 1.2, -1.8), headM, 85, 6.5, L(0.25, 1.18, -1.5)) }, actors: { teddy: T(), mayhew: M({ expr: [{ t: 0, name: 'sad', w: 0.5, blend: 0 }, { t: 3, name: 'jaw_clench', w: 0.4, blend: 0.6 }] }) } },
        // Teddy, who has worked it out; he turns to him on the line
        s5: { cross: true, film: { exposureEV: 0.5 }, camera: { keys: lens(L(-0.7, 1.2, -1.75), headT, 85, 4) }, actors: { teddy: T({ look: [{ t: 0, at: road, blend: 0 }, { t: 0.6, at: { actor: 'mayhew' }, blend: 0.6 }] }), mayhew: M() } },
        // the choice: both, square through the glass, the list's room on the left
        s6: { cross: true, durationSec: 2.4, camera: { keys: lens(L(0.45, 1.1, -2.6), L(0.45, 0.98, 0.3), 35, 2.4) }, actors: { teddy: T(), mayhew: M() } },
        // Florida: his hand comes off the wheel
        s6a: { camera: { keys: lens(L(0, 1.1, -2.35), pair, 40, 8) }, actors: { teddy: T({ look: [{ t: 0, at: { actor: 'mayhew' }, blend: 0 }] }),
          mayhew: M({ ik: [{ t: 3.4, chain: 'hand_r', at: L(-0.26, 0.74, 0.1), blend: 0.7 }], look: [{ t: 0, at: road, blend: 0 }, { t: 3.2, at: { actor: 'teddy' }, blend: 0.6 }], expr: [{ t: 3, name: 'sad', w: 0.6, blend: 0.8 }] }) } },
        // Calloway: the two of them and his hand going to the key (the script's insert: the dash hides the key from any lens
        // outside, and none fits inside), then on to his face as he turns it
        s6b: { cross: true, film: { exposureEV: 0.5 }, camera: { free: true, keys: [{ t: 0, pos: L(0.1, 1.2, -3.0), look: L(0, 1.0, 0.3), lensMm: 85, focusM: 3.3, fStop: 4 }, { t: 4.6, pos: L(0.1, 1.2, -3.0), look: L(0, 1.0, 0.3), lensMm: 85, focusM: 3.3, fStop: 4, ease: 'linear' }, { t: 5.8, pos: L(0.3, 1.18, -1.9), look: L(-0.36, 1.03, 0.3), lensMm: 85, focusM: 2.3, fStop: 2.8, ease: 'inOut' }, { t: 8.6, pos: L(0.3, 1.18, -1.85), look: L(-0.36, 1.03, 0.3), lensMm: 85, focusM: 2.25, fStop: 2.8, ease: 'linear' }, { t: 9.8, pos: L(0.1, 1.2, -3.0), look: L(0, 1.0, 0.3), lensMm: 85, focusM: 3.3, fStop: 4, ease: 'inOut' }, { t: 12, pos: L(0.1, 1.2, -3.0), look: L(0, 1.0, 0.3), lensMm: 85, focusM: 3.3, fStop: 4, ease: 'linear' }] },
          actors: { teddy: T(), mayhew: M({ ik: [{ t: 3.4, chain: 'hand_r', at: L(-0.24, 0.8, -0.12), blend: 0.7 }, { t: 6.4, chain: 'hand_r', at: null, blend: 0.5 }], look: [{ t: 0, at: road, blend: 0 }, { t: 6.6, at: { actor: 'teddy' }, blend: 0.6 }, { t: 8.8, at: road, blend: 0.6 }] }) } },
        // up and away over the empty street
        s7: { cross: true, camera: { toGameplay: true, keys: [{ t: 0, pos: L(-3.2, 1.7, -7.5), look: L(0, 0.9, 0), lensMm: 32, focusM: 8, fStop: 4 }, { t: 5, pos: L(-3.6, 7.2, -9.5), look: L(0, 0.7, 0.6), lensMm: 32, focusM: 12, fStop: 4, ease: 'inOut' }] }, actors: { teddy: T(), mayhew: M() } },
      },
    };
  },
  /**
   * M29 "The Choice": the boiler room under the Corwin (interiors a47533dd). The work table under its one bulb, Teddy over the
   * ledger with his back to the door, Bernard in the chair by the firebox. The room: x -278.27 .. -283.97, z -681.92 .. -687.7;
   * the boiler's front plate at z -684.87, its door swung by the flag cine.m29_open.
   */
  m29_the_choice: () => {
    const Y = -1.98, top = -1.2, teddy: Mark = { at: [-280.62, -686.0], y: Y }, bernard: Mark = { at: [-283.44, -685.52], y: Y, second: true };
    const book: V3 = [-280.6, top, -685.34], fire: V3 = [-282.82, -1.11, -684.87], table: Mark = { at: [-280.62, -685.2], y: Y };
    const T = (extra: Record<string, unknown> = {}) => actor(teddy, table, 'idle_relaxed', null, { look: [{ t: 0, at: book, blend: 0 }], ...extra });
    const B = (extra: Record<string, unknown> = {}) => actor(bernard, teddy, 'Sitting_Idle_Loop', 'teddy', extra);
    const rest = { t: 0, chain: 'hand_r', at: [-280.86, r2(top + 0.05), -685.48], blend: 0 };
    const front = (dur: number, push = 0) => fixCam([-279.75, r2(Y + 1.55), -684.78], [-280.55, r2(Y + 1.56), -685.92], 85, dur, [-push * 0.6, 0, -push * 0.8]);
    const book3 = { t: 0, prop: 'ledger_closed', attach: 'hand_l' };
    const glow = '#ff8a3c';
    return {
      interior: 'interior.corwin_basement', anchor: { x: teddy.at[0], z: teddy.at[1] }, setRadius: 4,
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, bernard: { cast: 'char.bernard_ostrow', height: 1.72 } },
      props: [{ kind: 'prop:ledger', at: { x: book[0], y: book[1], z: book[2] }, heading: r2(Math.PI), shots: ['s1', 's2', 's3'] }],
      shots: {
        // from the corner by the door, over the table to the boiler: one bulb, two men, the iron door between them
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-279.0, r2(Y + 1.95), -687.3], look: [-281.7, r2(Y + 0.95), -685.3], lensMm: 24, focusM: 3, fStop: 5.6 }, { t: 5, pos: [-279.1, r2(Y + 1.9), -687.25], look: [-281.75, r2(Y + 0.97), -685.3], lensMm: 24, focusM: 3, fStop: 5.6, ease: 'linear' }] },
          actors: { teddy: T({ ik: [rest] }), bernard: B() }, cards: [{ t: 1.1, text: 'Wednesday evening, August 28, 1974 · Hotel Corwin', style: 'lower', seconds: 2.6 }] },
        // his face over the page, side on, the boiler door soft past him
        s2: { camera: { keys: fixCam([-279.12, r2(Y + 1.52), -686.17], [-280.62, r2(Y + 1.52), -685.84], 85, 5, [-0.1, 0, 0.02]) },
          actors: { teddy: T({ ik: [rest], expr: [{ t: 0, name: 'brow_furrow', w: 0.3, blend: 0 }, { t: 3.4, name: 'lip_press', w: 0.4, blend: 0.5 }] }), bernard: B() } },
        // the choice: page nine under the bulb, the list's room on the left
        s3: { cross: true, camera: { free: true, keys: fixCam([-279.6, r2(Y + 1.92), -685.95], [r2(book[0] + 0.07), top, r2(book[2] + 0.1)], 85, 2.4, [-0.01, 0, 0]) }, durationSec: 2.4, actors: { teddy: T({ ik: [rest] }), bernard: B() } },
        // testimony: he shuts it, and looks up at Bernard
        s4a: { cross: true, camera: { keys: front(4, 0.08) }, actors: { teddy: T({ ik: [{ t: 0, chain: 'hand_r', at: [-280.55, r2(top + 0.06), -685.42], blend: 0 }], look: [{ t: 0, at: book, blend: 0 }, { t: 0.8, at: [-280.3, r2(Y + 1.5), -684.7], blend: 0.5 }] }), bernard: B() } },
        // the paper: it goes under his arm
        s4b: { durationSec: 4.2, cross: true, camera: { keys: front(4.2, 0.08) }, actors: { teddy: T({ props: [book3], ik: [{ t: 0, chain: 'hand_l', at: [-280.42, r2(Y + 1.12), -685.7], blend: 0 }, { t: 0.7, chain: 'hand_l', at: [-280.4, r2(Y + 1.27), -685.84], blend: 0.5 }], look: [{ t: 0, at: [-280.3, r2(Y + 1.5), -684.7], blend: 0 }] }), bernard: B() } },
        // the new pad: he weighs it in one hand
        s4c: { cross: true, camera: { keys: front(4.6, 0.08) }, actors: { teddy: T({ props: [book3], ik: [{ t: 0, chain: 'hand_l', at: [-280.25, r2(Y + 1.4), -685.55], blend: 0 }, { t: 0.8, chain: 'hand_l', at: [-280.25, r2(Y + 1.34), -685.55], blend: 0.4 }, { t: 1.4, chain: 'hand_l', at: [-280.25, r2(Y + 1.42), -685.55], blend: 0.5 }],
          look: [{ t: 0, at: [-280.25, r2(Y + 1.46), -685.5], blend: 0 }, { t: 2.2, at: [-280.3, r2(Y + 1.5), -684.7], blend: 0.5 }], expr: [{ t: 2, name: 'smirk', w: 0.2, blend: 0.6 }] }), bernard: B() } },
        // ashes: both on their feet at the firebox; Bernard swings the door and the fire is on both faces
        // the door is square to the lens between them; it opens on Bernard's hand, on his line
        s4d: { cross: true, durationSec: 8.4, film: { grade: 'tungsten', face: { from: fire, colour: glow, ev: 0.5 } }, cues: [{ t: 5, cue: 'cine.m29_open' }],
          camera: { keys: fixCam([-282.6, r2(Y + 1.5), -687.4], [-282.65, r2(Y + 1.28), -685.2], 35, 8.4, [0, 0, 0.25]) },
          actors: { teddy: actor({ at: [-281.95, -685.35], y: Y }, { at: [-283.2, -685.0] }, 'idle_relaxed', null, { props: [book3], ik: [{ t: 0, chain: 'hand_l', at: [-282.3, r2(Y + 1.08), -685.2], blend: 0 }, { t: 0, chain: 'hand_r', at: null, blend: 0 }], look: [{ t: 0, at: { actor: 'bernard' }, blend: 0 }, { t: 5.2, at: fire, blend: 0.5 }] }),
            bernard: actor({ at: [-283.32, -685.2], y: Y }, { at: [-282.0, -685.0] }, 'idle_relaxed', null, { ik: [{ t: 0, chain: 'hand_l', at: null, blend: 0 }, { t: 4.2, chain: 'hand_l', at: [-283.02, r2(fire[1] + 0.03), -684.98], blend: 0.6 }, { t: 6, chain: 'hand_l', at: null, blend: 0.6 }], look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }, { t: 4.2, at: fire, blend: 0.4 }] }) } },
        s5: { cross: true, durationSec: 4, film: { fadeOut: 0.8 }, camera: { toGameplay: true /* under the fade */, keys: fixCam([-281.35, r2(Y + 1.3), -685.05], [bernard.at[0], r2(Y + 1.1), bernard.at[1]], 50, 4, [-0.05, 0, -0.01]) },
          actors: { teddy: T({ look: [{ t: 0, at: { actor: 'bernard' }, blend: 0 }] }), bernard: B() } },
      },
    };
  },
  /**
   * M18 "The count": the fur vault behind the dock (probed: x -465.39..-461.74, the door's opening x -462.24..-463.44 at
   * z -610.1, deeper is -z; rails at x -462.19, -463.56 and -464.94 with the aisle between the first two). Yiannis in the
   * aisle with his clipboard, Nick just inside, Eleni in the doorway.
   */
  m18_the_count: () => {
    const Y = -0.63, yi: Mark = { at: [-462.87, -614.0], y: Y }, nick: Mark = { at: [-463.1, -612.05], y: Y, second: true }, eleni: Mark = { at: [-462.8, -610.65], y: Y, second: true };
    const board: V3 = [-462.88, r2(Y + 1.14), -613.68];
    const Yi = (extra: Record<string, unknown> = {}) => actor(yi, nick, 'idle_relaxed', 'nick', { ik: [{ t: 0, chain: 'hand_l', at: [r2(board[0] + 0.13), r2(board[1] - 0.05), r2(board[2] - 0.08)], blend: 0 }, { t: 0, chain: 'hand_r', at: [r2(board[0] - 0.13), r2(board[1] - 0.03), r2(board[2] - 0.08)], blend: 0 }], ...extra });
    const N = (extra: Record<string, unknown> = {}) => actor(nick, yi, 'idle_relaxed', 'yiannis', extra), E = (extra: Record<string, unknown> = {}) => actor(eleni, yi, 'idle_relaxed', 'nick', extra);
    return {
      interior: 'interior.varelas_office', anchor: { x: yi.at[0], z: yi.at[1] },
      cast: { yiannis: { cast: 'char.yiannis_doukas', height: 1.72 }, nick: { cast: 'char.nick_varelas', height: 1.8 }, eleni: { cast: 'char.eleni_varelas', height: 1.65 } },
      props: [{ kind: 'prop:clipboard', at: { x: board[0], y: board[1], z: board[2] }, heading: Math.PI }], // reading from his side
      shots: {
        // high in the corner by the door, over the two of them, down the vault to the old man
        s1: { camera: { free: true, fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-464.5, r2(Y + 2.35), -610.45], look: [-463.0, r2(Y + 1.05), -613.9], lensMm: 24, focusM: 4, fStop: 5.6 }, { t: 5, pos: [-464.4, r2(Y + 2.25), -610.65], look: [-463.0, r2(Y + 1.05), -613.9], lensMm: 24, focusM: 3.8, fStop: 5.6, ease: 'linear' }] },
          actors: { yiannis: Yi({ look: [{ t: 0, at: board, blend: 0 }, { t: 3.4, at: { actor: 'nick' }, blend: 0.6 }] }), nick: N(), eleni: E() }, cards: [{ t: 1.1, text: 'Before dawn · W 30th St', style: 'lower', seconds: 2.6 }] },
        // his hands on the count, then his face with it
        s2: { camera: { free: true, keys: [{ t: 0, pos: [-462.62, r2(Y + 1.62), -612.5], look: [board[0], r2(Y + 1.14), r2(board[2] - 0.05)], lensMm: 85, focusM: 1.3, fStop: 4 }, { t: 0.7, pos: [-462.62, r2(Y + 1.62), -612.5], look: [board[0], r2(Y + 1.14), r2(board[2] - 0.05)], lensMm: 85, focusM: 1.3, fStop: 4, ease: 'linear' },
            { t: 1.9, pos: [-462.62, r2(Y + 1.6), -612.5], look: [yi.at[0], r2(Y + 1.54), yi.at[1]], lensMm: 85, focusM: 1.52, fStop: 2.8, ease: 'inOut' }, { t: 9.4, pos: [-462.64, r2(Y + 1.6), -612.56], look: [yi.at[0], r2(Y + 1.54), yi.at[1]], lensMm: 85, focusM: 1.46, fStop: 2.8, ease: 'linear' }] },
          actors: { yiannis: Yi({ look: [{ t: 0, at: board, blend: 0 }, { t: 1.2, at: { actor: 'nick' }, blend: 0.6 }], expr: [{ t: 1.2, name: 'sad', w: 0.35, blend: 0.6 }] }), nick: N(), eleni: E() } },
        s3: { cross: true, camera: { free: true, keys: fixCam([-462.95, r2(Y + 1.6), -613.4], [nick.at[0], r2(Y + 1.6), nick.at[1]], 75, 5.2, [0.02, 0, 0.08]) /* in front of the coat rail, not under it */ }, actors: { yiannis: Yi(), nick: N({ look: [{ t: 0, at: { actor: 'yiannis' }, blend: 0 }, { t: 1.2, at: [-463.56, r2(Y + 1.2), -613.6], blend: 0.8 }], expr: [{ t: 0, name: 'sad', w: 0.3, blend: 0 }, { t: 0, name: 'brow_furrow', w: 0.35, blend: 0 }] }), eleni: E() } },
        s4: { cross: true, film: { fadeOut: 1.4 }, camera: { toGameplay: true /* under the fade */, keys: [{ t: 0, pos: [-463.35, r2(Y + 1.5), -612.95], look: [eleni.at[0], r2(Y + 1.45), eleni.at[1]], lensMm: 50, focusM: 2.4, fStop: 2.8 }, { t: 5, pos: [-463.2, r2(Y + 1.5), -612.8], look: [eleni.at[0], r2(Y + 1.47), eleni.at[1]], lensMm: 50, focusM: 2.2, fStop: 2.8, ease: 'linear' }] },
          actors: { yiannis: Yi(), nick: { ...N(), keys: [{ t: 0, x: -464.1, z: -612.4, y: Y, heading: r2(facing([-464.1, -612.4], eleni.at)) }], look: [{ t: 0, at: { actor: 'eleni' }, blend: 0 }] }, eleni: E() } },
      },
    };
  },
  m02_shipmate: () => {
    const Y = 46.2;
    // (probed: room 1112 x -273.96..-271.08, z -679.42..-675.62; its passage x -273.53..-272.52 runs to the corridor door at z -686.15)
    const door: Mark = { at: [-273.0, -681.8], y: Y, second: true }, hollis: Mark = { at: [-271.94, -676.92], y: r2(Y + 0.03) } /* the edge of his bed (interiors' hollis_bed) */, windowM: Mark = { at: [-272.7, -676.05], y: Y, second: true }; // half a metre in from the window wall (at -675.5 he stood in it)
    const teddy: Mark = { at: [-272.5, -679.4], y: Y, second: true };
    // Room 1112 is 3 m wide (x -274..-271) and 6 m deep (door z -681, window -675): the solver's side angles put the lens
    // through the walls, so the coverage is hand-placed down the long axis (RDR2 shoots its boarding-house rooms the same way)
    const fix = (pos: V3, look: V3, lens: number, dur: number, drift: V3 = [0, 0, 0]) => [
      { t: 0, pos, look, lensMm: lens, focusM: r2(Math.hypot(pos[0] - look[0], pos[2] - look[2])), fStop: 2.8 },
      { t: dur, pos: [r2(pos[0] + drift[0]), r2(pos[1] + drift[1]), r2(pos[2] + drift[2])] as V3, look, lensMm: lens, focusM: r2(Math.hypot(pos[0] - look[0], pos[2] - look[2])), fStop: 2.8, ease: 'linear' }];
    // Teddy at the window is behind Hollis on the bed: he talks to the room, toward the door end where the closes are; the
    // look lifts his face (the seated talking clip drops the head ~32°, characters 2026-12-02)
    const hHead: V3 = [hollis.at[0], r2(Y + 1.1), hollis.at[1]] /* seated eyes ≈ 0.64 × stature (characters) */, wHead: V3 = [windowM.at[0], r2(Y + 1.62), windowM.at[1]];
    const H = (extra: Record<string, unknown> = {}) => actor(hollis, { at: [-274, -677.4] }, 'Sitting_Idle_Loop', 'teddy', extra); // (the seated talking clip hides his face behind his hands)
    const Tm = (m: Mark, toward: Mark, extra: Record<string, unknown> = {}) => actor(m, toward, 'idle_relaxed', 'hollis', extra);
    const mover = (at: XZ, chair: XZ, side: number) => actor({ at, y: Y }, { at: chair }, 'idle_relaxed', null, { look: [{ t: 0, at: [chair[0], r2(Y + 0.6), chair[1]], blend: 0 }], ik: [{ t: 0, chain: 'hand_r', at: [r2(chair[0] - side), r2(Y + 0.72), r2(chair[1] - side)], blend: 0 }, { t: 0, chain: 'hand_l', at: [r2(chair[0] - side), r2(Y + 0.72), r2(chair[1] + side)], blend: 0 }], lips: 'off' });
    // at his postcards, 0.6 m off the wall
    const wall: Mark = { at: [-273.35, -677.75], y: Y }, wEye: V3 = [wall.at[0], r2(Y + 1.56), wall.at[1]];
    const W = (extra: Record<string, unknown> = {}) => actor(wall, { at: [-274, -678.05] }, 'idle_relaxed', null, extra), Wt = (extra: Record<string, unknown> = {}) => actor(wall, windowM, 'idle_relaxed', 'teddy', { ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0 }], ...extra });
    return {
      interior: 'interior.corwin_lobby', anchor: { x: hollis.at[0], z: hollis.at[1] },
      props: [{ kind: 'prop:postcards', at: { x: -273.955, y: r2(Y + 1.5), z: -678.25 }, heading: r2(Math.PI / 2) }],
      cast: { hollis: { cast: 'char.walter_hollis', height: 1.72, after: 'ambient' }, teddy: { cast: 'char.teddy_arce', height: 1.78 }, mover1: { cast: 'npc.prentiss_mover', height: 1.85 }, mover2: { cast: 'npc.prentiss_mover', height: 1.8 } },
      shots: {
        // from the doorway: bed, the seaman's chest, postcards round the mirror; Hollis with the radio on his knee
        s1: { camera: { free: true, fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [-272.75, r2(Y + 1.55), -679.3] /* in the room, past the passage's corner */, look: [hollis.at[0], r2(Y + 1.0), hollis.at[1]], lensMm: 24, focusM: 3.5, fStop: 4 }, { t: 4, pos: [-272.75, r2(Y + 1.55), -679.2], look: [hollis.at[0], r2(Y + 1.0), r2(hollis.at[1] - 0.2)], lensMm: 24, focusM: 3.5, fStop: 4, ease: 'linear' }] },
          actors: { hollis: H(), teddy: Tm(door, hollis) }, cards: [{ t: 1, text: 'Later that evening · The eleventh floor', style: 'lower', seconds: 2.4 }] },
        s2: { camera: { keys: fix([-273.35, r2(Y + 1.32), -680.2], hHead, 35, 3.6, [0.05, 0, 0.12]) }, actors: { hollis: H({ expr: [{ t: 0, name: 'smile', w: 0.9, blend: 0 }] }), teddy: Tm(teddy, hollis) } },
        // Teddy at the window, trying the sash; Hollis watching
        // Teddy crosses to the window: the line turns with him, so the cut over it is motivated (his move is the neutral)
        s3: { cross: true, camera: { keys: fix([-271.55, r2(Y + 1.5), -678.9], [windowM.at[0], r2(Y + 1.4), windowM.at[1]], 32, 6, [0, 0, 0.25]) },
          actors: { hollis: H({ look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }] }), teddy: Tm(windowM, { at: [-271.5, -675.85] }, { ik: [{ t: 0.3, chain: 'hand_r', at: [-272.45, r2(Y + 1.25), -675.2], blend: 0.3 }, // side on to the sash, one hand on it, his face to the old man
            // IK lanes run across the scene: let go of the sash before the cut, or the hand stays reaching for it
            { t: 5.4, chain: 'hand_r', at: null, blend: 0.5 }] }) } },
        // the postcards on the wall by his bed (oversight: no mirror): along the wall past them to Hollis, one hand on a card, the
        // face three-quarter to us. He stays on his feet from here; the closes are at the wall
        s4: { film: { face: { ev: -0.6 } }, camera: { keys: fix([-272.62, r2(Y + 1.56), -680.8], [-273.62, r2(Y + 1.5), -678.0], 74, 2.5, [0, 0, 0.12]) }, actors: { hollis: W({ look: [{ t: 0, at: [-273.96, r2(Y + 1.52), -678.4], blend: 0 }], ik: [{ t: 0, chain: 'hand_r', at: [-273.9, r2(Y + 1.44), -678.02], blend: 0 }] }), teddy: Tm(windowM, wall) } },
        // (he has crossed to the wall and turned: a new line between them)
        s5: { cross: true, film: { face: { ev: -0.5 } }, camera: { keys: fix([-272.72, r2(Y + 1.56), -676.45], wEye, 75, 3, [-0.03, 0, -0.07]) }, actors: { hollis: Wt({ expr: [{ t: 0, name: 'sad', w: 0.35, blend: 0.4 }] }), teddy: Tm(windowM, wall) } },
        s6: { camera: { keys: fix([-272.4, r2(Y + 1.6), -677.5], wHead, 75, 3) }, actors: { hollis: Wt(), teddy: Tm(windowM, wall, { expr: [{ t: 0, name: 'brow_furrow', w: 0.25, blend: 0 }] }) } },
        s7: { film: { face: { ev: -0.5 } }, camera: { keys: fix([-272.3, r2(Y + 1.5), -676.4], wEye, 50, 4.9) }, actors: { hollis: Wt({ look: [{ t: 0, at: [-272.7, r2(Y + 1.75), -675.6], blend: 0.3 }], expr: [{ t: 0, name: 'jaw_clench', w: 0.3, blend: 0 }] }), teddy: Tm(windowM, wall) } },
        // from the window down the room and its passage: Hollis left by his radio, Teddy going out on the right, and through the
        // open door the two movers at his armchair in the corridor. Hollis sees them past Teddy (l8); the door stays open: the
        // fight is out there
        s8: { cross: true, film: { face: { ev: -0.5 } }, cues: [{ t: 0.1, cue: 'door.open', data: { id: 'interior.corwin_lobby:room1112' } }, { t: 6, cue: 'door.open', data: { id: 'interior.corwin_lobby:room1112' } }],
          camera: { toGameplay: true, keys: [{ t: 0, pos: [-272.7, r2(Y + 1.62), -675.98], look: [-273.17, r2(Y + 1.42), -678.9], lensMm: 31, focusM: 2.5, fStop: 5.6 }, { t: 7.8, pos: [-272.72, r2(Y + 1.6), -676.2], look: [-273.17, r2(Y + 1.42), -678.9], lensMm: 31, focusM: 3, fStop: 5.6, ease: 'linear' }] },
          actors: { hollis: actor({ at: [-273.45, -677.6], y: Y }, { at: [-272.6, -679.4] }, 'idle_relaxed', 'teddy', { look: [{ t: 0, at: { actor: 'teddy' }, blend: 0 }, { t: 4, at: [-272.8, r2(Y + 1.3), -686.6], blend: 0.5 }], ik: [{ t: 0, chain: 'hand_r', at: null, blend: 0 }] }),
            teddy: { keys: [{ t: 0, x: -272.45, y: Y, z: -678.55, heading: r2(facing([-272.45, -678.55], [-273.3, -677.3])) }, { t: 4.2, x: -272.45, y: Y, z: -678.55, heading: r2(facing([-272.45, -678.55], [-273.3, -677.3])) }, { t: 4.8, x: -272.45, y: Y, z: -678.7, heading: 0 }, { t: 5.6, x: -272.5, y: Y, z: -679.2, heading: 0 }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }, { t: 4.3, clip: 'Walk_Loop', blend: 0.3, loop: true }, { t: 5.5, clip: 'idle_relaxed', blend: 0.3, loop: true }], look: [{ t: 0, at: { actor: 'hollis' }, blend: 0 }, { t: 6.2, at: [-272.8, r2(Y + 1.3), -686.6], blend: 0.5 }], lips: 'auto' },
            mover1: mover([-272.72, -686.62], [-272.01, -686.62], 0.3), mover2: mover([-271.32, -686.62], [-272.01, -686.62], -0.3) } },
      },
    };
  },

  /** M3 "The rules": the Penn Station cab line, west side of 7th Ave at W 32nd; 7th runs downtown, cabs face south. */
  m03_the_rules: () => {
    // the open corner at W 33rd: 24 m uptown of the old marks, where the sidewalk is 3 m wide and half of this was in the wall
    const kerb: XZ = [-616, -720], south: XZ = [0, 1], east: XZ = [1, 0];
    const delroy: Mark = { at: kerb }, teddy: Mark = { at: add(kerb, east, -1.35), second: true };
    void south;
    const S = 1 as const, g = groundY(delroy);
    const mid: XZ = [(delroy.at[0] + teddy.at[0]) / 2, (delroy.at[1] + teddy.at[1]) / 2];
    // the insert: Delroy's hand tapping out the routes in the air, 0.45 m off his shoulder line toward Teddy (mid-way was past reach)
    const hands: V3 = [r2(delroy.at[0] - 0.45), r2(g + 1.08), r2(delroy.at[1] + 0.12)];
const drop: V3 = [r2(kerb[0] - 0.51), r2(g + 1.1), r2(mid[1] + 0.1)]; // s7: the hand-off point
    const near: Mark = { at: add(kerb, east, -1.1), second: true }; // Teddy steps in for the insert: from 1.35 m the wrists stopped 0.44 m apart
    const d = (extra: Record<string, unknown> = {}) => actor(delroy, teddy, 'Idle_Talking_Loop', 'teddy', extra);
    const t = (extra: Record<string, unknown> = {}) => actor(teddy, delroy, 'idle_relaxed', 'delroy', extra);
    return {
      anchor: { x: kerb[0], z: kerb[1] },
      // the cab line along the 7th Ave kerb, noses uptown (script s1: a row of yellow cabs; there were none), Delroy's at his
      // mark (he leans on its roof, Teddy gets into it in s8)
      props: [-726.5, -720.5, -714.5, -708.5, -702.5].map((z) => ({ kind: 'taxi', at: { x: r2(kerb[0] + 1.8), z }, heading: 0 })),
      cast: { delroy: { cast: 'char.delroy_tate', height: 1.83, after: 'ambient' }, teddy: { cast: 'char.teddy_arce', height: 1.78 } },
      shots: {
        // in from play; a slow track up the sidewalk along the cab line toward Delroy, arms folded on his roof
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] },
          // from over the cab roofs near the kerb, angled across the line: at eye height by the wall half the frame was shuttered
          // wall. The look point stays above roof height (1.5 m), or the unblock's ray hits a cab and pulls the lens into it
          { t: 1.2, pos: [-617.3, r2(g + 2.4), -698], look: [-613.2, r2(g + 1.9), -714], lensMm: 28, focusM: 22, fStop: 5.6 },
          { t: 5, pos: [-617.3, r2(g + 2.3), -704.5], look: [-613.6, r2(g + 1.85), -719], lensMm: 28, focusM: 16, fStop: 5.6, ease: 'out' }] },
          actors: { delroy: actor(delroy, teddy, 'Idle_FoldArms_Loop', null), teddy: { keys: [{ t: 0, x: r2(teddy.at[0] - 0.3), z: r2(teddy.at[1] + 7), heading: Math.PI }, { t: 4.6, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, delroy.at)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 4.4, clip: 'idle_relaxed', blend: 0.4, loop: true }] } },
          cards: [{ t: 1.3, text: 'Penn Station · 7th Ave', style: 'lower', seconds: 2.8 }] },
        s2: { camera: { keys: shot('medium', delroy, teddy, S, 50, 5.2) }, actors: { delroy: d({ expr: [{ t: 0, name: 'smile', w: 0.7, blend: 0 }] }), teddy: t() } },
        s3: { camera: { keys: shot('close', teddy, delroy, S, 85, 3) }, actors: { delroy: d(), teddy: t({ expr: [{ t: 0, name: 'smirk', w: 0.2, blend: 0 }] }) } },
        // the keys dangling between them, Delroy not letting go
        s4: { camera: { keys: shot('medium', { at: mid }, teddy, S, 40, 5.8, { cover: 1.9, height: 1.45 }) },
          actors: { delroy: d({ props: [{ t: 0, prop: 'key_on_string', attach: 'hand_r' }], ik: [{ t: 0, chain: 'hand_r', at: hands, blend: 0.3 }] }), teddy: t() } },
        // the rules, one finger each: a medium that pans a touch with his hand
        s5: { camera: { keys: shot('medium', delroy, teddy, S, 40, 10, { drift: 0.25 }) }, actors: { delroy: d({ expr: [{ t: 0, name: 'brow_raise', w: 0.35, blend: 0 }] }), teddy: t() } },
        s6: { camera: { keys: shot('close', delroy, teddy, S, 85, 4.9) }, actors: { delroy: d({ expr: [{ t: 0, name: 'brow_furrow', w: 0.4, blend: 0.3 }] }), teddy: t() } },
        // insert: the keys drop into Teddy's palm, both hands at a point between them both can reach (Teddy stands 1.35 m off:
        // his hand stopped short of Delroy's, measured with cineShots --diag joints), 1.6 m back so the 85 mm frame holds
        // both hands rather than 11 cm of pavement
        s7: { durationSec: 2, camera: { keys: [{ t: 0, pos: [r2(drop[0] + 0.1), r2(drop[1] + 0.12), r2(drop[2] + 2.0)], look: [drop[0], r2(drop[1] + 0.05), drop[2]], lensMm: 85, focusM: 2, fStop: 2.8 }, { t: 2, pos: [r2(drop[0] + 0.1), r2(drop[1] + 0.11), r2(drop[2] + 1.95)], look: [drop[0], r2(drop[1] + 0.03), drop[2]], lensMm: 85, focusM: 1.95, fStop: 2.8, ease: 'linear' }] },
          // targets are wrists, set past the meeting point: the arms land 0.1-0.15 m short of them (cineShots --diag joints)
          actors: { delroy: d({ props: [{ t: 0, prop: 'key_on_string', attach: 'hand_r' }, { t: 1.4, prop: 'key_on_string', attach: null }], ik: [{ t: 0, chain: 'hand_r', at: [drop[0], r2(drop[1] - 0.05), drop[2]], blend: 0 }, { t: 2.1, chain: 'hand_r', at: null, blend: 0.3 }] }),
            teddy: actor(near, delroy, 'idle_relaxed', 'delroy', { props: [{ t: 1.4, prop: 'key_on_string', attach: 'hand_r' }], ik: [{ t: 0, chain: 'hand_r', at: [drop[0], r2(drop[1] + 0.07), drop[2]], blend: 0 }, { t: 2.1, chain: 'hand_r', at: null, blend: 0.3 }], look: [{ t: 0, at: drop, blend: 0 }] }) } },
        // Delroy walks off toward Eighth (west, down 32nd); Teddy to the driver's door; hands back to play
        s8: { camera: { toGameplay: true, keys: [{ t: 0, pos: [-621.5, r2(g + 1.65), -712], look: [r2(kerb[0] - 2), r2(g + 1.3), r2(kerb[1] - 3)], lensMm: 28, focusM: 9, fStop: 4 }, { t: 4, pos: [-621.5, r2(g + 1.65), -712], look: [r2(kerb[0] - 2), r2(g + 1.3), r2(kerb[1] - 3)], lensMm: 28, focusM: 9, fStop: 4 }] },
          actors: { delroy: { keys: [{ t: 0, x: kerb[0], z: kerb[1], heading: r2(facing(kerb, [kerb[0], kerb[1] - 10])) }, { t: 2.6, x: r2(kerb[0] - 1.6), z: r2(kerb[1] - 3), heading: r2(facing(kerb, [kerb[0] - 10, kerb[1] - 12])) }, { t: 4, x: r2(kerb[0] - 2.9), z: r2(kerb[1] - 4.4), heading: r2(facing(kerb, [kerb[0] - 10, kerb[1] - 12])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }] },
            teddy: { keys: [{ t: 0, x: teddy.at[0], z: teddy.at[1], heading: r2(facing(teddy.at, kerb)) }, { t: 2.2, x: r2(kerb[0] + 0.2), z: r2(kerb[1] + 1.2), heading: r2(facing(teddy.at, kerb)) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 2.2, clip: 'car_enter_l', blend: 0.25, loop: false }] } } },
      },
    };
  },
  /**
   * cut.side_screening: midnight in the Velvet Moon (interiors' velvetMoon.ts; local→world here is x' = -726.02 - x,
   * y' = 3.4 + y, z' = -1565.77 - z, the screen toward world -z). Row F of the centre bank, left aisle: the empty aisle
   * seat, Mrs. Cho one in, the lead beside her (interiors' screening_lead slot is the aisle seat itself, so the lead
   * sits one further in). The film-within-the-film shots stay inside the interior's 48 m stream radius: the aerial and
   * the walk are W 42nd St out front (the Velvet Moon on screen is the house we're sitting in), the diner counter is the
   * lobby concession. Swap to interiors.screen().setSource once that hook is merged.
   */
  side_screening: () => {
    const RY = 2.76, BY = 2.87;   // row F floor; the row behind
    const aisleSeat: XZ = [-730.49, -1580.47], cho: Mark = { at: [-731.03, -1580.47], y: RY }, lead: Mark = { at: [-731.57, -1580.47], y: RY, second: true };
    const behind: Mark = { at: [-731.57, -1579.55], y: BY };
    const screen: V3 = [-734.27, 6.73, -1594.01];
    const toScreen = (m: Mark) => r2(facing(m.at, [m.at[0], screen[2]]));
    const seated = (m: Mark, extra: Record<string, unknown> = {}) => ({ keys: [{ t: 0, x: m.at[0], y: m.y, z: m.at[1], heading: toScreen(m) }], clips: [{ t: 0, clip: 'Sitting_Idle_Loop', loop: true }], look: [{ t: 0, at: screen, blend: 0 }], lips: 'auto', ...extra });
    const louPort = { keys: [{ t: 0, x: -728.84, y: 9.4, z: -1575.95, heading: r2(facing([-728.84, -1575.95], [-728.84, -1590])) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }], look: [{ t: 0, at: [cho.at[0], RY + 1.1, cho.at[1]], blend: 0 }], lips: 'auto' };
    const louAway = { keys: [{ t: 0, x: -729.82, y: 9.4, z: -1574.4, heading: 0 }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }] };
    const offstage = (x: number, z: number) => ({ keys: [{ t: 0, x, y: 9.4, z, heading: 0 }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }] });
    const film = { grain: 1.3, weave: 1, vignette: 1.5 };
    const house = { cho: seated(cho), lead: seated(lead), lou: louPort, harold: offstage(-726.6, -1574.0), mulvaney: offstage(-726.9, -1574.0) };
    const y42 = r2(heightAt(-731, -1558) + SIDEWALK);
    const harold: XZ = [-735.54, -1569.48], mul: XZ = [-734.22, -1569.48];
    type Held = Record<string, unknown> & { actors?: Record<string, Record<string, unknown> & { keys: (Record<string, unknown> & { t: number })[] }> };
    const shots: Record<string, Held> = {
        // the house from the back aisle: the two heads in row F, the empty seat, the beam over them from the booth port
        s1: { camera: { keys: fixCam([-733.2, 5.3, -1574.9], [-732.2, 4.1, -1587.5], 24, 6, [0, -0.05, -1.0]) }, actors: house },
        // Mrs. Cho in profile from the aisle, her hand on the empty seat's armrest
        s2: { camera: { keys: fixCam([-729.35, 4.02, -1580.62], [cho.at[0], 3.84, cho.at[1]], 50, 5.5) },
          actors: { ...house, cho: seated(cho, { ik: [{ t: 0, chain: 'hand_r', at: [-730.72, RY + 0.68, -1580.55], blend: 0 }, { t: 5.4, chain: 'hand_r', at: null, blend: 0.05 }] }), lou: louAway } },
        // solo: Lou down the aisle with the coffees, into the row behind; one cup over the seat back
        s2b: { cross: true, camera: { keys: fixCam([lead.at[0], 4.0, -1582.6], [r2(lead.at[0] + 0.3), 4.12, -1580.0], 32, 4) },
          actors: { ...house, cho: offstage(-726.3, -1574.0), lou: { keys: [{ t: 0, x: -729.6, y: 3.08, z: -1577.6, heading: r2(facing([-729.6, -1577.6], [-729.6, -1590])) }, { t: 1.4, x: -729.6, y: BY, z: behind.at[1], heading: r2(facing([-729.6, behind.at[1]], behind.at)) }, { t: 2.9, x: behind.at[0], y: BY, z: behind.at[1], heading: toScreen(behind) }],
            clips: [{ t: 0, clip: 'Walk_Loop', loop: true }, { t: 2.8, clip: 'Sitting_Idle_Loop', blend: 0.4, loop: true }], ik: [{ t: 3.2, chain: 'hand_r', at: [lead.at[0], RY + 1.05, -1580.05], blend: 0.4 }, { t: 3.9, chain: 'hand_r', at: null, blend: 0.05 }], look: [{ t: 2.9, at: { actor: 'lead' }, blend: 0.4 }] } } },
        // the booth: Lou's hands at projector A's gate
        s3: { dialogueTiming: { 'dlg.side_screening#l3': { t: 0.2, seconds: 4.4 } }, camera: { keys: fixCam([-729.55, 11.2, -1576.05], [-728.84, 10.65, -1575.25], 85, 5) },
          actors: { ...house, lou: { keys: [{ t: 0, x: -728.84, y: 9.4, z: -1574.6, heading: r2(facing([-728.84, -1574.6], [-728.84, -1580])) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }], ik: [{ t: 0, chain: 'hand_r', at: [-728.7, 10.66, -1575.22], blend: 0 }, { t: 0, chain: 'hand_l', at: [-728.98, 10.66, -1575.22], blend: 0 }, { t: 4.9, chain: 'hand_r', at: null, blend: 0.05 }, { t: 4.9, chain: 'hand_l', at: null, blend: 0.05 }], look: [{ t: 0, at: [-728.84, 10.66, -1575.25], blend: 0 }] } } },
        // [FILM] the main titles: high over 42nd St, looking west to the river
        s4: { screen: true, film: { ...film, grade: 'dusk', exposureEV: -0.2 }, camera: { keys: fixCam([-728, 46, -1556], [-1050, 8, -1552], 28, 7, [-6, -2, 0]) }, actors: house },
        // [FILM] W 42nd St at dusk: Mulvaney walks west under the Velvet Moon's own marquee
        s5: { screen: true, film: { ...film, grade: 'dusk', exposureEV: 0.9 }, camera: { keys: [{ t: 0, pos: [-715.0, r2(y42 + 1.7), -1554.5], look: [-719.5, r2(y42 + 2.6), -1563.6], lensMm: 35, focusM: 10, fStop: 4 }, { t: 6, pos: [-722.0, r2(y42 + 1.7), -1554.5], look: [-726.5, r2(y42 + 2.6), -1563.6], lensMm: 35, focusM: 10, fStop: 4, ease: 'linear' }] },
          actors: { ...house, mulvaney: { keys: [{ t: 0, x: -718.5, z: -1563.3, heading: r2(facing([-718.5, -1563.3], [-740, -1563.3])) }, { t: 6, x: -727.5, z: -1563.3, heading: r2(facing([-718.5, -1563.3], [-740, -1563.3])) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }] } } },
        // [FILM] the diner counter (the lobby concession): Mulvaney's photograph, Harold behind the counter; on his last line he looks into the lens
        s6: { screen: true, film: { ...film, grade: 'day', exposureEV: 0.1 }, camera: { keys: fixCam([-734.88, 4.98, -1567.25], [-734.88, 4.86, -1569.48], 40, 9) },
          actors: { ...house, harold: { keys: [{ t: 0, x: harold[0], y: 3.4, z: harold[1], heading: r2(facing(harold, mul)) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }], look: [{ t: 0, at: { actor: 'mulvaney' }, blend: 0 }, { t: 7.6, at: [-734.88, 4.98, -1567.25], blend: 0.15 }, { t: 8.2, at: { actor: 'mulvaney' }, blend: 0.3 }], lips: 'auto' },
            mulvaney: { keys: [{ t: 0, x: mul[0], y: 3.4, z: mul[1], heading: r2(facing(mul, harold)) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }], ik: [{ t: 0.4, chain: 'hand_r', at: [-734.7, 4.55, -1569.48], blend: 0.4 }, { t: 3.0, chain: 'hand_r', at: null, blend: 0.4 }], look: [{ t: 0, at: { actor: 'harold' }, blend: 0 }], lips: 'auto' } } },
        // Mrs. Cho in the screen's flicker, mouthing the line
        /* l8 over Harold's l7, a whisper a beat behind him (narrative): the cut to her face lands on it */
        s7: { cross: true, dialogueTiming: { 'dlg.side_screening#l8': { overlap: 0.4 } }, camera: { keys: fixCam([cho.at[0], 3.97, -1581.92], [cho.at[0], 3.9, cho.at[1]], 85, 3) }, actors: { ...house, cho: seated(cho, { look: [{ t: 0, at: screen, blend: 0 }] }) } },
        // [FILM] the end: Mulvaney alone in the night street, the camera cranes up and away
        s8: { screen: true, film: { ...film, grade: 'night', exposureEV: -0.5 }, camera: { keys: [{ t: 0, pos: [-727.5, r2(y42 + 1.7), -1556.0], look: [-742.0, r2(y42 + 1.4), -1556.4], lensMm: 28, focusM: 14, fStop: 4 }, { t: 6, pos: [-727.0, r2(y42 + 9.5), -1555.0], look: [-742.0, r2(y42 + 0.6), -1556.4], lensMm: 28, focusM: 17, fStop: 4, ease: 'inOut' }] },
          actors: { ...house, mulvaney: { keys: [{ t: 0, x: -742.0, z: -1556.4, heading: r2(facing([-742, -1556.4], [-800, -1556.4])) }], clips: [{ t: 0, clip: 'idle_relaxed', loop: true }] } } },
        // house lights up: the two of them and the empty aisle seat, from the row in front
        s9: { houseLights: true, camera: { keys: fixCam([-731.22, 4.18, -1582.0], [-731.22, 3.88, -1580.47], 40, 10, [0, 0, -0.08]) },
          actors: { ...house, cho: seated(cho, { look: [{ t: 0, at: screen, blend: 0 }, { t: 6.5, at: { actor: 'lead' }, blend: 0.6 }] }), lou: louPort } },
        s9b: { houseLights: true, camera: { keys: fixCam([-730.25, 4.12, -1582.5], [-731.5, 3.95, -1580.0], 40, 9) },
          actors: { ...house, cho: offstage(-726.3, -1574.0), lou: { ...seated(behind), look: [{ t: 0, at: screen, blend: 0 }] } } },
        // the empty house from upstage, past the ghost light: one seat on the aisle, empty
        s10: { projector: false, houseLights: false, camera: { toGameplay: true, keys: [...fixCam([-731.2, 5.2, -1593.3], [aisleSeat[0], 3.5, aisleSeat[1]], 24, 3.2), { t: 4, pos: [0, 0, 0], look: [0, 0, 0] }] },
          actors: { cho: offstage(-726.3, -1574.0), lead: offstage(-726.6, -1574.4), lou: louAway, harold: offstage(-726.6, -1574.0), mulvaney: offstage(-726.9, -1574.0) } },
    };
    // actor keys run in absolute time across cuts: hold every actor on its last mark to the end of the shot, or it slides
    // toward its next shot's mark for the whole of this one
    const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/cutscenes/side_screening.json'), 'utf8')) as { shots: { id: string; durationSec: number }[] };
    for (const [sid, sh0] of Object.entries(shots)) {
      const sh = shots[sid] = JSON.parse(JSON.stringify(sh0)) as typeof sh0;   /* the house blocking is shared between shots */
      const dur = script.shots.find((q) => q.id === sid)?.durationSec; if (!dur) continue;
      for (const a of Object.values(sh.actors ?? {})) { const last = a.keys[a.keys.length - 1]; if (last.t < dur - 0.05) a.keys = [...a.keys, { ...last, t: r2(dur - 0.02) }]; }
    }
    return {
      film: { grade: 'night', exposureEV: -0.3, bloom: 1.2, vignette: 1.4 }, interior: 'interior.velvet_moon_lobby',
      /* the splice in Lou's hands and the reel over the gate (s3); the 1949 picture's hard key on the counter (s6) */
      props: [{ kind: 'prop:film_strip', at: { x: -728.84, y: 10.36, z: -1575.2 }, heading: 0 }, { kind: 'prop:film_reel', at: { x: -728.84, y: 11.12, z: -1575.34 }, heading: 0 },
        { kind: 'prop:ghost_light', state: '7', at: { x: -732.7, y: 2.7, z: -1590.5 }, shots: ['s10'] },
        { kind: 'light:key', state: '45', at: { x: -733.5, y: 6.35, z: -1567.9 }, heading: r2(facing([-733.5, -1567.9], [-734.88, -1569.48])) }], anchor: { x: cho.at[0], z: cho.at[1] },
      cast: { cho: { cast: 'char.albertine_cho', height: 1.6 }, lead: { cast: 'char.teddy_arce', height: 1.8 }, lou: { cast: 'char.lou_ferraro', height: 1.72 }, harold: { cast: 'char.harold_cho', height: 1.7 }, mulvaney: { cast: 'char.pier17_detective', height: 1.82 } },
      shots,
    };
  },
};

const id = process.argv[2];
if (!id || !SCENES[id]) { console.error(`usage: cineBlock.ts <${Object.keys(SCENES).join('|')}>`); process.exit(2); }
/**
 * Rooms that interiors moved whole after the scene was blocked: the blocking keeps the old numbers and the finished layout is
 * turned with the room. `from` a point of the old room, `to` the same point now, `turn` the room's turn (x' = c x - s z).
 */
/** One face a scene may be taken from further off, on 85; every other close is the same size from 1.3 times nearer, on 65: the
 *  distance you stand at when you talk to someone (docs/refs/cinematics.md, section 2). */
const LONG: Record<string, string> = { m01_offer: 's3', m02_shipmate: 's5', m06_payout_table: 's3', m22_the_address: 's3', m25_the_car: 's5', m30_lobby_chair: 's5' };
type LensKey = { pos: V3; look: V3; lensMm?: number; focusM?: number };
function nearer(k: LensKey) { if ((k.lensMm ?? 0) < 80) return; const f = 65 / k.lensMm!; k.pos = k.pos.map((v, i) => r2(k.look[i] + (v - k.look[i]) * f)) as V3; k.lensMm = 65; if (k.focusM) k.focusM = r2(k.focusM * f); }
/** Who holds the other's eye without a break (src/cinematics/gaze.ts): a man leaning on somebody. Everyone else looks away now and then. */
const STARES: Record<string, string[]> = { m01_opening: ['mayhew'], m01_offer: ['mayhew'], m07_yes: ['mayhew'] };
const MOVED: Record<string, { from: V3; to: V3; turn: number }> = {
  m07_yes: { from: [-856.45, 0, -648.0], to: [-856.39, 0.02, -648.17], turn: 0 }, // the Shamrock Rail's new bar: his stool is the slot carl_mayhew
  m31_the_vote: { from: [-842.55, 0, -1135.05], to: [-708.75, 1.88, -1165.04], turn: Math.PI }, // the beauty shop, to 221 W 37th (north side)
};
function moveScene<T>(o: T, m: { from: V3; to: V3; turn: number }): T {
  const c = Math.cos(m.turn), s = Math.sin(m.turn), P = (x: number, z: number): XZ => [r2(m.to[0] + (x - m.from[0]) * c - (z - m.from[2]) * s), r2(m.to[2] + (x - m.from[0]) * s + (z - m.from[2]) * c)], dy = m.to[1] - m.from[1];
  const walk = (v: unknown, key: string): unknown => {
    if (Array.isArray(v)) {
      if (['pos', 'look', 'at'].includes(key) && v.length === 3 && v.every((q) => typeof q === 'number')) { if (!v[0] && !v[1] && !v[2]) return v; const [x, z] = P(v[0], v[2]); return [x, r2(v[1] + dy), z]; }
      return v.map((q) => walk(q, ''));
    }
    if (v && typeof v === 'object') {
      const q = Object.fromEntries(Object.entries(v).map(([k, w]) => [k, walk(w, k)])) as Record<string, number>;
      if (typeof q.x === 'number' && typeof q.z === 'number') { [q.x, q.z] = P(q.x, q.z); if (typeof q.y === 'number') q.y = r2(q.y + dy); }
      if (typeof q.heading === 'number') q.heading = r2(Math.atan2(Math.sin(q.heading - m.turn), Math.cos(q.heading - m.turn)));
      return q;
    }
    return v;
  };
  return walk(o, '') as T;
}
const body = MOVED[id] ? moveScene(SCENES[id](), MOVED[id]) : SCENES[id]();
{ // every walk faces its path and turns at its mark (walks.ts)
  const script = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/cutscenes', `${id}.json`), 'utf8')) as { shots: { id: string; type?: string; durationSec?: number }[] };
  for (const [sid, sh] of Object.entries((body as { shots: Record<string, { durationSec?: number; actors?: Record<string, { keys?: Key[] }> }> }).shots)) {
    const dur = sh.durationSec ?? script.shots.find((q) => q.id === sid)?.durationSec ?? 5;
    for (const a of Object.values(sh.actors ?? {})) if (a.keys) a.keys = faceThePath(a.keys, dur);
    if (sid !== LONG[id] && !/insert/.test(script.shots.find((q) => q.id === sid)?.type ?? '')) for (const k of (sh as { camera?: { keys?: LensKey[] } }).camera?.keys ?? []) nearer(k);
    for (const who of STARES[id] ?? []) { const a = sh.actors?.[who] as { stare?: boolean } | undefined; if (a) a.stare = true; }
  }
  // a hand let go of at the cut, unless the next shot keys it itself; held on for a touch the wide still shows
  type IK = { t: number; chain: string; at: unknown; blend?: number };
  const shots = (body as { shots: Record<string, { actors?: Record<string, { ik?: IK[] }> }> }).shots, held = new Map<string, unknown>(), KEEP = ['m30_lobby_chair:odessa'];
  for (const { id: sid } of script.shots) for (const [who, a] of Object.entries(shots[sid]?.actors ?? {})) for (const chain of ['hand_l', 'hand_r']) {
    const k = `${who}.${chain}`, mine = (a.ik ?? []).filter((q) => q.chain === chain).sort((x, y) => x.t - y.t);
    if (held.has(k) && !mine.length) { const at = KEEP.includes(`${id}:${who}`) ? held.get(k) : null; a.ik = [{ t: 0, chain, at, blend: 0 }, ...(a.ik ?? [])]; if (!at) held.delete(k); }
    const last = mine[mine.length - 1]; if (last) { if (last.at) held.set(k, last.at); else held.delete(k); }
  }
}
const out = { id: `cut.${id}`, format: 't74-cutscene-layout', version: 1, _about: `Layout layer for content/cutscenes/${id}.json (narrative's script), blocked by tools/ui/cineBlock.ts with the camera grammar (docs/CINE_LANGUAGE.md); finish in the ?cine= tool.`, ...body };
const file = path.join(ROOT, 'content/cutscenes/layout', `${id}.layout.json`);
fs.writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
console.log(`wrote ${path.relative(ROOT, file)}`);
if (id !== 'm01_opening') { process.argv = [process.argv[0], 'subjects.ts', id]; await import('./subjects'); } // whom each shot is of, from the script
