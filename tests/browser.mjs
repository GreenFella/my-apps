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
    if (!['notes', 'flags', 'riddles', 'map-quiz', 'thinking-gym'].includes(id)) {
      errors.push('unexpected GitHub sync target');
      return route.abort();
    }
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
  const appLayout = async () => {
    const app = el('#app[open]');
    assert.deepEqual(await app.boundingBox(), { x: 0, y: 0, ...page.viewportSize() });
    assert.ok(await app.evaluate(e => e.scrollWidth <= e.clientWidth));
    await el('#app > header > #status + img + #app-title').waitFor();
    const cloud = await overlay.boundingBox();
    const icon = await el('#app > header img').boundingBox();
    const title = await el('#app-title').boundingBox();
    assert.ok(cloud.x <= 40 && cloud.y <= 20 && cloud.x + cloud.width <= icon.x);
    assert.ok(icon.x + icon.width <= title.x);
    assert.ok(title.x + title.width <= (await el('#app .close').boundingBox()).x);
    await reachable();
  };

  await page.goto(url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const names = ['Notes', 'Flag Quiz', 'Daily Riddles', 'Map Quiz', 'Critical Thinking Gym'];
  assert.deepEqual(await el('.launch strong').allTextContents(), names);
  assert.deepEqual(await el('#backup-app option').allTextContents(), names);
  const cdp = await context.newCDPSession(page);
  const manifest = await cdp.send('Page.getAppManifest');
  assert.deepEqual(manifest.errors, []);
  assert.equal(new URL(JSON.parse(manifest.data).start_url, manifest.url).href, url);
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, []);
  for (const width of [1366, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 400 : 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    for (const name of names) {
      await open(name);
      await appLayout();
      if (width === 320 && name === 'Map Quiz') {
        await el('#app').evaluate(e => e.scrollTop = e.scrollHeight);
        assert.ok(await el('#app').evaluate(e => e.scrollTop > 0));
        await appLayout();
      }
      await close();
      await el('body > #status').waitFor();
      assert.ok(await overlay.evaluate(e => {
        const { right, bottom } = e.getBoundingClientRect();
        return innerWidth - right <= 24 && innerHeight - bottom <= 24;
      }));
      await reachable();
    }
  }
  console.log('Passed full-screen apps, sticky header sync and floating home sync');
  await page.keyboard.press('/');
  assert.ok(await el('#query').evaluate(e => e === document.activeElement));
  await el('#query').fill('no match');
  assert.equal(await el('article:visible').count(), 0);
  await el('#query').fill('note');
  assert.equal(await el('article:visible').count(), 1);
  await el('#query').fill('');
  await click('Favorite Notes');
  await click('Favorites');
  assert.equal(await el('article:visible').count(), 1);
  await click('List view');
  await click('All apps');
  console.log('Passed installability, layout, search and favorites');

  await page.setViewportSize({ width: 320, height: 400 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  assert.ok(await page.evaluate(() => window.scrollY > 0));
  await reachable();
  await open('Notes');
  await click('New note');
  await el('textarea').fill('Draft');
  await el('#app #status').click();
  await el('#settings #status').waitFor();
  assert.ok(await el('#show-overlay').isChecked());
  await el('#settings').evaluate(dialog => dialog.scrollTop = dialog.scrollHeight);
  await reachable();
  await click('Close settings');
  await appLayout();
  assert.equal(await el('textarea').inputValue(), 'Draft');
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
  await page.reload();
  await open('Notes');
  assert.ok((await el('#content').innerText()).includes('Draft'));
  assert.ok(await el('#app').evaluate(e => e.scrollWidth <= e.clientWidth));
  assert.equal(await el('#content img').count(), 0);
  await page.getByText('Offline note', { exact: true }).click();
  assert.equal(await el('textarea').inputValue(), '<img onerror=alert(1)> 🍃');
  await close();
  console.log('Passed offline reload, Notes and immediate persistence');

  await click('Settings');
  await el('#show-overlay').uncheck();
  assert.ok(await overlay.isHidden());
  await page.reload();
  await status('Offline');
  assert.ok(await overlay.isHidden());
  await open('Notes');
  assert.ok(await el('#app > header > #status').isHidden());
  await close();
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
  assert.deepEqual(puts, ['notes']);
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
  assert.deepEqual(puts, ['notes']);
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
    buffer: Buffer.from(JSON.stringify({ ...exported, id: 'unrelated-app' })) });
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
  await click('Close settings');

  console.log('Passed memory-only and trusted-device token lifecycle');
  await open('Flag Quiz');
  await click('Create 10 sections');
  const groups = el('.fq-play');
  assert.equal(await groups.count(), 10);
  assert.deepEqual(await el('.fq-play small').allTextContents(), [...Array(9).fill('20 flags'), '17 flags']);
  await groups.first().click();
  await click('Check');
  await click('Next');
  const activeFlag = () => el('.fq-picture use').getAttribute('href');
  const resumeFlag = await activeFlag();
  await page.reload();
  await open('Flag Quiz');
  await groups.first().click();
  assert.equal(await activeFlag(), resumeFlag);
  await click('My sections');
  await click('New section');
  await page.getByRole('button', { name: /^All flags/ }).click();
  assert.equal(await groups.count(), 11);
  assert.equal(await el('.fq-play small').first().innerText(), '197 flags');
  await click('New section');
  await page.getByRole('button', { name: /^Custom section/ }).click();
  await page.getByLabel('Section name').fill('World tour');
  const countries = ['Japan', 'Canada', 'Brazil'];
  for (const name of countries) {
    await page.getByLabel('Search countries').fill(name);
    await page.getByRole('checkbox', { name, exact: true }).check();
  }
  await page.reload();
  await open('Flag Quiz');
  assert.equal(await page.getByLabel('Section name').inputValue(), 'World tour');
  assert.equal(await el('.fq-countries input:checked').count(), 3);
  await click('Save section');
  const section = el('#content button').filter({ hasText: 'World tour' });
  await section.waitFor();
  await context.setOffline(true);
  await page.reload();
  await open('Flag Quiz');
  await section.click();
  const answers = [];
  for (let card = 0; card < 4; card++) {
    await click('Check');
    answers.push(await el('#content .fq-answer').innerText());
    await click(card === 0 ? 'Again' : 'Next');
  }
  assert.deepEqual(answers.slice(0, 3).sort(), countries.toSorted());
  assert.equal(answers[3], answers[0]);
  await click('Practice again');
  await click('Check');
  assert.ok(countries.includes(await el('#content .fq-answer').innerText()));
  await click('My sections');
  await section.waitFor();
  await close();
  await context.setOffline(false);
  const uploads = puts.length;
  await click('Settings');
  await el('#username').fill('grove-test');
  await el('#token').fill(secret);
  await el('#connect').click();
  await status('Synced');
  assert.deepEqual(puts.slice(uploads), ['flags']);
  const saved = JSON.parse(Buffer.from(files.get('flags').content, 'base64').toString()).data;
  const [custom, world, ...random] = saved.sections;
  assert.equal(custom.rounds, 1);
  assert.deepEqual(custom.flags, ['JP', 'CA', 'BR']);
  assert.equal(world.flags.length, 197);
  assert.deepEqual(random.flatMap(s => s.flags).sort(), world.flags.toSorted());
  assert.equal(random[0].round.queue.length, 19);
  assert.ok(resumeFlag.endsWith('#' + random[0].round.queue[0]));
  await el('summary').click();
  await click('Disconnect');
  await click('Close settings');
  console.log('Passed Flag Quiz sections, drafts, offline reload, grading, replay and sync');

  await context.setOffline(true);
  await page.reload();
  await open('Daily Riddles');
  const question = () => el('.rd-question').textContent();
  const firstRiddle = await question();
  await click('Favorite riddle');
  await click('Hint');
  await click('Hint 2');
  const hints = await el('.rd-reveal p').allTextContents();
  assert.equal(hints.length, 2);
  assert.ok(await el('#app').evaluate(e => e.scrollWidth <= e.clientWidth));
  await page.reload();
  await open('Daily Riddles');
  assert.equal(await question(), firstRiddle);
  assert.deepEqual(await el('.rd-reveal p').allTextContents(), hints);
  assert.equal(await el('.rd-star').getAttribute('aria-pressed'), 'true');
  await click('Show answer');
  const solution = await el('.rd-reveal p').textContent();
  await close();
  await open('Daily Riddles');
  assert.equal(await el('.rd-reveal p').textContent(), solution);
  await click('Missed it');
  for (let i = 0; i < 2; i++) {
    await click('Show answer');
    await click('Got it');
  }
  assert.match(await el('.rd-complete').innerText(), /2 of 3 correct · 1-day streak/);
  const today = await el('.rd summary').allTextContents();
  assert.equal(new Set(today).size, 3);
  await click('Keep practicing');
  const nextRiddle = await question();
  assert.ok(!today.includes(nextRiddle));
  await click('Library');
  assert.equal(await el('.rd summary').textContent(), firstRiddle);
  await click('Retry missed');
  assert.equal(await question(), firstRiddle);
  await click('Show answer');
  await click('Got it');
  assert.ok(await el('.rd-retry button').isDisabled());
  await click('Stats');
  assert.deepEqual(await el('.rd-grid strong').allTextContents(), ['1 day', '1 day', '4', '75%']);
  await reachable();
  await page.reload();
  await open('Daily Riddles');
  await el('.rd-complete').waitFor();
  await click('Practice');
  assert.equal(await question(), nextRiddle);
  await click('Show answer');
  await click('Missed it');
  await close();
  await context.setOffline(false);
  const beforeRiddles = puts.length;
  await click('Settings');
  await el('#username').fill('grove-test');
  await el('#token').fill(secret);
  await el('#connect').click();
  await status('Synced');
  assert.deepEqual(puts.slice(beforeRiddles), ['riddles']);
  const progress = JSON.parse(Buffer.from(files.get('riddles').content, 'base64').toString()).data;
  assert.deepEqual(progress.today.results, [false, true, true]);
  assert.deepEqual(progress.favorites, [progress.today.ids[0]]);
  assert.equal(progress.missed.length, 1);
  assert.equal(progress.attempts, 5);
  assert.ok(!JSON.stringify(progress).includes(firstRiddle));
  await el('summary').click();
  await click('Disconnect');
  await click('Close settings');
  console.log('Passed offline Daily Riddles, hints, favorites, retry, practice, statistics and sync');

  await context.setOffline(true);
  await page.reload();
  await page.setViewportSize({ width: 320, height: 640 });
  await open('Map Quiz');
  const regions = el('.mq-region');
  assert.deepEqual(await el('.mq-region strong').allTextContents(), [
    'Europe', 'North America', 'South America', 'Asia', 'Africa', 'Oceania', 'Caribbean',
  ]);
  assert.ok(await el('#app').evaluate(e => e.scrollWidth <= e.clientWidth));
  // Check every target in the offline atlas, including ones crossing the date line.
  const mapCount = await page.evaluate(async () => {
    const { countries } = await import('./apps/countries.js');
    const shapes = await (await fetch('./assets/map-shapes.json')).json();
    const ctx = document.createElement('canvas').getContext('2d');
    return Object.keys(countries).filter(code => {
      const [path, [x, y], bounds] = shapes[code];
      return bounds[0] < bounds[2] && bounds[1] < bounds[3] &&
        ctx.isPointInPath(new Path2D(path), x > 180000 ? x - 360000 : x, y, 'evenodd');
    }).length;
  });
  assert.equal(mapCount, 197);
  const northAmerica = regions.filter({ hasText: 'North America' });
  await northAmerica.click();
  await el('.mq-loading').waitFor({ state: 'hidden' });
  const pixels = () => el('.mq-map canvas').evaluate(c => c.toDataURL());
  const focused = await pixels();
  await click('Region');
  assert.ok(await pixels() !== focused);
  await click('Focus');
  await click('Zoom in');
  assert.ok(await pixels() !== focused);
  await click('Zoom out');
  const options = await el('.mq-choices button').allTextContents();
  assert.equal(new Set(options).size, 4);
  await click('Skip');
  const solutionName = await el('.mq-feedback strong').textContent();
  assert.ok(options.includes(solutionName));
  await page.reload();
  await open('Map Quiz');
  await northAmerica.click();
  assert.equal(await el('.mq-feedback strong').textContent(), solutionName);
  await click('Next country');
  await el('.mq-choices button').first().click();
  await el('.mq-back').click();
  await click('Type a name');
  await regions.last().click();
  const field = page.getByLabel('Country name', { exact: true });
  await page.setViewportSize({ width: 360, height: 390 });
  await field.fill('<img src=x>');
  assert.ok(await el('#app').evaluate(e => e.scrollHeight <= e.clientHeight + 1));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.reload();
  await open('Map Quiz');
  await regions.last().click();
  assert.equal(await field.inputValue(), '<img src=x>');
  await field.press('Enter');
  assert.equal(await el('.mq-feedback span').textContent(), 'Your guess: <img src=x>');
  assert.equal(await el('.mq-feedback img').count(), 0);
  await el('.mq-back').click();
  await northAmerica.click();
  for (let n = 2; n < 10; n++) {
    await click('Next country');
    await click('Skip');
  }
  await click('See results');
  await el('.mq-retry').click();
  await field.waitFor();
  await reachable();
  await close();
  await context.setOffline(false);
  const beforeMaps = puts.length;
  await click('Settings');
  await el('#username').fill('grove-test');
  await el('#token').fill(secret);
  await el('#connect').click();
  await status('Synced');
  assert.deepEqual(puts.slice(beforeMaps), ['map-quiz']);
  const maps = JSON.parse(Buffer.from(files.get('map-quiz').content, 'base64').toString()).data;
  assert.equal(maps.mode, 'type');
  assert.equal(maps.rounds.caribbean.answers.length, 1);
  const replay = maps.rounds['north-america'];
  assert.equal(replay.order.length, 10 - replay.best);
  assert.deepEqual(replay.answers, []);
  await el('summary').click();
  await click('Disconnect');
  await click('Close settings');
  console.log('Passed offline Map Quiz, 197 map pins, zoom, input, reload, retries and sync');

  await context.setOffline(true);
  await page.reload();
  await open('Critical Thinking Gym');
  await appLayout();
  assert.equal(await el('.tg-row').count(), 5);
  const gymText = selector => el(selector + ' .tg-passage').evaluate(node =>
    Array.from(node.children, block => block.tagName === 'UL'
      ? Array.from(block.children, li => '• ' + li.textContent).join('\n')
      : block.textContent).join('\n\n'));
  const gymQuestion = async () => page.evaluate(async prompt => {
    const { questions } = await import('./apps/gym-model.js');
    return [...questions.values()].find(q => q.prompt === prompt);
  }, await gymText('.tg-card'));
  const tryGym = async choice => {
    const q = await gymQuestion();
    await click(q.choices[choice]);
    assert.equal(await gymText('.tg-result'), q.why);
    if (choice) assert.equal(await el('.tg-solution').textContent(), q.choices[0]);
    assert.ok((await el('.tg-correct').textContent()).includes(q.choices[0]));
    assert.ok(await el('.tg-choices button').first().isDisabled());
    await appLayout();
    return q;
  };
  await click('Start workout');
  const miss = await tryGym(1);
  await page.reload();
  await open('Critical Thinking Gym');
  await el('.tg-row').first().click();
  assert.equal(await gymText('.tg-result'), miss.why);
  await click('Today');
  await click('Continue');
  for (let i = 1; i < 5; i++) {
    await tryGym(0);
    await click(i === 4 ? 'See results' : 'Next challenge');
  }
  assert.match(await el('.tg-hero').innerText(), /4 of 5 correct/);
  assert.equal(await el('.tg-streak').innerText(), '1-day streak');
  await click('Review');
  await click('Retry missed');
  assert.equal((await tryGym(0)).id, miss.id);
  await click('Back to Review');
  assert.match(await el('.tg-summary').innerText(), /All caught up/);
  await click('Stats');
  assert.deepEqual(await el('.tg-grid strong').allTextContents(), ['1 day', '1 day', '1', '80%']);
  await click('Practice');
  await click('Hard');
  await el('.tg-row').filter({ hasText: 'Probability' }).click();
  const practiceItem = await tryGym(1);
  assert.equal(practiceItem.level, 3);
  assert.equal(practiceItem.skill, 'probability');
  await click('Next challenge');
  const nextGym = await gymQuestion();
  await page.reload();
  await open('Critical Thinking Gym');
  await click('Practice');
  await click('Resume practice');
  assert.equal((await gymQuestion()).id, nextGym.id);
  await close();
  await context.setOffline(false);
  const beforeGym = puts.length;
  await click('Settings');
  await el('#username').fill('grove-test');
  await el('#token').fill(secret);
  await el('#connect').click();
  await status('Synced');
  assert.deepEqual(puts.slice(beforeGym), ['thinking-gym']);
  const gym = JSON.parse(Buffer.from(files.get('thinking-gym').content, 'base64').toString()).data;
  assert.deepEqual(gym.today.answers, [1, 0, 0, 0, 0]);
  assert.deepEqual(gym.practice.answers, [1, null, null, null, null]);
  assert.deepEqual(gym.missed, [practiceItem.id]);
  assert.ok(!JSON.stringify(gym).includes(miss.prompt));
  await el('summary').click();
  await click('Disconnect');
  await click('Close settings');
  console.log('Passed offline Critical Thinking Gym, grading, retries, streak, practice, reload and sync');

  await open('Notes');
  await click('New note');
  const other = await context.newPage();
  await other.goto(url);
  await other.locator('.launch').filter({ hasText: 'Notes' }).click();
  await other.getByRole('button', { name: 'New note' }).click();
  await other.getByLabel('Note title').fill('Added in another tab');
  await el('#save-error').waitFor();
  await el('textarea').fill('Unsaved entry');
  assert.equal(await el('textarea').inputValue(), 'Unsaved entry');
  assert.match(await el('.basic-status').innerText(), /Not saved/);
  await close();
  await other.close();
  await open('Notes');
  assert.ok(!(await el('#content').innerText()).includes('Unsaved entry'));
  await page.getByText('Added in another tab', { exact: true }).click();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  });
  await el('textarea').fill('Still here');
  await el('#save-error').waitFor();
  assert.equal(await el('textarea').inputValue(), 'Still here');
  assert.match(await el('.basic-status').innerText(), /Not saved/);
  assert.deepEqual(errors, []);
  console.log('Passed stale editor and storage failure protection');
} finally {
  await context.close();
}
