/**
 * HUD pass 3 audit (oversight 2026-12-03): every remaining full screen at iPhone landscape and 1080p, before the rebuild.
 *   npx tsx tools/ui/hud3Shots.ts --port 5235 --out shots/hud3/before
 */
import { capture, type Shot } from './shots';
const S = (name: string, q: string, wait = 1800): Shot => ({ name, q, wait, sizes: ['phone', 'hd'] });
const SHOTS: Shot[] = [
  S('pause_map', 'screen=map&discover=some'), S('pause_pockets', 'screen=pockets'), S('pause_record', 'screen=record'),
  S('settings', 'screen=settings'), S('saves', 'screen=saves&saves=1'),
  { ...S('saves_open', 'screen=saves&saves=1', 2200), act: async (p) => { await p.evaluate("document.querySelector('.sv-row:not(.empty) .sv-hit')?.click()"); await p.waitForTimeout(500); } },
  S('shop', 'screen=shop&shop=fence'), S('clothes', 'screen=clothes&shop=tailor'),
  S('paper', 'screen=paper'), S('leads', 'screen=leads'), S('home', 'screen=home'), S('cars', 'screen=cars'),
  { ...S('pocketbook_people', 'screen=pockets', 2200), act: async (p) => { await p.evaluate("[...document.querySelectorAll('.t74-subtabs button')].find((b) => /pocketbook/i.test(b.textContent ?? ''))?.click()"); await p.waitForTimeout(600); } },
  { ...S('pocketbook_jobs', 'screen=pockets', 2200), act: async (p) => { await p.evaluate("[...document.querySelectorAll('.t74-subtabs button')].find((b) => /pocketbook/i.test(b.textContent ?? ''))?.click()"); await p.waitForTimeout(400); await p.evaluate("[...document.querySelectorAll('.pb-tab')][1]?.click()"); await p.waitForTimeout(400); } },
  { ...S('pocketbook_addresses', 'screen=pockets&discover=some', 2200), act: async (p) => { await p.evaluate("[...document.querySelectorAll('.t74-subtabs button')].find((b) => /pocketbook/i.test(b.textContent ?? ''))?.click()"); await p.waitForTimeout(400); await p.evaluate("[...document.querySelectorAll('.pb-tab')][2]?.click()"); await p.waitForTimeout(400); } },
  { ...S('pocketbook_delphine', 'screen=pockets&lead=char.delphine_moore', 2200), act: async (p) => { await p.evaluate("[...document.querySelectorAll('.t74-subtabs button')].find((b) => /pocketbook/i.test(b.textContent ?? ''))?.click()"); await p.waitForTimeout(600); } },
  { ...S('pocketbook_nick', 'screen=pockets&lead=char.nick_varelas', 2200), act: async (p) => { await p.evaluate("[...document.querySelectorAll('.t74-subtabs button')].find((b) => /pocketbook/i.test(b.textContent ?? ''))?.click()"); await p.waitForTimeout(600); } },
  // item 5: the map legend drawer (phone) and Set/Remove waypoint
  S('map_wp', 'screen=map&discover=some'),
  { ...S('map_drawer', 'screen=map&discover=some'), act: async (p) => { await p.evaluate("document.querySelector('.ms-pull')?.click()"); await p.waitForTimeout(400); } },
  { ...S('map_place', 'screen=map&discover=some&waypoint=0'), act: async (p) => { await p.evaluate("const pl = window.__UI.model.discovery.known().find((q) => /flatiron/i.test(q.name)) ?? window.__UI.model.discovery.known()[0]; window.__UI.ui.mapScreen.map.onSelect({ place: pl });"); await p.waitForTimeout(400); } },
  { ...S('map_place_set', 'screen=map&discover=some&waypoint=0'), act: async (p) => { await p.evaluate("const pl = window.__UI.model.discovery.known().find((q) => /flatiron/i.test(q.name)) ?? window.__UI.model.discovery.known()[0]; window.__UI.ui.mapScreen.map.onSelect({ place: pl });"); await p.waitForTimeout(300); await p.evaluate("[...document.querySelectorAll('.t74-card .acts button')].find((b) => /set waypoint/i.test(b.textContent ?? ''))?.click()"); await p.waitForTimeout(300); await p.evaluate("const pl = window.__UI.model.discovery.known().find((q) => /flatiron/i.test(q.name)) ?? window.__UI.model.discovery.known()[0]; window.__UI.ui.mapScreen.map.onSelect({ place: pl });"); await p.waitForTimeout(400); } },
  // item 6: settings, slider bars and the live preview line
  { ...S('settings_subs', 'screen=settings'), act: async (p) => { await p.evaluate("document.querySelector('.st-groups button[data-g=\"Subtitles\"]')?.click()"); await p.waitForTimeout(400); await p.evaluate("document.querySelectorAll('.st-rows .t74-row')[2]?.dispatchEvent(new MouseEvent('mouseenter'))"); await p.waitForTimeout(300); } },
  { ...S('settings_display', 'screen=settings'), act: async (p) => { await p.evaluate("document.querySelector('.st-groups button[data-g=\"Graphics\"]')?.click()"); await p.waitForTimeout(400); await p.evaluate("document.querySelectorAll('.st-rows .t74-row')[3]?.dispatchEvent(new MouseEvent('mouseenter'))"); await p.waitForTimeout(300); } },
  { ...S('settings_touch', 'screen=settings'), act: async (p) => { await p.evaluate("document.querySelector('.st-groups button[data-g=\"Mouse and touch\"]')?.click()"); await p.waitForTimeout(400); await p.evaluate("document.querySelectorAll('.st-rows .t74-row')[3]?.dispatchEvent(new MouseEvent('mouseenter'))"); await p.waitForTimeout(300); } },
  { ...S('settings_controls', 'screen=settings'), act: async (p) => { await p.evaluate("document.querySelector('.st-groups button[data-g=\"Controls\"]')?.click()"); await p.waitForTimeout(400); await p.evaluate("document.querySelectorAll('.st-rows .t74-row')[4]?.dispatchEvent(new MouseEvent('mouseenter'))"); await p.waitForTimeout(300); } },
  S('title', 'screen=title'), S('loading', 'screen=title&load=0.64'),
];
const only = process.env.ONLY?.split(',');
await capture(only ? SHOTS.filter((s) => only.some((o) => s.name.startsWith(o))) : SHOTS);
process.exit(0);
