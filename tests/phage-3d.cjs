// Exercise the restored teaching model through visible controls and rendered frames.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const partNames = ['全体', '頭部', '首部', '尾部', '基盤', '長尾繊維']
const partsSelector = 'nav[aria-label="観察部位"] button'

async function ready(page) {
  await page.locator('#loading').waitFor({state: 'detached', timeout: 60000})
  await page.locator('#still').waitFor({state: 'detached'})
  const canvas = page.locator('#scene canvas')
  await canvas.waitFor({state: 'visible'})
  assert.ok(await canvas.evaluate(element => element.width > 200 && element.height > 200), 'The interactive canvas has a usable drawing buffer')
  assert.deepEqual(await page.locator(partsSelector).allTextContents(), partNames)
  assert.equal(await page.locator(partsSelector).first().getAttribute('aria-pressed'), 'true')
  assert.match(await page.locator('#title').innerText(), /T4ファージ/)
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false')
}

async function viewFrame(page, file) {
  const canvas = page.locator('#scene canvas')
  await canvas.scrollIntoViewIfNeeded()
  // Allow the renderer to finish a detailed frame after a gesture. Crop out
  // the HUD, focus outline, scale bar and controls so their text cannot make
  // a broken rotation/zoom test appear to pass.
  await page.waitForTimeout(260)
  const box = await canvas.boundingBox()
  assert.ok(box && box.width > 200 && box.height > 250, 'The model has visible space for observation')
  const clip = {
    x: box.x + 12, y: box.y + 60,
    width: box.width - 24, height: box.height - 132
  }
  return page.screenshot({clip, ...(file ? {path: file} : {})})
}

async function visibleScale(page) {
  const nm = Number.parseFloat(await page.locator('#nm').innerText())
  const ruler = await page.locator('#ruler').boundingBox()
  assert.ok(nm > 0 && ruler && ruler.width > 0, 'The displayed nanometre ruler is readable')
  return ruler.width / nm
}

async function checkLayout(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'The model page has no horizontal overflow')
  const canvas = await page.locator('#scene canvas').boundingBox()
  assert.ok(canvas && canvas.width >= 280 && canvas.height >= 400, 'The phone retains a usable observation area')
  for (const selector of ['#play', '#more', '#less', '#reset']) {
    const button = await page.locator(selector).boundingBox()
    assert.ok(button && button.width >= 40 && button.height >= 40, 'Model controls remain usable on a phone')
  }
}

function collectErrors(page, base) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    const url = new URL(response.url())
    if (url.origin === base.origin && response.status() >= 400) errors.push(response.status() + ' ' + url.pathname)
  })
  return errors
}

async function checkAssets(responses, lesson) {
  for (const [name, pending] of responses) {
    const response = await pending
    assert.ok(response.ok(), name + ' loads successfully')
    assert.equal(new URL(response.url()).href, new URL(name, lesson).href, name + ' comes from the restored local model')
    const received = await response.body()
    const original = fs.readFileSync(path.join(__dirname, '../simulations/t4-3d', name))
    assert.ok(received.equals(original), name + ' contains the restored model data, not an HTML fallback or placeholder')
  }
}

