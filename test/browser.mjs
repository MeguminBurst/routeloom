import { launch } from '../scripts/chrome.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('artifacts', { recursive: true })
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 930 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = new URL('../dist/RouteLoom.html', import.meta.url).href
  await page.goto(url)
  page.setDefaultTimeout(4000)
  await page.screenshot({ path: 'artifacts/demo.png' })

  assert.equal(await page.locator('.station').count(), 24)
  assert.match(await page.innerText('#itinerary'), /08:25/)
  await page.locator('#options button').last().click()
  assert.match(await page.innerText('#itinerary'), /08:32/)
  await page.click('[data-line="1"]')
  assert.match(await page.innerText('#impact'), /7 分钟/)
  await page.click('#swap')
  assert.equal(await page.inputValue('#from'), 'bay')
  await page.click('[data-id="airport"]')
  assert.equal(await page.inputValue('#from'), 'airport')
  await page.fill('#depart', '23:59')
  await page.press('#depart', 'Tab')
  assert.match(await page.innerText('#itinerary'), /没有可达/)
  await page.click('#reset')
  const wait = page.waitForEvent('download')
  await page.click('#export')
  assert.equal((await wait).suggestedFilename(), 'routeloom.json')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await page.screenshot({ path: 'artifacts/mobile.png' })
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    'mobile overflow',
  )
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
