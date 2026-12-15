// Enemy AI: patrol routes, noise investigation, line-of-sight detection, contact damage.
// Granny and Grandpa share this brain; Slendrina uses a simpler apparition behaviour.

import * as THREE from '../../vendor/three.module.js';
import { ColliderWorld, PLAYER_RADIUS } from '../core/Collision.js';

const PATROL_SPEED = 0.55;
const CHASE_SPEED = 1.55;
const SEARCH_SPEED = 0.85;
const CATCH_DISTANCE = 0.55;
const LOSE_SIGHT_TIME = 3.2;
const HEAR_RADIUS = 5.2;
const ALERT_LOUD_RADIUS = 9;
const STUN_TIME = 1.4;
const KNOCKBACK = 3.2;
const STOP_DISTANCE = 0.9;

const STATE = Object.freeze({
  PATROL: 'patrol',
  HEAR: 'hear',
  SEARCH: 'search',
  CHASE: 'chase',
  STUNNED: 'stunned',
  RETURN: 'return'
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class Enemy {
  constructor({ id, name, position, yaw = 0, patrol = [], colliders = new ColliderWorld(), stats = {} }) {
    this.id = id;
    this.name = name;
    this.position = position.clone();
    this.home = position.clone();
    this.yaw = yaw;
    this.patrol = patrol.map((point) => point.clone());
    this.patrolIndex = 0;
    this.colliders = colliders;
    this.radius = 0.34;
    this.speed = stats.speed ?? CHASE_SPEED;
    this.maxHealth = stats.maxHealth ?? 3;
    this.health = stats.maxHealth ?? 3;
    this.state = STATE.PATROL;
    this.stunTimer = 0;
    this.hearTimer = 0;
    this.alert = 0;
    this.lastSeen = null;
    this.lastSeenTime = -Infinity;
    this.repathTimer = 0;
    this.noiseTarget = null;
    this.walkPhase = 0;
    this.contactCooldown = 0;
    this.sprinting = false;
    this.moving = false;
    this.weapon = stats.weapon ?? 'bat';
  }

  get stuck() {
    return this.state === STATE.STUNNED;
  }

  get isChasing() {
    return this.state === STATE.CHASE || this.state === STATE.SEARCH;
  }

  setState(state) {
    if (this.state !== state) {
      this.state = state;
      this.alert = state === STATE.CHASE ? 1 : clamp(this.alert, 0, 1);
    }
  }

  // A noise event (footstep, dropped item, thrown bottle) at a world position.
  hear(noise, now) {
    if (noise.distance > ALERT_LOUD_RADIUS && noise.level < 0.6) return;
    if (this.stunTimer > 0) return;
    const distance = noise.distance;
    if (distance > HEAR_RADIUS) return;
    const urgency = clamp(1 - distance / HEAR_RADIUS, 0.25, 1);
    this.hearTimer = Math.max(this.hearTimer, 1.6 + urgency * 2.4);
    this.alert = Math.max(this.alert, 0.5 + urgency * 0.5);
    if (this.state === STATE.PATROL || this.state === STATE.RETURN) {
      this.setState(STATE.HEAR);
    }
    if (noise.loud && this.state !== STATE.CHASE) {
      this.noiseTarget = noise.position.clone();
      this.lastSeen = noise.position.clone();
      this.lastSeenTime = now;
    }
  }

  sense(player, now) {
    if (this.stunTimer > 0) return;
    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    const angle = Math.atan2(-dx, -dz);
    let difference = Math.abs(angle - this.yaw);
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    const facing = Math.abs(difference) < 0.62;
    let canSee = distance < 7.5 && facing && player.hasLineOfSight(this.position.x, this.position.z, 0.9);
    if (distance < 2.6 && facing) canSee = true;
    if (canSee) {
      this.lastSeen = player.position.clone();
      this.lastSeenTime = now;
      this.setState(STATE.CHASE);
      this.alert = 1;
    } else if (this.state === STATE.CHASE) {
      if (now - this.lastSeenTime > LOSE_SIGHT_TIME) {
        this.setState(STATE.SEARCH);
      }
    } else if (this.state === STATE.SEARCH && now - this.lastSeenTime > LOSE_SIGHT_TIME) {
      this.setState(STATE.PATROL);
      this.noiseTarget = null;
    }
  }

  update(dt, now, player) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.contactCooldown = Math.max(0, this.contactCooldown - dt);
    this.hearTimer = Math.max(0, this.hearTimer - dt);
    if (this.stunTimer > 0) {
      this.setState(STATE.STUNNED);
      this.moving = false;
      this.sprinting = false;
      return;
    }

    let target = null;
    let speed = PATROL_SPEED;
    switch (this.state) {
      case STATE.CHASE:
        target = this.lastSeen ?? player.position;
        speed = this.speed;
        this.sprinting = true;
        break;
      case STATE.SEARCH:
        target = this.lastSeen ?? this.home;
        speed = SEARCH_SPEED;
        break;
      case STATE.HEAR:
        target = this.noiseTarget ?? this.patrol[this.patrolIndex] ?? this.home;
        speed = 1.15;
        if (this.hearTimer <= 0) this.setState(STATE.SEARCH);
        break;
      case STATE.RETURN:
        target = this.patrol[this.patrolIndex] ?? this.home;
        speed = PATROL_SPEED;
        break;
      case STATE.PATROL:
      default:
        target = this.patrol[this.patrolIndex] ?? this.home;
        speed = PATROL_SPEED;
        break;
    }

    if (target) {
      const dx = target.x - this.position.x;
      const dz = target.z - this.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > STOP_DISTANCE) {
        const step = Math.min(speed * dt, distance - STOP_DISTANCE);
        const ux = dx / distance;
        const uz = dz / distance;
        this.yaw = Math.atan2(-ux, -uz);
        const moved = this.colliders.moveBy(this.position, ux * step, uz * step, this.radius);
        const deltaX = moved.x - this.position.x;
        const deltaZ = moved.z - this.position.z;
        this.moving = deltaX * deltaX + deltaZ * deltaZ > 0.000001;
        this.position.x = moved.x;
        this.position.z = moved.z;
        this.walkPhase += step * (this.sprinting ? 11 : 6);
        if (this.state === STATE.PATROL && this.patrol.length > 1 && distance < STOP_DISTANCE) {
          this.patrolIndex = (this.patrolIndex + 1) % this.patrol.length;
        }
        if (this.state === STATE.RETURN && this.patrolIndex >= this.patrol.length) {
          this.setState(STATE.PATROL);
        }
      } else {
        this.moving = false;
      }
    }

    // Contact damage.
    if (this.contactCooldown <= 0 && player) {
      const dx = player.position.x - this.position.x;
      const dz = player.position.z - this.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < this.radius + PLAYER_RADIUS) {
        this.contactCooldown = 1.2;
        player.onDamage?.(1, this);
        const push = distance > 0.001 ? 1 / distance : 0;
        player.knockback(dx * push * KNOCKBACK, dz * push * KNOCKBACK);
        this.stunTimer = Math.max(this.stunTimer, 0.5);
      }
    }
  }

  stun(seconds = STUN_TIME) {
    this.stunTimer = Math.max(this.stunTimer, seconds);
    this.setState(STATE.STUNNED);
  }

  damage(amount) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) this.setState(STATE.STUNNED);
  }

  isPlayerVisible(player, now) {
    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    const angle = Math.atan2(-dx, -dz);
    let difference = Math.abs(angle - this.yaw);
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    if (distance > 7.5 || Math.abs(difference) > 0.62) return false;
    return player.hasLineOfSight(this.position.x, this.position.z, 0.9);
  }
}

