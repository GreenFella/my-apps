import test from 'node:test';
import assert from 'node:assert/strict';
import { probability, statistics } from '../apps/gym-numbers.js';

function number(choice) {
  if (choice.endsWith('%')) return Number(choice.slice(0, -1)) / 100;
  if (choice.includes('/')) {
    const [a, b] = choice.split('/').map(Number);
    return a / b;
  }
  return Number(choice.replace('$', ''));
}

function verify(row, expected) {
  const [answer, ...distractors] = row.choices.map(number);
  assert.ok(Math.abs(answer - expected) < 1e-9, row.id);
  assert.ok(distractors.every(n => Number.isFinite(n) && Math.abs(n - expected) > 1e-9), row.id);
}

for (const [name, cards] of Object.entries({ probability, statistics })) {
  test(name + ' has 30 cards per level with stable IDs and distinct choices', () => {
    assert.equal(cards.length, 90);
    assert.equal(new Set(cards.map(row => row.prompt)).size, 90);
    assert.equal(new Set(cards.map(row => row.title)).size, 90);
    for (const [i, row] of cards.entries()) {
      assert.equal(row.id, name + '-' + String(i + 1).padStart(3, '0'));
      assert.equal(row.level, 1 + Math.floor(i / 30));
      assert.ok(row.ask.includes('?'), row.id);
      assert.ok([3, 4].includes(row.choices.length));
      assert.equal(new Set(row.choices).size, row.choices.length, row.id);
      for (const text of [row.prompt, row.ask, row.why, row.title, ...row.choices]) {
        assert.ok(typeof text === 'string' && text.trim(), row.id);
        assert.doesNotMatch(text, /undefined|NaN|Infinity|\d\.\d{5}/);
      }
      if (name === 'probability' && !row.choices[0].startsWith('Lose')) {
        const values = row.choices.map(number);
        assert.ok(values.every(n => n >= 0 && n <= 1), row.id);
        assert.equal(new Set(values).size, values.length, row.id);
      }
    }
  });
}

test('charts have usable scales and the solution agrees with the plotted data', () => {
  const charts = statistics.filter(row => row.chart);
  assert.ok(charts.length >= 10);
  for (const row of charts) {
    const { base, bars, unit } = row.chart;
    assert.ok(['', '%'].includes(unit));
    assert.ok(Number.isFinite(base) && base >= 0);
    assert.ok(bars.length >= 2 && bars.length <= 4);
    assert.equal(new Set(bars.map(([label]) => label)).size, bars.length);
    const values = bars.map(([label, n]) => {
      assert.ok(label && label.length <= 12);
      assert.ok(Number.isFinite(n) && n > base);
      return n;
    });
    const [a, b, c] = values;
    // Each level contains three sets of ten scenarios in the same order.
    const scenario = (row.level - 1) * 30 + (Number(row.id.slice(-3)) - 1) % 10 + 1;
    switch (scenario) {
      case 1:
        assert.equal(b - base, 2 * (a - base));
        assert.notEqual(b, 2 * a);
        assert.ok(row.choices[0].includes(String(base)));
        break;
      case 2: verify(row, b - a); break;
      case 7: verify(row, (a + b + c) / 3); break;
      case 8:
        assert.equal(a + b + c, 100);
        assert.ok(a > b && a > c && a < 50);
        assert.match(row.choices[0], /fell short/);
        break;
      case 33: verify(row, b / a - 1); break;
      case 37:
        assert.ok(row.choices[0].startsWith('March had ' + Math.abs(c - a) + (c > a ? ' more ' : ' fewer ')));
        break;
      case 68: verify(row, (a - b) * 10); break;
      default: assert.fail('Add a chart check for ' + row.id);
    }
  }
});

// Direct enumeration checks the arithmetic in the question generators
// without relying on their shortcut formulas.
function pairs(n, keep, success) {
  let outcomes = 0;
  let wins = 0;
  for (let a = 1; a <= n; a++) {
    for (let b = 1; b <= n; b++) {
      if (!keep(a, b)) continue;
      outcomes++;
      if (success(a, b)) wins++;
    }
  }
  return wins / outcomes;
}

