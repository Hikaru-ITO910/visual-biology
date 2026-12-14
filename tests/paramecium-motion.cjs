// Verify that the live teaching diagram moves only its cilia and contractile vacuoles.
const assert = require('node:assert/strict')
const fs = require('node:fs')

const diagramSelector = '#figure > svg.diagram'
async function ready(page, state) {
  await page.locator(`${diagramSelector}[data-motion-state="${state}"]`).waitFor({state: 'attached'})
  await page.locator(`${diagramSelector} svg.para-motion-art`).waitFor({state: 'attached'})
}

async function snapshot(page) {
  return page.locator(diagramSelector).evaluate(svg => {
    const attrs = (element, names) => names.map(name => element.getAttribute(name))
    return {
      shafts: [...svg.querySelectorAll('[data-para-shaft]')].map(e => attrs(e, ['d', 'transform'])),
      reservoirs: [...svg.querySelectorAll('[data-para-reservoir]')].map(e => attrs(e, ['rx', 'ry', 'transform', 'opacity'])),
      frame: [...svg.querySelectorAll('[data-para-frame]')].map(e => attrs(e, ['transform'])),
      body: [...svg.querySelectorAll('[data-para-body]')].map(e => attrs(e, ['d', 'transform'])),
      vacuoles: [...svg.querySelectorAll('[data-para-vacuole]')].map(e => attrs(e, ['data-para-vacuole', 'transform'])),
      markers: [...svg.querySelectorAll('.target')].map(e => e.querySelector('.leader').getAttribute('d'))
    }
  })
}

async function waitForMotion(page, before) {
  await page.locator(diagramSelector).scrollIntoViewIfNeeded()
  await page.waitForFunction(({selector, before}) => {
    const root = document.querySelector(selector)
    if (!root) return false
    const shafts = [...root.querySelectorAll('[data-para-shaft]')].map(e => [e.getAttribute('d'), e.getAttribute('transform')])
    const reservoirs = [...root.querySelectorAll('[data-para-reservoir]')].map(e => ['rx', 'ry', 'transform', 'opacity'].map(name => e.getAttribute(name)))
    return JSON.stringify(shafts) !== JSON.stringify(before.shafts) && reservoirs.length === before.reservoirs.length && reservoirs.every((value, i) => JSON.stringify(value) !== JSON.stringify(before.reservoirs[i]))
  }, {selector: diagramSelector, before}, {timeout: 5000})
  const after = await snapshot(page)
  assert.deepEqual(after.frame, before.frame, 'The organism stays in the same position and orientation')
  assert.deepEqual(after.body, before.body, 'The cell outline does not pulse or swim')
  assert.deepEqual(after.vacuoles, before.vacuoles, 'Only the central reservoirs change, not the whole radial canal assembly')
  assert.deepEqual(after.markers, before.markers, 'Teaching labels remain anchored while organelles move')
  return after
}

async function checkLayout(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'No horizontal page overflow')
  const toggle = await page.locator('#para-motion-toggle').boundingBox()
  assert.ok(toggle && toggle.width >= 44 && toggle.height >= 44, 'Pause/resume has a usable touch target')
  const art = page.locator(`${diagramSelector} svg.para-motion-art`)
  const fits = await art.evaluate(svg => {
    const scene = svg.parentElement.getBoundingClientRect(), box = svg.getBoundingClientRect()
    return box.left >= scene.left - 1 && box.right <= scene.right + 1 && box.top >= scene.top - 1 && box.bottom <= scene.bottom + 1
  })
  assert.ok(fits, 'The imported SVG preserves the existing diagram coordinate space')
  assert.equal(await art.getAttribute('viewBox'), '300 74 600 840')
  assert.ok(!/NaN|Infinity/.test(await art.innerHTML()), 'Animation produces finite SVG coordinates')
}

