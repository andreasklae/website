// node --test frontend/scripts/os/desktop.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { beforeEach, test } from 'node:test'
import { blocks, inLanguage } from '../../src/features/os/lib/readme.js'
import { DESKTOP } from '../../src/features/os/lib/screen.js'
import { activeOf, useWindows } from '../../src/features/os/lib/windows.js'

const os = () => useWindows.getState()
const active = () => activeOf(os().windows)
beforeEach(() => useWindows.setState({ windows: [] }))

test('a program has one window, and opening it again brings it forward', () => {
  os().open('a'); os().open('b')
  assert.equal(active(), 'b')
  os().open('a')
  assert.equal(active(), 'a')
  assert.deepEqual(os().windows.map((w) => w.id), ['a', 'b'], 'the bar keeps its order')
})

test('the bar puts away the window you are in, and fetches it back', () => {
  os().open('a'); os().open('b')
  os().toggle('b')
  assert.equal(active(), 'a')
  os().toggle('b')
  assert.equal(active(), 'b')
  os().toggle('b'); os().toggle('a')
  assert.equal(active(), null)
})

test('a window cannot be lost off the edge', () => {
  os().open('a', { w: 400, h: 300 })
  for (const [x, y] of [[-9999, -9999], [9999, 9999]]) {
    os().move('a', x, y)
    const w = os().windows[0]
    assert.ok(w.x + w.w > 40 && w.x < DESKTOP.w - 40 && w.y >= 0 && w.y < DESKTOP.h - 40)
  }
})

test('every project description is there in both languages', async () => {
  const src = fs.readFileSync(new URL('../../src/utils/data.jsx', import.meta.url), 'utf8')
  const files = [...src.matchAll(/readme: '([^']+)'/g)].map((m) => m[1])
  assert.ok(files.length >= 6)
  for (const f of files) {
    const dir = new URL(`../../public/${encodeURI(f.slice(0, f.lastIndexOf('/')))}`, import.meta.url)
    // The live site minds capital letters in file names, though this machine does not.
    assert.ok(fs.readdirSync(dir).includes(f.slice(f.lastIndexOf('/') + 1)), f)
    const text = fs.readFileSync(new URL(`../../public/${encodeURI(f)}`, import.meta.url), 'utf8')
    const [en, no] = ['en', 'no'].map((l) => inLanguage(text, l))
    assert.ok(en.length > 200 && no.length > 200 && en !== no, `${f}: ${en.length} ${no.length}`)
    for (const b of blocks(en)) assert.ok(!/^[-*#]\s/.test(b.text ?? ''), `${f}: ${b.text}`)
  }
})
