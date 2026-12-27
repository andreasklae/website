// The few words that are painted on the buildings, in letters of 5 by 5 at most.
const L = {
  A: '.#.|#.#|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', C: '.##|#..|#..|#..|.##', E: '###|#..|##.|#..|###', F: '###|#..|##.|#..|#..',
  I: '#|#|#|#|#', L: '#..|#..|#..|#..|###', M: '#...#|##.##|#.#.#|#...#|#...#', N: '#..#|##.#|#.##|#..#|#..#', O: '.#.|#.#|#.#|#.#|.#.',
  P: '##.|#.#|##.|#..|#..', R: '##.|#.#|##.|#.#|#.#', S: '.##|#..|.#.|..#|##.', T: '###|.#.|.#.|.#.|.#.', V: '#.#|#.#|#.#|#.#|.#.', U: '#.#|#.#|#.#|#.#|###', W: '#...#|#...#|#.#.#|##.##|#...#',
  ' ': '..|..|..|..|..',
}
const rows = new Map()

/** A word as five rows of dots. */
export function word(text) {
  if (!rows.has(text)) rows.set(text, [0, 1, 2, 3, 4].map((j) => [...text].map((c) => L[c].split('|')[j]).join('.')))
  return rows.get(text)
}

/** The colour of this pixel of the word, or null between the strokes. */
export const sign = (text, u, v, c) => (word(text)[v]?.[u] === '#' ? c : null)
