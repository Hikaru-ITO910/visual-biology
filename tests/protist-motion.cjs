// Browser checks for the visible teaching behavior, independent of the animation formulas.
const assert = require('node:assert/strict')
const fs = require('node:fs')

const diagramSelector = '#figure > svg.diagram'
const toggleSelector = '#protist-motion-toggle'
const names = {amo: '仮足', chl: '鞭毛'}

async function ready(page, kind, state) {
  await page.locator(`${diagramSelector}[data-motion-kind="${kind}"][data-motion-state="${state}"]`).waitFor({state: 'attached'})
  await page.locator(`${diagramSelector} svg.protist-motion-art`).waitFor({state: 'attached'})
}

async function snapshot(page) {
  return page.locator(diagramSelector).evaluate(svg => {
    const kind = svg.dataset.motionKind
    const art = svg.querySelector('svg.protist-motion-art')
    const attributes = (node, keys) => keys.map(key => node.getAttribute(key))
    const shapeAttributes = ['d', 'cx', 'cy', 'rx', 'ry', 'x', 'y', 'width', 'height', 'r', 'points', 'transform']
    const geometry = node => [node, ...node.querySelectorAll('*')].map(element => [element.localName, ...attributes(element, shapeAttributes)])
    const paths = kind === 'amo' ? art.querySelectorAll('[data-amo-body]') : art.querySelectorAll('[data-chl-flagellum][data-chl-role="main"]')
    const moving = [...paths].map(path => {
      const length = path.getTotalLength(), box = path.getBBox()
      return {
        d: path.getAttribute('d'), transform: path.getAttribute('transform'),
        side: path.getAttribute('data-chl-flagellum'), length,
        bounds: [box.x, box.y, box.width, box.height],
        samples: Array.from({length: 48}, (_, i) => {
          const point = path.getPointAtLength(length * i / 48)
          return [point.x, point.y]
        })
      }
    })
    const markers = [...svg.querySelectorAll('.target[data-part]')].map(marker => ({
      part: Number(marker.dataset.part),
      leader: marker.querySelector('.leader').getAttribute('d'),
      halo: attributes(marker.querySelector('.halo'), ['cx', 'cy']),
      anchor: attributes(marker.querySelector('circle[r="4"]'), ['cx', 'cy']),
      label: attributes(marker.querySelector('.disc'), ['cx', 'cy'])
    }))
    const body = art.querySelector('[data-amo-body]')
    const anchorDistances = body ? [0, 5].map(part => {
      const anchor = markers.find(marker => marker.part === part).anchor.map(Number)
      const length = body.getTotalLength()
      const distances = Array.from({length: 320}, (_, index) => {
        const point = body.getPointAtLength(length * index / 320)
        return Math.hypot(point.x - anchor[0], point.y - anchor[1])
      })
      return [part, Math.min(...distances)]
    }) : []
    const organelles = [...art.querySelectorAll('[data-amo-organelle]')]
    const inside = organelles.map(organelle => {
      const box = organelle.getBBox()
      const point = new DOMPoint(box.x + box.width / 2, box.y + box.height / 2)
        .matrixTransform(organelle.getCTM()).matrixTransform(body.getCTM().inverse())
      return body.isPointInFill(point)
    })
    const edgeNodes = kind === 'amo' ? art.querySelectorAll('[data-amo-outline]') : art.querySelectorAll('[data-chl-flagellum]')
    return {
      kind, moving, markers, inside, anchorDistances,
      frame: art.getAttribute('transform'),
      edges: [...edgeNodes].map(path => ({
        d: path.getAttribute('d'), transform: path.getAttribute('transform'),
        side: path.getAttribute('data-chl-flagellum'), role: path.getAttribute('data-chl-role')
      })),
      clips: [...art.querySelectorAll('[data-amo-clip]')].map(path => path.getAttribute('d')),
      flow: [...art.querySelectorAll('[data-amo-flow]')].map(node => attributes(node, shapeAttributes)),
      fixed: kind === 'amo' ? organelles.map(geometry) : [...art.querySelectorAll('[data-chl-body]')].map(geometry),
      finite: !/NaN|Infinity/.test(art.innerHTML)
    }
  })
}

