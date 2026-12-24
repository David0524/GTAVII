/** The day's paper from narrative's files (news/edition.ts does the editing). */
import type { UiHost } from '../../shared/uiHost';
import PAPERS from '../../../content/newspapers.json';
import NEXT from '../../../content/next_day.json';
import { edition, type NextDay, type Page } from './edition';

const NAMES = { 'biz.evening_dispatch': 'Manhattan Evening Dispatch', 'biz.daily_ticker': 'The Daily Ticker' }; // content/businesses.json (tests/edition.test.ts holds them to it)
const NUMBER = new Map(Object.values(import.meta.glob<{ id: string; number?: number }>('/content/missions/*.json', { import: 'default', eager: true })).filter((m) => m.number).map((m) => [`M${m.number}`, m.id]));
export function todaysPaper(host: UiHost, done: ReadonlyMap<string, string>) { const c = host.clock(); return edition(PAPERS.pages as unknown as Page[], NEXT as unknown as NextDay, NUMBER, NAMES, { date: c.date, minutes: c.minutes, done, flag: (n) => host.flag?.(n), weather: c.weather, tempF: c.tempF }); }
