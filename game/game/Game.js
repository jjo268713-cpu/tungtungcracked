// Game orchestrator: timer, objectives, interactions, damage, escape conditions.

import * as THREE from '../../vendor/three.module.js';
import { DIFFICULTIES, Inventory, SECURITY_CODE } from './Rules.js';
import { clamp } from '../core/Collision.js';
import { ENEMY_STATS, Slendrina } from '../entities/Enemy.js';

const DAY_SECONDS = 62;
const MAX_DAYS = 5;
const INTERACT_DISTANCE = 2.4;
const DROP_DISTANCE = 1.4;
const HIDE_DISTANCE = 1.5;
const FOOTSTEP_INTERVAL = 0.36;
const HIDE_SPOT_CHECK = 1.6;

function resolveInteractable(mesh) {
  let node = mesh;
  while (node) {
    const data = node.userData ?? {};
    if (data.drawer && data.drawer.isObject3D) {
      data.drawer.userData.drawer = data.drawer;
      return data.drawer;
    }
    if (data.door || data.itemId || data.drawer || data.container || data.car || data.hideSpot) return node;
    node = node.parent;
  }
  return null;
}

export const OBJECTIVES = Object.freeze({
  carParts: ['battery', 'gasoline', 'sparkPlug', 'wrench', 'enginePart'],
  carKeys: ['carKey']
});

export class Game {
  constructor({ level, player, audio, callbacks = {}, ...handlers }) {
    const merged = { ...callbacks, ...handlers };
    this.level = level;
    this.player = player;
    this.audio = audio;
    this.player.onDamage = (amount, source) => this.takeDamage(amount, source);
    this.player.onSlendrina = (charge) => this.takeSlendrina(charge);
    this.onEvent = merged.onEvent ?? (() => {});
    this.onToast = merged.onToast ?? (() => {});
    this.onRequestCode = merged.onRequestCode ?? (() => {});
    this.onRequestCar = merged.onRequestCar ?? (() => {});
    this.onObjective = merged.onObjective ?? (() => {});
    this.difficultyKey = 'normal';
    this.difficulty = DIFFICULTIES.normal;
    this.inventory = new Inventory();
    this.held = null;
    this.phase = 'ready';
    this.day = 1;
    this.timeLeft = DAY_SECONDS * MAX_DAYS;
    this.totalTime = DAY_SECONDS * MAX_DAYS;
    this.health = this.difficulty.maxHits;
    this.maxHealth = this.difficulty.maxHits;
    this.sanity = 1;
    this.codeBuffer = '';
    this.slendrinaWarning = 0;
    this.escapeRoute = null;
    this.carInspected = false;
    this.flashlight = false;
    this.hideSpot = null;
    this.hidden = false;
    this.footstepTimer = 0;
    this.hidingNearby = false;
    this.noiseEvents = 0;
    this.endingShown = false;
    this.lastEvent = null;
    this._listeners = new Set();
    this._openDoors = new Set();
    this._recomputeCar();
  }

  on(eventName, handler) {
    this._listeners.add({ eventName, handler });
    return () => this._listeners.delete({ eventName, handler });
  }

  emit(eventName, payload) {
    for (const listener of this._listeners) {
      if (listener.eventName === eventName) listener.handler(payload);
    }
  }

  get carKit() {
    return {
      parts: OBJECTIVES.carParts.filter((part) => this.inventory.has(part)),
      fuel: this.inventory.countOf('gasoline')
    };
  }

  get carComplete() {
    return this.carKit.parts.length === OBJECTIVES.carParts.length && this.carKit.fuel > 0;
  }

  _recomputeCar() {
    this.carInspected = false;
    this._notifyObjectives();
  }

  _notifyObjectives() {
    this.onObjective?.({
      carParts: this.carKit.parts.length,
      carPartsTotal: OBJECTIVES.carParts.length,
      fuel: this.carKit.fuel,
      carComplete: this.carComplete,
      hasCode: this.inventory.has('code'),
      hasKey: this.inventory.has('key'),
      hasCarKey: this.inventory.has('carKey'),
      openDoors: this.openDoors.size
    });
  }

  get openDoors() {
    return this._openDoors;
  }