function startPoint(d) {
  const match = /^\s*M\s*(-?(?:\d+(?:\.\d*)?|\.\d+))(?:\s*,\s*|\s+)(-?(?:\d+(?:\.\d*)?|\.\d+))/.exec(d)
  assert.ok(match, 'Each animated path has a readable starting point')
  return [Number(match[1]), Number(match[2])]
}

function checkGeometry(state) {
  assert.ok(state.finite, 'Animation produces finite SVG coordinates')
  for (const path of state.moving) {
    const [x, y, width, height] = path.bounds
    assert.ok([x, y, width, height, path.length].every(Number.isFinite), 'Animated geometry has finite bounds and length')
    assert.ok(x >= 0 && y >= 0 && x + width <= 724 && y + height <= 724, 'Moving structures remain inside the observation area')
  }
  for (const marker of state.markers) {
    assert.deepEqual(marker.halo.map(Number), marker.anchor.map(Number), 'The highlight follows its visible anchor dot')
    assert.deepEqual(startPoint(marker.leader), marker.anchor.map(Number), 'The teaching leader starts at its visible anchor dot')
  }
  if (state.kind === 'amo') {
    assert.equal(state.moving.length, 1, 'There is one deforming amoeba body')
    assert.ok(state.edges.length >= 2 && state.clips.length, 'The body edge and texture clip are both represented')
    assert.ok(state.edges.every(path => path.d === state.moving[0].d), 'Every visible body contour matches the filled outline')
    assert.ok(state.clips.every(d => d === state.moving[0].d), 'The moving clip exactly follows the filled outline')
    assert.ok(state.fixed.length >= 3 && state.inside.every(Boolean), 'The nucleus and vacuoles remain inside the cell')
    for (const [part, tolerance] of [[0, 65], [5, 25]]) {
      const distance = state.anchorDistances.find(entry => entry[0] === part)[1]
      assert.ok(distance <= tolerance, `Part ${part + 1} stays attached to its moving body region`)
    }
  } else {
    assert.equal(state.moving.length, 2, 'Both flagella are represented')
    assert.equal(state.edges.length, 4, 'Each flagellum keeps its colored shaft and highlight')
    for (const side of ['left', 'right']) {
      const paths = state.edges.filter(path => path.side === side)
      assert.deepEqual(paths.map(path => path.role).sort(), ['highlight', 'main'])
      assert.equal(paths[0].d, paths[1].d, 'A flagellum highlight stays aligned with its shaft')
      for (const path of paths) assert.deepEqual(startPoint(path.d), side === 'left' ? [349, 224] : [375, 224], 'The flagellar base stays attached to the cell')
    }
    assert.ok(state.fixed.length, 'The fixed cell body and organelles are present')
  }
}

