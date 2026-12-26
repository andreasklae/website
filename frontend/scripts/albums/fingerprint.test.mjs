// node --test frontend/scripts/albums/fingerprint.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fingerprintOf } from './images.mjs'

test('a checkout does not make every photograph new', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fingerprint-'))
  try {
    const file = path.join(dir, 'a.jpg')
    const bytes = Buffer.alloc(300_000, 7)
    await fs.writeFile(file, bytes)
    const before = await fingerprintOf(file, bytes.length)

    // What git does: the same bytes, a new time.
    await fs.utimes(file, new Date(), new Date(Date.now() + 86_400_000))
    assert.equal(await fingerprintOf(file, bytes.length), before)

    // What an edit does.
    bytes[299_000] = 8
    await fs.writeFile(file, bytes)
    assert.notEqual(await fingerprintOf(file, bytes.length), before)
  } finally {
    await fs.rm(dir, { recursive: true })
  }
})
