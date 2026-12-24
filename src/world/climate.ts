/**
 * What the sky does, day by day: the real summer of 1974 over New York, hour by hour (weather, 2026-12-24). Pure: tests/climate.test.ts.
 *
 * summer1974.json holds NOAA's hourly observations at LaGuardia and Central Park's daily highs and lows (tools/weather/climate.py). So it
 * thunders on the afternoon of June 21, June 23 rains out, the first July weeks are hot and hazy, August 17 brings three inches in an evening.
 * Every game sees the same summer; the hour a change falls in is the record's, the minute is ours. This sets `worldClock.weather` and how hard
 * it rains; everything else follows from those (world/weather.ts, storm.ts, air.ts). A running mission may order its own weather; when it ends the
 * day's own comes back over some minutes. Whoever else sets worldClock.weather keeps it for three game hours.
 */
import DATA from './summer1974.json';
import type { Clouds } from './air';
import { stepWeather, type WeatherKind } from './weather';

const DAYS = DATA.days as unknown as [sky: string, rain: string, vis: string, wind: string, high: number, low: number][];
const DAY0 = Date.parse(`${DATA.from}T00:00:00Z`) / 864e5, STORY0 = 6, STORY = 74; // June 21 to September 2
export interface Sky { kind: WeatherKind; clouds: Clouds; /** 0..1 how hard, while it rains */ rain: number; thunder: boolean; /** how far one sees, metres */ sight: number; /** m/s */ wind: number; /** the day's high, F */ high: number }

/** the record's day for a game date; dates outside it live through the story's summer again */
const dayAt = (n: number) => DAYS[n >= 0 && n < DAYS.length ? n : STORY0 + ((((n - STORY0) % STORY) + STORY) % STORY)];
const number = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / 864e5) - DAY0;
const hourOf = (n: number, h: number, row: 0 | 1 | 2 | 3) => (h < 0 ? dayAt(n - 1)[row][h + 24] : h > 23 ? dayAt(n + 1)[row][h - 24] : dayAt(n)[row][h]);
const DRY = 'chbo';
/** an hour's sky; a single odd hour between two alike is an observer's rounding, not a change of weather */
const skyOf = (n: number, h: number): string => {
  const k = hourOf(n, h, 0), a = hourOf(n, h - 1, 0), b = hourOf(n, h + 1, 0);
  return DRY.includes(k) && a === b && DRY.includes(a) ? a : k;
};
/** minutes by which the change at the top of hour `h` comes early or late */
const shift = (n: number, h: number) => { let s = Math.imul(n * 24 + h, 2654435761); s ^= s >>> 15; s = Math.imul(s, 0x85ebca6b); return (((s ^ (s >>> 13)) >>> 0) % 41) - 20; };

export function skyAt(date: string, minutes: number): Sky {
  const n = number(date); let h = Math.floor(minutes / 60); const m = minutes - h * 60;
  if (m < shift(n, h)) h--; else if (m - 60 >= shift(n, h + 1)) h++;
  const k = skyOf(n, h), wet = (x: string) => x === 'r' || x === 't';
  // the deck closes before the first drop falls: the last forty minutes at least
  const soon = !wet(k) && wet(skyOf(n, h + 1)) && minutes - h * 60 > 20 + shift(n, h + 1);
  const f = Math.min(1, Math.max(0, minutes / 60 - Math.floor(minutes / 60))), H = Math.floor(minutes / 60), v = (x: number) => Math.max(1, parseInt(hourOf(n, x, 2), 36)) * 800;
  return {
    kind: wet(k) ? 'rain' : k === 'o' || soon ? 'overcast' : 'clear', clouds: k === 'c' ? 'clear' : k === 'h' ? 'high' : 'broken', thunder: k === 't',
    rain: wet(k) ? Math.max(3, Number(hourOf(n, h, 1))) / 9 : 0, sight: v(H) * (1 - f) + v(H + 1) * f, wind: parseInt(hourOf(n, H, 3), 36), high: dayAt(n)[4],
  };
}
/** a hot day on which one could not see seven kilometres at noon: about one in ten that summer. Only these are hazy */
const muggy = (n: number) => dayAt(n)[4] >= 90 && [10, 13, 16].some((h) => parseInt(hourOf(n, h, 2), 36) < 9);
/** The dry air's extinction per metre. Ordinary days are clear whatever the airport logged (it wrote down smoke and haze on most of them; the owner
 *  saw dust in the air); thin high cloud and gray days have a little more; the few muggy ones follow the record */
