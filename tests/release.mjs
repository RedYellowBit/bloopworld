import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PNG } from 'pngjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 4230 } })
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage()
const errors = []
page.setDefaultTimeout(12000)
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 180))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
page.on('request', (r) => {
  if (/\/World-|\.glb|^https:/.test(r.url())) errors.push(r.url())
})
await page.addInitScript(() => {
  const urls = new Set(),
    create = URL.createObjectURL,
    revoke = URL.revokeObjectURL
  URL.createObjectURL = (b) => {
    const u = create(b)
    urls.add(u)
    return u
  }
  URL.revokeObjectURL = (u) => {
    urls.delete(u)
    revoke(u)
  }
  window.openUrls = urls
})
try {
  const paths = fs
    .readdirSync('dist/tools', { withFileTypes: true })
    .filter((f) => f.isDirectory())
    .map((f) => 'tools/' + f.name + '/')
  assert.equal(paths.length, 31)
  const robots = fs.readFileSync('dist/robots.txt', 'utf8')
  const sitemap = fs.readFileSync('dist/sitemap.xml', 'utf8')
  const indexed = robots.includes('Sitemap:')
  for (const path of ['', 'about/', 'tools/', ...paths]) {
    const html = fs.readFileSync('dist/' + path + 'index.html', 'utf8')
    assert.match(html, /property="og:image"/)
    if (indexed) {
      const url = robots
        .split('Sitemap: ')[1]
        .trim()
        .replace('sitemap.xml', path)
      assert.ok(
        sitemap.includes('<loc>' + url + '</loc>') &&
          html.includes('rel="canonical" href="' + url + '"'),
      )
    } else assert.match(html, /content="noindex"/)
  }
  await page.goto(base + 'about/')
  for (const href of await page
    .locator('a[href^="/"]')
    .evaluateAll((a) => a.map((x) => x.href))) {
    const r = await page.request.get(href)
    assert.ok(
      r.ok() &&
        (!href.includes('/licenses/') ||
          !r.headers()['content-type'].includes('html')),
      href,
    )
  }
  for (const path of paths) {
    const response = await page.goto(base + path)
    assert.equal(response.status(), 200)
    const heading = page.locator('.work h1')
    await heading.waitFor()
    const name = await heading.innerText()
    assert.ok((await page.title()).startsWith(name), path)
    await page.reload()
    assert.equal(await heading.innerText(), name)
  }
  console.log('PASS 31 direct pages, refresh, metadata, credits, no 3D imports')
  await page.goto(base + 'tools/')
  await page.locator('a[href="#/tools/json"]').click()
  await page.locator('.work').waitFor()
  await page.goBack()
  await page.locator('.shelf').first().waitFor()
  const image = {
    name: 'icon.png',
    mimeType: 'image/png',
    buffer: fs.readFileSync('public/touch.png'),
  }
  for (let i = 0; i < 8; i++) {
    await page.locator('a[href="#/tools/resize-image"]').click()
    await page.locator('input[type=file]').setInputFiles(image)
    await page.locator('fieldset .primary').click()
    await page.locator('a[download]').waitFor()
    if (i % 2)
      await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await page.getByRole('button', { name: 'All Tools', exact: true }).click()
    await page.waitForFunction(() => window.openUrls.size === 0)
  }
  const card = PNG.sync.read(fs.readFileSync('dist/share.png'))
  assert.deepEqual([card.width, card.height], [1200, 630])
  assert.deepEqual(errors, [])
  console.log(
    'PASS navigation, eight object URL cleanup cycles, console and social image checks',
  )
} finally {
  await browser.close()
  server.httpServer.close()
}
