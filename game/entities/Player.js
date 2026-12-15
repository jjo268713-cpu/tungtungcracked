// First-person player controller: movement, collision, interaction, stamina, crouch.

import * as THREE from '../../vendor/three.module.js';
import { PLAYER_RADIUS, ColliderWorld } from '../core/Collision.js';

const CAMERA_EYE_HEIGHT = 1.62;
const CROUCH_EYE_HEIGHT = 1.12;
const WALK_SPEED = 1.85;
const SPRINT_SPEED = 2.95;
const CROUCH_SPEED = 1.15;
const ACCELERATION = 14;
const FRICTION = 10;
const MOUSE_SENSITIVITY = 0.0022;
const PITCH_LIMIT = Math.PI * 0.49;

export class Player {
  constructor(camera, options = {}) {
    this.camera = camera;
    this.flashlightLight = new THREE.PointLight(0xffe0a8, 14, 4.5, 2);
    this.flashlightLight.position.set(0, 0.12, -0.28);
    this.flashlightLight.visible = false;
    this.camera.add(this.flashlightLight);
    this.yaw = 0;
    this.pitch = 0;
    this.position = new THREE.Vector3(options.startX ?? 2, options.startY ?? 0, options.startZ ?? 11.5);
    this.velocity = new THREE.Vector3();
    this.colliders = options.colliders ?? new ColliderWorld();
    this.radius = PLAYER_RADIUS;
    this.eyeHeight = CAMERA_EYE_HEIGHT;
    this.crouching = false;
    this.moving = false;
    this.grounded = true;
    this.sprinting = false;
    this.stamina = 1;
    this.keys = new Set();
    this.touch = null;
    this.mouse = { x: 0, y: 0, active: false };
    this.onInteract = options.onInteract ?? (() => {});
    this.onDrop = options.onDrop ?? (() => {});
    this.onCrouch = options.onCrouch ?? (() => {});
    this.onFire = options.onFire ?? (() => {});
    this.onToggle = options.onToggle ?? (() => {});
    this.onToggleCrouch = options.onToggleCrouch ?? (() => {});
    this.onReload = options.onReload ?? (() => {});
    this.headBump = 0;
    this.wasCrouching = false;
    this._lastMovement = new THREE.Vector3();
  }

  get eyePosition() {
    return new THREE.Vector3(this.position.x, this.position.y + this.eyeHeight, this.position.z);
  }

  setLight(on) {
    this.flashlightLight.visible = Boolean(on);
  }

  setTouch(touch) {
    this.touch = touch;
  }

  bindInput(input) {
    this.input = input;
    input.onPointerLockChange(() => {
      this.mouse.active = input.isPointerLocked();
    });
  }

