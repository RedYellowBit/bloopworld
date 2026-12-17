import { preview } from 'vite'
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
const server = await preview({ preview: { host: '127.0.0.1', port: 4271 } })
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height, hash] of [
    [1100, 700, '#/tools/json'],
    [1100, 700, ''],
    [390, 844, ''],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 2,
    })
    await p.addInitScript(() => {
      let draws = 0
      window.framesData = []
      for (const method of [
        'drawElements',
        'drawArrays',
        'drawElementsInstanced',
        'drawArraysInstanced',
      ]) {
        const orig = WebGL2RenderingContext.prototype[method]
        WebGL2RenderingContext.prototype[method] = function (...args) {
          draws++
          return orig.apply(this, args)
        }
      }
      function next() {
        if (draws) window.framesData.push(draws)
        draws = 0
        requestAnimationFrame(next)
      }
      requestAnimationFrame(next)
    })
    await p.goto(base + hash)
    await p.waitForSelector(hash ? '.live textarea' : 'footer', {
      state: 'attached',
      timeout: 45000,
    })
    await p.waitForTimeout(2100)
    const res = await p.evaluate(() => ({
      files: performance
        .getEntriesByType('resource')
        .map((r) => new URL(r.name).pathname)
        .filter((s) => /\.(js|mjs|glb)$/.test(s)),
      canvas: [
        document.querySelector('canvas')?.width,
        document.querySelector('canvas')?.height,
      ],
      draws: window.framesData.slice(-6),
    }))
    const sizes = res.files.map((f) => fs.readFileSync('dist' + f))
    console.log(
      width,
      hash,
      res,
      'raw',
      sizes.reduce((s, f) => s + f.length, 0),
      'gzip',
      sizes.reduce((s, f) => s + gzipSync(f).length, 0),
    )
    await p.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
