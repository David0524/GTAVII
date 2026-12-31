/**
 * The camera of a talk (oversight, 24 Dec: "the speaker's face in frame, unobstructed, at about 1.5 to 3 m"). For every line a shot of who speaks: over
 * the shoulder of who listens, or him alone when there is no room for that; always from the same side of the two, so that they keep their places in the
 * picture. Each is tried for a free line to his face, for room round the lens, and for people who stand in the way. Pure: main.ts asks it in play,
 * tools/gameplay/sceneCheck.ts and outdoorCheck.ts for every scene of the story.
 */
import type { Ray } from './sceneFrame';
interface P { x: number; y: number; z: number }
export interface Talker extends P { /** his eyes above his feet (m): 1.6 standing, about 1.15 on a chair */ head: number; /** the way he faces, (sin, cos); not known: towards the other */ yaw?: number; /** the way his face is turned at this moment, by his eyes; `yaw` is where he will have it */ now?: number; /** he does not turn to the other: `yaw` is his face, as it is */ still?: boolean; /** no person but a telephone: whoever talks into it has his face in its hood, so he may be seen from the side */ phone?: boolean }
export interface Shot { eye: P; at: P; fov: number; over: boolean; /** +1, -1: the side of the line from speaker to listener it stands on, seen from above, for the LISTENER's next shot the other sign */ side: 1 | -1; /** people who have to be out of the way for it */ hide: number[] }
export const NEAR = 1.35, FAR = 3.3;
/** Whom he speaks to is far off (`FAR_OFF` m): somebody who overhears or watches, or is shouted to. From there the picture is his back or a dark side of him
 *  (M9: Delphine 14 m behind Lonnie and Teddy). So the shot is made as if he spoke to somebody two steps before him; null: the listener will do. */
export function ahead(s: Talker, l: Talker): Talker | null {
  if (s.yaw === undefined || Math.hypot(l.x - s.x, l.z - s.z) < FAR_OFF) return null;
  return { x: s.x + Math.sin(s.yaw) * 1.8, y: s.y, z: s.z + Math.cos(s.yaw) * 1.8, head: 1.6 };
}
/** He talks to himself at a thing he stands before (a locker, a desk): the thing in the place of a listener, so that his face is seen from beside it. */
export function before(s: Talker): Talker | null { return s.yaw === undefined ? null : { x: s.x + Math.sin(s.yaw) * 1.1, y: s.y, z: s.z + Math.cos(s.yaw) * 1.1, head: 1.5, phone: true }; }
const FAR_OFF = 7;
/** how far a face may be turned from the lens and still be a face (rad) */
const TURN = 1.25, PROFILE = 1.95;
const LENS = 0.22;
/** eyes lower than this above the floor: on a chair (m) */
const SITS = 1.36;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** distance (seen from above) from q to the line a-b, and how far along it (0..1) */
function toLine(q: P, a: P, b: P) { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return { d: Math.hypot(q.x - a.x - dx * t, q.z - a.z - dz * t), t }; }

