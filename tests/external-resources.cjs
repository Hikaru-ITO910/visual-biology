const assert=require('node:assert/strict')

module.exports=async(page,prefix)=>{
 const layouts=async(name,selector)=>{
  for(const width of [1280,390,320]){
   await page.setViewportSize({width,height:850})
   const fits=await page.evaluate(selector=>{
    const controls=[...document.querySelectorAll('header nav a,'+selector)]
    return document.documentElement.scrollWidth<=innerWidth+1&&controls.length>4&&controls.every(el=>{
     const box=el.getBoundingClientRect()
     return box.left>=-1&&box.right<=innerWidth+1&&box.width>0&&box.height>0
    })
   },selector)
   assert.ok(fits,name+' overflows the viewport at '+width)
   await page.screenshot({path:'screenshots/'+prefix+name+'-'+width+'.png'})
  }
 }
 const blankLinks=async(selector,num)=>{
  const urls=await page.locator(selector).evaluateAll(anchors=>anchors.map(a=>
   a.target==='_blank'&&a.relList.contains('noopener')&&a.relList.contains('noreferrer')&&a.protocol==='https:'?a.href:null))
  assert.ok(urls.every(Boolean))
  assert.equal(new Set(urls).size,num)
  return urls
 }
 const lessons=page.locator('#external .topic a:visible')
 await page.getByRole('button',{name:'外部教材',exact:true}).click()
 assert.equal(await lessons.count(),12)
 assert.equal(await page.locator('#cards article').count(),0)
 const urls=await blankLinks('#external .topic a',12)
 assert.equal(urls.filter(url=>url.startsWith('https://shimulabo.com/sims/')).length,10)
 await page.selectOption('#unit','enzymes')
 assert.equal(await lessons.count(),3)
 await page.fill('#search','競争')
 assert.equal(await lessons.count(),1)
 assert.match(await lessons.first().getAttribute('href'),/kouso-sogai/)
 await page.fill('#search','')
 await page.selectOption('#provider','nibb')
 assert.equal(await lessons.count(),0)
 await page.click('#clear')
 assert.equal(await lessons.count(),12)
 await page.selectOption('#provider','nibb')
 assert.equal(await lessons.count(),1)
 assert.match(await lessons.first().getAttribute('href'),/^https:\/\/www\.nibb\.ac\.jp\/press\//)
 await page.selectOption('#provider','shim')
 assert.equal(await lessons.count(),10)
 await page.fill('#search','ＰＣＲ')
 assert.equal(await lessons.count(),1)
 assert.match(await lessons.first().getAttribute('href'),/pcr-hou/)
 await page.click('header a[href="links.html"]')
 await page.waitForSelector('.sites .site-card')
 assert.equal(await page.locator('h1').innerText(),'おすすめ外部サイト')
 assert.equal(await page.locator('.site-card').count(),3)
 await blankLinks('a.visit',3)
 const examples=await blankLinks('a.example',3)
 assert.ok(examples.every(u=>urls.includes(u)))
 await page.locator('.site-art img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())))
 await layouts('directory','.site-card a')
 await page.click('.jump')
 await page.waitForSelector('#filters:visible')
 assert.equal(await lessons.count(),12)
 assert.equal(await page.locator('#tabs [aria-pressed=true]').innerText(),'外部教材')
 await layouts('external','#filters select,#external .topic a')
 await page.selectOption('#provider','shim')
 await page.selectOption('#unit','membrane')
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForSelector('#filters:visible')
 assert.equal(await lessons.count(),2)
 await page.click('header a[href="#terms"]')
 await page.waitForURL(url=>url.hash==='#terms')
 const terms=await page.locator('#terms').innerText()
 for(const text of ['生物教育の普及','すべて無料','外部教材の利用条件'])assert.ok(terms.includes(text))
 await layouts('guide','#terms .guide')
 console.log('PASS EXTERNAL: '+prefix+'3 sites, 12 resources, filters, shared URL, free-use guide, 1280/390/320px')
}
