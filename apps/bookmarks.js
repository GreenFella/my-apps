function safeLink(url) {
  if (typeof url !== 'string') return false;
  try {
    const link = new URL(url);
    return ['https:', 'http:'].includes(link.protocol) && !link.username && !link.password;
  } catch {
    return false;
  }
}

export function valid(data) {
  return data?.version === 1 && Array.isArray(data.bookmarks) &&
    data.bookmarks.every(link => typeof link?.name === 'string' && safeLink(link.url));
}

export function mount(root, { read, write }) {
  let bookmarks = read()?.bookmarks ?? [];
  root.innerHTML = `
    <form class="basic-form">
      <input name="title" aria-label="Bookmark name" placeholder="Name (optional)">
      <input name="address" aria-label="Website address" placeholder="https://example.com"
        type="url" required>
      <button>Save link</button>
    </form>
    <div class="basic-list"></div>`;
  const form = root.querySelector('form');
  const title = form.elements.title;
  const address = form.elements.address;
  const rows = root.querySelector('.basic-list');

  function save(next) {
    if (!write({ version: 1, bookmarks: next })) return false;
    bookmarks = next;
    render();
    return true;
  }

  function render() {
    rows.replaceChildren();
    if (!bookmarks.length) {
      rows.innerHTML = '<p class="basic-empty">Keep your favorite links here.</p>';
    }
    for (const link of bookmarks) {
      if (!safeLink(link.url)) continue;
      const row = document.createElement('div');
      row.className = 'basic-row';
      row.innerHTML = `
        <a target="_blank" rel="noopener noreferrer"><strong></strong><span></span></a>
        <button class="danger" type="button">Delete</button>`;
      const anchor = row.querySelector('a');
      anchor.href = link.url;
      anchor.title = link.url;
      const label = link.name || anchor.host;
      anchor.querySelector('strong').textContent = label + ' ↗';
      anchor.querySelector('span').textContent = anchor.host;
      const remove = row.querySelector('button');
      remove.setAttribute('aria-label', 'Delete bookmark: ' + label);
      remove.onclick = () => {
        if (!save(bookmarks.filter(item => item !== link))) return;
        title.focus();
      };
      rows.append(row);
    }
  }

  address.oninput = () => address.setCustomValidity('');
  form.onsubmit = event => {
    event.preventDefault();
    if (!safeLink(address.value)) {
      address.setCustomValidity('Use an HTTP or HTTPS link without a username or password.');
      address.reportValidity();
      return;
    }
    const link = { name: title.value.trim(), url: new URL(address.value).href };
    if (!save([link, ...bookmarks])) return;
    form.reset();
    title.focus();
  };
  render();
}
