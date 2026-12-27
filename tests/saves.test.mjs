// node --test tests/saves.test.mjs
// Exercise the real reconciliation code against an in-memory Contents API.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaves } from '../saves.js'

const token = crypto.randomUUID() // Ephemeral stand-in, never sent to a network.
const owner = 'app-user'
const repo = owner + '/my-app-saves'
const json = (data, status = 200) => Response.json(data, { status })
const requestPath = 'https://api.github.com/repos/' + repo

function github() {
  const files = new Map()
  let revision = 0
  const cloud = {
    files, puts: [], gets: [], repo: { private: true, full_name: repo },
    put(id, data) {
      const envelope = JSON.stringify({ version: 1, id, data })
      files.set(id, {
        encoding: 'base64',
        sha: 'sha-' + ++revision,
        content: Buffer.from(envelope).toString('base64'),
      })
    },
    read: id => JSON.parse(Buffer.from(files.get(id).content, 'base64')).data,
    async fetch(url, options) {
      assert.ok(options.headers.Authorization === 'Bearer ' + token)
      assert.equal(options.cache, 'no-store')
      assert.equal(options.redirect, 'error')
      assert.equal(options.credentials, 'omit')
      assert.ok(url.startsWith(requestPath))
      if (url === requestPath) return json(cloud.repo)
      const [, id] = /^\/contents\/saves\/([a-z0-9-]+)\.json$/.exec(url.slice(requestPath.length))
      if (options.method === 'GET') {
        cloud.gets.push(id)
        return files.has(id) ? json(files.get(id)) : json({}, 404)
      }
      assert.equal(options.method, 'PUT')
      assert.ok(!options.body.includes(token))
      const body = JSON.parse(options.body)
      cloud.puts.push({ id, sha: body.sha })
      const before = await cloud.beforePut?.(id)
      if (before) return before
      if (body.sha !== files.get(id)?.sha) return json({}, files.has(id) ? 409 : 422)
      const file = { sha: 'sha-' + ++revision, encoding: 'base64', content: body.content }
      files.set(id, file)
      await cloud.afterPut?.()
      return json({ content: { sha: file.sha } }, 201)
    },
  }
  return cloud
}

function device(cloud, ids = ['notes'], validators = {}) {
  const disk = new Map()
  const host = {
    navigator: { onLine: true },
    localStorage: {
      getItem: key => disk.get(key) ?? null,
      setItem: (key, value) => disk.set(key, value),
      removeItem: key => disk.delete(key),
    },
    fetch: cloud.fetch,
  }
  const launch = () => createSaves(ids, validators, host)
  const saves = launch()
  const connect = () => saves.configure(owner, token, false)
  return { disk, host, launch, saves, connect }
}

test('edits are durable immediately and batched serially by app, including Unicode', async () => {
  const cloud = github()
  const { saves, launch, connect } = device(cloud, ['notes', 'counter'])
  saves.write('notes', 'draft')
  saves.write('notes', 'こんにちは 🌻')
  saves.write('counter', 0)
  assert.equal(launch().read('counter'), 0)
  assert.equal(launch().read('notes'), 'こんにちは 🌻')
  assert.deepEqual(saves.status().pending, ['notes', 'counter'])
  assert.equal((await saves.sync()).connected, false)
  assert.equal(cloud.gets.length, 0)
  connect()

  let inFlight = 0, peak = 0
  cloud.beforePut = async () => {
    peak = Math.max(peak, ++inFlight)
    await new Promise(resolve => setTimeout(resolve, 5))
    inFlight--
  }
  const flight = saves.sync()
  assert.equal(saves.status().syncing, true)
  assert.equal(saves.sync(), flight)
  assert.deepEqual((await flight).pending, [])
  assert.equal(peak, 1)
  assert.equal(cloud.read('notes'), 'こんにちは 🌻')
  assert.equal(cloud.read('counter'), 0)
  await saves.sync()
  assert.equal(cloud.puts.length, 2)
  const sha = cloud.files.get('counter').sha
  saves.write('counter', 1)
  const status = await saves.sync()
  assert.ok(status.lastSync > 0)
  assert.equal(status.error, '')
  assert.deepEqual(cloud.puts[2], { id: 'counter', sha })
})

test('tokens are memory-only by default, optional, revocable and absent from public state', () => {
  const { saves, connect, launch, disk } = device(github())
  const persisted = () => [...disk.values()].some(v => v.includes(token))
  connect()
  saves.write('notes', { text: 'saved' })
  assert.ok(!persisted())
  assert.equal(launch().status().connected, false)
  assert.equal(launch().status().username, owner)
  assert.throws(() => saves.configure('other-user', '', true))
  assert.throws(() => saves.configure('../other', token, true))
  saves.configure(owner, '', true)
  assert.ok(persisted())
  assert.ok(!JSON.stringify(saves.status()).includes(token))
  assert.ok(launch().status().trusted && launch().status().connected)
  saves.configure(owner, '', false)
  assert.ok(!persisted())
  saves.configure(owner, '', true)
  saves.disconnect()
  assert.ok(!persisted())
  assert.equal(launch().status().username, '')
  assert.deepEqual(saves.read('notes'), { text: 'saved' })
})

