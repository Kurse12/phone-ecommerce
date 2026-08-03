/*
  Visual verification harness. A type-checker cannot see label collisions,
  horizontal overflow, or a model that renders as a white blob, so every visual
  change gets looked at at more than one width.

  Usage:
    node scripts/screenshot.mjs <url> <outDir> [width] [height] [--reduced-motion]
*/
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [url = 'http://localhost:5177/', outDir = './shots', w = '1440', h = '900'] =
  process.argv.slice(2)
const reducedMotion = process.argv.includes('--reduced-motion')
const width = Number(w)
const height = Number(h)

mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
})

const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`)
})
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 })
// WebGL needs a few frames for the model and the generated environment map.
await page.waitForTimeout(7000)

const prefix = reducedMotion ? 'rm-' : ''
const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
const steps = Math.min(9, Math.ceil(pageHeight / height))

for (let i = 0; i < steps; i++) {
  await page.evaluate((y) => window.scrollTo(0, y), i * height)
  // Long enough for scroll-reveals and the pinned scrub to settle.
  await page.waitForTimeout(1400)
  await page.screenshot({
    path: join(outDir, `${prefix}${width}-${String(i).padStart(2, '0')}.png`),
    // The default 30s is not enough while a WebGL canvas is still compositing.
    timeout: 90000,
  })
}

// Horizontal overflow is invisible in a screenshot but breaks every phone.
const report = await page.evaluate(() => {
  const de = document.documentElement
  const offenders = []
  if (de.scrollWidth > de.clientWidth) {
    for (const el of document.querySelectorAll('*')) {
      const r = el.getBoundingClientRect()
      if (r.right > de.clientWidth + 1 || r.left < -1) {
        offenders.push(`${el.tagName}.${String(el.className).slice(0, 60)}`)
      }
    }
  }
  return {
    scrollW: de.scrollWidth,
    clientW: de.clientWidth,
    scrollH: de.scrollHeight,
    overflowing: offenders.slice(0, 8),
  }
})

console.log(JSON.stringify({ steps, report, errors }, null, 2))
await browser.close()
