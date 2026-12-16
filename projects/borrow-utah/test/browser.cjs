const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises'),
  path = require('node:path')
const root = path.resolve(__dirname, '../../..')
const server = require('node:http').createServer(async (req, res) => {
  try {
    if (req.url === '/favicon.ico') return res.writeHead(204).end()
    const url = new URL(req.url, 'http://localhost').pathname
    const file = path.join(root, url, url.endsWith('/') ? 'index.html' : '')
    assert(file.startsWith(root + path.sep))
    const data = await fs.readFile(file)
    res.setHeader(
      'Content-Type',
      {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'text/javascript',
        '.svg': 'image/svg+xml',
        '.json': 'application/json',
      }[path.extname(file)] || 'application/octet-stream',
    )
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
})
async function check() {
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const p = await browser.newPage({ reducedMotion: 'reduce' })
    p.setDefaultTimeout(3500)
    const errors = []
    p.on('pageerror', (e) => {
      console.log(e)
      errors.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const base = process.env.BU_URL || 'http://127.0.0.1:' + server.address().port + '/'
    await p.goto(base)
    for (const href of await p.locator('.project a').evaluateAll((as) => as.map((a) => a.href))) {
      const r = await p.request.get(href)
      assert(r.ok(), href)
    }
    const url = base + 'projects/borrow-utah/'
    await p.click('[href="projects/borrow-utah/"]')
    await p.waitForSelector('.home .tile')
    const fit = async () =>
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.url())
    const go = async (hash) => {
      await p.evaluate((h) => {
        location.hash = h
      }, hash)
      await p.waitForTimeout(30)
      await fit()
    }
    const click = (s) => p.locator(s).first().click()
    for (const width of [1440, 820, 390, 320]) {
      await p.setViewportSize({ width, height: 900 })
      await go('')
      if (process.env.BU_CAPTURE && width === 1440) await p.screenshot({ path: process.env.BU_CAPTURE })
      await click('.tile')
      await click('.tile')
      await click('.tile')
      await click('.tile')
      await click('.tile')
      await p.fill('[name=amount]', '28000')
      await p.selectOption('#type', 'All institutions')
      await click('[data-term="72"]')
      await click('#scenario button.primary')
      await p.waitForTimeout(100)
      assert.equal(errors.length, 0)
      await p.waitForSelector('[data-pin]')
      await fit()
      for (let i = 0; i < 4; i++) await p.locator('[data-pin]').nth(i).click()
      assert(await p.locator('[data-pin]').nth(4).isDisabled())
      await click('#dock a')
      assert.equal(await p.locator('.compare article').count(), 4)
      await fit()
      await click('#back')
      await p.waitForSelector('#offers')
      await p.selectOption('#sort', 'APR')
      assert.match(await p.locator('#offers article').first().innerText(), /5.49%/)
      await p.selectOption('#sort', 'Estimated payment')
      await p.selectOption('#type', 'Bank')
      assert.equal(await p.locator('#offers article').count(), 1)
      await click('summary')
      await click('details a.btn')
      await click('#back')
      await click('a.btn[href$="/new"]')
      assert.equal(await p.inputValue('[name=amount]'), '28000')
      await go('tools/debt')
      await fit()
    }
    await click('#menu')
    await click('nav a[href="#institutions"]')
    await p.fill('#query', 'afcu')
    assert.equal(await p.locator('#list article').count(), 1)
    await p.fill('#query', '')
    await p.selectOption('#county', 'Weber')
    assert.equal(await p.locator('#list article').count(), 4)
    await p.fill('#city', '84403')
    assert.equal(await p.locator('#list article').count(), 3)
    await p.fill('#city', '99999')
    assert.equal(await p.locator('#list article').count(), 0)
    await p.fill('#city', '')
    await p.selectOption('#county', 'All counties')
    const profiles = await p.locator('#list a').evaluateAll((as) => as.map((a) => a.hash))
    assert.equal(profiles.length, 10)
    for (const h of profiles) {
      await go(h)
      await click('summary')
      await click('details:nth-of-type(2) summary')
      await fit()
    }
    const visited = new Set()
    async function visit(h) {
      if (visited.has(h)) return
      visited.add(h)
      await go(h)
      const paths = await p.locator('.tile').evaluateAll((as) => as.map((a) => a.hash))
      if (!paths.length) {
        assert(await p.locator('main').innerText(), h)
        if (h.startsWith('#loans')) {
          await click('#scenario button.primary')
          await p.waitForSelector('#offers')
          assert(await p.locator('#offers').innerText())
          await fit()
        }
      }
      for (const next of paths) await visit(next)
    }
    for (const h of ['#loans', '#learn', '#tools', '#sources']) await visit(h)
    await go('learn/build/start')
    await click('.check input')
    await p.reload()
    await p.waitForSelector('.check')
    assert(await p.locator('.check input').first().isChecked())
    await p.fill('[name=purchase]', '200')
    assert.match(await p.innerText('#answers'), /20.0%/)
    await go('tools/loan')
    await p.fill('[name=amount]', '12000')
    await p.fill('[name=term]', '12')
    await p.fill('[name=rate]', '0')
    assert.match(await p.innerText('#answers'), /1,000.00/)
    await go('tools/refi')
    assert.match(await p.innerText('#answers'), /higher total/)
    await go('tools/debt')
    await click('#add')
    await click('fieldset:last-child button')
    await p.fill('#time', '1')
    await go('tools/util')
    assert.match(await p.innerText('#answers'), /20.0%/)
    console.log(visited.size, 'routes', profiles.length, 'profiles', errors)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
check()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => server.close())
