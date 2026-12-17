const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')

// Exercise the main route in addition to the supplemental teaching materials.
module.exports=async function interactiveCell(browser,entry,prefix){
  const errors=[]
  const open=async opts=>{
    const page=await browser.newPage(opts)
    page.on('pageerror',e=>errors.push(e.message))
    return page
  }
  const page=await open({viewport:{width:1440,height:950}})
  if(process.env.ATLAS_URL){
    // Pages and this check start on the same push. Wait for this exact revision.
    const resources=['cell.html','cell-lab.html','cell-atlas/main.js','cell-atlas/data.js','cell-atlas/art.js','cell-atlas/cell-illustrations.js','cell-atlas/style.css','cell-atlas/mark.svg']
    let missing=resources
    for(let i=0;i<18&&missing.length;i++){
      const checks=await Promise.all(resources.map(async f=>{
        const url=new URL(f,entry)
        url.searchParams.set('check',Date.now())
        const res=await page.request.get(url.href,{timeout:10000,failOnStatusCode:false}).catch(()=>null)
        return !!res && res.ok() && (await res.text()).trim()===fs.readFileSync(path.join(__dirname,'../simulations',f),'utf8').trim()
      }))
      missing=resources.filter((_,k)=>!checks[k])
      if(missing.length)await new Promise(r=>setTimeout(r,10000))
    }
    assert.deepEqual(missing,[],'Published atlas must match the files in this revision')
  }
  const take=(p,name)=>p.screenshot({path:'screenshots/'+prefix+'interactive-'+name+'.png',fullPage:true})
  const button=(p,name)=>p.getByRole('button',{name,exact:true})
  const approvedWhole=async type=>{
    const model=page.locator('#art svg.cell-illustration[data-cell="'+type+'"]')
    assert.equal(await model.count(),1,'The atlas uses the approved '+type+' whole-cell illustration')
    const source=await model.locator('image[data-cell-image="'+type+'"]').getAttribute('href')
    const expected=type==='bacteria'?'cell-atlas/assets/bacteria-approved.png':'cell-motion/assets/'+type+'-original.webp'
    assert.ok(new URL(source).pathname.endsWith(expected),'Approved source image for '+type)
    const dimensions=await page.evaluate(async href=>{
      const image=new Image();image.src=href;await image.decode()
      return [image.naturalWidth,image.naturalHeight]
    },source)
    assert.deepEqual(dimensions,[type==='bacteria'?2000:1536,1024],'The complete source image loads')
  }
  await page.goto(entry)
  await page.getByRole('heading',{name:'細胞図鑑',exact:true}).waitFor()
  assert.equal(await page.locator('#labels button').count(),10)
  await approvedWhole('animal')
  await take(page,'animal')
  await button(page,'拡大').click()
  assert.equal(await page.locator('#percent').innerText(),'125%')
  await button(page,'倍率と位置をリセット').click()
  await page.getByRole('switch').click()
  assert.ok(await page.locator('#labels').isHidden())
  // Direct drawing hits with labels off, marker hits with labels on.
  await page.locator('#art [data-spot="nucleolus"]').click()
  assert.equal(await page.locator('#reading h3').innerText(),'核小体')
  await button(page,'細胞全体に戻る').click()
  await button(page,'動物細胞').waitFor()
  await page.getByRole('switch').click()
  await page.locator('#leaders [data-key="nucleolus"] circle:last-child').click()
  assert.equal(await page.locator('#reading h3').innerText(),'核小体')
  await button(page,'細胞全体に戻る').click()
  await button(page,'動物細胞').waitFor()
  const seen=new Set()
  let total=0
  for(const [cell,count,type] of [['動物細胞',10,'animal'],['植物細胞',11,'plant'],['原核細胞（細菌）',8,'bacteria']]){
    await button(page,cell).click()
    await approvedWhole(type)
    const keys=await page.locator('#labels button').evaluateAll(els=>els.map(el=>el.dataset.key))
    assert.equal(keys.length,count)
    if(cell==='植物細胞')await take(page,'plant')
    for(const name of keys){
      await page.locator('#labels button[data-key="'+name+'"]').click()
      await page.locator('#reading h3').waitFor()
      const title=name==='nucleolus'?'nuc':name==='plasmid'?'dna':name
      if(!seen.has(title)){
        seen.add(title)
        const choices=page.locator('#labels button')
        const n=await choices.count()
        assert.ok(n>=2)
        for(let j=0;j<n;j++){
          const part=choices.nth(j)
          await part.click()
          assert.equal(await part.getAttribute('aria-pressed'),'true')
          assert.equal(await page.locator('#reading h3').innerText(),(await part.innerText()).trim())
          assert.ok((await page.locator('#reading p').innerText()).length>10)
          total++
        }
        if(name==='mito'||name==='chl')await take(page,name)
      }
      await button(page,'細胞全体に戻る').click()
      await button(page,cell).waitFor()
      assert.equal(await button(page,cell).getAttribute('aria-pressed'),'true')
    }
  }
  assert.equal(seen.size,17)
  assert.equal(total,59)
  await button(page,'関連教材').click()
  await page.locator('#more').getByRole('link',{name:'酵母',exact:true}).click()
  await page.waitForURL('**/cell-lab.html#yeast')
  await page.locator('#figure svg image').first().waitFor()
  await page.getByRole('link',{name:'細胞図鑑に戻る'}).click()
  await button(page,'動物細胞').waitFor()
  await page.goto(new URL('#plant/pd',entry).href)
  await page.waitForURL('**/cell-lab.html#plant/pd')
  await page.locator('#detailTitle').waitFor()
  const phone=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await phone.goto(entry)
  await button(phone,'植物細胞').tap()
  await phone.locator('#marks [data-key="chl"]').tap()
  await phone.locator('#marks [data-key="granum"]').tap()
  assert.equal(await phone.locator('#reading h3').innerText(),'グラナ')
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
  await take(phone,'mobile-chloroplast')
  await phone.goto(entry)
  for(const width of [320,375,390,412,768]){
    await phone.setViewportSize({width,height:844})
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('[data-cell]')].every(b=>b.scrollWidth<=b.clientWidth+1)))
  }
  await phone.setViewportSize({width:390,height:844})
  await button(phone,'原核細胞（細菌）').tap()
  await take(phone,'mobile-bacteria')
  for(const k of ['pg','pili','mem','plasmid','flag','rib','dna','cyto']){
    await phone.locator('#marks [data-key="'+k+'"]').tap()
    await phone.locator('#reading h3').waitFor()
    if(k==='plasmid')assert.equal(await phone.locator('#reading h3').innerText(),'プラスミド')
    await button(phone,'細胞全体に戻る').tap()
    await button(phone,'原核細胞（細菌）').waitFor()
  }
  await phone.close()
  await page.close()
  assert.deepEqual(errors,[])
  console.log('PASS INTERACTIVE: 29 entry points, 17 illustrations, 59 selections, phone touches, supplemental links')
}
