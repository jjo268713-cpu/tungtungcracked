import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { Enemy, Slendrina } from '../game/entities/Enemy.js';
import { ColliderWorld } from '../game/core/Collision.js';

function makeEnemy() {
  return new Enemy({
    id: 'granny',
    name: 'Granny',
    position: new THREE.Vector3(5, 0, 5),
    yaw: 0,
    colliders: new ColliderWorld(),
    stats: { speed: 1.4, maxHealth: 3 }
  });
}

function makePlayer(x = 5, z = 5) {
  return {
    position: new THREE.Vector3(x, 0, z),
    crouching: false,
    velocity: new THREE.Vector3(),
    hasLineOfSight: () => true,
    takeDamage: () => {},
    knockback: () => {}
  };
}

test('a nearby noise pulls the enemy out of patrol', () => {
  const enemy = makeEnemy();
  assert.equal(enemy.state, 'patrol');
  enemy.hear({ position: new THREE.Vector3(5, 0, 2), distance: 3, level: 0.5, loud: false }, 0);
  assert.equal(enemy.state, 'hear');
  assert.ok(enemy.hearTimer > 0);
});

test('distant noise is ignored', () => {
  const enemy = makeEnemy();
  enemy.hear({ position: new THREE.Vector3(5, 0, 2), distance: 12, level: 0.5, loud: false }, 0);
  assert.equal(enemy.state, 'patrol');
});

test('direct line of sight starts a chase', () => {
  const enemy = makeEnemy();
  const player = makePlayer(5, 0.5);
  enemy.sense(player, 0);
  assert.equal(enemy.state, 'chase');
  assert.equal(enemy.lastSeen?.z, 0.5);
});

test('an unseen player does not trigger a chase', () => {
  const enemy = makeEnemy();
  const player = { position: new THREE.Vector3(5, 0, 1.5), crouching: false, hasLineOfSight: () => false };
  enemy.sense(player, 0);
  assert.equal(enemy.state, 'patrol');
});

test('a stun interrupts movement', () => {
  const enemy = makeEnemy();
  const player = makePlayer(5, 2);
  enemy.stun(2);
  enemy.update(0.1, 0, player);
  assert.ok(enemy.stunTimer > 1.8);
  assert.equal(enemy.moving, false);
});

test('a patrolling enemy advances toward its waypoint', () => {
  const enemy = makeEnemy();
  const player = makePlayer(5, 5);
  enemy.patrol = [new THREE.Vector3(5, 0, 2)];
  enemy.patrolIndex = 0;
  enemy.update(0.5, 0, player);
  assert.ok(enemy.position.z < 5, `z=${enemy.position.z}`);
  assert.ok(enemy.position.z > 2, `z=${enemy.position.z}`);
});


test('contact damages the player and knocks them back', () => {
  const enemy = makeEnemy();
  let damage = 0;
  let knocked = false;
  const player = makePlayer(5.6, 5);
  player.onDamage = (amount) => { damage += amount; };
  player.knockback = () => { knocked = true; };
  enemy.update(0.1, 0, player);
  assert.equal(damage, 1);
  assert.equal(knocked, true);
});

test('slendrina drifts between anchors and charges when close', () => {
  const slendrina = new Slendrina({
    position: new THREE.Vector3(9, 0, 6),
    anchors: [new THREE.Vector3(10, 0, 6), new THREE.Vector3(11.5, 0, 6)]
  });
  const player = { position: new THREE.Vector3(11.5, 0, 6), crouching: false, takeSlendrina: () => {} };
  slendrina.update(0.2, 0, player);
  assert.ok(slendrina.charge > 0.5);
  assert.ok(slendrina.position.x > 9);
  assert.ok(slendrina.position.x < 10);
});