test('public, mismatched or inaccessible repositories receive no app data', async () => {
  for (const info of [{ private: false, full_name: repo }, { private: true, full_name: 'other/' + repo }, {}]) {
    const cloud = github()
    const { saves, connect } = device(cloud)
    cloud.repo = info
    connect()
    saves.write('notes', 'personal')
    assert.match((await saves.sync()).error, /private/)
    assert.deepEqual(cloud.gets, [])
    assert.deepEqual(cloud.puts, [])
    assert.deepEqual(saves.status().pending, ['notes'])
  }
})

test('offline, network and upload failures retain the queue and never relay raw errors', async () => {
  const cloud = github()
  const { host, saves, connect, launch } = device(cloud)
  host.navigator.onLine = false
  connect()
  saves.write('notes', 'offline edit')
  assert.equal((await saves.sync()).offline, true)
  assert.equal(cloud.puts.length, 0)
  host.navigator.onLine = true
  host.fetch = () => { throw new Error(token) }
  assert.ok((await saves.sync()).error)
  assert.ok(!saves.status().error.includes(token))
  host.fetch = cloud.fetch
  cloud.beforePut = () => json({ message: token }, 403)
  assert.match((await saves.sync()).error, /permissions/)
  assert.ok(!saves.status().error.includes(token))
  assert.deepEqual(launch().status().pending, ['notes'])
  cloud.beforePut = null
  assert.equal((await saves.sync()).error, '')
  assert.equal(cloud.read('notes'), 'offline edit')
})

test('a changed remote file pulls into a clean device and backs up its previous version', async () => {
  const cloud = github()
  const { saves, connect } = device(cloud)
  connect()
  cloud.put('notes', ['first'])
  await saves.sync()
  assert.deepEqual(saves.read('notes'), ['first'])
  cloud.put('notes', ['second'])
  await saves.sync()
  assert.deepEqual(saves.read('notes'), ['second'])
  assert.equal(cloud.puts.length, 0)
  assert.deepEqual(saves.backups('notes')[0].data, ['first'])
  saves.restore('notes', 0)
  assert.deepEqual(saves.read('notes'), ['first'])
  assert.deepEqual(saves.backups('notes')[0].data, ['second'])
  await saves.sync()
  assert.deepEqual(cloud.read('notes'), ['first'])
  saves.replace('notes', ['imported'])
  assert.deepEqual(saves.backups('notes')[0].data, ['first'])
  assert.throws(() => saves.restore('notes', 500))
  for (let i = 0; i < 10; i++) saves.replace('notes', [i])
  assert.equal(saves.backups('notes').length, 5)
})

test('initial divergence never overwrites either save; keeping local checks for later cloud edits', async () => {
  const cloud = github()
  const { saves, connect, launch } = device(cloud)
  cloud.put('notes', 'theirs')
  saves.write('notes', 'mine')
  connect()
  assert.deepEqual((await saves.sync()).conflicts, ['notes'])
  assert.deepEqual(launch().conflict('notes'), { local: 'mine', remote: 'theirs' })
  assert.equal(cloud.puts.length, 0)
  saves.write('notes', 'mine plus')
  saves.resolve('notes', 'local')
  assert.equal(saves.backups('notes')[0].data, 'theirs')
  cloud.put('notes', 'changed again')
  assert.deepEqual((await saves.sync()).conflicts, ['notes'])
  assert.equal(cloud.puts.length, 0)
  saves.resolve('notes', 'remote')
  assert.equal(saves.read('notes'), 'changed again')
  assert.equal(saves.backups('notes')[0].data, 'mine plus')
  assert.deepEqual((await saves.sync()).pending, [])
  assert.equal(cloud.puts.length, 0)
})

test('409 between GET and PUT preserves both revisions and still syncs other apps', async () => {
  const cloud = github()
  const { saves, connect } = device(cloud, ['notes', 'goals'])
  connect()
  saves.write('notes', 'base')
  await saves.sync()
  saves.write('notes', 'local')
  saves.write('goals', 'goal')
  cloud.beforePut = id => {
    if (id === 'notes') cloud.put(id, 'race')
  }
  await saves.sync()
  assert.deepEqual(saves.conflict('notes'), { local: 'local', remote: 'race' })
  assert.equal(cloud.read('goals'), 'goal')
  cloud.beforePut = null
  const inspected = cloud.files.get('notes').sha
  saves.resolve('notes', 'local')
  assert.deepEqual((await saves.sync()).pending, [])
  assert.equal(cloud.puts.at(-1).sha, inspected)
  assert.equal(cloud.read('notes'), 'local')
})

