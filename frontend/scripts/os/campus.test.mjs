// node --test frontend/scripts/os/campus.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { BUILDINGS, HOMEWARD, NEW, PICTURE, STATION, moveIn } from '../../src/features/os/programs/campus/buildings.js'
import { newCampus } from '../../src/features/os/programs/campus/campus.js'
import { newCity } from '../../src/features/os/programs/campus/city.js'
import { newRoom } from '../../src/features/os/programs/campus/rooms/index.js'

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url))
const courses = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'content/courses.json'), 'utf8'))
const course = (code, tags) => ({ code, name: { en: code }, tags: { en: tags } })
const homeOf = (homes, code) => Object.keys(homes).filter((id) => homes[id].some((c) => c.code === code))

const inside = ([x, y, w, h], [ox, oy, ow, oh] = [0, 0, PICTURE.w, PICTURE.h]) => w > 0 && h > 0 && x >= ox && y >= oy && x + w <= ox + ow && y + h <= oy + oh
const apart = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay
const checkAreas = (areas, what) => areas.forEach((a, i) => {
  assert.ok(inside(a), `${what} ${i} is inside the picture`)
  areas.slice(i + 1).forEach((b, j) => assert.ok(apart(a, b), `${what} ${i} and ${i + 1 + j} do not overlap`))
})

test('every course is in exactly one building, the one it is listed in', () => {
  const homes = moveIn(courses)
  for (const { code } of courses) {
    const listed = BUILDINGS.filter((b) => b.codes.includes(code)).map((b) => b.id)
    assert.ok(listed.length <= 1, `${code} is listed once at most`)
    assert.equal(homeOf(homes, code).length, 1, code)
    if (listed.length) assert.deepEqual(homeOf(homes, code), listed)
  }
  assert.equal(Object.values(homes).flat().length, courses.length)
})

test('no building stands empty', () => {
  const homes = moveIn(courses)
  BUILDINGS.filter((b) => b.id !== NEW).forEach(({ id }) => assert.ok(homes[id].length, id))
})

test('a new course finds a home by its tags, or gets a new building', () => {
  const homes = moveIn([...courses, course('IN9999', ['Informatics', 'Docker', 'OS']), course('BIO1000', ['Biology']), { ...course('X'), tags: undefined }])
  assert.deepEqual(homeOf(homes, 'IN9999'), ['machine'])
  assert.deepEqual(homeOf(homes, 'BIO1000'), [NEW])
  assert.deepEqual(homeOf(homes, 'X'), [NEW])
  assert.equal(homes.machine.at(-1).code, 'IN9999', 'after the ones that were there')
})

test('a course that is gone is skipped', () => {
  const homes = moveIn(courses.filter((c) => c.code !== 'IN1000'))
  assert.deepEqual(homeOf(homes, 'IN1000'), [])
  assert.equal(homes.programming.length, 3)
})

test('the buttons are inside the picture and apart from each other', () => {
  checkAreas([...BUILDINGS.filter((b) => !b.away), STATION].map((b) => b.area), 'building')
  checkAreas([BUILDINGS.find((b) => b.away), HOMEWARD].map((b) => b.area), 'place in Berlin')
})

/** The box round everything in the picture that belongs to thing n. */
const extent = ({ id, w }, n) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0]
  id.forEach((v, i) => {
    if (v !== n) return
    x0 = Math.min(x0, i % w); x1 = Math.max(x1, i % w); y0 = Math.min(y0, Math.floor(i / w)); y1 = Math.max(y1, Math.floor(i / w))
  })
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
}

test('each button lies over what it opens', () => {
  const places = [[newCampus(true), [...BUILDINGS.filter((b) => !b.away), STATION]], [newCity(), [BUILDINGS.find((b) => b.away), HOMEWARD]]]
  for (const [scene, list] of places) {
    for (const { id, area } of list) {
      const [x, y, w, h] = extent(scene, scene.names.indexOf(id) + 1)
      const shared = Math.max(0, Math.min(x + w, area[0] + area[2]) - Math.max(x, area[0])) * Math.max(0, Math.min(y + h, area[1] + area[3]) - Math.max(y, area[1]))
      assert.ok(shared > w * h * 0.7, `${id}: drawn at ${[x, y, w, h]}, button at ${area}`)
    }
  }
})

test('every room has a place for each of its courses, also when more arrive', () => {
  for (const { id } of BUILDINGS) {
    for (const n of [1, 2, 5, 6, 9]) {
      const { things } = newRoom(id, n)
      assert.equal(things.length, n)
      checkAreas(things.map((t) => t.area), `${id} with ${n}: thing`)
      things.forEach((t) => assert.ok(inside(t.plate, t.area), `${id} with ${n}: the words fit on the thing`))
    }
  }
})

test('every document linked to is there, with the very same capital letters', () => {
  const documents = courses.filter((c) => c.pdfExam)
  assert.ok(documents.length)
  for (const { code, pdfExam } of documents) {
    // Asking whether the file exists is not enough on a disk that does not tell a from A.
    pdfExam.split('/').reduce((folder, name) => {
      assert.ok(fs.readdirSync(folder).includes(name), `${code}: ${pdfExam}`)
      return path.join(folder, name)
    }, PUBLIC)
  }
})
