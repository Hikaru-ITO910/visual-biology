const assert=require('node:assert/strict')
const objects=[
 ['atom','原子','0.1 nm'],['water','水分子','0.3 nm'],['atp','ATP分子','2.5 nm'],
 ['rib','リボソーム','25 nm'],['phage','T4ファージ','220 nm'],['mito','ミトコンドリア','2 µm'],
 ['ecoli','大腸菌','2 µm'],['platelet','血小板','2.5 µm'],['chl','葉緑体','5 µm'],
 ['red','ヒトの赤血球','7 µm'],['neutrophil','白血球（好中球）','12 µm'],['animal','動物細胞の例','20 µm'],
 ['egg','ヒトの卵細胞','100 µm'],['para','ゾウリムシ','200 µm'],['frog','ヒキガエルの卵','3 mm'],
 ['yolk','ニワトリの卵黄','3 cm']
]
const observations=[
 ['phage','viruses.html',['capsid','genome','portal','sheath','longFiber','baseplate','spike']],
 ['para','protist-observe.html',['cilia','waterV','foodV','macro','micro','groove','mouth','pellicle']]
]
const inNm=value=>{
 const [number,unit]=value.split(' ')
 return Number(number)*({nm:1,'µm':1000,mm:1e6,cm:1e7})[unit]
}
module.exports=async(browser,atlas,prefix)=>{
 const matches=route=>{
  const expected=new URL(route,atlas)
  return url=>url.origin===expected.origin&&url.pathname===expected.pathname&&url.hash===expected.hash
 }
 for(const width of [1280,390,320]){
  const page=await browser.newPage({viewport:{width,height:850},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('../index.html',atlas).href)
  await page.locator('article').filter({hasText:'見える細胞の大きさ'}).getByRole('button').click()
  await page.waitForURL(matches('cell-size.html'))
  await page.locator('#title').waitFor()
  assert.equal(await page.locator('#title').innerText(),'ヒトの赤血球')
  assert.match(await page.locator('#result').innerText(),/3.5個分/)
  await page.locator('.spec img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
  assert.deepEqual(await page.locator('#target option').allTextContents(),objects.map(o=>o[1]))
  assert.equal(await page.locator('.spec img').count(),objects.length)
  assert.equal(await page.locator('.spec img').evaluateAll(imgs=>new Set(imgs.map(i=>i.src)).size),objects.length)
  await page.screenshot({path:'screenshots/'+prefix+'size-'+width+'.png',fullPage:true})
  await page.locator('#prev').click()
  assert.equal(await page.locator('#title').innerText(),'葉緑体')
  await page.locator('#next').click()
  assert.equal(await page.locator('#title').innerText(),'ヒトの赤血球')
  const lengths={}
  for(const [key,label,measure] of objects){
   await page.selectOption('#target',{label})
   assert.equal(await page.locator('#title').innerText(),label)
   assert.equal(await page.locator('#measure').innerText(),'約 '+measure)
   const current=page.locator('.spec[aria-current=true]:visible')
   assert.equal(await current.count(),1)
   assert.equal(await current.getAttribute('data-id'),key)
   assert.ok(await current.locator('.caption').isVisible(),label)
   assert.equal(await page.locator('#observe').isVisible(),observations.some(o=>o[0]===key))
   // Small screens cull distant objects. Measure against the visible scale
   // bar at each stop instead of reading a hidden button's zero width.
   const box=await current.boundingBox(),bar=await page.locator('#bar').boundingBox()
   const span=box.width/bar.width*inNm(await page.locator('#barText').innerText())
   // Exclude margins and projections outside the measured body in the SVGs.
   lengths[key]=span*({ecoli:600/1470,platelet:320/560,neutrophil:588/640,para:746/840,phage:580/750}[key]||1)
   assert.ok(Math.abs(lengths[key]/inNm(measure)-1)<.002,JSON.stringify({width,label,measure,actual:lengths[key]}))
   if(key==='atp'){
    await page.locator('#bond').click()
    await page.locator('#structure').evaluate(img=>img.decode())
    assert.match(await page.locator('#molecule').innerText(),/1′炭素/)
    assert.ok(await page.locator('#molecule').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    await page.screenshot({path:'screenshots/'+prefix+'atp-'+width+'.png'})
    await page.locator('#molecule button').click()
   }else assert.ok(await page.locator('#bond').isHidden())
   assert.ok(await page.evaluate(()=>{
    const tags=Array.from(document.querySelectorAll('.spec:not([hidden]) .caption:not([hidden])'),e=>e.getBoundingClientRect())
    return document.documentElement.scrollWidth<=innerWidth+1&&tags.every((t,i)=>tags.slice(i+1).every(s=>t.right<=s.left||s.right<=t.left))
   }),'label overlap or overflow '+width+' '+label)
  }
  assert.ok(Math.abs(lengths.red/lengths.chl-1.4)<.01&&Math.abs(lengths.red/lengths.mito-3.5)<.01)
  await page.locator('#range').press('Home')
  assert.equal(await page.locator('#title').innerText(),'原子')
  await page.selectOption('#speed','2')
  await page.locator('#play').click()
  assert.equal(await page.locator('#title').innerText(),'ニワトリの卵黄')
  await page.locator('#title').filter({hasText:'ヒキガエルの卵'}).waitFor({timeout:6000})
  await page.locator('#play').click()
  assert.match(await page.locator('#play').innerText(),/自動再生/)
  await page.locator('#reset').click()
  assert.equal(await page.locator('#title').innerText(),'ヒトの赤血球')
  await page.selectOption('#a',{label:'原子 · 0.1 nm'})
  await page.selectOption('#b',{label:'ニワトリの卵黄 · 3 cm'})
  assert.match(await page.locator('#result').innerText(),/300,000,000/)
  assert.deepEqual(errors,[])
  await page.goto(new URL('cell-size.html?check=atp#atp',atlas).href)
  await page.locator('#bond').waitFor()
  assert.equal(await page.locator('#title').innerText(),'ATP分子')
  for(const [key,file,expectedKeys] of observations){
   const label=objects.find(o=>o[0]===key)[1]
   await page.selectOption('#target',{label})
   await page.locator('#observe').click()
   await page.waitForURL(matches(file+'#'+key))
   const subject=page.locator('body[data-plate="'+key+'"] .subject')
   await subject.waitFor()
   assert.ok((await subject.innerText()).includes(label))
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   await page.screenshot({path:'screenshots/'+prefix+key+'-free-'+width+'.png',fullPage:true})
   const keys=await page.locator('#labels button').evaluateAll(bs=>bs.map(b=>b.dataset.key))
   assert.deepEqual(keys,expectedKeys)
   for(const k of keys){
    const hit=page.locator((width<600?'#marks ':'#labels ')+'[data-key="'+k+'"]')
    if(width<600)await hit.tap();else await hit.click()
    await page.locator('#reading h3').waitFor()
    assert.ok((await page.locator('#reading p').innerText()).length>10)
    if(k==='capsid'){
     await page.locator('#labels [data-key="genome"]').click()
     assert.equal(await page.locator('#reading h3').innerText(),'二本鎖DNA')
     await page.screenshot({path:'screenshots/'+prefix+'head-'+width+'.png',fullPage:true})
    }
    await page.locator('#back').click()
    await subject.waitFor()
   }
   await page.locator('#scaleLink').click()
   await page.waitForURL(matches('cell-size.html#'+key))
   await page.locator('#observe').waitFor()
   assert.equal(await page.locator('#title').innerText(),label)
  }
  assert.deepEqual(errors,[])
  console.log('SIZE '+prefix+width+'px: '+objects.length+' objects, scale, compare, playback, ATP, T4 and Paramecium round trips OK')
  await page.close()
 }
 console.log('PASS SIZE: '+objects.length+' objects, 320/390/1280px, common scale, compare, playback, navigation')
}
