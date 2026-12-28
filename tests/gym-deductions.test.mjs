import test from 'node:test'
import assert from 'node:assert/strict'
import { detective, logic } from '../apps/gym-deductions.js'

test('each deduction bank has 90 stable IDs, concise original prompts and 30 cards per level', () => {
  const prompts = new Set()
  const titles = new Set()
  for (const [name, cards] of Object.entries({ detective, logic })) {
    assert.equal(cards.length, 90)
    cards.forEach(({ id, level, title, prompt, ask, choices, why }, index) => {
      assert.equal(id, name + '-' + String(index + 1).padStart(3, '0'))
      assert.equal(level, 1 + Math.floor(index / 30))
      assert.ok(prompt.length < 280, id)
      assert.ok(!prompts.has(prompt) && !titles.has(title), id)
      prompts.add(prompt)
      titles.add(title)
      assert.ok(ask.endsWith('?'), id)
      assert.ok([3, 4].includes(choices.length), id)
      assert.equal(new Set(choices).size, choices.length)
      assert.ok(choices.every(choice => choice.length < 60), id)
      assert.ok(why.length > 35, id)
      for (const value of [title, prompt, ask, ...choices, why]) {
        assert.equal(typeof value, 'string')
        assert.ok(value.trim(), id)
        assert.doesNotMatch(value, /undefined|NaN|\[object Object\]/)
      }
    })
  }
})

// Independently check answers from the printed clues rather than from seeds.
test('every forged calendar entry is wrong and the corrected weekday follows the real calendar', () => {
  const cases = detective.filter(card => card.prompt.startsWith('A forged'))
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const [, target, fake, source, weekday] = prompt.match(/lists (\w+ \d+) as a (\w+)\. A genuine log shows (\w+ \d+) was a (\w+)/)
    const day = (date, year) => new Date(date + ', ' + year).toLocaleDateString('en-US', { weekday: 'long' })
    let year = 2020
    while (year < 2040 && day(source, year) !== weekday) year++
    assert.ok(year < 2040)
    assert.equal(day(target, year), choices[0])
    assert.notEqual(fake, choices[0])
  }
})

test('the numbered door is the unique three-digit solution, even outside the choices', () => {
  const cases = detective.filter(card => card.ask === 'Which door hides the bag?')
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const lines = prompt.match(/It begins with \d+|Its digits add up to \d+|It ends in \d+|Its last two digits total \d+/g)
    assert.equal(lines.length, 2)
    const numbers = lines.map(line => Number(line.split(' ').at(-1)))
    const valid = []
    for (let n = 100; n < 1000; n++) {
      const [a,b,c] = String(n).split('').map(Number)
      if (b !== a - 2) continue
      if ((lines[0].includes('begins') ? a : a+b+c) !== numbers[0]) continue
      if ((lines[1].includes('ends') ? c : b+c) !== numbers[1]) continue
      valid.push(String(n))
    }
    assert.deepEqual(valid, choices.slice(0, 1))
  }
})

test('exactly one loaded shipment matches the display after packaging and calibration', () => {
  const cases = detective.filter(card => card.ask === 'How many fakes are there?')
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const [, quantity, real, fake] = prompt.match(/^(\d+).*?weigh (\d+) g.*?weighs (\d+) g/).map(Number)
    const box = Number(prompt.match(/a (\d+) g box/)?.[1] ?? 0)
    const bias = Number(prompt.match(/reads (\d+) g too high/)?.[1] ?? 0)
    const display = Number(prompt.match(/display reads (\d+) g/)[1])
    const possible = []
    for (let n = 1; n <= quantity; n++) {
      if (n * fake + (quantity - n) * real + box + bias === display) possible.push(String(n))
    }
    assert.deepEqual(possible, choices.slice(0, 1))
  }
})

test('grid route choices match an exhaustive walk with the stated restriction', () => {
  const cases = logic.filter(card => card.ask.startsWith('How many different routes'))
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const east = Number(prompt.match(/(\d+) moves east/)[1])
    const north = prompt.includes('one move north') ? 1 : 2
    const blocked = prompt.includes('cannot both')
    function count(path, e, n) {
      if (blocked && path.startsWith('EE')) return 0
      if (e === 0 && n === 0) return 1
      return (e ? count(path + 'E', e-1, n) : 0) + (n ? count(path + 'N', e, n-1) : 0)
    }
    assert.equal(Number(choices[0]), count('', east, north))
  }
})

test('the stated draw guarantee is tight for every possible bag composition', () => {
  const cases = logic.filter(card => card.prompt.startsWith('A bag has'))
  assert.equal(cases.length, 9)
  for (const { prompt, ask, choices } of cases) {
    const [perColor, colors] = prompt.match(/\d+/g).map(Number)
    const threshold = Number(ask.match(/at least (\d+)/)?.[1] ?? 2)
    const needed = Number(choices[0])
    let worst = 0
    function visit(draws) {
      if (draws.length < colors) {
        for (let i = 0; i <= perColor; i++) visit([...draws, i])
        return
      }
      const success = ask.includes('reds') ? draws[0] >= 2 :
        draws.filter(n => n >= threshold).length >= (ask.includes('distinct') ? 2 : 1)
      if (!success) worst = Math.max(worst, draws.reduce((sum, n) => sum + n))
    }
    visit([])
    assert.equal(worst + 1, needed)
  }
})

test('route timings including checkpoint delays leave just one possible escape', () => {
  const cases = detective.filter(card => card.ask === 'Which route fits?')
  assert.equal(cases.length, 6)
  for (const { prompt, choices } of cases) {
    const time = Number(prompt.match(/exactly (\d+) minutes/)[1])
    const search = prompt.match(/mandatory (\d+)-minute search at (\w+)/)
    const routes = [...prompt.matchAll(/(\w+) (\d+) \+ (\d+)/g)]
    assert.equal(routes.length, 3)
    const matching = routes.filter(([, name, a, b]) =>
      Number(a) + Number(b) + (search?.[2] === name ? Number(search[1]) : 0) === time)
    assert.deepEqual(matching.map(route => route[1]), choices.slice(0, 1))
  }
})

test('following all courier swaps recovers the named start or finish', () => {
  const cases = detective.filter(card => card.prompt.startsWith('Each courier'))
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const pouches = Object.fromEntries(choices.map(name => [name, name]))
    for (const [, a, b] of prompt.matchAll(/(\w+) ↔ (\w+)/g)) {
      ;[pouches[a], pouches[b]] = [pouches[b], pouches[a]]
    }
    const [, person, direction] = prompt.match(/(\w+) (starts|ends) with/)
    if (direction === 'starts') assert.equal(pouches[choices[0]], person)
    else assert.equal(pouches[person], choices[0])
  }
})
