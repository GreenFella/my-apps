import { icons } from './icons.js';

const $ = id => document.getElementById(id);
const stamp = ms => new Date(ms).toLocaleString();

function report(message = '') {
  $('settings-error').textContent = message;
  $('settings-error').hidden = !message;
  if (message) $('settings-error').scrollIntoView({ block: 'nearest' });
}

function checked(action) {
  return () => {
    report();
    try { action(); }
    catch (e) { report(e.message); }
  };
}

function setupOverlay() {
  const overlay = $('status'), toggle = $('show-overlay');
  const key = 'my-apps:sync-overlay';
  function display(enabled) {
    toggle.checked = enabled;
    overlay.hidden = !enabled;
  }
  try { display(localStorage.getItem(key) !== 'off'); }
  catch { display(true); }
  toggle.onchange = () => {
    display(toggle.checked);
    try { localStorage.setItem(key, toggle.checked ? 'on' : 'off'); }
    catch { report('Could not remember this preference. Check browser storage.'); }
  };
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) display(event.newValue !== 'off');
  });

  // A native modal makes everything outside it inert. Settings can also open
  // over an app, so move the same button back when the top dialog closes.
  const appHeader = $('app').querySelector('header');
  const observer = new MutationObserver(() => {
    const modal = $('settings').open ? $('settings') : document.querySelector('dialog[open]');
    const host = modal === $('app') ? appHeader : modal || document.body;
    if (overlay.parentElement === host) return;
    if (host === appHeader) host.prepend(overlay);
    else host.append(overlay);
  });
  for (const modal of document.querySelectorAll('dialog')) {
    observer.observe(modal, { attributes: true, attributeFilter: ['open'] });
  }
}

