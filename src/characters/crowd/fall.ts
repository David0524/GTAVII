/** Someone on their feet last frame is down now: play the fall. Not for a person first seen lying, one in bed (occupancy pose
 *  'lie'), or one who drops back while getting up. */
export function knockedDown(before: string | undefined, now: string, pose?: string): boolean {
  return before !== undefined && /^down/i.test(now) && !/^down|get_?up/i.test(before) && pose !== 'lie';
}
