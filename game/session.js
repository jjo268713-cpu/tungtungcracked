// Wires the renderer, level, player, AI, audio, and HUD into one playable session.

import * as THREE from '../vendor/three.module.js';
import { buildLevel } from './world/Level.js';
import { Player, createInputHandlers, EYE_HEIGHTS } from './entities/Player.js';
import { Enemy, Slendrina, ENEMY_STATS } from './entities/Enemy.js';
import { Game } from './game/Game.js';
import {
  createRenderer,
  createScene,
  createCamera,
  createLights,
  renderFrame,
  resizeRenderer,
  disposeObject
} from './render/Renderer.js';
import { createHud } from './ui/HUD.js';
import { createTouchControls } from './ui/TouchControls.js';

const MAX_DELTA = 0.05;
const START_POSITION = new THREE.Vector3(1.4, 0, 11.4);
const SPAWN_GRANNY = new THREE.Vector3(3.2, 0, 10.6);
const SPAWN_GRANDPA = new THREE.Vector3(2.2, 0, 3.6);
const SLENDRINA_ANCHORS = [
  new THREE.Vector3(9.2, 0, 6.2),
  new THREE.Vector3(7.6, 0, 8.2),
  new THREE.Vector3(10.4, 0, 5.2),
  new THREE.Vector3(9.2, 0, 7.6)
];