  update(dt) {
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    let moveX = 0;
    let moveZ = 0;
    if (this.keys.has('KeyW')) moveZ += 1;
    if (this.keys.has('KeyS')) moveZ -= 1;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;
    if (this.touch && (Math.abs(this.touch.x) > 0.01 || Math.abs(this.touch.y) > 0.01)) {
      moveX = this.touch.x;
      moveZ = -this.touch.y;
    }
    if (this.crouching) {
      if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) this.crouching = false;
    }
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) {
      if (!this.crouching) this.crouching = true;
      this.onCrouch(true);
    }
    this.sprinting = !this.crouching && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const speed = this.crouching ? CROUCH_SPEED : (this.sprinting ? SPRINT_SPEED : WALK_SPEED);
    const desiredX = forward.x * moveZ + right.x * moveX;
    const desiredZ = forward.z * moveZ + right.z * moveX;
    const desiredLength = Math.hypot(desiredX, desiredZ);
    const normalizedX = desiredLength > 0.0001 ? desiredX / desiredLength : 0;
    const normalizedZ = desiredLength > 0.0001 ? desiredZ / desiredLength : 0;

    const targetSpeed = desiredLength > 0.0001 ? speed : 0;
    const blend = targetSpeed > this.velocity.length ? ACCELERATION : FRICTION;
    const factor = 1 - Math.exp(-blend * dt);
    this.velocity.x += (normalizedX * targetSpeed - this.velocity.x) * factor;
    this.velocity.z += (normalizedZ * targetSpeed - this.velocity.z) * factor;

    // Separate axes so walls slide instead of blocking movement.
    const moved = this.colliders.moveBy(this.position, this.velocity.x * dt, this.velocity.z * dt, this.radius);
    const deltaX = moved.x - this.position.x;
    const deltaZ = moved.z - this.position.z;
    this.position.x = moved.x;
    this.position.z = moved.z;
    if (deltaX * deltaX + deltaZ * deltaZ < 0.000001) {
      this.velocity.x = 0;
      this.velocity.z = 0;
    }

    if (this.crouching !== this.wasCrouching) {
      this.wasCrouching = this.crouching;
      this.onCrouch(this.crouching);
    }
    this.onMove(this.velocity.x, this.velocity.z, this.sprinting);
    this.moving = this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z > 0.01;
    this.grounded = true;
    this.eyeHeight = this.crouching ? CROUCH_EYE_HEIGHT : CAMERA_EYE_HEIGHT;
    this.setCameraHeight();
  }

  onMove = () => {};

  addKey(key) {
    this.keys.add(key);
  }

  removeKey(key) {
    this.keys.delete(key);
  }

  rotate(deltaYaw, deltaPitch) {
    this.yaw += deltaYaw;
    this.pitch += deltaPitch;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  setCameraHeight() {
    this.camera.position.set(this.position.x, this.position.y + this.eyeHeight, this.position.z);
  }

  snapCamera() {
    this.setCameraHeight();
  }

  interact() {
    this.onInteract(this.lookTarget());
  }

  drop() {
    this.onDrop();
  }

  fire() {
    this.onFire();
  }

  knockback(forceX, forceZ) {
    this.velocity.x = forceX;
    this.velocity.z = forceZ;
  }

  togglePause() {
    this.onToggle();
  }

  toggleCrouch() {
    this.crouching = !this.crouching;
    this.onCrouch(this.crouching);
  }

  toggleHide() {
    this.onToggleHide();
  }

  onToggleHide = () => {};
  onDisarm = () => {};
  onToggleLight = () => {};
  onFire = () => {};
  onDamage = () => {};
  onSlendrina = () => {};

  reload() {
    this.onReload();
  }

  isNear(x, z, distance = 1.6) {
    return Math.hypot(this.position.x - x, this.position.z - z) <= distance;
  }

  hasLineOfSight(x, z, eyeY = this.eyeHeight) {
    const origin = this.eyePosition;
    const target = new THREE.Vector3(x, eyeY, z);
    return this.colliders.hasLineOfSight(origin, target);
  }

  lookTarget() {
    this.camera.updateMatrixWorld(true);
    const direction = this.camera.getWorldDirection(new THREE.Vector3());
    return this.eyePosition.clone().addScaledVector(direction, 2.2);
  }
}

export function createInputHandlers(player) {
  const down = new Set();
  return {
    onKeyDown(event) {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'Space', 'KeyC', 'KeyR', 'KeyP', 'Escape', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'KeyQ', 'KeyL'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      down.add(event.code);
      player.addKey(event.code);
      switch (event.code) {
        case 'KeyE':
          player.interact();
          break;
        case 'KeyF':
          player.onDisarm();
          break;
        case 'Space':
          player.drop();
          break;
        case 'KeyC':
          player.toggleCrouch();
          break;
        case 'KeyR':
          player.toggleHide();
          break;
        case 'KeyP':
        case 'Escape':
          player.togglePause();
          break;
        case 'KeyQ':
          player.reload();
          break;
        case 'KeyL':
          player.onToggleLight();
          break;
        default:
          break;
      }
    },
    onKeyUp(event) {
      down.delete(event.code);
      player.removeKey(event.code);
    },
    pointerMove(event) {
      if (!player.input?.isPointerLocked?.()) return;
      player.rotate(event.movementX * MOUSE_SENSITIVITY, event.movementY * MOUSE_SENSITIVITY);
    },
    pointerLockChange() {
      player.mouse.active = player.input?.isPointerLocked?.() ?? false;
    },
    consumeKeys() {
      return down;
    }
  };
}

export const PLAYER_SPEEDS = Object.freeze({ walk: WALK_SPEED, sprint: SPRINT_SPEED, crouch: CROUCH_SPEED });
export const EYE_HEIGHTS = Object.freeze({ stand: CAMERA_EYE_HEIGHT, crouch: CROUCH_EYE_HEIGHT });
