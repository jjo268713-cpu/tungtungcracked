import { GAME_TIMING } from '../game/Game.js';

const ICONS = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.6-9A5.4 5.4 0 0 1 12 6.6 5.4 5.4 0 0 1 21.6 12c-2.1 4.3-9.6 9-9.6 9z"/></svg>',
  drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3.5 4.2 6 7.4 6 10.4A6 6 0 0 1 6 13.4C6 10.4 8.5 7.2 12 3z"/></svg>',
  key: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12 20 3M17 6l3 3M14 9l3 3"/></svg>',
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M19 10h.01M7 14h.01M11 14h.01M15 14h.01M19 14h.01"/></svg>',
  part: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3a4.5 4.5 0 0 0-5.9 5.9L3 13v5h5l5.6-5.6a4.5 4.5 0 0 0 5.9-5.9l-3 3-3-3 3-3z"/></svg>',
  bottle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 3 1v11H7V10l3-1-1-6z"/><path d="M7 19h10"/></svg>'
};

const ITEM_META = {
  key: { label: 'Key', icon: ICONS.key },
  code: { label: 'Code', icon: ICONS.code },
  carKey: { label: 'Car key', icon: ICONS.key },
  battery: { label: 'Battery', icon: ICONS.part },
  gasoline: { label: 'Gasoline', icon: ICONS.bottle },
  sparkPlug: { label: 'Spark plug', icon: ICONS.part },
  wrench: { label: 'Wrench', icon: ICONS.part },
  enginePart: { label: 'Engine part', icon: ICONS.part },
  bottle: { label: 'Bottle', icon: ICONS.bottle }
};

const ITEM_ORDER = ['key', 'code', 'carKey', 'battery', 'gasoline', 'sparkPlug', 'wrench', 'enginePart', 'bottle'];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgIcon(name) {
  const template = document.createElement('template');
  template.innerHTML = name;
  return template.content.firstElementChild;
}

