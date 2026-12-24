/** The news the player made: the week's notable acts written up for the front page (src/ui/news/PlayerNews.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PlayerNews, type NewsTemplates } from '../src/ui/news/PlayerNews';

const templates = JSON.parse(fs.readFileSync('src/ui/data/news_templates.json', 'utf8')) as NewsTemplates;
function fakeHost() {
  const on: Record<string, ((e: unknown) => void)[]> = {};
  const state = { date: '1974-06-21', minutes: 22 * 60, district: 'Tenderloin', crossing: 'W 29th St & 8th Ave' };
  const host = {
    on: (k: string, f: (e: unknown) => void) => { (on[k] ??= []).push(f); },
    clock: () => ({ date: state.date, minutes: state.minutes }),
    location: () => ({ district: state.district, crossing: state.crossing }),
    party: () => [{ id: 'char.teddy_arce', name: 'Teddy Arce', short: 'Teddy' }],
  };
  const emit = (k: string, e: unknown) => (on[k] ?? []).forEach((f) => f(e));
  return { host: host as never, emit, state };
}

test('a killing leads the week; shots on one corner the same night are one story', () => {
  const { host, emit } = fakeHost();
  const n = new PlayerNews(host, () => templates);
  for (let i = 0; i < 4; i++) emit('hit', { target: 'npc.a', region: 'torso', damage: 20, byPlayer: true, onPlayer: false });
  emit('hit', { target: 'npc.b', region: 'head', damage: 90, byPlayer: true, onPlayer: false, killed: true });
  assert.equal(n.events.filter((e) => e.kind === 'shooting').length, 1);
  assert.equal(n.events.find((e) => e.kind === 'shooting')!.n, 4);
  const st = n.stories('1974-06-23');
  assert.equal(st.length, 2);
  assert.match(st[0].head, /dead|Slaying/);
  assert.ok(!/\{\w+\}/.test(st[0].body + st[1].body), 'every field filled');
});

test('a chase that ends without an arrest is news; one that ends in custody is an arrest', () => {
  const { host, emit } = fakeHost();
  const n = new PlayerNews(host, () => templates);
  emit('heat', { phase: 'pursuit' }); emit('heat', { phase: 'lost' }); emit('heat', { phase: 'none' });
  assert.deepEqual(n.events.map((e) => e.kind), ['chase']);
  emit('heat', { phase: 'pursuit' }); emit('arrested', { lead: 'char.teddy_arce', station: { name: 'Midtown South' } }); emit('heat', { phase: 'none' });
  assert.deepEqual(n.events.map((e) => e.kind), ['chase', 'arrest']);
  assert.match(n.stories('1974-06-22').map((s) => s.body).join(' '), /Teddy Arce/);
});

test('a deed is in the paper for three days from the next morning; the morning after a job its story comes first', () => {
  const { host, emit, state } = fakeHost();
  const n = new PlayerNews(host, () => templates);
  state.date = '1974-06-01'; emit('hit', { target: 'x', region: 'torso', damage: 90, byPlayer: true, onPlayer: false, killed: true });
  assert.equal(n.stories('1974-06-21').length, 0);
  state.date = '1974-06-20'; emit('heat', { phase: 'pursuit' }); emit('heat', { phase: 'none' });
  const issue = { id: 'news.w01', date: '1974-06-21', masthead: 'm', price: '15¢', edition: 'Late', headline: 'H', deck: 'D', stories: [{ head: 'Theirs', body: 'b' }], number: { date: '', digits: '', source: '' }, races: [], chopList: [], ads: [] };
  const m = n.merge(issue)!;
  assert.equal(m.stories[0].head, 'Theirs');
  assert.equal(n.merge({ ...issue, stories: [{ head: 'A line', body: '' }] })!.stories[1].head, 'A line'); // else his story leads the columns
  assert.equal(n.stories('1974-06-20').length, 0); assert.equal(n.stories('1974-06-23').length, 1); assert.equal(n.stories('1974-06-24').length, 0);
  assert.equal(m.stories.length, 2);
});

test("the paper's display date works as well as an ISO date", () => {
  const { host, emit } = fakeHost();
  const n = new PlayerNews(host, () => templates);
  emit('hit', { target: 'x', region: 'torso', damage: 90, byPlayer: true, onPlayer: false, killed: true });
  assert.equal(n.stories('Saturday, June 22, 1974').length, 1);
});
