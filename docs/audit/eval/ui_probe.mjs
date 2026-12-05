// usage: node ui_probe.mjs <url>   -> prints JSON {heading, consoleErrors, liveEncode}
import { chromium } from '/Users/alexwoon/toolbox-eval/node/node_modules/playwright-core/index.mjs'
const url = process.argv[2]
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()) })
const result = { heading: false, consoleErrors: -1, liveEncode: false }
try {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 })
  await page.waitForTimeout(800)
  const heads = await page.locator('h1, h2').allInnerTexts()
  result.heading = heads.some((h) => h.trim() === 'Base64 & URL encoding')
  const box = page.locator('textarea').first()
  if (await box.count()) {
    await box.fill('')
    await box.pressSequentially('h\u00e9llo', { delay: 20 })
    await page.waitForTimeout(500)
    const values = await page.locator('textarea, input, output, pre, code').evaluateAll((els) => els.map((e) => ('value' in e && e.value) || e.textContent || ''))
    result.liveEncode = values.some((v) => v.trim() === 'aMOpbGxv')
  }
} catch (e) {
  result.error = String(e)
}
result.consoleErrors = errors.length
result.errors = errors.slice(0, 3)
await browser.close()
console.log(JSON.stringify(result))