module.exports = async function checkParameciumMotion(browser, base) {
  fs.mkdirSync('screenshots', {recursive: true})
  const lesson = new URL('simulations/protists.html#para/0', base).href
  const page = await browser.newPage({viewport: {width: 1440, height: 1040}, reducedMotion: 'no-preference'})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto(lesson, {waitUntil: 'load'})
    await ready(page, 'running')
    const button = page.locator('#para-motion-toggle')
    assert.equal(await button.innerText(), '動きを止める')
    const before = await snapshot(page)
    assert.ok(before.shafts.length >= 150, 'The existing surface cilia have individual animated shafts')
    assert.equal(before.reservoirs.length, 2, 'Both contractile vacuoles are animated')
    assert.ok(before.frame.length && before.body.length, 'The static organism frame and outline are identified')
    await waitForMotion(page, before)

    await button.click()
    await ready(page, 'paused')
    assert.equal(await button.innerText(), '動きを再開')
    const paused = await snapshot(page)
    assert.ok(new Set(paused.shafts.slice(0, 30).map(a => a[0])).size > 3, 'Neighboring cilia have different phases')
    assert.notDeepEqual(paused.reservoirs[0], paused.reservoirs[1], 'The two vacuoles do not pulse in lockstep')
    await page.waitForTimeout(300)
    assert.deepEqual(await snapshot(page), paused, 'Pause freezes the exact current drawing')
    await page.locator(`${diagramSelector} [data-part="5"] .disc`).click()
    await ready(page, 'paused')
    assert.match(await page.locator('#partInfo h3').innerText(), /収縮胞/)
    assert.equal(await page.locator('[data-part="5"]').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await snapshot(page), paused, 'Selecting an organelle preserves the paused animation phase')

    await page.getByRole('button', {name: '名称を隠す', exact: true}).click()
    await ready(page, 'paused')
    assert.match(await page.locator('#partInfo h3').innerText(), /非表示/)
    assert.deepEqual(await snapshot(page), paused, 'Changing labels does not restart animation')
    await page.getByRole('button', {name: '名称を表示', exact: true}).click()
    await ready(page, 'paused')
    await page.getByRole('button', {name: '＋', exact: true}).click()
    assert.equal(await page.locator('#zoomValue').innerText(), '125%')
    assert.deepEqual(await snapshot(page), paused, 'Zoom changes the view without changing paused biology')
    await page.getByRole('button', {name: '全体表示', exact: true}).click()
    await checkLayout(page)
    await page.locator('#figure').screenshot({path: 'screenshots/paramecium-motion-paused.png'})

    await page.locator('[data-species="amo"]').click()
    assert.equal(await page.locator('#para-motion-toggle, svg.para-motion-art').count(), 0, 'Other organisms do not retain the paramecium controls or animation')
    await page.locator('[data-species="para"]').click()
    await ready(page, 'paused')
    assert.deepEqual(await snapshot(page), paused, 'Returning to the organism preserves the paused phase')
    await button.click()
    await ready(page, 'running')
    await waitForMotion(page, paused)
    assert.deepEqual(errors, [])
  } finally { await page.close() }

  const phone = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'no-preference'})
  const phoneErrors = []
  phone.on('pageerror', error => phoneErrors.push(error.message))
  try {
    await phone.goto(lesson, {waitUntil: 'load'})
    await ready(phone, 'running')
    await waitForMotion(phone, await snapshot(phone))
    await phone.locator('#para-motion-toggle').tap()
    await ready(phone, 'paused')
    const paused = await snapshot(phone)
    await phone.waitForTimeout(250)
    assert.deepEqual(await snapshot(phone), paused, 'A phone tap pauses the moving diagram')
    for (const width of [390, 320]) {
      await phone.setViewportSize({width, height: 844})
      await checkLayout(phone)
    }
    await phone.locator('#figure').screenshot({path: 'screenshots/paramecium-motion-mobile.png'})
    await phone.locator('#para-motion-toggle').tap()
    await ready(phone, 'running')
    await waitForMotion(phone, paused)
    assert.deepEqual(phoneErrors, [])
  } finally { await phone.close() }

  const reduced = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'})
  try {
    await reduced.goto(lesson, {waitUntil: 'load'})
    await ready(reduced, 'paused')
    const paused = await snapshot(reduced)
    await reduced.waitForTimeout(250)
    assert.deepEqual(await snapshot(reduced), paused, 'Reduced-motion preference initially shows a static diagram')
    await reduced.locator('#para-motion-toggle').click()
    await ready(reduced, 'running')
    await waitForMotion(reduced, paused)
  } finally { await reduced.close() }

  const fallback = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'no-preference'})
  const fallbackErrors = []
  fallback.on('pageerror', error => fallbackErrors.push(error.message))
  try {
    await fallback.route('**/new-art/para.svg*', route => route.request().resourceType() === 'fetch' ? route.abort('failed') : route.continue())
    await fallback.goto(lesson, {waitUntil: 'load'})
    await fallback.locator(`${diagramSelector}[data-motion-state="error"]`).waitFor({state: 'attached'})
    assert.ok(await fallback.locator('#para-motion-toggle').isDisabled(), 'A failed animation load cannot present an active pause button')
    const image = fallback.locator(`${diagramSelector} > image`)
    await image.waitFor({state: 'attached'})
    const width = await image.evaluate(async element => {
      const image = new Image()
      image.src = element.href.baseVal
      await image.decode()
      return image.naturalWidth
    })
    assert.ok(width > 0, 'The original static diagram remains available when inline animation cannot load')
    assert.deepEqual(fallbackErrors, [])
  } finally { await fallback.close() }
  console.log('PASS paramecium motion: coordinated cilia, two reservoirs, fixed body/markers, exact pause/resume across redraws, phone controls, 1440/390/320px layouts, reduced motion and static fallback')
}

if (require.main === module) {
  const {chromium} = require('playwright')
  ;(async () => {
    const browser = await chromium.launch()
    try { await module.exports(browser, new URL(process.argv[2] || process.env.SITE_URL || 'http://127.0.0.1:8766/')) }
    finally { await browser.close() }
  })().catch(error => {console.error(error); process.exitCode = 1})
}
