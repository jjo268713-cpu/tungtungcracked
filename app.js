const STORAGE_KEY = 'frame-library-v1';
const palettes = [
  'linear-gradient(145deg,#9b745c 0%,#414b51 48%,#1d2b30 100%)',
  'linear-gradient(145deg,#567c83 0%,#344b60 48%,#1a2435 100%)',
  'linear-gradient(145deg,#bc805b 0%,#734b49 48%,#272832 100%)',
  'linear-gradient(145deg,#8b9876 0%,#516154 48%,#222c2d 100%)',
  'linear-gradient(145deg,#9a6f8f 0%,#594d75 48%,#252536 100%)',
  'linear-gradient(145deg,#bdad7a 0%,#777451 48%,#30352e 100%)'
];
let library = loadLibrary();
let currentFilter = 'all';
let searchTerm = '';
const grid = document.querySelector('#video-grid');
const empty = document.querySelector('#empty-state');
const dialog = document.querySelector('#add-dialog');
const form = document.querySelector('#add-form');
const playerDialog = document.querySelector('#player-dialog');
const player = document.querySelector('#video-player');
let currentVideoUrl = null;

function loadLibrary() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string') : [];
  } catch {
    return [];
  }
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
    return true;
  } catch {
    return false;
  }
}
function safeMediaUrl(value) {
  try {
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
    const url = new URL(candidate);
    return ['https:', 'http:'].includes(url.protocol) && url.hostname ? url.href : null;
  } catch {
    return null;
  }
}
function escapeText(value) { return String(value ?? ''); }
function render() {
  const visible = library.filter(item => {
    const matchesType = currentFilter === 'all' || (currentFilter === 'favorite' ? item.favorite : item.type === currentFilter);
    const query = `${item.title} ${item.note || ''} ${item.year || ''}`.toLowerCase();
    return matchesType && query.includes(searchTerm.toLowerCase());
  });
  document.querySelector('#item-count').textContent = String(library.length);
  grid.replaceChildren();
  for (const item of visible) {
    const card = document.createElement('article');
    card.className = 'video-card';
    const poster = document.createElement('div');
    poster.className = 'poster';
    poster.tabIndex = 0;
    poster.setAttribute('role', 'button');
    poster.setAttribute('aria-label', `Play ${item.title}`);
    poster.style.setProperty('--card-bg', palettes[(item.title.length + (item.year || 0)) % palettes.length]);
    const year = document.createElement('span');
    year.className = 'poster-year'; year.textContent = item.year || (item.type === 'series' ? 'SERIES' : 'VIDEO');
    const title = document.createElement('span');
    title.className = 'poster-label'; title.textContent = item.title;
    const play = document.createElement('span');
    play.className = 'poster-play'; play.textContent = '▶'; play.setAttribute('aria-hidden', 'true');
    poster.append(year, title, play);
    poster.addEventListener('click', () => playItem(item));
    poster.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); playItem(item); } });
    const row = document.createElement('div'); row.className = 'card-row';
    const cardTitle = document.createElement('span'); cardTitle.className = 'card-title'; cardTitle.textContent = item.title;
    const actions = document.createElement('span'); actions.className = 'card-actions';
    const openSource = document.createElement('button'); openSource.className = 'source-button'; openSource.type = 'button'; openSource.textContent = '↗'; openSource.title = 'Open the original video or watch page'; openSource.setAttribute('aria-label', `Open source page for ${item.title}`);
    openSource.addEventListener('click', () => window.open(item.url, '_blank', 'noopener,noreferrer'));
    const favorite = document.createElement('button'); favorite.className = `favorite-button${item.favorite ? ' saved' : ''}`; favorite.type = 'button'; favorite.textContent = item.favorite ? '♥' : '♡'; favorite.setAttribute('aria-label', item.favorite ? `Remove ${item.title} from saved` : `Save ${item.title}`);
    favorite.addEventListener('click', () => { item.favorite = !item.favorite; persist(); render(); });
    actions.append(openSource, favorite);
    row.append(cardTitle, actions);
    const meta = document.createElement('div'); meta.className = 'card-meta'; meta.textContent = `${item.type === 'series' ? 'SERIES' : 'MOVIE'}${item.year ? ` · ${item.year}` : ''}`;
    card.append(poster, row, meta);
    if (item.note) { const note = document.createElement('div'); note.className = 'card-note'; note.textContent = item.note; card.append(note); }
    grid.append(card);
  }
  const isEmpty = library.length === 0;
  empty.classList.toggle('visible', isEmpty);
  grid.style.display = visible.length ? 'grid' : 'none';
  if (!isEmpty && visible.length === 0) {
    empty.classList.add('visible');
    empty.querySelector('h3').textContent = 'No titles found.';
    empty.querySelector('p').textContent = 'Try a different search or filter, or add a new video to your library.';
  } else {
    empty.querySelector('h3').textContent = 'Your screen is all yours.';
    empty.querySelector('p').textContent = 'Save direct video files or watch-page links. Your collection is stored in this browser.';
  }
}
function openAdd() { document.querySelector('#form-error').textContent = ''; dialog.showModal(); }
function playItem(item) {
  const url = safeMediaUrl(item.url);
  if (!url) { window.alert('This saved URL is invalid. Add a valid HTTP(S) video or watch-page link.'); return; }
  currentVideoUrl = url;
  document.querySelector('#player-title').textContent = item.title;
  document.querySelector('#player-message').textContent = 'Direct playback depends on browser format support and the video host.';
  player.src = url;
  playerDialog.showModal();
  player.play().catch(() => {});
}
function closePlayer() { player.pause(); player.removeAttribute('src'); player.load(); currentVideoUrl = null; playerDialog.close(); }
player.addEventListener('error', () => {
  if (currentVideoUrl) document.querySelector('#player-message').textContent = 'This URL is not playable as a direct media file here. Use “Open source page” to visit the original site.';
});
document.querySelector('#open-source').addEventListener('click', () => {
  if (currentVideoUrl) window.open(currentVideoUrl, '_blank', 'noopener,noreferrer');
});
document.querySelectorAll('#open-add,#hero-add,#empty-add').forEach(button => button.addEventListener('click', openAdd));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
document.querySelector('#close-player').addEventListener('click', closePlayer);
playerDialog.addEventListener('close', () => { player.pause(); player.removeAttribute('src'); player.load(); currentVideoUrl = null; });
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
playerDialog.addEventListener('click', event => { if (event.target === playerDialog) closePlayer(); });
document.querySelector('#search').addEventListener('input', event => { searchTerm = event.target.value.trim(); render(); });
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.filter').forEach(filter => filter.classList.remove('active'));
  button.classList.add('active'); currentFilter = button.dataset.filter; render();
}));
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const title = String(data.get('title') || '').trim();
  const url = safeMediaUrl(String(data.get('url') || '').trim());
  const error = document.querySelector('#form-error');
  if (!title) { error.textContent = 'Enter a title.'; return; }
  if (!url) { error.textContent = 'Enter a valid HTTP or HTTPS video or watch-page URL.'; return; }
  const item = { id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`, title, url, type: data.get('type') === 'series' ? 'series' : 'movie', year: String(data.get('year') || '').trim(), note: String(data.get('note') || '').trim(), favorite: false };
  library.unshift(item);
  if (!persist()) { library.shift(); error.textContent = 'Browser storage is full or unavailable. Remove some saved videos and try again.'; return; }
  form.reset(); dialog.close(); currentFilter = 'all';
  document.querySelectorAll('.filter').forEach(filter => filter.classList.toggle('active', filter.dataset.filter === 'all'));
  render();
});
const vidrockForm = document.querySelector('#vidrock-form');
const vidrockType = document.querySelector('#vidrock-type');
const episodeFields = document.querySelector('#episode-fields');
const embedMessage = document.querySelector('#embed-message');
const listMessage = document.querySelector('#list-message');
const apiPreview = document.querySelector('#api-preview');
const vidrockDialog = document.querySelector('#vidrock-dialog');
const vidrockFrame = document.querySelector('#vidrock-player');
let catalogController = null;

function setMessage(element, message, kind = '') {
  element.textContent = message;
  element.classList.remove('error', 'success');
  if (kind) element.classList.add(kind);
}
function validVidrockId(value) {
  return /^[a-zA-Z0-9_-]{1,40}$/.test(value);
}
vidrockType.addEventListener('change', () => {
  episodeFields.hidden = vidrockType.value !== 'tv';
});
vidrockForm.addEventListener('submit', event => {
  event.preventDefault();
  const type = vidrockType.value;
  const id = document.querySelector('#vidrock-id').value.trim();
  if (!validVidrockId(id)) {
    setMessage(embedMessage, 'Enter a TMDB numeric ID or IMDb-style ID using letters, numbers, underscores, or hyphens.', 'error');
    return;
  }
  let path = `/movie/${encodeURIComponent(id)}`;
  let label = `Movie ${id}`;
  if (type === 'tv') {
    const season = Number(document.querySelector('#vidrock-season').value);
    const episode = Number(document.querySelector('#vidrock-episode').value);
    if (!Number.isInteger(season) || season < 1 || season > 999 || !Number.isInteger(episode) || episode < 1 || episode > 9999) {
      setMessage(embedMessage, 'Season and episode must be positive whole numbers within the allowed range.', 'error');
      return;
    }
    path = `/tv/${encodeURIComponent(id)}/${season}/${episode}`;
    label = `TV ${id} · S${season} E${episode}`;
  }
  vidrockFrame.src = `https://vidrock.net${path}`;
  document.querySelector('#vidrock-player-title').textContent = label;
  setMessage(embedMessage, 'Opened the documented Vidrock embed URL. Whether the title plays is controlled by Vidrock.', 'success');
  vidrockDialog.showModal();
});
async function readLimited(response, limit = 1_000_000) {
  const declaredLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > limit) throw new Error('Catalog response exceeds the 1 MB preview limit.');
  if (!response.body || !response.body.getReader) {
    const text = await response.text();
    if (text.length > limit) throw new Error('Catalog response exceeds the 1 MB preview limit.');
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error('Catalog response exceeds the 1 MB preview limit.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(merged);
}
async function fetchVidrockList(type) {
  if (catalogController) catalogController.abort();
  catalogController = new AbortController();
  const controller = catalogController;
  const timer = setTimeout(() => controller.abort(), 12000);
  document.querySelectorAll('[data-api-list]').forEach(item => { item.disabled = true; });
  setMessage(listMessage, `Requesting https://vidrock.net/list/${type}.json …`);
  apiPreview.textContent = 'Waiting for response…';
  try {
    const response = await fetch(`https://vidrock.net/list/${type}.json`, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    const body = await readLimited(response);
    apiPreview.textContent = body.slice(0, 12000) + (body.length > 12000 ? '\n… preview truncated' : '');
    if (!response.ok) {
      setMessage(listMessage, `Vidrock returned HTTP ${response.status} ${response.statusText || ''}. The catalog is unavailable.`, 'error');
      return;
    }
    try {
      JSON.parse(body);
      setMessage(listMessage, `Vidrock returned HTTP ${response.status} and valid JSON. Enter an ID above to open its documented embed.`, 'success');
    } catch {
      setMessage(listMessage, 'Vidrock responded, but the body was not valid JSON.', 'error');
    }
  } catch (error) {
    apiPreview.textContent = error?.message || String(error);
    if (error?.name === 'AbortError') {
      setMessage(listMessage, 'The Vidrock request timed out after 12 seconds or was cancelled.', 'error');
    } else {
      setMessage(listMessage, `Could not read Vidrock’s catalog: ${error?.message || 'network or browser cross-origin restriction'}.`, 'error');
    }
  } finally {
    clearTimeout(timer);
    if (catalogController === controller) {
      catalogController = null;
      document.querySelectorAll('[data-api-list]').forEach(item => { item.disabled = false; });
    }
  }
}
document.querySelectorAll('[data-api-list]').forEach(button => {
  button.addEventListener('click', () => fetchVidrockList(button.dataset.apiList, button));
});
document.querySelector('#close-vidrock-player').addEventListener('click', () => vidrockDialog.close());
vidrockDialog.addEventListener('close', () => { vidrockFrame.removeAttribute('src'); });
vidrockDialog.addEventListener('click', event => { if (event.target === vidrockDialog) vidrockDialog.close(); });

document.querySelector('#year').textContent = new Date().getFullYear();
render();
