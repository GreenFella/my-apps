import test from 'node:test'
import assert from 'node:assert/strict'
import { detective, logic } from '../apps/gym-deductions.js'

test('each deduction bank has 90 stable IDs, original prompts and 30 cards per level', () => {
  const prompts = new Set()
  const titles = new Set()
  for (const [name, cards] of Object.entries({ detective, logic })) {
    assert.equal(cards.length, 90)
    cards.forEach(({ id, level, title, prompt, ask, choices, why }, index) => {
      assert.equal(id, name + '-' + String(index + 1).padStart(3, '0'))
      assert.equal(level, 1 + Math.floor(index / 30))
      assert.ok(!prompts.has(prompt) && !titles.has(title), id)
      prompts.add(prompt)
      titles.add(title)
      assert.ok(ask.endsWith('?'), id)
      assert.ok([3, 4].includes(choices.length), id)
      assert.equal(new Set(choices).size, choices.length)
      assert.ok(why.length > 35, id)
      for (const value of [title, prompt, ask, ...choices, why]) {
        assert.equal(typeof value, 'string')
        assert.ok(value.trim(), id)
        assert.doesNotMatch(value, /undefined|NaN|\[object Object\]/)
      }
    })
  }
})

// Work from the displayed clues rather than reusing the bank's generators.
const family = digit => detective.filter(q => q.id.endsWith(String(digit)))

test('the recorded departure and return times allow exactly one suspect', () => {
  function minutes(time) {
    const [hours, mins] = time.split(':').map(Number)
    return hours * 60 + mins
  }
  for (const { prompt, choices, level } of family(1)) {
    const walk = Number(prompt.match(/takes at least (\d+) minutes/)[1])
    const log = [...prompt.matchAll(/• (\w+) (?:left|returned) at (\d+:\d+)/g)]
    assert.equal(log.length, 4)
    const when = minutes(prompt.match(/\d+:\d+/)[0])
    const fast = Number(prompt.match(/(\d+) minutes fast/)?.[1] ?? 0)
    const job = Number(prompt.match(/needed at least (\d+) minutes/)?.[1] ?? 0)
    const possible = log.filter(([, , time]) => level === 1
      ? minutes(time) + walk <= when
      : minutes(time) - fast - when >= 2 * walk + job)
    assert.deepEqual(possible.map(([, name]) => name), choices.slice(0, 1))
  }
})

test('every forged calendar entry is wrong and the corrected weekday follows the real calendar', () => {
  for (const { prompt, choices } of family(3)) {
    const [, target, fake] = prompt.match(/says (\w+ \d+) fell on a (\w+)/)
    const [, source, weekday] = prompt.match(/confirms that (\w+ \d+) was a (\w+)/)
    const day = (date, year) => new Date(date + ', ' + year).toLocaleDateString('en-US', { weekday: 'long' })
    let year = 2020
    while (year < 2040 && day(source, year) !== weekday) year++
    assert.ok(year < 2040)
    assert.equal(day(target, year), choices[0])
    assert.notEqual(fake, choices[0])
  }
})

test('following all courier swaps recovers the named start or finish', () => {
  for (const { prompt, choices } of family(5)) {
    const pouches = Object.fromEntries(choices.map(name => [name, name]))
    const swaps = [...prompt.matchAll(/(\w+) and (\w+) swap pouches/g)]
    assert.ok(swaps.length >= 2)
    for (const [, a, b] of swaps) {
      ;[pouches[a], pouches[b]] = [pouches[b], pouches[a]]
    }
    const [, direction, person] = prompt.match(/(Before the first|After the last) swap, (\w+) has/)
    if (direction.startsWith('Before')) assert.equal(pouches[choices[0]], person)
    else assert.equal(pouches[person], choices[0])
  }
})

test('exactly one shipment matches the reading after packaging and calibration', () => {
  for (const { prompt, choices } of family(6)) {
    const quantity = Number(prompt.match(/shipment of (\d+)/)[1])
    const [, real, fake] = prompt.match(/weighs (\d+) grams and a fake weighs (\d+) grams/).map(Number)
    const box = Number(prompt.match(/empty box weighs (\d+) grams/)?.[1] ?? 0)
    const bias = Number(prompt.match(/reads (\d+) grams too high/)?.[1] ?? 0)
    const display = Number(prompt.match(/scale shows (\d+) grams/)[1])
    const possible = []
    for (let n = 0; n <= quantity; n++) {
      if (n * fake + (quantity - n) * real + box + bias === display) possible.push(String(n))
    }
    assert.deepEqual(possible, choices.slice(0, 1))
  }
})

test('each security report identifies exactly one person, including exceptions', () => {
  for (const { prompt, choices } of family(7)) {
    const clues = prompt.split('\n').filter(line => line.startsWith('• '))
    assert.ok(clues.length >= 2)
    const matches = choices.filter(name => clues.every(line =>
      line.startsWith('• Everyone except') ? !line.includes(name) : line.includes(name)))
    assert.deepEqual(matches, choices.slice(0, 1))
  }
})

test('all serial numbers on the roll are accounted for', () => {
  for (const { prompt, choices } of family(8)) {
    const [, first, last] = prompt.match(/numbered from (\d+) to (\d+)/).map(Number)
    const [, lo, hi] = prompt.match(/numbered (\d+) through (\d+)/)?.map(Number) ?? []
    const damaged = Number(prompt.match(/A further (\d+)/)?.[1] ?? 0)
    const left = Number(prompt.match(/only (\d+) [a-z ]+ remained/)[1])
    let usable = 0
    for (let i = first; i <= last; i++) if (!(i >= lo && i <= hi)) usable++
    assert.equal(usable - damaged - left, Number(choices[0]))
  }
})