/** is his face to be seen from `eye`: near enough, turned to it, and nothing solid before the eyes, the mouth and both cheeks */
export function faceSeen(ray: Ray, s: Talker, eye: P, facing: number, turn = TURN): boolean {
  const hy = s.y + s.head, dx = eye.x - s.x, dz = eye.z - s.z, D = Math.hypot(dx, dz); if (D < NEAR || D > FAR || Math.abs(wrap(Math.atan2(dx, dz) - facing)) > turn) return false;
  const ux = dx / D, uz = dz / D; // from in front of the face to the lens: his own nose, hat and chair back are not in the way
  return [[0, 0], [0.09, 0], [-0.09, 0], [0, -0.14]].every(([o, h]) => { const x = s.x + ux * 0.16 - uz * o, z = s.z + uz * 0.16 + ux * o, y = hy + h, vx = eye.x - x, vy = eye.y - y, vz = eye.z - z, L = Math.hypot(vx, vy, vz); return ray(x, y, z, vx / L, vy / L, vz / L, L) === null; });
}
/** and his chest: a dryer hood before it filled the lower half of the picture (M17, the beauty shop). Not a must: across a desk or a bar there is none */
function bodySeen(ray: Ray, s: Talker, eye: P): boolean { return pointSeen(ray, eye, s.x, s.y + s.head - 0.42, s.z); }
/** what a picture costs with something before his shoulders: a lamp post beside his face cut one off (M22, Ray Bauer) */
function shouldersHid(ray: Ray, s: Talker, eye: P): number { const dx = eye.x - s.x, dz = eye.z - s.z, D = Math.hypot(dx, dz) || 1; return [1, -1].reduce((n, k) => n + (pointSeen(ray, eye, s.x - (dz / D) * 0.24 * k, s.y + s.head - 0.3, s.z + (dx / D) * 0.24 * k) ? 0 : 0.3), 0); }
function pointSeen(ray: Ray, eye: P, x: number, y: number, z: number): boolean { const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, L = Math.hypot(dx, dy, dz) || 1; return ray(eye.x, eye.y, eye.z, dx / L, dy / L, dz / L, Math.max(0.1, L - 0.3)) === null; }
/** does somebody at q (his own height) stand between the lens and the face, within `r` of the line */
export function inTheWay(q: P & { head?: number }, eye: P, s: Talker, r: number): boolean { const t = toLine(q, eye, s); if (t.d >= r || t.t > 0.93 || Math.abs(q.y - s.y) > 1.5) return false; return q.y + (q.head ?? 1.6) + 0.14 > eye.y + (s.y + s.head - eye.y) * t.t - 0.12; }
/** somebody's shoulder or arm right before the lens: a gray slab across the picture (M19, Gus' cellar) */
const close = (q: P & { head?: number }, eye: P) => Math.hypot(q.x - eye.x, q.z - eye.z) < 0.55 && eye.y > q.y && eye.y < q.y + (q.head ?? 1.6) + 0.25;
/** over a shoulder: how near the line to the face that shoulder's man may stand (m) */
const OVER = 0.16;
/** and how near without a price: long hair reaches out as far as this (M22: Nora's was before half of Nick's face) */
const HAIR = 0.28;
/** room for the lens, not in a wall and not grazing one */
const room = (ray: Ray, q: P) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => ray(q.x, q.y, q.z, Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4), LENS) === null) && ray(q.x, q.y, q.z, 0, 1, 0, LENS) === null;

/** a post or a wall's end close before the lens, beside the face: it takes a third of the picture (M26: the lamp post under which Mrs. Pruitt stands). How many sides */
const post = (ray: Ray, q: P, s: P) => { const y = Math.atan2(s.x - q.x, s.z - q.z), near = (a: number) => ray(q.x, q.y, q.z, Math.sin(y + a), 0, Math.cos(y + a), 1.1) !== null; return (near(0.16) || near(0.3) ? 1 : 0) + (near(-0.16) || near(-0.3) ? 1 : 0); };

/**
 * The shot for a line of `s` to `l`. `side`: the one the talk has had so far. `crowd`: everybody else who is about, the scene's own people with id < 0: nobody
 * may take those away. Null: his face can't be shown from anywhere (the camera stays with the player).
 */