let airSeen = '', airWas = 0;
export function airAt(date: string, minutes: number): number {
  const key = date + Math.floor(minutes); if (key === airSeen) return airWas; airSeen = key; return (airWas = airNow(date, minutes));
}
function airNow(date: string, minutes: number): number {
  const s = skyAt(date, minutes), near = (c: number, w: number) => Math.exp(-(((minutes / 60 - c) / w) ** 2)), rush = 0.3e-4 * Math.min(1, near(8.4, 1.4) + near(17.8, 1.9));
  if (muggy(number(date))) return Math.min(2.5e-4, Math.max(1.9e-4, (0.35 * 3.9) / s.sight) + rush); // (oversight's cap: heat shows by light and shimmer, not by a veil)
  return (s.kind !== 'clear' ? 1.5e-4 : s.clouds === 'high' ? 1.5e-4 : 1.05e-4) + rush;
}
/** 0..1 how hot the day is, for the shimmer over the road */
export const heatOf = (high: number): number => Math.min(1, Math.max(0, (high - 86) / 8));

/** For the paper: what the day will bring, in its own words. The forecast of 1974 was good for a day, so it is simply right. */
export function forecast(date: string): { text: string; high: number; low: number } {
  const n = number(date), d = dayAt(n), H = Array.from({ length: 24 }, (_, h) => skyOf(n, h)), part = (a: number, b: number) => H.slice(a, b), wet = (x: string[]) => x.filter((k) => k === 'r' || k === 't').length;
  const rain = wet(part(6, 24)), storm = part(6, 24).includes('t'), when = wet(part(6, 12)) ? (wet(part(12, 24)) ? '' : ' THIS MORNING') : wet(part(12, 18)) ? ' THIS AFTERNOON' : ' TONIGHT';
  const gray = part(7, 20).filter((k) => k === 'o').length, fair = part(7, 20).filter((k) => k === 'c').length, dim = [9, 12, 15].filter((h) => parseInt(hourOf(n, h, 2), 36) < 9).length >= 2;
  const sky = storm ? `THUNDERSTORMS${when}` : rain >= 8 ? 'RAIN' : rain ? `SHOWERS${when}` : gray >= 8 ? 'CLOUDY' : fair >= 8 ? 'SUNNY' : 'PARTLY CLOUDY';
  return { text: [d[4] >= 90 ? 'HOT' : d[4] >= 84 ? 'WARM' : d[4] < 70 ? 'COOL' : '', dim ? 'HAZY' : '', sky].filter(Boolean).join(', '), high: d[4], low: d[5] };
}

/** how wet the streets are after the last six hours of this sky, for a clock that jumped here (two real seconds a game minute) */
export function wetAt(date: string, minutes: number): number {
  const n = number(date), before = new Date((n + DAY0 - 1) * 864e5).toISOString().slice(0, 10); let s = { rain: 0, wet: 0 };
  for (let m = minutes - 360; m <= minutes; m += 5) { const k = m < 0 ? skyAt(before, m + 1440) : skyAt(date, m); s = stepWeather(s, k.kind, k.rain, 10); }
  return s.wet;
}

/** what the climate does now, for main and the debug handle */
export const climate = { on: true, now: null as Sky | null, wrote: null as WeatherKind | null, held: -1, at: -1, seen: { m: -1, d: '', order: null as readonly string[] | null | undefined } };
/** Per frame while the game runs. `order`: the weathers the running mission allows (its `requires.weather`), if any. */
export function updateClimate(clock: { date: string; minutes: number; weather: WeatherKind }, order: readonly string[] | null | undefined): Sky | null {
  const c = climate; if (!c.on) return (c.now = null);
  // nothing can have changed within one minute of the clock: two compares of a frame's cost in all others
  if (c.now && clock.minutes === c.seen.m && clock.date === c.seen.d && clock.weather === c.wrote && order === c.seen.order) return c.now;
  c.seen = { m: clock.minutes, d: clock.date, order }; const at = number(clock.date) * 1440 + clock.minutes, jump = c.at < 0 || Math.abs(at - c.at) > 5; c.at = at;
  let s = skyAt(clock.date, clock.minutes);
  if (jump) { if (c.held > at + 240 || c.held < at) c.held = -1; } else if (c.wrote !== null && clock.weather !== c.wrote) c.held = at + 180; // somebody else set it
  if (order?.length && !order.includes('any')) {
    if (!order.includes(s.kind)) { const kind = order[0] as WeatherKind; s = { ...s, kind, thunder: false, rain: kind === 'rain' ? 0.7 : 0, clouds: kind === 'clear' && s.kind !== 'clear' ? 'broken' : s.clouds }; }
  } else if (c.held >= at) s = { ...s, kind: clock.weather, thunder: s.thunder && clock.weather === 'rain', rain: clock.weather === 'rain' ? s.rain || 0.7 : 0 };
  clock.weather = c.wrote = s.kind; return (c.now = s);
}
/** keep what the clock says now for this many game minutes (a new game's opening) */
export function holdClimate(clock: { date: string; minutes: number }, minutes: number): void { climate.at = number(clock.date) * 1440 + clock.minutes; climate.held = climate.at + minutes; climate.wrote = null; climate.now = null; }
