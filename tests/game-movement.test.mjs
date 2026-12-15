import test, { after } from 'node:test';
import assert from 'node:assert/strict';

import * as THREE from '../vendor/three.module.js';
import { installCanvasStub } from './support/canvas-stub.mjs';
import { Player } from '../game/entities/Player.js';

const restoreDocument = installCanvasStub();
const { buildLevel } = await import('../game/world/Level.js');

after(() => {
  restoreDocument();
});

function makePlayer(x, z, yaw = 0) {
  const level = buildLevel();
  const player = new Player(new THREE.PerspectiveCamera(72, 1, 0.08, 90), {
    startX: x,
    startZ: z,
    colliders: level.colliders
  });
  player.yaw = yaw;
  player.setCameraHeight();
  return { player, level };
}

test('walking forward moves the player along the view direction', () => {
  const { player } = makePlayer(1.4, 11.4, 0);
  player.addKey('KeyW');
  player.update(0.1);
  assert.ok(player.position.z < 11.4, `z=${player.position.z}`);
  assert.ok(player.position.z > 11.2, `z=${player.position.z}`);
});

test('a wall stops forward movement instead of letting the player through', () => {
  const { player } = makePlayer(1.4, 11.55, Math.PI);
  player.addKey('KeyW');
  player.update(0.1);
  assert.ok(player.position.z <= 11.556, `z=${player.position.z}`);
  assert.ok(player.position.z >= 11.549, `z=${player.position.z}`);
});

test('diagonal movement slides along the bed instead of clipping it', () => {
  const { player } = makePlayer(1.4, 11.4, 0);
  player.addKey('KeyW');
  player.addKey('KeyD');
  player.update(0.1);
  assert.ok(player.position.z < 11.4);
  assert.ok(player.position.x <= 1.59, `x=${player.position.x}`);
});

test('looking adjusts yaw and pitch', () => {
  const { player } = makePlayer(1.4, 11.4, 0);
  player.rotate(0.2, 0.1);
  assert.ok(player.yaw > 0);
  assert.ok(player.pitch > 0);
  player.rotate(0, 10);
  assert.ok(player.pitch <= Math.PI * 0.49);
});

test('crouching slows the player down', () => {
  const standing = makePlayer(1.4, 11.4, 0);
  standing.player.addKey('KeyW');
  standing.player.update(0.1);
  const crouching = makePlayer(1.4, 11.4, 0);
  crouching.player.crouching = true;
  crouching.player.addKey('KeyW');
  crouching.player.update(0.1);
  assert.ok(crouching.player.position.z > standing.player.position.z);
});
