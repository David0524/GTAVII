/** Lamp and name-sign poles as footprints for the sim's pedestrians to step around (Simulation.setObstacles). Signal
 *  poles come from SignalHeads.obstacles(). */
export const POLE_FOOT_R = 0.15;
export function poleObstacles(...lists: readonly (readonly { x: number; z: number }[])[]): { x: number; z: number; r: number }[] {
  return lists.flatMap((l) => l.map(({ x, z }) => ({ x, z, r: POLE_FOOT_R })));
}
