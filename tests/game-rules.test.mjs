import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CAR_PARTS,
  DIFFICULTIES,
  Inventory,
  SECURITY_CODE,
  codeMatches,
  hasCompleteCarKit,
  missingCarParts,
  nextHitState,
  normalizeDifficulty
} from '../game/game/Rules.js';

test('inventory fills slots and reports contents', () => {
  const inventory = new Inventory(4);
  assert.equal(inventory.add('key'), true);
  assert.equal(inventory.add('code'), true);
  assert.equal(inventory.add('key'), true);
  assert.equal(inventory.add('carKey'), true);
  assert.equal(inventory.add('battery'), false, 'capacity should prevent overflow');
  assert.equal(inventory.countOf('key'), 2);
  assert.equal(inventory.has('carKey'), true);
  assert.equal(inventory.remove('key'), 1);
  assert.equal(inventory.countOf('key'), 1);
});

test('inventory serializes only occupied slots', () => {
  const inventory = new Inventory(3);
  inventory.load(['key', 'code', null, 'battery']);
  assert.deepEqual(inventory.serialize(), ['key', 'code']);
});

test('car kit detection lists missing parts', () => {
  const inventory = new Inventory(8);
  inventory.add('battery');
  inventory.add('wrench');
  assert.deepEqual(missingCarParts(inventory), ['gasoline', 'sparkPlug', 'enginePart']);
  assert.equal(hasCompleteCarKit(inventory), false);
  for (const part of CAR_PARTS) inventory.add(part);
  assert.equal(hasCompleteCarKit(inventory), true);
});

test('security code comparison ignores non-digits', () => {
  assert.equal(codeMatches(SECURITY_CODE), true);
  assert.equal(codeMatches('4-8-2'), true);
  assert.equal(codeMatches('483'), false);
  assert.equal(codeMatches(''), false);
});

test('hit state marks the final hit', () => {
  assert.deepEqual(nextHitState(3, 5), { hits: 4, exhausted: false });
  assert.deepEqual(nextHitState(4, 5), { hits: 5, exhausted: true });
});

test('difficulty normalization and tuning', () => {
  assert.equal(normalizeDifficulty('hard'), 'hard');
  assert.equal(normalizeDifficulty('nonsense'), 'normal');
  assert.ok(DIFFICULTIES.extreme.speed > DIFFICULTIES.easy.speed);
  assert.ok(DIFFICULTIES.easy.maxHits > DIFFICULTIES.extreme.maxHits);
});
