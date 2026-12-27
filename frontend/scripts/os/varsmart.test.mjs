// node --test frontend/scripts/os/varsmart.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adviseDay, adviseNow, adviseWeek, conditionOf, MAX_AGE, MIN_AGE } from '../../src/features/os/programs/varsmart/advice.js'
import { PLACES, placeById, searchPlaces } from '../../src/features/os/programs/varsmart/places.js'
import { DAY_MS, sunTimes } from '../../src/features/os/programs/varsmart/sun.js'
import { allWarnings, warningsNear } from '../../src/features/os/programs/varsmart/warnings.js'
import { forecast, norwayDay } from '../../src/features/os/programs/varsmart/weather.js'

const DATES = ['2026-12-21T00:30Z', '2027-01-04T12:00Z', '2027-03-28T00:30Z', '2027-04-05T08:00Z', '2027-06-21T23:30Z', '2027-07-10T13:00Z', '2027-10-31T00:30Z', '2027-11-15T17:00Z'].map((d) => Date.parse(d))
const day = (date) => Date.parse(`${date}T12:00Z`) / DAY_MS - 0.5
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length
const yearOf = (id, month) => mean(Array.from({ length: 8 }, (_, y) => forecast(placeById(id), Date.UTC(2027 + y, month, 12)).week).flat().map((d) => (d.high + d.low) / 2))

test('the same place and time always give the same weather, and places differ', () => {
  for (const ms of DATES) {
    assert.deepEqual(forecast(placeById('oslo'), ms), forecast(placeById('oslo'), ms))
    assert.equal(new Set(PLACES.map((p) => JSON.stringify(forecast(p, ms).next24))).size, PLACES.length)
  }
})

test('the numbers agree with each other everywhere', () => {
  for (const ms of DATES) {
    for (const place of PLACES) {
      const f = forecast(place, ms)
      assert.equal(f.week.length, 7)
      assert.equal(f.next24.length, 24)
      assert.equal(f.today.day, norwayDay(ms))
      const series = new Map(f.week.flatMap((d) => d.hours).map((h) => [h.hour, h]))
      for (const h of f.next24) {
        assert.deepEqual(h, series.get(h.hour), 'the 24 hours and the week are one series')
        assert.ok(h.temp > -50 && h.temp < 36 && h.wind >= 0 && h.wind < 40 && h.rain >= 0 && h.rain < 25)
        if (h.rain) {
          assert.ok(h.cloud >= 68, 'rain comes from clouds')
          assert.match(h.symbol, h.thunder ? /thunder/ : new RegExp(h.kind))
          assert.equal(h.kind, h.temp <= 0.3 ? 'snow' : h.temp <= 1.8 ? 'sleet' : 'rain')
        } else assert.doesNotMatch(h.symbol, /rain|snow|sleet/)
      }
      for (const d of f.week) {
        assert.ok([23, 24, 25].includes(d.hours.length))
        assert.equal(d.high, Math.max(...d.hours.map((h) => h.temp)))
        assert.equal(d.low, Math.min(...d.hours.map((h) => h.temp)))
        assert.ok(Math.abs(d.rain - d.hours.reduce((s, h) => s + h.rain, 0)) < 0.05)
      }
    }
  }
})

test('the climate follows season, latitude and coast', () => {
  for (const id of ['oslo', 'bergen', 'tromso', 'karasjok']) assert.ok(yearOf(id, 6) > yearOf(id, 0) + 8, id)
  assert.ok(yearOf('oslo', 6) > yearOf('tromso', 6) + 2)
  assert.ok(yearOf('bergen', 0) > yearOf('karasjok', 0) + 8)
})

test('the sun keeps to the calendar', () => {
  const tromso = placeById('tromso')
  assert.equal(sunTimes(tromso, day('2026-12-21')).kind, 'polar')
  assert.equal(sunTimes(tromso, day('2027-06-21')).kind, 'midnight')
  const winter = sunTimes(placeById('oslo'), day('2026-12-21'))
  assert.ok(winter.hours > 5.7 && winter.hours < 6.2, `${winter.hours}`)
  // Oslo at midwinter: up about 09:18, down about 15:12.
  assert.ok(Math.abs(winter.rise - 9.3) < 0.2 && Math.abs(winter.set - 15.2) < 0.2)
  const summer = sunTimes(placeById('oslo'), day('2027-06-21'))
  assert.ok(Math.abs(summer.rise - 3.9) < 0.2 && Math.abs(summer.set - 22.73) < 0.2)
})

test('warnings come from the forecast, worst first, and there is usually something', () => {
  const rank = ['red', 'orange', 'yellow']
  let quiet = 0
  for (let d = 0; d < 365; d += 5) {
    const all = allWarnings(Date.UTC(2027, 0, 1 + d, 12))
    if (!all.length) quiet++
    assert.deepEqual(all.map((w) => w.level), all.map((w) => w.level).sort((a, b) => rank.indexOf(a) - rank.indexOf(b)))
    for (const w of all) assert.ok(w.from < w.to && w.title && w.text && w.advice)
    assert.ok(warningsNear(placeById('oslo'), all).every((w) => w.km <= 120))
  }
  assert.ok(quiet < 20, `${quiet} quiet days of 73`)
})

