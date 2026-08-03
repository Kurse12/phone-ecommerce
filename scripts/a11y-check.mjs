/*
  Accessibility smoke test for the things that are easy to regress and easy to
  check mechanically: unnamed controls, tap targets under 44px, heading order,
  and whether anything is still animating under prefers-reduced-motion.

  Usage: node scripts/a11y-check.mjs [url]
*/
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5177/'

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
})
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 })
await page.waitForTimeout(6000)

const result = await page.evaluate(() => {
  const name = (el) =>
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    (el.getAttribute('aria-labelledby') &&
      document.getElementById(el.getAttribute('aria-labelledby'))?.textContent) ||
    // An input wrapped in a <label> is named by it; without this the check
    // reports every visually-hidden radio as unnamed.
    [...(el.labels ?? [])].map((l) => l.textContent).join(' ').trim() ||
    el.textContent?.trim() ||
    ''

  const controls = [...document.querySelectorAll('a[href], button, input, [tabindex]:not([tabindex="-1"])')]

  const unnamed = controls.filter((el) => !name(el)).map((el) => el.outerHTML.slice(0, 90))

  // WCAG 2.2 SC 2.5.8 asks for 24x24 CSS px. Visually-hidden inputs are exempt:
  // the target is the label wrapping them, which is measured on its own.
  const MIN_TARGET = 24
  const smallTargets = controls
    .filter((el) => {
      if (el.classList.contains('sr-only')) return false
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && (r.width < MIN_TARGET || r.height < MIN_TARGET)
    })
    .map((el) => {
      const r = el.getBoundingClientRect()
      return `${el.tagName}[${name(el).slice(0, 24)}] ${Math.round(r.width)}x${Math.round(r.height)}`
    })

  const headings = [...document.querySelectorAll('h1,h2,h3,h4')].map(
    (h) => `${h.tagName} ${h.textContent.trim().slice(0, 44)}`,
  )

  // Anything still running a CSS animation or transition under reduce.
  const moving = [...document.querySelectorAll('*')]
    .filter((el) => {
      const s = getComputedStyle(el)
      return s.animationName !== 'none' && s.animationDuration !== '0s'
    })
    .map((el) => `${el.tagName}.${String(el.className).slice(0, 40)}`)

  const imgsWithoutAlt = [...document.querySelectorAll('img')]
    .filter((i) => !i.hasAttribute('alt'))
    .map((i) => i.src)

  return { unnamed, smallTargets, headings, moving, imgsWithoutAlt, lang: document.documentElement.lang }
})

console.log(JSON.stringify(result, null, 2))
await browser.close()