// Slendrina drifts between anchor points and snaps into view when the player looks away.
export class Slendrina {
  constructor({ position, anchors = [], radius = 0.3 }) {
    this.position = position.clone();
    this.home = position.clone();
    this.anchors = anchors.map((point) => point.clone());
    this.anchorIndex = 0;
    this.radius = radius;
    this.visible = false;
    this.appearTimer = 0;
    this.charge = 0;
    this.phase = 0;
  }

  update(dt, now, player) {
    this.appearTimer -= dt;
    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    this.visible = this.appearTimer <= 0 && distance < 9;
    this.charge = clamp(1 - distance / 9, 0, 1);
    this.phase += dt * (this.visible ? 2.4 : 1.1);
    if (this.appearTimer <= 0 && distance < 1.2 && this.charge > 0.6) {
      player.onSlendrina?.(this.charge);
      this.appearTimer = 5 + Math.random() * 4;
      this.charge = 0;
      this.visible = false;
    }
    if (this.anchorIndex < this.anchors.length) {
      const target = this.anchors[this.anchorIndex];
      const step = dt * 1.6;
      this.position.x += (target.x - this.position.x) * Math.min(1, step * 1.4);
      this.position.z += (target.z - this.position.z) * Math.min(1, step * 1.4);
      if (Math.hypot(target.x - this.position.x, target.z - this.position.z) < 0.15) {
        this.anchorIndex += 1;
        this.appearTimer = 3 + Math.random() * 5;
      }
    }
  }
}

export const ENEMY_STATS = Object.freeze({
  granny: Object.freeze({ speed: 1.35, maxHealth: 3, weapon: 'bat' }),
  grandpa: Object.freeze({ speed: 1.15, maxHealth: 4, weapon: 'shotgun' }),
  slendrina: Object.freeze({ speed: 1.8, maxHealth: 1, weapon: 'none' })
});

export const ENEMY_STATE = STATE;
