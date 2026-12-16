import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RoutePreload, routeVoice } from '../src/ui/map/Route';

const VOICES = { default: 'fare', 'side.baby_cab': 'cabbie' };

test('the route voice is preloaded once when a fare boards, again only when the voice changes (ENGINE_REQUESTS 25)', () => {
  const pre = new RoutePreload();
  const frame = (inVehicle: boolean, companion?: string, quest?: string) => pre.tick(inVehicle ? routeVoice(VOICES, companion, quest) : null);
  assert.equal(frame(false, 'cast.nick'), null, 'on foot: nothing');
  assert.equal(frame(true), null, 'driving alone: nobody speaks, nothing to load');
  assert.equal(frame(true, 'cast.nick'), 'fare', 'the fare boards: load the voice now');
  assert.equal(frame(true, 'cast.nick'), null, 'riding on: no repeat');
  assert.equal(frame(true, 'cast.nick'), null);
  assert.equal(frame(true, 'cast.nick', 'side.baby_cab'), 'cabbie', 'the quest takes the voice: load that one');
  assert.equal(frame(false, 'cast.nick', 'side.baby_cab'), null, 'out of the cab');
  assert.equal(frame(true, 'cast.nick', 'side.baby_cab'), 'cabbie', 'back in: load again before the next turn');
});

test('the HUD sends audio:route_preload before the first route call, and main.ts hands it to audio.preloadRoute', () => {
  const hud = fs.readFileSync(new URL('../src/ui/hud/GameHud.ts', import.meta.url), 'utf8');
  const main = fs.readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  const pre = hud.indexOf("'audio:route_preload'"), call = hud.indexOf('this.turnCallout(p.x');
  assert.ok(pre > 0 && call > pre, 'the preload is sent in the same frame, ahead of the turn call-out');
  assert.match(main, /cue === 'audio:route_preload'[\s\S]{0,400}preloadRoute\?\.\(r\.voice, r\.passenger \?\? companionCast\[0\]\)/, 'same voice and passenger fallback as routeCall');
});
