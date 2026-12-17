import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { PDFDocument } from 'pdf-lib'
import { PNG } from 'pngjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4199 } })
const base = process.env.TOOL_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 1100, height: 700 },
  reducedMotion: 'reduce',
})
// Software WebGL on shared runners can delay both motion and dialog updates.
p.setDefaultTimeout(process.env.CI ? 90000 : 15000)
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 400))
})
p.on('request', (r) => {
  if (
    r.method() !== 'GET' ||
    (/^http/.test(r.url()) && !r.url().startsWith(base))
  )
    errors.push(r.url())
})
const $ = (s) => p.locator(s)
const btn = (name) => p.getByRole('button', { name, exact: true })
const snap = (name) => p.screenshot({ path: 'screenshots/' + name + '.png' })
const waitCount = (n) => btn('Bloop Hunt ' + n + ' of 5').waitFor()
const ready = async () => {
  await $('.hunt').waitFor()
  await p.waitForTimeout(800)
}
async function drop(files) {
  await p.evaluate(
    (list) => {
      const dataTransfer = new DataTransfer()
      for (const { name, data, mimeType } of list) {
        dataTransfer.items.add(
          new File(
            [Uint8Array.from(atob(data), (x) => x.charCodeAt(0))],
            name,
            { type: mimeType },
          ),
        )
      }
      for (const type of ['dragover', 'drop'])
        document.body.dispatchEvent(
          new DragEvent(type, {
            bubbles: true,
            cancelable: true,
            dataTransfer,
          }),
        )
    },
    files.map(({ name, buffer, mimeType }) => ({
      name,
      data: buffer.toString('base64'),
      mimeType,
    })),
  )
  await $('dialog.magic').waitFor()
}
async function output() {
  await $('fieldset .primary').click()
  const waiting = p.waitForEvent('download')
  await $('.result a').click()
  return fs.readFile(await (await waiting).path())
}
try {
  await p.goto(base)
  await ready()
  await waitCount(0)
  await snap('hunt')
  await btn('Sound').click()
  await p.keyboard.down('w')
  await waitCount(1)
  await p.keyboard.up('w')
  await p.keyboard.press('r')
  await p.evaluate(() => new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  ))
  for (const [i, [x, z]] of [
    [-6.3, -1],
    [-11.3, 5.85],
    [1.7, 9.6],
    [8.4, 1.7],
  ].entries()) {
    await p.mouse.click(
      550 + (x * 1100) / 43,
      350 + ((0.652 * z + 0.13) * 1100) / 43,
    )
    await waitCount(i + 2)
  }
  await p.waitForTimeout(400)
  await snap('hunt-reward')
  await p.reload()
  await ready()
  await waitCount(5)
  await btn('Bloop Hunt 5 of 5').click()
  await btn('Reset hunt and taxi').click()
  await waitCount(0)
  await p.reload()
  await ready()
  await waitCount(0)
  console.log(
    'PASS driving pickup, four pointer pickups, mint unlock, reload and reset',
  )
  const pdf = await PDFDocument.create()
  pdf.addPage([240, 120]).drawText('Bloop Post', { x: 24, y: 54, size: 32 })
  const file = {
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await pdf.save()),
  }
  const garden = new PNG({ width: 60, height: 40 })
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 60; x++) {
      garden.data.set(
        Math.hypot(x - 42, y - 11) < 6
          ? [255, 210, 70, 255]
          : y > 26 + 4 * Math.cos(x / 9)
            ? [66, 155, 93, 255]
            : y > 19 + 6 * Math.sin(x / 8)
              ? [149, 211, 88, 255]
              : [103, 211, 235, 255],
        (y * 60 + x) * 4,
      )
    }
  const image = {
    name: 'garden.png',
    mimeType: 'image/png',
    buffer: PNG.sync.write(garden),
  }
  const text = {
    name: 'note.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('A bright island'),
  }
  await drop([file, { ...file, name: 'second.pdf', mimeType: '' }])
  await $('.magic .suggestions button, .magic [role=alert]').first().waitFor()
  assert.equal(await $('.magic [role=alert]').count(), 0)
  await btn('Merge PDF').click()
  await $('.work li').nth(1).waitFor()
  assert.equal((await PDFDocument.load(await output())).getPageCount(), 2)
  await btn('All Tools').click()
  await $('.shelf').first().waitFor()
  await $('.tile[href="#/tools/resize-image"]').hover()
  await snap('toolbox-drop')
  await btn('Magic Drop').click()
  await $('.magic input').setInputFiles(image)
  await btn('Resize image').waitFor()
  await snap('magic-drop')
  await btn('Resize image').click()
  await $('.pair input').first().fill('30')
  const resized = PNG.sync.read(await output())
  assert.equal(resized.width, 30)
  assert.equal(resized.height, 20)
  await btn('All Tools').click()
  await drop([image, { ...image, name: 'two.png' }])
  await btn('Images to PDF').click()
  await $('.work li').nth(1).waitFor()
  assert.equal((await PDFDocument.load(await output())).getPageCount(), 2)
  console.log(
    'PASS Magic Drop PDF and image handoffs, multi-file, downloads and re-open',
  )
  await btn('All Tools').click()
  await drop([file, image])
  await $('.magic [role=alert]').waitFor()
  await btn('Remove sample.pdf').click()
  await btn('Resize image').waitFor()
  await p.keyboard.press('Escape')
  await $('.magic').waitFor({ state: 'detached' })
  await drop([
    { ...text, name: 'bad.exe', mimeType: 'application/octet-stream' },
    { ...text, name: 'fake.pdf', mimeType: 'application/pdf' },
  ])
  await $('.magic [role=alert]').waitFor()
  assert.equal(await $('.magic .suggestions button').count(), 0)
  await btn('Close Magic Drop').click()
  await drop([
    text,
    { ...text, name: 'next.txt', buffer: Buffer.from('A green island') },
  ])
  await btn('Compare text').click()
  assert.equal(await $('ins').textContent(), 'green')
  await btn('All Tools').click()
  await drop([
    {
      ...text,
      name: 'data.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"ok":true}'),
    },
  ])
  await btn('JSON studio').click()
  await $('.tok-key').waitFor()
  assert.equal(await $('.live textarea').inputValue(), '{"ok":true}')
  await btn('Reset').click()
  assert.equal(await $('.live textarea').inputValue(), '')
  console.log('PASS invalid and mixed files, text comparison, JSON and reset')
  await p.setViewportSize({ width: 390, height: 844 })
  await btn('Explore').click()
  await ready()
  await snap('hunt-mobile')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.keyboard.down('s')
  await waitCount(1)
  await p.keyboard.up('s')
  await p.waitForTimeout(800)
  await p.keyboard.press('r')
  await btn('All Tools').click()
  await $('.shelf').first().waitFor()
  await snap('toolbox-drop-mobile')
  await drop([file])
  await btn('Rotate PDF').waitFor()
  await snap('magic-drop-mobile')
  assert.equal(
    await $('.magic').evaluate((d) => d.scrollWidth <= d.clientWidth),
    true,
  )
  await btn('Close Magic Drop').click()
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === 'webgl2' ? null : original.call(this, k, ...args)
    }
  })
  await p.goto(base + '?fallback')
  await $('.shelf').first().waitFor()
  await drop([text])
  await btn('Word counter').click()
  assert.equal(await $('.stats b').first().innerText(), '3')
  assert.deepEqual(errors, [])
  console.log(
    'PASS mobile and WebGL fallback with Magic Drop, all requests local',
  )
} catch (e) {
  console.log(p.url(), e.message.slice(0, 500))
  await p.screenshot({ path: 'node_modules/drop-fail.png' })
  process.exitCode = 1
} finally {
  await browser.close()
  server.httpServer.close()
}
