import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import * as THREE from '../vendor/three.module.js';
import { installCanvasStub, makeContext2D } from './support/canvas-stub.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
dom.window.HTMLCanvasElement.prototype.getContext = () => makeContext2D();

const { AudioEngine } = await import('../game/core/Audio.js');
const { GameSession } = await import('../game/session.js');

function makeSession() {
  const canvas = document.createElement('canvas');
  const container = document.getElementById('app');
  container.replaceChildren();
  const audio = new AudioEngine();
  const renderer = {
    setPixelRatio() {},
    setSize() {},
    render() {},
    dispose() {},
    info: { autoReset: true, reset() {} }
  };
  return new GameSession({ canvas, container, audio, renderer });
}

after(() => {
  dom.window.close();
});

test('the session boots into the start screen and begins a timed run', () => {
  const session = makeSession();
  session.showStart();
  assert.equal(session.game, null);
  assert.equal(document.querySelector('.hud__screen').hidden, false);

  session.begin();
  assert.ok(session.game);
  assert.equal(session.game.phase, 'playing');
  assert.ok(session.game.timeLeft > 0);
  assert.ok(document.querySelector('.hud__top'));

  session.step(0.1);
  assert.ok(session.game.timeLeft < 310);
  assert.ok(session.game.timeLeft > 309);
  session.destroy();
});

test('the front-door keypad unlocks the door', () => {
  const session = makeSession();
  session.showStart();
  session.begin();
  session.game.inventory.add('code');
  assert.equal(session.game.submitCode('123'), false);
  assert.equal(session.game.submitCode('482'), true);
  assert.equal(session.level.frontDoor.unlocked, true);
  session.destroy();
});

test('a complete car kit opens the escape prompt and wins the run', () => {
  const session = makeSession();
  session.showStart();
  session.begin();
  for (const part of ['battery', 'sparkPlug', 'wrench', 'enginePart']) session.game.inventory.add(part);
  session.game.inventory.add('gasoline');
  session.game.inspectCar();
  assert.equal(session.game.phase, 'playing');
  const button = document.querySelector('.hud__screen .hud__button--primary');
  assert.ok(button);
  button.click();
  assert.equal(session.game.phase, 'won');
  assert.equal(session.game.escapeRoute, 'car');
  session.destroy();
});

test('aiming at a floor item and pressing E picks it up', () => {
  const session = makeSession();
  session.showStart();
  session.begin();
  const player = session.game.player;
  const item = session.level.items.find((object) => object.userData.itemId === 'key');
  assert.ok(item);
  player.position.set(item.position.x, 0, item.position.z + 1.6);
  player.setCameraHeight();
  player.camera.lookAt(item.position.clone().add(new THREE.Vector3(0, 0.2, 0)));
  player.camera.updateMatrixWorld(true);
  session.game.interact();
  assert.equal(session.game.inventory.has('key'), true);
  assert.equal(item.visible, false);
  session.destroy();
});

test('aiming at a drawer and pressing E opens it', () => {
  const session = makeSession();
  session.showStart();
  session.begin();
  const player = session.game.player;
  const eye = player.eyePosition;
  const target = new THREE.Vector3(2.5, 0.72, 9.5);
  player.camera.lookAt(target);
  player.camera.updateMatrixWorld(true);
  session.game.interact();
  const holder = session.level.interactables.find((object) => object.userData?.drawer);
  assert.ok(holder);
  assert.equal(holder.userData.drawer.open, true);
  session.destroy();
});

test('a grab from Granny costs health and eventually ends the run', () => {
  const session = makeSession();
  session.showStart();
  session.begin();
  const enemy = session.game.enemies[0];
  session.game.player.position.set(enemy.position.x + 0.5, 0, enemy.position.z);
  session.step(0.1);
  assert.ok(session.game.health < session.game.maxHealth);
  session.game.takeDamage(99);
  assert.equal(session.game.phase, 'lost');
  session.step(0.1);
  assert.equal(document.querySelector('.hud__screen').hidden, false);
  assert.equal(document.querySelector('.hud__screen h1').textContent, 'Granny got you');
  session.destroy();
});

test('the pause menu resumes and restarts', () => {
  const session = makeSession();
  session.showStart();
  session.begin();
  session.pause();
  assert.equal(session.game.phase, 'paused');
  assert.equal(document.querySelector('.hud__screen').hidden, false);
  const resume = document.querySelector('.hud__screen .hud__button--primary');
  resume.click();
  assert.equal(session.game.phase, 'playing');
  session.pause();
  const restart = Array.from(document.querySelectorAll('.hud__screen .hud__button')).find((button) => button.textContent === 'Restart');
  restart.click();
  assert.equal(session.game.phase, 'playing');
  session.destroy();
});