test('a lost acknowledgement is reconciled without duplicate uploads', async () => {
  const cloud = github()
  const { saves, connect } = device(cloud)
  connect()
  saves.write('notes', 'sent')
  cloud.afterPut = () => { throw new Error() }
  assert.deepEqual((await saves.sync()).pending, ['notes'])
  const status = await saves.sync()
  assert.deepEqual(status.pending, [])
  assert.deepEqual(status.conflicts, [])
  assert.equal(cloud.puts.length, 1)
})

test('editing during a PUT keeps the latest change pending against the new SHA', async () => {
  const cloud = github()
  const { saves, connect } = device(cloud)
  connect()
  saves.write('notes', 1)
  cloud.afterPut = () => saves.write('notes', 2)
  assert.deepEqual((await saves.sync()).pending, ['notes'])
  assert.equal(cloud.read('notes'), 1)
  assert.equal(saves.read('notes'), 2)
  cloud.afterPut = null
  assert.deepEqual((await saves.sync()).pending, [])
  assert.equal(cloud.read('notes'), 2)
})

test('invalid schemas and corrupt storage fail closed without replacing progress', async () => {
  const cloud = github()
  const { saves, disk, connect, host } = device(cloud, ['notes'], { notes: Array.isArray })
  connect()
  saves.write('notes', ['local'])
  assert.throws(() => saves.write('notes', 'wrong'))
  assert.throws(() => saves.write('other', []))
  cloud.put('notes', { invalid: true })
  assert.match((await saves.sync()).error, /Unrecognized/)
  assert.deepEqual(saves.read('notes'), ['local'])
  assert.deepEqual(cloud.puts, [])
  const appKey = [...disk.keys()].find(key => key.endsWith(':notes'))
  disk.set(appKey, '{')
  assert.throws(() => saves.read('notes'))
  assert.throws(() => saves.write('notes', []))
  assert.match((await saves.sync()).error, /Cannot read/)
  assert.equal(disk.get(appKey), '{')
  host.localStorage.setItem = () => { throw new Error(token) }
  assert.throws(() => saves.configure(owner, token, true), /storage/)
})

test('disconnect prevents delayed network replies from modifying this device', async () => {
  const cloud = github()
  const { saves, connect } = device(cloud)
  connect()
  saves.write('notes', 'queued')
  cloud.afterPut = () => saves.disconnect()
  const status = await saves.sync()
  assert.equal(status.connected, false)
  assert.equal(status.syncing, false)
  assert.deepEqual(status.pending, ['notes'])
  assert.equal(status.lastSync, 0)
})

test('browser startup, minute batching and reconnect trigger automatic sync', async () => {
  const cloud = github()
  const { launch, host, saves } = device(cloud)
  saves.configure(owner, token, true)
  saves.write('notes', 'queued')
  const events = {}
  host.document = {}
  host.addEventListener = (type, callback) => { events[type] = callback }
  host.setInterval = (callback, ms) => {
    assert.equal(ms, 60_000)
    events.tick = callback
  }
  const browser = launch()
  const onSynced = () => new Promise(resolve => {
    const unsubscribe = browser.subscribe(state => {
      if (!state.syncing && !state.pending.length) {
        unsubscribe()
        resolve()
      }
    })
  })
  await onSynced()
  assert.equal(cloud.read('notes'), 'queued')
  browser.write('notes', 'one')
  browser.write('notes', 'two')
  assert.equal(cloud.puts.length, 1)
  events.tick()
  await onSynced()
  assert.equal(cloud.read('notes'), 'two')
  host.navigator.onLine = false
  browser.write('notes', 'offline')
  events.tick()
  assert.equal(cloud.puts.length, 2)
  host.navigator.onLine = true
  events.online()
  await onSynced()
  assert.equal(cloud.read('notes'), 'offline')
})

test('an unresolved conflict cannot be carried into a different account', async () => {
  const cloud = github()
  cloud.put('notes', 'original account')
  const { saves, connect, launch } = device(cloud)
  saves.write('notes', 'local edit')
  connect()
  await saves.sync()
  assert.throws(() => saves.configure('other', token), /conflicts/)
  assert.equal(saves.status().username, owner)
  saves.disconnect()
  assert.throws(() => launch().configure('other', token), /conflicts/)
  assert.equal(saves.conflict('notes').remote, 'original account')
})

test('missing backups are recreated without a SHA; a concurrent creation becomes a conflict', async () => {
  const cloud = github()
  const { saves, connect } = device(cloud)
  saves.write('notes', 'original')
  connect()
  await saves.sync()
  cloud.files.delete('notes')
  await saves.sync()
  assert.equal(cloud.read('notes'), 'original')
  assert.equal(cloud.puts.at(-1).sha, undefined)
  cloud.files.delete('notes')
  cloud.beforePut = id => {
    cloud.put(id, 'restored remotely')
    return json({}, 422)
  }
  await saves.sync()
  assert.deepEqual(saves.conflict('notes'), { local: 'original', remote: 'restored remotely' })
  assert.equal(cloud.read('notes'), 'restored remotely')
})
