import { eachDot, widthOf, write } from './font.js'
import { pack } from './ink.js'
import { distance, FASTEST } from './rules.js'

const TEXT = {
  en: {
    title: 'FJORD DRIVE', route: 'E10 SVOLVÆR - Å', start: 'PRESS ENTER OR CLICK', keys: 'ARROW KEYS OR WASD', go: 'GO!', time: 'TIME', distance: 'DISTANCE', best: 'BEST',
    speed: 'KM/H', more: 'SEC', up: 'TIME IS UP', again: 'ENTER: DRIVE AGAIN', record: 'YOUR BEST SO FAR!', paused: 'PAUSED', resume: 'PRESS A KEY TO DRIVE ON', end: 'WHERE THE ALPHABET ENDS', honk: 'HONK!', moose: 'HMPF!', point: '.',
  },
  no: {
    title: 'FJORDKJØRING', route: 'E10 SVOLVÆR - Å', start: 'TRYKK ENTER ELLER KLIKK', keys: 'PILTASTER ELLER WASD', go: 'KJØR!', time: 'TID', distance: 'DISTANSE', best: 'REKORD',
    speed: 'KM/T', more: 'SEK', up: 'TIDEN ER UTE', again: 'ENTER: KJØR IGJEN', record: 'NY REKORD!', paused: 'PAUSE', resume: 'TRYKK EN TAST FOR Å KJØRE VIDERE', end: 'DER ALFABETET SLUTTER', honk: 'TUT!', moose: 'HMPF!', point: ',',
  },
}
export const textsIn = (language) => TEXT[language] ?? TEXT.en

const WHITE = pack(255, 246, 232)
const YELLOW = pack(255, 214, 74)
const PINK = pack(255, 122, 138)
const RED = pack(255, 74, 74)
const DARK = pack(26, 10, 30)
/** From the top of a letter to its foot: evening sky, a dark horizon, and the light on the water. */
const CHROME = [[255, 250, 214], [255, 226, 122], [255, 176, 74], [255, 112, 92], [216, 60, 124], [255, 150, 130], [255, 214, 150]].map((c) => pack(...c))

const km = (m, t) => `${(m / 1000).toFixed(2).replace('.', t.point)} KM`

/** The name of the game, leaning forwards, with a thick dark edge. */
function logo(ink, str, y, size) {
  const left = Math.round((ink.w - widthOf(str, size)) / 2) - 3
  const lean = (row) => Math.round((6 - row) * size * 0.28)
  for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [2, 2], [3, 3]]) eachDot(str, size, (x, dy, row) => ink.rect(left + x + lean(row) + ox, y + dy + oy, size, size, DARK))
  eachDot(str, size, (x, dy, row) => ink.rect(left + x + lean(row), y + dy, size, size, CHROME[row]))
}

function panel(ink, y, h) {
  ink.veil(DARK, 0.8, y, y + h)
  ink.rect(0, y, ink.w, 1, PINK)
  ink.rect(0, y + h - 1, ink.w, 1, PINK)
}

/** Everything written on the picture. */
export function drawHud(ink, g, { language, best, record, paused, calm }) {
  const t = textsIn(language)
  const mid = ink.w / 2
  const line = (str, y, colour = WHITE, size = 1) => write(ink, str, mid, y, colour, { size, align: 0.5 })

  if (g.mode === 'title') {
    logo(ink, t.title, 26, 4)
    line(t.route, 63, WHITE)
    const half = Math.ceil(widthOf(t.start) / 2) + 6
    ink.rect(mid - half, 77, half * 2, 13, DARK)
    line(t.start, 80, YELLOW)
    ink.rect(0, 229, ink.w, 11, DARK)
    write(ink, t.keys, 8, 231, WHITE)
    if (best) write(ink, `${t.best} ${km(best, t)}`, ink.w - 8, 231, PINK, { align: 1 })
    return
  }

  if (paused) ink.veil(DARK, 0.5)
  const low = g.clock < 10 && g.mode === 'drive'
  write(ink, t.distance, 8, 7, PINK)
  write(ink, km(distance(g), t), 8, 17, WHITE)
  line(t.time, 7, PINK)
  line(String(Math.ceil(g.clock)).padStart(2, '0'), 17, low && (calm || g.t % 0.5 < 0.3) ? RED : YELLOW, 3)
  write(ink, t.best, ink.w - 8, 7, PINK, { align: 1 })
  write(ink, km(Math.max(best, distance(g)), t), ink.w - 8, 17, WHITE, { align: 1 })

  const speed = String(Math.round(g.v * 3.6))
  write(ink, speed, 44, 216, WHITE, { size: 2, align: 1 })
  write(ink, t.speed, 48, 223, PINK)
  for (let i = 0; i < 16; i++) {
    const on = g.v / FASTEST * 16 > i
    ink.rect(8 + i * 4, 233, 3, 3, on ? (i > 12 ? RED : i > 9 ? YELLOW : PINK) : DARK)
  }
  const next = g.route.gates[g.gate]
  write(ink, next.name, ink.w - 8, 218, YELLOW, { align: 1 })
  write(ink, km(Math.max(0, next.at - g.z), t), ink.w - 8, 229, WHITE, { align: 1 })

  const since = g.news ? g.t - g.news.t : 99
  if (g.mode === 'count') line(String(Math.min(3, Math.ceil(g.count / 0.8))), 74, YELLOW, 6)
  else if (g.mode === 'over') {
    panel(ink, 74, 72)
    line(t.up, 82, YELLOW, 2)
    line(`${t.distance} ${km(distance(g), t)}`, 104)
    line(record ? t.record : `${t.best} ${km(best, t)}`, 116, record ? YELLOW : PINK)
    line(t.again, 132)
  } else if (g.mode === 'coast') line(t.up, 62, RED, 2)
  else if (g.news?.kind === 'go' && since < 1) line(t.go, 74, YELLOW, 4)
  else if (g.news?.kind === 'gate' && since < 2.6) {
    line(g.news.name, 52, YELLOW, 2)
    line(`+${g.news.seconds} ${t.more}`, 72, WHITE, 2)
    if (g.news.name === 'Å') line(t.end, 92, PINK)
  }

  if (paused) {
    panel(ink, 92, 46)
    line(t.paused, 100, YELLOW, 2)
    line(t.resume, 122)
  }
}
