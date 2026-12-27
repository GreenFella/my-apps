import test from 'node:test'
import assert from 'node:assert/strict'
import { countries } from '../apps/countries.js'
import { regions } from '../apps/map-regions.js'
import { valid, start, submit, advance, missed } from '../apps/map-model.js'

const saved = data => JSON.parse(JSON.stringify(data))
const north = regions.find(r => r.id === 'north-america')
const { id, codes } = north

test('each region can be played from start to results with four distinct choices per question', () => {
  for (const { id, codes } of regions) {
    const original = [...codes]
    let state = start(null, id)
    const { order } = state.rounds[id]
    assert.equal(state.mode, 'choice')
    assert.deepEqual([...order].sort(), [...original].sort())
    assert.deepEqual(codes, original)
    for (const [i, correct] of order.entries()) {
      const before = saved(state)
      const round = state.rounds[id]
      assert.ok(valid(state))
      assert.equal(round.revealed, false)
      assert.equal(round.best, null)
      assert.equal(round.answers.length, i)
      assert.equal(new Set(round.choices).size, 4)
      assert.ok(round.choices.every(code => codes.includes(code)))
      assert.ok(round.choices.includes(correct))
      const graded = submit(state, id, correct)
      assert.deepEqual(state, before)
      assert.ok(valid(graded))
      const reveal = graded.rounds[id]
      assert.equal(reveal.revealed, true)
      assert.equal(reveal.answers[i], countries[correct])
      assert.deepEqual(reveal.choices, round.choices)
      assert.equal(reveal.best, i === order.length - 1 ? order.length : null)
      const snapshot = saved(graded)
      state = advance(graded, id)
      assert.deepEqual(graded, snapshot)
    }
    assert.ok(valid(state))
    assert.deepEqual(missed(state.rounds[id]), [])
    assert.deepEqual(state.rounds[id].choices, [])
    assert.equal(state.rounds[id].revealed, false)
    assert.equal(state.rounds[id].best, codes.length)
  }
})

test('draft, typed alias and last reveal survive reload and a change of region', () => {
  const selected = Object.freeze(['US'])
  const state = start(null, id, selected)
  state.mode = 'type'
  state.rounds[id].draft = 'U.S.'
  const other = start(saved(state), 'europe')
  assert.equal(other.mode, 'type')
  assert.deepEqual(other.rounds[id], state.rounds[id])
  assert.ok(valid(other))
  const graded = submit(other, id, 'U.S.A.')
  assert.equal(other.rounds[id].draft, 'U.S.')
  assert.deepEqual(graded.rounds[id].answers, ['U.S.A.'])
  assert.equal(graded.rounds[id].draft, '')
  assert.deepEqual(missed(graded.rounds[id]), [])
  assert.deepEqual(graded.rounds.europe, other.rounds.europe)
  assert.ok(valid(graded))
  const result = advance(saved(graded), id)
  assert.ok(valid(result))
  assert.equal(result.rounds[id].best, null)
  assert.deepEqual(result.rounds[id].choices, [])
  const restart = start(result, id)
  assert.deepEqual(restart.rounds.europe, other.rounds.europe)
  assert.equal(restart.mode, 'type')
  assert.equal(restart.rounds[id].order.length, codes.length)
  assert.deepEqual(restart.rounds[id].answers, [])
})

test('mistakes and skips are graded in order and a one-country replay still has distractors', () => {
  let state = start(null, id)
  const { order, choices } = state.rounds[id]
  const wrong = countries[choices.find(code => code !== order[0])]
  state = submit(state, id, wrong)
  assert.deepEqual(missed(state.rounds[id]), [order[0]])
  state = advance(state, id)
  state = submit(state, id, countries[order[1]])
  state = advance(state, id)
  state = submit(state, id, '')
  assert.deepEqual(state.rounds[id].answers, [wrong, countries[order[1]], ''])
  assert.deepEqual(missed(state.rounds[id]), [order[0], order[2]])
  state = advance(state, id)
  for (const code of order.slice(3)) state = advance(submit(state, id, code), id)
  assert.equal(state.rounds[id].best, codes.length - 2)

  const retry = start(state, id, missed(state.rounds[id]))
  const [first, last] = retry.rounds[id].order
  assert.deepEqual(new Set([first, last]), new Set([order[0], order[2]]))
  const partial = advance(submit(retry, id, first), id)
  const result = advance(submit(partial, id, ''), id)
  const single = start(result, id, missed(result.rounds[id]))
  assert.ok(valid(single))
  assert.deepEqual(single.rounds[id].order, [last])
  assert.equal(single.rounds[id].choices.length, 4)
  assert.ok(single.rounds[id].choices.includes(last))
  assert.equal(submit(single, id, last).rounds[id].best, codes.length - 2)
})

