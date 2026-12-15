// Entry point for the playable port.

import { AudioEngine } from './core/Audio.js';
import { GameSession } from './session.js';

const canvas = document.getElementById('game');
const container = document.getElementById('app');

if (!canvas || !container) {
  document.body.innerHTML = '<p style="padding:2rem;font-family:sans-serif">The game canvas could not be found.</p>';
} else {
  try {
    const audio = new AudioEngine();
    const session = new GameSession({ canvas, container, audio });
    document.getElementById('boot')?.remove();
    session.showStart();
    session.setTouchEnabled(window.matchMedia?.('(pointer: coarse)').matches ?? false);

    const unlock = () => session.unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });

    window.addEventListener('unhandledrejection', (event) => {
      console.error('Game session error', event.reason);
    });

    window.__grannySession = session;
  } catch (error) {
    console.error('Could not start the game session', error);
    document.getElementById('boot')?.remove();
    container.innerHTML = '<div class="noscript">This port could not start WebGL on this device. Try a current Chrome or Edge browser, or install the official Android build using the guide on the main page.</div>';
  }
}
