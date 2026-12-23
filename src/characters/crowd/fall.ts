/** Someone on their feet last frame is down now: play the fall. Not for a person first seen lying, one in bed (occupancy pose
 *  'lie'), or one who drops back while getting up. */
export function knockedDown(before: string | undefined, now: string, pose?: string): boolean {
  return before !== undefined && /^down/i.test(now) && !/^down|get_?up/i.test(before) && pose !== 'lie';
}

/** m/s: from here on someone knocked down pitches forward and ends face down (characters: fall_run) */
export const RUN_FALL = 2.5;
/** The action or baked clip for someone who fell forward: they lie and get up face down (the plain ones are on the back). */
export function onTheirFront(action: string, prone?: boolean): string {
  return prone && (action === 'down' || action === 'get_up') ? `${action}_prone` : action;
}
