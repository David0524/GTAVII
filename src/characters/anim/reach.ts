/** A limb never snaps straight: over the last `soft` metres of its reach it gives way little by little. (Fully straight, a millimetre more
 *  or less at the ankle is many degrees at the knee.) */
export const softReach = (d: number, full: number, soft: number) => (soft > 0 && d > full - soft ? full - soft * Math.exp(-(d - full + soft) / soft) : d);
/** the leg's share of that, by its length */
export const KNEE_SOFT = 0.0025;
