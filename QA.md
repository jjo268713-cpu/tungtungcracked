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

The tests use jsdom for DOM behavior; they do not execute WebGL, Android, or the game APK.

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

- No official WebGL/HTML5 build of Granny Legacy Mobile exists; the site does not pretend otherwise.
- Chromebooks without Android app support cannot run the APK natively.
- Managed devices may block unknown-source installs or ADB.
- Version numbers and menu labels change between game builds; the guide avoids promising exact UI labels.
