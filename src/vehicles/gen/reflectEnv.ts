import * as THREE from 'three/webgpu';

/**
 * Vehicle reflection environment: a static, prefiltered street-canyon panorama that every car
 * material reflects (paint clearcoat, glass, chrome), whatever the scene's own environment is.
 * Cheap on every tier: one 1024x512 canvas, PMREM-filtered once, sampled like any env map.
 *
 * Layout (equirect, the street runs along the panorama's 0/180 degree azimuths):
 *  - a bright sky strip over the street, crossing the zenith: the long specular streak that runs
 *    along the body lines and the roof as the car drives down a street;
 *  - facades on both sides up to about 38 degrees (the shoulder crease reflects their skyline), dark masonry with bright and dark window grids,
 *    cornices and fire escapes: the city in the glass and the doors;
 *  - a bright gap at the street ends near the horizon; a dark asphalt ground with kerb lines.
 * Drawn procedurally (ours, no licence). Seeded, so every run is identical.
 */
export function vehicleEnvironmentTexture(renderer: THREE.Renderer, night = 0): THREE.Texture {
  const W = 1024, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  let seed = 9173;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const mixHex = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  // sky: pale warm haze at the horizon, deeper blue overhead (dusk: orange to indigo)
  const sky = g.createLinearGradient(0, 0, 0, H / 2);
  sky.addColorStop(0, mixHex([150, 178, 214], [40, 52, 96], night));
  sky.addColorStop(0.75, mixHex([214, 216, 212], [214, 132, 80], night));
  sky.addColorStop(1, mixHex([246, 236, 214], [236, 168, 104], night));
  g.fillStyle = sky; g.fillRect(0, 0, W, H / 2);
  // facades: two walls (azimuth 90 and 270 degrees), up to ~55 degrees, lower toward the street ends
  const horizon = H / 2;
  const wallTop = (x: number) => {
    const az = (x / W) * Math.PI * 2; // 0 = down the street
    const side = Math.abs(Math.sin(az)); // 1 = facing a wall
    const elev = Math.atan(Math.tan((38 * Math.PI) / 180) * side ** 1.3); // walls recede toward the street ends
    return horizon - (elev / (Math.PI / 2)) * horizon;
  };
  let x = 0;
  while (x < W) {
    const w = 18 + rnd() * 46;
    const tone = 40 + rnd() * 50, warm = rnd() * 18;
    const top = Math.min(wallTop(x), wallTop(x + w)) - rnd() * 14;
    if (top < horizon - 6) {
      g.fillStyle = `rgb(${tone + warm},${tone * 0.86 + warm * 0.5},${tone * 0.76})`;
      g.fillRect(x, top, w + 1, horizon - top + 1);
      g.fillStyle = `rgba(230,224,210,${0.35 + rnd() * 0.3})`; g.fillRect(x, top, w + 1, 2); // cornice catching the sky
      // windows: a grid, some lit (day: sky reflections, bright), some dark
      const ww = 3 + rnd() * 2, wh = 4 + rnd() * 3, gx = ww + 2 + rnd() * 3, gy = wh + 3 + rnd() * 3;
      for (let wy = top + 5; wy < horizon - 4; wy += gy) for (let wx = x + 3; wx < x + w - ww - 1; wx += gx) {
        const r = rnd();
        g.fillStyle = night > 0.5 ? (r < 0.35 ? '#f0c878' : '#141418') : r < 0.45 ? '#d8dee6' : r < 0.8 ? '#5a6068' : '#1a1a1e';
        g.fillRect(wx, wy, ww, wh);
      }
      if (rnd() < 0.3) { g.strokeStyle = 'rgba(20,18,16,0.8)'; g.lineWidth = 1; for (let fy = top + 10; fy < horizon - 6; fy += gy * 2) g.strokeRect(x + w * 0.3, fy, w * 0.4, gy * 1.6); } // fire escape
    }
    x += w;
  }
  // ground: asphalt, a kerb line and sidewalks toward the walls, darker straight down
  const ground = g.createLinearGradient(0, H / 2, 0, H);
  ground.addColorStop(0, mixHex([92, 86, 78], [30, 28, 30], night)); ground.addColorStop(0.25, mixHex([58, 54, 50], [18, 17, 19], night)); ground.addColorStop(1, mixHex([28, 26, 24], [8, 8, 9], night));
  g.fillStyle = ground; g.fillRect(0, H / 2, W, H / 2);
  g.fillStyle = mixHex([120, 114, 104], [36, 34, 34], night);
  for (const cx of [W * 0.25, W * 0.75]) g.fillRect(cx - W * 0.12, H / 2, W * 0.24, 10); // sidewalks at the walls' feet
  // to HDR: the canvas is 8-bit; real sky is several times brighter than a lit facade, and that
  // range is what makes a sharp highlight run along the body lines. Sky pixels (above the
  // facades) are scaled up, most toward the zenith strip over the street.
  const img = g.getImageData(0, 0, W, H).data;
  const f = new Float32Array(W * H * 4);
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  for (let y = 0; y < H; y++) for (let x2 = 0; x2 < W; x2++) {
    const i = (y * W + x2) * 4;
    const isSky = y < H / 2 && y < wallTop(x2) - 0.5 - (y > H / 2 - 30 ? 0 : 0);
    // the sky as a whole only a little over a lit wall (it also lights the diffuse fill: a bright
    // sky everywhere washed the paint out); a narrow strip at the zenith, small in solid angle,
    // carries the hot highlight along the roof and body lines
    const zen = 1 - y / (H / 2);
    const k = isSky ? (1.25 + 3.2 * Math.max(0, (zen - 0.8) / 0.2) ** 2) * (1 - night * 0.75) : 1;
    // equirect rows are stored bottom-up in a DataTexture (flipY is not applied to data)
    const o = ((H - 1 - y) * W + x2) * 4;
    f[o] = lin(img[i]) * k; f[o + 1] = lin(img[i + 1]) * k; f[o + 2] = lin(img[i + 2]) * k; f[o + 3] = 1;
  }
  const tex = new THREE.DataTexture(f, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer as THREE.WebGPURenderer);
  const env = pm.fromEquirectangular(tex).texture;
  tex.dispose(); pm.dispose();
  return env;
}
