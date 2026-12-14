// Scientific geometry and real input checks for the atom-level secondary models.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const geometry = require('../simulations/protein-atlas/secondary-geometry.js')

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
const subtract = (a, b) => a.map((v, i) => v - b[i])
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
const norm = a => Math.hypot(...a)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dihedral = (a, b, c, d) => {
  const b0 = subtract(a, b), b1 = subtract(c, b), b2 = subtract(d, c)
  const unit = b1.map(v => v / norm(b1))
  const v = b0.map((n, i) => n - dot(b0, unit) * unit[i])
  const w = b2.map((n, i) => n - dot(b2, unit) * unit[i])
  return Math.atan2(dot(cross(unit, v), w), dot(v, w)) * 180 / Math.PI
}
const angle = (a, middle, b) => {
  const u = subtract(a, middle), v = subtract(b, middle)
  return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (norm(u) * norm(v))))) * 180 / Math.PI
}

function checkGeometry() {
  for (const kind of ['alpha', 'beta']) {
    const model = geometry.build(kind)
    const atoms = new Map(model.atoms.map(a => [a.id, a]))
    assert.equal(atoms.size, model.atoms.length, 'Atom identifiers are unique')
    for (const atom of atoms.values()) {
      assert.equal(atom.pos.length, 3)
      assert.ok(atom.pos.every(Number.isFinite), 'All atoms have finite 3D coordinates')
    }
    const bond = (a, b) => model.bonds.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a))
    function checkBond(a, b, expected, tolerance = .08) {
      assert.ok(bond(a, b), `${kind}: missing covalent bond ${a}–${b}`)
      assert.ok(Math.abs(distance(atoms.get(a).pos, atoms.get(b).pos) - expected) < tolerance,
        `${kind}: covalent geometry for ${a}–${b}`)
    }
    for (const chain of model.chains) {
      for (let i = 0; i < chain.residues.length; i++) {
        const r = chain.residues[i]
        checkBond(r.N, r.CA, 1.458)
        checkBond(r.CA, r.C, 1.525)
        checkBond(r.C, r.O, 1.231)
        checkBond(r.N, r.H, 1.01, .12)
        checkBond(r.CA, r.HA, 1.09, .12)
        assert.equal(bond(r.C, r.O).order, 2, 'Carbonyl C=O has a double bond')
        assert.ok(bond(r.CA, r.R), 'R represents the side chain attached to Cα')
        if (i) {
          const previous = chain.residues[i - 1]
          checkBond(previous.C, r.N, 1.329)
          const positions = names => names.map(id => atoms.get(id).pos)
          const phi = dihedral(...positions([previous.C, r.N, r.CA, r.C]))
          const omega = dihedral(...positions([previous.CA, previous.C, r.N, r.CA]))
          assert.ok(Math.abs(Math.abs(omega) - 180) < 10, 'Peptide bonds use trans geometry')
          assert.ok(kind === 'alpha' ? phi > -80 && phi < -35 : phi > -160 && phi < -80,
            `${kind}: phi supports the intended chirality (${phi.toFixed(1)}°)`)
        }
        if (i < chain.residues.length - 1) {
          const next = chain.residues[i + 1]
          const psi = dihedral(...[r.N, r.CA, r.C, next.N].map(id => atoms.get(id).pos))
          assert.ok(kind === 'alpha' ? psi > -70 && psi < -20 : psi > 80 && psi < 170,
            `${kind}: psi supports the intended secondary structure (${psi.toFixed(1)}°)`)
        }
      }
    }
    assert.ok(model.hbonds.length >= 4, `${kind}: several stabilizing hydrogen bonds are visible`)
    for (const hbond of model.hbonds) {
      const oxygen = atoms.get(hbond.a), hydrogen = atoms.get(hbond.b), nitrogen = atoms.get(hbond.donorN)
      assert.equal(oxygen.element, 'O', 'Hydrogen bond acceptor is carbonyl O')
      assert.equal(hydrogen.element, 'H', 'Hydrogen bond ends at an explicit H')
      assert.equal(nitrogen.element, 'N', 'Hydrogen donor belongs to main-chain N–H')
      assert.ok(bond(hydrogen.id, nitrogen.id), 'The donor H is bonded to N')
      const on = distance(oxygen.pos, nitrogen.pos)
      assert.ok(on > 2.4 && on < 3.6, `${kind}: plausible O···N distance (${on.toFixed(3)} Å)`)
      const nho = angle(nitrogen.pos, hydrogen.pos, oxygen.pos)
      assert.ok(nho > 125, `${kind}: donor points toward acceptor (${nho.toFixed(1)}°)`)
      if (kind === 'alpha') {
        assert.equal(nitrogen.chain, oxygen.chain)
        assert.equal(nitrogen.residue - oxygen.residue, 4, 'α-helix joins C=O(i) to H–N(i+4)')
      } else {
        assert.notEqual(nitrogen.chain, oxygen.chain, 'β-sheet hydrogen bonds run between strands')
      }
    }
    if (kind === 'alpha') {
      assert.equal(model.chains.length, 1)
    } else {
      assert.equal(model.chains.length, 2)
      const directions = model.chains.map(c => subtract(atoms.get(c.residues.at(-1).CA).pos, atoms.get(c.residues[0].CA).pos))
      assert.ok(dot(directions[0], directions[1]) / (norm(directions[0]) * norm(directions[1])) < -.9,
        'β strands run in opposing N→C directions')
    }
  }
  console.log('PASS secondary geometry: covalent lengths, carbonyl double bonds, main-chain hydrogen bonds, alpha i→i+4 and antiparallel beta strands')
}

