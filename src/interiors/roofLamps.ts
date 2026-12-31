/**
 * Bulbs on roofs one plays on, for the city's lamp field (src/world/lampField.ts, kind 2: a warm bulb of 10 m reach): the roofs and walls there are exteriors', a room's own
 * lamps do not reach them. With this they take the light on every setting, Low too, at no cost of their own. World meters; `floor`: the roof under the bulb.
 * Fixtures: gen/heroes/ardenRoofs.ts (M8), two over the shaft beside the Arden, one over the stairhead's door.
 */
export const ROOF_LAMPS = [
  { x: -934.69, y: 18.4, z: -1289.58, floor: 16.015 }, { x: -934.69, y: 18.4, z: -1282.18, floor: 16.015 }, { x: -939.55, y: 17.95, z: -1274.9, floor: 16.015 },
] as const;
