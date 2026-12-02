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

function actor(m: Mark, toward: Mark, clip: string, lookAt: string | null, more: Record<string, unknown> = {}) {
  return {
    keys: [{ t: 0, x: r2(m.at[0]), z: r2(m.at[1]), heading: r2(facing(m.at, toward.at)) }],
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
    const I: XZ = [-250, -666], up = norm([-30.9, -79.5]) /* Broadway, uptown */, west: XZ = [-up[1] * -1 * -1, up[0]] ;
    const wn = norm([-0.932, 0.362]); void west;
    const P = add(add(I, up, 22), wn, 13.6); // under the awning, on the sidewalk
    const esb = norm([-131 - P[0], -861 - P[1]]);
    const teddy: Mark = { at: add(P, esb, -0.62) }, mayhew: Mark = { at: add(P, esb, 0.62), second: true };
    const corwin: XZ = [-290, -680];
    const S = 1 as const; // camera keeps Teddy's left / Mayhew's right of the line
    const across = add(add(P, wn, -24), up, -9); // across Broadway, a little downtown
    const g = groundY(teddy);
    return {
      anchor: { x: r2(P[0]), z: r2(P[1]) },
      cast: { teddy: { cast: 'char.teddy_arce', height: 1.78 }, mayhew: { cast: 'char.carl_mayhew', height: 1.86, after: 'despawn' } },
      shots: {
        // wide from across Broadway, tilted to take in the lit tower over the roofline; blends in from play
        s1: { camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.3, pos: [r2(across[0]), r2(g + 1.7), r2(across[1])], look: [r2(P[0] + esb[0] * 6), r2(g + 7.5), r2(P[1] + esb[1] * 6)], lensMm: 32, focusM: 24, fStop: 5.6 }, { t: 5, pos: [r2(across[0]), r2(g + 1.7), r2(across[1])], look: [r2(P[0] + esb[0] * 6), r2(g + 7.8), r2(P[1] + esb[1] * 6)], lensMm: 32, focusM: 24, fStop: 5.6, ease: 'linear' }] },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew'), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy') },
          cards: [{ t: 1.4, text: 'Broadway & W 31st St', style: 'lower', seconds: 2.6 }], film: { grain: 0.8, weave: 0.4 } },
        // Mayhew over Teddy's shoulder, the tower's lights behind him; slow push as he lowers his voice
        s2: { camera: { keys: shot('ots', mayhew, teddy, S, 50, 10, { push: 0.25, subjectH: 1.7 }) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew'), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy', { expr: [{ t: 0, name: 'brow_raise', w: 0.25, blend: 0 }, { t: 5, name: 'smirk', w: 0.3, blend: 0.6 }] }) } },
        // Teddy, unblinking
        s3: { camera: { keys: shot('close', teddy, mayhew, S, 85, 3) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew', { expr: [{ t: 0, name: 'lip_press', w: 0.45, blend: 0 }], blinks: false }), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy') } },
        // profile two-shot, the awning edge cutting the top of frame
        s4: { camera: { keys: shot('medium', { at: P }, mayhew, S, 40, 9.4, { cover: 1.9, height: 1.5 }) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew'), mayhew: actor(mayhew, teddy, 'Idle_Talking_Loop', 'teddy') } },
        // the choice: Teddy's face, Mayhew soft behind; room on frame-left for the list
        s5: { camera: { keys: shot('choice', teddy, mayhew, S, 65, 6, { drift: 0.15 }) },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', 'mayhew', { expr: [{ t: 0, name: 'brow_furrow', w: 0.3, blend: 0 }] }), mayhew: actor(mayhew, teddy, 'idle_pockets', 'teddy') } },
        // Mayhew walks off downtown; the camera cranes up looking down W 31st toward the Corwin; hands back to play
        s6: { camera: { toGameplay: true, keys: [
          { t: 0, pos: [r2(P[0] + up[0] * 4 - wn[0] * 3), r2(g + 1.6), r2(P[1] + up[1] * 4 - wn[1] * 3)], look: [corwin[0], r2(g + 3), corwin[1]], lensMm: 28, focusM: 12, fStop: 4 },
          { t: 4.4, pos: [r2(P[0] + up[0] * 4 - wn[0] * 3), r2(g + 5.2), r2(P[1] + up[1] * 4 - wn[1] * 3)], look: [corwin[0], r2(g + 2.2), corwin[1]], lensMm: 28, focusM: 14, fStop: 4, ease: 'inOut' }] },
          actors: { teddy: actor(teddy, mayhew, 'idle_relaxed', null),
            mayhew: { keys: [{ t: 0, x: r2(mayhew.at[0]), z: r2(mayhew.at[1]), heading: r2(facing(mayhew.at, add(mayhew.at, up, -10))) }, { t: 6, x: r2(mayhew.at[0] - up[0] * 8), z: r2(mayhew.at[1] - up[1] * 8), heading: r2(facing(mayhew.at, add(mayhew.at, up, -10))) }], clips: [{ t: 0, clip: 'Walk_Loop', loop: true }] } } },
      },
    };
  },
};

const id = process.argv[2];
if (!id || !SCENES[id]) { console.error(`usage: cineBlock.ts <${Object.keys(SCENES).join('|')}>`); process.exit(2); }
const body = SCENES[id]();
const out = { id: `cut.${id}`, format: 't74-cutscene-layout', version: 1, _about: `Layout layer for content/cutscenes/${id}.json (narrative's script), blocked by tools/ui/cineBlock.ts with the camera grammar (docs/CINE_LANGUAGE.md); finish in the ?cine= tool.`, ...body };
const file = path.join(ROOT, 'content/cutscenes/layout', `${id}.layout.json`);
fs.writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
console.log(`wrote ${path.relative(ROOT, file)}`);
