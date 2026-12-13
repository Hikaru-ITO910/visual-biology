const assert=require('node:assert/strict')
module.exports=async(browser,atlas,prefix)=>{
 for(const width of [1280,390,320]){
  const page=await browser.newPage({viewport:{width,height:850},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('../index.html',atlas).href)
  await page.locator('article').filter({hasText:'見える細胞の大きさ'}).getByRole('button').click()
  await page.waitForURL('**/cell-size.html')
  await page.locator('#title').waitFor()
  assert.equal(await page.locator('#title').innerText(),'ヒトの赤血球')
  assert.match(await page.locator('#result').innerText(),/3.5個分/)
  await page.locator('.spec img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
  const dims=await page.evaluate(()=>['red','chl','mito'].map(k=>document.querySelector('[data-id="'+k+'"]').getBoundingClientRect().width))
  assert.ok(Math.abs(dims[0]/dims[1]-1.4)<.01&&Math.abs(dims[0]/dims[2]-3.5)<.01,JSON.stringify({width,dims}))
  await page.screenshot({path:'screenshots/'+prefix+'size-'+width+'.png',fullPage:true})
  await page.locator('#prev').click()
  assert.equal(await page.locator('#title').innerText(),'葉緑体')
  for(let i=0;i<13;i++){
   await page.selectOption('#target',String(i))
   assert.equal(await page.locator('.spec[aria-current=true]:visible').count(),1)
   assert.ok(await page.evaluate(()=>{
    const tags=Array.from(document.querySelectorAll('.spec:not([hidden]) .caption:not([hidden])'),e=>e.getBoundingClientRect())
    return document.documentElement.scrollWidth<=innerWidth+1&&tags.every((t,i)=>tags.slice(i+1).every(s=>t.right<=s.left||s.right<=t.left))
   }),'label overlap or overflow '+width+' '+i)
  }
  await page.locator('#range').press('Home')
  assert.equal(await page.locator('#title').innerText(),'原子')
  await page.locator('#play').click()
  assert.equal(await page.locator('#title').innerText(),'ニワトリの卵黄')
  await page.locator('#play').click()
  await page.locator('#reset').click()
  assert.equal(await page.locator('#title').innerText(),'ヒトの赤血球')
  await page.selectOption('#a','0');await page.selectOption('#b','12')
  assert.match(await page.locator('#result').innerText(),/300,000,000/)
  assert.deepEqual(errors,[])
  await page.close()
 }
 console.log('PASS SIZE: 13 objects, 320/390/1280px, common scale, compare, playback, navigation')
}
