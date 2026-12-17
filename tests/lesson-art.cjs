const assert=require('node:assert/strict')

// The library and page headers share the approved SVGs, including the original scale drawing.
const cards=['01-cell','02-size','03-protists','04-virus','13-immune-cells','05-dna','06-membrane','07-protein',
 '08-pcr','09-drift','10-fuel-cell','11-enzyme','12-leaf-print']
const pages={
 'cell.html':cards[0],'cell-size.html':cards[1],'protists.html':cards[2],
 'viruses.html':cards[3],'dna-atlas/':cards[5],'membrane/2d.html':cards[6],
 'cell-lab.html#yeast':'13-yeast-archaea','protist-observe.html#para':'14-paramecium',
 't4-cycle/':'15-t4-cycle','membrane/3d.html':'16-membrane-3d',
 'cell-ai-notes.html':'18-art-review','cell-artwork/':'19-layers',
 'cell-sources.html':'20-cell-sources','organism-sources.html':'21-organism-sources'
}

module.exports=async(browser,atlas,prefix)=>{
 const page=await browser.newPage({reducedMotion:'reduce'})
 const home=new URL('../index.html',atlas)
 const icon=stem=>new URL('illustrations/'+stem+'.svg',home).href
 const open=async url=>{
  if(process.env.ATLAS_URL)url.searchParams.set('check',Date.now())
  await page.goto(url.href,{waitUntil:'domcontentloaded'})
 }
 try{
  await open(home)
  await page.locator('#cards .art img').first().waitFor()
  const images=await page.locator('.wordmark img,#cards .art img').evaluateAll(imgs=>
   Promise.all(imgs.map(async img=>{await img.decode();return img.currentSrc})))
  assert.deepEqual(images,['17-home',...cards].map(icon))
  for(const width of [1280,390,320]){
   await page.setViewportSize({width,height:850})
   const good=await page.locator('#cards .art img').evaluateAll(imgs=>imgs.every(img=>{
    const a=img.getBoundingClientRect(),b=img.parentElement.getBoundingClientRect()
    return a.width>0&&a.height>0&&a.x>=b.x&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom&&b.right<=innerWidth+1
   }))
   assert.ok(good,'illustration outside a card at '+width)
   await page.locator('#cards').screenshot({path:'screenshots/'+prefix+'cards-'+width+'.png'})
  }
  await page.fill('#search','遺伝的浮動')
  assert.equal(await page.locator('#cards .art img').evaluate(e=>e.src),icon('09-drift'))
  await page.fill('#search','')
  await page.getByRole('button',{name:'シミュレーション',exact:true}).click()
  assert.deepEqual(await page.locator('#cards .art img').evaluateAll(a=>a.map(e=>e.src)),
   ['13-immune-cells','05-dna','06-membrane','11-enzyme'].map(icon))
  await page.fill('#search','食作用 好中球')
  assert.equal(await page.locator('#cards .art img').evaluate(e=>e.src),icon('13-immune-cells'))
  await page.fill('#search','')
  await require('./external-resources.cjs')(page,prefix)
  for(const [route,stem] of Object.entries(pages)){
   await open(new URL(route,atlas))
   const heading=page.locator('h1').first()
   await heading.waitFor()
   if(route.startsWith('membrane/')){
    assert.equal(await page.locator('.related a[href^="https://shimulabo.com/sims/"]:visible').count(),3)
   }
   for(const width of [1280,390,320]){
    await page.setViewportSize({width,height:850})
    const drawn=await heading.evaluate(async(el,src)=>{
     const art=getComputedStyle(el,'::before'),box=el.getBoundingClientRect()
     if(!art.backgroundImage.includes(src)||art.content==='none')return art.backgroundImage
     const img=new Image()
     img.src=src
     await img.decode()
     return img.naturalWidth>0&&parseFloat(art.width)>0&&box.left>=-1&&box.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1
    },icon(stem))
    assert.equal(drawn,true,route+' @ '+width+'px: '+drawn)
   }
   await heading.screenshot({path:'screenshots/'+prefix+stem+'-heading-320.png'})
  }
  console.log('PASS LESSON ART: '+prefix+'22 SVGs, 13 library cards, filters, 14 lesson headings, 1280/390/320px')
 }finally{await page.close()}
}
