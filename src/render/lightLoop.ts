import * as THREE from 'three/webgpu';
import { If, Loop, getDistanceAttenuation, positionView, renderGroup, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';

/**
 * The small lights (lamp spots, headlights, tail lights, beacons, fires, muzzle flashes) as ONE loop in the shader. three writes every light out in full in every lit
 * material: 23 of them were a third of what the shaders cost to compile (docs/load/SHADERS.md). Here their values lie in one buffer, four rows a light, and the lighting
 * is there once. A light that is off is not in the buffer; one that does not reach the spot is passed over. Lights that cast shadows, carry a picture or a node of their
 * own, the sun and the sky stay as three has them. three's own loop (examples/jsm/lighting/DynamicLighting.js) needs a buffer for each value: 14 where WebGPU allows 12.
 * Only with ?lights=loop until TIMING and the look critic have looked at it.
 */
type N = any; // eslint-disable-line
export const MOST = 32;
const ROWS = 4;
export const canLoop = (l: THREE.Light): boolean => { const p = l as THREE.PointLight, s = l as THREE.SpotLight;
  return !(l as { isNode?: boolean }).isNode && !l.castShadow && (l.constructor === THREE.PointLight || l.constructor === THREE.SpotLight) && !(s.isSpotLight && (s.map || (s as { colorNode?: unknown }).colorNode)) && !(p as { colorNode?: unknown }).colorNode; };

const at = new THREE.Vector3(), to = new THREE.Vector3();
/** writes the lights that shine into the rows (colour | place in the camera's space, reach | direction, decay | cone) and says how many; a point light is a spot with a cone that is open all round */
export function writeRows(lights: readonly THREE.Light[], view: THREE.Matrix4, rows: THREE.Vector4[]): number {
  let n = 0;
  for (const l of lights as (THREE.PointLight & THREE.SpotLight)[]) {
    if (!(l.intensity > 0) || (l.color.r <= 0 && l.color.g <= 0 && l.color.b <= 0)) continue; if (n >= MOST) break;
    const i = n++ * ROWS; at.setFromMatrixPosition(l.matrixWorld);
    if (l.isSpotLight) { to.setFromMatrixPosition(l.target.matrixWorld); to.subVectors(at, to).transformDirection(view); rows[i + 3].set(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra)), 0, 0); }
    else { to.set(0, 0, 1); rows[i + 3].set(-3, -2, 0, 0); }
    rows[i].set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, 0); at.applyMatrix4(view); rows[i + 1].set(at.x, at.y, at.z, l.distance); rows[i + 2].set(to.x, to.y, to.z, l.decay);
  }
  return n;
}

class SmallLights extends (THREE.Node as unknown as new () => N) {
  static get type() { return 'T74SmallLights'; }
  lights: THREE.Light[] = []; rows = Array.from({ length: MOST * ROWS }, () => new THREE.Vector4());
  private data: N = (uniformArray as N)(this.rows, 'vec4').setGroup(renderGroup); private count: N = (uniform as N)(0, 'int').setGroup(renderGroup);
  constructor() { super(); this.updateType = THREE.NodeUpdateType.RENDER; }
  isCacheable() { return false; }
  update({ camera }: { camera: THREE.Camera }) { this.count.value = writeRows(this.lights, camera.matrixWorldInverse, this.rows); }
  setup(builder: N) {
    const { lightingModel, reflectedLight } = builder.context, here: N = builder.context.positionView || positionView, diffuse: N = vec3(0).toVar('smallDiffuse'), specular: N = vec3(0).toVar('smallSpecular');
    (Loop as N)(this.count, ({ i }: { i: N }) => {
      const row = (k: number): N => this.data.element(i.mul(ROWS).add(k)), place = row(1).toVar(), way = row(2), cone = row(3), ray = place.xyz.sub(here).toVar(), lightDistance = ray.length().toVar();
      If(place.w.lessThanEqual(0).or(lightDistance.lessThan(place.w)), () => {
        const lightDirection = ray.normalize().toVar();
        const lightColor = row(0).xyz.mul(smoothstep(cone.x, cone.y, lightDirection.dot(way.xyz))).mul((getDistanceAttenuation as N)({ lightDistance, cutoffDistance: place.w, decayExponent: way.w })).toVar();
        lightingModel.direct({ lightDirection, lightColor, lightNode: { light: {}, shadowNode: null }, reflectedLight: { directDiffuse: diffuse, directSpecular: specular } }, builder);
      });
    });
    reflectedLight.directDiffuse.addAssign(diffuse); reflectedLight.directSpecular.addAssign(specular);
  }
}

class LoopedLights extends (THREE.LightsNode as unknown as new () => N) {
  static get type() { return 'T74LoopedLights'; }
  private big: THREE.Light[] = []; private small = new SmallLights();
  setLights(all: THREE.Light[]) { this.big = all.filter((l) => !canLoop(l)); this.small.lights = all.filter(canLoop); return super.setLights(all); }
  getBuiltinLights() { return this.big; }
  setupLightsNode(builder: N) { const l = super.setupLightsNode(builder); l.push(this.small); return l; }
  get hasLights() { return true; }
}

/** the renderer's scenes get their lights this way from now on: call it before anything is drawn */
export function loopLights(renderer: THREE.WebGPURenderer) {
  const nodes = new WeakMap<object, LoopedLights>(), none = new (THREE.LightsNode as unknown as new () => N)();
  const make = (l: THREE.Light[] = []) => new LoopedLights().setLights(l);
  (renderer as unknown as { lighting: unknown }).lighting = { createNode: make, getNode: (scene: { isQuadMesh?: boolean }) => { if (scene.isQuadMesh) return none; let n = nodes.get(scene); if (!n) nodes.set(scene, (n = make())); return n; } };
}