test('zero is a real score, higher scores replace it, and worse rounds preserve the best', () => {
  function play(previous, correct) {
    let state = start(previous, id)
    for (const [i, code] of state.rounds[id].order.entries()) {
      state = advance(submit(state, id, i < correct ? code : ''), id)
    }
    return state
  }
  const zero = play(null, 0)
  assert.equal(zero.rounds[id].best, 0)
  assert.ok(valid(zero))
  const improved = play(zero, 4)
  assert.equal(improved.rounds[id].best, 4)
  assert.equal(play(improved, 2).rounds[id].best, 4)
  const short = start(zero, id, [codes[0]])
  assert.equal(submit(short, id, codes[0]).rounds[id].best, 0)
})

test('unavailable questions, duplicate grading and advancing without a reveal are rejected', () => {
  for (const subset of [[], Array(1), [codes[0], codes[0]], ['ZZ'], ['GB'], 'US', null]) {
    assert.throws(() => start(null, id, subset), RangeError)
  }
  assert.throws(() => start(null, '__proto__'), RangeError)
  const state = start(null, id, ['US'])
  assert.throws(() => submit(state, '__proto__', ''), RangeError)
  assert.throws(() => advance(state, id), RangeError)
  assert.throws(() => submit(state, id, 'GB'), RangeError)
  assert.throws(() => submit(state, id, null), RangeError)
  const reveal = submit(state, id, 'US')
  assert.throws(() => submit(reveal, id, ''), RangeError)
  const result = advance(reveal, id)
  assert.throws(() => submit(result, id, ''), RangeError)
  assert.throws(() => advance(result, id), RangeError)
})

test('validation rejects unsafe or inconsistent saved rounds and allows 80-character input', () => {
  const state = start(null, id, ['US'])
  state.mode = 'type'
  for (const data of [null, {}, { ...state, version: 2 }, { ...state, mode: 'other' },
    ...[null, [], 'x', { unknown: {} }, { [id]: null }].map(rounds => ({ ...state, rounds }))]) {
    assert.equal(valid(data), false)
  }

  const round = state.rounds[id]
  const patched = changes => ({ ...state, rounds: { [id]: { ...round, ...changes } } })
  for (const entry of [
    { order: [] }, { order: ['GB'] }, { order: ['US', 'US'] }, { order: null },
    { answers: [null] }, { answers: 'US' }, { answers: ['USA', 'USA'] },
    { choices: [] }, { choices: null }, { choices: ['US', 'US', 'US', 'US'] },
    { choices: codes.filter(code => code !== 'US').slice(0, 4) },
    { choices: ['US', 'MX', 'CA', 'GB'] }, { revealed: true }, { revealed: 'false' },
    { draft: null }, { draft: 'x'.repeat(81) }, { best: -1 }, { best: 1.5 },
    { best: codes.length + 1 }, { best: '1' }, { best: undefined },
  ]) assert.equal(valid(patched(entry)), false)

  const limit = 'x'.repeat(80)
  assert.ok(valid(patched({ draft: limit })))
  assert.throws(() => submit(state, id, limit + 'x'), RangeError)
  const reveal = submit(state, id, limit)
  assert.ok(valid(reveal))
  assert.deepEqual(missed(reveal.rounds[id]), ['US'])
  assert.equal(valid(patched({ ...reveal.rounds[id], answers: Array(1) })), false)
  assert.equal(valid(patched({ ...reveal.rounds[id], answers: [limit + 'x'] })), false)
  assert.equal(valid(patched({ ...reveal.rounds[id], draft: 'stale' })), false)
  assert.equal(valid(patched({ ...reveal.rounds[id], choices: [] })), false)
  assert.equal(valid(patched({ ...reveal.rounds[id], revealed: false })), false)
})
