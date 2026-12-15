import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PLAYER_RADIUS,
  circleRectOverlap,
  hasLineOfSight,
  segmentIntersectsRect,
  ColliderWorld
} from '../game/core/Collision.js';

test('circle/rectangle overlap handles corners and containment', () => {
  const rect = { minX: 0, maxX: 2, minZ: 0, maxZ: 2 };
  assert.equal(circleRectOverlap(1, 1, 0.1, rect), true);
  assert.equal(circleRectOverlap(2.1, 2.1, 0.1, rect), false);
  assert.equal(circleRectOverlap(2.05, 1, 0.1, rect), true);
});

test('segment intersection detects wall crossings', () => {
  const wall = { minX: 1, maxX: 1.25, minZ: -1, maxZ: 3 };
  assert.equal(segmentIntersectsRect(0, 1, 2, 1, wall), true);
  assert.equal(segmentIntersectsRect(0, 4, 2, 4, wall), false);
  assert.equal(segmentIntersectsRect(0, 0.5, 2, 0.5, wall), true);
});

test('line of sight is blocked by registered rectangles', () => {
  const world = new ColliderWorld();
  const wall = world.add({ minX: 1, maxX: 1.25, minZ: -1, maxZ: 3 });
  assert.equal(hasLineOfSight(world, 0, 1, 2, 1), false);
  assert.equal(hasLineOfSight(world, 0, 4, 2, 4), true);
  world.remove(wall);
  assert.equal(hasLineOfSight(world, 0, 1, 2, 1), true);
});

test('moveTo slides along walls instead of passing through them', () => {
  const world = new ColliderWorld();
  const wall = world.add({ minX: 2, maxX: 2.25, minZ: 0, maxZ: 4 });
  const result = world.moveBy({ x: 2.1, z: 2 }, 0.1, 0, PLAYER_RADIUS);
  assert.ok(result.x <= 2 - PLAYER_RADIUS + 1e-6, `x=${result.x}`);
  assert.equal(result.z, 2);
});

test('moveTo resolves z movement independently', () => {
  const world = new ColliderWorld();
  const wall = world.add({ minX: -1, maxX: 3, minZ: 2, maxZ: 2.25 });
  const result = world.moveBy({ x: 1, z: 2.1 }, 0, 0.1, PLAYER_RADIUS);
  assert.ok(result.z <= 2 - PLAYER_RADIUS + 1e-6, `z=${result.z}`);
  assert.equal(result.x, 1);
});