test('route timings including checkpoint delays leave just one possible escape', () => {
  const cases = family(9).filter(q => q.level > 1)
  assert.equal(cases.length, 6)
  for (const { prompt, choices } of cases) {
    const time = Number(prompt.match(/exactly (\d+) minutes/)[1])
    const search = prompt.match(/using the (\w+) route must also stop for a (\d+)-minute search/)
    const routes = [...prompt.matchAll(/The (\w+) route takes (\d+) minutes to reach the checkpoint and (\d+) more/g)]
    assert.equal(routes.length, 3)
    const matching = routes.filter(([, name, a, b]) =>
      Number(a) + Number(b) + (search?.[1] === name ? Number(search[2]) : 0) === time)
    assert.deepEqual(matching.map(route => route[1]), choices.slice(0, 1))
  }
})

test('the room number is the unique three-digit solution, even outside the choices', () => {
  for (const { prompt, choices } of family(0)) {
    const lines = prompt.match(/The (?:first digit is|three digits add up to|last digit is|last two digits add up to) \d+/g)
    assert.equal(lines.length, 2)
    const numbers = lines.map(line => Number(line.split(' ').at(-1)))
    const valid = []
    for (let n = 100; n < 1000; n++) {
      const [a, b, c] = String(n).split('').map(Number)
      if (b !== a - 2) continue
      if ((lines[0].includes('first digit') ? a : a + b + c) !== numbers[0]) continue
      if ((lines[1].includes('last digit') ? c : b + c) !== numbers[1]) continue
      valid.push(String(n))
    }
    assert.deepEqual(valid, choices.slice(0, 1))
  }
})

test('grid route choices match an exhaustive walk with the stated restriction', () => {
  const cases = logic.filter(card => card.ask.startsWith('How many different routes'))
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const [, east, north] = prompt.match(/(\d+) moves east and (one|two) moves? north/)
    const blocked = prompt.includes('cannot both go east')
    function count(path, e, n) {
      if (blocked && path.startsWith('EE')) return 0
      if (e === 0 && n === 0) return 1
      return (e ? count(path + 'E', e-1, n) : 0) + (n ? count(path + 'N', e, n-1) : 0)
    }
    assert.equal(Number(choices[0]), count('', Number(east), north === 'one' ? 1 : 2))
  }
})

test('the stated draw guarantee is tight for every possible mix of colors', () => {
  const cases = logic.filter(card => card.ask.includes('the minimum number'))
  assert.equal(cases.length, 9)
  for (const { prompt, ask, choices } of cases) {
    const colors = Number(prompt.match(/(\d+) different colors/)[1])
    const perColor = Number(prompt.match(/(\d+) \w+ of each color/)[1])
    const threshold = Number(prompt.match(/two groups of (\d+)/)?.[1] ?? 2)
    const needed = Number(choices[0])
    let worst = 0
    function visit(draws) {
      if (draws.length < colors) {
        for (let i = 0; i <= perColor; i++) visit([...draws, i])
        return
      }
      const success = ask.includes('two red') ? draws[0] >= 2 :
        draws.filter(n => n >= threshold).length >= (ask.includes('both groups') ? 2 : 1)
      if (!success) worst = Math.max(worst, draws.reduce((sum, n) => sum + n))
    }
    visit([])
    assert.equal(worst + 1, needed)
  }
})

test('the next shared event is the first time all the printed intervals coincide', () => {
  const cases = logic.filter(card => /every \d+ (minutes|seconds)/.test(card.prompt))
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const periods = Array.from(prompt.matchAll(/every (\d+) (minutes|seconds)/g), m => Number(m[1]))
    assert.equal(periods.length, prompt.includes('three') ? 3 : 2)
    const start = prompt.match(/At (\d+):(\d+)/)
    const elapsed = start
      ? Number(choices[0].split(':')[0]) * 60 + Number(choices[0].split(':')[1]) - Number(start[1]) * 60 - Number(start[2])
      : Number(choices[0].split(' ')[0])
    assert.ok(elapsed > 0 && elapsed < 1000)
    for (let t = 1; t <= elapsed; t++) {
      assert.equal(periods.every(p => t % p === 0), t === elapsed)
    }
  }
})

test('each turn sequence has just one valid direction, whether solving forward or backward', () => {
  const compass = ['north', 'east', 'south', 'west']
  const cases = logic.filter(card => card.prompt.includes('turns in the order'))
  assert.equal(cases.length, 9)
  for (const { prompt, choices } of cases) {
    const [, when, direction] = prompt.match(/(starts|finishes) facing (\w+)/)
    const moves = Array.from(prompt.matchAll(/It makes (.*?)\./g), m => m[1])
    assert.ok(moves.length >= 2)
    const valid = []
    for (const option of compass) {
      let position = compass.indexOf(when === 'starts' ? direction : option)
      for (const move of moves) {
        const step = { 'half a turn': 2, 'a quarter turn clockwise': 1, 'a quarter turn counterclockwise': 3 }[move]
        position = (position + step) % 4
      }
      if (compass[position] === (when === 'starts' ? option : direction)) valid.push(option)
    }
    assert.deepEqual(valid, choices.slice(0, 1))
  }
})