test('search finds places with or without Norwegian letters', () => {
  assert.equal(searchPlaces('tromso')[0].id, 'tromso')
  assert.equal(searchPlaces('  Å')[0].id, 'alesund')
  assert.equal(searchPlaces('').length, PLACES.length)
  assert.deepEqual(searchPlaces('atlantis'), [])
})

const HOBBIES = ['skiing', 'football', 'jogging', 'cycling', 'fishing', 'gaming', 'underwater basket weaving', 'Dog walks']
const AGES = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i)
const complete = (text) => {
  assert.ok(text.length > 30, text)
  assert.doesNotMatch(text, /undefined|null|NaN|\{|\}| {2}|-0\b(?!\.)/)
}
const hour = (patch) => ({ hour: 500_000, clock: 12, temp: 8, wind: 3, rain: 0, kind: 'rain', thunder: false, fog: false, ...patch })
const WEATHERS = {
  storm: hour({ wind: 22 }), thunder: hour({ thunder: true, rain: 3, temp: 16 }), heavyrain: hour({ rain: 5 }), rain: hour({ rain: 1 }),
  snow: hour({ rain: 1, kind: 'snow', temp: -2 }), freezing: hour({ temp: -20 }), cold: hour({ temp: 0 }), cool: hour({}),
  mild: hour({ temp: 14 }), warm: hour({ temp: 21 }), hot: hour({ temp: 28 }),
}

test('there is advice for every weather, age and hobby, never twice the same in a row', () => {
  const ice = { type: 'ice', level: 'yellow', title: 'Icy roads', from: 0 }
  const cases = [...Object.entries(WEATHERS).map(([name, now]) => [name, now, []]), ['ice', hour({ temp: -1 }), [ice]]]
  for (const [name, now, warnings] of cases) {
    assert.equal(conditionOf(now, warnings), name)
    for (const kind of ['normal', 'polar', 'midnight']) {
      for (const age of AGES) {
        for (const hobbies of [[], ...HOBBIES.map((h) => [h]), HOBBIES]) {
          const input = { place: placeById('oslo'), forecast: { now, sun: { kind } }, warnings, age, hobbies }
          let last = ''
          for (let turn = 0; turn < 8; turn++) {
            const text = adviseNow({ ...input, turn })
            complete(text)
            assert.notEqual(text, last)
            last = text
          }
        }
      }
    }
  }
})

test('the day and week summaries are whole sentences that change when asked again', () => {
  for (const ms of DATES) {
    const warnings = allWarnings(ms)
    for (const place of PLACES) {
      const input = { place, forecast: forecast(place, ms), warnings: warningsNear(place, warnings), dayName: (i) => (i ? `day ${i}` : 'today') }
      for (const [i, hobbies] of [[], ...HOBBIES.map((h) => [h])].entries()) {
        const age = AGES[i % AGES.length]
        for (const advise of [adviseNow, adviseDay, adviseWeek]) {
          const [a, b] = [0, 1].map((turn) => advise({ ...input, age, hobbies, turn }))
          complete(a)
          complete(b)
          assert.notEqual(a, b)
        }
      }
    }
  }
})

test('in a storm or on ice nobody is sent out', () => {
  const cheerful = /is on!|Off you trot|Lace up|Helmet on|Go on, enjoy|Skiing conditions|Good day for your skis|Nice day for|Fair conditions|Sounds like a day|won’t stop|fresh air|outside for once/
  const ice = { type: 'ice', level: 'yellow', title: 'Icy roads', from: 0 }
  for (const [now, warnings, hobbies] of [[WEATHERS.storm, [], HOBBIES], [WEATHERS.thunder, [], HOBBIES], [hour({ temp: -1 }), [ice], ['cycling', 'skiing', 'fishing', 'jogging']]]) {
    for (const hobby of hobbies) {
      for (let turn = 0; turn < 8; turn++) {
        assert.doesNotMatch(adviseNow({ place: placeById('oslo'), forecast: { now, sun: { kind: 'normal' } }, warnings, age: 20, hobbies: [hobby], turn }), cheerful)
      }
    }
  }
})

test('a warning that has not begun is announced, not described as the weather', () => {
  const later = { type: 'wind', level: 'red', title: 'Strong wind', from: WEATHERS.mild.hour + 30 }
  const text = adviseNow({ place: placeById('oslo'), forecast: { now: WEATHERS.mild, sun: { kind: 'normal' } }, warnings: [later], age: 20, hobbies: [], turn: 0 })
  assert.match(text, /tomorrow|couple of days/)
  assert.doesNotMatch(text, /stormy/)
})
