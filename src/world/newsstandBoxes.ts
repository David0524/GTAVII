/**
 * Solid boxes for the sidewalk newsstands (public/data/furniture.json): the kiosk had no collider, so he walked through it
 * and the camera stood inside it, looking out over the papers (playtest). The shell, and the roof with its overhang, to
 * exteriors' measures (world/exteriors/props.ts `newsstand`: 2.6 x 1.5 m, 2.25 m high, the front at +z).
 */
export function newsstandBoxes(items: readonly (readonly [string, number, number, number, ...unknown[]])[], ground: (x: number, z: number) => number) {
  const out: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch: number }[] = [];
  for (const [type, x, z, yaw] of items) {
    if (type !== 'newsstand') continue; const y = ground(x, z), f = 0.24, s = Math.sin(yaw), c = Math.cos(yaw);
    out.push({ x, y: y + 1.125, z, hx: 1.3, hy: 1.125, hz: 0.75, yaw, pitch: 0 }, { x: x + s * f, y: y + 2.45, z: z + c * f, hx: 1.48, hy: 0.21, hz: 1.11, yaw, pitch: 0 });
  }
  return out;
}
