import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/landmark.js';
import { knownLandmark } from '../functions/api/landmark-profiles.js';

test('Kuala Lumpur returns the twin towers for both city entries and existing landmark pins', async () => {
  const cases = [
    [3.14,101.69],
    [3.1412,101.6865],
    [3.1412,101.6865,'osm/31376/1016874'],
    [3.14,101.69,'osm/31419/1016917'],
    [3.1412,101.6865,'osm/31578/1017116'],
  ];
  for (const [lat,lon,id] of cases) {
    const url = new URL('https://example.test/api/landmark');
    url.search = new URLSearchParams({lat,lon,...(id && {id})});
    const response = await onRequestGet({request:new Request(url)});
    assert.equal(response.status,200);
    const model = await response.json();
    assert.equal(model.label,'Petronas Twin Towers');
    assert.equal(model.source,'procedural');
    assert.equal(model.id,'osm/31578/1017116');
    assert.ok(model.parts.length <= 48);
    assert.equal(model.parts.filter(part => part.height === 452).length,2);
    assert.ok(model.parts.some(part => part.minHeight === 165 && part.height === 174));
  }
});

test('KLCC override stays within Kuala Lumpur and respects unrelated pins', () => {
  assert.equal(knownLandmark(3.1068,101.6067),null);
  assert.equal(knownLandmark(3.1412,101.6865,'osm/999/999'),null);
});
