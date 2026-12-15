import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
const CHROMEOS_UA =
  'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

async function loadGuide(userAgent = CHROMEOS_UA) {
  const html = await readFile(resolve(ROOT, 'index.html'), 'utf8');
  const dom = new JSDOM(html, {
    url: 'https://jjo268713-cpu.github.io/tungtungcracked/',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  Object.defineProperty(dom.window.navigator, 'userAgent', {
    value: userAgent,
    configurable: true
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  return dom;
}

test('guide shell renders and detects ChromeOS', async () => {
  const dom = await loadGuide();
  const { document } = dom.window;

  assert.equal(document.title.includes('Granny Legacy'), true);
  assert.ok(document.getElementById('main'));
  assert.ok(document.getElementById('install'));
  assert.ok(document.getElementById('chromebook'));
  assert.ok(document.getElementById('troubleshooting'));
  assert.ok(document.getElementById('faq'));

  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}`);

  const banner = document.getElementById('device-banner');
  assert.equal(banner.dataset.platform, 'chromeos');
  assert.match(document.getElementById('device-badge').textContent, /ChromeOS/);
  assert.match(document.getElementById('device-title').textContent, /ChromeOS/);

  dom.window.close();
});

test('checklist persists, updates progress, and resets', async () => {
  const dom = await loadGuide();
  const { document, localStorage } = dom.window;

  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}-checklist`);

  const first = document.querySelector('input[data-step="1"]');
  const progressCount = document.getElementById('progress-count');
  const track = document.getElementById('progress-track');
  const step = document.getElementById('step-1');

  assert.equal(progressCount.textContent, '0');
  assert.equal(Number(track.value), 0);
  assert.equal(step.classList.contains('is-done'), false);

  first.click();
  assert.equal(first.checked, true);
  assert.equal(progressCount.textContent, '1');
  assert.equal(Number(track.value), 1);
  assert.equal(step.classList.contains('is-done'), true);

  for (let stepNumber = 2; stepNumber <= 7; stepNumber += 1) {
    document.querySelector(`input[data-step="${stepNumber}"]`).click();
  }
  assert.equal(progressCount.textContent, '7');
  assert.equal(Number(track.value), 7);
  assert.equal(document.querySelectorAll('.step.is-done').length, 7);

  const saved = JSON.parse(localStorage.getItem('grannylegacy-install-checklist-v1'));
  assert.deepEqual(saved, { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true });

  document.getElementById('reset-checklist').click();
  assert.equal(progressCount.textContent, '0');
  assert.equal(step.classList.contains('is-done'), false);
  assert.deepEqual(JSON.parse(localStorage.getItem('grannylegacy-install-checklist-v1')), {});

  dom.window.close();
});

test('copy buttons use the clipboard and report status', async () => {
  const dom = await loadGuide();
  const { document } = dom.window;

  let copied = '';
  dom.window.navigator.clipboard = {
    writeText: async (text) => {
      copied = text;
    }
  };

  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}-copy`);

  const button = document.querySelector('[data-copy="adb connect arc"]');
  assert.ok(button);
  button.click();
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));

  assert.equal(copied, 'adb connect arc');
  assert.equal(button.textContent, 'Copied');
  assert.equal(document.getElementById('toast').classList.contains('show'), true);

  dom.window.close();
});

test('install prompt is captured and dismissed after install', async () => {
  const dom = await loadGuide();
  const { document, Event: JSDOMEvent } = dom.window;

  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}-install`);

  const button = document.getElementById('install-app');
  assert.equal(button.hidden, true);

  const event = new JSDOMEvent('beforeinstallprompt');
  event.prompt = () => {};
  event.userChoice = Promise.resolve({ outcome: 'accepted' });
  dom.window.dispatchEvent(event);

  assert.equal(button.hidden, false);

  button.click();
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
  assert.equal(button.hidden, true);

  dom.window.close();
});

test('device banner adapts to Android and iOS', async () => {
  const androidDom = await loadGuide(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
  );
  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}-android`);
  assert.equal(androidDom.window.document.getElementById('device-banner').dataset.platform, 'android');
  assert.match(androidDom.window.document.getElementById('device-badge').textContent, /Android/);
  androidDom.window.close();

  const iosDom = await loadGuide(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
  );
  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}-ios`);
  assert.equal(iosDom.window.document.getElementById('device-banner').dataset.platform, 'ios');
  assert.match(iosDom.window.document.getElementById('device-badge').textContent, /iOS/);
  iosDom.window.close();
});

test('service worker registration does not break the page', async () => {
  const dom = await loadGuide();
  const { document } = dom.window;

  await import(pathToFileURL(resolve(ROOT, 'js/app.js')).href + `?test=${Date.now()}-sw`);

  assert.ok(document.getElementById('year').textContent.length > 0);
  dom.window.close();
});
