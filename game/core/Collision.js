// Two-dimensional collision helpers. The house uses axis-aligned boxes.

export const PLAYER_RADIUS = 0.32;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function circleRectOverlap(cx, cz, radius, rect) {
  const nearestX = clamp(cx, rect.minX, rect.maxX);
  const nearestZ = clamp(cz, rect.minZ, rect.maxZ);
  const dx = cx - nearestX;
  const dz = cz - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

export function segmentIntersectsRect(x1, z1, x2, z2, rect) {
  // Liang-Barsky clipping test against the rectangle.
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const p = [-dx, dx, -dz, dz];
  const q = [x1 - rect.minX, rect.maxX - x1, z1 - rect.minZ, rect.maxZ - z1];

  for (let i = 0; i < 4; i += 1) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
      continue;
    }
    const ratio = q[i] / p[i];
    if (p[i] < 0) {
      if (ratio > t1) return false;
      if (ratio > t0) t0 = ratio;
    } else {
      if (ratio < t0) return false;
      if (ratio < t1) t1 = ratio;
    }
  }
  return true;
}

export function hasLineOfSight(world, x1, z1, x2, z2) {
  for (const rect of world.rects) {
    if (segmentIntersectsRect(x1, z1, x2, z2, rect)) return false;
  }
  return true;
}

export class ColliderWorld {
  constructor() {
    this.rects = [];
  }

  add(rect) {
    if (!rect) return rect;
    const normalized = {
      minX: Math.min(rect.minX, rect.maxX),
      maxX: Math.max(rect.minX, rect.maxX),
      minZ: Math.min(rect.minZ, rect.maxZ),
      maxZ: Math.max(rect.minZ, rect.maxZ)
    };
    this.rects.push(normalized);
    return normalized;
  }

  remove(rect) {
    const index = this.rects.indexOf(rect);
    if (index >= 0) this.rects.splice(index, 1);
    return rect;
  }

  clear() {
    this.rects = [];
  }

  hasLineOfSight(from, to) {
    return hasLineOfSight(this, from.x, from.z, to.x, to.z);
  }

  overlaps(x, z, radius = PLAYER_RADIUS) {
    return this.rects.some((rect) => circleRectOverlap(x, z, radius, rect));
  }

  moveTo(x, z, radius = PLAYER_RADIUS) {
    return { x: this.resolveX(x, z, radius), z: this.resolveZ(z, x, radius) };
  }

  moveBy(from, deltaX, deltaZ, radius = PLAYER_RADIUS) {
    let x = from.x;
    let z = from.z;
    if (Math.abs(deltaX) > 0.0000001) x = this.resolveX(from.x + deltaX, from.z, radius, from.x);
    if (Math.abs(deltaZ) > 0.0000001) z = this.resolveZ(from.z + deltaZ, x, radius, from.z);
    return { x, z };
  }

  resolveX(value, fixedZ, radius, fromX = value) {
    let result = value;
    for (let pass = 0; pass < 4; pass += 1) {
      let changed = false;
      for (const rect of this.rects) {
        if (!circleRectOverlap(result, fixedZ, radius, rect)) continue;
        const low = rect.minX - radius;
        const high = rect.maxX + radius;
        const center = (rect.minX + rect.maxX) / 2;
        const next = fromX < center ? low : high;
        if (Math.abs(next - result) > 0.0000001) {
          result = next;
          changed = true;
        }
      }
      if (!changed) break;
    }
    return result;
  }

  resolveZ(value, fixedX, radius, fromZ = value) {
    let result = value;
    for (let pass = 0; pass < 4; pass += 1) {
      let changed = false;
      for (const rect of this.rects) {
        if (!circleRectOverlap(fixedX, result, radius, rect)) continue;
        const low = rect.minZ - radius;
        const high = rect.maxZ + radius;
        const center = (rect.minZ + rect.maxZ) / 2;
        const next = fromZ < center ? low : high;
        if (Math.abs(next - result) > 0.0000001) {
          result = next;
          changed = true;
        }
      }
      if (!changed) break;
    }
    return result;
  }

  nearestWallDistance(x, z, directionX, directionZ) {
    let best = Infinity;
    for (const rect of this.rects) {
      // Approximate distance to the rectangle along the movement ray.
      for (const [px, pz] of [[rect.minX, rect.minZ], [rect.maxX, rect.minZ], [rect.minX, rect.maxZ], [rect.maxX, rect.maxZ]]) {
        const dx = px - x;
        const dz = pz - z;
        const projection = dx * directionX + dz * directionZ;
        if (projection > 0) best = Math.min(best, projection);
      }
    }
    return best;
  }
}
