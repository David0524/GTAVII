/** The words and sums of the travel screen (screens/Travel.ts). */
import type { TravelOffer, TravelStop } from '../shared/uiHost';
import { money } from './util';

export const mins = (m: number) => `${Math.max(1, Math.round(m))} min`;
/** Under a dollar the signs of 1974 say cents. */
export const fare = (c: number) => (c < 100 ? `${c}¢` : `$${(c / 100).toFixed(2)}`);

/** The line under the heading: what it costs and what you have for it. */
export function purse(o: TravelOffer, cash: number): string {
  if (o.mode === 'cab') return `You have ${money(cash)}`;
  if (o.tokens) return `You have ${o.tokens === 1 ? 'one token' : `${o.tokens} tokens`}`;
  return `Token ${fare(o.tokenCents ?? 35)}. You have ${money(cash)}`;
}
/** Why this stop can't be ridden to, or null: the money is the only thing the screen itself knows about. */
export function cantRide(o: TravelOffer, s: TravelStop, cash: number): string | null {
  if (s.blocked) return s.blocked;
  if (o.mode === 'subway' && o.tokens) return null;
  const c = o.mode === 'subway' ? o.tokenCents ?? 35 : s.cents;
  return cash * 100 + 1e-6 >= c ? null : `That takes ${fare(c)}. You're short.`;
}

/** 6:05 PM */
export function hour(minutes: number) { const m = ((Math.floor(minutes) % 1440) + 1440) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
