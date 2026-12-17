import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const server = await preview({ preview: { host: '127.0.0.1', port: 4187 } })
const base = process.env.TOOL_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 1100, height: 700 },
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(14000)
const errors = []
p.on('pageerror', (e) => {
  console.log('page error', e.message)
  errors.push(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 200))
})
p.on('request', (r) => {
  if (
    r.method() !== 'GET' ||
    (/^http/.test(r.url()) && !r.url().startsWith(base))
  )
    errors.push(r.url())
})
const $ = (s) => p.locator(s)
const button = (name) => p.getByRole('button', { name, exact: true })
const modes = process.argv[2] ? [process.argv[2]] : ['dashboard', 'island']
async function checkImage(bytes, w, h, mime) {
  const actual = await p.evaluate(async (b) => {
    const blob = await (
      await fetch('data:application/octet-stream;base64,' + b)
    ).blob()
    const img = await createImageBitmap(blob)
    const size = [img.width, img.height]
    img.close()
    return size
  }, Buffer.from(bytes).toString('base64'))
  assert.deepEqual(actual, [w, h])
  assert.equal(
    Buffer.from(bytes).toString('hex', 0, 2),
    { png: '8950', jpg: 'ffd8', webp: '5249' }[mime],
  )
}
async function checkPdf(bytes, widths) {
  const doc = await PDFDocument.load(bytes)
  assert.deepEqual(
    doc.getPages().map((pg) => pg.getWidth()),
    widths,
  )
  return doc
}
async function archive(bytes) {
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true })
  return Promise.all(Object.values(zip.files).map((f) => f.async('nodebuffer')))
}
try {
  await p.goto(base + '#/tools')
  await $('.shelf').first().waitFor()
  assert.equal(
    await p.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((r) => /\.glb|World-.*\.js|pdf\.worker/.test(r.name)),
    ),
    false,
  )
  await p.screenshot({ path: 'node_modules/dashboard.png' })
  const [png, jpg] = await p.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 180
    const ctx = c.getContext('2d')
    for (let i = 0; i < 320; i++)
      for (let j = 0; j < 180; j++) {
        ctx.fillStyle =
          'rgb(' + (i % 256) + ',' + j + ',' + ((i * j) % 255) + ')'
        ctx.fillRect(i, j, 1, 1)
      }
    return ['png', 'jpeg'].map((f) => c.toDataURL('image/' + f).split(',')[1])
  })
  const image = {
    name: 'art.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  }
  const photo = {
    name: 'photo.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(jpg, 'base64'),
  }
  const doc = await PDFDocument.create()
  const art = await doc.embedPng(image.buffer)
  for (const w of [320, 360, 400]) {
    const page = doc.addPage([w, 240])
    page.drawImage(art, { x: 0, y: 0, width: 320, height: 180 })
    page.drawText('BloopWorld ' + w, { x: 10, y: 200, size: 16 })
  }
  const pdf = {
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await doc.save()),
  }
  console.log('Source PDF bytes', pdf.buffer.length)
  const other = await PDFDocument.create()
  other.addPage([210, 200])
  const second = {
    ...pdf,
    name: 'extra.pdf',
    buffer: Buffer.from(await other.save()),
  }
  await p.getByLabel('Search tools').fill('merge')
  assert.equal(await $('.tile').count(), 1)
  await p.getByLabel('Search tools').fill('')
  const ids = [
    'merge-pdf',
    'split-pdf',
    'rotate-pdf',
    'compress-pdf',
    'images-pdf',
    'pdf-images',
    'compress-image',
    'resize-image',
    'crop-image',
    'convert-image',
    'base64',
  ]
  for (const mode of modes) {
    for (const [i, id] of ids.entries()) {
      const island = mode === 'island'
      if (island) {
        await button('Explore').click()
        await $('footer').waitFor()
        await p.waitForTimeout(450)
        await p.mouse.click(i < 6 ? 290 : 550, 215)
        await $('.collection').waitFor()
        if (i === 0) await p.screenshot({ path: 'node_modules/collection.png' })
      } else await button('All Tools').click()
      await $(
        'a[href="#/tools/' + id + (island ? '?from=island' : '') + '"]',
      ).click()
      const files =
        i === 0
          ? [pdf, second]
          : i === 4
            ? [image, photo]
            : i < 6
              ? [pdf]
              : [image]
      await $('input[type=file]').setInputFiles(files)
      await $('.work li,[role=alert]').first().waitFor()
      if (await $('[role=alert]').count())
        throw Error(await $('[role=alert]').innerText())
      if (i === 0) await button('Move up extra.pdf').click()
      if (i === 1) await $('.options input').fill('2-3, 1')
      if (i === 2) await $('.options input').fill('2')
      if (i === 3 || i === 6) await $('input[type=range]').fill('58')
      if (i === 7) await $('.pair input').first().fill('160')
      if (i === 8) {
        await $('.cropbox img').waitFor()
        await p.waitForTimeout(350)
        await $('input[type=range]').fill('1.5')
        await p.waitForTimeout(250)
        await p.screenshot({ path: 'node_modules/crop.png' })
      }
      await $('fieldset .primary').click()
      await $('.result a,[role=alert]').first().waitFor()
      if (await $('[role=alert]').count())
        throw Error(await $('[role=alert]').innerText())
      const download = p.waitForEvent('download')
      await $('.result a').click()
      const bytes = await fs.readFile(await (await download).path())
      if (i === 0) await checkPdf(bytes, [210, 320, 360, 400])
      if (i === 1) {
        const [a, b] = await archive(bytes)
        await checkPdf(a, [360, 400])
        await checkPdf(b, [320])
      }
      if (i === 2)
        assert.deepEqual(
          (await checkPdf(bytes, [320, 360, 400]))
            .getPages()
            .map((pg) => pg.getRotation().angle),
          [0, 90, 0],
        )
      if (i === 3) {
        await checkPdf(bytes, [320, 360, 400])
        assert.ok(bytes.length < pdf.buffer.length)
        assert.ok(
          (await $('.result').innerText()).includes(
            ((1 - bytes.length / pdf.buffer.length) * 100).toFixed(2),
          ),
        )
      }
      if (i === 4) await checkPdf(bytes, [240, 240])
      if (i === 5) {
        const pages = await archive(bytes)
        assert.equal(pages.length, 3)
        for (const [j, b] of pages.entries())
          await checkImage(b, 320 + 40 * j, 240, 'png')
      }
      if (i === 6) await checkImage(bytes, 320, 180, 'webp')
      if (i === 7) await checkImage(bytes, 160, 90, 'png')
      if (i === 8) await checkImage(bytes, 120, 120, 'png')
      if (i === 9) await checkImage(bytes, 320, 180, 'jpg')
      if (i === 10)
        assert.equal(bytes.toString(), 'data:image/png;base64,' + png)
      console.log('PASS', mode, id, bytes.length)
      if (i === 10) {
        await $('.options select').selectOption('raw')
        await $('fieldset .primary').click()
        const raw = p.waitForEvent('download')
        await $('.result a').click()
        assert.equal(await fs.readFile(await (await raw).path(), 'utf8'), png)
      }
      await button('Reset').click()
      assert.equal(await $('.result').count(), 0)
    }
  }
  if (modes.includes('island')) {
    await p.keyboard.press('Escape')
    await $('.collection').waitFor()
    await p.keyboard.press('Escape')
    await $('footer').waitFor()
    await p.keyboard.down('w')
    await p.waitForTimeout(1200)
    await p.keyboard.up('w')
    await $('.pad span').waitFor({ state: 'detached' })
    await p.screenshot({ path: 'node_modules/drive-after-tools.png' })
    await p.keyboard.press('r')
    await $('.pad span').waitFor({ state: 'attached' })
    console.log('PASS return to island, driving and reset')
  }
  await p.goto(base + '#/tools/rotate-pdf')
  await $('input[type=file]').setInputFiles(pdf)
  await $('.options input').fill('0, 4')
  await $('fieldset .primary').click()
  await $('[role=alert]').waitFor()
  assert.equal(await $('.result').count(), 0)
  await p.goto(base + '#/tools/compress-pdf')
  await $('input[type=file]').setInputFiles(second)
  await $('fieldset .primary').click()
  await p.getByText(/% larger/).waitFor()
  await p.goto(base + '#/tools/pdf-images')
  await $('input[type=file]').setInputFiles(pdf)
  await $('.options input[type=text],.options input:not([type])').fill('1')
  await $('.options select').last().selectOption('jpeg')
  await $('fieldset .primary').click()
  const getJpg = p.waitForEvent('download')
  await $('.result a').click()
  await checkImage(
    await fs.readFile(await (await getJpg).path()),
    320,
    240,
    'jpg',
  )
  await p.goto(base + '#/tools/merge-pdf')
  await $('input[type=file]').setInputFiles({
    ...pdf,
    buffer: Buffer.from('%PDF-broken'),
  })
  await $('[role=alert]').waitFor()
  await p.goto(base + '#/tools/resize-image')
  await $('input[type=file]').setInputFiles({
    ...image,
    buffer: Buffer.from('text'),
  })
  await $('[role=alert]').waitFor()
  await button('Reset').click()
  await $('.drop').evaluate((el) => {
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(
      new File([new Uint8Array(51 * 1024 * 1024)], 'big.png'),
    )
    el.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer }))
  })
  await p.getByText(/exceed the 50 MB/).waitFor()
  await $('.drop').evaluate(async (el, b) => {
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(
      new File(
        [await (await fetch('data:image/png;base64,' + b)).blob()],
        'drop.png',
      ),
    )
    el.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer }))
  }, png)
  await p.getByText('drop.png').waitFor()
  await $('.options input[type=checkbox]').uncheck()
  await $('.pair input').last().fill('77')
  await $('fieldset .primary').click()
  const getPng = p.waitForEvent('download')
  await $('.result a').click()
  await checkImage(
    await fs.readFile(await (await getPng).path()),
    320,
    77,
    'png',
  )
  console.log(
    'PASS invalid range, larger PDF, JPG export, oversized input, drag-drop, unlocked resize',
  )
  await p.setViewportSize({ width: 390, height: 844 })
  await button('All Tools').click()
  await $('.shelf').first().waitFor()
  await p.screenshot({ path: 'node_modules/dashboard-mobile.png' })
  assert.equal(
    await $('.desk').evaluate((d) => d.scrollWidth === d.clientWidth),
    true,
  )
  await $('a[href="#/tools/crop-image"]').click()
  await $('input[type=file]').setInputFiles(image)
  await $('.cropbox img').waitFor()
  assert.equal(
    await $('.desk').evaluate((d) => d.scrollWidth === d.clientWidth),
    true,
  )
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === 'webgl2' ? null : original.call(this, k, ...args)
    }
  })
  await p.goto(base + '?fallback')
  await $('.shelf').first().waitFor()
  assert.equal(await $('.tile').count(), 31)
  assert.deepEqual(errors, [])
  console.log(
    'PASS invalid inputs, mobile layout, fallback and local-only requests',
  )
} catch (e) {
  await p.screenshot({ path: 'node_modules/failure.png' })
  console.log((await $('body').innerText()).slice(-420))
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
