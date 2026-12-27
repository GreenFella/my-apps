import test from 'node:test';
import assert from 'node:assert/strict';
import { riddles } from '../apps/riddle-bank.js';
import { current, favorite, forDay, grade, localDay, perDay, practice, streaks, valid } from '../apps/riddle-model.js';

const reload = value => JSON.parse(JSON.stringify(value));
const finish = state => [true, false, true].reduce((next, right) => grade(next, 'today', right), state);

test('each bundled riddle has a distinct question, an answer and two different hints', () => {
  assert.ok(riddles.length >= 600);
  const questions = new Set();
  for (const row of riddles) {
    assert.equal(row.length, 4);
    for (const text of row) {
      assert.equal(typeof text, 'string');
      assert.ok(text.length && text === text.trim());
    }
    assert.equal(new Set(row).size, 4);
    questions.add(row[0].toLowerCase().replace(/[^a-z0-9]/g, ''));
  }
  assert.equal(questions.size, riddles.length);
});

test('a daily challenge survives reload and rolls over by local calendar date', () => {
  const day = localDay(new Date(2026, 2, 8, 0, 1));
  assert.equal(day, localDay(new Date(2026, 2, 8, 23, 59)));
  assert.equal(day + 1, localDay(new Date(2026, 2, 9)));
  assert.equal(localDay(new Date(2026, 10, 2)) - localDay(new Date(2026, 10, 1)), 1);
  const first = forDay(null, day);
  assert.deepEqual(forDay(null, day), first);
  const partial = grade(first, 'today', true);
  partial.today.hints = 2;
  partial.today.revealed = true;
  assert.deepEqual(forDay(reload(partial), day), partial);
  assert.deepEqual(first.today.results, []);
  const tomorrow = forDay(partial, day + 1);
  assert.deepEqual(tomorrow.today.results, []);
  assert.equal(tomorrow.today.hints, 0);
  assert.ok(!tomorrow.today.revealed);
  assert.deepEqual(tomorrow.days, []);
  assert.equal(tomorrow.attempts, 1);
});

test('playing every day exhausts the full bank before repeating the oldest riddle', () => {
  let state = null;
  const played = [];
  for (let day = 23002; played.length <= riddles.length; day++) {
    state = forDay(state, day);
    assert.equal(state.today.ids.length, 3);
    played.push(...state.today.ids);
    state = finish(state);
    assert.ok(valid(state));
    assert.equal(current(state, 'today'), undefined);
    assert.throws(() => grade(state, 'today', true), RangeError);
  }
  assert.equal(new Set(played.slice(0, riddles.length)).size, riddles.length);
  assert.equal(played[riddles.length], played[0]);
});

test('practice reserves today’s challenge and keeps its own place overnight', () => {
  const first = practice(forDay(null, 10));
  const id = current(first, 'practice');
  assert.ok(!first.today.ids.includes(id));
  let state = forDay(reload(first), 11);
  assert.ok(!state.today.ids.includes(id));
  assert.equal(current(practice(state), 'practice'), id);
  for (let i = 0; i < riddles.length - perDay; i++) {
    assert.ok(!state.today.ids.includes(current(state, 'practice')));
    state = grade(state, 'practice', true);
  }
  assert.equal(state.recent.length, riddles.length - perDay);
  assert.equal(current(state, 'practice'), id);
  assert.deepEqual(state.days, []);
  assert.ok(valid(reload(state)));
});

test('misses rotate until answered correctly, independent of favorites and daily grading', () => {
  const start = forDay(null, 42);
  const [first, second] = start.today.ids;
  const starred = favorite(start, first);
  assert.deepEqual(starred.favorites, [first]);
  const both = grade(grade(starred, 'today', false), 'today', false);
  assert.deepEqual(both.missed, [first, second]);
  const again = grade(reload(both), 'retry', false);
  assert.deepEqual(again.missed, [second, first]);
  const fixed = grade(grade(again, 'retry', true), 'retry', true);
  assert.deepEqual(fixed.missed, []);
  assert.deepEqual(fixed.today.results, [false, false]);
  assert.equal(fixed.attempts, 5);
  assert.equal(fixed.correct, 2);
  assert.deepEqual(fixed.favorites, [first]);
  assert.deepEqual(favorite(fixed, first).favorites, []);
  assert.ok(valid(fixed));
});

test('streaks last through the following day and break after a skipped day', () => {
  const first = finish(forDay(null, 5));
  const second = finish(forDay(first, 6));
  assert.deepEqual(streaks(forDay(second, 7)), { current: 2, longest: 2 });
  const later = forDay(second, 8);
  assert.deepEqual(streaks(later), { current: 0, longest: 2 });
  assert.deepEqual(streaks(finish(later)), { current: 1, longest: 2 });
});

test('save validation rejects unsupported schemas, invalid IDs, duplicate cards and malformed results', () => {
  const good = practice(finish(forDay(null, 18)));
  assert.ok(valid(reload(good)));
  for (const value of [null, [], {}, { ...good, version: 2 }]) assert.ok(!valid(value));
  for (const bad of [
    { attempts: -1 }, { correct: 4 }, { correct: 1.5 }, { days: [12, 11] }, { days: [18, 18] },
    { missed: [good.practice.id] }, { recent: [] }, { days: [] },
    { missed: [1, 1] }, { favorites: [riddles.length] }, { recent: [-1] }, { practice: {} },
    { practice: { ...good.practice, id: good.today.ids[0] } }, { today: null },
  ]) assert.ok(!valid({ ...good, ...bad }));
  for (const bad of [
    { ids: [1, 1, 3] }, { ids: [2] }, { day: '12' }, { results: ['true'] }, { hints: 3 },
    { results: [true, true, true, true] }, { revealed: 0 },
  ]) assert.ok(!valid({ ...good, today: { ...good.today, ...bad } }));
});
