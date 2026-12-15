// Virtual joystick, look pad, and action buttons for touch devices.

const STICK_RADIUS = 58;
const DEAD_ZONE = 0.12;
const MAX_LOOK_SPEED = 2.4;

export function createTouchControls(root, actions) {
  const layer = document.createElement('div');
  layer.className = 'touch';
  layer.innerHTML = `
    <div class="touch__stick" data-stick><div class="touch__knob" data-knob></div></div>
    <div class="touch__look" data-look></div>
    <div class="touch__actions">
      <button class="touch__btn touch__btn--interact" type="button" data-action="interact" aria-label="Interact">E</button>
      <button class="touch__btn" type="button" data-action="crouch" aria-label="Crouch">C</button>
      <button class="touch__btn" type="button" data-action="drop" aria-label="Drop item">⤓</button>
      <button class="touch__btn" type="button" data-action="hide" aria-label="Hide">R</button>
      <button class="touch__btn" type="button" data-action="light" aria-label="Flashlight">L</button>
    </div>
  `;
  root.appendChild(layer);

  const stick = layer.querySelector('[data-stick]');
  const knob = layer.querySelector('[data-knob]');
  const look = layer.querySelector('[data-look]');
  const buttonFor = (name) => layer.querySelector(`[data-action="${name}"]`);
  const pointerId = { stick: null, look: null };
  const origin = { x: 0, y: 0 };
  const touch = { x: 0, y: 0, active: false, lookX: 0, lookY: 0, lookActive: false };

  function releaseStick() {
    pointerId.stick = null;
    touch.x = 0;
    touch.y = 0;
    touch.active = false;
    knob.style.transform = 'translate(-50%, -50%) scale(1)';
    stick.classList.remove('is-active');
  }

  stick.addEventListener('pointerdown', (event) => {
    if (pointerId.stick !== null) return;
    pointerId.stick = event.pointerId;
    stick.setPointerCapture?.(event.pointerId);
    stick.classList.add('is-active');
    const rect = stick.getBoundingClientRect();
    origin.x = rect.left + rect.width / 2;
    origin.y = rect.top + rect.height / 2;
  });

  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId.stick) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    const distance = Math.hypot(dx, dy);
    const clamped = Math.min(distance, STICK_RADIUS);
    const angle = Math.atan2(dy, dx);
    const nx = clamped > 0 ? Math.cos(angle) * clamped / STICK_RADIUS : 0;
    const ny = clamped > 0 ? Math.sin(angle) * clamped / STICK_RADIUS : 0;
    const magnitude = Math.hypot(nx, ny);
    if (magnitude <= DEAD_ZONE) {
      touch.x = 0;
      touch.y = 0;
      touch.active = false;
    } else {
      const scale = Math.min(1, (magnitude - DEAD_ZONE) / (1 - DEAD_ZONE));
      touch.x = (nx / magnitude) * scale;
      touch.y = (ny / magnitude) * scale;
      touch.active = true;
    }
    knob.style.transform = `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6}px))`;
  });

  function endStick(event) {
    if (event.pointerId !== pointerId.stick) return;
    releaseStick();
  }
  stick.addEventListener('pointerup', endStick);
  stick.addEventListener('pointercancel', endStick);

  const lookOrigin = { x: 0, y: 0 };
  look.addEventListener('pointerdown', (event) => {
    if (pointerId.look !== null) return;
    pointerId.look = event.pointerId;
    look.setPointerCapture?.(event.pointerId);
    look.classList.add('is-active');
    touch.lookActive = true;
    lookOrigin.x = event.clientX;
    lookOrigin.y = event.clientY;
  });

  look.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId.look) return;
    const dx = event.clientX - lookOrigin.x;
    const dy = event.clientY - lookOrigin.y;
    lookOrigin.x = event.clientX;
    lookOrigin.y = event.clientY;
    touch.lookX = Math.max(-3, Math.min(3, dx * 0.03));
    touch.lookY = Math.max(-3, Math.min(3, dy * 0.03));
  });

  function endLook(event) {
    if (event.pointerId !== pointerId.look) return;
    pointerId.look = null;
    touch.lookActive = false;
    look.classList.remove('is-active');
  }
  look.addEventListener('pointerup', endLook);
  look.addEventListener('pointercancel', endLook);

  for (const name of ['interact', 'crouch', 'drop', 'hide', 'light']) {
    const button = buttonFor(name);
    if (!button) continue;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      actions[name]?.();
      button.classList.add('is-pressed');
    });
    const release = () => button.classList.remove('is-pressed');
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
  }

  return {
    element: layer,
    getMove() {
      return { x: touch.x, y: touch.y, active: touch.active };
    },
    applyLook(deltaX, deltaY) {
      return { x: deltaX, y: deltaY };
    },
    consumeLook() {
      const value = { x: touch.lookX, y: touch.lookY };
      touch.lookX = 0;
      touch.lookY = 0;
      return value;
    },
    isLookActive() {
      return touch.lookActive;
    },
    destroy() {
      releaseStick();
      pointerId.look = null;
      layer.remove();
    }
  };
}

export const TOUCH_DEFAULTS = Object.freeze({ stickRadius: STICK_RADIUS, deadZone: DEAD_ZONE, maxLookSpeed: MAX_LOOK_SPEED });