  start(difficultyKey = 'normal') {
    this.difficultyKey = difficultyKey in DIFFICULTIES ? difficultyKey : 'normal';
    this.difficulty = DIFFICULTIES[this.difficultyKey];
    this.health = this.difficulty.maxHits;
    this.maxHealth = this.difficulty.maxHits;
    this.sanity = 1;
    this.day = 1;
    this.timeLeft = DAY_SECONDS * MAX_DAYS;
    this.phase = 'playing';
    this.inventory = new Inventory();
    this.held = null;
    this.codeBuffer = '';
    this.slendrinaWarning = 0;
    this.escapeRoute = null;
    this.carInspected = false;
    this.flashlight = false;
    this.hidden = false;
    this.hideSpot = null;
    this.endingShown = false;
    this._recomputeCar();
    this.onEvent?.('start', { difficulty: this.difficultyKey });
  }

  pause() {
    if (this.phase === 'playing') this.phase = 'paused';
  }

  resume() {
    if (this.phase === 'paused') this.phase = 'playing';
  }

  get isPlaying() {
    return this.phase === 'playing';
  }

  get isOver() {
    return this.phase === 'won' || this.phase === 'lost';
  }

  get isNight() {
    return this.timeLeft <= 0;
  }

  update(dt) {
    if (!this.isPlaying) return;
    this.timeLeft -= dt;
    this.day = Math.min(MAX_DAYS, Math.max(1, Math.ceil((DAY_SECONDS * MAX_DAYS - this.timeLeft) / DAY_SECONDS)));
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.lose('night');
      return;
    }
    this.player.update(dt);

    // Footstep noise: louder while running, silent while crouching.
    this.footstepTimer -= dt;
    if (this.footstepTimer <= 0) {
      this.footstepTimer = FOOTSTEP_INTERVAL;
      const running = this.player.sprinting;
      const crouching = this.player.crouching;
      if (!crouching && this.player.moving) {
        const level = running ? 0.9 : 0.45;
        this.audio.footstep?.(level);
        this.emitNoise(this.player.position.x, this.player.position.z, level, 0.9);
      }
    }

    for (const enemy of this.enemies) {
      enemy.sense(this.player, this.timeLeft);
      enemy.update(dt, this.timeLeft, this.player);
    }
    if (this.slendrina) {
      this.slendrina.update(dt, this.timeLeft, this.player);
      this.sanity = clamp(this.sanity - dt * 0.06 * this.slendrina.charge, 0, 1);
      this.slendrinaWarning = Math.max(0, this.slendrinaWarning - dt);
      if (this.slendrina.visible && this.slendrina.charge > 0.7 && this.slendrinaWarning <= 0) {
        this.slendrinaWarning = 7;
        this.onToast('Something moved in the dark.');
      }
      if (this.sanity <= 0.15) {
        this.lose('slendrina');
      }
    }

