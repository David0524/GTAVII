/** On the telephone: which things in a room are one, and whether who he talks with is at the other end of the line. */
type P = { x: number; y: number; z: number };
/** interiors mark public ones 'payphone'; the one on somebody's desk is a prop with its name ("Nick's desk (the ledger, the phone)"); the Corwin's "phone slips" are not */
export const isTelephone = (m: { type: string; name?: string }): boolean => m.type === 'payphone' || (m.type === 'prop' && /\bthe (tele)?phone\b/i.test(m.name ?? ''));
/** nobody to be seen, or his body stands somewhere else in the city while he calls (Lisle, M22: Nick took the call with both hands empty) */
export const onTheLine = (partner: P | null | undefined, me: P): boolean => !partner || Math.hypot(partner.x - me.x, partner.z - me.z) > 30 || Math.abs(partner.y - me.y) > 6;
/** the receiver in his fist, one end at the ear and the other at the mouth in the 'phone' act (measured on the body, tests/phoneCall.test.ts) */
export const RECEIVER = { at: [0.022, 0.045, -0.012], turn: [0.3, -0.9, 0.7] } as const;
