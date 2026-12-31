/**
 * One call before every picture: holds the street still until near cars and people have their DETAILED form.
 *
 *   import { holdStill, letGo } from '../look/holdStill';
 *   ... camera in its place, game settled ...
 *   await holdStill(page);            // page: Playwright's, Puppeteer's, anything with evaluate(string)
 *   await page.screenshot({ ... });
 *   await letGo(page);                // only if the game goes on afterwards
 *
 * Why: moving cars within 15 m, parked cars nearby and people within some 13 m are built over about 60 drawn frames after they come near. A picture taken before that shows the simple
 * forms (a faceless driver behind milky glass; three of three blind helpers named that car first, 31 December 2026). It stops the sim only: drawing, light and the builders go on.
 * - Software WebGL keeps PARKED cars simple for good unless the page was opened with &parkedlod0=1.
 * - From the eleventh person on, and beyond 13 m, the simple body is what players see too.
 * - Many frames are cheap in a small window: make the viewport small, hold, then make it large and wait a few frames.
 * - Move the camera first. After a move of the camera, hold again.
 * - By hand, in the browser's console: paste HOLD and add (80).
 */
export const HOLD = `(async (n, most) => {
  const T = window.__T74, t0 = performance.now(), from = T.drawnFrames ?? 0, late = () => performance.now() - t0 > most;
  if (!T.freeze) throw new Error('holdStill: this build has no __T74.freeze');
  T.freeze(true);
  const until = async (ok) => { while (!ok() && !late()) await new Promise((r) => setTimeout(r, 50)); };
  await until(() => T.drawnFrames >= from + n);
  let idle = !T.whenIdle; if (T.whenIdle) T.whenIdle().then(() => { idle = true; }, () => { idle = true; }); await until(() => idle);
  // people: full bodies are built in a worker, in time and not in frames. Nobody may be waiting for 10 drawn frames running (crowd, 31 December); crowd.nearDone says it plainly once it is there
  const C = window.__crowd, waiting = () => !C ? false : C.nearDone !== undefined ? !(typeof C.nearDone === 'function' ? C.nearDone() : C.nearDone) : (C.pendingBuilds ?? 0) > 0;
  let calm = T.drawnFrames; await until(() => { if (waiting()) calm = T.drawnFrames; return T.drawnFrames >= calm + 10; });
  return { frames: T.drawnFrames - from, ms: Math.round(performance.now() - t0), ready: !late() };
})`;
type Page = { evaluate(js: string): Promise<unknown> };
/** `ready: false`: the time ran out before the frames were drawn; don't use the picture for a verdict on cars or people */
export async function holdStill(page: Page, frames = 80, mostMs = 240_000) { return await page.evaluate(`${HOLD}(${frames}, ${mostMs})`) as { frames: number; ms: number; ready: boolean }; }
export async function letGo(page: Page) { await page.evaluate('window.__T74?.freeze?.(false)'); }