export class GameSession {
  constructor({ canvas, container, audio, renderer = null }) {
    this.canvas = canvas;
    this.container = container;
    this.audio = audio;
    this.renderer = renderer ?? createRenderer(canvas);
    this.scene = createScene();
    this.camera = createCamera();
    const lights = createLights();
    this.scene.add(lights.ambient, lights.moon, lights.fill);
    this.level = buildLevel();
    this.scene.add(this.level.group);
    this.player = new Player(this.camera, { startX: START_POSITION.x, startZ: START_POSITION.z, colliders: this.level.colliders });
    this.player.position.copy(START_POSITION);
    this.player.setCameraHeight();
    this.input = createInputHandlers(this.player);
    this.hud = createHud();
    this.container.appendChild(this.hud.root);
    this.touch = null;
    this.game = null;
    this.player.onInteract = () => this.game?.interact();
    this.player.onDrop = () => this.game?.dropHeld();
    this.player.onToggle = () => this.game?.isPlaying ? this.pause() : this.resume();
    this.player.onToggleHide = () => this.game?.toggleHide();
    this.player.onToggleLight = () => {
      if (!this.game) return;
      this.game.toggleLight();
      this.player.setLight(this.game.flashlight);
    };
    this.running = false;
    this.paused = false;
    this.lastFrame = 0;
    this.rafId = 0;
    this.hintTimer = 0;
    this._endShown = false;
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('resize', () => resizeRenderer(this.renderer, this.camera));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    window.addEventListener('blur', () => this.pause());
    this.canvas.addEventListener('click', () => this.requestPointerLock());
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    this.player.input = { isPointerLocked: () => document.pointerLockElement === this.canvas };
    document.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement === this.canvas) this.input.pointerMove(event);
    });
    document.addEventListener('keydown', (event) => {
      if (event.code === 'Escape') {
        if (document.pointerLockElement) document.exitPointerLock?.();
      }
    });
  }

  async unlockAudio() {
    await this.audio.unlock?.();
  }

  requestPointerLock() {
    if (!this.game?.isPlaying) return;
    if (document.pointerLockElement) return;
    this.canvas.requestPointerLock?.();
  }

  setTouchEnabled(enabled) {
    if (enabled === Boolean(this.touch)) return;
    this.touch?.destroy();
    this.touch = null;
    this.container.classList.toggle('is-touch', Boolean(enabled));
    if (enabled) {
      this.touch = createTouchControls(this.container, {
        interact: () => this.game?.interact(),
        crouch: () => this.player.toggleCrouch(),
        drop: () => this.game?.dropHeld(),
        hide: () => this.player.toggleHide(),
        light: () => this.game?.toggleLight()
      });
      this.touch.element.classList.add('is-on');
    }
  }

  attachEnemies() {
    const enemies = [];
    const granny = new Enemy({
      id: 'granny',
      name: 'Granny',
      position: SPAWN_GRANNY.clone(),
      yaw: -Math.PI / 2,
      colliders: this.level.colliders,
      stats: ENEMY_STATS.granny,
      patrol: [new THREE.Vector3(3.2, 0, 10.6), new THREE.Vector3(5.2, 0, 9.6), new THREE.Vector3(3.2, 0, 8.6)]
    });
    const grandpa = new Enemy({
      id: 'grandpa',
      name: 'Grandpa',
      position: SPAWN_GRANDPA.clone(),
      yaw: Math.PI / 2,
      colliders: this.level.colliders,
      stats: ENEMY_STATS.grandpa,
      patrol: [new THREE.Vector3(2.2, 0, 3.6), new THREE.Vector3(3.2, 0, 2.4), new THREE.Vector3(1.6, 0, 4.6)]
    });
    enemies.push(granny, grandpa);
    this.game?.setEnemyList(enemies);
    this.game?.setSlendrina(new Slendrina({
      position: new THREE.Vector3(9.2, 0, 6.2),
      anchors: SLENDRINA_ANCHORS
    }));
  }

  begin() {
    this.audio.resume?.();
    this.game?.resetWorld();
    this.player.position.copy(START_POSITION);
    this.player.eyeHeight = EYE_HEIGHTS.stand;
    this.player.yaw = 0;
    this.player.pitch = 0;
    this.player.camera.rotation.set(0, 0, 0);
    this.player.setCameraHeight();
    this.player.crouching = false;
    this.player.velocity.set(0, 0, 0);
    this.player.keys.clear();
    this.player.touch = null;
    this.paused = false;
    this.running = false;
    this._endShown = false;
    this.game = new Game({
      level: this.level,
      player: this.player,
      audio: this.audio,
      callbacks: {
        onToast: (message) => this.hud.showToast(message),
        onRequestCode: (submit) => this.hud.showKeypad((digits) => this.game.submitCode(digits)),
        onRequestCar: (confirm) => this.hud.showScreen({
          eyebrow: 'Escape',
          title: 'The car is ready',
          copy: "Every part is fitted and the tank is full. Get in to drive out of Granny's yard.",
          actions: [
            { label: 'Get in', primary: true, onClick: confirm },
            { label: 'Not yet', onClick: () => this.hud.hideScreen() }
          ]
        })
      }
    });
    this.attachEnemies();
    this.game.start('normal');
    this.hud.hideScreen();
    this.hud.update(this.game.updateHudState());
    this.running = true;
    this.lastFrame = performance.now();
    this._startLoop();
  }

  _startLoop() {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.rafId);
    this.rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(this._frame) : 0;
  }

  _frame = (now) => {
    this.rafId = requestAnimationFrame(this._frame);
    const delta = Math.min((now - this.lastFrame) / 1000, MAX_DELTA);
    this.lastFrame = now;
    this.step(delta);
    renderFrame(this.renderer, this.scene, this.camera);
  }

  step(delta) {
    if (this.game?.isOver && !this._endShown) {
      this._endShown = true;
      this._showEnd();
      return;
    }
    if (!this.running || this.paused || !this.game?.isPlaying) return;
    this._applyTouchLook();
    this.game.update(delta);
    this.hud.update(this.game.updateHudState());
    this.hintTimer -= delta;
    if (this.hintTimer <= 0) {
      this.hintTimer = 0.2;
      this._updateHint();
    }
    if (this.game.isOver && !this._endShown) {
      this._endShown = true;
      this._showEnd();
    }
  }

  _showEnd() {
    const won = this.game.phase === 'won';
    const route = this.game.escapeRoute === 'car' ? 'the car' : 'the front door';
    this.hud.showScreen({
      eyebrow: won ? 'Escaped' : 'Caught',
      title: won ? 'You made it out of the house' : 'Granny got you',
      copy: won
        ? `You escaped through ${route}. The house keeps its secrets for another day.`
        : this.game.loseReason === 'night'
          ? 'The clock ran out. Granny is still waiting.'
          : 'The house wins this round. Try a different route.',
      stats: [
        { label: 'Days survived', value: String(this.game.day) },
        { label: 'Health left', value: `${this.game.health} / ${this.game.maxHealth}` }
      ],
      actions: [
        { label: 'Play again', primary: true, onClick: () => this.restart() },
        { label: 'Controls', onClick: () => this.showStart() }
      ]
    });
  }

  _updateHint() {
    if (!this.hud) return;
    const hint = this._nearestHint();
    if (hint !== this._lastHint) {
      this._lastHint = hint;
      this.hud.setHint(hint);
    }
  }

  _nearestHint() {
    let best = null;
    let bestDistance = 2.8;
    for (const object of this.level.interactables) {
      const anchor = object.position ?? object.group?.position;
      if (!anchor) continue;
      if (object.userData?.itemId && object.userData.collected) continue;
      const distance = Math.hypot(anchor.x - this.player.position.x, anchor.z - this.player.position.z);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = object;
      }
    }
    if (!best) return '';
    if (best.userData.door) {
      const door = best.userData.door;
      if (door.locked && !door.unlocked) return 'Locked · find the security code';
      return door.open ? 'Press E to close the door' : 'Press E to open the door';
    }
    if (best.userData.itemId) return 'Press E to pick up';
    if (best.userData.drawer) return 'Press E to open the drawer';
    if (best.userData.container) return 'Press E to open';
    if (best.userData.car) return 'Press E to inspect the car';
    if (best.userData.hideSpot) return 'Press R to hide';
    return '';
  }

  _applyTouchLook() {
    if (!this.touch) return;
    const look = this.touch.consumeLook();
    if (look.x || look.y) {
      this.player.rotate(look.x * 0.55, look.y * 0.45);
    }
    const move = this.touch.getMove();
    this.player.setTouch(move);
    if (!move.active) this.player.touch = null;
  }

  pause() {
    if (!this.game?.isPlaying || this.paused) return;
    this.paused = true;
    this.game.pause();
    this.hud.setPaused(true);
    this._lastHint = '';
    this.hud.setHint('');
    this.hud.showScreen({
      eyebrow: 'Paused',
      title: 'Take a breath',
      copy: 'Granny is still in the house. Resume when you are ready.',
      stats: [
        { label: 'Day', value: String(this.game.day) },
        { label: 'Time left', value: formatClock(this.game.timeLeft) }
      ],
      actions: [
        { label: 'Resume', primary: true, onClick: () => this.resume() },
        { label: 'Restart', onClick: () => this.restart() },
        { label: 'Install guide', onClick: () => window.open('../', '_blank', 'noopener') }
      ]
    });
    if (document.pointerLockElement) document.exitPointerLock?.();
  }

  resume() {
    if (!this.game || this.game.phase !== 'paused') return;
    this.paused = false;
    this.game.resume();
    this.hud.setPaused(false);
    this.hud.hideScreen();
    this.lastFrame = performance.now();
    this.requestPointerLock();
  }

  restart() {
    this.hud.hideScreen();
    this.begin();
  }

  showStart() {
    this.game?.pause();
    this.running = false;
    this.hud.hideScreen();
    this.hud.update({ phase: 'menu' });
    renderFrame(this.renderer, this.scene, this.camera);
    this.hud.showScreen({
      eyebrow: 'Granny: Legacy',
      title: 'Granny: Legacy',
      copy: 'Five days. Four ways out. One house that is very interested in keeping you inside. After starting, click the game area to capture the mouse (or use the touch controls).',
      stats: [
        { label: 'Reference build', value: 'Mobile 1.3.3' },
        { label: 'Controls', value: 'WASD · Mouse · E · F · Space' },
        { label: 'Nature', value: 'Fan-made browser demo' }
      ],
      actions: [
        { label: 'Start playing', primary: true, onClick: () => this.begin() },
        { label: 'How to play', onClick: () => this.hud.showScreen({ eyebrow: 'Controls', title: 'How to play', copy: 'WASD to move, mouse to look, E to interact, F to disarm bear traps, Space to drop, C to crouch, R to hide, Esc to pause. On a touchscreen use the on-screen stick and buttons.', stats: [], actions: [{ label: 'Back', onClick: () => this.showStart() }] }) }
      ]
    });
  }

  onGameEvent(eventName, handler) {
    if (this.game) this.game.on(eventName, handler);
    return () => this.game?.on(eventName, handler);
  }

  destroy() {
    this.running = false;
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.rafId);
    this.touch?.destroy();
    this.hud.destroy();
    disposeObject(this.level.group);
    this.renderer.dispose();
  }
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

export const SESSION_CONSTANTS = Object.freeze({
  startPosition: START_POSITION,
  maxDelta: MAX_DELTA,
  slendrinaAnchors: SLENDRINA_ANCHORS
});
