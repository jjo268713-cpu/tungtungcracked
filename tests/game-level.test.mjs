import test, { after } from 'node:test';
import assert from 'node:assert/strict';

import * as THREE from '../vendor/three.module.js';

import { installCanvasStub } from './support/canvas-stub.mjs';

const restoreDocument = installCanvasStub();

const { buildLevel } = await import('../game/world/Level.js');

after(() => {
  restoreDocument();
});

test('the level builds a navigable house with doors, props and loot', () => {
  const level = buildLevel();
  assert.ok(level.group.children.length > 20);
  assert.ok(level.colliders.rects.length >= 20);
  assert.equal(level.doors.length, 5);
  assert.equal(level.frontDoor.locked, true);
  assert.equal(level.items.length, 8);
  for (const item of level.items) {
    assert.equal(item.parent, level.group, `item ${item.userData.itemId} is not attached to the scene`);
  }
  assert.equal(level.frontDoor.group.userData.door, level.frontDoor);
  assert.ok(level.car);
});

test('items are placed inside walkable bounds and above the floor', () => {
  const level = buildLevel();
  for (const item of level.items) {
    assert.ok(item.position.y > 0.3, `item ${item.userData.itemId} floats too low`);
    assert.ok(item.position.y < 2.2, `item ${item.userData.itemId} floats too high`);
    assert.ok(item.position.x >= 0 && item.position.x <= 18);
    assert.ok(item.position.z >= 0 && item.position.z <= 12);
  }
});

test('opening a door rotates it out of the doorway', () => {
  const level = buildLevel();
  const door = level.doors[0];
  const closedZ = door.mesh.position.z;
  door.applyOpen(true);
  assert.notEqual(door.mesh.position.z, closedZ);
  door.applyOpen(false);
  assert.equal(door.mesh.position.z, closedZ);
});

test('the front door starts locked and the car sits in the yard', () => {
  const level = buildLevel();
  assert.equal(level.frontDoor.unlocked, false);
  assert.equal(level.frontDoor.locked, true);
  assert.ok(level.car.position.z < 0);
});
