// node --test frontend/scripts/os/varsmart.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adviseDay, adviseNow, adviseWeek } from '../../src/features/os/programs/varsmart/advice.js'
import { hourTime, pictureOf, skyName } from '../../src/features/os/programs/varsmart/format.js'
import { SITUATIONS } from '../../src/features/os/programs/varsmart/lines/situations.js'
import * as serious from '../../src/features/os/programs/varsmart/lines/serious.js'
import * as talk from '../../src/features/os/programs/varsmart/lines/talk.js'
import { forecastFrom, placesFrom, seriesOf, warningsFrom } from '../../src/features/os/programs/varsmart/live.js'
import { changesOf, dangerOf, momentOf, situationOf, wearOf } from '../../src/features/os/programs/varsmart/reading.js'
import { PLACES, isPlace, placeById, searchPlaces } from '../../src/features/os/programs/varsmart/places.js'
import { DAY_MS, clockAt, dayAt, offsetOf, sunTimes } from '../../src/features/os/programs/varsmart/sun.js'
import { allWarnings, kmToArea, warningsNear } from '../../src/features/os/programs/varsmart/warnings.js'
import { forecast } from '../../src/features/os/programs/varsmart/weather.js'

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
      assert.equal(f.today.day, dayAt(place, ms))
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

const HERE = { id: 'x', name: 'Testby', region: '', lat: 59.9, lon: 10.7, tz: 'Europe/Oslo' }
const DATE = (h, day = 28) => new Date(2026, 11, day, h, 30)

test('clocks are right the world over, half hours and summer time included', () => {
  const winter = Date.parse('2027-01-10T12:00Z')
  const summer = Date.parse('2027-07-10T12:00Z')
  for (const [tz, w, s] of [['Europe/Oslo', 1, 2], ['Europe/Berlin', 1, 2], ['Asia/Kolkata', 5.5, 5.5], ['America/New_York', -5, -4], ['Australia/Sydney', 11, 10], ['No/Such', 0, 0]]) {
    assert.deepEqual([offsetOf(tz, winter), offsetOf(tz, summer)], [w, s], tz)
  }
  const delhi = { lat: 28.6, lon: 77.2, tz: 'Asia/Kolkata' }
  assert.equal(hourTime(clockAt(delhi, winter)), '17:30')
  const sun = sunTimes(delhi, dayAt(delhi, winter))
  // Delhi, 10 January: up about 07:15, down about 17:42.
  assert.ok(Math.abs(sun.rise - 7.25) < 0.15 && Math.abs(sun.set - 17.7) < 0.15, `${sun.rise} ${sun.set}`)
})

test('the demo weather is believable far from Norway', () => {
  const at = (lat, month) => mean([0, 1, 2, 3].flatMap((y) => forecast({ ...HERE, id: `y${lat}`, lat, lon: 0, tz: 'UTC' }, Date.UTC(2027 + y, month, 12)).week).map((d) => (d.high + d.low) / 2))
  assert.ok(at(1, 0) > 20 && at(1, 6) < 34 && Math.abs(at(1, 0) - at(1, 6)) < 8, `${at(1, 0)} ${at(1, 6)}`)
  assert.ok(at(-34, 0) > at(-34, 6) + 4, 'January is summer in the south')
})

// --- the real thing

const START = Date.parse('2026-12-27T12:00Z')
const row = (i, span, patch = {}) => ({
  time: new Date(START + i * 3_600_000).toISOString(),
  data: {
    instant: { details: { air_temperature: 4 - i * 0.05, wind_speed: 3, cloud_area_fraction: 90, wind_from_direction: 200, relative_humidity: 80, ...patch.at } },
    [`next_${span}_hours`]: { summary: { symbol_code: patch.symbol ?? 'cloudy' }, details: { precipitation_amount: patch.rain ?? 0 } },
  },
})
const BODY = { properties: { timeseries: [...Array.from({ length: 58 }, (_, i) => row(i, 1, i === 6 ? { symbol: 'lightsleetshowersandthunder', rain: 0.4 } : {})), ...Array.from({ length: 25 }, (_, i) => row(58 + i * 6, 6)), { time: 'x', data: { instant: { details: { air_temperature: 1 } } } }] } }

