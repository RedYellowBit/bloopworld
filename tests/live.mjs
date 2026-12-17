import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
const server = await preview({ preview: { host: '127.0.0.1', port: 4198 } })
const base = process.env.TOOL_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 1260, height: 830 },
  permissions: ['clipboard-read', 'clipboard-write'],
})
p.setDefaultTimeout(10000)
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
p.on('request', (r) => {
  if (
    r.method() !== 'GET' ||
    (/^http/.test(r.url()) && !r.url().startsWith(base))
  )
    errors.push(r.url())
})
const $ = (s) => p.locator(s)
const label = (s) => p.getByLabel(s, { exact: true })
const btn = (name) => p.getByRole('button', { name, exact: true })
const output = () => $('.output').first().textContent()
const input = (s) => $('.live textarea').first().fill(s)
const snap = (name) => p.screenshot({ path: 'screenshots/' + name + '.png' })
const ids = [
  'json',
  'base64-text',
  'uuid',
  'url',
  'timestamp',
  'counter',
  'case',
  'lorem',
  'dedupe',
  'compare',
  'palette',
  'color',
  'gradient',
  'shadow',
  'contrast',
  'qr',
  'password',
  'random',
  'wheel',
  'picker',
]
async function download(target) {
  const wait = p.waitForEvent('download')
  await target.click()
  return fs.readFile(await (await wait).path())
}
async function test(id) {
  switch (id) {
    case 'json': {
      const json = '{"n":9007199254740993,"arr":[true,"a b",null]}'
      await input(json)
      assert.match(await output(), /\n  "n": 9007199254740993/)
      assert.equal(await $('.tok-key').count(), 2)
      await snap('json')
      await $('.live select').selectOption('Minify')
      assert.equal(await output(), json)
      await btn('Copy').click()
      assert.equal(await p.evaluate(() => navigator.clipboard.readText()), json)
      assert.equal((await download(btn('Download'))).toString(), json)
      await $('.live select').selectOption('Validate')
      await input('{oops')
      await $('[role=alert]').waitFor()
      break
    }
    case 'base64-text':
    case 'url': {
      const s = 'नमस्ते 🌈 café +/?'
      await input(s)
      assert.equal(
        await output(),
        id === 'url'
          ? encodeURIComponent(s)
          : Buffer.from(s).toString('base64'),
      )
      await btn('Swap direction').click()
      assert.equal(await output(), s)
      await input('%!!')
      await $('[role=alert]').waitFor()
      break
    }
    case 'uuid': {
      await label('UUIDs').fill('120')
      await btn('Generate UUIDs').click()
      const ids = (await output()).split('\n')
      assert.equal(new Set(ids).size, 120)
      assert.ok(
        ids.every((s) =>
          /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(
            s,
          ),
        ),
      )
      break
    }
    case 'timestamp': {
      await label('Timestamp').fill('0')
      await $('.live select').last().selectOption('Asia/Kolkata')
      assert.match(await output(), /1970-01-01T05:30/)
      await $('.live select').first().selectOption('Calendar date')
      await $('input[type=datetime-local]').fill('1970-01-01T05:31')
      assert.match(await output(), /Seconds  60\n/)
      await $('.live select').last().selectOption('America/New_York')
      await $('input[type=datetime-local]').fill('2025-11-02T01:30')
      assert.equal((await output()).match(/Seconds  /g).length, 2)
      await $('input[type=datetime-local]').fill('2025-03-09T02:30')
      await $('[role=alert]').waitFor()
      break
    }
    case 'counter':
      await input('Hi 🌈! Two words.')
      assert.deepEqual(await $('.stats b').allTextContents(), [
        '3',
        '16',
        '2',
        '1',
      ])
      break
    case 'case':
      await input('hELLO world. next!')
      for (const [i, v] of [
        'HELLO WORLD. NEXT!',
        'hello world. next!',
        'Hello World. Next!',
        'Hello world. Next!',
        'helloWorldNext',
        'hello_world_next',
      ].entries()) {
        await $('.live select').selectOption({ index: i })
        assert.equal(await output(), v)
      }
      break
    case 'lorem':
      await $('.live select').selectOption('Words')
      await label('Count').fill('25')
      await btn('Generate text').click()
      assert.equal((await output()).split(' ').length, 25)
      break
    case 'dedupe':
      await input('beta\nalpha\nbeta\nAlpha')
      await $('.live select').selectOption('A to Z')
      await $('.live input[type=checkbox]').check()
      assert.equal(await output(), 'alpha\nbeta')
      break
    case 'compare':
      await input('The taxi crossed the bridge.')
      await label('Revised').fill('The bus crossed the bridge.')
      assert.equal(await $('del').textContent(), 'taxi')
      assert.equal(await $('ins').textContent(), 'bus')
      await snap('compare')
      break
    case 'palette': {
      const c = $('.swatches input')
      const a = await c.first().inputValue(),
        b = await c.nth(1).inputValue()
      await btn('Lock color 1').click()
      await btn('Shuffle unlocked colors').click()
      assert.equal(await c.first().inputValue(), a)
      assert.notEqual(await c.nth(1).inputValue(), b)
      assert.ok((await output()).includes(a))
      await snap('palette')
      break
    }
    case 'color':
      for (const s of ['#00ff00', 'rgb(0, 255, 0)', 'hsl(120, 100%, 50%)']) {
        await label('HEX, RGB or HSL').fill(s)
        assert.equal(
          await output(),
          '#00FF00\nrgb(0, 255, 0)\nhsl(120, 100%, 50%)',
        )
      }
      break
    case 'gradient':
      await label('Angle (°)').fill('70')
      assert.match(await output(), /70deg/)
      await $('.live select').selectOption('Radial')
      assert.ok(
        (await $('.visual').getAttribute('style')).includes('radial-gradient'),
      )
      break
    case 'shadow':
      await label('Horizontal').fill('-24')
      await $('.live input[type=checkbox]').check()
      assert.match(await output(), /inset -24px/)
      assert.match(await $('.sample').getAttribute('style'), /-24px/)
      break
    case 'contrast':
      await label('Foreground').fill('#000')
      await label('Background').fill('#fff')
      assert.match(await output(), /21.00:1/)
      assert.equal((await output()).match(/Pass/g).length, 4)
      await label('Foreground').fill('#777')
      assert.match(await output(), /AA normal · Fail/)
      break
    case 'qr': {
      const data = 'https://example.org/bloop?name=🌈'
      await input(data)
      const png = PNG.sync.read(await download($('.live a[download]')))
      assert.equal(
        jsQR(new Uint8ClampedArray(png.data), png.width, png.height).data,
        data,
      )
      const svg = (await download(btn('Download SVG'))).toString()
      const dataUrl = await p.evaluate(async (svg) => {
        const img = new Image()
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await img.decode()
        const c = document.createElement('canvas')
        c.width = c.height = 512
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0, 512, 512)
        return c.toDataURL()
      }, svg)
      const raster = PNG.sync.read(Buffer.from(dataUrl.split(',')[1], 'base64'))
      assert.equal(
        jsQR(new Uint8ClampedArray(raster.data), 512, 512).data,
        data,
      )
      await snap('qr')
      break
    }
    case 'password':
      await label('Length').fill('32')
      await btn('Generate password').click()
      assert.match(
        await output(),
        /^(?=.*\d)(?=.*[A-Z])(?=.*[a-z])(?=.*[^a-zA-Z0-9]).{32}$/,
      )
      break
    case 'random': {
      await label('Minimum').fill('-3')
      await label('Maximum').fill('2')
      await label('Count').fill('100')
      await btn('Draw numbers').click()
      const nums = (await output()).split('\n').map(Number)
      assert.equal(nums.length, 100)
      assert.ok(nums.every((x) => Number.isInteger(x) && x >= -3 && x <= 2))
      break
    }
    case 'wheel':
    case 'picker': {
      const options = ['Mint', 'Berry', 'Peach', 'Lime', 'Plum', 'Mango']
      await input(options.join('\n'))
      const wheel = id === 'wheel'
      await btn(wheel ? 'Spin the wheel' : 'Pick a name').click()
      await $(wheel ? '.moving' : '.rolling').waitFor()
      await $('.stage .actionsOut').waitFor()
      const winner = await $('output').textContent()
      assert.ok(options.includes(winner))
      if (!wheel) await snap('name-picker')
      if (wheel) {
        const angle = await $('.disc').evaluate((el) => {
          const m = new DOMMatrix(getComputedStyle(el).transform)
          return (Math.atan2(m.b, m.a) * 180) / Math.PI
        })
        assert.equal(options[Math.floor(((360 - angle) % 360) / 60)], winner)
        await snap('wheel')
      }
      break
    }
  }
}
try {
  await p.goto(base + '#/tools')
  await $('.shelf').first().waitFor()
  assert.equal(await $('.tile').count(), 31)
  await snap('toolbox')
  await $('.rail button').last().click()
  assert.equal(await $('.tile').count(), 5)
  await $('.rail button').first().click()
  await btn('Favorite JSON studio').click()
  await p.reload()
  await $('.rail button').nth(1).click()
  assert.equal(await $('.tile').count(), 1)
  await $('.tile').click()
  await $('.live').waitFor()
  await p.goBack()
  await $('.rail button').nth(2).click()
  assert.equal(await $('.tile').count(), 1)
  await p.keyboard.press('Control+k')
  await label('Search all tools').fill('spin wheel')
  await p.keyboard.press('Enter')
  await $('.disc').waitFor()
  await btn('All Tools').click()
  for (const id of ids) {
    console.log('Testing', id)
    await $('.tile[href="#/tools/' + id + '"]').click()
    await $('.live').waitFor()
    await test(id)
    await btn('Reset').click()
    await btn('All Tools').click()
  }
  console.log('PASS 20 outputs and dashboard navigation')
  await p.setViewportSize({ width: 390, height: 844 })
  await $('.shelf').first().waitFor()
  await snap('toolbox-mobile')
  for (const id of ids) {
    await p.goto(base + '#/tools/' + id)
    await $('.live .duo,.live .compare,.live .swatches').first().waitFor()
    if (id === 'wheel' || id === 'palette') await snap(id + '-mobile')
    assert.ok(
      await $('.desk').evaluate((d) => d.scrollWidth <= d.clientWidth),
      id + ' mobile overflow',
    )
    await p.goto(base + '#/tools')
    await $('.shelf').first().waitFor()
  }
  console.log('PASS mobile layout 20 tools')
  await p.setViewportSize({ width: 1100, height: 700 })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  for (const [i, [x, y]] of [
    [810, 230],
    [224, 395],
    [550, 430],
    [865, 395],
  ].entries()) {
    await btn('Explore').click()
    await $('footer').waitFor()
    await p.waitForTimeout(650)
    await p.mouse.click(x, y)
    await $('.collection').waitFor()
    for (const id of ids.slice(i * 5, i * 5 + 5)) {
      await $('.collection a[href="#/tools/' + id + '?from=island"]').click()
      await $('.live .duo,.live .compare,.live .swatches').first().waitFor()
      await p.goBack()
      await $('.collection').waitFor()
    }
    console.log('PASS building', i + 2)
  }
  assert.deepEqual(errors, [])
  console.log('PASS 20 Explore routes and local-only browser requests')
} catch (e) {
  console.log('FAIL', p.url(), e.message.slice(0, 500))
  await p.screenshot({ path: 'node_modules/live-failure.png' })
  process.exitCode = 1
} finally {
  await browser.close()
  server.httpServer.close()
}
