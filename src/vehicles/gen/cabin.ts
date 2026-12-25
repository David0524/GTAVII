import { Fn, If, abs, cameraPosition, float, floor, fract, max, min, mix, normalWorld, positionWorld, smoothstep, step, vec2, vec3 } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/**
 * What shows through a passenger car's window when the car is one mesh (traffic.ts): the view ray followed into a cabin of
 * plain boxes, so seats, headrests, wheel and dash shift against the far windows and the street beyond as you walk past.
 * Meters: `x` across the car, `y` above the belt line, `z` behind the driver's hip. `lean` (Low): two seat backs and the
 * far windows. The result is an albedo, lit with the pane. `truck` 1: a cab, wider and higher, closed behind one bench; its
 * `y` is given so that the driver sits where a car's does.
 */
export function carPane(at: N, nCar: N, tone: N, day: N, lean: boolean, who?: { on: N; duck: N }, truck: N = float(0)): N {
  return (Fn(() => {
    // the view in the car's own axes: it stands upright, so the heading is the turn from its own normal to the world's
    const V: N = (positionWorld as N).sub(cameraPosition).normalize().toVar(), a: N = (normalWorld as N).xz.toVar(), b: N = nCar.xz.toVar();
    const len: N = max(a.length().mul(b.length()), 1e-4), c: N = a.dot(b).div(len).toVar(), s: N = a.x.mul(b.y).sub(a.y.mul(b.x)).div(len).toVar();
    const d: N = vec3(V.x.mul(c).sub(V.z.mul(s)), V.y, V.x.mul(s).add(V.z.mul(c))).toVar();
    d.assign(d.add(step(abs(d), vec3(1e-4)).mul(2e-4))); // never quite zero
    const inv: N = vec3(1).div(d).toVar(), p: N = vec3(at).toVar();
    // out through the far side: walls at 0.7, roof 0.46, floor, windshield and rear window
    const wall: N = mix(vec3(0.7, 0.46, 1.95), vec3(0.95, 0.62, 0.42), truck).toVar(), out: N = vec3(0, 0, 0).toVar();
    out.assign(vec3(mix(wall.x.negate(), wall.x, step(0, d.x)), mix(float(-0.6), wall.y, step(0, d.y)), mix(float(-1.05), wall.z, step(0, d.z))).sub(p).mul(inv));
    const far: N = min(out.x.max(0.02), min(out.y.max(0.02), out.z.max(0.02))).toVar(), h: N = p.add(d.mul(far)).toVar();
    // window or not: above the belt, under the roof rail, clear of the pillars
    const top: N = wall.y.sub(0.04), low: N = truck.mul(-0.3), up: N = smoothstep(low, low.add(0.025), h.y).mul(smoothstep(top, top.sub(0.025), h.y)), side: N = step(out.x, out.z);
    const post: N = smoothstep(0.03, 0.045, abs(h.z.sub(mix(float(0.38), float(0.24), truck)))).mul(smoothstep(1.4, 1.38, h.z)).mul(smoothstep(-0.8, -0.75, h.z.add(h.y.mul(-1.1))));
    const open: N = up.mul(mix(smoothstep(wall.x.sub(0.08), wall.x.sub(0.1), abs(h.x)).mul(float(1).sub(truck.mul(step(0, d.z)))), post.mul(float(1).sub(truck.mul(step(0.24, h.z)))), side)).toVar();
    // the street over there: pavement, the building line, sky far up
    const beyond: N = mix(mix(vec3(0.17, 0.17, 0.165), vec3(0.23, 0.21, 0.19), smoothstep(-0.07, -0.03, d.y)), vec3(0.5, 0.56, 0.63), smoothstep(0.3, 0.42, d.y)).mul(mix(float(0.12), float(1), day)).mul(0.78);
    // trim: the seats' vinyl by car, door cards and headliner after it, all darker toward the floor
    const vinyl: N = mix(mix(vec3(0.03, 0.029, 0.028), vec3(0.1, 0.078, 0.055), step(0.4, tone)), mix(vec3(0.058, 0.024, 0.021), vec3(0.03, 0.038, 0.052), step(0.85, tone)), step(0.7, tone)).toVar();
    const deep: N = smoothstep(-0.55, 0.3, h.y).mul(0.75).add(0.2);
    const col: N = mix(mix(vinyl.mul(0.8), vinyl.add(0.05), smoothstep(0.38, 0.42, h.y)).mul(deep), beyond, open).toVar(), best: N = far.toVar();
    // a box by its middle and half size; its face's light: the top edge brightest
    const box = (mx: N | number, my: number, mz: number, hx: number, hy: number, hz: number, tint: N, top: number) => {
      const m: N = vec3(mx, my, mz).sub(p).mul(inv), k: N = abs(inv).mul(vec3(hx, hy, hz)), n: N = m.sub(k), f: N = m.add(k);
      const t0: N = max(n.x, max(n.y, n.z)).toVar(), t1: N = min(f.x, min(f.y, f.z));
      If(t0.lessThan(t1).and(t0.greaterThan(0)).and(t0.lessThan(best)), () => {
        const y: N = p.y.add(d.y.mul(t0)), fx: N = p.x.add(d.x.mul(t0));
        best.assign(t0); col.assign(tint.mul(smoothstep(top - 0.6, top, y).mul(0.8).add(0.2)).mul(lean ? 1 : float(0.86).add(smoothstep(0.03, 0.06, abs(fract(fx.div(0.11)).sub(0.5))).mul(0.14)))); // pleats
      });
    };
    box(0, -0.2, 0.22, 0.64, 0.34, 0.075, vinyl, 0.14); box(0, -0.24, 1.16, 0.66, 0.36, 0.09, vinyl, 0.12);
    if (!lean) {
      const hr: N = truck.mul(4); box(hr.sub(0.37), 0.2, 0.25, 0.125, 0.075, 0.045, vinyl, 0.27); box(hr.add(0.37), 0.2, 0.25, 0.125, 0.075, 0.045, vinyl, 0.27); // headrests, 1969 on (none in a truck: moved out of it)
      box(0, -0.22, -0.78, 0.68, 0.24, 0.2, vec3(0.022, 0.021, 0.02), 0.02); // dash
      // the wheel: a thin ring leaning to the driver
      const t: N = float(-0.44).sub(p.z).add(p.y.mul(0.45)).div(d.z.sub(d.y.mul(0.45)).add(1e-4)), w: N = p.add(d.mul(t)), r: N = vec2(w.x.add(mix(float(0.37), float(0.5), truck)), w.y.add(0.03).mul(1.1)).length();
      const rim: N = smoothstep(0.02, 0.012, abs(r.sub(0.19))).max(smoothstep(0.02, 0.012, abs(w.y.add(0.05))).mul(step(r, 0.19))).mul(step(0, t)).mul(step(t, best));
      col.assign(mix(col, vec3(0.035, 0.033, 0.03), rim));
      // the mirror on the windshield
      box(0, 0.3, -0.5, 0.11, 0.028, 0.02, vec3(0.12, 0.12, 0.12), 0.3);
    }
    if (who) { // the driver (moving traffic): head, shoulders, forearms to the wheel; `duck` takes them down below the glass
      If(who.on.greaterThan(0.5), () => {
        const duck: N = who.duck, r1: N = fract(tone.mul(7.13)), r2: N = fract(tone.mul(17.7)), r3: N = fract(tone.mul(31.3));
        const skin: N = mix(vec3(0.42, 0.25, 0.17), vec3(0.11, 0.055, 0.033), step(0.66, r1)), hair: N = mix(vec3(0.025, 0.018, 0.013), vec3(0.13, 0.12, 0.11), step(0.72, r2));
        const shirt: N = mix(mix(vec3(0.34, 0.33, 0.3), vec3(0.09, 0.13, 0.2), step(0.35, r3)), vec3(0.17, 0.085, 0.045), step(0.7, r3));
        // an egg by its middle and half size; `paint` gives its color from the place on it, -1..1 each way
        const egg = (c0: N, half: N, paint: (q: N) => N) => {
          const o: N = p.sub(c0).div(half).toVar(), e: N = d.div(half).toVar(), A: N = e.dot(e), B: N = o.dot(e), C: N = o.dot(o).sub(1), D: N = B.mul(B).sub(A.mul(C)).toVar();
          If(D.greaterThan(0), () => { const t: N = B.negate().sub(D.sqrt()).div(A).toVar(); If(t.greaterThan(0).and(t.lessThan(best)), () => { const q: N = o.add(e.mul(t)).toVar(); best.assign(t); col.assign(paint(q).mul(q.y.mul(0.3).add(0.62))); }); });
        };
        const drop: N = duck.mul(0.46), hx: N = mix(float(-0.37), float(-0.5), truck).add(r2.sub(0.5).mul(0.05)).add(duck.mul(0.16)), hz: N = float(0.03).sub(duck.mul(0.14)), hy: N = float(0.27).add(r1.sub(0.5).mul(0.05)).sub(drop);
        egg(vec3(hx, hy.sub(0.35), hz.add(0.04)), vec3(0.235, 0.2, 0.13), () => shirt); // shoulders
        if (!lean) egg(vec3(hx, hy.sub(0.13), hz.add(0.015)), vec3(0.052, 0.09, 0.055), () => skin.mul(0.8)); // neck
        const cap: N = step(0.62, r3).mul(step(r2, 0.72));
        egg(vec3(hx, hy, hz), vec3(0.078, 0.118, 0.1), (q) => mix(skin, mix(hair, shirt.mul(0.45), cap), max(step(mix(float(0.42), float(0.3), cap), q.y), step(mix(float(0.05), float(-0.35), q.y.mul(0.5).add(0.5)), q.z).mul(step(-0.72, q.y))))); // face forward, hair or a cap
        if (!lean) for (const sx of [-1, 1]) egg(vec3(hx.add(0.2 * sx), hy.sub(0.36), hz.sub(0.2)), vec3(0.05, 0.055, 0.2), () => shirt.mul(0.85)); // arms to the wheel
      });
    }
    return col;
  }) as any)();
}
/** 0..1 by car, off its paint. */
export const cabinTone = (paint: N): N => fract(floor(paint.x.mul(97).add(paint.y.mul(57)).add(paint.z.mul(31)).mul(8)).mul(0.6180339));
