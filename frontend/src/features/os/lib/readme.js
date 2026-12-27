// The project descriptions are small Markdown files, with a part for each
// language. Only what they use is read: headings, lists, bold and paragraphs.

/** The part of the file in this language, or in English, or all of it. */
export function inLanguage(text, language) {
  const parts = {}
  let into = null
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^#+\s.*\((en|no)\)\s*$/i)
    if (m) { into = parts[m[1].toLowerCase()] = [] } else if (into) into.push(line)
  }
  return (parts[language] ?? parts.en ?? [text]).join('\n').trim()
}

/** Bold taken apart: every second piece is bold. */
export const pieces = (text) => text.split(/\*\*(.+?)\*\*/g)

/** [{ kind: 'heading' | 'text' | 'list', text | items }] */
export function blocks(text) {
  const out = []
  let para = []
  const flush = () => { if (para.length) out.push({ kind: 'text', text: para.join(' ') }); para = [] }
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\\$/, '').trim()
    const item = line.match(/^[-*]\s+(.*)/)
    const heading = line.match(/^#+\s+(.*)/)
    const last = out[out.length - 1]
    if (!line || /^-{3,}$/.test(line)) flush()
    else if (heading) { flush(); out.push({ kind: 'heading', text: heading[1] }) }
    else if (item) {
      flush()
      const now = out[out.length - 1]
      if (now?.kind === 'list') now.items.push(item[1])
      else out.push({ kind: 'list', items: [item[1]] })
    } else if (!para.length && last?.kind === 'list' && /^\s{2,}/.test(raw)) {
      // The rest of a list item, carried over to the next line.
      last.items[last.items.length - 1] += ` ${line}`
    } else para.push(line)
  }
  flush()
  return out
}
