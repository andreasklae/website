// Small things drawn by letter: k outline, h hair, f face, s shirt, t trousers, b bag.
import { word } from './letters.js'

const map = (s) => s.trim().split('\n').map((r) => r.trim())

const STEP = [
  map(`
    .hhh.
    .hff.
    .hff.
    ksssk
    ksssk
    .sssb
    .ttt.
    .t.t.
    .t.t.
    .k.k.`),
  map(`
    .hhh.
    .hff.
    .hff.
    .sssk
    ksssk
    .sssb
    .ttt.
    .ttt.
    t..t.
    k...k`),
]
/** Someone nearer to us. */
export const PASSER = map(`
  ..hhhh..
  .hhhhhh.
  .hhffff.
  .hhffff.
  ..ffff..
  ...ff...
  .ssssss.
  ssssssss
  ssssssss
  ssssssbb
  ssssssbb
  f.ssssbb
  ..tttt..
  ..tttt..
  ..tttt..
  ..tt.tt.
  ..tt.tt.
  ..tt.tt.
  ..tt.tt.
  .kkk.kkk`)

const SKIN = ['#f2c9a0', '#c98d62', '#8a5a3c', '#f5d3b3']
const HAIR = ['#3a2a28', '#d9a441', '#6b3b2a', '#1f1c2b']
const SHIRT = ['#d8503f', '#3f7fa8', '#e8b23c', '#4d8a5b', '#f1e6d0', '#8a5a9a']
const TROUSERS = ['#2f3550', '#4a4038', '#5a6b84']

/** One of many: the same number is always the same person. */
export const student = (n) => {
  const s = SHIRT[n % SHIRT.length]
  return { maps: STEP, colours: { h: HAIR[(n * 3 + 1) % 4], f: SKIN[(n * 5) % 4], s, k: s, t: TROUSERS[n % 3], b: '#7a4a32' } }
}

export const BICYCLE = map(`
  ..kk....rr.
  ...r....r..
  ...rrrrrr..
  .kkrr..rkk.
  k..kr.rk..k
  k..k.r.k..k
  .kk.....kk.`)

export const DUCK = map(`
  ...gg.
  ...ggo
  w.www.
  wwwww.
  .www..`)

/** The Norwegian flag, flying from its left edge: three moments of the same wave. */
export const FLAG = [0, 1, 2].map((moment) => Array.from({ length: 13 }, (_, y) => Array.from({ length: 16 }, (_, x) => {
  const v = y - 1 - Math.round(Math.sin(x * 0.55 - moment * 2.1) * Math.min(1, x / 5))
  if (v < 0 || v > 10) return '.'
  if (v === 5 || x === 5) return 'b'
  return (v > 3 && v < 7) || (x > 3 && x < 7) ? 'w' : 'r'
}).join('')))

export const BRACES = map(`
  .....yyyo......yyy.....
  ....yyyyo......yyyy....
  ...yyyoo........oyyy...
  ...yyyo..........yyyo..
  ...yyyo..........yyyo..
  ...yyyo..........yyyo..
  ..yyyyo..........yyyy..
  yyyyoo............yyyyy
  yyyo...............yyyy
  yyyyo.............yyyyy
  ..yyyyo..........yyyyo.
  ...yyyo..........yyyo..
  ...yyyo..........yyyo..
  ...yyyo..........yyyo..
  ...yyyyy........yyyyo..
  ....yyyyo......yyyyo...
  .....yyyo......yyyo....`)

/** The sign for the train, framed in white. */
export const BOARD = ['w'.repeat(33), `w${'b'.repeat(31)}w`, ...word('BERLIN').map((row) => `wbbbbb${row.replaceAll('#', 'w').replaceAll('.', 'b')}`.padEnd(32, 'b') + 'w'), `w${'b'.repeat(31)}w`, 'w'.repeat(33)]
