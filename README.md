# FRAME — personal video library

A lightweight, static video-library website. Add direct HTTP(S) video URLs you are authorized to access; organize them as movies or series, search, save favorites, and play compatible formats in the browser. Items are stored in the current browser's local storage. No catalog scraping, external API calls, or server are required.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Or use any static file server. The site has no build step or runtime dependencies.

## Deploy on GitHub Pages

The included workflow publishes the repository root on pushes to `main` and via manual dispatch. In the GitHub repository, open **Settings → Pages**, select **GitHub Actions** as the build and deployment source, then push to `main` (or run the workflow manually). A GitHub Pages URL is assigned by GitHub after deployment; this repository does not have a deployment URL until configured there.

## Playback notes

- Only direct video files/streams that your browser can play are supported; embedded provider pages are not.
- MP4 and WebM are the intended formats. Codec support varies by browser and device.
- HLS playback is not bundled. It works only where the browser natively supports the stream format.
- A host can prevent browser playback through access controls or cross-origin restrictions. The site cannot override those restrictions.
- Library data is local to the browser and is not synchronized or backed up.

## Project files

- `index.html` — semantic page structure and dialogs.
- `styles.css` — responsive layout and visual styles.
- `app.js` — local library, filtering, favorites, validation, and video playback.
- `.github/workflows/pages.yml` — static GitHub Pages deployment workflow.