    this.player.onMove?.(this.player.velocity.x, this.player.velocity.z, this.player.sprinting);
    this._checkHiding();
  }

  emitNoise(x, z, level = 0.5, loudness = 1) {
    this.noiseEvents += 1;
    const radius = 4 + level * 5;
    for (const enemy of this.enemies) {
      const distance = Math.hypot(enemy.position.x - x, enemy.position.z - z);
      if (distance <= radius) {
        enemy.hear({ position: new THREE.Vector3(x, 0, z), distance, level, loud: level > 0.75 }, this.timeLeft);
      }
    }
  }

  throwBottle(x, z) {
    this.emitNoise(x, z, 0.95, 1.4);
    this.audio.bottle?.();
  }

  takeDamage(amount, source) {
    if (!this.isPlaying) return;
    this.health = Math.max(0, this.health - amount);
    this.audio.hit?.();
    this.emit('damage', { health: this.health, maxHealth: this.maxHealth });
    if (this.health <= 0) this.lose('caught');
  }

  takeSlendrina(charge) {
    if (!this.isPlaying) return;
    this.sanity = clamp(this.sanity - 0.35 * charge, 0, 1);
    this.audio.scare?.();
    this.emit('damage', { sanity: this.sanity });
  }

  knockback(forceX, forceZ) {
    this.player.velocity.x = forceX;
    this.player.velocity.z = forceZ;
  }

  lose(reason) {
    if (this.isOver) return;
    this.phase = 'lost';
    this.loseReason = reason;
    this.audio.lose?.();
    this.emit('end', { outcome: 'lost', reason });
  }

  win(route) {
    if (this.isOver) return;
    this.phase = 'won';
    this.escapeRoute = route;
    this.audio.win?.();
    this.emit('end', { outcome: 'won', route });
  }

  pickUp(itemId, mesh) {
    if (this.inventory.isFull && !this.inventory.has(itemId)) {
      this.onToast('Inventory is full — drop something first.');
      return false;
    }
    this.inventory.add(itemId);
    mesh.userData.collected = true;
    mesh.visible = false;
    this.audio.pickup?.();
    this.emit('pickup', { itemId });
    this._recomputeCar();
    if (itemId === 'code') {
      this.onToast('Security code found. Try the front door keypad.');
    }
    if (itemId === 'carKey') {
      this.onToast('Car key found.');
    }
    return true;
  }

  dropHeld() {
    for (let index = this.inventory.slots.length - 1; index >= 0; index -= 1) {
      const itemId = this.inventory.slots[index];
      if (!itemId) continue;
      this.inventory.slots[index] = null;
      this.held = null;
      this.audio.drop?.();
      this.emit('drop', { itemId });
      this._recomputeCar();
      return true;
    }
    return false;
  }

  dropItem(itemId) {
    if (!this.inventory.has(itemId)) return;
    this.inventory.remove(itemId);
    this.held = null;
    this.audio.drop?.();
    this._recomputeCar();
  }

  toggleLight() {
    this.flashlight = !this.flashlight;
    this.audio.toggle?.(this.flashlight);
  }

  interact() {
    if (!this.isPlaying) return;
    if (this.phase === 'paused') return;
    const origin = this.player.eyePosition;
    this.level.group.updateMatrixWorld(true);
    this.player.camera.updateMatrixWorld(true);
    const direction = this.player.camera.getWorldDirection(new THREE.Vector3());
    const raycaster = new THREE.Raycaster(origin, direction, 0.25, INTERACT_DISTANCE);
    const hits = raycaster.intersectObjects(this.level.interactables ?? [], true);
    if (hits.length === 0) {
      this.onToast('Nothing to interact with here.');
      return;
    }
    const target = resolveInteractable(hits[0].object);
    if (!target) {
      this.onToast('Nothing to interact with here.');
      return;
    }
    if (target.userData.door) {
      this.activateDoor(target.userData.door);
      return;
    }
    if (target.userData.interactable && target.userData.itemId) {
      this.pickUp(target.userData.itemId, target);
      return;
    }
    if (target.userData.drawer) {
      this.toggleDrawer(target);
      return;
    }
    if (target.userData.container) {
      this.toggleContainer(target);
      return;
    }
    if (target.userData.car) {
      this.inspectCar();
      return;
    }
    if (target.userData.hideSpot) {
      this.hideHere(target);
      return;
    }
    this.onToast('Nothing to interact with here.');
  }

  activateDoor(door) {
    if (door.locked && !door.unlocked) {
      this.openKeypad();
      return;
    }
    door.open = !door.open;
    door.applyOpen?.(door.open);
    this.audio.door?.(door.open);
    this._applyDoor(door);
    if (door.id === 'front' && door.open) {
      this.onToast('The front door swings open. You escape into the night.');
      this.win('door');
      return;
    }
    this.onToast(door.open ? 'Door opened.' : 'Door closed.');
  }

  _applyDoor(door) {
    const collider = door.collider;
    if (door.open) {
      this.collidersRemove(door);
      this.openDoors.add(door.id);
    } else {
      this.collidersAdd(door);
      this.openDoors.delete(door.id);
    }
  }

  collidersAdd(door) {
    this.level.colliders.add(door.collider);
  }

  collidersRemove(door) {
    this.level.colliders.remove(door.collider);
  }

  openKeypad() {
    if (!this.inventory.has('code')) {
      this.onToast('The panel is locked. Find the security code.');
      return;
    }
    this.codeBuffer = '';
    this.onRequestCode(this.submitCode.bind(this));
  }

  submitCode(digits) {
    if (typeof digits !== 'string') return false;
    const attempt = digits.trim();
    if (!/^\d{3}$/.test(attempt)) {
      this.onToast('Enter three digits.');
      return false;
    }
    this.codeBuffer = attempt;
    if (attempt === SECURITY_CODE) {
      this.frontDoorUnlocked = true;
      this.level.frontDoor.unlocked = true;
      this.audio.unlock?.();
      this.onToast('The front door clicks open. Escape!');
      this.emit('unlock', { door: 'front' });
      this._notifyObjectives();
      return true;
    }
    this.audio.denied?.();
    this.onToast('Wrong code. Granny is closing in.');
    this.emitNoise(this.level.frontDoor.start + 1, 0, 0.55, 1.2);
    return false;
  }

  toggleDrawer(drawer) {
    drawer.open = !drawer.open;
    this.audio.drawer?.(drawer.open);
    if (drawer.open && drawer.userData.onOpen) drawer.userData.onOpen();
  }

  toggleContainer(container) {
    container.open = !container.open;
    this.audio.lid?.(container.open);
    if (container.open && container.userData.onOpen) container.userData.onOpen();
  }

  inspectCar() {
    this.carInspected = true;
    if (this.carComplete) {
      this.onToast('The car is fuelled and every part is fitted. Get in to escape!');
      this.onRequestCar(() => this.win('car'));
      return;
    }
    const missing = OBJECTIVES.carParts.filter((part) => !this.inventory.has(part));
    if (this.carKit.fuel === 0) {
      this.onToast('The tank is empty.');
    } else if (missing.length === 0) {
      this.onToast('Everything is fitted — the car is ready to drive.');
    } else if (missing.length === 1) {
      this.onToast('One part is missing.');
    } else {
      this.onToast(`${missing.length} parts are missing.`);
    }
  }

  hideHere(spot) {
    if (this.hidden) {
      this.leaveHide();
      return;
    }
    this.hidden = true;
    this.hideSpot = spot;
    this.player.crouching = true;
    this.audio.hide?.();
    this.onToast('Hiding. Stay still — Granny can still check hiding spots.');
  }

  toggleHide() {
    if (this.hidden) {
      this.leaveHide();
      return;
    }
    let nearest = null;
    let best = 2.4;
    for (const object of this.level.interactables ?? []) {
      if (!object.userData?.hideSpot) continue;
      const anchor = object.position ?? object.group?.position;
      if (!anchor) continue;
      const distance = Math.hypot(anchor.x - this.player.position.x, anchor.z - this.player.position.z);
      if (distance < best) {
        best = distance;
        nearest = object;
      }
    }
    if (nearest) this.hideHere(nearest);
    else this.onToast('No hiding spot close enough.');
  }

  leaveHide() {
    this.hidden = false;
    this.hideSpot = null;
    this.audio.leave?.();
  }

  _checkHiding() {
    if (!this.hidden) return;
    this.player.velocity.set(0, 0, 0);
    const spot = this.hideSpot;
    if (!spot) return;
    for (const enemy of this.enemies) {
      const distance = Math.hypot(enemy.position.x - spot.position.x, enemy.position.z - spot.position.z);
      if (enemy.isChasing && distance < HIDE_SPOT_CHECK) {
        this.lose('found');
        return;
      }
    }
    if (this.sanity < 0.35) this.sanity = Math.min(1, this.sanity + 0.08);
  }

  resetWorld() {
    for (const item of this.level.items ?? []) {
      item.visible = true;
      item.userData.collected = false;
    }
    for (const door of this.level.doors ?? []) {
      if (door.open) this.collidersAdd(door);
      door.open = false;
      door.unlocked = !door.locked;
      door.applyOpen?.(false);
      if (door.padlock) door.padlock.visible = true;
    }
    this._openDoors.clear();
  }

  setEnemyList(enemies) {
    this.enemies = enemies;
  }

  setSlendrina(slendrina) {
    this.slendrina = slendrina;
  }

  addEnemy(enemy) {
    this.enemies.push(enemy);
  }

  updateHudState() {
    return {
      phase: this.phase,
      difficulty: this.difficultyKey,
      day: this.day,
      timeLeft: Math.max(0, this.timeLeft),
      health: this.health,
      maxHealth: this.maxHealth,
      sanity: this.sanity,
      hidden: this.hidden,
      inventory: this.inventory.serialize(),
      held: this.held,
      carParts: this.carKit.parts.length,
      carPartsTotal: OBJECTIVES.carParts.length,
      fuel: this.carKit.fuel,
      carComplete: this.carComplete,
      hasCode: this.inventory.has('code'),
      hasKey: this.inventory.has('key'),
      hasCarKey: this.inventory.has('carKey')
    };
  }
}

export const GAME_TIMING = Object.freeze({ daySeconds: DAY_SECONDS, maxDays: MAX_DAYS });