module.exports = async function checkPhage3D(browser, base) {
  fs.mkdirSync('screenshots', {recursive: true})
  const lesson = new URL('simulations/t4-3d/', base)
  const prefix = base.hostname === '127.0.0.1' || base.hostname === 'localhost' ? 'review-' : 'public-'
  const page = await browser.newPage({viewport: {width: 1440, height: 1040}, reducedMotion: 'reduce'})
  const errors = collectErrors(page, base)
  try {
    await page.goto(new URL('index.html', base).href, {waitUntil: 'load'})
    const card = page.locator('#cards article').filter({has: page.getByRole('heading', {name: '見えるウイルス', exact: true})})
    const entry = card.getByRole('button', {name: '3Dで観察する', exact: true})
    await entry.waitFor()
    const responses = ['surface.dat', 'dna.bin'].map(name => [name,
      page.waitForResponse(response => response.url() === new URL(name, lesson).href, {timeout: 60000})])
    await entry.click()
    await page.waitForURL(url => url.origin === lesson.origin && url.pathname === lesson.pathname)
    await ready(page)
    await checkAssets(responses, lesson)
    const canvas = page.locator('#scene canvas')
    const parts = page.locator(partsSelector)

    for (let index = 1; index < partNames.length; index++) {
      await parts.nth(index).click()
      assert.equal(await parts.nth(index).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator(partsSelector + '[aria-pressed="true"]').count(), 1)
      assert.ok((await page.locator('#title').innerText()).length > 1)
      assert.ok((await page.locator('#text').innerText()).length > 20)
    }

    await page.locator('#reset').click()
    const whole = await viewFrame(page, 'screenshots/' + prefix + 'phage-3d-whole.png')
    const baseScale = await visibleScale(page)
    const box = await canvas.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 90, y + 35, {steps: 7})
    await page.mouse.up()
    const rotated = await viewFrame(page)
    assert.notDeepEqual(rotated, whole, 'Dragging changes the rendered three-dimensional view')
    await page.locator('#reset').click()
    assert.equal(await parts.first().getAttribute('aria-pressed'), 'true')
    assert.notDeepEqual(await viewFrame(page), rotated, 'Reset returns from the rotated view')
    assert.ok(Math.abs((await visibleScale(page)) / baseScale - 1) < .01, 'Reset restores the original displayed scale')
    await canvas.focus()
    const beforeKeyboard = await viewFrame(page)
    await page.keyboard.press('ArrowRight')
    assert.notDeepEqual(await viewFrame(page), beforeKeyboard, 'Arrow keys rotate the model')

    await page.locator('#reset').click()
    await page.locator('#more').click()
    assert.ok(await visibleScale(page) > baseScale * 1.15, 'Zoom in changes the visible scale')
    assert.notDeepEqual(await viewFrame(page), whole, 'Zoom in changes the rendered model size')
    await page.locator('#less').click()
    assert.ok(Math.abs((await visibleScale(page)) / baseScale - 1) < .01, 'Zoom out reverses one zoom-in step')

    await parts.nth(1).click()
    const intactHead = await viewFrame(page)
    await page.locator('#cut').check()
    await page.locator('#dnaModes').waitFor({state: 'visible'})
    const dnaModes = page.locator('#dnaModes button')
    assert.deepEqual(await dnaModes.allTextContents(), ['収納の様子', '内部の断面'])
    assert.match(await page.locator('#title').innerText(), /二本鎖DNA/)
    assert.equal(await dnaModes.first().getAttribute('aria-pressed'), 'true')
    const packing = await viewFrame(page)
    assert.notDeepEqual(packing, intactHead, 'Hiding the front half reveals the packed DNA')
    await dnaModes.nth(1).click()
    assert.equal(await dnaModes.nth(1).getAttribute('aria-pressed'), 'true')
    assert.match(await page.locator('#text').innerText(), /DNAの手前側も隠/)
    assert.notDeepEqual(await viewFrame(page, 'screenshots/' + prefix + 'phage-3d-dna-section.png'), packing, 'The DNA section mode visibly opens the interior')
    await page.locator('#cut').uncheck()
    await page.locator('#dnaModes').waitFor({state: 'hidden'})

    await parts.nth(3).click()
    const sheath = await viewFrame(page)
    await page.locator('#tube').check()
    assert.ok(await page.locator('#tube').isChecked())
    assert.notDeepEqual(await viewFrame(page), sheath, 'Removing the sheath exposes a different tail structure')
    await page.locator('#tube').uncheck()
    await parts.first().click()
    const withFibres = await viewFrame(page)
    await page.locator('#fib').uncheck()
    assert.notDeepEqual(await viewFrame(page), withFibres, 'The long tail fibres can be hidden')
    await page.locator('#fib').check()

    await page.locator('#play').click()
    assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('#play').innerText(), '停止')
    const spinning = await viewFrame(page)
    assert.notDeepEqual(await viewFrame(page), spinning, 'Automatic rotation advances the visible model')
    await page.locator('#play').click()
    assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false')
    const stopped = await viewFrame(page)
    assert.deepEqual(await viewFrame(page), stopped, 'Stopping automatic rotation freezes the camera')
    await page.locator('#reset').click()
    assert.ok(await page.locator('#fib').isChecked())
    assert.equal(await page.locator('#cut').isChecked(), false)
    assert.equal(await page.locator('#tube').isChecked(), false)
    assert.equal(await parts.first().getAttribute('aria-pressed'), 'true')
    assert.ok(Math.abs((await visibleScale(page)) / baseScale - 1) < .01)

    await page.goto(new URL('simulations/viruses.html', base).href, {waitUntil: 'load'})
    const fromAtlas = page.getByRole('link', {name: '3Dで観察する', exact: true})
    assert.equal(new URL(await fromAtlas.getAttribute('href'), page.url()).href, lesson.href)
    await fromAtlas.click()
    await page.waitForURL(url => url.origin === lesson.origin && url.pathname === lesson.pathname)
    await ready(page)
    assert.deepEqual(errors, [])
  } finally { await page.close() }

  const phone = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce'})
  const phoneErrors = collectErrors(phone, base)
  try {
    await phone.goto(lesson.href, {waitUntil: 'load'})
    await ready(phone)
    const canvas = phone.locator('#scene canvas')
    const beforeTouch = await viewFrame(phone)
    const box = await canvas.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const cdp = await phone.context().newCDPSession(phone)
    try {
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 35, y, id: 1}]})
      for (let step = 1; step <= 5; step++) {
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 35 + step * 16, y: y + step * 5, id: 1}]})
      }
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
      assert.notDeepEqual(await viewFrame(phone), beforeTouch, 'One-finger touch rotates the model on a phone')
      const beforePinch = await visibleScale(phone)
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 28, y, id: 1}, {x: x + 28, y, id: 2}]})
      for (let step = 1; step <= 4; step++) {
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 28 - step * 8, y, id: 1}, {x: x + 28 + step * 8, y, id: 2}]})
      }
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
      assert.ok(await visibleScale(phone) > beforePinch * 1.3, 'A two-finger pinch enlarges the model without zooming the page')
    } finally { await cdp.detach() }
    await phone.locator('#reset').tap()
    for (const width of [390, 320]) {
      await phone.setViewportSize({width, height: 844})
      await checkLayout(phone)
      await phone.locator('#cut').check()
      await phone.locator('#dnaModes').waitFor({state: 'visible'})
      await checkLayout(phone)
      await phone.locator('#dnaModes button').nth(1).tap()
      assert.equal(await phone.locator('#dnaModes button').nth(1).getAttribute('aria-pressed'), 'true')
      await phone.locator('#scene').screenshot({path: 'screenshots/' + prefix + 'phage-3d-mobile-' + width + '.png'})
      await phone.locator('#reset').tap()
    }
    assert.deepEqual(phoneErrors, [])
  } finally { await phone.close() }
  console.log('PASS phage 3D: homepage and virus-atlas entries, exact local surface/DNA data, six parts, visible mouse/keyboard/touch rotation, pinch, zoom/reset, DNA packing/section, sheath and fibre controls, automatic rotation/stop, 390/320px layouts')
}

if (require.main === module) {
  const {chromium} = require('playwright')
  ;(async () => {
    const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']})
    try { await module.exports(browser, new URL(process.argv[2] || process.env.SITE_URL || 'http://127.0.0.1:8766/')) }
    finally { await browser.close() }
  })().catch(error => {console.error(error); process.exitCode = 1})
}