test('MET’s forecast becomes the same thing as the demo, until it is too old', () => {
  const series = seriesOf(BODY)
  assert.equal(series.length, 83)
  for (const tz of ['Europe/Oslo', 'Asia/Kolkata', 'Pacific/Auckland']) {
    const f = forecastFrom(series, { ...HERE, tz }, START + 40 * 60_000)
    assert.equal(f.next24.length, 24)
    assert.equal(f.week.length, 7)
    assert.equal(f.now.temp, 4)
    assert.equal(f.next24[6].thunder, true)
    assert.equal(f.next24[6].kind, 'sleet')
    assert.ok(f.week.every((d) => Number.isFinite(d.high) && d.high >= d.low && d.symbol && !/_night/.test(d.symbol)))
    assert.deepEqual(Object.keys(f).sort(), Object.keys(forecast(HERE, START)).sort())
  }
  assert.ok(forecastFrom(series, HERE, START + 30 * 3_600_000), 'still good the day after')
  assert.equal(forecastFrom(series, HERE, START + 40 * 3_600_000), null)
  assert.equal(forecastFrom(series, HERE, START - 3_600_000 * 2), null)
})

test('every symbol MET has gets a picture there is, and words', async () => {
  const { readdirSync } = await import('node:fs')
  const files = new Set(readdirSync(new URL('../../src/features/os/programs/varsmart/img/', import.meta.url)).map((f) => f.replace('.webp', '')))
  const skies = ['_day', '_night', '_polartwilight']
  const symbols = [...['clearsky', 'fair', 'partlycloudy'].flatMap((b) => skies.map((s) => b + s)), 'cloudy', 'fog']
  for (const weight of ['', 'light', 'heavy']) for (const kind of ['rain', 'sleet', 'snow']) for (const thunder of ['', 'andthunder']) {
    symbols.push(`${weight}${kind}${thunder}`, ...skies.map((s) => `${weight}${kind}showers${thunder}${s}`))
  }
  // As MET spells them.
  symbols.push('lightssleetshowersandthunder_day', 'lightssnowshowersandthunder_night')
  for (const s of symbols) {
    assert.ok(files.has(pictureOf(s)), `${s} -> ${pictureOf(s)}`)
    assert.match(skyName(s), /^[A-Z][a-z ]+$/)
  }
  assert.equal(skyName('lightssnowshowersandthunder_night'), 'Light snow showers and thunder')
})

test('official warnings are read, and found by where one stands', () => {
  const square = [[[10, 59], [12, 59], [12, 61], [10, 61], [10, 59]], [[10.9, 59.9], [11.1, 59.9], [11.1, 60.1], [10.9, 60.1], [10.9, 59.9]]]
  const feature = (p, geometry = { type: 'Polygon', coordinates: square }) => ({ geometry, when: { interval: ['2026-12-27T10:00:00+00:00', '2026-12-28T10:00:00+00:00'] }, properties: { id: 'a', event: 'ice', eventAwarenessName: 'Ice', area: 'There', riskMatrixColor: 'Yellow', geographicDomain: 'land', description: 'D ', instruction: 'I ', ...p } })
  const all = warningsFrom({ features: [feature({ geographicDomain: 'marine', riskMatrixColor: 'Red' }), feature({}), feature({ riskMatrixColor: 'Orange' }, { type: 'MultiPolygon', coordinates: [square] }), feature({ riskMatrixColor: 'Green' }), feature({}, null)] })
  assert.deepEqual(all.map((w) => [w.level, w.sea]), [['orange', false], ['yellow', false], ['red', true]])
  assert.equal(new Set(all.map((w) => w.id)).size, 3)
  const [w] = all
  assert.equal(kmToArea({ lat: 59.5, lon: 11.5 }, w.rings), 0)
  assert.ok(kmToArea({ lat: 60, lon: 11 }, w.rings) > 3, 'not in the hole')
  assert.ok(Math.abs(kmToArea({ lat: 58.8, lon: 11 }, w.rings) - 22) < 1.5)
  assert.equal(warningsNear({ ...HERE, lat: 65 }, all).length, 0)
  assert.equal(warningsNear(HERE, all)[0].km, 0)
  assert.deepEqual(warningsNear({ ...HERE, abroad: true }, all), [])
})