export function createHud() {
  const root = el('div', 'hud');
  root.innerHTML = `
    <div class="hud__top">
      <div class="hud__block hud__timer">
        <span class="hud__label">Day <span data-day>1</span>/5</span>
        <div class="hud__bar"><div class="hud__fill" data-time></div></div>
        <span class="hud__value" data-clock>1:02</span>
      </div>
      <div class="hud__block hud__vitals">
        <div class="hud__label">Health</div>
        <div class="hud__hearts" data-hearts></div>
        <div class="hud__sanity"><span data-sanity-label>Focus</span><div class="hud__bar hud__bar--thin"><div class="hud__fill hud__fill--sanity" data-sanity></div></div></div>
      </div>
      <div class="hud__block hud__objectives">
        <div class="hud__label">Escape</div>
        <div class="hud__obj-row"><span data-obj-car>Car 0/5</span><span data-obj-fuel></span></div>
        <div class="hud__obj-row"><span data-obj-code></span><span data-obj-key></span></div>
      </div>
    </div>
    <div class="hud__hint" data-hint>Press <kbd>E</kbd> to interact</div>
    <div class="hud__inventory" data-inventory></div>
    <div class="hud__crosshair" data-crosshair><span></span><span></span><span></span><span></span></div>
    <div class="hud__toast" data-toast role="status"></div>
    <div class="hud__pad" data-pad hidden>
      <div class="hud__pad-card" role="dialog" aria-modal="true" aria-label="Front door keypad">
        <h2>Security code</h2>
        <p>Enter the three-digit code.</p>
        <div class="hud__pad-display" data-pad-display>— — —</div>
        <div class="hud__pad-keys" data-pad-keys></div>
        <button class="hud__pad-close" type="button" data-pad-close>Cancel</button>
      </div>
    </div>
    <div class="hud__screen" data-screen hidden>
      <div class="hud__screen-card">
        <p class="hud__eyebrow" data-screen-eyebrow>Granny: Legacy</p>
        <h1 data-screen-title>Granny: Legacy</h1>
        <p class="hud__screen-copy" data-screen-copy></p>
        <div class="hud__screen-stats" data-screen-stats></div>
        <div class="hud__screen-actions" data-screen-actions></div>
      </div>
    </div>
  `;
  const refs = {
    root,
    day: root.querySelector('[data-day]'),
    time: root.querySelector('[data-time]'),
    clock: root.querySelector('[data-clock]'),
    hearts: root.querySelector('[data-hearts]'),
    sanity: root.querySelector('[data-sanity]'),
    sanityLabel: root.querySelector('[data-sanity-label]'),
    objCar: root.querySelector('[data-obj-car]'),
    objFuel: root.querySelector('[data-obj-fuel]'),
    objCode: root.querySelector('[data-obj-code]'),
    objKey: root.querySelector('[data-obj-key]'),
    hint: root.querySelector('[data-hint]'),
    inventory: root.querySelector('[data-inventory]'),
    crosshair: root.querySelector('[data-crosshair]'),
    toast: root.querySelector('[data-toast]'),
    pad: root.querySelector('[data-pad]'),
    padDisplay: root.querySelector('[data-pad-display]'),
    padKeys: root.querySelector('[data-pad-keys]'),
    padClose: root.querySelector('[data-pad-close]'),
    screen: root.querySelector('[data-screen]'),
    screenEyebrow: root.querySelector('[data-screen-eyebrow]'),
    screenTitle: root.querySelector('[data-screen-title]'),
    screenCopy: root.querySelector('[data-screen-copy]'),
    screenStats: root.querySelector('[data-screen-stats]'),
    screenActions: root.querySelector('[data-screen-actions]')
  };

  let toastTimer = 0;
  let lastHearts = -1;
  let lastInventoryKey = '';

  function toast(message) {
    refs.toast.textContent = message;
    refs.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), 2600);
  }

  function renderHearts(count, max) {
    if (count === lastHearts) return;
    lastHearts = count;
    refs.hearts.replaceChildren();
    for (let index = 0; index < max; index += 1) {
      const heart = el('span', index < count ? 'hud__heart is-full' : 'hud__heart');
      heart.innerHTML = ICONS.heart;
      refs.hearts.appendChild(heart);
    }
  }

  function renderInventory(inventory, held) {
    const key = inventory.join(',') + '|' + held;
    if (key === lastInventoryKey) return;
    lastInventoryKey = key;
    refs.inventory.replaceChildren();
    for (const itemId of ITEM_ORDER) {
      const count = inventory.filter((value) => value === itemId).length;
      if (!count && itemId !== held) continue;
      const slot = el('div', 'hud__slot' + (held === itemId ? ' is-held' : ''));
      slot.innerHTML = (ITEM_META[itemId]?.icon ?? ICONS.part) + '<span></span>';
      const label = slot.querySelector('span');
      label.textContent = ITEM_META[itemId]?.label ?? itemId;
      if (count > 1) label.textContent += ` ×${count}`;
      refs.inventory.appendChild(slot);
    }
  }

  function renderObjectives(state) {
    const parts = state.carParts ?? 0;
    const total = state.carPartsTotal ?? 5;
    refs.objCar.textContent = `Car ${parts}/${total}`;
    refs.objCar.classList.toggle('is-complete', parts === total);
    refs.objFuel.textContent = state.fuel > 0 ? 'Fuel ready' : 'No fuel';
    refs.objFuel.classList.toggle('is-complete', state.fuel > 0);
    refs.objCode.textContent = state.hasCode ? 'Code found' : 'Code missing';
    refs.objCode.classList.toggle('is-complete', Boolean(state.hasCode));
    refs.objKey.textContent = state.hasKey ? 'Front key' : 'Key missing';
    refs.objKey.classList.toggle('is-complete', Boolean(state.hasKey));
  }

  function update(state) {
    if (!state) return;
    refs.day.textContent = String(state.day ?? 1);
    const ratio = clamp(state.timeLeft / (GAME_TIMING.daySeconds * GAME_TIMING.maxDays), 0, 1);
    refs.time.style.width = `${(ratio * 100).toFixed(2)}%`;
    refs.clock.textContent = formatClock(state.timeLeft);
    renderHearts(state.health ?? 0, state.maxHealth ?? 1);
    const sanityRatio = clamp(state.sanity ?? 1, 0, 1);
    refs.sanity.style.width = `${(sanityRatio * 100).toFixed(2)}%`;
    refs.sanity.classList.toggle('is-low', sanityRatio < 0.35);
    renderInventory(state.inventory ?? [], state.held ?? null);
    renderObjectives(state);
    refs.root.classList.toggle('is-hidden', state.phase === 'menu' || state.phase === 'ready');
    refs.root.classList.toggle('is-paused', state.phase === 'paused');
  }

  function showToast(message) {
    toast(message);
  }

  function setHint(text) {
    refs.hint.textContent = '';
    if (text) refs.hint.appendChild(document.createTextNode(text));
    refs.hint.classList.toggle('is-visible', Boolean(text));
  }

  function showScreen({ eyebrow = 'Granny: Legacy', title, copy = '', stats = [], actions = [] }) {
    refs.screenEyebrow.textContent = eyebrow;
    refs.screenTitle.textContent = title;
    refs.screenCopy.textContent = copy;
    refs.screenStats.replaceChildren();
    for (const stat of stats) {
      const row = el('div', 'hud__stat');
      row.append(el('span', 'hud__stat-label', stat.label), el('span', 'hud__stat-value', stat.value));
      refs.screenStats.appendChild(row);
    }
    refs.screenActions.replaceChildren();
    for (const action of actions) {
      const button = el('button', `hud__button${action.primary ? ' hud__button--primary' : ''}`, action.label);
      button.type = 'button';
      button.addEventListener('click', action.onClick);
      refs.screenActions.appendChild(button);
    }
    refs.screen.hidden = false;
    refs.screen.classList.add('is-visible');
  }

  function hideScreen() {
    refs.screen.classList.remove('is-visible');
    refs.screen.hidden = true;
  }

  function showKeypad(onSubmit, onCancel) {
    refs.pad.hidden = false;
    refs.pad.classList.add('is-visible');
    refs.padDisplay.textContent = '— — —';
    let entry = '';
    let closed = false;
    refs.padKeys.replaceChildren();
    for (let digit = 1; digit <= 9; digit += 1) {
      const button = el('button', 'hud__key', String(digit));
      button.type = 'button';
      button.addEventListener('click', () => press(String(digit)));
      refs.padKeys.appendChild(button);
    }
    const clear = el('button', 'hud__key hud__key--ghost', 'C');
    clear.type = 'button';
    clear.setAttribute('aria-label', 'Clear');
    clear.addEventListener('click', () => {
      entry = '';
      refs.padDisplay.textContent = '— — —';
    });
    refs.padKeys.appendChild(clear);
    const zero = el('button', 'hud__key', '0');
    zero.type = 'button';
    zero.addEventListener('click', () => press('0'));
    refs.padKeys.appendChild(zero);
    const enter = el('button', 'hud__key hud__key--enter', '✓');
    enter.type = 'button';
    enter.setAttribute('aria-label', 'Submit code');
    enter.addEventListener('click', submit);
    refs.padKeys.appendChild(enter);
    refs.padClose.onclick = () => {
      closed = true;
      refs.pad.hidden = true;
      refs.pad.classList.remove('is-visible');
      if (onCancel) onCancel();
    };
    function press(digit) {
      if (entry.length >= 3) return;
      entry += digit;
      refs.padDisplay.textContent = entry.split('').join(' ');
      if (entry.length === 3) setTimeout(submit, 180);
    }
    function submit() {
      if (closed) return;
      closed = true;
      refs.pad.hidden = true;
      refs.pad.classList.remove('is-visible');
      if (entry.length === 3) onSubmit(entry);
      entry = '';
    }
    return { close: () => { closed = true; refs.pad.hidden = true; refs.pad.classList.remove('is-visible'); } };
  }

  function setPaused(paused) {
    refs.root.classList.toggle('is-paused', paused);
  }

  function destroy() {
    clearTimeout(toastTimer);
    refs.root.remove();
  }

  return { root, update, showToast, setHint, showScreen, hideScreen, showKeypad, setPaused, destroy };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

export { ITEM_META, ITEM_ORDER, formatClock };
