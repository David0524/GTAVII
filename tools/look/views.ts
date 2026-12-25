/**
 * The look critic's 24 views and the lead corner as plain numbers for any engine: docs/look/views.json.
 * Camera height above the ground, direction and ground level come from the pictures' own records (docs/look/poses, build 044040817), the sun
 * from the game's clock. Unreal's values are computed: X = x, Y = z, Z = y, in centimeters (left-handed, Z up; no mirroring).
 *   npx tsx tools/look/views.ts
 */
import fs from 'node:fs';
import { SPOTS } from './spotList';
import { sunPosition, worldClock } from '../../src/world/Clock';
import { GRID_ROTATION_DEG, ORIGIN_LAT, ORIGIN_LON, unproject } from '../../src/shared/geo';

const R = Math.PI / 180, r = (v: number, n = 3) => +v.toFixed(n), VFOV = 60, W = 1920, H = 1080, HFOV = (2 * Math.atan(Math.tan((VFOV / 2) * R) * (W / H))) / R;
const ORDER = ['jam_night', 'jam_dusk', 'shops_night', 'shops_noon', 'park_noon', 'street_noon', 'herald_noon', 'avenue_noon', 'flatiron_golden', 'truck_golden', 'dusk', 'rain_night', 'street_rain', 'park_night', 'crowd', 'car_sun', 'taxi_shade', 'props_close', 'ground_close', 'wall_close', 'diner_day', 'bar_night', 'horse', 'pair', 'face_sun', 'face_shade'];
const date = worldClock.date;
const views = ORDER.map((name, i) => {
  const s = SPOTS[name], jam = name.startsWith('jam_'), p = JSON.parse(fs.readFileSync(`docs/look/poses/${jam ? 'jam_night' : name}.json`, 'utf8')).at as { y0: number; yaw: number; pitch: number };
  const dist = Math.hypot(s.to[0] - s.at[0], s.to[2] - s.at[2]);
  let pitch = p.pitch;
  if (jam) { // the record was taken from 1.65 m toward 0.6 m; the frame that counts now is from 1.5 m, slightly up
    const groundThere = Math.tan(p.pitch * R) * dist - 0.6 + p.y0 + 1.65;
    pitch = Math.atan2(groundThere + s.to[1] - p.y0 - s.at[1], dist) / R;
  }
  const f = [-Math.sin(p.yaw * R) * Math.cos(pitch * R), Math.sin(pitch * R), -Math.cos(p.yaw * R) * Math.cos(pitch * R)], y = p.y0 + s.at[1];
  const [hh, mm] = s.time.split(':').map(Number), sun = sunPosition(date, hh * 60 + mm), g = (sun.azimuth - GRID_ROTATION_DEG) * R /* from uptown, clockwise */, [lon, lat] = unproject(s.at[0], s.at[2]);
  const at = (q: [number, number]) => ({ position_m: [r(q[0]), null, r(q[1])], on: 'ground' });
  return {
    order: i + 1, name, of_the_24: !jam, what: s.label,
    camera: { position_m: [r(s.at[0]), r(y), r(s.at[2])], ground_m: r(p.y0), eye_height_m: s.at[1], forward: f.map((v) => r(v, 5)), compass_deg: r((((Math.atan2(f[0], -f[2]) / R + GRID_ROTATION_DEG) % 360) + 360) % 360, 2), pitch_deg: r(pitch), lat: r(lat, 6), lon: r(lon, 6) },
    game: { setCamera: [r(s.at[0]), r(y), r(s.at[2]), r(p.yaw), r(pitch)], note: '__T74.setCamera(x, y, z, yaw, pitch), degrees; camera.fov 60' },
    unreal: { location_cm: [r(s.at[0] * 100, 1), r(s.at[2] * 100, 1), r(y * 100, 1)], rotation_deg: { pitch: r(pitch), yaw: r(Math.atan2(f[2], f[0]) / R), roll: 0 }, field_of_view_deg: r(HFOV) },
    date, time: s.time, utc_offset_h: -4, weather: s.weather,
    sun: { azimuth_true_north_deg: r(sun.azimuth, 2), elevation_deg: r(sun.elevation, 2), unreal_directional_light_deg: { pitch: r(-sun.elevation), yaw: r(Math.atan2(Math.cos(g), -Math.sin(g)) / R) } },
    placed: [...(s.car ? [{ kind: 'car', class: s.car.cls, ...at(s.car.at as [number, number]), unreal_yaw_deg: r(Math.atan2(-Math.cos(s.car.yaw * R), -Math.sin(s.car.yaw * R)) / R) }] : []), ...(s.horse ? [{ kind: 'horse', ...at(s.horse.at as [number, number]) }] : []), ...(s.people ?? []).map((q) => ({ kind: 'person', ...at(q.at as [number, number]), note: 'faces the camera' }))],
    ...(s.room ? { room: s.room } : {}),
  };
});
fs.writeFileSync('docs/look/views.json', JSON.stringify({
  about: 'The look critic\'s views, engine independent. Lead view first. Read docs/look/TARGETS.md for brightness, reflectance and color.',
  frame: { width: W, height: H, vertical_fov_deg: VFOV, horizontal_fov_deg: r(HFOV), note: 'three.js takes the vertical one' },
  world: { unit: 'meter', axes: '+X grid east (toward the East River), +Y up, -Z grid north (uptown)', origin: { what: 'north tip of the Flatiron Building', lat: ORIGIN_LAT, lon: ORIGIN_LON }, grid_rotation_deg: GRID_ROTATION_DEG, grid_note: 'uptown is this many degrees clockwise of true north', to_unreal: 'X = x*100, Y = z*100, Z = y*100 (cm); yaw 0 looks along +X, 90 along +Y (downtown). A directional light set to unreal_directional_light_deg shines the way the sun does; below the horizon (negative elevation) it is off' },
  source: 'integration 044040817 (browser reference build c96fa64fc); positions of placed cars, people and the horse are on the ground at that point',
  views,
}, null, 1) + '\n');
console.log(`${views.length} views, horizontal fov ${r(HFOV)}`);
