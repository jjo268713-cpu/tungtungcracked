// Granny Legacy Mobile install guide — UI behaviour.
// No frameworks, no external requests, no game files.

import { detectPlatform } from './compat.js';

const STORAGE_KEY = 'grannylegacy-install-checklist-v1';
const TOTAL_STEPS = 7;
const VALID_STEPS = new Set(Array.from({ length: TOTAL_STEPS }, (_, index) => index + 1));

let checklist = loadChecklist();
let toastTimer = 0;
let deferredInstallPrompt = null;

function safeStorageGet(key) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Private mode or a full storage quota: the checklist still works for this page view. */
  }
}

function loadChecklist() {
  const raw = safeStorageGet(STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean = {};
    for (const [key, value] of Object.entries(parsed)) {
      const step = Number(key);
      if (VALID_STEPS.has(step) && value === true) clean[step] = true;
    }
    return clean;
  } catch {
    return {};
  }
}

function saveChecklist() {
  safeStorageSet(STORAGE_KEY, JSON.stringify(checklist));
}

function completedCount() {
  return Object.keys(checklist).filter((key) => VALID_STEPS.has(Number(key))).length;
}

function updateChecklistUI() {
  const inputs = Array.from(document.querySelectorAll('input[data-step]'));
  let done = 0;

  for (const input of inputs) {
    const step = Number(input.dataset.step);
    const isDone = checklist[step] === true;
    input.checked = isDone;
    const article = input.closest('.step');
    if (article) article.classList.toggle('is-done', isDone);
    if (isDone) done += 1;
  }

  const track = document.getElementById('progress-track');
  const count = document.getElementById('progress-count');
  const hint = document.getElementById('progress-hint');
  const label = document.getElementById('progress-label');

  if (track) {
    track.max = String(TOTAL_STEPS);
    track.value = String(done);
  }
  if (count) count.textContent = String(done);
  if (hint) {
    if (done === 0) hint.textContent = 'Your progress stays on this device.';
    else if (done === TOTAL_STEPS) hint.textContent = 'All steps complete — launch the game when you are ready.';
    else hint.textContent = `${TOTAL_STEPS - done} step${TOTAL_STEPS - done === 1 ? '' : 's'} to go.`;
  }
  if (label) label.setAttribute('aria-live', 'polite');
}

function initChecklist() {
  const inputs = Array.from(document.querySelectorAll('input[data-step]'));
  for (const input of inputs) {
    input.addEventListener('change', () => {
      const step = Number(input.dataset.step);
      if (!VALID_STEPS.has(step)) return;
      if (input.checked) checklist[step] = true;
      else delete checklist[step];
      saveChecklist();
      updateChecklistUI();
      if (input.checked && completedCount() === TOTAL_STEPS) {
        showToast('Checklist complete. Launch the game when you are ready.');
      }
    });
  }

  const reset = document.getElementById('reset-checklist');
  if (reset) {
    reset.addEventListener('click', () => {
      checklist = {};
      saveChecklist();
      updateChecklistUI();
      showToast('Checklist cleared.');
    });
  }

  updateChecklistUI();
}

function detectAndRender() {
  const banner = document.getElementById('device-banner');
  if (!banner) return;

  const platform = detectPlatform(window.navigator && window.navigator.userAgent);
  banner.dataset.platform = platform.id;
  document.body.dataset.platform = platform.id;

  const badge = document.getElementById('device-badge');
  const title = document.getElementById('device-title');
  const detail = document.getElementById('device-detail');

  if (badge) {
    if (platform.id === 'unknown') badge.textContent = 'Device check';
    else badge.textContent = `${platform.label} detected`;
  }
  if (title) title.textContent = platform.title;
  if (detail) detail.textContent = platform.detail;

  const installNote = document.getElementById('platform-install-note');
  if (installNote && platform.canInstallApk === false) {
    installNote.textContent =
      'This device cannot install Android APKs. The steps below describe the supported Android and ChromeOS path; see the FAQ for alternatives.';
  }
}

function setupCopyButtons() {
  const buttons = Array.from(document.querySelectorAll('[data-copy]'));
  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const text = button.getAttribute('data-copy') || '';
      const original = button.textContent;
      const copied = await copyText(text);
      button.textContent = copied ? 'Copied' : 'Select & copy';
      window.setTimeout(() => {
        button.textContent = original;
      }, 1800);
      showToast(copied ? 'Command copied to clipboard.' : 'Copy failed — select the command and copy it manually.');
    });
  }
}

async function copyText(text) {
  if (!text) return false;
  try {
    if (window.navigator && window.navigator.clipboard) {
      await window.navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Fall through to the legacy path. */
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function setupInstallPrompt() {
  const button = document.getElementById('install-app');
  if (!button) return;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    button.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    button.hidden = true;
    showToast('Guide installed. The game APK still comes from the official GameJolt page.');
  });

  button.addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      showToast('Use your browser’s “Install app” menu to add this guide.');
      return;
    }
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        button.hidden = true;
      }
    } catch {
      deferredInstallPrompt = null;
      showToast('The browser could not open the install prompt. Use its menu instead.');
    }
  });
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('show');
  }, 2800);
}

function registerServiceWorker() {
  if (!('serviceWorker' in window.navigator)) return;
  window.navigator.serviceWorker.register('/sw.js').catch(() => {
    /* Offline caching is a progressive enhancement; the guide still works without it. */
  });
}

function setYear() {
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
}

function init() {
  try {
    initChecklist();
  } catch (error) {
    console.warn('Checklist initialisation failed:', error);
  }
  try {
    detectAndRender();
  } catch (error) {
    console.warn('Device detection failed:', error);
  }
  try {
    setupCopyButtons();
  } catch (error) {
    console.warn('Copy buttons initialisation failed:', error);
  }
  try {
    setupInstallPrompt();
  } catch (error) {
    console.warn('Install prompt initialisation failed:', error);
  }
  setYear();
  registerServiceWorker();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
