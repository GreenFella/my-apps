// One independent, durable record per app. Keep this namespace stable across releases.
const PREFIX = 'my-apps:v1:'
const SETTINGS = PREFIX + 'github'
const INTERVAL = 60_000
const REPO = 'my-app-saves'
const usernamePattern = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const validSha = sha => typeof sha === 'string' && sha.length > 0

// Only messages we authored may reach the UI. Never propagate request headers,
// response bodies, exception text from fetch/storage, or rejected user data.
class SaveError extends Error {}
class ConnectionError extends SaveError {}
const message = error => error instanceof SaveError ? error.message : 'Sync failed. Changes are still on this device.'

function encode(id, data) {
  const bytes = new TextEncoder().encode(JSON.stringify({ version: 1, id, data }))
  // Contents API responses above 1 MiB omit base64. Don't write unreadable files.
  if (bytes.length > 1024 * 1024) throw new SaveError('Save exceeds the 1 MiB cloud limit.')
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

function decode(id, file, valid) {
  try {
    if (!validSha(file.sha) || file.encoding !== 'base64') throw new Error()
    const bytes = Uint8Array.from(atob(file.content), char => char.charCodeAt(0))
    const parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (parsed.version === 1 && parsed.id === id && valid(id, parsed.data)) {
      return { sha: file.sha, data: parsed.data }
    }
  } catch { /* Leave both versions untouched. */ }
  throw new SaveError('Unrecognized cloud save. Check the app version or file.')
}

function snapshot(record, data) {
  if (data == null || same(data, record.backups[0]?.data)) return
  record.backups.unshift({ time: Date.now(), data })
  record.backups.length = Math.min(record.backups.length, 5)
}

export function createSaves(ids, validators = {}, host = globalThis) {
  const apps = new Set(ids)
  const listeners = new Set()
  let username = '', token = '', trusted = false
  let error = '', lastSync = 0, retryAfter = 0, failures = 0
  let session = 0, active = null, tail = Promise.resolve(), request
  const offline = () => host.navigator?.onLine === false

  function key(id) {
    if (!apps.has(id) || !/^[a-z0-9-]+$/.test(id)) throw new SaveError('Unknown app ID.')
    return PREFIX + 'app:' + id
  }
  for (const id of apps) key(id)

  function valid(id, data) {
    return data != null && (!Object.hasOwn(validators, id) || validators[id](data))
  }

  function persist(name, value) {
    try {
      if (value === null) host.localStorage.removeItem(name)
      else host.localStorage.setItem(name, JSON.stringify(value))
    } catch {
      throw new SaveError('Could not save locally. Check browser storage permissions and free space.')
    }
  }

  function load(id) {
    const name = key(id)
    try {
      const raw = host.localStorage.getItem(name)
      if (raw === null) return { version: 1, data: null, owner: '', sha: null, dirty: false, backups: [], conflict: null }
      const r = JSON.parse(raw)
      if (r.version === 1 && valid(id, r.data) && typeof r.owner === 'string' &&
          (r.sha === null || validSha(r.sha)) && typeof r.dirty === 'boolean' &&
          Array.isArray(r.backups) && r.backups.every(b => Number.isFinite(b.time) && b.data != null) &&
          (r.conflict === null || (validSha(r.conflict.sha) && valid(id, r.conflict.data)))) return r
    } catch { /* Never interpret a read failure as a fresh install. */ }
    throw new SaveError('Cannot read local progress for ' + id + '. Check storage and the app version.')
  }

  function status() {
    const pending = [], conflicts = []
    let localError = ''
    for (const id of apps) {
      try {
        const r = load(id)
        if (r.conflict) conflicts.push(id)
        else if (r.dirty || (username && r.data !== null && r.owner !== username)) pending.push(id)
      } catch (e) { localError = message(e) }
    }
    return { username, connected: !!token, trusted, offline: offline(), syncing: !!active,
      error: localError || error, pending, conflicts, lastSync }
  }

  function notify() {
    const current = status()
    for (const listener of listeners) listener(current)
  }

  function commit(id, r) {
    persist(key(id), r)
    notify()
  }

  function edit(id, data, forceBackup) {
    const r = load(id)
    try {
      // Validate the actual JSON representation before touching durable data.
      data = JSON.parse(JSON.stringify(data))
      if (!valid(id, data)) throw new Error()
    } catch { throw new SaveError('Invalid save for ' + id + '.') }
    if (same(r.data, data)) return true
    if (forceBackup || !r.backups.length || Date.now() - r.backups[0].time >= 5 * INTERVAL) {
      snapshot(r, r.data)
    }
    r.data = data
    r.dirty = true
    commit(id, r)
    return true
  }

  function resolve(id, choice) {
    const r = load(id)
    if (!r.conflict || !['local', 'remote'].includes(choice)) throw new SaveError('Check the current conflict.')
    if (username && r.owner !== username) throw new SaveError('Reconnect the original account to resolve this conflict.')
    const keepLocal = choice === 'local'
    snapshot(r, keepLocal ? r.conflict.data : r.data)
    if (!keepLocal) r.data = r.conflict.data
    // A later cloud edit will still need a new decision, even after "keep local".
    r.sha = r.conflict.sha
    r.dirty = keepLocal
    r.conflict = null
    commit(id, r)
  }

  function resetSession() {
    session++
    request?.abort()
    active = null
    username = token = error = ''
    trusted = false
    lastSync = failures = retryAfter = 0
  }

  function readSettings() {
    resetSession()
    try {
      const saved = JSON.parse(host.localStorage.getItem(SETTINGS))
      if (saved && typeof saved.username === 'string' && usernamePattern.test(saved.username)) {
        username = saved.username
        if (typeof saved.token === 'string' && saved.token) {
          token = saved.token
          trusted = true
        }
      }
    } catch { error = 'Could not read GitHub settings from browser storage.' }
  }

  function configure(account, secret = '', remember = false) {
    account = account.trim().toLowerCase()
    secret = secret.trim() || (username === account ? token : '')
    if (!usernamePattern.test(account)) throw new SaveError('Enter a valid GitHub username.')
    if (!secret || /\s/.test(secret)) throw new SaveError('Enter a fine-grained access token for this account.')
    // Never carry an unresolved cloud version into a different account.
    if (status().conflicts.some(id => load(id).owner !== account)) {
      throw new SaveError('Resolve save conflicts before switching GitHub accounts.')
    }
    persist(SETTINGS, remember === true ? { username: account, token: secret } : { username: account })
    resetSession()
    username = account
    token = secret
    trusted = remember === true
    notify()
    if (host.document) queueMicrotask(autoSync)
  }

  function disconnect() {
    persist(SETTINGS, null)
    resetSession()
    notify()
  }

  async function api(sessionId, path, body) {
    if (session !== sessionId) throw new SaveError('Connection changed.')
    const controller = new AbortController()
    request = controller
    const timeout = setTimeout(() => controller.abort(), 20_000)
    try {
      const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28' }
      if (body) headers['Content-Type'] = 'application/json'
      const result = await host.fetch('https://api.github.com/repos/' + username + '/' + REPO + path, {
        method: body ? 'PUT' : 'GET', headers, body: body && JSON.stringify(body),
        cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        signal: controller.signal,
      })
      if (!path && result.status === 404) throw new SaveError('Check the GitHub username, token access and private my-app-saves repository.')
      if (!body && result.status === 404) return null
      if (body && [409, 422].includes(result.status)) return null
      if (result.status === 401) throw new ConnectionError('GitHub rejected this token. Reconnect in settings.')
      if (result.status === 403 || result.status === 429) {
        throw new ConnectionError('GitHub denied access. Check Contents permissions or retry after the rate limit resets.')
      }
      if (!result.ok) throw new SaveError('GitHub request failed (' + result.status + '). Retry later.')
      return await result.json()
    } finally {
      clearTimeout(timeout)
      request = null
      if (session !== sessionId) throw new SaveError('Connection changed.')
    }
  }

  async function syncApp(id, sessionId) {
    if (load(id).conflict) return
    const path = '/contents/saves/' + id + '.json'
    async function download() {
      const file = await api(sessionId, path)
      return file === null ? null : decode(id, file, valid)
    }
    const remote = await download()
    // Re-read after every network operation. Edits during a fetch belong to
    // the next upload and must never be cleared by an earlier response.
    let r = load(id)
    if (sessionId !== session || r.conflict) return
    const known = username === r.owner
    const changed = r.dirty || !known
    if (!remote && r.data === null) return

    if (remote && (!changed || r.data === null || same(remote.data, r.data))) {
      if (known && !r.dirty && r.sha === remote.sha) return
      if (!same(r.data, remote.data)) snapshot(r, r.data)
      commit(id, { ...r, ...remote, owner: username, dirty: false })
      return
    }
    if (remote && (!known || remote.sha !== r.sha)) {
      commit(id, { ...r, owner: username, conflict: remote })
      return
    }

    // A missing path (including a deleted backup) never erases local progress.
    // Recreate it without a SHA: GitHub rejects this if another device creates
    // the file in the meantime. Existing paths require the exact base SHA.
    const sent = r.data
    const response = await api(sessionId, path, {
      message: 'Save ' + id, content: encode(id, sent), sha: remote?.sha,
    })
    let sha = response?.content?.sha
    if (!response) {
      const latest = await download()
      r = load(id)
      if (session !== sessionId || r.conflict) return
      if (!latest || latest.sha === remote?.sha) throw new SaveError('GitHub rejected the write. Check repository rules and retry.')
      if (!same(latest.data, sent) && !same(latest.data, r.data)) {
        commit(id, { ...r, owner: username, conflict: latest })
        return
      }
      sha = latest.sha
      if (same(latest.data, r.data)) {
        commit(id, { ...r, owner: username, sha, dirty: false })
        return
      }
    }
    if (!validSha(sha)) throw new SaveError('Missing GitHub revision. Retry to verify the upload.')
    r = load(id)
    if (session !== sessionId || r.conflict) return
    commit(id, { ...r, owner: username, sha, dirty: !same(r.data, sent) })
  }

  async function batch(sessionId) {
    const repo = await api(sessionId, '')
    if (repo?.private !== true || repo.full_name?.toLowerCase() !== username + '/' + REPO) {
      throw new SaveError('Sync requires your private my-app-saves repository.')
    }
    // GitHub Contents writes share the same branch. Never issue them in parallel.
    let issue = ''
    for (const id of apps) {
      if (sessionId !== session || offline()) return
      try { await syncApp(id, sessionId) }
      catch (e) {
        if (session !== sessionId) return
        issue ||= id + ': ' + message(e)
        if (e instanceof ConnectionError || !(e instanceof SaveError)) break
      }
    }
    if (issue) throw new SaveError(issue)
  }

  function sync() {
    if (active) return active
    if (!token || offline()) return Promise.resolve(status())
    const sessionId = session
    const run = () => batch(sessionId)
    // Also serialize across tabs when Web Locks are available.
    active = tail.then(() => host.navigator?.locks
      ? host.navigator.locks.request(PREFIX + 'sync', run) : run()
    ).then(() => {
      if (session === sessionId && !offline()) {
        lastSync = Date.now()
        failures = retryAfter = 0
        error = ''
      }
    }).catch(e => {
      if (session === sessionId) {
        error = message(e)
        retryAfter = Date.now() + INTERVAL * Math.min(15, 2 ** failures++)
      }
    }).finally(() => {
      if (session === sessionId) {
        active = null
        notify()
      }
    }).then(status)
    tail = active
    notify()
    return active
  }

  function autoSync() {
    if (Date.now() >= retryAfter) sync()
  }

  readSettings()
  if (host.document) {
    host.addEventListener('online', () => { notify(); autoSync() })
    host.addEventListener('offline', notify)
    host.addEventListener('storage', event => {
      if (event.key !== null && !event.key.startsWith(PREFIX)) return
      if (event.key === null || event.key === SETTINGS) readSettings()
      notify()
    })
    host.setInterval(autoSync, INTERVAL)
    queueMicrotask(autoSync)
  }

  return {
    status, configure, disconnect, sync, resolve,
    read: id => load(id).data,
    write: (id, data) => edit(id, data, false),
    replace: (id, data) => edit(id, data, true),
    backups: id => load(id).backups,
    restore: (id, index) => edit(id, load(id).backups[index]?.data, true),
    conflict(id) {
      const r = load(id)
      return r.conflict ? { local: r.data, remote: r.conflict.data } : null
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
