# QA notes

## Automated checks

Run:

```bash
npm install
npm test
npm run check:links
```

Covered by `npm test`:

- Platform detection for ChromeOS, Android, iOS, desktop, and unknown user agents.
- Numeric version comparison (including `v` prefixes and multi-digit segments).
- APK filename recognition and size formatting.
- Rendered page shell, device banner, checklist persistence, progress updates, reset behavior.
- Clipboard copy feedback.
- `beforeinstallprompt` capture and dismissal.
- Local link and same-page anchor resolution.
- Port rules: inventory capacity/serialization, car-kit detection, security-code comparison, hit exhaustion, difficulty tuning.
- Port collision: circle/rectangle overlap, segment intersection, line-of-sight blocking, axis-separated sliding.
- Port movement: forward motion, wall blocking, diagonal sliding along furniture, crouch speed.
- Port AI: noise alerts, line-of-sight chase, stun, contact damage, patrol movement, Slendrina drift.
- Port game state: night loss, damage loss, code unlock, car escape, inventory full/drop, hiding recovery.
- Port level: scene construction, item placement bounds, door articulation, locked front door, car placement.
- Port session: boot/start screen, timed run, keypad unlock, car escape, damage and loss, pause/resume/restart.

The tests use jsdom for DOM behavior; they do not execute WebGL, Android, or the game APK.

## Browser port checks

The port ships at `game/index.html`. Automated tests cover its logic, but not WebGL rendering, so check it once in a real browser:

- Load `/game/` and confirm the first-person view renders with no console errors.
- Walk with WASD, look with the mouse, and confirm movement stops at walls and slides along furniture.
- Press `E` on a drawer, fridge, door, and item; confirm the HUD hint and feedback.
- Enter `482` on the front-door keypad and confirm the door opens.
- Collect all five car parts plus gasoline, inspect the car, and confirm the escape prompt appears.
- Trigger a grab from Granny and confirm health drops; trigger it again to confirm the loss screen.
- Pause with `Esc`, resume, and restart from the pause menu.
- On a touchscreen, confirm the joystick, look pad, and action buttons work.

## Manual checks before publishing

- Open the page in Chrome at a 320 px viewport and confirm no horizontal scroll.
- Check the sticky header, hero, install checklist, ADB section, and footer.
- Tab through the page: skip link, header links, checklist labels, copy buttons, FAQ accordions.
- Toggle one checklist item and confirm the progress bar and saved state.
- Test the copy buttons on a page served over HTTPS; the fallback is intentional for insecure contexts.
- Test the install-prompt button only on a browser that supports it; it installs the guide, not the game.
- Check the FAQ accordions with keyboard only.
- Review the page at 200% browser zoom.

## Chromebook-specific verification

The APK is not bundled, so this repository cannot perform an on-device install test. The steps in `CHROMEBOOK-SETUP.txt` are written against the current ChromeOS/Android installer behavior and the official GameJolt distribution page. Before recommending a device, verify:

- Settings → Apps shows Google Play Store / Android app support.
- The Files app can open the downloaded `.apk`.
- The Android runtime is updated.
- At least 2.5 GB of storage is free.

## Known limitations

- No official WebGL/HTML5 build of Granny Legacy Mobile exists; the bundled port is a separate, from-scratch fan reimplementation, not a conversion of the APK.
- The port implements a focused slice of the loop (exploration, stealth, hiding, item collection, front-door and car escapes); it is not a feature-complete replacement for the commercial game.
- Chromebooks without Android app support cannot run the APK natively.
- Managed devices may block unknown-source installs or ADB.
- Version numbers and menu labels change between game builds; the guide avoids promising exact UI labels.
