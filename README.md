# Granny Legacy Mobile — Chromebook & Android Install Guide

A static, responsive compatibility site for the **official Granny Legacy Mobile APK** published by OmGi on GameJolt. It explains how to install and run the real Android build on a Chromebook with Android app support, or on a phone/tablet — and it explains plainly why that APK cannot run inside a Chrome browser tab.

The repository also contains a separate, from-scratch browser port of the mobile build's core loop under `game/`. The port is an independent WebGL reimplementation written for this repository; it does **not** contain, extract, or redistribute any OmGi binary, and it does not replace the official APK. The download buttons still link to the official GameJolt page; nothing there is modified, re-signed, or redistributed.

## Why the site exists

Granny Legacy Mobile is distributed as an Android application package (`.apk`). Chrome runs web content (HTML, CSS, JavaScript, WebGL, WebAssembly), not Android packages. A Chrome tab has no Android runtime, so a genuine browser version would require a separate WebGL/HTML5 export from the developer — which OmGi has not published for Granny Legacy. Rebuilding the game from scratch would be a different project and would not use the real APK.

On a Chromebook, the supported path is the Android compatibility container: install the official APK once, then launch it from the ChromeOS launcher. The site walks through that process, including an ADB fallback for devices where the Files-app installer is blocked.

## What is included

- `index.html` — the guide, install checklist, troubleshooting, FAQ, and compatibility notes.
- `styles.css` — self-contained responsive styling; no external fonts or images.
- `js/app.js` — device detection, checklist persistence, clipboard buttons, install-prompt handling, and toast feedback.
- `js/compat.js` — pure platform/version helpers used by both the UI and tests.
- `CHROMEBOOK-SETUP.txt` — a plain-text companion guide with the device matrix, step-by-step instructions, troubleshooting, and a verification checklist.
- `game/` — the browser port: first-person survival loop, procedural WebGL renderer, enemy AI, synthesised audio, and touch controls. See [Browser port](#browser-port).
- `tests/` — Node unit tests for the compatibility logic and jsdom smoke tests for the page.
- `scripts/check-links.mjs` — validates local links and same-page anchors.
- `icons/`, `manifest.webmanifest`, `sw.js` — PWA metadata and progressive offline caching for the guide itself (not for the game).

## Browser port

`game/` is a playable browser port of the first-person core loop of the mobile build (v1.3.3): explore the house, search drawers and containers, collect five car parts and fuel, find the security code, and escape through the front door or the car. Granny, Grandpa, and Slendrina each have their own behaviour, and the run is timed across five days.

It is rendered with Three.js 0.187.0 (vendored in `vendor/` so it works without a CDN) rather than Construct 2: Construct 2 is a 2D event-sheet engine and cannot produce the first-person 3D view. The port is a reimplementation of the mechanics, not a conversion of the APK.

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/game/>. Controls: WASD to move, mouse to look, `E` interact, `F` disarm bear traps, `Space` drop, `C` crouch, `R` hide, `Esc` pause. Touch devices get a virtual joystick, a look pad, and action buttons.

The port is deliberately modest: procedural canvas textures, no external art or audio files, and a capped pixel ratio so it stays usable on Chromebook-class hardware. It is a focused slice of the loop — exploration, stealth, hiding, item collection, and the two escape routes — rather than the full commercial game's coin shop, holiday variants, or every scripted sequence.

## Run locally

The site is plain static files; no build step is required.

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly with `file://` is not recommended: module scripts and same-origin service-worker registration are unreliable under that scheme.

## Tests

```bash
npm install
npm test
npm run check:links
```

`npm test` runs:

- `tests/compat.test.mjs` — ChromeOS/Android/iOS/desktop detection, version comparison, APK filename handling, and release metadata.
- `tests/app.test.mjs` — jsdom smoke tests for the rendered shell, device banner, checklist persistence/progress, clipboard feedback, and install-prompt flow.
- `tests/links.test.mjs` — local file and anchor resolution.
- `tests/game-rules.test.mjs`, `tests/game-collision.test.mjs`, `tests/game-movement.test.mjs`, `tests/game-enemy.test.mjs`, `tests/game-game.test.mjs`, `tests/game-level.test.mjs` — headless tests for the port's rules, collision, movement, AI, game state, and level construction.
- `tests/game-session.test.mjs` — jsdom integration test that boots the session, runs the timer, unlocks the front door, wins by car, takes damage, and drives the pause and end screens.

The tests do not download or execute the game APK. They validate the guide's logic and markup.

## Deploy to GitHub Pages

1. Push this branch to the repository.
2. In the repository settings, open **Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push again (or run the workflow manually). The included workflow at `.github/workflows/pages.yml` uploads the site and deploys it.

   The first run may stop at the Pages configuration step if the repository has no Pages site yet. `GITHUB_TOKEN` cannot enable Pages by itself; after enabling it in Settings, re-run the workflow. This is a one-time permission step, not a code change.

The intended public URL is:

<https://jjo268713-cpu.github.io/tungtungcracked/>

## Updating the guide

- Current mobile version and date are recorded in `js/compat.js` (`RELEASE`) and in the version section.
- If the official build changes, update the version references and the download instructions; the install flow itself rarely changes.
- Keep the “official source” link pointed at the GameJolt page. Do not mirror the APK into this repository.
- Re-run `npm test` and `npm run check:links` after content changes.

## Project structure

```text
.
├── index.html
├── styles.css
├── CHROMEBOOK-SETUP.txt
├── manifest.webmanifest
├── sw.js
├── js/
│   ├── app.js
│   └── compat.js
├── game/
│   ├── index.html
│   ├── main.js
│   ├── session.js
│   ├── style.css
│   ├── core/        # collision, audio, procedural textures
│   ├── entities/    # player controller, enemy AI
│   ├── game/        # rules, inventory, game orchestrator
│   ├── render/      # WebGL renderer and scene assembly
│   ├── ui/          # HUD, keypad, touch controls
│   └── world/       # level layout and props
├── vendor/          # vendored Three.js 0.187.0 (module + core)
├── tests/
├── scripts/
└── .github/workflows/pages.yml
```

## Scope and limitations

- The guide targets Chromebooks with Android app support and Android phones/tablets. Chromebooks without Android app support cannot run the APK natively; a Linux-based emulator is the only fallback, and it is hardware-dependent.
- Exact ChromeOS and Android menu labels vary by version. The instructions describe the common paths and note where labels may differ.
- The game's own performance varies by device. The performance section is a starting point, not a benchmark.
- No APK is hosted here. Download only from the official GameJolt page: <https://gamejolt.com/games/grannylegacy/1011593>.
- The browser port is an independent fan reimplementation of mechanics and pacing. It is not affiliated with OmGi, and it does not ship any artwork, audio, or code extracted from the commercial game.

## Credits and legal

**Granny Legacy** was created by **OmGi** and is distributed through **GameJolt**. It is based on **Granny**, created by **DVloper**. This guide is an independent, fan-made resource; it is not affiliated with, endorsed by, or sponsored by those creators. All trademarks and game assets belong to their respective owners.

The repository does not host, modify, or redistribute the game. If you need to report an issue with the game itself, use the official GameJolt page rather than this guide.
