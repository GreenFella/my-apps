import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answer, finished, forDay, localDay, practice, questions, skills, streaks, valid,
} from '../apps/gym-model.js';

function complete(state, mode = 'today', choice = 0) {
  return state[mode].ids.reduce((s, id) => answer(s, mode, id, choice), state);
}

test('the complete bank has stable keys, readable explanations and distinct options', () => {
  assert.equal(questions.size, 450);
  for (const { key, bank } of skills) {
    assert.equal(bank.length, 90);
    assert.equal(new Set(bank.map(q => q.prompt)).size, 90);
    for (const [i, q] of bank.entries()) {
      assert.equal(q.id, key + '-' + String(i + 1).padStart(3, '0'));
      assert.equal(q.level, 1 + Math.floor(i / 30));
      assert.ok([3, 4].includes(q.choices.length));
      assert.equal(new Set(q.choices).size, q.choices.length);
      assert.ok(q.why.length > 35);
      for (const text of [q.prompt, q.why]) {
        for (const block of text.split('\n\n')) {
          assert.ok(block.trim(), q.id);
          if (block.includes('•')) {
            for (const line of block.split('\n')) assert.match(line, /^• \S/, q.id);
          }
        }
      }
      for (const field of [q.title, q.prompt, q.ask, q.why, ...q.choices]) {
        assert.equal(typeof field, 'string');
        assert.ok(field.trim());
        assert.doesNotMatch(field, /undefined|NaN|\[object Object\]/);
      }
    }
  }
});

test('90 local days cover every puzzle once, with five skills and three levels each day', () => {
  const today = localDay(new Date(2026, 2, 8, 23, 59));
  assert.equal(today + 1, localDay(new Date(2026, 2, 9)));
  let state = forDay(null, today);
  for (let day = today; day < today + 90; day++) {
    state = forDay(state, day);
    assert.deepEqual(state.today.ids, forDay(null, day).today.ids);
    assert.equal(new Set(state.today.ids.map(id => questions.get(id).skill)).size, 5);
    assert.equal(new Set(state.today.ids.map(id => questions.get(id).level)).size, 3);
    assert.ok(valid(state));
    state = complete(state);
    assert.ok(valid(state));
  }
  assert.equal(state.recent.length, 450);
  assert.deepEqual(streaks(state), { current: 90, best: 90 });
  assert.deepEqual(forDay(null, today + 90).today.ids, forDay(null, today).today.ids);
  assert.deepEqual(streaks(forDay(state, today + 91)), { current: 0, best: 90 });
});

test('answer any challenge first, resume after reload and count each workout once', () => {
  let state = forDay(null, 55);
  const ids = state.today.ids;
  state = answer(state, 'today', ids[3], 1);
  assert.deepEqual(state.today.answers, [null, null, null, 1, null]);
  assert.throws(() => answer(state, 'today', ids[3], 0));
  assert.throws(() => answer(state, 'today', ids[0], 4));
  assert.deepEqual(forDay(JSON.parse(JSON.stringify(state)), 55), state);
  assert.deepEqual(state.days, []);
  for (const i of [2, 4, 0, 1]) state = answer(state, 'today', ids[i], 0);
  assert.ok(finished(state.today));
  assert.deepEqual(state.days, [55]);
  assert.deepEqual(streaks(forDay(state, 56)), { current: 1, best: 1 });
  state = complete(forDay(state, 56), 'today', 1);
  assert.deepEqual(streaks(state), { current: 2, best: 2 });
  assert.equal(state.missed.length, 6);
});

test('practice respects scope and level, excludes today and drains unseen questions first', () => {
  for (const key of ['mixed', ...skills.map(s => s.key)]) {
    for (const level of [0, 1, 2, 3]) {
      let state = forDay(null, 20);
      for (let set = 0; set < 8; set++) {
        state = practice(state, key, level);
        assert.ok(valid(state));
        const ids = state.practice.ids;
        for (const id of ids) {
          assert.ok(!state.today.ids.includes(id));
          assert.ok(key === 'mixed' || questions.get(id).skill === key);
          assert.ok(!level || questions.get(id).level === level);
          if (set < 5) assert.ok(!state.recent.includes(id));
        }
        state = complete(state, 'practice');
        assert.ok(valid(state));
        assert.deepEqual(state.days, []);
        assert.equal(forDay(state, 21).practice, state.practice);
      }
    }
  }
});

test('misses go to the back and retries leave the original scores untouched', () => {
  let state = complete(practice(forDay(null, 42), 'mixed', 0), 'practice', 2);
  const [a, ...rest] = state.missed;
  const scores = structuredClone(state.scores);
  state = answer(state, 'review', a, 1);
  assert.deepEqual(state.missed, [...rest, a]);
  for (const id of state.missed) state = answer(state, 'review', id, 0);
  assert.deepEqual(state.missed, []);
  assert.deepEqual(state.scores, scores);
  assert.deepEqual(state.practice.answers, [2, 2, 2, 2, 2]);
  assert.throws(() => answer(state, 'review', a, 0));
  assert.ok(valid(state));
});

test('reject malformed saves without losing valid progress', () => {
  const s = practice(complete(forDay(null, 5)), 'logic', 1);
  assert.ok(valid(JSON.parse(JSON.stringify(s))));
  for (const bad of [null, {}, { ...s, version: 2 }, { ...s, today: {} }, { ...s, practice: undefined },
    { ...s, days: [5, 5] }, { ...s, days: [] }, { ...s, scores: null }, { ...s, recent: [] },
    { ...s, missed: ['<script>'] }, { ...s, missed: s.practice.ids },
    { ...s, practice: { ...s.practice, skill: 'constructor' } }, { ...s, practice: { ...s.practice, level: 4 } },
    { ...s, today: { ...s.today, ids: Array(5).fill('logic-001') } },
    { ...s, today: { ...s.today, answers: [0, 0, 0, 0, -1] } },
    { ...s, scores: { ...s.scores, logic: { right: 2, total: 1 } } }]) {
    assert.equal(valid(bad), false);
  }
});
