/** Where the newsstand's lamp hangs, in the stand's own measures (exteriors/props.ts builds it, standLight.ts lights with it). Plain numbers, nothing of three. */
export const IN_LIGHT = 500, /** the tubes: half their length, height, how far out from the stand's middle */ TUBES = { half: 0.6, y: 2.13, z: 1.17 }, /** the seller's bulb */ BULB = { x: 0.15, y: 1.9, z: 0.93 }, /** the counter's lip keeps the light off what hangs under it */ LIP = { y: 1.05, z: 1.03 };
/** open from 5:00 to 23:00, the sellers' hours (sim) */
export const OPEN = [300, 1380] as const;
