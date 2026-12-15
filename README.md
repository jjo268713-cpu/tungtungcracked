# FRAME — personal video library

A lightweight, static video-library website. It includes a direct integration for Vidrock's publicly documented movie/TV catalog routes and embed URL patterns, plus a personal collection for HTTP(S) video file and watch-page URLs. Personal items are stored in the current browser's local storage. Vidrock is an independent upstream service; availability, CORS, embedding permission, and playable content are controlled by Vidrock.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Or use any static file server. The site has no build step or runtime dependencies.

## Deploy on GitHub Pages

The included workflow publishes the repository root on pushes to `main` and via manual dispatch. In the GitHub repository, open **Settings → Pages**, select **GitHub Actions** as the build and deployment source, then push to `main` (or run the workflow manually). A GitHub Pages URL is assigned by GitHub after deployment; this repository does not have a deployment URL until configured there.

## Playback notes

- Any absolute or scheme-less HTTP(S) video/watch-page URL can be saved. Direct media files may play in-browser; if they do not, use the card's external-link action to open the original page.
- MP4 and WebM are the intended direct-play formats. Codec support varies by browser and device.
- HLS playback is not bundled. It works only where the browser natively supports the stream format.
- A host can prevent browser playback through access controls or cross-origin restrictions. The site cannot override those restrictions.
- The documented Vidrock list endpoints returned 404, and a documented example embed reported unavailable content when checked on 2026-12-15. The site shows these upstream failures instead of fabricating data.
- Library data is local to the browser and is not synchronized or backed up.

## Project files

- `index.html` — semantic page structure and dialogs.
- `styles.css` — responsive layout and visual styles.
- `app.js` — local library, filtering, favorites, documented Vidrock catalog GETs and embed URL construction, plus direct-video playback.
- `.github/workflows/pages.yml` — static GitHub Pages deployment workflow.
