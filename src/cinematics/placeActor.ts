/** Puts a cutscene actor's root on its mark for this frame: the ground under it, its facing, and its feet. */
import type * as THREE from 'three';
type Ground = (x: number, z: number) => number;
export interface Placed { ch: { object: THREE.Object3D; setLocomotion?(s: { velocity: [number, number, number]; grounded: boolean; heading: number; mode: string }): void }; /** its own floor's height, null: the street, undefined: not set yet */ floorY?: number | null }

// keys without y (streets) stand on the ground; interior keys carry their floor
// Facing: engine heading 0 faces -Z; a Character's yaw 0 faces +Z (its rest pose), so yaw = heading + PI. The Character
// turns smoothly toward its locomotion heading; a cutscene snaps it (a cut must not show a turn), so set both.
export function placeActor(a: Placed, p: { x: number; y?: number; z: number; heading: number }, ground?: Ground) {
  // a walk in a scene is the clip's, over a root the scene moves: to the character that is standing still, both feet planted,
  // and they stayed behind on the pavement (Mayhew crossed 23rd St on folded legs). While the root moves, no foot is locked
  const o = a.ch.object.position; if (Math.hypot(p.x - o.x, p.z - o.z) > 0.002) (a.ch as unknown as { resetFootLocks?(): void }).resetFootLocks?.();
  a.ch.object.position.set(p.x, p.y ?? ground?.(p.x, p.z) ?? a.ch.object.position.y, p.z);
  // a mark with its own floor (an upper storey, the office platform): the feet plant on that plane. The engine's ground
  // sampler rays down from street height + 2.5 m, so above that it found the street and foot IK dropped the pelvis its
  // full 0.35 m (Nick and Delphine at the Varelas office, Hollis on the 11th floor)
  // on the street the feet plant on the same ground the mark stands on (the factory's sampler also finds cars and people)
  if (p.y === undefined && a.floorY !== null && ground) { a.floorY = null; const g = ground; (a.ch as unknown as { setGround?(fn: (x: number, z: number) => { y: number; surface?: string } | null): void }).setGround?.((x, z) => ({ y: g(x, z), surface: 'concrete' })); }
  if (p.y !== undefined && a.floorY !== p.y) { a.floorY = p.y; const fy = p.y; (a.ch as unknown as { setGround?(fn: (x: number, z: number) => { y: number; surface?: string } | null): void }).setGround?.(() => ({ y: fy, surface: 'wood' })); }
  const yaw = p.heading + Math.PI;
  (a.ch as unknown as { yaw: number }).yaw = yaw; a.ch.object.rotation.set(0, yaw, 0);
  a.ch.setLocomotion?.({ velocity: [0, 0, 0], grounded: true, heading: yaw, mode: 'walk' });
}
