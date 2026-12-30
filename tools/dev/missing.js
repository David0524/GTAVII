/**
 * Who is near and in view, and who of them is really drawn. Paste into the page (or page.evaluate the file) once play has begun, then call
 * __miss() after a few frames: counts people and cars within 40 m that the simulation has and the last frame did not draw, with id and distance.
 * __sabotage() keeps one car and one person from being drawn: __miss() must then name those two (seen 24 Dec, High, WebGL2). Needs ?debug handles (__T74).
 */
(() => { // who the simulation has near and in view, and whether they are really drawn
  const T = window.__T74, R = T.renderer, B = R.backend; if (window.__miss) return; const seen = new Map(); let n = 0;
  const d = B.draw; B.draw = function (ro, ...a) { if (window.__drop?.has(ro.object)) return; if (ro.camera === T.camera) seen.set(ro.object, T.drawnFrames); return d.call(this, ro, ...a); };
  // the counter's own test: from now on one car and one person near the camera are never drawn; it must name these two
  window.__sabotage = (rad = 40) => {
    const cam = T.camera, e = cam.matrixWorld.elements, P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements;
    const inView = (v) => { const c = [0, 1, 2].map((k) => V[k] * v.x + V[k + 4] * ((v.y ?? 0) + 1) + V[k + 8] * v.z + V[k + 12]); return -c[2] > 0.5 && Math.abs(P[0] * c[0] / -c[2]) < 0.9 && Math.hypot(v.x - e[12], v.z - e[14]) < rad * 0.8; };
    const drop = new Set(), out = {}, bodies = []; T.scene.traverse((o) => { if (/^character:ped:/.test(o.name) && o.visible) bodies.push(o); });
    out.near = bodies.length;
    for (const o of bodies) { const w = o.matrixWorld.elements, v = T.sim.peds.find((q) => Math.hypot(q.x - w[12], q.z - w[14]) < 1.2); out.matched = (out.matched ?? 0) + !!v; if (!v || !inView(v)) continue; o.traverse((m) => m.isMesh && drop.add(m)); out.person = v.id; break; }
    for (const v of T.sim.vehicles) { // a car alone in its model's batches, so nothing else goes with it
      if (!inView(v)) continue; const ms = []; let shared = false;
      T.scene.traverse((o) => { if (!o.isInstancedMesh || !o.count || o.material.transparent) return; const m = o.instanceMatrix.array, w = o.matrixWorld.elements; for (let i = 0; i < o.count; i++) if (Math.hypot(m[i * 16 + 12] + w[12] - v.x, m[i * 16 + 14] + w[14] - v.z) < 0.6) { ms.push(o); if (o.count > 1) shared = true; break; } });
      if (ms.length && !shared) { ms.forEach((m) => drop.add(m)); out.car = v.id; break; } }
    window.__drop = drop; return JSON.stringify(out);
  };
  window.__miss = (rad = 40) => {
    const cam = T.camera, e = cam.matrixWorld.elements, now = T.drawnFrames, drawn = (o) => now - (seen.get(o) ?? -9) <= 1; const pts = [], bad = [];
    const P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements;
    const inView = (x, y, z) => { const c = [0, 1, 2, 3].map((k) => V[k] * x + V[k + 4] * y + V[k + 8] * z + V[k + 12]), w = -c[2]; if (w < 0.5) return false; return Math.abs(P[0] * c[0] / w) < 0.95 && Math.abs(P[5] * c[1] / w) < 0.95; };
    T.scene.traverse((o) => {
      if (o.isInstancedMesh && !o.material.transparent && !/shadow|glow|pool|decal/i.test(o.name + o.material.name) && drawn(o)) { const m = o.instanceMatrix.array, w = o.matrixWorld.elements; for (let i = 0; i < o.count; i++) pts.push([m[i * 16 + 12] + w[12], m[i * 16 + 14] + w[14], 'inst']); }
      const iA = o.geometry?.getAttribute?.('iA'); if (iA && drawn(o)) for (let i = 0; i < (o.geometry.instanceCount ?? 0) && i < iA.count; i++) pts.push([iA.getX(i), iA.getZ(i), 'crowd']);
      if (/^(character:|vehicle)/.test(o.name) && !(o.parent && /^(character:|vehicle)/.test(o.parent.name))) { let vis = 0, dr = 0; const miss = []; o.traverseVisible((m) => { if (m.isMesh && !m.isInstancedMesh && m.layers.test(cam.layers) && m.geometry.index?.count !== 0) { vis++; if (drawn(m)) dr++; else miss.push(m.name || m.material.name); } }); const w = o.matrixWorld.elements; let up = true; for (let p = o; p; p = p.parent) if (!p.visible) up = false; if (vis && up) { if (dr) pts.push([w[12], w[14], 'whole']); if (dr < vis && Math.hypot(w[12] - e[12], w[14] - e[14]) < rad && inView(w[12], w[13] + 1, w[14])) bad.push(`${o.name} ${dr}/${vis} (${miss.slice(0, 3)})`); } }
    });
    const near = (l, tol) => { let want = 0; const gone = []; for (const v of l ?? []) { const D = Math.hypot(v.x - e[12], v.z - e[14]); if (D > rad || v.alive === false || v.hidden || !inView(v.x, (v.y ?? 0) + 1, v.z)) continue; want++; if (!pts.some((p) => Math.hypot(p[0] - v.x, p[1] - v.z) < tol)) gone.push(`${v.id}@${D.toFixed(0)}m`); } return { want, missing: gone.length, who: gone.slice(0, 8) }; };
    const pl = T.player.pos; return JSON.stringify({ f: now, sk: T.builds.skipped, pend: T.links.pending(), player: pts.some((p) => p[2] === 'whole' && Math.hypot(p[0] - pl.x, p[1] - pl.z) < 0.6), people: near(T.sim?.peds, 1.2), cars: near(T.sim?.vehicles, 3), partly: bad.slice(0, 8) });
  };
})()
