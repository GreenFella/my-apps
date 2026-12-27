import { apps } from './registry.js';
import { icons } from './icons.js';
import { createSaves } from './saves.js';
import { initSettings } from './settings.js';

const $ = id => document.getElementById(id);
const saves = createSaves(apps.map(a => a.id), Object.fromEntries(apps.map(a => [a.id, a.app.valid])));
icons(document);
icons($('card').content);
initSettings(saves, apps);

function clock() {
  const now = new Date();
  const hour = now.getHours();
  $('greeting').textContent = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  $('today').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
clock();
setInterval(clock, 60_000);

function notice(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
}

let listView = false, onlyFavorites = false;
let favorites = new Set();
const prefsKey = 'my-apps:display';
try {
  const prefs = JSON.parse(localStorage.getItem(prefsKey));
  listView = prefs?.list === true;
  favorites = new Set(prefs?.favorites);
} catch { notice('Could not load layout preferences. Check browser storage.'); }

function remember() {
  try {
    localStorage.setItem(prefsKey, JSON.stringify({ list: listView, favorites: [...favorites] }));
  } catch { notice('Could not save layout preferences. Check browser storage.'); }
}

const cards = apps.map(item => {
  const card = $('card').content.firstElementChild.cloneNode(true);
  card.querySelector('img').src = './assets/' + item.id + '.svg';
  card.querySelector('strong').textContent = item.name;
  card.querySelector('.description').textContent = item.description;
  card.querySelector('.launch').onclick = () => launch(item);
  const star = card.querySelector('.favorite');
  star.setAttribute('aria-label', 'Favorite ' + item.name);
  star.onclick = () => {
    if (!favorites.delete(item.id)) favorites.add(item.id);
    remember();
    filter();
  };
  $('apps').append(card);
  return { card, item, star };
});

function filter() {
  const query = $('query').value.trim().toLowerCase();
  let visible = 0;
  for (const { card, item, star } of cards) {
    const favorite = favorites.has(item.id);
    star.setAttribute('aria-pressed', favorite);
    star.title = favorite ? 'Remove from favorites' : 'Add to favorites';
    card.hidden = (onlyFavorites && !favorite) || !(item.name + ' ' + item.description).toLowerCase().includes(query);
    if (!card.hidden) visible++;
  }
  $('apps').classList.toggle('list', listView);
  $('count').textContent = visible;
  $('empty').hidden = visible !== 0;
  $('empty').querySelector('p').textContent = query ? 'No matching apps.' : 'Star an app to add it to your favorites.';
  $('favorites').setAttribute('aria-pressed', onlyFavorites);
  $('all').setAttribute('aria-pressed', !onlyFavorites);
  $('grid').setAttribute('aria-pressed', !listView);
  $('list').setAttribute('aria-pressed', listView);
}

$('query').oninput = filter;
$('all').onclick = () => { onlyFavorites = false; filter(); };
$('favorites').onclick = () => { onlyFavorites = true; filter(); };
$('grid').onclick = () => { listView = false; remember(); filter(); };
$('list').onclick = () => { listView = true; remember(); filter(); };
$('reset').onclick = () => { $('query').value = ''; $('all').click(); };
document.querySelector('.brand').onclick = event => {
  event.preventDefault();
  $('reset').click();
  window.scrollTo(0, 0);
};
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      event.target !== $('query') && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    $('query').focus();
  }
});
filter();

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
}

function launch({ id, name, app }) {
  const dialog = $('app'), root = $('content'), warning = $('save-error');
  let cleanup, baseline;
  $('app-title').textContent = name;
  dialog.querySelector('img').src = './assets/' + id + '.svg';
  warning.hidden = true;

  function warn(message) {
    warning.textContent = message;
    warning.hidden = false;
  }

  // Never let an editor based on an older version overwrite an external update.
  function stale() {
    return baseline !== JSON.stringify(saves.read(id));
  }

  function write(data) {
    const previous = baseline;
    try {
      if (stale()) {
        warn('Progress changed elsewhere. Copy any new text, then reopen this app to see the latest version.');
        return false;
      }
      baseline = JSON.stringify(data);
      saves.write(id, data);
      warning.hidden = true;
      return true;
    } catch (error) {
      baseline = previous;
      warn(error.message);
      return false;
    }
  }

  dialog.showModal();
  const unsubscribe = saves.subscribe(() => {
    try {
      if (stale()) warn('Progress changed elsewhere. Reopen this app before making more edits.');
    } catch { warn('Could not read local progress. Check browser storage.'); }
  });
  dialog.onclose = () => {
    unsubscribe();
    cleanup?.();
    root.replaceChildren();
  };
  try {
    const data = saves.read(id);
    baseline = JSON.stringify(data);
    cleanup = app.mount(root, { read: () => saves.read(id), write });
  } catch (error) { warn(error.message); }
}

let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = async () => {
  if (!installPrompt) return $('install-help').showModal();
  const prompt = installPrompt;
  installPrompt = null;
  try { await prompt.prompt(); }
  catch { $('install-help').showModal(); }
};

async function offline() {
  try {
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    $('offline-state').textContent = 'Grove is ready to use offline on this device.';
  } catch {
    $('offline-state').textContent = 'Offline setup unavailable. Check your connection and use HTTPS or localhost.';
    notice($('offline-state').textContent);
  }
}
offline();
