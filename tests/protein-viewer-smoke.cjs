// Component checks for a page already served by the local/CI HTTP server.
// Usage from the page-level test:
//   await require('./protein-viewer-smoke.cjs')(page)
// Expected entry page: /simulations/protein-atlas/
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

module.exports = async function checkProteinViewer(page, options = {}) {
  const root = page.locator('#protein-explorer')
  const shots = options.screenshotDir || 'screenshots'
  fs.mkdirSync(shots, {recursive: true})
  const errors = []
  const recordError = error => errors.push(error.message)
  page.on('pageerror', recordError)
  const state = () => root.evaluate(el => el.proteinExplorer.getState())
  const waitReady = async (protein, style) => {
    await page.waitForFunction(({protein, style}) => {
      const el = document.querySelector('#protein-explorer')
      return el && (el.dataset.error || (el.dataset.ready === 'true' && el.dataset.protein === protein && (!style || el.dataset.style === style)))
    }, {protein, style}, {timeout: 45000})
    assert.equal(await root.getAttribute('data-error'), '', await root.locator('.px-status').textContent())
    assert.equal(await root.getAttribute('data-ready'), 'true')
  }
  try {
    await page.locator('[data-mode="molecules"]').click()
    await waitReady('hemoglobin', 'cartoon')
    const hb = await state()
    assert.equal(hb.stats.pdb, '4HHB')
    assert.equal(hb.stats.residues, 574)
    assert.equal(hb.stats.hemes, 4)
    assert.deepEqual(Object.fromEntries(hb.stats.chains.map(c => [c.id, c.residues])), {A:141, C:141, B:146, D:146})
    assert.equal(hb.spinning, false)
    const canvas = root.locator('.px-canvas')
    await canvas.scrollIntoViewIfNeeded()
    const beforeImage = await canvas.screenshot({path:path.join(shots, 'protein-hemoglobin.png')})
    const box = await canvas.boundingBox()
    await page.mouse.move(box.x + box.width * .4, box.y + box.height * .45)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * .66, box.y + box.height * .64, {steps: 10})
    await page.mouse.up()
    assert.notDeepEqual((await state()).view, hb.view, 'Dragging must change the 3D camera')
    assert.notDeepEqual(await canvas.screenshot(), beforeImage, 'Dragging must visibly redraw the molecular model')
    await canvas.focus()
    const keyBefore = (await state()).view
    await page.keyboard.press('ArrowLeft')
    assert.notDeepEqual((await state()).view, keyBefore, 'Keyboard rotation must work')
    const zoomBefore = (await state()).view
    await root.locator('.px-settings summary').click()
    await root.locator('[data-action="zoom-in"]').click()
    assert.notDeepEqual((await state()).view, zoomBefore, 'Explicit zoom control must work')
    await root.locator('[data-px="chain"]').selectOption('A')
    await waitReady('hemoglobin', 'cartoon')
    assert.equal(await root.getAttribute('data-displayed-residues'), '141')
    assert.equal((await state()).chain, 'A')
    await root.locator('[data-action="reset"]').click()
    await waitReady('hemoglobin', 'cartoon')
    assert.equal((await state()).chain, 'all')
    assert.equal(await root.getAttribute('data-displayed-residues'), '574')
    assert.deepEqual((await state()).view, hb.view, 'Reset restores the original whole-molecule view')
    await root.locator('[data-action="spin"]').click()
    assert.equal((await state()).spinning, true)
    await root.locator('[data-action="spin"]').click()
    assert.equal((await state()).spinning, false)
    await root.locator('[data-action="feature"]').click()
    await waitReady('hemoglobin', 'cartoon')
    assert.equal((await state()).feature, false)
    await root.locator('[data-action="feature"]').click()
    await waitReady('hemoglobin', 'cartoon')
    for (const representation of ['atoms', 'surface', 'cartoon']) {
      await root.locator('[data-style="' + representation + '"]').click()
      await waitReady('hemoglobin', representation)
      assert.equal((await state()).stats.residues, 574)
    }
    await root.locator('[data-protein="amylase"]').click()
    await waitReady('amylase', 'cartoon')
    const amylase = await state()
    assert.equal(amylase.stats.pdb, '1SMD')
    assert.equal(amylase.stats.residues, 496, 'The modified PCA first residue must count in the polymer')
    assert.deepEqual(amylase.stats.chains, [{id:'A',residues:496}])
    assert.equal(amylase.stats.hemes, 0)
    assert.equal(await root.locator('[data-px="chain"]').isDisabled(), true)
    await canvas.screenshot({path:path.join(shots, 'protein-amylase.png')})
    for (const representation of ['atoms', 'surface']) {
      await root.locator('[data-style="' + representation + '"]').click()
      await waitReady('amylase', representation)
    }
    // A user can switch molecules while a surface is being calculated.
    await root.locator('[data-style="cartoon"]').click()
    await waitReady('amylase', 'cartoon')
    await root.evaluate(el => {
      el.querySelector('[data-style="surface"]').click()
      el.querySelector('[data-protein="hemoglobin"]').click()
    })
    await waitReady('hemoglobin', 'cartoon')
    assert.equal((await state()).stats.pdb, '4HHB')
    assert.equal((await state()).stats.hemes, 4)
    assert.deepEqual(errors, [], 'No uncaught errors during molecular-viewer interaction')
    console.log('PASS protein viewer: real Hb/amylase data, 3 styles, rotation/zoom, chain isolation, reset, features and surface-switch race')
  } finally {
    page.off('pageerror', recordError)
  }
}
