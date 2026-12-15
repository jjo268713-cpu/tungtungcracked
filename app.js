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
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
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
    const favorite = document.createElement('button'); favorite.className = `favorite-button${item.favorite ? ' saved' : ''}`; favorite.type = 'button'; favorite.textContent = item.favorite ? '♥' : '♡'; favorite.setAttribute('aria-label', item.favorite ? `Remove ${item.title} from saved` : `Save ${item.title}`);
    favorite.addEventListener('click', () => { item.favorite = !item.favorite; persist(); render(); });
    row.append(cardTitle, favorite);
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
    empty.querySelector('p').textContent = 'Add a direct video link that you have permission to play. Your collection is saved in this browser.';
  }
}
function openAdd() { document.querySelector('#form-error').textContent = ''; dialog.showModal(); }
function playItem(item) {
  const url = safeMediaUrl(item.url);
  if (!url) { window.alert('This saved video URL is invalid. Edit or remove it and add a valid HTTP(S) video link.'); return; }
  document.querySelector('#player-title').textContent = item.title;
  player.src = url;
  playerDialog.showModal();
  player.play().catch(() => {});
}
function closePlayer() { player.pause(); player.removeAttribute('src'); player.load(); playerDialog.close(); }
document.querySelectorAll('#open-add,#hero-add,#empty-add').forEach(button => button.addEventListener('click', openAdd));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
document.querySelector('#close-player').addEventListener('click', closePlayer);
playerDialog.addEventListener('close', () => { player.pause(); player.removeAttribute('src'); player.load(); });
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
  if (!url) { error.textContent = 'Enter a valid HTTP or HTTPS video URL.'; return; }
  const item = { id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`, title, url, type: data.get('type') === 'series' ? 'series' : 'movie', year: String(data.get('year') || '').trim(), note: String(data.get('note') || '').trim(), favorite: false };
  library.unshift(item);
  if (!persist()) { library.shift(); error.textContent = 'Browser storage is full or unavailable. Remove some saved videos and try again.'; return; }
  form.reset(); dialog.close(); currentFilter = 'all';
  document.querySelectorAll('.filter').forEach(filter => filter.classList.toggle('active', filter.dataset.filter === 'all'));
  render();
});
document.querySelector('#year').textContent = new Date().getFullYear();
render();
