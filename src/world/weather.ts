/**
 * The one weather state everything shares: how hard it rains and how wet the streets are, both 0..1 and both moving
 * smoothly. worldClock.weather ('clear' | 'overcast' | 'rain') stays the switch missions, saves and the sim set; this
 * follows it. Audio, characters, the ground material, the reflections and the rain itself all read `weather`.
 *
 *   rain   eases to its target in ~15 s (audio's own ramp: the sound and the picture start together)
 *   wet    soaks in over ~90 s of full rain and dries over ~15 min of play. One number is enough for the street: the
 *          ground compares it with its own relief, so high spots dry first and gutters and worn patches last.
 *
 * A clock that jumps (sleep, wait, a mission's start time) dries or soaks the street by the time that passed.
 * Pure (no three): tests/weather.test.ts.
 */
import { worldClock, exactMinutes } from './Clock';

export type WeatherKind = 'clear' | 'overcast' | 'rain';
export interface WeatherState {
  /** 0 none, 0.2 drizzle, 0.5 steady, 1 downpour */
  rain: number;
  /** 0 bone dry .. 1 soaked, water standing in the low spots */
  wet: number;
  /** what `rain` eases to while the weather is 'rain' */
  intensity: number;
}
export const RAIN_RAMP_S = 15, SOAK_S = 90, DRY_S = 900;
/** real seconds per game minute at the default day length: turns a clock jump into the seconds it stood for */
const SECONDS_PER_MINUTE = 2;

export const weather: WeatherState & {
  /** ?wet=0: the streets never get wet and no rain is drawn */
  enabled: boolean;
  /** ?wetness= / ?rain=: held at these values (tests, boards) */
  pinWet: number | null; pinRain: number | null;
  /** how wet the hours before leave the streets, for a clock that jumped (world/climate.ts sets it) */
  history: ((date: string, minutes: number) => number) | null;
} = { rain: 0, wet: 0, intensity: 0.7, enabled: true, pinWet: null, pinRain: null, history: null };

const clamp01 = (x: number) => (x > 0 ? (x < 1 ? x : 1) : 0); // (NaN reads as 0)

/** One step of `dt` seconds. Pure: returns the next rain and wetness. */
export function stepWeather(s: { rain: number; wet: number }, kind: WeatherKind, intensity: number, dt: number): { rain: number; wet: number } {
  const target = kind === 'rain' ? clamp01(intensity) : 0;
  let rain = s.rain + (target - s.rain) * (1 - Math.exp(-dt / (RAIN_RAMP_S / 3)));
  if (Math.abs(rain - target) < 1e-3) rain = target;
  // heavier rain soaks faster; under rain the street never falls below what that rain keeps wet
  const holds = clamp01(rain * 2.5), wet = rain > 0.02 && s.wet < holds
    ? Math.min(holds, s.wet + dt / SOAK_S * (0.35 + 0.65 * rain))
    : Math.max(rain > 0.02 ? holds : 0, s.wet - dt / DRY_S * (kind === 'overcast' ? 0.6 : 1)); // no sun: slower
  return { rain, wet: clamp01(wet) };
}

let lastMin = -1, lastDate = '';
/** Per frame, with real seconds. The first call takes the boot weather (a save, ?weather=) as already settled. */
export function updateWeather(dt: number): void {
  const m = exactMinutes(), w = weather, kind = worldClock.weather;
  if (lastMin < 0) settleWeather(kind);
  else {
    let jump = m - lastMin; if (worldClock.date !== lastDate || jump < 0) jump += 1440;
    const passed = jump > 5 ? jump * SECONDS_PER_MINUTE : dt;
    Object.assign(w, stepWeather(w, kind, w.intensity, passed));
    if (jump > 5 && w.history) w.wet = Math.max(kind === 'rain' ? w.wet : 0, w.history(worldClock.date, m));
  }
  lastMin = m; lastDate = worldClock.date;
  if (w.pinRain !== null) w.rain = w.pinRain;
  if (w.pinWet !== null) w.wet = w.pinWet;
}

/** Straight to where this weather would end up (boot, a new game's opening): rain falling on a street already wet. */
export function settleWeather(kind: WeatherKind): void {
  weather.rain = kind === 'rain' ? weather.intensity : 0;
  weather.wet = kind === 'rain' ? clamp01(weather.rain * 2.5) : 0;
  lastMin = exactMinutes(); lastDate = worldClock.date;
}

export interface WeatherSave { rain: number; wet: number; intensity: number }
export const saveWeather = (): WeatherSave => ({ rain: +weather.rain.toFixed(3), wet: +weather.wet.toFixed(3), intensity: weather.intensity });
/** After the save's clock is applied. `null` / undefined: a save from before this existed; settles from its weather. */
export function loadWeather(s: Partial<WeatherSave> | null | undefined, kind: WeatherKind): void {
  if (!s || typeof s.wet !== 'number') { weather.intensity = 0.7; settleWeather(kind); return; }
  weather.intensity = clamp01(s.intensity ?? 0.7) || 0.7; weather.rain = clamp01(s.rain ?? 0); weather.wet = clamp01(s.wet);
  lastMin = exactMinutes(); lastDate = worldClock.date;
}

/** ?wet=0 (off) · ?wetness=0..1 · ?rain=0..1 (how hard it rains; with ?weather=rain) */
export function weatherParams(p: URLSearchParams): void {
  const num = (k: string) => { const v = p.get(k); return v !== null && v !== '' && Number.isFinite(+v) ? clamp01(+v) : null; };
  weather.enabled = p.get('wet') !== '0';
  weather.pinWet = num('wetness');
  const r = num('rain'); if (r !== null) { weather.intensity = r; weather.pinRain = r; }
}
