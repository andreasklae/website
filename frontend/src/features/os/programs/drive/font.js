/** Five by seven, made by hand. Seven rows a letter, two hex digits a row. */
const ROWS = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010',
  G: '0e11101711110f', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c', K: '11121418141211', L: '1010101010101f',
  M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211',
  S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04', W: '1111111515150a', X: '11110a040a1111',
  Y: '11110a04040404', Z: '1f01020408101f', Æ: '0f14141f141417', Ø: '0e13151515190e', Å: '040a040e111f11',
  0: '0e13131313130e', 1: '040c040404040e', 2: '0e11010608101f', 3: '1e01010e01011e', 4: '02060a121f0202', 5: '1f101e0101110e',
  6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  '.': '00000000000c0c', ',': '000000000c0408', '!': '04040404040004', '?': '0e110106040004', ':': '000c0c000c0c00', '-': '0000001f000000',
  '/': '01010204081010', '+': '0004041f040400', '\'': '04040800000000', '(': '02040808080402', ')': '08040202020408',
}
const glyphs = Object.fromEntries(Object.entries(ROWS).map(([c, hex]) => [c, hex.match(/../g).map((r) => parseInt(r, 16))]))

export const widthOf = (str, size = 1) => (str.length * 6 - 1) * size

/** Calls back with every little square of the text: where it goes, and which row of the letter it is in. */
export function eachDot(str, size, put) {
  [...str.toUpperCase()].forEach((c, n) => glyphs[c]?.forEach((bits, row) => {
    for (let k = 0; k < 5; k++) if (bits & (16 >> k)) put((n * 6 + k) * size, row * size, row)
  }))
}

/** Writes on the picture. `align` is where x is in the text: 0 its left, 0.5 its middle, 1 its right. */
export function write(ink, str, x, y, colour, { size = 1, align = 0, shade = 0xff1a0a1e } = {}) {
  const left = Math.round(x - widthOf(str, size) * align)
  if (shade) eachDot(str, size, (dx, dy) => ink.rect(left + dx + size, y + dy + size, size, size, shade))
  eachDot(str, size, (dx, dy) => ink.rect(left + dx, y + dy, size, size, colour))
}
