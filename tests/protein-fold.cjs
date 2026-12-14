// Focused checks for the continuous-chain tertiary/quaternary teaching models.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const geometry = require('../simulations/protein-atlas/fold-geometry.js')
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))

function checkGeometry() {
  for (const [kind, expected] of [['tertiary', 1], ['quaternary', 4]]) {
    const model = geometry.build(kind)
    assert.equal(model.kind, kind)
    assert.equal(model.chains.length, expected)
    assert.equal(new Set(model.chains.map(c => c.id)).size, expected, 'Every independent chain has its own identity')
    for (const chain of model.chains) {
      assert.ok(chain.points.length >= 20, 'A folded chain has enough samples to remain continuous')
      assert.ok(chain.points.every(p => p.length === 3 && p.every(Number.isFinite)), 'Coordinates are finite in three dimensions')
      assert.ok(chain.center.length === 3 && chain.center.every(Number.isFinite))
      const extents = [0, 1, 2].map(k => Math.max(...chain.points.map(p => p[k])) - Math.min(...chain.points.map(p => p[k])))
      assert.ok(extents.every(v => v > .01), 'The chain occupies all three dimensions')
      const mean = [0, 1, 2].map(k => chain.points.reduce((sum, p) => sum + p[k], 0) / chain.points.length)
      const normalized = chain.points.map(p => p.map((v, k) => (v - mean[k]) / extents[k]))
      const covariance = [0, 1, 2].map(i => [0, 1, 2].map(j => normalized.reduce((sum, p) => sum + p[i] * p[j], 0) / normalized.length))
      const [a, b, c] = covariance
      const determinant = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])
      assert.ok(determinant > 1e-7, 'The folded model is genuinely nonplanar')
      const segments = chain.points.slice(1).map((p, i) => distance(p, chain.points[i])).filter(d => d > 1e-9).sort((x, y) => x - y)
      assert.ok(segments.length > chain.points.length * .9, 'The chain does not collapse into repeated points')
      const median = segments[Math.floor(segments.length / 2)]
      assert.ok(segments.at(-1) < median * 20, 'There are no unconnected jumps within one chain')
    }
    for (let i = 0; i < model.chains.length; i++) for (let j = i + 1; j < model.chains.length; j++) {
      assert.ok(distance(model.chains[i].center, model.chains[j].center) > .1, 'Quaternary subunits occupy distinct positions')
    }
  }
  console.log('PASS fold geometry: one tertiary chain, four independent quaternary chains, finite continuous nonplanar models')
}

async function checkLayout(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Fold page has no horizontal overflow')
  const result = await page.locator('.fx-scene').evaluate(svg => {
    const area = svg.getBoundingClientRect()
    const parts = [...svg.querySelectorAll('[data-chain-id], [data-terminal]')]
    return {
      width: area.width, height: area.height, parts: parts.length,
      fits: parts.every(part => {
        const b = part.getBoundingClientRect()
        return b.left >= area.left - 8 && b.right <= area.right + 8 && b.top >= area.top - 8 && b.bottom <= area.bottom + 8
      })
    }
  })
  assert.ok(result.width >= 220 && result.height >= 350, 'Fold model has a usable observation area')
  assert.ok(result.parts > 0)
  assert.ok(result.fits, 'Default/reset model and terminal labels fit the observation area')
}

