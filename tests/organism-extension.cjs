const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root=process.env.SITE_URL||'http://127.0.0.1:8765/after/';
const prefix=process.env.SITE_URL?'public-':'review-';
(async()=>{fs.mkdirSync('screenshots',{recursive:true});const browser=await chromium.launch(),errors=[];
const p=await browser.newPage({viewport:{width:1440,height:1040}}),m=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
for(const page of [p,m])page.on('pageerror',e=>errors.push(e.message));
const ready=async(page)=>{
 const animated=await page.locator('#para-motion-toggle').count();
 if(animated){
  const art=page.locator('#figure .para-motion-art');await art.waitFor();
  assert.equal(await art.getAttribute('viewBox'),'300 74 600 840');
  const response=await page.request.get(new URL('new-art/para.svg?v=motion1',page.url()).href);
  assert.ok(response.ok());assert.equal((await response.text()).trim(),fs.readFileSync(require('node:path').join(__dirname,'../simulations/new-art/para.svg'),'utf8').trim());
  assert.ok(await art.locator('[data-para-reservoir]').count()===2);return;
 }
 if(await page.locator('#protist-motion-toggle').count()){
  const art=page.locator('#figure .protist-motion-art');await art.waitFor();
  assert.equal(await art.getAttribute('viewBox'),'0 0 724 724');
  const kind=await art.getAttribute('data-motion-kind');assert.ok(['amo','chl'].includes(kind));
  const asset=kind==='amo'?'amo':'chlProto';
  const response=await page.request.get(new URL('new-art/'+asset+'.svg?v=motion1',page.url()).href);
  assert.ok(response.ok());assert.equal((await response.text()).trim(),fs.readFileSync(require('node:path').join(__dirname,'../simulations/new-art/'+asset+'.svg'),'utf8').trim());
  assert.ok(await art.locator(kind==='amo'?'[data-amo-outline]':'[data-chl-flagellum]').count()>=2);return;
 }
 const image=page.locator('#figure svg image');await image.waitFor();const href=await image.getAttribute('href');const res=await page.request.get(new URL(href,page.url()).href);assert.ok(res.ok(),href);if(href.startsWith('new-art/')){const name=href.split('?')[0];const path=require('node:path').join(__dirname,'../simulations',name);assert.equal((await res.text()).trim(),fs.readFileSync(path,'utf8').trim(),href+' actual SVG mismatch');}const loaded=await image.evaluate(async e=>{let im=new Image;im.src=e.href.baseVal;await im.decode();return im.naturalWidth});assert.ok(loaded>0)
};
const shot=async(page,name)=>{await ready(page);await page.screenshot({path:'screenshots/'+prefix+name+'.png',fullPage:true})};
await p.goto(root+'index.html');await p.getByRole('heading',{name:'見える原生生物',exact:true}).waitFor();assert.equal(await p.getByRole('heading',{name:'見える生物・構造描画問題集',exact:true}).count(),0);await p.locator('article').filter({has:p.getByRole('heading',{name:'見える原生生物',exact:true})}).getByRole('button').click();await p.waitForURL('**/protists.html*');
let stageCount=0,partCount=0;
for(const page of [p,m]){
 await page.goto(root+'simulations/protists.html');await ready(page);assert.equal(await page.locator('#species button').count(),7);
 const species=await page.evaluate(()=>Object.entries(PROTISTS).map(([k,v])=>[k,v.stages.length]));
 for(const [id,n] of species){await page.locator('[data-species="'+id+'"]').click();for(let j=0;j<n;j++){if(n>1)await page.locator('[data-stage="'+j+'"]').click();await ready(page);const partNum=await page.locator('#partList button').count();assert.ok(partNum>=2);for(let k=0;k<partNum;k++){await page.locator('#part-'+k).click();assert.equal(await page.locator('[data-part="'+k+'"]').getAttribute('aria-pressed'),'true');assert.ok((await page.locator('#partInfo p').innerText()).length>8);if(page===p)partCount++}
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));if(page===p){stageCount++;if(j===0||id==='dic'||id==='sap'||id==='vol')await shot(page,'protist-'+id+'-'+j)}}
 }
 await page.locator('[data-species="para"]').click();await page.locator('[data-part="0"] .disc').click();assert.match(await page.locator('#partInfo h3').innerText(),/繊毛/);await page.getByRole('button',{name:'＋',exact:true}).click();assert.equal(await page.locator('#zoomValue').innerText(),'125%');await page.getByRole('button',{name:'全体表示',exact:true}).click();await page.getByRole('button',{name:'名称を隠す',exact:true}).click();assert.match(await page.locator('#partInfo h3').innerText(),/非表示/);await page.getByRole('button',{name:'名称を表示',exact:true}).click();
 await page.locator('[data-species="vol"]').click();await page.getByRole('button',{name:'構成細胞を詳しく観察 →'}).click();assert.equal(await page.locator('[data-stage="1"]').getAttribute('aria-pressed'),'true');await page.goBack();assert.equal(await page.locator('[data-stage="0"]').getAttribute('aria-pressed'),'true');if(page===m)await shot(page,'protist-mobile');
 await page.goto(root+'simulations/cell.html');
 await page.getByRole('button',{name:'関連教材'}).click();
 assert.equal(await page.locator('#more [data-mode]').count(),0)
 await page.locator('#more').getByRole('link',{name:'古細菌（アーキア）'}).click()
 await ready(page)
 assert.equal(await page.locator('#modes,#cells,#compareGrid').count(),0)
 await page.locator('#legend-archMem').click();await ready(page);assert.match(await page.locator('#detailTitle').innerText(),/アーキア/);await page.locator('#part-0').click();assert.match(await page.locator('#partInfo').innerText(),/エーテル結合/);await page.locator('#part-1').click();assert.match(await page.locator('#partInfo').innerText(),/エステル結合/);assert.equal(await page.locator('[data-subpart="1"]').getAttribute('aria-pressed'),'true');await shot(page,page===p?'arch-membrane':'arch-mobile');await page.getByRole('button',{name:'← 細胞全体に戻る'}).click();await ready(page);
 await shot(page,page===p?'arch-whole':'arch-whole-mobile');await page.locator('[data-part="archDNA"].atlas-pin .pin-disc').click();assert.match(await page.locator('#detailTitle').innerText(),/核様体/);await page.getByRole('button',{name:'← 細胞全体に戻る'}).click();await page.locator('.atlas-whole').waitFor();await page.goto(root+'simulations/cell.html#yeast');await ready(page);const yi=page.locator('#figure svg image');assert.equal(await yi.getAttribute('href'),'new-art/yeastAtlas.svg?v=20261214-2');const yz=await yi.evaluate(async e=>{const im=new Image();im.src=e.href.baseVal;await im.decode();return [im.naturalWidth,im.naturalHeight]});assert.deepEqual(yz,[724,724]);const yr=await page.request.get(new URL('new-art/yeastAtlas.svg',page.url()).href);assert.ok(yr.ok());assert.match(await yr.text(),/<radialGradient/);const yb=await yi.boundingBox();console.log('YEAST '+(page===p?'desktop':'mobile')+' intrinsic 724x724 (vector), display '+Math.round(yb.width)+'x'+Math.round(yb.height)+' CSS px');await shot(page,page===p?'yeast-whole':'yeast-whole-mobile');
 // Capture a same-size raw-art comparison, without applying new markers to the previous artwork.
 if(page===p){const comparison=await browser.newPage({viewport:{width:1440,height:850}});await comparison.goto(root+'simulations/cell.html#yeast');await comparison.evaluate(()=>{const work=document.getElementById('work');work.innerHTML='<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px"><div><h2>これまでのWebP原画</h2><img alt="従来の原画" src="ai-images/yeast.webp" style="width:100%;aspect-ratio:1;object-fit:contain;background:white"></div><div><h2>改修後：統一模式図</h2><img alt="統一模式図" src="new-art/yeastAtlas.svg" style="width:100%;aspect-ratio:1;object-fit:contain;background:white"></div></div>';});await comparison.locator('#work img').evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()))});await comparison.locator('#work').screenshot({path:'screenshots/'+prefix+'yeast-before-after-art.png'});await comparison.close()}

 for(const [part,xy,title] of [['nuc',[278,337],/核/],['vac',[408,506],/液胞/],['yeastGol',[478,346],/ゴルジ体/],['mito',[153,537],/ミトコンドリア/],['yeastER',[145,367],/小胞体/]]){
  const mark=page.locator('[data-part="'+part+'"].atlas-pin .pin-disc');assert.deepEqual(await mark.evaluate(e=>[Number(e.getAttribute('cx')),Number(e.getAttribute('cy'))]),xy);await mark.click();assert.match(await page.locator('#detailTitle').innerText(),title);await ready(page);await page.getByRole('button',{name:'← 細胞全体に戻る'}).click();await ready(page);
 }
 for(let z=0;z<8;z++)await page.getByRole('button',{name:'＋',exact:true}).click();assert.equal(await page.locator('#zoomValue').innerText(),'300%');const zoomBox=await yi.boundingBox();console.log('YEAST zoom display '+Math.round(zoomBox.width)+'x'+Math.round(zoomBox.height)+' CSS px');await shot(page,page===p?'yeast-300-desktop':'yeast-300-mobile');await page.getByRole('button',{name:'全体表示',exact:true}).click();await page.locator('[data-part="bud"].atlas-pin .pin-disc').click();await page.locator('#part-2').click();assert.match(await page.locator('#partInfo').innerText(),/娘細胞/);await shot(page,page===p?'yeast-budding':'yeast-budding-mobile');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await page.getByRole('button',{name:'← 細胞全体に戻る'}).click();await page.locator('#legend-yeastGol').click();assert.match(await page.locator('.atlas-heading p').innerText(),/分散/);await ready(page);
}