test('a found place can be shown and kept', () => {
  const [p, q] = placesFrom({ results: [{ id: 1, name: 'Tokyo', latitude: 35.7, longitude: 139.7, elevation: -9999, timezone: 'Asia/Tokyo', country_code: 'JP', country: 'Japan', admin1: 'Tokyo' }, { id: 2, name: 'Voss', latitude: 60.6, longitude: 6.4, elevation: 60, timezone: 'Europe/Oslo', country_code: 'NO', country: 'Norway', admin1: 'Vestland', admin2: 'Voss' }] })
  assert.ok(isPlace(p) && isPlace(q) && PLACES.every(isPlace))
  assert.deepEqual([p.region, p.alt, p.abroad, q.region, q.abroad], ['Japan', 0, true, 'Vestland, Norway', false])
  assert.deepEqual(placesFrom({}), [])
  assert.ok(!isPlace({ ...p, lat: 95 }) && !isPlace(null))
})

// --- Mr. Praktisk

const hour = (patch) => ({ hour: 500_000, clock: 12, temp: 8, wind: 3, rain: 0, kind: 'rain', thunder: false, fog: false, cloud: 80, humidity: 60, sky: 'day', symbol: 'cloudy', ...patch })
/** Every sort of hour there can be, more or less. */
function* everyHour() {
  for (let temp = -36; temp <= 42; temp += 2) for (const wind of [0, 4, 9, 13, 22]) for (const [rain, kind] of [[0, 'rain'], [0.2, 'rain'], [1, 'rain'], [9, 'rain'], [1, 'sleet'], [0.5, 'snow'], [3, 'snow']]) {
    if ((kind === 'snow' && rain && temp > 2) || (kind === 'sleet' && Math.abs(temp) > 4) || (kind === 'rain' && rain && temp < -6)) continue
    for (const cloud of rain ? [95] : [10, 90]) for (const sky of ['day', 'night']) for (const humidity of [50, 90]) for (const fog of rain || wind > 4 ? [false] : [false, true]) {
      yield hour({ temp, wind, rain, kind, cloud, sky, humidity, fog, clock: sky === 'day' ? 13 : 23, uv: sky === 'day' ? 4 : 0 })
    }
  }
}
const complete = (text) => {
  assert.ok(text.length > 30, text)
  assert.doesNotMatch(text, /undefined|null|NaN|\{|\}| {2}|-0\b(?!\.)|\b1 degrees|[^.!?:]$/, text)
}
const all = (o) => (Array.isArray(o) ? o : Object.values(o).flatMap(all))

