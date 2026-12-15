// Shared game rules. Kept free of DOM and WebGL so the logic can be unit-tested.

export const SECURITY_CODE = '482';

export const ITEMS = Object.freeze({
  key: { id: 'key', name: 'Padlock Key', short: 'Key', icon: 'key', carPart: false },
  code: { id: 'code', name: 'Security Note', short: 'Note', icon: 'note', carPart: false },
  carKey: { id: 'carKey', name: 'Car Key', short: 'Car Key', icon: 'carKey', carPart: false },
  battery: { id: 'battery', name: 'Battery', short: 'Battery', icon: 'battery', carPart: true },
  gasoline: { id: 'gasoline', name: 'Gasoline', short: 'Gas', icon: 'gasoline', carPart: true },
  sparkPlug: { id: 'sparkPlug', name: 'Spark Plug', short: 'Plug', icon: 'sparkPlug', carPart: true },
  wrench: { id: 'wrench', name: 'Wrench', short: 'Wrench', icon: 'wrench', carPart: true },
  enginePart: { id: 'enginePart', name: 'Engine Part', short: 'Part', icon: 'enginePart', carPart: true }
});

export const CAR_PARTS = Object.freeze(['battery', 'gasoline', 'sparkPlug', 'wrench', 'enginePart']);

export const DIFFICULTIES = Object.freeze({
  easy: { id: 'easy', label: 'Easy', speed: 1.55, vision: 6.5, hearing: 6.5, maxHits: 6 },
  normal: { id: 'normal', label: 'Normal', speed: 1.95, vision: 8.0, hearing: 8.0, maxHits: 5 },
  hard: { id: 'hard', label: 'Hard', speed: 2.35, vision: 9.0, hearing: 9.0, maxHits: 4 },
  extreme: { id: 'extreme', label: 'Extreme', speed: 2.75, vision: 10.0, hearing: 10.0, maxHits: 3 }
});

export const DEFAULT_DIFFICULTY = 'normal';

export class Inventory {
  constructor(capacity = 8) {
    this.capacity = capacity;
    this.slots = new Array(capacity).fill(null);
  }

  add(itemId, count = 1) {
    const item = ITEMS[itemId];
    if (!item || count <= 0) return false;
    let remaining = count;
    for (let i = 0; i < this.slots.length && remaining > 0; i += 1) {
      if (!this.slots[i]) {
        this.slots[i] = itemId;
        remaining -= 1;
      }
    }
    return remaining === 0;
  }

  remove(itemId, count = 1) {
    let removed = 0;
    for (let i = 0; i < this.slots.length && removed < count; i += 1) {
      if (this.slots[i] === itemId) {
        this.slots[i] = null;
        removed += 1;
      }
    }
    return removed;
  }

  get isFull() {
    return this.slots.every(Boolean);
  }

  has(itemId, count = 1) {
    return this.countOf(itemId) >= count;
  }

  countOf(itemId) {
    return this.slots.reduce((total, slot) => total + (slot === itemId ? 1 : 0), 0);
  }

  serialize() {
    return this.slots.filter(Boolean);
  }

  load(slots) {
    if (!Array.isArray(slots)) return;
    this.slots = new Array(this.capacity).fill(null);
    slots.slice(0, this.capacity).forEach((itemId, index) => {
      this.slots[index] = Object.prototype.hasOwnProperty.call(ITEMS, itemId) ? itemId : null;
    });
  }
}

export function missingCarParts(inventory) {
  return CAR_PARTS.filter((part) => !inventory.has(part));
}

export function hasCompleteCarKit(inventory) {
  return missingCarParts(inventory).length === 0;
}

export function normalizeDifficulty(value) {
  return DIFFICULTIES[value] ? value : DEFAULT_DIFFICULTY;
}

export function codeMatches(input) {
  return String(input || '').replace(/\D/g, '') === SECURITY_CODE;
}

export function nextHitState(hits, maxHits) {
  const next = hits + 1;
  return { hits: next, exhausted: next >= maxHits };
}
