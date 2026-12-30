// Does lamp light pass through walls? For the lamps that have a map now: points on ground and in the air round each lamp, once judged by the lamp's map
// (the shader's own arithmetic, src/render/own/lampPick.ts) and once by the physics, which knows the houses on its own. bench.ts eval "$(cat tools/engine/leaks.js)"
(async () => {
  const T = __T74, L = T.lampShadows, d = __wgpu.dev0, tex = T.renderer.backend.get(L.maps).texture, S = L.size, NEAR = 0.35, FAR = 24, SP = 3, out = [];
  let seed = 74; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const ready = L.slots.map((s, k) => ({ ...s, k })).filter((s) => s.id >= 0 && s.drawn), cam = T.camera.position;
  ready.sort((a, b) => Math.hypot(L.lamps[a.id].x - cam.x, L.lamps[a.id].z - cam.z) - Math.hypot(L.lamps[b.id].x - cam.x, L.lamps[b.id].z - cam.z));
  for (const s of ready.slice(0, 8)) {
    const l = L.lamps[s.id], buf = d.createBuffer({ size: S * S * 2, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), e = d.createCommandEncoder();
    e.copyTextureToBuffer({ texture: tex, origin: { x: 0, y: 0, z: s.k }, aspect: 'depth-only' }, { buffer: buf, bytesPerRow: S * 2, rowsPerImage: S }, { width: S, height: S }); d.queue.submit([e.finish()]); await buf.mapAsync(GPUMapMode.READ); const z = new Uint16Array(buf.getMappedRange());
    let n = 0, leak = 0, dark = 0, open = 0, rooms = 0; const worst = [];
    for (let i = 0; i < 4000; i++) {
      const a = rnd() * 6.2832, r = 1 + 18 * Math.sqrt(rnd()), x = l.x + Math.cos(a) * r, zz = l.z + Math.sin(a) * r, y = l.y - 8 + rnd() * 7.5, dx = x - l.x, dy = y - l.y, dz = zz - l.z, len = Math.hypot(dx, dy, dz);
      const hit = T.physics.ray(l.x, l.y - 0.3, l.z, dx / len, (dy + 0.3) / len, dz / len, len), wall = hit !== null && hit < len - 0.6, near = hit !== null && hit >= len - 0.6; if (near) continue; // close to a surface either answer is right
      if (T.physics.ray(x, y, zz, 0, 1, 0, 90) !== null) { rooms++; continue; } // under a roof: lamplight does come in through a shop's glass, which the physics takes for wall
      // a house stands in the way only if half a meter to every side is blocked too: posts are thicker in the physics than drawn
      const solid = () => [[0.5, 0, 0], [-0.5, 0, 0], [0, 0, 0.5], [0, 0, -0.5], [0, 0.5, 0]].every(([a1, a2, a3]) => { const X = dx + a1, Y = dy + a2 + 0.3, Z = dz + a3, q = Math.hypot(X, Y, Z), h = T.physics.ray(l.x, l.y - 0.3, l.z, X / q, Y / q, Z / q, q); return h !== null && h < q - 0.6; });
      const m = Math.max(Math.abs(dx), Math.abs(dz)), D = Math.max(-dy, m / (SP * 0.985), NEAR * 1.02), u = Math.min(S - 1, Math.floor((0.5 + dx / (D * SP) / 2) * S)), v = Math.min(S - 1, Math.floor((0.5 + dz / (D * SP) / 2) * S));
      const lit = z[v * S + u] / 65535 >= FAR / (FAR - NEAR) - (FAR * NEAR) / ((FAR - NEAR) * D); n++; if (!wall) open++;
      if (wall && lit && solid()) { leak++; if (worst.length < 3) worst.push([x, y, zz, hit].map((q) => +q.toFixed(1))); } if (!wall && !lit) dark++;
    }
    out.push({ lamp: s.id, at: [l.x, l.z].map(Math.round), points: n, underRoofs: rooms, behindWalls: n - open, leaks: leak, shadowPhysicsLacks: dark, worst }); buf.unmap(); buf.destroy();
  }
  return out;
})()