async function waitForMotion(page, before) {
  await page.locator(diagramSelector).scrollIntoViewIfNeeded()
  await page.waitForFunction(({selector, before}) => {
    const svg = document.querySelector(selector)
    if (!svg || svg.dataset.motionKind !== before.kind || svg.dataset.motionState !== 'running') return false
    const parts = before.kind === 'amo' ? [0, 5] : [0]
    if (!parts.every(part => svg.querySelector(`.target[data-part="${part}"] .leader`)?.getAttribute('d') !== before.markers.find(marker => marker.part === part).leader)) return false
    const paths = [...svg.querySelectorAll(before.kind === 'amo' ? '[data-amo-body]' : '[data-chl-flagellum][data-chl-role="main"]')]
    return paths.length === before.moving.length && paths.every((path, i) => {
      if (path.getAttribute('d') === before.moving[i].d) return false
      const length = path.getTotalLength()
      return before.moving[i].samples.some((old, j) => {
        const point = path.getPointAtLength(length * j / 48)
        return Math.hypot(point.x - old[0], point.y - old[1]) > .35
      })
    })
  }, {selector: diagramSelector, before}, {timeout: 6000})
  const after = await snapshot(page)
  checkGeometry(after)
  assert.deepEqual(after.fixed, before.fixed, 'Internal organelles keep their structure while the intended parts move')
  assert.equal(after.frame, before.frame, 'The organism is not translated or rotated across the scene')
  assert.deepEqual(after.markers.map(marker => marker.label), before.markers.map(marker => marker.label), 'Numbered teaching labels stay in place')
  assert.notEqual(after.markers[0].leader, before.markers[0].leader, 'The first teaching anchor follows its moving structure')
  if (before.kind === 'amo') {
    assert.equal(after.moving[0].transform, before.moving[0].transform, 'Amoeba movement deforms the outline rather than applying a rigid transform')
    const ratios = state => state.moving[0].samples.map((point, i, samples) => {
      const next = samples[(i + 6) % samples.length]
      return Math.hypot(next[0] - point[0], next[1] - point[1]) / state.moving[0].length
    })
    const previous = ratios(before), next = ratios(after)
    assert.ok(next.some((ratio, i) => Math.abs(ratio - previous[i]) > .000001), 'Pseudopod movement changes the cell shape, not just its size or position')
    assert.notEqual(after.markers.find(marker => marker.part === 5).leader, before.markers.find(marker => marker.part === 5).leader, 'The membrane anchor follows the changed contour')
  } else {
    assert.ok(after.edges.every((path, i) => path.d !== before.edges[i].d), 'Both shafts and highlights bend during playback')
  }
  return after
}

async function checkLayout(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'The page has no horizontal overflow')
  const toggle = await page.locator(toggleSelector).boundingBox()
  assert.ok(toggle && toggle.width >= 44 && toggle.height >= 44, 'Pause/resume has a usable touch target')
  const art = page.locator(`${diagramSelector} svg.protist-motion-art`)
  assert.equal(await art.getAttribute('viewBox'), '0 0 724 724')
  assert.ok(await art.evaluate(svg => {
    const scene = svg.parentElement.getBoundingClientRect(), box = svg.getBoundingClientRect()
    return box.left >= scene.left - 1 && box.right <= scene.right + 1 && box.top >= scene.top - 1 && box.bottom <= scene.bottom + 1
  }), 'The imported art fits the existing diagram coordinate space')
  checkGeometry(await snapshot(page))
}

async function pauseAndExplore(page, kind) {
  await page.locator(toggleSelector).click()
  await ready(page, kind, 'paused')
  assert.equal(await page.locator(toggleSelector).innerText(), '動きを再開')
  const paused = await snapshot(page)
  await page.waitForTimeout(250)
  assert.deepEqual(await snapshot(page), paused, 'Pause freezes the exact current drawing and anchors')
  await page.locator(`${diagramSelector} [data-part="0"] .disc`).click()
  await ready(page, kind, 'paused')
  assert.match(await page.locator('#partInfo h3').innerText(), new RegExp(names[kind]))
  assert.equal(await page.locator(`${diagramSelector} [data-part="0"]`).getAttribute('aria-pressed'), 'true')
  assert.deepEqual(await snapshot(page), paused, 'Selecting a part preserves the paused phase and anchors')
  await page.getByRole('button', {name: '名称を隠す', exact: true}).click()
  await ready(page, kind, 'paused')
  assert.match(await page.locator('#partInfo h3').innerText(), /非表示/)
  assert.deepEqual(await snapshot(page), paused, 'Hiding names preserves the paused phase')
  await page.getByRole('button', {name: '名称を表示', exact: true}).click()
  await ready(page, kind, 'paused')
  assert.deepEqual(await snapshot(page), paused, 'Restoring names preserves the paused phase')
  await page.getByRole('button', {name: '＋', exact: true}).click()
  assert.equal(await page.locator('#zoomValue').innerText(), '125%')
  assert.deepEqual(await snapshot(page), paused, 'Zoom changes the view without advancing the animation')
  await page.getByRole('button', {name: '全体表示', exact: true}).click()
  await checkLayout(page)
  await page.locator('#figure').screenshot({path: `screenshots/${kind}-motion-paused.png`})
  return paused
}