export function talkShot(ray: Ray, s: Talker, l: Talker, side: 1 | -1, crowd: readonly (P & { id: number; head?: number })[] = []): Shot | null {
  const dx = l.x - s.x, dz = l.z - s.z, D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D, toL = Math.atan2(dx, dz), /* on a chair he turns his head to whom he talks with, as far as a neck goes */ facing = s.yaw === undefined ? toL : s.still ? s.yaw : s.yaw + Math.max(-0.9, Math.min(0.9, wrap(toL - s.yaw))), cand: { q: P; over: boolean; side: 1 | -1; cost: number; turn?: number }[] = [];
  // one sits, one stands: him alone must not have the other in it without a head (M23, Tina at the table and Delphine beside her)
  const tall = l.y + l.head - s.y - s.head, cut = (q: P) => { if (tall < 0.25) return false; const vx = s.x - q.x, vz = s.z - q.z, wx = l.x - q.x, wz = l.z - q.z, W = Math.hypot(wx, wz) || 1; return Math.abs(wrap(Math.atan2(wx, wz) - Math.atan2(vx, vz))) < 0.62 && (tall + 0.12) / W > 0.3; };
  // she stands right at his chair: looking down to the one who sits, the picture's upper edge took her head off (M23, Tina, from 0.7 m)
  const headless = (q: P) => { const W = Math.hypot(l.x - q.x, l.z - q.z) || 1, S = Math.hypot(s.x - q.x, s.z - q.z) || 1; return Math.atan2(l.y + l.head + 0.12 - q.y, W) - Math.atan2(s.y + s.head - 0.1 - q.y, S) > 0.33; };
  /* who sits is looked at from a standing man's eyes: at his own height the typewriter, the bottles or the next booth's back stood before the face (Kearney, M25; Delphine, M9) */
  const down = s.head < SITS ? s.y + 1.52 : -1e9;
  // he sits behind a desk and the other stands before it: over the other's shoulder a typewriter or a tray is before his face, and no ray feels them (Kearney, M25). From the side of the desk
  const desk = s.head < SITS && l.head >= SITS && [0.45, 0.65, 0.85].some((k) => ray(s.x + Math.sin(facing) * k, s.y + s.head, s.z + Math.cos(facing) * k, 0, -1, 0, Math.max(0.1, s.head - 0.4)) !== null), best0 = desk ? 1.1 : 0.5;
  for (const sg of [side, -side as 1 | -1]) {
    const turned = sg === side ? 0 : 1.2;
    // he stands over her chair: from above his shoulder down to her, wide enough of him to see past (M1, Mrs. Pruitt and Teddy without his head)
    if (tall >= 0.25 && D > 0.3 && D < 2) for (const [b, o] of [[0.75, 0.75], [0.6, 0.85], [0.95, 0.85], [0.5, 1], [1.2, 1], [1.5, 0.9], [1.7, 1.1]]) { const q = { x: l.x + ux * b + uz * o * sg, y: l.y + l.head + 0.08, z: l.z + uz * b - ux * o * sg }; cand.push({ q, over: true, side: sg, cost: turned + (desk ? 1.6 : 0.1) + Math.abs(b - 0.75) * 0.5 + (headless(q) ? 2 : 0) }); }
    // (nearer than an arm's length too, from a little farther back: in the corridor of the 11th floor there is no beside, and Mr. Hollis stood behind Teddy's back: M2)
    if (D > (s.head >= SITS && l.head >= SITS ? 0.45 : 0.7) && D < 2.75) for (const [b, o] of [[0.75, 0.5], [0.95, 0.62], [0.55, 0.45], [1.2, 0.75], [0.6, 0.8], ...(D < 0.8 ? [[1, 0.52], [1.2, 0.56]] : [])]) if (D + b <= FAR && D + b >= NEAR) cand.push({ q: { x: l.x + ux * b + uz * o * sg, y: Math.max(l.y + l.head + 0.06, s.y + s.head - 0.1, down), z: l.z + uz * b - ux * o * sg }, over: true, side: sg, cost: turned + (desk ? 1.6 : 0) + Math.abs(b - 0.75) * 0.5 + (tall >= 0.25 && headless({ x: l.x + ux * b + uz * o * sg, y: l.y + l.head, z: l.z + uz * b - ux * o * sg }) ? 2 : 0) });
    // him alone: from beside the line to the other, or straight on to the way he faces
    // (two heads together at one corner of a table: past the other there is no way to look; from where the chair faces there is: M7, Gloria's goodbye)
    for (const base of [Math.atan2(ux, uz), facing, ...(s.yaw !== undefined && D < 0.95 ? [s.yaw] : [])]) for (const [a, r] of [[0.5, 1.9], [0.5, 1.6], [0.8, 1.8], [0.25, 1.8], [0.8, 1.45], [0.5, 2.5], [1.1, 1.7], /* between two coat racks (M14): straight at him, from before the other */ [0.08, 1.8], [0.08, 1.45], [0.08, 1.38], ...(tall >= 0.25 ? [[1.1, 2.7], [1.1, 2.45], [0.8, 2.7]] : [])]) { const y = base + a * sg; cand.push({ q: { x: s.x + Math.sin(y) * r, y: Math.max(s.y + s.head + 0.02, down), z: s.z + Math.cos(y) * r }, over: false, side: sg, cost: turned + 0.9 + (cut({ x: s.x + Math.sin(y) * r, y: s.y + s.head, z: s.z + Math.cos(y) * r }) ? 0.7 : 0) + Math.abs(a - best0) * 0.4 + Math.abs(r - 1.9) * 0.3 + (base === facing ? 0.05 : 0) }); }
  }
  /* (bars, a counter or a wall right before him: from the side after all, when nothing else will do. M26, Teddy at the night desk's cage) */ for (const sg of [side, -side as 1 | -1]) for (const [a, r] of [[1.35, 1.9], [1.35, 1.6], [1.6, 1.9], [1.6, 1.6], [1.85, 1.9], [1.6, 2.5], [1.85, 1.6]]) cand.push({ q: { x: s.x + Math.sin(facing + a * sg) * r, y: s.y + s.head + 0.02, z: s.z + Math.cos(facing + a * sg) * r }, over: false, side: sg, turn: PROFILE, cost: (l.phone ? 0 : 2) + (sg === side ? 2.2 : 2.4) + a * 0.4 + Math.abs(r - 1.9) * 0.3 });
  cand.sort((a, b) => a.cost - b.cost); let best: Shot | null = null, bc = 1e9; const face = { x: s.x, y: s.y + s.head, z: s.z };
  for (const c of cand) {
    if (c.cost >= bc) break; const own = crowd.filter((q) => q.id < 0), others = crowd.filter((q) => q.id >= 0);
    const blocks = (q: P & { head?: number }, r: number) => inTheWay(q, c.q, s, r);
    if (own.some((q) => blocks(q, 0.34)) || own.some((q) => close(q, c.q)) || blocks(l, !c.over || tall >= 0.25 ? 0.3 : OVER) || !room(ray, c.q) || !faceSeen(ray, s, c.q, facing, c.turn ?? (l.phone ? PROFILE : TURN))) continue;
    const hide = others.filter((q) => blocks(q, 0.42) || Math.hypot(q.x - c.q.x, q.z - c.q.z) < 0.6).map((q) => q.id), cost = c.cost + hide.length * 0.35 + (bodySeen(ray, s, c.q) ? 0 : 0.5) + shouldersHid(ray, s, c.q) + post(ray, c.q, s) * 1.3 + (c.over ? Math.max(0, HAIR - toLine(l, c.q, s).d) * 9 : 0); if (cost >= bc) continue;
    bc = cost; const d = Math.hypot(c.q.x - s.x, c.q.z - s.z), a = c.over ? 0.1 : 0.04; // a hand's breadth towards the other: he looks into the picture
    best = { eye: c.q, at: { x: s.x + ux * a * d, y: face.y - (c.over ? 0.1 : 0.08), z: s.z + uz * a * d }, fov: c.over ? 40 : 36, over: c.over, side: c.side, hide };
  }
  return best;
}

