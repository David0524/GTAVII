/**
 * The lights a wet street shows that the picture doesn't hold (weather, 2026-12-23): shop signs, lit shop windows and
 * street lamps above or beside the frame. The reflection pass can only find what is on screen; for a ray that leaves the
 * screen it asks this short list instead: the nearest shops ahead of the camera, each a sign band over a window band on one
 * plane, and the nearest lamp heads. No draw, no pass: a few uniforms, picked four times a second and only while it is wet.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, Loop, abs, dot, float, int, max, smoothstep, step, uniformArray, vec2, vec3, vec4 } from 'three/tsl';
import { frameUniform } from './frameUniform';
import type { PlannedSign } from '../world/storefrontText';
import type { Lamp } from '../world/lampField';
import { MERCURY_RGB, SODIUM_RGB } from './lampLight';

const SHOPS = 20, LAMPS = 8, REACH = 48;
const arr = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
const shopAt = arr(SHOPS), shopN = arr(SHOPS), shopSign = arr(SHOPS), lampAt = arr(LAMPS), lampCol = arr(LAMPS);
const U = { at: uniformArray(shopAt, 'vec4'), n: uniformArray(shopN, 'vec4'), sign: uniformArray(shopSign, 'vec4'), lamp: uniformArray(lampAt, 'vec4'), lampC: uniformArray(lampCol, 'vec4') } as any;
const shops = frameUniform(0, 'int'), lamps = frameUniform(0, 'int'), window = frameUniform(new THREE.Color(0, 0, 0));

/** what a ray from P (world) along R sees of them: rgb light, a how much of the way it is a shop front rather than sky */
export const offscreenGlow = Fn(([P, R]: any[]) => {
  const out: any = vec4(0).toVar();
  Loop({ start: int(0), end: shops, type: 'int', condition: '<' }, ({ i }: any) => {
    const c: any = U.at.element(i), n: any = U.n.element(i), den: any = R.x.mul(n.x).add(R.z.mul(n.y));
    If(den.lessThan(-0.001), () => {
      const t: any = c.x.sub(P.x).mul(n.x).add(c.z.sub(P.z).mul(n.y)).div(den).toVar();
      If(t.greaterThan(0), () => {
        const H: any = P.add(R.mul(t)), s: any = abs(dot(vec2(H.x.sub(c.x), H.z.sub(c.z)), vec2(n.y, n.x.negate()))), y: any = H.y.sub(c.y);
        const soft: any = t.mul(0.02).add(0.03), half: any = n.z.mul(0.5), across: any = smoothstep(c.w.mul(0.5).add(soft), c.w.mul(0.5).sub(soft), s);
        const sign: any = smoothstep(half.add(soft), half.sub(soft), abs(y)), below: any = y.add(half);
        const pane: any = smoothstep(soft, soft.negate(), below).mul(smoothstep(soft.negate(), soft, below.add(2.6)));
        out.assign(max(out, vec4(U.sign.element(i).rgb.mul(sign).add(vec3(window as any).mul(pane)), step(y, 14)).mul(across)));
      });
    });
  });
  Loop({ start: int(0), end: lamps, type: 'int', condition: '<' }, ({ i }: any) => {
    const v: any = U.lamp.element(i).xyz.sub(P), t: any = dot(v, R);
    const r: any = float(0.11).add(max(t, 0).mul(0.005)), // a cobra head's bowl, ~25 cm
      d: any = v.sub(R.mul(t)).length();
    out.rgb.addAssign(U.lampC.element(i).rgb.mul(smoothstep(r.mul(1.5), r.mul(0.5), d)).mul(step(0, t)));
  });
  return out;
});

export class StreetGlow {
  private t = 0;
  constructor(private lampList: Lamp[]) {}
  get counts() { return { shops: shops.value as number, lamps: lamps.value as number }; }
  update(dt: number, cam: THREE.PerspectiveCamera, signs: readonly PlannedSign[], night: number, on: number) {
    // a lit shop at dusk and at night; by day the room behind the glass is dimmer than the street
    (window.value as THREE.Color).setRGB(1, 0.8, 0.56).multiplyScalar(0.08 + 1.5 * night);
    if ((this.t -= dt) > 0) return;
    this.t = 0.25;
    // a level mirror shows only what lies beyond it, so nothing behind the camera
    const e = cam.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / L, fz = -e[10] / L, p = cam.position;
    const pick = <T extends { x: number; z: number }>(list: readonly T[], n: number, ok: (o: T, dx: number, dz: number) => boolean) => {
      const best: { o: T; d: number }[] = [];
      for (const o of list) {
        const dx = o.x - p.x, dz = o.z - p.z; if (Math.abs(dx) > REACH || Math.abs(dz) > REACH || dx * fx + dz * fz < -4 || !ok(o, dx, dz)) continue;
        const d = dx * dx + dz * dz; if (best.length === n && d >= best[n - 1].d) continue;
        best.push({ o, d }); best.sort((a, b) => a.d - b.d); if (best.length > n) best.pop();
      }
      return best.map((b) => b.o);
    };
    const S = pick(signs, SHOPS, (s, dx, dz) => dx * s.ox + dz * s.oz < 0), c = new THREE.Color(); // fronts that face the camera
    S.forEach((s, i) => {
      shopAt[i].set(s.x, s.y, s.z, s.w); shopN[i].set(s.ox, s.oz, s.h, 0);
      // neon: thin letters, about a fifth of the board, at the strength Storefronts draws them; a lightbox glows whole
      if (s.mode === 1) c.setHex(s.letters).multiplyScalar(5 * 0.2 * night); else if (s.mode === 2) c.setHex(s.board).multiplyScalar(0.75 * night); else c.setHex(s.board).multiplyScalar(0.25 * (1 - night));
      shopSign[i].set(c.r, c.g, c.b, 0);
    });
    const A = on > 0 ? pick(this.lampList, LAMPS, () => true) : [];
    A.forEach((l, i) => { lampAt[i].set(l.x, l.y, l.z, 0); c.copy(l.kind === 1 ? SODIUM_RGB : MERCURY_RGB).multiplyScalar(9 * on); lampCol[i].set(c.r, c.g, c.b, 0); });
    shops.value = S.length; lamps.value = A.length;
  }
}