module.exports = async function checkFold(browser, base) {
  checkGeometry()
  fs.mkdirSync('screenshots', {recursive: true})
  const lesson = new URL('simulations/protein-atlas/', base).href
  const page = await browser.newPage({viewport: {width: 1280, height: 1000}, reducedMotion: 'reduce'})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await page.goto(lesson + '#tertiary', {waitUntil: 'load'})
    const root = page.locator('#hierarchy-scene')
    const scene = root.locator('.fx-scene')
    const state = () => root.evaluate(el => el.foldViewer.getState())
    const uniqueChains = () => scene.locator('[data-chain-id]').evaluateAll(elements => [...new Set(elements.map(el => el.dataset.chainId))])
    await root.locator('.fx-viewer[data-ready="true"][data-kind="tertiary"]').waitFor()
    assert.equal((await state()).counts.chains, 1)
    assert.equal((await uniqueChains()).length, 1)
    assert.equal(await scene.getAttribute('role'), 'img')
    await checkLayout(page)
    await scene.scrollIntoViewIfNeeded()
    const initial = await state()
    const initialImage = await scene.screenshot({path: 'screenshots/protein-tertiary-3d.png'})
    const box = await scene.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 95, y + 30, {steps: 7})
    await page.mouse.up()
    assert.notDeepEqual((await state()).rotation, initial.rotation, 'Mouse drag rotates the folded chain')
    assert.notDeepEqual(await scene.screenshot(), initialImage, 'Rotation changes the visible folded-chain shape')
    await root.locator('[data-fx-action="reset"]').click()
    assert.deepEqual((await state()).rotation, initial.rotation)
    assert.equal((await state()).zoom, initial.zoom)
    await scene.focus()
    await page.keyboard.press('ArrowRight')
    assert.notDeepEqual((await state()).rotation, initial.rotation, 'Keyboard rotates the folded chain')
    await root.locator('[data-fx-action="zoom-in"]').click()
    assert.ok((await state()).zoom > initial.zoom)
    await page.locator('.stage-picker [data-stage="4"]').click()
    assert.equal((await state()).kind, 'quaternary')
    assert.equal((await state()).counts.chains, 4)
    assert.equal((await uniqueChains()).length, 4)
    const assembled = await state()
    await root.locator('[data-fx-action="explode"]').click()
    assert.notEqual((await state()).exploded, assembled.exploded, 'Subunits can be separated to inspect their arrangement')
    const chainButton = root.locator('[data-fx-chain]').first()
    const id = await chainButton.getAttribute('data-fx-chain')
    await chainButton.click()
    assert.equal((await state()).selectedChain, id)
    await root.locator('[data-fx-action="reset"]').click()
    assert.equal((await state()).selectedChain, assembled.selectedChain)
    assert.equal((await state()).exploded, assembled.exploded)
    assert.deepEqual((await state()).rotation, assembled.rotation)
    await checkLayout(page)
    await scene.screenshot({path: 'screenshots/protein-quaternary-3d.png'})
    // Switching between three interactive hierarchy stages cleans up the previous viewer.
    await page.locator('.stage-picker [data-stage="2"]').click()
    assert.equal(await root.locator('.fx-scene').count(), 0)
    assert.equal(await root.locator('.sx-scene').count(), 1)
    await page.locator('.stage-picker [data-stage="3"]').click()
    assert.equal(await root.locator('.fx-scene').count(), 1)
    assert.equal(await root.locator('.sx-scene').count(), 0)
    await page.locator('.stage-picker [data-stage="4"]').click()
    assert.equal(await root.locator('svg[role="img"]').count(), 1)
    assert.equal((await state()).kind, 'quaternary')
    assert.deepEqual(errors, [])
  } finally { await page.close() }

  const phone = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce'})
  const phoneErrors = []
  phone.on('pageerror', e => phoneErrors.push(e.message))
  try {
    await phone.goto(lesson + '#quaternary', {waitUntil: 'load'})
    const root = phone.locator('#hierarchy-scene')
    const scene = root.locator('.fx-scene')
    const state = () => root.evaluate(el => el.foldViewer.getState())
    await root.locator('.fx-viewer[data-ready="true"][data-kind="quaternary"]').waitFor()
    assert.equal((await state()).counts.chains, 4)
    await scene.scrollIntoViewIfNeeded()
    const box = await scene.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    const cdp = await phone.context().newCDPSession(phone)
    const before = await state()
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 25, y, id: 1}]})
    for (let i = 1; i <= 4; i++) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 25 + i * 18, y: y + i * 5, id: 1}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    assert.notDeepEqual((await state()).rotation, before.rotation, 'One-finger touch rotates the subunits')
    const beforePinch = (await state()).zoom
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 25, y, id: 1}, {x: x + 25, y, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 55, y, id: 1}, {x: x + 55, y, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    assert.ok((await state()).zoom > beforePinch, 'Pinch enlarges the subunits')
    await cdp.detach()
    for (const width of [390, 320]) {
      await phone.setViewportSize({width, height: 844})
      for (const stage of [3, 4]) {
        await phone.locator(`.stage-picker [data-stage="${stage}"]`).click()
        await root.locator('[data-fx-action="reset"]').click()
        await checkLayout(phone)
      }
    }
    await scene.screenshot({path: 'screenshots/protein-quaternary-mobile.png'})
    assert.deepEqual(phoneErrors, [])
  } finally { await phone.close() }
  console.log('PASS fold viewer: tertiary/quaternary, mouse/keyboard/touch rotation, pinch, reset, subunit separation/selection, stage cleanup and 1280/390/320px layouts')
}

module.exports.checkGeometry = checkGeometry
if (require.main === module) {
  if (process.argv.includes('--geometry-only')) checkGeometry()
  else {
    const {chromium} = require('playwright')
    ;(async () => {
      const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']})
      try { await module.exports(browser, new URL(process.argv[2] || 'http://127.0.0.1:8772/')) }
      finally { await browser.close() }
    })().catch(error => {console.error(error); process.exitCode = 1})
  }
}
