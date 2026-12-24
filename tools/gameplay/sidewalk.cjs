/**
 * How the story bot walks along a street: on the sidewalk, on one side of it, straight over the crossings. The HUD's route is the middle of
 * the street and is drawn anew from wherever he stands (its first points lead back to the last corner), so it is read once, straightened, and
 * walked piece by piece. Runs in the page (legs.cjs passes its source) and in node (test below: node tools/gameplay/sidewalk.cjs).
 *   up(x, z): the ground's height there, or null. A: his own notes, empty at the start of a walk. Returns the point to steer at.
 */
function sidewalk(A, P, route, up) {
  if (!A.pieces) {
    const p = []; for (let i = 0; i + 1 < route.length; i += 2) p.push([route[i], route[i + 1]]);
    const keep = (a, b) => { let w = 0, k = -1; const dx = p[b][0] - p[a][0], dz = p[b][1] - p[a][1], L = Math.hypot(dx, dz) || 1; for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - p[a][0]) * dz - (p[i][1] - p[a][1]) * dx) / L; if (d > w) { w = d; k = i; } } return w > 14 ? [...keep(a, k), ...keep(k, b)] : [p[a]]; };
    A.pieces = [...keep(0, p.length - 1), p[p.length - 1]]; A.at = 0; A.walk = 0;
  }
  const S = A.pieces; let a, b, L, ux, uz, along;
  for (;;) { a = S[A.at]; b = S[A.at + 1]; L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; ux = (b[0] - a[0]) / L; uz = (b[1] - a[1]) / L; along = (P.x - a[0]) * ux + (P.z - a[1]) * uz; if (along > L - 8 && A.at + 2 < S.length) { A.at++; A.walk = 0; } else break; }
  const nx = -uz, nz = ux, off = (P.x - a[0]) * nx + (P.z - a[1]) * nz, mid = (m) => [a[0] + ux * Math.min(L, along + m), a[1] + uz * Math.min(L, along + m)];
  if (Math.abs(off) > 20 || L - along < 12) return mid(8);
  if (!A.walk) A.walk = off < -3 ? -1 : 1;
  const w = A.walk, y0 = up(P.x, P.z); if (y0 === null) return mid(8);
  const at = (k) => up(P.x + nx * w * k, P.z + nz * w * k), rise = (y, lo, hi) => y !== null && y - y0 >= lo && y - y0 <= hi, go = (k) => [P.x + ux * 6 + nx * w * k, P.z + uz * 6 + nz * w * k];
  for (let k = 0.5; k < 6.8; k += 0.7) if (rise(at(-k), -0.45, -0.08)) return go(k < 1.4 ? 1.2 : 0); // the roadway is beside him: he is on the sidewalk
  for (let k = 1; k + off * w < 17; k += 0.8) if (rise(at(k), 0.08, 0.45)) return go(k + 1.6);
  if (Math.abs(off) > 11) return [a[0] + ux * (along + 1), a[1] + uz * (along + 1)]; // no kerb near him and far from the street's middle: a yard or a gap between houses. Straight out of it (M24, W 30th)
  return go(0);
}
module.exports = sidewalk;

if (require.main === module) {
  // two streets: north along x = 0 to z = -300, then east along z = -300; crossings every 80 m; roadway 7 m either side, sidewalk to 11, walls
  const road = (x, z) => Math.abs(x) < 7 || Math.abs(z + 300) < 7 || Math.abs(((z % 80) + 80) % 80 - 40) < 5, wall = (x, z) => !road(x, z) && Math.abs(x) > 11 && Math.abs(z + 300) > 11, up = (x, z) => (wall(x, z) ? 20 : road(x, z) ? 0 : 0.15);
  const route = [-3, -21, 5, -21, 5, -31, 0, -31, 0, -83, 1, -160, 0, -300, 120, -300, 200, -301], A = {}, P = { x: -3, z: -21 }; let len = 0, inRoad = 0, n = 0;
  while (Math.hypot(P.x - 200, P.z + 301) > 11 && len < 900) { const q = sidewalk(A, P, route, up), d = Math.hypot(q[0] - P.x, q[1] - P.z) || 1; P.x += (q[0] - P.x) / d * 0.3; P.z += (q[1] - P.z) / d * 0.3; len += 0.3; n++; if (road(P.x, P.z)) inRoad++; if (wall(P.x, P.z)) { console.error('into a wall at', P, A); process.exit(1); } }
  const crow = 279 + 200; console.log(`${len.toFixed(0)} m for ${crow} m of street, ${Math.round(inRoad / n * 100)}% of it on the roadway`); if (len > crow * 1.1 || inRoad / n > 0.35) process.exit(1);
}
