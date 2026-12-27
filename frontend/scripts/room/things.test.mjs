// node --test frontend/scripts/room/things.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { CONTACTS, cardOf } from '../../src/features/room/lib/contacts.js'
import { PAPER, cvPages } from '../../src/features/room/lib/cvPages.js'
import { cv, turnHeld } from '../../src/features/room/lib/held.js'
import { PHASES, PLACES, useRoom } from '../../src/features/room/lib/store.js'
import { CARDS, FOLDER, THINGS } from '../../src/features/room/lib/things.js'

const file = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const room = () => useRoom.getState()
const stand = (place) => useRoom.setState({ phase: PHASES.ROOM, place, held: null, over: null, leaf: 0 })

test('the cards say what the CV and the footer say', () => {
  const { contacts } = JSON.parse(file('public/content/cv.json'))
  const card = (id) => CONTACTS.find((c) => c.id === id)
  assert.equal(card('email').copy, contacts.email)
  assert.equal(card('phone').text, contacts.phone)
  assert.equal(card('phone').copy, contacts.phone.replace(/\s/g, ''))
  assert.equal(card('github').href, contacts.github)
  assert.equal(card('linkedin').href, contacts.linkedin)
  assert.ok(file('src/components/Footer.jsx').includes(card('instagram').href))
})

test('a thing is picked up only from where it is, and one at a time', () => {
  stand(PLACES.SHELF)
  room().hold(FOLDER)
  assert.equal(room().held, null)
  stand(PLACES.DESK)
  room().hold(FOLDER)
  room().hold(CARDS)
  assert.equal(room().held, FOLDER)
})

test('stepping back puts down what is held before it moves you', () => {
  stand(PLACES.DESK)
  room().hold(CARDS)
  room().back()
  assert.deepEqual([room().held, room().place], [null, PLACES.DESK])
  room().hold(CARDS)
  room().go(PLACES.SHELF)
  assert.equal(room().held, null)
})

test('the cards go round, and the pages stop at either end', () => {
  stand(PLACES.DESK)
  room().hold(CARDS)
  assert.ok(turnHeld(-1))
  assert.equal(cardOf(room().leaf), CONTACTS.length - 1)
  for (let i = 0; i <= CONTACTS.length; i++) assert.ok(turnHeld(1))
  assert.equal(cardOf(room().leaf), 0)
  cv.pages = 3
  useRoom.setState({ held: FOLDER, leaf: 0 })
  assert.ok(turnHeld(-1))
  assert.equal(room().leaf, 0)
  for (let i = 0; i < 9; i++) turnHeld(1)
  assert.equal(room().leaf, 2)
  // What has no leaves leaves the wheel to mean stepping back.
  useRoom.setState({ held: 'thesis', leaf: 0 })
  assert.equal(turnHeld(1), false)
  cv.pages = 0
})

test('everything has a name in both languages', () => {
  for (const { name } of Object.values(THINGS)) assert.ok(name.en && name.no)
})

// Helvetica's average width is near enough to break lines as it would.
const measure = (text, { size, bold }) => text.length * size * (bold ? 0.56 : 0.5)

for (const lang of ['EN', 'NO']) {
  test(`the ${lang} CV is set whole, inside its margins`, () => {
    const markdown = file(`public/docs/CV_Andreas_Klaeboe_${lang}.md`)
    const pages = cvPages(markdown, measure)
    assert.ok(pages.length >= 2 && pages.length <= 4, `${pages.length} pages`)
    for (const page of pages) {
      for (const it of page) {
        assert.ok(it.y > 40 && it.y < PAPER.h - 40, `at ${it.y}`)
        assert.ok(it.x + (it.text ? measure(it.text.trimEnd(), it) : 0) < PAPER.w - 20, it.text)
      }
      const last = page.filter((it) => it.text).at(-1)
      assert.ok(!last.bold || last.size === 11, `a heading alone at the foot: ${last.text}`)
    }
    const plain = (s) => s.replace(/[\s*#]/g, '')
    const said = plain(pages.flat().map((it) => it.text ?? '').join(''))
    for (const line of markdown.split('\n')) {
      if (/^-{3}|\]\(/.test(line) || !line.trim()) continue
      assert.ok(said.includes(plain(line.replace(/^-\s+/, ''))), line)
    }
  })
}
