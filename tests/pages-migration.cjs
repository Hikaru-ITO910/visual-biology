// Verify all published HTML, local assets, canonical URLs, and core simulation controls.
const {chromium,request}=require('playwright')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const base=new URL(process.argv[2]||'http://127.0.0.1:8766/')
const canonicalRoot='https://mieru-biology.github.io/'
// Google ownership files are served verbatim and are not sitemap pages.
const pages=execFileSync('git',['ls-files'],{encoding:'utf8'}).trim().split('\n').filter(p=>p.endsWith('.html')&&!p.startsWith('tests/')&&!/^google[0-9a-f]+\.html$/i.test(p))
// Redirect pages remain covered by HTTP and browser checks, but only their targets belong in the sitemap.
const redirects=new Map([['simulations/cell-motion/index.html','simulations/cell-3d/']])
const files=execFileSync('git',['ls-files'],{encoding:'utf8'}).trim().split('\n').filter(p=>!p.startsWith('.')&&!p.startsWith('tests/')&&/\.(?:html|css|js|svg|webp|png|jpe?g|mp4|xml|txt|pdb)$/i.test(p))
async function run(){
 const api=await request.newContext({timeout:20000})
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const sitemap=await api.get(new URL('sitemap.xml',base).href)
  assert.ok(sitemap.ok())
  const xml=await sitemap.text()
  const robots=await api.get(new URL('robots.txt',base).href)
  assert.ok(robots.ok())
  assert.ok((await robots.text()).includes('Sitemap: '+canonicalRoot+'sitemap.xml'))
  const urls=Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]).sort()
  assert.deepEqual(urls,pages.filter(p=>!redirects.has(p)).map(p=>canonicalRoot+p.replace(/index\.html$/,'')).sort())
  for(let i=0;i<files.length;i+=8){
   await Promise.all(files.slice(i,i+8).map(async p=>{
    const r=await api.get(new URL(p,base).href)
    assert.ok(r.ok(),p+' HTTP '+r.status())
    // Content-Length may describe gzip transfer bytes; compare the decoded file.
    assert.ok((await r.body()).equals(fs.readFileSync(p)),p+' content mismatch')
   }))
  }
  const page=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{const u=new URL(r.url());if(u.origin===base.origin&&r.status()>=400)errors.push(r.status()+' '+u.pathname)})
  for(const path of pages){
   const route=path.replace(/index\.html$/,'')+(path.endsWith('cell-lab.html')?'#yeast':'')
   const res=await page.goto(new URL(route,base).href,{waitUntil:'load'})
   assert.ok(res.ok(),path)
   const target=redirects.get(path)
   if(target)await page.waitForURL(new URL(target+'#animal',base).href)
   assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),canonicalRoot+(target||path.replace(/index\.html$/,'')))
   assert.ok(await page.locator('meta[name=description]').getAttribute('content'))
   assert.ok(await page.title())
   const bad=await page.locator('img:visible').evaluateAll(async imgs=>{const bad=[];for(const i of imgs){if(i.currentSrc&&new URL(i.currentSrc,location.href).origin===location.origin){try{await i.decode()}catch{bad.push(i.currentSrc)}}}return bad})
   assert.deepEqual(bad,[],path+' broken images')
   for(const width of [390,320]){
    await page.setViewportSize({width,height:850})
    assert.ok(await page.locator('body').isVisible(),path+' body '+width)
   }
   await page.setViewportSize({width:1280,height:850})
   if(path.endsWith('immune-cells/index.html')){
    await page.locator('#injure:enabled').waitFor()
    assert.equal(await page.locator('#total').innerText(),'20')
    await page.locator('#injure').click()
    assert.ok(await page.locator('#injure').isDisabled())
    await page.locator('#add').click()
    assert.equal(await page.locator('#total').innerText(),'40')
    await page.locator('#reset').click()
    assert.equal(await page.locator('#total').innerText(),'20')
    await page.locator('#openLessons').click()
    const tabs=page.locator('#sceneTabs button')
    assert.equal(await tabs.count(),6)
    const titles=new Set()
    for(let i=0;i<6;i++){
     await tabs.nth(i).click()
     assert.equal(await tabs.nth(i).getAttribute('aria-pressed'),'true')
     titles.add(await page.locator('#episodeTitle').innerText())
    }
    assert.equal(titles.size,6)
    await page.locator('#lessonClose').click()
    assert.equal(await page.locator('#lesson').isVisible(),false)
   }
   if(path.endsWith('membrane/2d.html')){
    await page.locator('#play').click();assert.match(await page.locator('#play').innerText(),/再生/)
    await page.locator('nav button').nth(1).click()
    assert.equal(await page.locator('nav button').nth(1).getAttribute('aria-pressed'),'true')
   }
   if(path.endsWith('membrane/3d.html')){
    await page.locator('nav button').nth(2).click()
    assert.equal(await page.locator('nav button').nth(2).getAttribute('aria-pressed'),'true')
    await page.locator('#toggle').click()
    await page.locator('#movie').waitFor({state:'visible'})
    await page.locator('#toggle').click()
   }
   if(path.endsWith('dna-atlas/index.html')){
    await page.locator('nav button').nth(5).click()
    await page.locator('#atoms').waitFor({state:'visible'})
    await page.selectOption('#whichPair','1')
    assert.match(await page.locator('#pairinfo').innerText(),/水素結合/)
    await page.locator('#spot').click()
    await page.locator('#bp').waitFor({state:'visible'})
   }
   if(path.endsWith('t4-cycle/index.html')){
    await page.locator('#chapters button').first().waitFor()
    assert.equal(await page.locator('#chapters button').count(),7)
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS migration:',pages.length,'pages;',files.length,'file responses; SEO, images and selected controls')
 }finally{await browser.close();await api.dispose()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