/** seconds a shot stands before the next cut; how long the camera is the player's own after he has moved it */
export const HOLD = 0.6, OWN = 3;
/** (rad) his face is turned this far from the lens: his back; from whom he speaks to: he has not turned yet. (s) how long that is waited for */
const BACK = 1.3, AWAY = 1.15, TURNS = 0.8;
/**
 * The cutting of a talk, line by line: a shot for each change of speaker, held at least HOLD, on the same side of the two all along. It gives the camera back
 * when the player looks round or walks off, and when a face can't be shown. `with`: whom the last shot was over, so that the sides stay.
 */
const lineClear = (ray: Ray, q: P, s: Talker) => { const dx = s.x - q.x, dy = s.y + s.head - q.y, dz = s.z - q.z, L = Math.hypot(dx, dy, dz) || 1; return ray(q.x, q.y, q.z, dx / L, dy / L, dz / L, Math.max(0.05, L - 0.35)) === null; };
export function createTalkCuts() {
  let wait = 0, who = '', to = '', side: 1 | -1 = 1, age = 0, own = 0, shot: Shot | null = null, from: P | null = null, was: P | null = null, look = 0, hid = 0, late = 0, again = false, posts = 0, gap = 0, shown: P & { head: number } | null = null;
  /** the last good picture of each: for the line for which none is found (M14: the camera fell back behind Teddy, who stood before Yiannis for two lines) */
  const kept = new Map<string, { shot: Shot; s: P; l: P }>(), near = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z) < 0.9 && Math.abs(a.y - b.y) < 0.5;
  const off = () => { who = to = ''; shot = null; age = wait = late = 0; again = false; };
  return {
    get shot() { return shot; }, get who() { return who; },
    /** `looked`: seconds since the player moved the camera himself */
    update(dt: number, looked: number, speaker: string | null, listener: string | null, place: (who: string) => Talker | null, ray: Ray, crowd: () => (P & { id: number; head?: number })[]): Shot | null {
      age += dt; own -= dt; if (who && looked < Math.min(age, 0.3)) { own = OWN; off(); } if (own > 0) return null;
      if (!speaker || !listener || speaker === listener) { off(); return null; }
      let s = place(speaker); const l = place(listener); if (!s || !l) { off(); return null; }
      const moved = !!from && (Math.hypot(s.x - from.x, s.z - from.z) > 0.4 || (listener === '@ahead' && age > 1.2 && !!was && Math.hypot(l.x - s.x - was.x, l.z - s.z - was.z) > 1.2) /* he has turned round meanwhile, to who called him: round with him, once */); // a truck has rolled up before the lens, or somebody opened a door there: hidden for half a second, he is looked for anew (M26: the tail of a truck for all of Prentiss' talk)
      if (shot && speaker === who && !moved && (look += dt) >= 0.25) { /* (or a door leaf swings across the picture: M1, Mrs. Pruitt behind the street door) */ hid = lineClear(ray, shot.eye, shown ?? s) && post(ray, shot.eye, shown ?? s) <= posts ? 0 : hid + look; look = 0; }
      // his back to the lens, or whom he speaks to before his face: the picture was right for where they stood then (M21, Nick; M19, Prentiss; M22, Rita). Once a line, so that it does not hunt
      if (shot && speaker === who && !again) { late = (s.now !== undefined && Math.abs(wrap(Math.atan2(shot.eye.x - s.x, shot.eye.z - s.z) - s.now)) > BACK) || inTheWay(l, shot.eye, s, shot.over ? Math.max(OVER * 0.75, Math.min(0.21, gap - 0.04)) /* she has moved since, and her hair with her: M22 */ : 0.25) || close(l, shot.eye) ? late + dt : 0; if (late > 0.5) again = true; }
      const anew = late > 0.5; if (speaker === who && !moved && hid < 0.5 && !anew) return shot; if (shot && age < HOLD) return shot;
      // he has yet to turn to whom he speaks to: a moment is his, and then he is taken as he stands
      const off0 = s.yaw === undefined && s.now !== undefined && listener !== '@ahead' && !l.phone && Math.abs(wrap(Math.atan2(l.x - s.x, l.z - s.z) - s.now)) > AWAY;
      if (speaker !== who) { if (off0 && (wait += dt) < TURNS) return shot; again = false; } wait = late = 0; const stay = anew && speaker === who ? shot : null; if ((off0 || anew) && s.now !== undefined) s = { ...s, yaw: s.now, still: true }; // (on a chair too: Mrs. Pruitt was to turn her head to who stood behind her, and did not: M1)
      const swapped = speaker === to && listener === who; let next = talkShot(ray, s, l, (swapped ? -side : side) as 1 | -1, crowd()); shown = null;
      if (next) kept.set(speaker, { shot: next, s, l });
      else {
        // none to be found for this line: the one that was right for him a moment before, else the face of who listens stays in the picture
        const k = kept.get(speaker), was0 = who !== speaker && shot ? kept.get(who) : undefined, clear = (q: Shot, t: Talker, o: Talker) => lineClear(ray, q.eye, t) && !inTheWay(o, q.eye, t, OVER * 0.75);
        if (k && near(k.s, s) && near(k.l, l) && clear(k.shot, s, l)) next = k.shot;
        else if (was0 && was0.shot === shot && listener === who && clear(was0.shot, l, s)) { next = was0.shot; shown = l; }
      }
      who = speaker; to = listener; age = 0; look = hid = 0; from = { x: s.x, y: s.y, z: s.z }; was = { x: l.x - s.x, y: 0, z: l.z - s.z }; shot = next ?? stay; posts = shot ? post(ray, shot.eye, shown ?? s) : 0; gap = shot ? toLine(l, shot.eye, s).d : 0; if (next && !shown) side = next.side; else if (swapped) side = -side as 1 | -1; return shot;
    },
    off,
  };
}
