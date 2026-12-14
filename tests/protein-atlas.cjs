// End-to-end lesson checks: navigation, hierarchy, real molecular data, and touch input.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const checkViewer=require('./protein-viewer-smoke.cjs')
const checkCanvasFallback=require('./protein-canvas.cjs')
const checkSecondary=require('./protein-secondary.cjs')
const checkFold=require('./protein-fold.cjs')
const base=new URL(process.argv[2]||'http://127.0.0.1:8772/')
const lesson=new URL('simulations/protein-atlas/',base).href
const stageNames=['一次構造','二次構造','三次構造','四次構造']
async function checkLayout(page){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow')
}
async function waitModel(page,protein){
  await page.waitForFunction(id=>{
    const el=document.querySelector('#protein-explorer')
    return el&&(el.dataset.error||(el.dataset.ready==='true'&&el.dataset.protein===id))
  },protein,{timeout:45000})
  assert.equal(await page.locator('#protein-explorer').getAttribute('data-error'),'')
}
async function run(){
  fs.mkdirSync('screenshots',{recursive:true})
  const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(new URL(r.url()).origin===base.origin&&r.status()>=400)errors.push(r.status()+' '+r.url())})
    await page.goto(base.href,{waitUntil:'load'})
    const card=page.locator('#cards .item').filter({has:page.getByRole('heading',{name:'見えるタンパク質',exact:true})})
    assert.match(await card.innerText(),/公開教材/)
    await card.getByRole('button',{name:'構造を観察する →',exact:true}).click()
    await page.waitForURL(lesson)
    assert.match(await page.title(),/見えるタンパク質/)
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://mieru-biology.github.io/simulations/protein-atlas/')
    for(let i=1;i<=4;i++){
      const button=page.locator('.stage-picker [data-stage="'+i+'"]')
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'),'true')
      assert.equal(await page.locator('#stage-title').innerText(),stageNames[i-1])
      assert.equal(await page.locator('#hierarchy-scene').getAttribute('data-stage'),String(i))
      assert.equal(await page.locator('#hierarchy-scene svg[role="img"]').count(),1)
      await checkLayout(page)
    }
    await page.locator('[data-stage="2"]').first().click()
    const alpha=await page.locator('#hierarchy-scene').innerHTML()
    await page.locator('[data-secondary="beta"]').click()
    assert.notEqual(await page.locator('#hierarchy-scene').innerHTML(),alpha)
    assert.equal(await page.locator('[data-secondary="beta"]').getAttribute('aria-pressed'),'true')
    await page.locator('[data-stage="1"]').first().click()
    await page.locator('.structure-layout').screenshot({path:'screenshots/protein-hierarchy.png'})
    // Starts with Hb and returns with Hb ready after checking both experimental structures.
    await checkViewer(page)
    // The examples connect the one-chain and multiple-chain hierarchy views to the viewer.
    await page.locator('[data-mode="hierarchy"]').click()
    await page.locator('.stage-picker [data-stage="3"]').click()
    await page.locator('#observe-example').click()
    await waitModel(page,'amylase')
    await page.locator('[data-mode="hierarchy"]').click()
    await page.locator('.stage-picker [data-stage="4"]').click()
    await page.locator('#observe-example').click()
    await waitModel(page,'hemoglobin')
    assert.deepEqual(errors,[])
    await page.close()

    const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'})
    const phoneErrors=[]
    phone.on('pageerror',e=>phoneErrors.push(e.message))
    await phone.goto(lesson+'#hemoglobin',{waitUntil:'load'})
    await waitModel(phone,'hemoglobin')
    await checkLayout(phone)
    const canvas=phone.locator('.px-canvas')
    await canvas.scrollIntoViewIfNeeded()
    const view=()=>phone.locator('#protein-explorer').evaluate(el=>el.proteinExplorer.getState().view)
    const box=await canvas.boundingBox()
    assert.ok(box.width>250&&box.height>=300,'Mobile canvas is usable')
    const cdp=await phone.context().newCDPSession(phone)
    const x=box.x+box.width*.5,y=box.y+box.height*.5
    const touchBefore=await view()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-35,y,id:1}]})
    for(let i=1;i<=4;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-35+i*19,y:y+i*5,id:1}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await phone.evaluate(()=>new Promise(requestAnimationFrame))
    assert.notDeepEqual(await view(),touchBefore,'One-finger touch rotates the molecule')
    const pinchBefore=await view()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-30,y,id:1},{x:x+30,y,id:2}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-60,y,id:1},{x:x+60,y,id:2}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await phone.evaluate(()=>new Promise(requestAnimationFrame))
    assert.notDeepEqual(await view(),pinchBefore,'Two-finger pinch changes the zoom')
    await cdp.detach()
    await phone.locator('[data-protein="amylase"]').click()
    await waitModel(phone,'amylase')
    for(const width of [390,320]){
      await phone.setViewportSize({width,height:844})
      await checkLayout(phone)
      await phone.locator('[data-mode="hierarchy"]').click()
      for(let i=1;i<=4;i++){
        await phone.locator('.stage-picker [data-stage="'+i+'"] ').click()
        await checkLayout(phone)
      }
      await phone.locator('[data-mode="molecules"]').click()
      await waitModel(phone,'amylase')
      await checkLayout(phone)
    }
    await canvas.screenshot({path:'screenshots/protein-amylase-mobile.png'})
    assert.deepEqual(phoneErrors,[])
    await phone.close()
    await checkSecondary(browser,base)
    await checkFold(browser,base)
    await checkCanvasFallback(base)
    console.log('PASS protein lesson: home link, 4 hierarchy levels, beta sheet, example links, 390/320px layouts, real touch rotation and pinch')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
