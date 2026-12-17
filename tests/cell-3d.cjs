const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766/';
const url=p=>new URL(p,base).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url('simulations/cell-3d/'));await page.locator('#loading').waitFor({state:'hidden'});await page.waitForFunction(()=>!!document.querySelector('#stage').dataset.orientation);
  for(const [type,name,count] of [['animal','動物細胞',10],['plant','植物細胞',11],['bacteria','細菌細胞',8]]){
   await page.getByRole('tab',{name,exact:true}).click();await page.waitForFunction(type=>document.querySelector('#stage').dataset.cell===type,type);assert.equal(await page.locator('#parts button').count(),count);
   assert.match(await page.locator('#stage').getAttribute('data-engine'),/^(webgl|software)$/);
   const before=await page.locator('#stage').getAttribute('data-orientation');await page.locator('#scene').press('ArrowRight');await page.waitForFunction(before=>document.querySelector('#stage').dataset.orientation!==before,before);
   await page.getByRole('button',{name:'外形を見る',exact:true}).click();assert.equal(await page.locator('#stage').getAttribute('data-mode'),'outer');
   await page.getByRole('button',{name:'透かして見る',exact:true}).click();assert.equal(await page.locator('#stage').getAttribute('data-mode'),'clear');
   await page.getByRole('button',{name:'内部を見る',exact:true}).click();
   const marker=type==='animal'?'ser':type==='plant'?'ser':'cyto';await page.locator('[data-label="'+marker+'"]').click();assert.equal(await page.locator('#stage').getAttribute('data-selected'),marker,'Number markers select their own structure');
   const part=type==='animal'?'cent':type==='plant'?'chl':'flag';await page.locator('[data-part="'+part+'"]').click();await page.getByRole('button',{name:'この部位だけを見る',exact:true}).click();assert.equal(await page.locator('#stage').getAttribute('data-isolated'),'true');
   await page.getByRole('button',{name:'拡大',exact:true}).click();await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.zoom)>1);
   await page.getByRole('button',{name:'向きを戻す',exact:true}).click();await page.getByRole('button',{name:'選択を解除',exact:true}).click();assert.equal(await page.locator('#stage').getAttribute('data-isolated'),'false');
   assert.ok((await page.locator('#scene').screenshot()).length>2000,'The cell is drawn');
  }
  await page.setViewportSize({width:390,height:844});await page.getByRole('tab',{name:'植物細胞',exact:true}).click();await page.locator('[data-part="vac"]').click();await page.getByRole('button',{name:'この部位だけを見る',exact:true}).click();assert.equal(await page.locator('#stage').getAttribute('data-isolated'),'true');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile viewport has no horizontal overflow');
  await page.getByRole('link',{name:'構造の図解を見る',exact:true}).click();await page.waitForURL(/#plant\/vac/);await page.getByRole('heading',{name:'液胞',exact:true,level:1}).waitFor();
  for(const type of ['animal','plant','bacteria']){await page.goto(url('simulations/cell-motion/#'+type));await page.waitForURL(new RegExp('/cell-3d/#'+type+'$'));await page.locator('#loading').waitFor({state:'hidden'});}
  assert.deepEqual(errors,[]);await page.close();
  // A real 3D geometry fallback is required on devices lacking WebGL.
  const fallback=await browser.newContext();await fallback.addInitScript(()=>{const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/.test(type)?null:getContext.call(this,type,...rest);};});
  const cpu=await fallback.newPage(),cpuErrors=[];cpu.on('pageerror',e=>cpuErrors.push(e.message));await cpu.goto(url('simulations/cell-3d/#animal'));await cpu.locator('#loading').waitFor({state:'hidden'});await cpu.waitForFunction(()=>!!document.querySelector('#stage').dataset.orientation);assert.equal(await cpu.locator('#stage').getAttribute('data-engine'),'software');const cpuBefore=await cpu.locator('#stage').getAttribute('data-orientation');await cpu.getByRole('button',{name:'横',exact:true}).click();await cpu.waitForFunction(before=>document.querySelector('#stage').dataset.orientation!==before,cpuBefore);assert.ok((await cpu.locator('#scene').screenshot()).length>2000);assert.deepEqual(cpuErrors,[]);await fallback.close();
  console.log('Cell 3D: all three models, rotation, modes, isolation, mobile, atlas links and redirects passed.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
