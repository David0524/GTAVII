/** The table of the crowd's walks is one texture. Wider or taller than a graphics card takes, it is refused whole and every body in the
 *  street vanishes, with nothing but a console warning (24 Dec: High, 90 people, captured walks). 8192 is what every WebGL2/WebGPU card does. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlasCols } from '../src/characters/crowd/CrowdRenderer';
import { ATLAS_ROWS } from '../src/characters/crowd/crowdMaterial';
import { NB } from '../src/characters/crowd/bake';

test('the walk table fits every graphics card, up to 300 bodies', () => {
  assert.ok(ATLAS_ROWS <= 8192, `${ATLAS_ROWS} rows`);
  assert.ok(atlasCols(300) * NB * 3 <= 8192, `${atlasCols(300) * NB * 3} wide`);
});
