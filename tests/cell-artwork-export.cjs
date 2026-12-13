const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.ATLAS_URL||'http://127.0.0.1:8765',out='screenshots',art='artwork';
const mkdir=p=>fs.mkdirSync(p,{recursive:true});mkdir(out);mkdir(art);
(async()=>{
const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const version of ['before','after']){
 await page.goto(base+'/'+version+'/simulations/cell.html?art=svg');await page.locator('#figure svg').waitFor();
 for(const [t,name] of [['animal','動物細胞'],['plant','植物細胞'],['bacteria','原核細胞（細菌）']]){
  await page.locator('#cells').getByRole('button',{name,exact:true}).click();
  await page.locator('#figure svg').screenshot({path:out+'/'+version+'-'+t+'-figure.png'});
  await page.screenshot({path:out+'/'+version+'-'+t+'-page.png',fullPage:true});
 }
}
await page.goto(base+'/after/simulations/cell.html?art=svg');await page.locator('#figure svg').waitFor();
for(const [name,id] of [['動物細胞','nuc'],['動物細胞','mito'],['動物細胞','rer'],['動物細胞','gol'],['植物細胞','chl'],['植物細胞','pd'],['原核細胞（細菌）','om'],['原核細胞（細菌）','pg'],['原核細胞（細菌）','peri'],['原核細胞（細菌）','flag']]){
 await page.locator('#cells').getByRole('button',{name,exact:true}).click();
 await page.locator('#legend-'+id).click();
 assert.equal(await page.locator('#legend-'+id).getAttribute('aria-pressed'),'true');
 await page.locator('#detailControls button').click();
 await page.locator('#figure svg').waitFor();
 assert.ok(await page.locator('#figure svg text').count()>0);
 await page.screenshot({path:out+'/detail-'+id+'.png',fullPage:true});
 await page.locator('#detailControls button').click();
}
await page.locator('#cells').getByRole('button',{name:'原核細胞（細菌）',exact:true}).click();
for(const id of ['om','pg','peri','mem','dna','pili','flag'])assert.equal(await page.locator('#figure [data-structure="'+id+'"]').count(),1);
assert.equal(await page.locator('#figure [data-structure="wall"]').count(),0);
let point=await page.locator('#figure svg').evaluate(s=>{const p=new DOMPoint(423,156).matrixTransform(s.getScreenCTM());return {x:p.x,y:p.y}});
await page.mouse.click(point.x,point.y);assert.equal(await page.locator('#legend-pg').getAttribute('aria-pressed'),'true');
await page.getByRole('button',{name:'名称を隠す',exact:true}).click();assert.match(await page.locator('aside h2').innerText(),/非表示/);assert.match(await page.locator('#legend-pg').innerText(),/構造/);
await page.getByRole('button',{name:'名称を表示',exact:true}).click();
await page.locator('#cells').getByRole('button',{name:'動物細胞',exact:true}).click();
await page.getByRole('button',{name:'段階的提示',exact:true}).click();assert.equal(await page.locator('#figure [data-structure="nuc"]').getAttribute('data-stage-hidden'),'true');
await page.getByRole('button',{name:'次へ',exact:true}).click();assert.equal(await page.locator('#figure [data-structure="nuc"]').getAttribute('data-stage-hidden'),null);
assert.equal(await page.locator('#figure [data-structure="rer"]').getAttribute('data-stage-hidden'),null);
await page.getByRole('button',{name:'最初から',exact:true}).click();assert.equal(await page.locator('#figure [data-structure="nuc"]').getAttribute('data-stage-hidden'),'true');
await page.getByRole('button',{name:'段階的提示を終了',exact:true}).click();
const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});mobile.on('pageerror',e=>errors.push(e.message));
await mobile.goto(base+'/after/simulations/cell.html?art=svg');await mobile.locator('#figure svg').waitFor();
await mobile.locator('#cells').getByRole('button',{name:'植物細胞',exact:true}).tap();await mobile.locator('#legend-chl').tap();await mobile.locator('#detailControls button').tap();
assert.ok(await mobile.locator('.detail-list li').count()>6);assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
await mobile.screenshot({path:out+'/mobile-chloroplast.png',fullPage:true});
await mobile.getByRole('button',{name:'＋',exact:true}).tap();assert.match(await mobile.locator('#zoomValue').innerText(),/125/);
await mobile.getByRole('button',{name:'名称を隠す',exact:true}).tap();assert.equal(await mobile.locator('.detail-list').count(),0);
await mobile.getByRole('button',{name:'名称を表示',exact:true}).tap();
await page.goto(base+'/after/simulations/cell-artwork/index.html');await page.locator('#whole svg').first().waitFor();
const data=await page.evaluate(()=>{
 const all={},meta={};
 for(const [t,o] of Object.entries(TYPES)){
  const wrap=document.createElement('div');wrap.innerHTML=cellArt(t,{interactive:false,label:false});const svg=wrap.firstElementChild;document.body.append(svg);
  all[t+'.svg']=serialize(svg);let regions=[];
  for(const g of svg.querySelectorAll('[data-structure]')){const id=g.dataset.structure,b=g.getBBox();regions.push({id,bounds:{x:b.x,y:b.y,width:b.width,height:b.height},svg:g.outerHTML});const copy=svg.cloneNode(true);copy.querySelectorAll('[data-structure]').forEach(e=>{if(e.dataset.structure!==id)e.remove()});all['parts/'+t+'/'+id+'.svg']=serialize(copy)}
  all[t+'-regions.json']=JSON.stringify({viewBox:svg.getAttribute('viewBox'),method:'SVG painted paths, not bounding box',parts:regions},null,2);meta[t]=regions.map(x=>x.id);svg.remove();
 }
 for(const id of Object.keys(D)){const div=document.createElement('div');div.innerHTML=detailArt(id,false);all['detail/'+id+'.svg']=serialize(div.firstElementChild);div.innerHTML=detailArt(id,true);all['detail/'+id+'-labelled.svg']=serialize(div.firstElementChild)}
 return {all,meta};
});
for(const [name,value] of Object.entries(data.all)){const p=art+'/'+name;mkdir(require('node:path').dirname(p));fs.writeFileSync(p,value)}
assert.equal(Object.keys(data.meta).length,3);assert.ok(data.meta.bacteria.includes('pg')&&data.meta.bacteria.includes('om')&&data.meta.bacteria.includes('peri'));
const download=page.waitForEvent('download');await page.locator('#whole').getByRole('button',{name:'名称なしSVG',exact:true}).first().click();assert.equal((await download).suggestedFilename(),'animal.svg');
await page.screenshot({path:out+'/artwork-gallery.png',fullPage:false});
assert.deepEqual(errors,[]);console.log('PASS: original SVGs, regions, three models, ten details, click, labels, stage and mobile',JSON.stringify(data.meta));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});