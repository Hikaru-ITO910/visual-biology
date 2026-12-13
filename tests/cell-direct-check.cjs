const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const primaryURL=process.env.ATLAS_URL||'http://127.0.0.1:8765/after/simulations/cell.html';
const url=new URL('cell-lab.html',primaryURL).href;
const prefix=process.env.ATLAS_URL?'public-':'review-';
(async()=>{
fs.mkdirSync('screenshots',{recursive:true});const browser=await chromium.launch({headless:true}),p=await browser.newPage({viewport:{width:1440,height:1050}}),errors=[];
p.on('pageerror',e=>errors.push(e.message));
const shot=async(n,page=p)=>{await page.screenshot({path:'screenshots/'+prefix+n+'.png',fullPage:true})};
const ready=async(page)=>{await page.locator('#figure svg image').first().waitFor();const href=await page.locator('#figure svg image').first().getAttribute('href');assert.ok((await page.request.get(new URL(href,page.url()).href)).ok());await page.locator('#figure svg image').first().evaluate(async el=>{const img=new Image;img.src=el.href.baseVal;await img.decode();return img.naturalWidth})};
const go=async(name)=>p.locator('#cells').getByRole('button',{name,exact:true}).click();
const title=async id=>{await p.locator('#detailTitle').waitFor();assert.equal(await p.evaluate(()=>selected),id)};
const noOld=async()=>{assert.equal(await p.locator('#modes button').count(),5);assert.equal(await p.getByRole('button',{name:'拡大観察',exact:true}).count(),0);assert.equal(await p.getByRole('button',{name:'SVGで観察',exact:true}).count(),0);assert.ok(!(await p.locator('#work').innerText()).includes('構造確認用SVG'))};
const back=async()=>{await p.getByRole('button',{name:'← 細胞全体に戻る',exact:true}).click();await p.locator('.atlas-whole').waitFor()};
await require('./interactive-cell.cjs')(browser,primaryURL,prefix);
for(const type of ['animal','plant','bacteria']){
 await p.goto(url+'#'+type)
 await p.locator('[data-cell="'+type+'"][aria-pressed=true]').waitFor()
 assert.equal(new URL(p.url()).pathname,new URL(primaryURL).pathname)
 assert.equal(await p.locator('.atlas-whole').count(),0)
}
await p.goto(url+'#yeast');await ready(p);await noOld();
await p.locator('#legend-nuc').hover();assert.ok(await p.locator('[data-part="nuc"].atlas-pin').evaluate(e=>e.classList.contains('linked-preview')))
await p.getByRole('button',{name:'＋',exact:true}).click();assert.equal(await p.locator('#zoomValue').innerText(),'125%')
await p.getByRole('button',{name:'全体表示',exact:true}).click()
const tests=await p.evaluate(()=>Object.entries(TYPES).filter(([k])=>['arch','yeast'].includes(k)).map(([t,d])=>[t,d.label,d.ids]));
let count=0,parts=0;
for(const [t,n,ids] of tests){await go(n);for(const id of ids){await p.locator('#legend-'+id).click();await title(id);await ready(p);const num=await p.locator('#partList button').count();assert.ok(num>0,id+' detail empty');for(let j=0;j<num;j++){await p.locator('#part-'+j).click();assert.equal(await p.locator('#part-'+j).getAttribute('aria-pressed'),'true');assert.ok((await p.locator('#partInfo p').innerText()).length>8);parts++}await noOld();await back();count++}}
await p.goto(url+'#animal/compare');await p.locator('#compareGrid').waitFor()
assert.equal(await p.locator('#compareGrid image').count(),2)
await p.locator('[data-compare-cell="bacteria"] [data-compare-part="dna"]').click()
await p.locator('#reading h3').waitFor()
assert.match(p.url(),/#bacteria\/dna/)
await p.goBack();await p.locator('#compareGrid').waitFor()
for(const [name,sel,n] of [['比較','.compare svg',5],['大きさの比較','.sizepanel svg',3],['顕微鏡写真','img.photo',1],['確認テスト','#aiAnswers button',3]]){await p.locator('#modes').getByRole('button',{name,exact:true}).click();assert.equal(await p.locator(sel).count(),n)}
await p.locator('#aiAnswers button').first().click();assert.match(await p.locator('#aiQuizFeedback').innerText(),/正解/);
assert.deepEqual(errors,[]);console.log('PASS DIRECT: '+count+' supplemental structure routes / '+parts+' subparts, redirects, compare, photos and quiz');await browser.close()
})().catch(e=>{console.error(e);process.exit(1)});
