import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { Game } from '../game/game/Game.js';
import { ColliderWorld } from '../game/core/Collision.js';
import { Enemy } from '../game/entities/Enemy.js';

function makeLevel() {
  return { group: new THREE.Group(), colliders: new ColliderWorld(), interactables: [], doors: [], items: [] };
}

function makePlayer() {
  return {
    position: new THREE.Vector3(2, 0, 11.5),
    crouching: false,
    velocity: new THREE.Vector3(),
    hasLineOfSight: () => true,
    update: () => {}
  };
}

function makeGame(overrides = {}) {
  const level = makeLevel();
  const player = makePlayer();
  const game = new Game({ level, player, audio: {}, onRequestCar: (callback) => callback(), ...overrides });
  game.start('normal');
  game.setEnemyList([]);
  game.setSlendrina(null);
  return { game, level, player };
}

test('the night ends the run', () => {
  const { game } = makeGame();
  game.timeLeft = 0.005;
  game.update(0.05);
  assert.equal(game.phase, 'lost');
  assert.equal(game.loseReason, 'night');
});

test('damage accumulates until the player is caught', () => {
  const { game } = makeGame();
  game.takeDamage(1);
  assert.equal(game.health, 4);
  game.takeDamage(4);
  assert.equal(game.phase, 'lost');
  assert.equal(game.loseReason, 'caught');
});

test('the security code opens the front door', () => {
  const { game, level } = makeGame();
  const door = { locked: true, unlocked: false };
  level.frontDoor = door;
  game.inventory.add('code');
  assert.equal(game.submitCode('123'), false);
  assert.equal(door.unlocked, false);
  assert.equal(game.submitCode('482'), true);
  assert.equal(door.unlocked, true);
});

test('opening the unlocked front door wins the run', () => {
  const { game, level } = makeGame();
  const door = { id: 'front', locked: true, unlocked: true, open: false, applyOpen: () => {}, userData: { door: true } };
  level.frontDoor = door;
  game.activateDoor(door);
  assert.equal(door.open, true);
  assert.equal(game.phase, 'won');
  assert.equal(game.escapeRoute, 'door');
});

test('a complete car kit enables the escape', () => {
  const { game } = makeGame();
  for (const part of ['battery', 'sparkPlug', 'wrench', 'enginePart']) game.inventory.add(part);
  game.inventory.add('gasoline');
  game.inspectCar();
  assert.equal(game.carComplete, true);
  assert.equal(game.phase, 'won');
  assert.equal(game.escapeRoute, 'car');
});

test('a missing part keeps the car locked', () => {
  const { game } = makeGame();
  game.inventory.add('battery');
  game.inventory.add('gasoline');
  game.inspectCar();
  assert.equal(game.carComplete, false);
  assert.equal(game.phase, 'playing');
});

test('picking an item hides its mesh and fills an inventory slot', () => {
  const { game, level } = makeGame();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2));
  mesh.userData.itemId = 'key';
  mesh.visible = true;
  level.interactables.push(mesh);
  game.pickUp('key', mesh);
  assert.equal(game.inventory.has('key'), true);
  assert.equal(mesh.visible, false);
  assert.equal(game.held, null);
});

test('a full inventory refuses new loot', () => {
  const { game } = makeGame();
  for (let index = 0; index < 8; index += 1) game.inventory.add('key');
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2));
  mesh.userData.itemId = 'battery';
  let message = '';
  game.onToast = (text) => { message = text; };
  const accepted = game.pickUp('battery', mesh);
  assert.equal(accepted, false);
  assert.match(message, /full/i);
});

test('dropping an item frees the slot and updates the car kit', () => {
  const { game } = makeGame();
  game.inventory.add('battery');
  game.inventory.add('gasoline');
  assert.equal(game.carKit.parts.length, 2);
  game.dropItem('battery');
  assert.equal(game.carKit.parts.length, 1);
});

test('an enemy close enough to sense the player begins a chase', () => {
  const { game, player } = makeGame();
  const enemy = new Enemy({
    id: 'granny',
    name: 'Granny',
    position: new THREE.Vector3(player.position.x, 0, player.position.z - 1),
    yaw: Math.PI,
    colliders: new ColliderWorld(),
    stats: { speed: 1.4, maxHealth: 3 }
  });
  game.setEnemyList([enemy]);
  game.update(0.05);
  assert.equal(enemy.state, 'chase');
});

test('hiding near a spot can be entered and left', () => {
  const { game } = makeGame();
  const spot = new THREE.Group();
  spot.position.set(2, 0, 11.5);
  spot.userData = { hideSpot: true };
  game.level.interactables.push(spot);
  game.toggleHide();
  assert.equal(game.hidden, true);
  game.toggleHide();
  assert.equal(game.hidden, false);
});

test('hiding recovers focus but stops movement', () => {
  const { game, player } = makeGame();
  game.hidden = true;
  game.hideSpot = { position: new THREE.Vector3(2, 0, 11.5) };
  game.sanity = 0.2;
  player.velocity.set(1, 0, 1);
  game.update(0.5);
  assert.equal(player.velocity.length(), 0);
  assert.ok(game.sanity > 0.2);
});
