import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepShaders } from '../src/render/keepShaders';

/** three's NodeManager as far as it matters here */
function manager() {
  const data = new Map<object, any>(), cache = new Map<unknown, any>();
  const n = {
    nodeBuilderCache: cache, built: 0,
    get: (o: object) => { let d = data.get(o); if (!d) data.set(o, (d = {})); return d; },
    getForRenderCacheKey: (o: any) => o.key,
    use(o: any) { const d = n.get(o); let s = cache.get(o.key); if (!s) { n.built++; cache.set(o.key, (s = { usedTimes: 0 })); } s.usedTimes++; d.nodeBuilderState = s; return s; },
    delete(o: any) { if (o.isRenderObject) { const s = n.get(o).nodeBuilderState; if (s && --s.usedTimes === 0) cache.delete(o.key); } return data.delete(o); },
  };
  return n;
}
const ro = (key: number) => ({ isRenderObject: true, key });

test('a shader whose last user leaves is used again by the next, not built again', () => {
  const n = manager(), k = keepShaders({ _nodes: n } as any, 4), a = ro(1), b = ro(1);
  const s = n.use(a); n.delete(a); assert.equal(k.size, 1);
  assert.equal(n.use(b), s); assert.equal(n.built, 1); assert.equal(s.usedTimes, 1);
  n.delete(b); assert.equal(k.size, 1); assert.equal(k.reused, 1); assert.equal(s.usedTimes, 0);
});
test('only the newest unused ones stay, and one in use is never dropped', () => {
  const n = manager(), k = keepShaders({ _nodes: n } as any, 2), a = ro(1);
  n.use(a); n.delete(a); const again = ro(1); n.use(again); // idle's oldest entry is in use again
  for (const i of [2, 3, 4, 5]) { const o = ro(i); n.use(o); n.delete(o); }
  assert.deepEqual([...n.nodeBuilderCache.keys()].sort(), [1, 4, 5]); assert.equal(k.size, 2);
  k.clear(); assert.deepEqual([...n.nodeBuilderCache.keys()], [1]);
});
test('data of other objects, and render objects without a shader, are deleted as before', () => {
  const n = manager(), k = keepShaders({ _nodes: n } as any, 2), x = {}; n.get(x);
  assert.equal(n.delete(x), true); n.delete(ro(9)); assert.equal(k.size, 0); assert.equal(n.nodeBuilderCache.size, 0);
});
