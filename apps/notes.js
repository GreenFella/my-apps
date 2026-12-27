export function valid(data) {
  return data?.version === 1 && Array.isArray(data.notes) &&
    data.notes.every(note => typeof note?.title === 'string' &&
      typeof note.body === 'string' && Number.isSafeInteger(note.updatedAt) &&
      Number.isFinite(new Date(note.updatedAt).getTime()));
}

export function mount(root, { read, write }) {
  let notes = read()?.notes ?? [];

  function save(next) {
    if (!write({ version: 1, notes: next })) return false;
    notes = next;
    return true;
  }

  function list() {
    root.innerHTML = `
      <div class="basic-bar">
        <span class="basic-status"></span>
        <button type="button">New note</button>
      </div>
      <div class="basic-list"></div>`;
    root.querySelector('button').onclick = () => edit();
    root.querySelector('.basic-status').textContent =
      notes.length === 1 ? '1 note' : notes.length + ' notes';
    const rows = root.querySelector('.basic-list');
    if (!notes.length) {
      rows.innerHTML = '<p class="basic-empty">Start a note to capture an idea.</p>';
    }
    for (const note of notes) {
      const item = document.createElement('button');
      item.className = 'ghost basic-note';
      item.innerHTML = '<strong></strong><time></time><span></span>';
      item.querySelector('strong').textContent = note.title.trim() || 'Untitled';
      item.querySelector('span').textContent = note.body.trim().slice(0, 160);
      const time = item.querySelector('time');
      const date = new Date(note.updatedAt);
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      item.onclick = () => edit(note);
      rows.append(item);
    }
  }

  function edit(note) {
    root.innerHTML = `
      <div class="basic-bar">
        <button class="secondary" type="button">← All notes</button>
        <button class="danger" type="button">Delete</button>
      </div>
      <div class="basic-editor">
        <input aria-label="Note title" placeholder="Title">
        <textarea aria-label="Note text" placeholder="Write a note…" rows="8"></textarea>
      </div>
      <p class="basic-status" role="status"></p>`;
    const title = root.querySelector('input');
    const body = root.querySelector('textarea');
    const status = root.querySelector('.basic-status');
    const remove = root.querySelector('.danger');
    title.value = note?.title ?? '';
    body.value = note?.body ?? '';
    remove.hidden = !note;
    status.textContent = 'Saves as you type';

    root.querySelector('.basic-editor').oninput = () => {
      const next = { title: title.value, body: body.value, updatedAt: Date.now() };
      status.textContent = 'Not saved. Copy your text before leaving.';
      if (!save([next, ...notes.filter(other => other !== note)])) return;
      note = next;
      remove.hidden = false;
      status.textContent = 'Saved on this device';
    };
    root.querySelector('.secondary').onclick = () => {
      list();
      root.querySelector('button').focus();
    };
    remove.onclick = () => {
      if (confirm('Delete this note?')) {
        if (!save(notes.filter(other => other !== note))) return;
        list();
        root.querySelector('button').focus();
      }
    };
    (note ? body : title).focus();
  }

  list();
}