for(const page of [p,m]){
 for(const [id,expected,scale] of [['arch','Haloferax volcanii','10 µm'],['yeast','Saccharomyces cerevisiae','900倍']]){
  await page.goto(root+'simulations/cell.html#'+id+'/photos');
  const img=page.locator('#micrograph');
  await img.waitFor();
  await img.evaluate(async e=>{await e.decode();if(!e.naturalWidth)throw new Error('Microscopy image failed to load')});
  assert.match(await page.locator('#work h3').last().innerText(),new RegExp(expected));
  assert.ok((await page.locator('#work').innerText()).includes(scale));
  assert.ok(await page.locator('#work a').count()>=2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.screenshot({path:'screenshots/'+prefix+id+'-photo-'+(page===p?'desktop':'mobile')+'.png',fullPage:true});
 }
 await page.goto(root+'simulations/cell.html#plant');
 const link=page.getByRole('link',{name:'3Dで観察する ― Astra AI（外部サイト）'});
 await link.waitFor();
 assert.equal(await link.getAttribute('href'),'https://app.astra-ai.co/ja-JP/lab/plant-cell-3d');
 assert.equal(await link.getAttribute('target'),'_blank');
 assert.match(await link.getAttribute('rel'),/noopener/);
 await page.screenshot({path:'screenshots/'+prefix+'astra-link-'+(page===p?'desktop':'mobile')+'.png',fullPage:true});
 if(process.env.SITE_URL){
  const popupPromise=page.waitForEvent('popup');await link.click();const popup=await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  assert.equal(new URL(popup.url()).hostname,'app.astra-ai.co');
  assert.match(new URL(popup.url()).pathname,/plant-cell-3d/);
  assert.match(page.url(),/#plant/);
  await popup.screenshot({path:'screenshots/'+prefix+'astra-destination-'+(page===p?'desktop':'mobile')+'.png'});
  await popup.close();
 }
}
assert.deepEqual(errors,[]);console.log('PASS EXTENSION: '+stageCount+' protist stages / '+partCount+' subparts; desktop and mobile; dashboard removed; direct detail routes; ether/ester; budding and Golgi; library card.');await browser.close()})().catch(e=>{console.error(e);process.exit(1)});

