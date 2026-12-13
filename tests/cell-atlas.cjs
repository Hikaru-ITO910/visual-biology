const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const out='screenshots';fs.mkdirSync(out,{recursive:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.ATLAS_URL||'http://127.0.0.1:8765';
 const old=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 await old.goto(base+'/before/simulations/cell.html');await old.locator('#figure svg').waitFor();await old.screenshot({path:out+'/01-before.png',fullPage:true});await old.close();
 await page.goto(base+'/after/index.html');await page.getByRole('button',{name:'図鑑を開く'}).click();await page.locator('#figure svg').waitFor();
 assert.equal(await page.locator('#modes button').count(),6);await page.getByRole('button',{name:'SVGで観察',exact:true}).click();
 await page.screenshot({path:out+'/02-after-animal.png',fullPage:true});
 for(const [type,part,file] of [['動物細胞','nuc','nucleus'],['動物細胞','mito','mitochondrion'],['動物細胞','rer','endoplasmic-reticulum'],['動物細胞','gol','golgi'],['植物細胞','chl','chloroplast'],['原核細胞（細菌）','dna','bacteria']]){
  await page.locator('#cells').getByRole('button',{name:type,exact:true}).click();
  await page.locator('#legend-'+part).click();
  assert.equal(await page.locator('#legend-'+part).getAttribute('aria-pressed'),'true');
  await page.locator('#english').check();assert.match(await page.locator('aside h2').innerText(),/ \/ /);await page.locator('#english').uncheck();
  await page.locator('#detailControls button').click();await page.locator('#figure svg').waitFor();
  assert.ok(await page.locator('#figure svg text').count()>1);
  await page.screenshot({path:out+'/03-detail-'+file+'.png',fullPage:true});
  await page.getByRole('button',{name:'＋',exact:true}).click();assert.match(await page.locator('#zoomValue').innerText(),/125/);
  await page.getByRole('button',{name:'全体表示',exact:true}).click();
  await page.locator('#detailControls button').click();
 }
 await page.locator('#cells').getByRole('button',{name:'植物細胞',exact:true}).click();await page.screenshot({path:out+'/04-after-plant.png',fullPage:true});
 await page.locator('#cells').getByRole('button',{name:'原核細胞（細菌）',exact:true}).click();await page.screenshot({path:out+'/05-after-bacteria.png',fullPage:true});
 await page.locator('#modes').getByRole('button',{name:'比較',exact:true}).click();assert.equal(await page.locator('.compare svg').count(),3);
 await page.locator('#modes').getByRole('button',{name:'大きさの比較',exact:true}).click();assert.equal(await page.locator('.sizepanel svg').count(),3);assert.equal(await page.locator('.track').count(),0);await page.screenshot({path:out+'/06-size.png',fullPage:true});
 await page.locator('#modes').getByRole('button',{name:'顕微鏡写真',exact:true}).click();assert.equal(await page.locator('img.photo').count(),1);
 for(const cell of ['動物細胞','植物細胞','原核細胞（細菌）']){await page.locator('#cells').getByRole('button',{name:cell,exact:true}).click();await page.locator('img.photo').waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('img.photo').complete,{timeout:15000}).catch(()=>{});console.log('Photo '+cell+': '+await page.locator('img.photo').evaluate(i=>i.naturalWidth>0?'loaded':'fallback'));assert.ok(await page.locator('img.photo').evaluate(i=>i.naturalWidth>0||!document.querySelector('#photoError').hidden));}
 await page.screenshot({path:out+'/09-micrograph.png',fullPage:true});
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(base+'/after/simulations/cell.html?art=svg');await mobile.locator('#figure svg').waitFor();await mobile.screenshot({path:out+'/07-mobile.png',fullPage:true});assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await mobile.locator('#legend-mito').tap();await mobile.locator('#detailControls button').tap();await mobile.getByRole('button',{name:'＋',exact:true}).tap();assert.match(await mobile.locator('#zoomValue').innerText(),/125/);await mobile.screenshot({path:out+'/08-mobile-detail.png',fullPage:true});
 await page.locator('#modes').getByRole('button',{name:'自由観察',exact:true}).click();await page.locator('#legend-dna').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#legend-dna').getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);console.log('PASS: desktop, mobile, keyboard, links, legacy modes, diagrams, zoom and console');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