test('probability answers match enumerated dice rolls, draws and lineup positions', () => {
  const different = (a, b) => a !== b;
  for (let i = 0; i < 3; i++) {
    const at = n => probability[n - 1 + 10 * i];
    const [n, k] = [[10, 4], [8, 5], [9, 3]][i];
    verify(at(31), pairs(n, different, (a, b) => a <= k && b <= k));
    verify(at(34), pairs(6, () => true, (a, b) => a + b === [5, 8, 10][i]));
    verify(at(38), pairs([5, 7, 8][i], different, (a, b) => Math.abs(a - b) === 1));
    const [total, red] = [[10, 4], [8, 3], [12, 5]][i];
    verify(at(62), pairs(total, different, (a, b) => (a <= red) !== (b <= red)));
    verify(at(64), pairs([4, 6, 8][i], (a, b) => a === 1 || b === 1, (a, b) => a === b));
    const [items, stars] = [[6, 2], [8, 3], [10, 4]][i];
    verify(at(68), pairs(items, different, (a, b) => a <= stars || b <= stars));
  }
});

test('three-trial questions agree with exhaustive outcomes', () => {
  for (let i = 0; i < 3; i++) {
    const n = [5, 8, 10][i];
    let matches = 0;
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        for (let c = 0; c < n; c++) if (a === b || b === c || a === c) matches++;
      }
    }
    verify(probability[62 + i * 10], matches / n ** 3);
    for (const [slot, p] of [[67, [0.4, 0.6, 0.3][i]], [69, [0.6, 0.4, 0.7][i]]]) {
      let chance = 0;
      for (let bits = 0; bits < 8; bits++) {
        const wins = (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
        if (slot === 67 ? wins === 2 : wins >= 2) chance += p ** wins * (1 - p) ** (3 - wins);
      }
      verify(probability[slot - 1 + i * 10], chance);
    }
  }
});

test('conditional alerts, pooling and inflation use the correct denominators', () => {
  for (let i = 0; i < 3; i++) {
    verify(probability[60 + 10 * i], [18 / 116, 40 / 78, 70 / 115][i]);
    verify(statistics[30 + 10 * i], [(27 + 35) / 100, (12 + 68) / 100, (30 + 57) / 100][i]);
    verify(statistics[61 + 10 * i], [0.0286, 0.0192, 0.0667][i]);
    const [east, west] = [[18 + 48, 64 + 10], [19 + 56, 68 + 12], [16 + 32, 60 + 7]][i];
    assert.equal(statistics[60 + 10 * i].choices[0], 'West finishes ' + (west - east) + ' more jobs overall');
  }
});

test('box selection gives each box equal prior weight, even with different item counts', () => {
  const boxes = [[6, 9, 1, 4], [8, 10, 3, 5], [5, 6, 2, 8]];
  boxes.forEach(([goldA, countA, goldB, countB], i) => {
    // Draw once from each box and flip a coin to decide which draw to reveal.
    let seenFromA = 0;
    let seenFromB = 0;
    for (let a = 1; a <= countA; a++) {
      for (let b = 1; b <= countB; b++) {
        if (a <= goldA) seenFromA++;
        if (b <= goldB) seenFromB++;
      }
    }
    verify(probability[64 + 10 * i], seenFromA / (seenFromA + seenFromB));
  });
});

test('denominator changes distinguish raw counts, rates and relative changes', () => {
  for (let i = 0; i < 3; i++) {
    const at = n => statistics[n - 1 + 10 * i];
    assert.equal(at(5).choices[0], ['East', 'West', 'They are tied'][i]);
    verify(at(9), [0.4, 0.2, 0.25][i]);
    verify(at(34), [0.5, 0.667, 0.333][i]);
    verify(at(36), [92 / 100, 195 / 200, 460 / 500][i]);
    assert.equal(at(40).choices[0], ['It rises 25%', 'It rises 60%', 'It rises 100%'][i]);
    verify(at(63), [40, 48, 8][i]);
    verify(at(64), [70, 45, 70][i]);
    verify(at(66), [0.62, 0.58, 0.66][i]);
    verify(at(67), [0.23, 0.4, 0.64][i]);
    verify(at(69), [10 / 12, 9 / 12, 12 / 16][i]);
  }
});