export function initSettings(saves, apps) {
  const dialog = $('settings');
  const overlay = $('status');
  setupOverlay();
  const selected = () => $('backup-app').value;
  const name = id => apps.find(item => item.id === id).name;
  for (const item of apps) $('backup-app').add(new Option(item.name, item.id));

  function connection(status) {
    $('username').value = status.username;
    $('token').value = '';
    $('token').required = !status.connected;
    $('token').placeholder = status.connected ? 'Leave blank to keep current token' : '';
    $('trusted').checked = status.trusted;
    $('disconnect').hidden = !status.username;
    $('connection').open = !status.connected;
    $('connection').querySelector('summary').textContent = status.connected ? 'Manage connection' : 'Connect GitHub';
    $('connect').textContent = status.connected ? 'Save and sync' : 'Connect and sync';
  }

  function openSettings() {
    if (dialog.open) {
      dialog.scrollTop = 0;
      return;
    }
    report();
    $('backup-message').textContent = '';
    const status = saves.status();
    connection(status);
    dialog.showModal();
    dialog.scrollTop = 0;
    update(status);
  }
  $('settings-button').onclick = openSettings;
  overlay.onclick = () => {
    const { connected, offline, conflicts } = saves.status();
    if (!connected || offline || conflicts.length) return openSettings();
    saves.sync();
  };

  dialog.addEventListener('close', () => {
    $('token').value = '';
    $('conflicts').replaceChildren();
  });
  $('credentials').onsubmit = event => {
    event.preventDefault();
    checked(() => {
      saves.configure($('username').value, $('token').value, $('trusted').checked);
      connection(saves.status());
      saves.sync();
    })();
  };
  $('disconnect').onclick = checked(() => {
    saves.disconnect();
    connection(saves.status());
  });
  $('sync').onclick = () => saves.sync();

  function conflictCard(id) {
    const conflict = saves.conflict(id);
    const box = document.createElement('div');
    box.innerHTML = `
      <h3></h3>
      <p>Both versions changed. Choose one to use. The other will be kept in recent local snapshots.</p>
      <b>On this device</b><pre></pre>
      <b>On GitHub</b><pre></pre>
      <div class="row actions"><button>Keep device</button><button>Use GitHub</button></div>`;
    box.querySelector('h3').textContent = name(id) + ' conflict';
    ['local', 'remote'].forEach((side, index) => {
      box.querySelectorAll('pre')[index].textContent = JSON.stringify(conflict[side], null, 2);
      box.querySelectorAll('button')[index].onclick = checked(() => {
        if (JSON.stringify(saves.conflict(id)) !== JSON.stringify(conflict)) {
          update(saves.status());
          return report('The conflict changed. Review the latest versions.');
        }
        $('backup-app').value = id;
        saves.resolve(id, side);
        $('backup-message').textContent = name(id) + ' conflict resolved.';
        saves.sync();
      });
    });
    return box;
  }

  function backups() {
    const id = selected(), snapshots = $('snapshots');
    $('download').disabled = $('restore').disabled = snapshots.disabled = true;
    const previous = snapshots.value;
    snapshots.replaceChildren();
    $('download').disabled = saves.read(id) === null;
    const history = saves.backups(id);
    if (!history.length) {
      snapshots.add(new Option('No snapshots yet', ''));
      return;
    }
    $('restore').disabled = snapshots.disabled = false;
    history.forEach(({ time }, i) => snapshots.add(new Option(stamp(time), time + '-' + i)));
    if ([...snapshots.options].some(o => o.value === previous)) snapshots.value = previous;
  }

  $('backup-app').onchange = checked(() => {
    $('backup-message').textContent = '';
    backups();
  });
  $('download').onclick = checked(() => {
    const id = selected(), data = saves.read(id);
    if (!data) return report('No progress to back up.');
    const file = new Blob([JSON.stringify({ version: 1, id, data }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = 'grove-' + id + '-' + Date.now() + '.json';
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
  });

  function restore(id, apply) {
    if (!confirm('Restore ' + name(id) + '? Current progress will be saved in local snapshots. The restored version will sync when connected.')) return;
    apply();
    $('backup-message').textContent = name(id) + ' restored on this device.';
  }

  $('restore').onclick = checked(() => {
    const id = selected(), index = $('snapshots').selectedIndex;
    const snapshot = saves.backups(id)[index];
    if (!snapshot || $('snapshots').value !== snapshot.time + '-' + index) {
      backups();
      return report('Snapshots changed. Select the snapshot again.');
    }
    restore(id, () => saves.replace(id, snapshot.data));
  });
  $('import').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const file = $('file').files[0], id = selected();
    $('file').value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return report('Backup file exceeds 10 MiB.');
    let backup;
    try { backup = JSON.parse(await file.text()); }
    catch { return report('Cannot read this JSON backup.'); }
    if (!dialog.open || id !== selected()) return;
    if (backup?.version !== 1 || backup.id !== id) return report('Choose a compatible ' + name(id) + ' backup.');
    checked(() => restore(id, () => saves.replace(id, backup.data)))();
  };

  function update(status) {
    const { connected, offline, syncing, username, pending, conflicts, lastSync, error } = status;
    const [icon, label] = conflicts.length ? ['conflict', 'Conflict'] :
      offline ? ['offline', 'Offline'] : syncing ? ['syncing', 'Syncing…'] :
      error ? ['issue', 'Sync issue'] :
      !connected ? (username ? ['reconnect', 'Reconnect'] : ['cloud', 'Local only']) :
      pending.length ? ['pending', 'Pending'] :
      lastSync ? ['synced', 'Synced'] : ['cloud', 'Connected'];
    const action = conflicts.length ? 'Review conflicts' : offline ? 'View sync details' :
      !connected ? 'Connect GitHub' : 'Sync now';
    const symbol = overlay.querySelector('[data-icon]');
    if (symbol.dataset.icon !== icon) {
      symbol.dataset.icon = icon;
      icons(overlay);
    }
    if ($('status-text').textContent !== label) $('status-text').textContent = label;
    overlay.setAttribute('aria-label', label + ' · ' + action);
    overlay.title = action;
    if (!dialog.open) return;
    $('sync').disabled = !connected || offline || syncing;
    const summary = [label];
    if (connected) summary.push('@' + username);
    if (lastSync) summary.push('Last sync ' + stamp(lastSync));
    if (pending.length) summary.push('Pending: ' + pending.map(name).join(', '));
    if (!connected) summary.push(username ? 'Enter your token to resume sync.' : 'Progress saves on this device.');
    $('summary').textContent = summary.join(' · ');
    $('sync-error').hidden = !error;
    $('sync-error').textContent = error;
    try {
      $('conflicts').replaceChildren(...conflicts.map(conflictCard));
      backups();
    } catch (e) { report(e.message); }
  }

  saves.subscribe(update);
  update(saves.status());
}
