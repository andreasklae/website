// Sets the CV on A4 pages, the way the PDF is set. For the folder in the room,
// and for the word processor on its computer.
//
// It is read from the same Markdown the PDFs are made from, so what is in the
// folder is always the CV as it is now. In points, from the top left. The
// styles are those in scripts/build-cv.mjs.

export const PAPER = { w: 595, h: 842 }
const TOP = 57
const BOTTOM = PAPER.h - 51
const LEFT = 28.5
const RIGHT = PAPER.w - 28.5
const INK = '#1a1a1a'
const FAINT = '#6a6a6a'
const LINK = '#1155cc'

const STYLE = {
  h1: { size: 28, line: 1.15, before: 0, after: 8, bold: true, serif: true },
  h2: { size: 20, line: 1.2, before: 26, after: 10, bold: true, serif: true },
  h3: { size: 13, line: 1.3, before: 16, after: 2, bold: true, serif: true },
  p: { size: 11, line: 1.55, before: 4, after: 10 },
  li: { size: 11, line: 1.55, before: 2, after: 2, indent: 16 },
  hr: { before: 20, after: 20 },
}

/** Load them first, with cvFonts.js. */
export const fontOf = ({ size, bold, serif }) => (serif
  ? `600 ${size}px Newsreader, Georgia, serif`
  : `${bold ? 700 : 400} ${size}px "Instrument Sans", "Helvetica Neue", Helvetica, Arial, sans-serif`)

/** **bold**, *dates* and [links](to), as runs of plain text. */
function runs(text) {
  const out = []
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\(((?:[^()]|\([^()]*\))*)\)/g
  let at = 0
  for (const m of text.matchAll(re)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) })
    if (m[1]) out.push({ text: m[1], bold: true })
    else if (m[2]) out.push({ text: m[2], faint: true })
    else out.push({ text: m[3], link: m[4] })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}

function blocks(markdown) {
  const out = []
  let open = null
  for (const raw of markdown.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim()
    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (!line) { open = null; continue }
    if (/^-{3,}$/.test(line)) { out.push({ kind: 'hr' }); open = null }
    else if (heading) { out.push({ kind: `h${heading[1].length}`, lines: [heading[2]] }); open = null }
    else if (/^-\s+/.test(line)) {
      out.push({ kind: 'li', lines: [line.replace(/^-\s+/, '')], first: out[out.length - 1]?.kind !== 'li' })
      open = null
    } else if (open) open.lines.push(line)
    else out.push(open = { kind: 'p', lines: [line] })
  }
  return out
}

/** Breaks one block into lines of words. `measure(text, style)` is its width. */
function wrap(block, measure) {
  const style = STYLE[block.kind]
  const width = RIGHT - LEFT - (style.indent ?? 0)
  const out = []
  for (const source of block.lines) {
    let line = []
    let x = 0
    for (const run of runs(source)) {
      const look = { size: style.size, bold: style.bold || run.bold, serif: style.serif, faint: run.faint, link: run.link }
      for (const word of run.text.split(/(?<=\s)/)) {
        const w = measure(word, look)
        if (x > 0 && x + measure(word.trimEnd(), look) > width) { out.push(line); line = []; x = 0 }
        line.push({ ...look, text: word, x, w })
        x += w
      }
    }
    out.push(line)
  }
  return out
}

/** The pages, each a list of { text, x, y, … }, { rule } and { dot }. `y` is the baseline. */
export function cvPages(markdown, measure) {
  const set = blocks(markdown).map((b) => {
    const style = STYLE[b.kind]
    if (b.kind === 'hr') return { ...b, style, height: 1 }
    const lines = wrap(b, measure)
    return { ...b, style, set: lines, height: lines.length * style.size * style.line }
  })
  const pages = [[]]
  let y = TOP
  let gap = 0
  set.forEach((b, i) => {
    let space = Math.max(gap, b.first ? 4 : b.style.before)
    // A heading goes with what it is the heading of.
    let need = b.height
    for (let k = i; /^h\d/.test(set[k].kind) && set[k + 1]; k++) {
      need += Math.max(set[k].style.after, set[k + 1].style.before) + set[k + 1].height
    }
    if (y + space + need > BOTTOM && pages[pages.length - 1].length) { pages.push([]); y = TOP; space = 0 }
    if (y === TOP) space = 0
    y += space
    const page = pages[pages.length - 1]
    if (b.kind === 'hr') page.push({ rule: true, y, x: LEFT, w: RIGHT - LEFT })
    else {
      const { size, line, indent = 0 } = b.style
      b.set.forEach((words, n) => {
        const base = y + (n + 0.5) * size * line + size * 0.35
        if (b.kind === 'li' && n === 0) page.push({ dot: true, x: LEFT + 5, y: base - size * 0.33 })
        for (const w of words) page.push({ ...w, x: LEFT + indent + w.x, y: base, colour: w.link ? LINK : w.faint ? FAINT : INK })
      })
    }
    y += b.height
    gap = b.style.after
  })
  return pages
}

export function paintPage(ctx, items, scale) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.fillStyle = '#fbf9f4'
  ctx.fillRect(0, 0, PAPER.w, PAPER.h)
  ctx.textBaseline = 'alphabetic'
  for (const it of items) {
    if (it.rule) { ctx.fillStyle = '#bfbfbf'; ctx.fillRect(it.x, it.y, it.w, 0.9); continue }
    if (it.dot) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(it.x, it.y, 1.7, 0, 7); ctx.fill(); continue }
    ctx.fillStyle = it.colour
    ctx.font = fontOf(it)
    ctx.fillText(it.text, it.x, it.y)
    if (it.link) ctx.fillRect(it.x, it.y + 1.4, it.w, 0.7)
  }
}