async function checkLayout(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'No horizontal overflow')
  const metrics = await page.locator('.sx-scene').evaluate(svg => {
    const box = svg.getBoundingClientRect()
    const labels = [...svg.querySelectorAll('[data-atom-id] text')]
    const fontPixels = labels.map(text => {
      const matrix = text.getScreenCTM()
      return parseFloat(getComputedStyle(text).fontSize) * Math.hypot(matrix.a, matrix.b)
    })
    const atomsFit = [...svg.querySelectorAll('[data-atom-id]')].every(atom => {
      const b = atom.getBoundingClientRect()
      return b.left >= box.left - 6 && b.right <= box.right + 6 && b.top >= box.top - 6 && b.bottom <= box.bottom + 6
    })
    return {width: box.width, height: box.height, labels: labels.length, minFont: Math.min(...fontPixels), atomsFit}
  })
  assert.ok(metrics.width >= 220 && metrics.height >= 350, 'Secondary model has a usable observation area')
  assert.ok(metrics.labels > 30, 'Individual atom labels are rendered')
  assert.ok(metrics.minFont >= 11, `Atom letters remain readable (${metrics.minFont}px)`)
  assert.ok(metrics.atomsFit, 'Initial/reset view includes all atomic labels without clipping')
}

module.exports = async function checkSecondary(browser, base) {
  checkGeometry()
  fs.mkdirSync('screenshots', {recursive: true})
  const url = new URL('simulations/protein-atlas/#secondary', base).href
  const desktop = await browser.newPage({viewport: {width: 1280, height: 1000}, reducedMotion: 'reduce'})
  const errors = []
  desktop.on('pageerror', e => errors.push(e.message))
  try {
    await desktop.goto(url, {waitUntil: 'load'})
    const root = desktop.locator('#hierarchy-scene')
    const scene = root.locator('.sx-scene')
    const state = () => root.evaluate(el => el.secondaryViewer.getState())
    await root.locator('.sx-viewer[data-ready="true"][data-kind="alpha"]').waitFor()
    await scene.locator('[data-atom-id]').first().waitFor()
    assert.equal((await state()).kind, 'alpha')
    assert.equal(await scene.getAttribute('role'), 'img')
    assert.match(await scene.getAttribute('aria-label'), /α|ヘリックス/)
    for (const element of ['C', 'N', 'O', 'H', 'R']) {
      assert.ok(await root.locator(`[data-atom-id][data-element="${element}"]`).count() > 0, `Visible ${element} atoms / groups`)
    }
    assert.ok(await root.locator('[data-bond-order="2"]').count() >= 10, 'Carbonyl double bonds appear')
    assert.ok(await root.locator('[data-hbond]').count() >= 4, 'Hydrogen bonds appear')
    await checkLayout(desktop)
    await scene.scrollIntoViewIfNeeded()
    const initial = await state()
    const initialImage = await scene.screenshot({path: 'screenshots/protein-secondary-alpha.png'})
    const box = await scene.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await desktop.mouse.move(x, y)
    await desktop.mouse.down()
    await desktop.mouse.move(x + 90, y + 35, {steps: 8})
    await desktop.mouse.up()
    assert.notDeepEqual((await state()).rotation, initial.rotation, 'Dragging rotates the atomic model')
    assert.notDeepEqual(await scene.screenshot(), initialImage, 'Rotation visibly changes atom positions')
    await root.locator('[data-sx-action="reset"]').click()
    assert.deepEqual((await state()).rotation, initial.rotation, 'Reset restores the initial orientation')
    assert.equal((await state()).zoom, initial.zoom)
    await scene.focus()
    await desktop.keyboard.press('ArrowLeft')
    assert.notDeepEqual((await state()).rotation, initial.rotation, 'Arrow keys rotate')
    await root.locator('[data-sx-action="zoom-in"]').click()
    assert.ok((await state()).zoom > initial.zoom, 'Explicit zoom control enlarges the model')
    await root.locator('[data-sx-action="reset"]').click()
    await root.locator('[data-sx-action="focus-bond"]').click()
    assert.notEqual((await state()).hbondFocus, null, 'One hydrogen bond can be followed in context')
    const ribbonBefore = (await state()).ribbon
    await root.locator('[data-sx-action="ribbon"]').click()
    assert.equal((await state()).ribbon, !ribbonBefore, 'Ribbon can be hidden to inspect atomic bonds')
    await desktop.locator('[data-secondary="beta"]').click()
    assert.equal((await state()).kind, 'beta')
    assert.match(await scene.getAttribute('aria-label'), /β|シート/)
    assert.ok((await state()).counts.hbonds >= 4)
    await root.locator('[data-sx-action="reset"]').click()
    await checkLayout(desktop)
    await scene.screenshot({path: 'screenshots/protein-secondary-beta.png'})
    // Destroying and restoring the secondary panel must create only one live scene.
    await desktop.locator('.stage-picker [data-stage="3"]').click()
    await desktop.locator('.stage-picker [data-stage="2"]').click()
    assert.equal(await desktop.locator('.sx-scene').count(), 1)
    assert.deepEqual(errors, [])
  } finally { await desktop.close() }

  const phone = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce'})
  const phoneErrors = []
  phone.on('pageerror', e => phoneErrors.push(e.message))
  try {
    await phone.goto(url, {waitUntil: 'load'})
    const root = phone.locator('#hierarchy-scene')
    const scene = root.locator('.sx-scene')
    const state = () => root.evaluate(el => el.secondaryViewer.getState())
    await root.locator('.sx-viewer[data-ready="true"]').waitFor()
    await scene.scrollIntoViewIfNeeded()
    const box = await scene.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const cdp = await phone.context().newCDPSession(phone)
    const before = await state()
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 30, y, id: 1}]})
    for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 30 + i * 15, y: y + i * 4, id: 1}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    assert.notDeepEqual((await state()).rotation, before.rotation, 'One-finger touch rotates the secondary model')
    const beforePinch = (await state()).zoom
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x - 25, y, id: 1}, {x: x + 25, y, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x - 55, y, id: 1}, {x: x + 55, y, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    assert.ok((await state()).zoom > beforePinch, 'Two-finger pinch enlarges the secondary model')
    await cdp.detach()
    for (const width of [390, 320]) {
      await phone.setViewportSize({width, height: 844})
      for (const kind of ['alpha', 'beta']) {
        await phone.locator(`[data-secondary="${kind}"]`).click()
        await root.locator('[data-sx-action="reset"]').click()
        assert.equal((await state()).kind, kind)
        await checkLayout(phone)
      }
    }
    await scene.screenshot({path: 'screenshots/protein-secondary-mobile.png'})
    assert.deepEqual(phoneErrors, [])
  } finally { await phone.close() }
  console.log('PASS secondary viewer: explicit atom labels and double bonds, alpha/beta, mouse/keyboard/touch rotation, pinch, reset, bond focus, ribbon and 1280/390/320px layouts')
}

module.exports.checkGeometry = checkGeometry

if (require.main === module) {
  if (process.argv.includes('--geometry-only')) {
    checkGeometry()
  } else {
    const {chromium} = require('playwright')
    ;(async () => {
      const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']})
      try { await module.exports(browser, new URL(process.argv[2] || 'http://127.0.0.1:8772/')) }
      finally { await browser.close() }
    })().catch(error => {console.error(error); process.exitCode = 1})
  }
}
