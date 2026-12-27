import test from 'node:test'
import assert from 'node:assert/strict'
import { countries, ratios } from '../apps/countries.js'
import { codes, shuffle, split, section, start, answer, valid } from '../apps/flag-model.js'

const state = (...sections) => ({ version: 1, sections })
const sorted = values => [...values].sort()

test('every quiz code has a country name and flag dimensions', () => {
  assert.equal(codes.length, 197)
  assert.equal(new Set(codes).size, codes.length)
  for (const code of codes) {
    assert.match(code, /^[A-Z]{2}$/)
    assert.ok(countries[code]?.trim(), 'Missing country name for ' + code)
    assert.ok(ratios[code], 'Missing flag ratio for ' + code)
  }
})

test('shuffle returns an independent permutation without editing the input', () => {
  const input = Object.freeze(codes.slice(0, 7))
  const result = shuffle(input)
  assert.notEqual(result, input)
  assert.deepEqual(sorted(result), sorted(input))
})

test('splitting partitions all flags exactly once, keeping the final partial section', () => {
  const original = [...codes]
  for (const size of [20, 1, 197]) {
    const groups = split(size)
    assert.equal(groups.length, Math.ceil(197 / size))
    assert.deepEqual(groups.map(group => group.length),
      groups.map((_, i) => Math.min(size, 197 - i * size)))
    assert.deepEqual(sorted(groups.flat()), sorted(original))
    assert.deepEqual(codes, original)
  }
})

test('invalid section sizes are rejected', () => {
  for (const size of [0, -1, 198, 1.5, NaN, Infinity, '20']) {
    assert.throws(() => split(size), RangeError)
  }
})

test('a missed flag returns after exactly three other cards', () => {
  const flags = codes.slice(0, 6)
  const fresh = section('Practice', flags)
  const playing = start(fresh)
  assert.deepEqual(fresh, { name: 'Practice', flags, round: null, rounds: 0 })
  const before = structuredClone(playing)
  const [first, second, third, fourth, ...rest] = before.round.queue
  assert.deepEqual(sorted(before.round.queue), sorted(flags))
  assert.equal(before.round.misses, 0)
  let next = answer(playing, false)
  assert.deepEqual(playing, before)
  assert.deepEqual(next.round, { queue: [second, third, fourth, first, ...rest], misses: 1 })
  for (let i = 0; i < 3; i++) next = answer(next, true)
  assert.deepEqual(next.round, { queue: [first, ...rest], misses: 1 })
  assert.equal(next.rounds, 0)
  assert.ok(valid(state(next)))
})

test('short queues repeat misses, resume after saving, and finish only on a correct answer', () => {
  const flags = codes.slice(0, 3)
  const playing = start(section('Quick round', flags))
  const [first, second, third] = playing.round.queue
  const miss = answer(playing, false)
  assert.deepEqual(miss.round, { queue: [second, third, first], misses: 1 })
  const saved = JSON.parse(JSON.stringify(state(miss)))
  assert.ok(valid(saved))
  const remaining = answer(answer(saved.sections[0], true), true)
  const retry = answer(remaining, false)
  assert.deepEqual(retry.round, { queue: [first], misses: 2 })
  assert.equal(retry.rounds, 0)
  const finished = answer(retry, true)
  const replay = start(finished)
  assert.deepEqual(finished.round, { queue: [], misses: 2 })
  assert.equal(finished.rounds, 1)
  assert.ok(valid(state(finished)))
  assert.equal(replay.rounds, 1)
  assert.equal(replay.round.misses, 0)
  assert.deepEqual(replay.flags, flags)
  assert.deepEqual(sorted(replay.round.queue), sorted(flags))
  assert.equal(answer(answer(answer(replay, true), true), true).rounds, 2)
})

test('save validation accepts multiple sections and rejects malformed sections and versions', () => {
  const first = section('A', codes.slice(0, 2))
  const second = start(section('B'.repeat(60), codes.slice(2, 6)))
  assert.ok(valid(state(first, second)))
  for (const data of [null, {}, { version: 2, sections: [first] }, { version: 1, sections: {} }, state(null)]) {
    assert.equal(valid(data), false)
  }
  for (const name of ['', '   ', 'a'.repeat(61), 5]) {
    assert.equal(valid(state({ ...first, name })), false)
  }
  for (const flags of [null, 'US', ['ZZ'], ['us'], [codes[0], codes[0]]]) {
    assert.equal(valid(state({ ...first, flags })), false)
  }
  for (const value of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, '1', null]) {
    assert.equal(valid(state({ ...second, rounds: value })), false)
    assert.equal(valid(state({ ...second, round: { ...second.round, misses: value } })), false)
  }
  for (const queue of [null, 'US', ['ZZ'], [codes[0]], [codes[2], codes[2]]]) {
    assert.equal(valid(state({ ...second, round: { ...second.round, queue } })), false)
  }
})

test('all 197 flag symbols are available offline and have the expected aspect ratios', async () => {
  const { readFile } = await import('node:fs/promises')
  const svg = await readFile(new URL('../assets/countries.svg', import.meta.url), 'utf8')
  const symbols = [...svg.matchAll(/<symbol id="([A-Z]{2})"[^>]* viewBox="([^"]+)"/g)]
  assert.deepEqual(sorted(symbols.map(match => match[1])), sorted(codes))
  for (const [, code, viewBox] of symbols) {
    const [, , width, height] = viewBox.split(/\s+/).map(Number)
    assert.ok(Math.abs(width / height - ratios[code]) < 0.00001, code)
  }
})

test('unfinished custom sections can be saved without changing existing sections', () => {
  const saved = state(start(section('First', codes.slice(0, 20))))
  const draft = { index: null, name: '', flags: [] }
  assert.ok(valid({ ...saved, draft }))
  assert.ok(valid({ ...saved, draft: { ...draft, index: 0, flags: codes } }))
  for (const invalid of [{ index: 1 }, { name: 2 }, { flags: ['XX'] }, { flags: ['AU', 'AU'] }]) {
    assert.equal(valid({ ...saved, draft: { ...draft, ...invalid } }), false)
  }
})