async function paraSnapshot(page) {
  return page.locator(diagramSelector).evaluate(svg => ({
    shafts: [...svg.querySelectorAll('[data-para-shaft]')].map(path => [path.getAttribute('d'), path.getAttribute('transform')]),
    reservoirs: [...svg.querySelectorAll('[data-para-reservoir]')].map(node => ['rx', 'ry', 'transform', 'opacity'].map(key => node.getAttribute(key)))
  }))
}

module.exports = async function checkProtistMotion(browser, base) {
  fs.mkdirSync('screenshots', {recursive: true})
  const lesson = kind => new URL(`simulations/protists.html#${kind}/0`, base).href
  const page = await browser.newPage({viewport: {width: 1440, height: 1040}, reducedMotion: 'no-preference'})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    const paused = {}
    await page.goto(lesson('amo'), {waitUntil: 'load'})
    for (const kind of ['amo', 'chl']) {
      if (kind === 'chl') await page.locator('[data-species="chl"]').click()
      await ready(page, kind, 'running')
      assert.equal(await page.locator(toggleSelector).innerText(), '動きを止める')
      assert.equal(await page.locator('#para-motion-toggle, svg.para-motion-art').count(), 0, 'The paramecium renderer does not leak into the new organisms')
      assert.ok((await page.locator('#protist-motion-note').innerText()).trim().length, 'The educational motion explanation is visible')
      const initial = await snapshot(page)
      checkGeometry(initial)
      await waitForMotion(page, initial)
      paused[kind] = await pauseAndExplore(page, kind)
    }
    await page.locator('[data-species="amo"]').click()
    await ready(page, 'amo', 'paused')
    assert.deepEqual(await snapshot(page), paused.amo, 'Returning to amoeba restores its exact paused phase')
    await page.locator(toggleSelector).click()
    await ready(page, 'amo', 'running')
    await waitForMotion(page, paused.amo)
    await page.locator('[data-species="chl"]').click()
    await ready(page, 'chl', 'paused')
    assert.deepEqual(await snapshot(page), paused.chl, 'Resuming amoeba does not resume or reset Chlamydomonas')

    await page.locator('[data-species="para"]').click()
    await page.locator(`${diagramSelector}[data-motion-state="running"] svg.para-motion-art`).waitFor()
    assert.equal(await page.locator(toggleSelector).count(), 0)
    const paraBefore = await paraSnapshot(page)
    assert.ok(paraBefore.shafts.length >= 150 && paraBefore.reservoirs.length === 2, 'The existing paramecium animation remains intact')
    await page.locator(diagramSelector).scrollIntoViewIfNeeded()
    await page.waitForFunction(({selector, before}) => {
      const shafts = [...document.querySelectorAll(`${selector} [data-para-shaft]`)].map(path => [path.getAttribute('d'), path.getAttribute('transform')])
      return JSON.stringify(shafts) !== JSON.stringify(before.shafts)
    }, {selector: diagramSelector, before: paraBefore}, {timeout: 5000})
    await page.locator('#para-motion-toggle').click()
    await page.locator(`${diagramSelector}[data-motion-state="paused"]`).waitFor()
    const paraPaused = await paraSnapshot(page)
    await page.locator('[data-species="amo"]').click()
    await ready(page, 'amo', 'running')
    await waitForMotion(page, await snapshot(page))
    await page.locator('[data-species="chl"]').click()
    await ready(page, 'chl', 'paused')
    assert.deepEqual(await snapshot(page), paused.chl, 'Each organism retains its own playback choice')
    await page.locator('[data-species="para"]').click()
    await page.locator(`${diagramSelector}[data-motion-state="paused"] svg.para-motion-art`).waitFor()
    assert.deepEqual(await paraSnapshot(page), paraPaused, 'Paramecium retains its own paused phase after visiting both new organisms')
    assert.deepEqual(errors, [])
  } finally { await page.close() }

  for (const kind of ['amo', 'chl']) {
    const phone = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'no-preference'})
    const phoneErrors = []
    phone.on('pageerror', error => phoneErrors.push(error.message))
    try {
      await phone.goto(lesson(kind), {waitUntil: 'load'})
      await ready(phone, kind, 'running')
      await waitForMotion(phone, await snapshot(phone))
      await phone.locator(toggleSelector).tap()
      await ready(phone, kind, 'paused')
      const paused = await snapshot(phone)
      await phone.waitForTimeout(250)
      assert.deepEqual(await snapshot(phone), paused, 'A phone tap freezes the exact visible frame')
      for (const width of [390, 320]) {
        await phone.setViewportSize({width, height: 844})
        await checkLayout(phone)
      }
      await phone.locator('#figure').screenshot({path: `screenshots/${kind}-motion-mobile.png`})
      await phone.locator(toggleSelector).tap()
      await ready(phone, kind, 'running')
      await waitForMotion(phone, paused)
      assert.deepEqual(phoneErrors, [])
    } finally { await phone.close() }
  }

  const reduced = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'})
  try {
    await reduced.goto(lesson('amo'), {waitUntil: 'load'})
    for (const kind of ['amo', 'chl']) {
      if (kind === 'chl') await reduced.locator('[data-species="chl"]').click()
      await ready(reduced, kind, 'paused')
      const paused = await snapshot(reduced)
      await reduced.waitForTimeout(250)
      assert.deepEqual(await snapshot(reduced), paused, 'Reduced motion initially presents a static diagram for each organism')
      await reduced.locator(toggleSelector).click()
      await ready(reduced, kind, 'running')
      await waitForMotion(reduced, paused)
    }
  } finally { await reduced.close() }

  for (const [kind, asset] of [['amo', 'amo'], ['chl', 'chlProto']]) {
    const fallback = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'no-preference'})
    const fallbackErrors = []
    fallback.on('pageerror', error => fallbackErrors.push(error.message))
    try {
      await fallback.route(`**/new-art/${asset}.svg*`, route => route.request().resourceType() === 'fetch' ? route.abort('failed') : route.continue())
      await fallback.goto(lesson(kind), {waitUntil: 'load'})
      await fallback.locator(`${diagramSelector}[data-motion-state="error"]`).waitFor({state: 'attached'})
      assert.ok(await fallback.locator(toggleSelector).isDisabled(), 'An unavailable animation does not present an active playback button')
      assert.equal(await fallback.locator('svg.protist-motion-art').count(), 0, 'An unsuccessful inline load does not cover the static fallback')
      const image = fallback.locator(`${diagramSelector} > image`)
      await image.waitFor({state: 'attached'})
      assert.ok(await image.evaluate(async element => {
        const original = new Image()
        original.src = element.href.baseVal
        await original.decode()
        return original.naturalWidth > 0
      }), 'The original static diagram remains readable when animation cannot load')
      assert.match(await fallback.locator('#protist-motion-note').innerText(), /静止図/)
      assert.deepEqual(fallbackErrors, [])
    } finally { await fallback.close() }
  }
  console.log('PASS protist motion: nonrigid amoeba and matching clip, two anchored flagella, fixed organelles, moving teaching anchors, independent exact pause/resume, 1440/390/320px layouts, touch controls, reduced motion and static fallbacks')
}

if (require.main === module) {
  const {chromium} = require('playwright')
  ;(async () => {
    const browser = await chromium.launch()
    try { await module.exports(browser, new URL(process.argv[2] || process.env.SITE_URL || 'http://127.0.0.1:8766/')) }
    finally { await browser.close() }
  })().catch(error => {console.error(error); process.exitCode = 1})
}
