/**
 * What to do when the graphics device is lost (oversight 23 Dec: a loss during boot left the loading screen at 100%
 * for good, because the card needs a UI that boot had not made yet, and boot was waiting on the dead device).
 *
 *   before New Game / Continue: nothing is lost yet, so reload once, on WebGL2. The switch is remembered for this
 *     browser session, so it can't loop: a second loss shows the card.
 *   on the date card or in the opening: the card; its reload starts on WebGL2 too.
 *   in play: the card (today's autosave and Continue), and WebGPU stays the first choice (a phone put to sleep or a
 *     driver reset is not a reason to give it up).
 */
export type LossPhase = 'boot' | 'opening' | 'play';
export interface LossPlan { action: 'reload' | 'card'; rememberWebGL2: boolean }

export const WEBGL2_KEY = 't74.webgl2AfterLoss';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const session = (): Store | null => { try { return sessionStorage; } catch { return null; } };

/** This session already lost its graphics before play and moved to WebGL2. */
export function webgl2AfterLoss(store: Store | null = session()): boolean { try { return store?.getItem(WEBGL2_KEY) === '1'; } catch { return false; } }

export function planForLoss(phase: LossPhase, alreadyMoved: boolean): LossPlan {
  if (phase === 'play') return { action: 'card', rememberWebGL2: false };
  return { action: phase === 'boot' && !alreadyMoved ? 'reload' : 'card', rememberWebGL2: true };
}

/** Carry the plan's memory out; returns the action to take. Without storage a reload could loop, so it becomes the card. */
export function applyLoss(phase: LossPhase, store: Store | null = session()): LossPlan['action'] {
  const plan = planForLoss(phase, webgl2AfterLoss(store));
  if (!plan.rememberWebGL2) return plan.action;
  try { if (!store) return 'card'; store.setItem(WEBGL2_KEY, '1'); } catch { return 'card'; }
  return plan.action;
}