test('his lines are whole, each its own, and keep to their subject', () => {
  const lines = [SITUATIONS, serious, talk].flatMap((o) => all({ ...o }))
  assert.ok(lines.length > 700, `${lines.length}`)
  for (const l of lines) assert.match(l, /^[A-Z{].*[.!?]$/, l)
  assert.equal(new Set(lines).size, lines.length)
  for (const [key, pool] of Object.entries({ ...SITUATIONS, ...serious.MORE })) {
    assert.ok(pool.length >= 4, key)
    for (const l of pool) {
      assert.doesNotMatch(l, /umbrella|sunscreen|jacket|coat\b|gloves|tomorrow|later|tonight|morning|afternoon|evening|monday|\bmoon\b|winter|summer/i, `${key}: ${l}`)
      if (/night$/.test(key)) assert.doesNotMatch(l, /\bsun(shine|ny)?\b/i, l)
      else assert.doesNotMatch(l, /\bstars?\b/i, l)
      if (!/sun$|showers/.test(key)) assert.doesNotMatch(l, /\bsun(shine|ny)?\b|\bblue\b/i, `${key}: ${l}`)
      if (/sun$|grey$|night$|wind$|muggy|deepcold|^fog/.test(key)) assert.doesNotMatch(l, /\b(rain|snow|sleet|drizzle)\b/i, `${key}: ${l}`)
    }
  }
  for (const pool of [talk.CHANGES, serious.COMING].flatMap(Object.values)) for (const l of pool) assert.equal(l.split('{when}').length, 2, l)
  for (const l of all(talk.REMARKS)) assert.doesNotMatch(l, /\b(rain|snow|sun|sunny|wind|cold|warm|umbrella|coat|jacket)\b/i, l)
})

test('every weather has a name, words for it, and something to wear', () => {
  const kinds = { ...SITUATIONS, ...serious.MORE }
  const seen = new Set()
  for (const h of everyHour()) {
    const kind = situationOf(h)
    seen.add(kind)
    assert.ok(kinds[kind], kind)
    for (const dusk of [false, true]) assert.ok(talk.WEAR[wearOf(h, dusk)], JSON.stringify(h))
    const danger = dangerOf(h)
    if (danger) assert.ok(serious.SERIOUS[danger] && serious.CARE[danger], danger)
  }
  seen.add(situationOf(hour({ rain: 1, symbol: 'rainshowers_day' })))
  assert.deepEqual(Object.keys(kinds).filter((k) => !seen.has(k)), [], 'lines nobody would ever hear')
})

const talkOf = (now, turn, more = {}) => adviseNow({ place: HERE, forecast: { now, next24: Array.from({ length: 24 }, (_, i) => ({ ...now, hour: now.hour + i, ...more.later?.(i) })), sun: { kind: 'normal' } }, warnings: more.warnings ?? [], turn, date: more.date ?? DATE(12) })

test('he never contradicts the weather or himself, whatever it is', () => {
  for (const h of everyHour()) {
    let last = ''
    for (let turn = 0; turn < 24; turn++) {
      const text = talkOf(h, turn)
      complete(text)
      assert.notEqual(text, last)
      last = text
      if (h.sky === 'night' || h.rain) assert.doesNotMatch(text, /sunscreen|sun cream|sunglasses|sunshine/i, `${JSON.stringify(h)} ${text}`)
      if (!h.rain && h.temp < 15) assert.doesNotMatch(text, /umbrella|raincoat|linen|sandals/i, `${JSON.stringify(h)} ${text}`)
      if (h.temp > 12) assert.doesNotMatch(text, /mittens|wool hat|frostb|\bice\b|icy/i, `${JSON.stringify(h)} ${text}`)
      if (h.temp < 5) assert.doesNotMatch(text, /t-shirt|short sleeves|loose cotton|shade/i, `${JSON.stringify(h)} ${text}`)
    }
  }
})

test('danger is spoken of plainly, with what to do and no jokes', () => {
  const jokes = new Set(all(talk.REMARKS).concat(all(talk.GREETINGS)))
  for (const [h, name] of [[{ wind: 23 }, 'storm'], [{ thunder: true, rain: 2 }, 'thunder'], [{ temp: -30 }, 'deadlycold'], [{ temp: 39 }, 'deadlyheat'], [{ rain: 9 }, 'downpour'], [{ rain: 1, temp: -1 }, 'ice'], [{ rain: 1, kind: 'snow', wind: 13, temp: -4 }, 'blizzard']]) {
    assert.equal(dangerOf(hour(h)), name)
    for (let turn = 0; turn < 12; turn++) {
      const text = talkOf(hour(h), turn)
      assert.ok(serious.CARE[name].some((l) => text.includes(l)), text)
      for (const j of jokes) assert.ok(!text.includes(j), text)
    }
  }
})

test('he sees what is coming, and says when', () => {
  const at = (n, before, after) => Array.from({ length: 24 }, (_, i) => hour({ hour: 500_000 + i, clock: (12 + i) % 24, ...(i < n ? before : after) }))
  const first = (hours) => { const [c] = changesOf(hours); return c && [c.key, c.at.hour - 500_000] }
  assert.deepEqual(first(at(4, {}, { rain: 1 })), ['rainStarts', 4])
  assert.deepEqual(first(at(4, { temp: -3 }, { temp: -3, rain: 1, kind: 'snow' })), ['snowStarts', 4])
  assert.deepEqual(first(at(3, { rain: 1 }, {})), ['rainStops', 3])
  assert.deepEqual(first(at(5, { rain: 1, temp: 2 }, { temp: -2 })), ['freezes', 5])
  assert.deepEqual(first(at(6, {}, { wind: 12 })), ['windier', 6])
  assert.deepEqual(first(at(6, { wind: 12 }, {})), ['calmer', 6])
  assert.deepEqual(first(at(6, {}, { temp: 1 })), ['colder', 6])
  assert.deepEqual(first(at(6, {}, { cloud: 5 })), ['clears', 6])
  assert.deepEqual(first(at(6, { cloud: 5 }, {})), ['clouds', 6])
  assert.deepEqual(first(at(6, {}, { thunder: true, rain: 2 })), ['thunderLater', 6])
  assert.deepEqual(changesOf(at(24, {})), [])
  assert.match(talkOf(hour({}), 0, { later: (i) => (i >= 4 ? { rain: 1 } : {}) }), /around \d\d:\d\d|within the hour/)
})

test('greetings go by the visitor’s own clock', () => {
  assert.deepEqual(momentOf(DATE(7)), { greeting: 'early', remark: 'early' })
  assert.deepEqual(momentOf(DATE(9, 26)), { greeting: 'morning', remark: 'weekendMorning' })
  assert.deepEqual(momentOf(DATE(19, 25)), { greeting: 'evening', remark: 'fridayEvening' })
  assert.deepEqual(momentOf(DATE(23)), { greeting: 'night', remark: 'night' })
  for (let day = 21; day < 28; day++) for (let h = 0; h < 24; h++) {
    const { greeting, remark } = momentOf(DATE(h, day))
    assert.ok(talk.GREETINGS[greeting] && (remark === null || talk.REMARKS[remark]))
    for (let turn = 0; turn < 3; turn++) complete(talkOf(hour({}), turn, { date: DATE(h, day) }))
  }
  const hello = (clock, h) => all(talk.GREETINGS).some((g) => talkOf(hour({ clock }), 0, { date: DATE(h) }).startsWith(g))
  assert.ok(hello(12, 12) && hello(23, 0) && !hello(23, 12), 'and not where it is the middle of the night')
})

test('the day and week summaries are whole sentences that change when asked again', () => {
  for (const ms of DATES) {
    const warnings = allWarnings(ms)
    for (const place of PLACES) {
      const input = { place, forecast: forecast(place, ms), warnings: warningsNear(place, warnings), date: new Date(ms), dayName: (d) => `day ${d}` }
      for (const advise of [adviseNow, adviseDay, adviseWeek]) {
        const [a, b] = [0, 1].map((turn) => advise({ ...input, turn }))
        complete(a)
        complete(b)
        assert.notEqual(a, b)
      }
    }
  }
})

test('a warning in force where one stands is told, one nearby is not made one’s own', () => {
  const warning = { type: 'wind', level: 'red', title: 'Strong wind', from: 500_030, to: 500_040, km: 0 }
  assert.match(talkOf(hour({}), 0, { warnings: [warning] }), /strong wind (applies )?(tomorrow|in a couple of days)|red/)
  assert.doesNotMatch(talkOf(hour({}), 0, { warnings: [{ ...warning, km: 12 }] }), /strong wind/)
})
