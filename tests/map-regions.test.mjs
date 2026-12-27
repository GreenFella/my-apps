import test from 'node:test'
import assert from 'node:assert/strict'
import { countries } from '../apps/countries.js'
import { matches, regions } from '../apps/map-regions.js'

const codes = Object.keys(countries)

test('the seven map sections cover every country exactly once in the expected order', () => {
  assert.deepEqual(regions.map(({ id, name, codes }) => [id, name, codes.length]), [
    ['europe', 'Europe', 45],
    ['north-america', 'North America', 10],
    ['south-america', 'South America', 12],
    ['asia', 'Asia', 49],
    ['africa', 'Africa', 54],
    ['oceania', 'Oceania', 14],
    ['caribbean', 'Caribbean', 13],
  ])
  assert.equal(codes.length, 197)
  assert.deepEqual(regions.flatMap(region => region.codes).sort(), [...codes].sort())
})

test('Central America, the Caribbean and transcontinental countries are placed consistently', () => {
  const members = id => [...regions.find(region => region.id === id).codes].sort()
  assert.deepEqual(members('north-america'), 'BZ CA CR GT HN MX NI PA SV US'.split(' '))
  assert.deepEqual(members('caribbean'), 'AG BB BS CU DM DO GD HT JM KN LC TT VC'.split(' '))
  assert.ok(members('europe').includes('RU'))
  assert.ok(members('africa').includes('EG'))
  for (const code of ['AM', 'AZ', 'CY', 'GE', 'KZ', 'TR', 'TW']) {
    assert.ok(members('asia').includes(code), code)
  }
})

test('every displayed country name matches itself and no other country', () => {
  for (const [code, name] of Object.entries(countries)) {
    assert.deepEqual(codes.filter(candidate => matches(candidate, name)), [code], name)
  }
})

test('short names, aliases and punctuation variants identify exactly one country', () => {
  const examples = {
    AE: ['U.A.E.'], BA: ['Bosnia & Herzegovina'], BS: ['the Bahamas'],
    CD: ['D.R. Congo', 'DRC', 'Congo-Kinshasa'], CG: ['Congo Brazzaville', 'Republic of Congo'],
    CI: ["cote d'ivoire", 'Ivory Coast'], CN: ['PRC'], CV: ['Cape Verde'], CZ: ['Czech Republic'],
    GB: ['U.K.', 'Britain', 'Great Britain'], GM: ['The Gambia'], GW: ['Guinea Bissau'],
    KN: ['St Kitts & Nevis'], KP: ['DPRK'], KR: ['Republic of Korea'], LC: ['st. lucia'],
    MK: ['Macedonia'], MM: ['Burma'], NL: ['The Netherlands'], PG: ['PNG'],
    ST: ['Sao Tome and Principe'], SZ: ['Swaziland'], TL: ['East Timor', 'Timor Leste'],
    TR: ['Turkey', 'TURKIYE', 'Tu\u0308rkiye'], TT: ['Trinidad & Tobago'], TW: ['Republic of China'],
    US: ['USA', 'u.s.', '  The United  States of America  '], VA: ['Holy See'],
    VC: ['St. Vincent & the Grenadines'], VN: ['Viet Nam'],
  }
  for (const [code, guesses] of Object.entries(examples)) {
    for (const guess of guesses) {
      assert.deepEqual(codes.filter(candidate => matches(candidate, guess)), [code], guess)
    }
  }
})

test('ambiguous answers, near misses, invalid codes and malformed inputs are rejected', () => {
  for (const guess of ['Korea', 'Congo', 'England', 'New', 'US1', 'Iran or Iraq', '  ', '!', null, {}, ['USA']]) {
    assert.equal(codes.some(code => matches(code, guess)), false)
  }
  for (const code of ['ZZ', 'toString', '__proto__', null, ['US']]) {
    assert.equal(matches(code, 'USA'), false)
  }
})
