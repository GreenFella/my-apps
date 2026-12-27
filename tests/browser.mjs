// Optional integration suite. See README for the local server and Playwright setup.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const url = 'http://127.0.0.1:8133/my-apps/';
const context = await chromium.launchPersistentContext('', { executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  const secret = randomUUID();
  page.on('pageerror', e => errors.push(e.name));
  page.on('console', e => { if (e.text().includes(secret)) errors.push('secret exposed'); });
  const files = new Map();
  const puts = [];
  let fail = true;

  // No live credentials or GitHub traffic. Check the browser's real requests.
  await context.route('https://api.github.com/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const repo = 'grove-test/my-app-saves';
    if (request.headers().authorization !== 'Bearer ' + secret || request.url().includes(secret)) {
      errors.push('bad auth');
      return route.abort();
    }
    if (path === '/repos/' + repo) return route.fulfill({ json: { private: true, full_name: repo } });
    const id = path.match(/^\/repos\/grove-test\/my-app-saves\/contents\/saves\/([a-z-]+)\.json$/)?.[1];
    if (!id) return route.abort();
    if (request.method() === 'GET') {
      return route.fulfill(files.has(id) ? { json: files.get(id) } : { status: 404, json: {} });
    }
    if (fail) return route.fulfill({ status: 503, json: {} });
    const { sha, content } = request.postDataJSON();
    if (sha !== files.get(id)?.sha) return route.fulfill({ status: 409, json: {} });
    if (Buffer.from(content, 'base64').toString().includes(secret)) errors.push('secret in save');
    puts.push(id);
    files.set(id, { sha: randomUUID(), content, encoding: 'base64' });
    return route.fulfill({ json: { content: files.get(id) } });
  });

  const el = selector => page.locator(selector);
  const open = name => el('.launch').filter({ hasText: name }).click();
  const close = () => el('#app .close').click();
  const click = text => page.getByRole('button', { name: text, exact: true }).click();
  const status = label => page.waitForFunction(text => document.getElementById('status-text').textContent === text, label);
  const stored = () => page.evaluate(value => JSON.stringify(localStorage).includes(value), secret);
  const overlay = el('#status');
  // Playwright clicks scroll elements into view, so hit-test before clicking.
  const reachable = async () => assert.ok(await overlay.evaluate(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  }));

  await page.goto(url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await el('.launch').count(), 6);
  const cdp = await context.newCDPSession(page);
  const manifest = await cdp.send('Page.getAppManifest');
  assert.deepEqual(manifest.errors, []);
  assert.equal(new URL(JSON.parse(manifest.data).start_url, manifest.url).href, url);
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, []);
  for (const width of [1366, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  await page.keyboard.press('/');
  assert.ok(await el('#query').evaluate(e => e === document.activeElement));
  await el('#query').fill('timer');
  assert.equal(await el('article:visible').count(), 1);
  await el('#query').fill('');
  await click('Favorite Tasks');
  await click('Favorites');
  assert.equal(await el('article:visible').count(), 1);
  await click('List view');
  await click('All apps');
  console.log('Passed installability, layout, search and favorites');

  await page.setViewportSize({ width: 320, height: 480 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  assert.ok(await page.evaluate(() => window.scrollY > 0));
  await reachable();
  await open('Tasks');
  await el('[aria-label="Task name"]').fill('Draft');
  await el('#app #status').click();
  await el('#settings #status').waitFor();
  assert.ok(await el('#show-overlay').isChecked());
  await el('#settings').evaluate(dialog => dialog.scrollTop = dialog.scrollHeight);
  await reachable();
  await click('Close settings');
  await el('#app #status').waitFor();
  assert.equal(await el('[aria-label="Task name"]').inputValue(), 'Draft');
  await close();
  await page.setViewportSize({ width: 320, height: 800 });

  await context.setOffline(true);
  await cdp.send('Network.overrideNetworkState', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await page.reload();
  await status('Offline');
  await reachable();
  assert.equal(await el('#list').getAttribute('aria-pressed'), 'true');
  assert.equal(await el('.favorite[aria-pressed="true"]').count(), 1);
  assert.ok(await page.evaluate(() => [...document.images].every(i => !i.src || i.naturalWidth > 0)));
  await open('Notes');
  await click('New note');
  await el('[aria-label="Note title"]').fill('Offline note');
  await el('textarea').fill('<img onerror=alert(1)> 🍃');
  await close();
  await open('Tasks');
  await el('[aria-label="Task name"]').fill('Check backups');
  await click('Add');
  await el('.basic-row input').check();
  await close();
  await open('Focus Timer');
  await click('Start');
  await click('Pause');
  await close();
  await open('Habit Tracker');
  await el('[name="habit"]').fill('Water plants');
  await click('Add');
  await el('[aria-current="date"]').click();
  await close();
  await open('Bookmarks');
  await el('[name="address"]').fill('https://example.org');
  await click('Save link');
  await close();
  await open('Expenses');
  await el('input[name="description"]').fill('Tea');
  await el('[name="amount"]').fill('2.25');
  await click('Add expense');
  await close();
  await page.reload();
  for (const [name, text] of [
    ['Notes', 'Offline note'], ['Tasks', '1 of 1'], ['Focus Timer', 'Resume'],
    ['Habit Tracker', 'Water plants'], ['Bookmarks', 'example.org'], ['Expenses', '$2.25'],
  ]) {
    await open(name);
    assert.ok((await el('#content').innerText()).includes(text), name);
    assert.ok(await el('#app').evaluate(e => e.scrollWidth <= e.clientWidth), name);
    await close();
  }
  console.log('Passed offline reload, all six apps and immediate persistence');

  await click('Settings');
  await el('#show-overlay').uncheck();
  assert.ok(await overlay.isHidden());
  await page.reload();
  await status('Offline');
  assert.ok(await overlay.isHidden());
  await context.setOffline(false);
  await cdp.send('Network.overrideNetworkState', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await click('Settings');
  assert.ok(!await el('#show-overlay').isChecked());
  await el('#username').fill('grove-test');
  await el('#token').fill(secret);
  await el('#connect').click();
  await status('Sync issue');
  assert.ok(!await stored());
  assert.equal(await el('#token').inputValue(), '');
  fail = false;
  await click('Sync now');
  await status('Synced');
  assert.ok(await overlay.isHidden());
  await el('#show-overlay').check();
  await el('#settings #status').waitFor();
  assert.equal(new Set(puts).size, 6);
  assert.equal(puts.length, 6);
  const downloaded = page.waitForEvent('download');
  await el('#download').click();
  const download = await downloaded;
  const path = await download.path();
  const exported = JSON.parse(await (await import('node:fs/promises')).readFile(path, 'utf8'));
  assert.equal(exported.id, 'notes');
  assert.ok(!JSON.stringify(exported).includes(secret));
  await click('Close settings');
  await open('Notes');
  await click('New note');
  await el('textarea').fill('second local note');
  await close();

  exported.data.notes[0].title = 'Changed elsewhere';
  files.set('notes', {
    sha: randomUUID(), encoding: 'base64', content: Buffer.from(JSON.stringify(exported)).toString('base64'),
  });
  await click('Settings');
  await click('Sync now');
  await status('Conflict');
  assert.ok((await el('#conflicts').innerText()).includes('Changed elsewhere'));
  assert.equal(puts.length, 6);
  await click('Use GitHub');
  await status('Synced');
  await click('Close settings');
  await open('Notes');
  assert.ok((await el('#content').innerText()).includes('Changed elsewhere'));
  await close();
  await click('Settings');
  page.on('dialog', popup => popup.accept());
  await click('Restore snapshot');
  await click('Close settings');
  await open('Notes');
  assert.ok((await el('#content').innerText()).includes('second local note'));
  await close();
  await click('Settings');
  await el('#file').setInputFiles({ name: 'backup.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...exported, id: 'tasks' })) });
  await el('#settings-error').waitFor();
  await el('#file').setInputFiles({ name: 'backup.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported)) });
  await el('#backup-message').filter({ hasText: 'restored' }).waitFor();
  await click('Close settings');
  await open('Notes');
  assert.ok((await el('#content').innerText()).includes('Changed elsewhere'));
  await close();
  console.log('Passed simulated upload failure, retry, conflict, snapshots and backup files');

  await page.reload();
  await status('Reconnect');
  await click('Settings');
  await el('#token').fill(secret);
  await el('#trusted').check();
  await el('#connect').click();
  await status('Synced');
  assert.ok(await stored());
  await page.reload();
  await status('Synced');
  await open('Notes');
  await click('New note');
  await el('textarea').fill('Sync inside Notes');
  await status('Pending');
  const before = puts.length;
  await el('#app #status').click();
  await status('Synced');
  assert.deepEqual(puts.slice(before), ['notes']);
  assert.equal(await el('#app[open] textarea').inputValue(), 'Sync inside Notes');
  assert.ok(await el('#settings').isHidden());
  await close();
  console.log('Passed floating sync, mobile scrolling, settings and visibility preference');
  await click('Settings');
  await el('summary').click();
  await click('Disconnect');
  await status('Local only');
  assert.ok(!await stored());
  console.log('Passed memory-only and trusted-device token lifecycle');

  await click('Close settings');
  await open('Tasks');
  const other = await context.newPage();
  await other.goto(url);
  await other.locator('.launch').filter({ hasText: 'Tasks' }).click();
  await other.getByLabel('Task name').fill('Added in another tab');
  await other.getByRole('button', { name: 'Add', exact: true }).click();
  await el('#save-error').waitFor();
  await el('[aria-label="Task name"]').fill('Unsaved entry');
  await click('Add');
  assert.equal(await el('[aria-label="Task name"]').inputValue(), 'Unsaved entry');
  await close();
  await other.close();
  await open('Tasks');
  assert.ok((await el('#content').innerText()).includes('Added in another tab'));
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  });
  await el('[aria-label="Task name"]').fill('Still here');
  await click('Add');
  await el('#save-error').waitFor();
  assert.equal(await el('[aria-label="Task name"]').inputValue(), 'Still here');
  assert.deepEqual(errors, []);
  console.log('Passed stale editor and storage failure protection');
} finally {
  await context.close();
}
