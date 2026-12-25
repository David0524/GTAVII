/**
 * Hot asphalt (weather, 2026-12-24): on a hot dry afternoon the air over the far road boils, and at a very flat angle the road mirrors what
 * stands over it, like water. In the post graph, no pass; every other day one compare. How hot is world/air.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, If, cameraPosition, clamp, float, getViewPosition, mix, mx_noise_float, normalize, smoothstep, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';

export const heat = { k: uniform(0), time: uniform(0), ground: uniform(0) };
export function shimmer(hdr: any, color: any, depth: any, camera: THREE.PerspectiveCamera): any {
  const projInv = uniform(camera.projectionMatrixInverse), proj = uniform(camera.projectionMatrix), world = uniform(camera.matrixWorld), view = uniform(camera.matrixWorldInverse);
  return Fn(() => {
    const c: any = vec4(hdr).toVar(), p: any = uv();
    If((heat.k as any).greaterThan(0.01), () => {
      const P: any = getViewPosition(p, depth.sample(p).r, projInv as any).toVar(), dist: any = P.length().toVar(), W: any = (world as any).mul(vec4(P, 1)).xyz.toVar(), up: any = W.y.sub(heat.ground as any).toVar();
      const k: any = smoothstep(35, 170, dist).mul(smoothstep(5, 0.4, up)).mul(smoothstep(1500, 700, dist)).mul(heat.k as any).toVar();
      If(k.greaterThan(0.01), () => {
        const t: any = heat.time, n = (s: number): any => (mx_noise_float as any)(vec3(p.x.mul(150), p.y.mul(420).sub(t.mul(2.6)), t.mul(0.9).add(s)));
        const off: any = vec2(n(0).mul(0.0011), n(7).mul(0.0026)).mul(k).toVar();
        c.rgb.assign(color.sample(clamp(p.add(off), 0.001, 0.999)).rgb);
        // the mirage: seen under less than about a degree the road shows the picture above it
        const D: any = W.sub(cameraPosition).div(dist).toVar(), flat: any = smoothstep(-0.021, -0.009, D.y).mul(smoothstep(0.35, 0.05, up)).mul(heat.k as any).toVar();
        If(flat.greaterThan(0.01).and(D.y.lessThan(0)), () => {
          const R: any = normalize(vec3(D.x, D.y.negate().mul(1.6), D.z)), h: any = (proj as any).mul((view as any).mul(vec4(cameraPosition.add(R.mul(900)), 1))), q: any = h.xy.div(h.w).mul(0.5).add(0.5);
          const patch: any = smoothstep(0.3, 0.8, (mx_noise_float as any)(vec3(W.x.mul(0.011), W.z.mul(0.011), 2)).mul(0.5).add(0.5)); // it lies in a few broad pools
          c.rgb.assign(mix(c.rgb, color.sample(clamp(vec2(q.x, float(1).sub(q.y)).add(off.mul(2)), 0.001, 0.999)).rgb, flat.mul(patch).mul(0.6)));
        });
      });
    });
    return c;
  })();
}
