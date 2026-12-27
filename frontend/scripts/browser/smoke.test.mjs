// npm run test:browser        (HEADED=1 to watch it)
//
// Opens the whole site once in a real browser, does what a visitor does with a
// real mouse, and looks at what is drawn. It is for what the other tests cannot
// see: a program that stays black, a thing that cannot be clicked.
//
// It uses the development server, for /os and window.__album.

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const SLOW = 90_000 // without a graphics card, as in CI, the room takes its time
let server, browser, base

before(async () => {
  const root = fileURLToPath(new URL('../..', import.meta.url))
  process.chdir(root) // the site's own Vite plugins read from here
  server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null } })
  await server.listen()
  base = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch({
    headless: !process.env.HEADED,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

/** A page that fails the test for any error, and reaches nothing but the site itself. */
async function visit(path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 860 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(SLOW)
  const errors = []
  const asked = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    // The services are cut off on purpose, below.
    if (m.type() === 'error' && !/ERR_FAILED|CORS/.test(m.text())) errors.push(m.text())
  })
  await context.route(/.*/, (route) => {
    const url = route.request().url()
    if (/^(blob|data):/.test(url) || url.startsWith(base)) { asked.push(url); return route.continue() }
    return route.abort()
  })
  await page.goto(base + path)
  return { page, asked, done: async () => { await context.close(); assert.deepEqual(errors, []) } }
}

for (const [path, text] of [['/', 'Andreas'], ['/software', 'IN2000'], ['/photography', 'Photo']]) {
  test(`${path} shows, and does not fetch the room`, async () => {
    const { page, asked, done } = await visit(path)
    await page.getByText(text).first().waitFor()
    await page.getByRole('switch').waitFor()
    assert.deepEqual(asked.filter((u) => /RoomCanvas|\/three/.test(u)), [])
    await done()
  })
}

/** How many colours there are on a program's own drawing, untouched. */
const coloursOn = (page) => page.locator('.kos-window canvas').first().evaluate((canvas) => {
  const copy = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height })
  const ctx = copy.getContext('2d')
  ctx.drawImage(canvas, 0, 0)
  const { data } = ctx.getImageData(0, 0, copy.width, copy.height)
  const seen = new Set()
  for (let i = 0; i < data.length; i += 16) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
  return seen.size
})

test('every program opens from its icon and shows something before it is touched', async () => {
  const { page, done } = await visit('/os')
  const icons = page.locator('.kos-icons > .kos-icon, .kos-desktop > .kos-icon')
  await page.locator('.kos-icon').first().waitFor()
  const names = (await page.locator('.kos-icon').allTextContents()).filter((n) => n !== 'Browser')
  assert.ok(names.length >= 7, `only ${names} (${await icons.count()})`)

  const window = page.locator('.kos-window[role=dialog]')
  const open = async (name, from = page) => {
    await from.locator('.kos-icon').filter({ hasText: new RegExp(`^${name.replace(/[.*+?()[\]\\]/g, '\\$&')}$`) }).first().dblclick()
    await window.last().waitFor()
  }
  for (const name of names) {
    await open(name)
    await page.waitForTimeout(1200)
    if (await window.last().locator('canvas').count()) {
      const colours = await coloursOn(page)
      assert.ok(colours > 8, `${name} drew ${colours} colours`)
    } else {
      assert.ok((await window.last().innerText()).length > 60, `${name} is empty`)
    }
    if (name === 'Projects') {
      const folder = page.locator('.kos-folder')
      const projects = await folder.locator('.kos-icon').allTextContents()
      assert.ok(projects.length >= 7)
      for (const project of projects) {
        await open(project, folder)
        await page.waitForFunction(() => document.querySelectorAll('.kos-window[role=dialog]').length === 2)
        assert.ok((await window.last().innerText()).length > 60, `${project} is empty`)
        await window.last().getByRole('button', { name: 'Close' }).click()
        await page.waitForFunction(() => document.querySelectorAll('.kos-window[role=dialog]').length === 1)
      }
    }
    await window.last().getByRole('button', { name: 'Close' }).click()
    await page.waitForFunction(() => !document.querySelector('.kos-window[role=dialog]'))
  }
  await done()
})

test('VærSmart has weather of its own when nobody answers, and says so', async () => {
  const { page, done } = await visit('/os?open=varsmart')
  await page.getByRole('button', { name: 'Not now' }).click()
  await page.getByText('Demo weather').first().waitFor()
  await done()
})

test('a visit to the room, with the mouse', async () => {
  const { page, done } = await visit('/')
  const until = (step, want, timeout = 45_000) => page.waitForFunction((w) => {
    const now = window.__album?.room.getState()
    return now && Object.entries(w).every(([k, v]) => now[k] === v)
  }, want, { timeout }).catch(async () => {
    const now = await page.evaluate(() => {
      const { phase, place, held } = window.__album?.room.getState() ?? {}
      return { phase, place, held }
    })
    assert.fail(`${step}: expected ${JSON.stringify(want)}, but it is ${JSON.stringify(now)}`)
  })
  // Where a thing is on the screen follows from the camera, which may still be moving.
  const settle = () => page.waitForTimeout(1500)

  await page.getByRole('switch').click()
  await until('into the room', { phase: 'room', place: 'room' }, SLOW)
  await settle()

  await page.mouse.click(270, 600)
  await until('click the shelf', { place: 'shelf' })
  await settle()
  await page.keyboard.press('Escape')
  await until('Esc from the shelf', { place: 'room' })
  await settle()

  await page.mouse.click(1230, 690)
  await until('click the desk', { place: 'desk' })
  await settle()

  // Twice: what is behind a held thing once went on taking the clicks after it was put back.
  for (let i = 0; i < 2; i++) {
    await page.mouse.click(170, 590)
    await until(`pick up the folder, time ${i + 1}`, { held: 'folder' })
    await settle()
    await page.mouse.click(1400, 300)
    await until('put the folder back', { held: null })
    await settle()
  }

  await page.mouse.click(700, 330)
  await until('click the computer', { place: 'screen' })
  await settle()
  await page.locator('.kos-icon').filter({ hasText: 'Browser' }).first().dblclick()
  await until('back to the website', { phase: 'flat' })
  await page.getByRole('switch').waitFor()
  await done()
})
