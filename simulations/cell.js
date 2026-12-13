'use strict';
const $=id=>document.getElementById(id), work=$('work');
const MODE_HASH={4:'photos'};
let type='animal',mode=0,selected=null,part=null,zoom=1,labels=true,staged=false,stage=0,fromWhole=false;
const STAGES={};
STAGES.arch=[['cyto','archLayer','archMem'],['archDNA'],['rib']];STAGES.yeast=[['cyto','yeastWall','mem'],['nuc'],['mito','vac'],['yeastER','yeastGol','rib'],['bud']];
const visibleIds=()=>staged?STAGES[type].slice(0,stage+1).flat():TYPES[type].ids;
const label=id=>D[id][0]+($('english').checked?' / '+D[id][1]:'');
const btn=(s,fn,p)=>{let b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=fn;if(p!==undefined)b.setAttribute('aria-pressed',String(p));return b};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const snapshot=()=>({atlas:true,type,mode,selected,part,zoom,labels,staged,stage,fromWhole,english:$('english').checked,level:$('level').value,scrollX:$('figure')?.scrollLeft||0,scrollY:$('figure')?.scrollTop||0,pageY:window.scrollY});
const hash=()=> '#'+type+(mode===1?'/'+selected:MODE_HASH[mode]?'/'+MODE_HASH[mode]:'');
function record(push=false){history[push?'pushState':'replaceState'](snapshot(),'',hash())}
function parseRoute(){const [t,id]=location.hash.slice(1).split('/');type=Object.hasOwn(TYPES,t)?t:'animal';mode=0;selected=null;part=null;zoom=1;staged=false;stage=0;fromWhole=false;if(TYPES[type].ids.includes(id)){mode=1;selected=id}else{const m=Object.keys(MODE_HASH).find(k=>MODE_HASH[k]===id);if(m)mode=Number(m)}}
function restore(s){if(!s?.atlas||![0,1,4].includes(s.mode)){parseRoute();render();record();return}({type,mode,selected,part,zoom,labels,staged,stage,fromWhole}=s);$('english').checked=!!s.english;$('level').value=s.level||'0';render();requestAnimationFrame(()=>{if($('figure')){$('figure').scrollLeft=s.scrollX||0;$('figure').scrollTop=s.scrollY||0}window.scrollTo(0,s.pageY||0)})}
window.addEventListener('popstate',e=>restore(e.state));
function newScreen(push=true){render();record(push);if(mode===1)$('detailTitle')?.focus({preventScroll:true});work.scrollIntoView({block:'start',behavior:'instant'})}
function select(id){if(!TYPES[type].ids.includes(id))return;record();mode=1;selected=id;part=null;zoom=1;fromWhole=true;newScreen()}
function backToCell(){if(mode!==1)return;if(fromWhole){history.back();return}mode=0;selected=null;part=null;zoom=1;fromWhole=false;newScreen(false)}
function stepStructure(delta){const ids=TYPES[type].ids,i=ids.indexOf(selected)+delta;if(i<0||i>=ids.length)return;selected=ids[i];part=null;zoom=1;newScreen(false)}
function keepRender(focus){const fig=$('figure'),x=fig?.scrollLeft||0,y=fig?.scrollTop||0,page=window.scrollY;render();if($('figure')){$('figure').scrollLeft=x;$('figure').scrollTop=y}if(focus)$(focus)?.focus({preventScroll:true});window.scrollTo(0,page);record()}
function setZoom(n,save=true){zoom=Math.max(1,Math.min(3,n));const fig=$('figure');if(fig){fig.classList.toggle('is-zoomed',zoom>1);fig.firstElementChild.style.width=(zoom*100)+'%';fig.firstElementChild.style.maxWidth='none';if(zoom===1){fig.scrollLeft=0;fig.scrollTop=0}}if($('zoomValue'))$('zoomValue').textContent=Math.round(zoom*100)+'%';if(save)record()}
function keyAction(el,fn){el.onclick=fn;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}}
const pin=(x,y,n,name,attrs='',r=14)=>'<g class="atlas-pin" '+attrs+'><title>'+esc(name)+'</title><circle class="pin-hit" cx="'+x+'" cy="'+y+'" r="'+(r+11)+'"/><circle class="pin-disc" cx="'+x+'" cy="'+y+'" r="'+r+'"/><text x="'+x+'" y="'+(y+r*.34)+'" text-anchor="middle" font-size="'+(r+1)+'">'+n+'</text></g>';
// Synchronize the list and artwork without changing the observation state.
function linkPreview(button,selector){
 const targets=[...work.querySelectorAll(selector)],preview=on=>{button.classList.toggle('linked-preview',on);targets.forEach(el=>el.classList.toggle('linked-preview',on))};
 button.addEventListener('mouseenter',()=>preview(true));button.addEventListener('mouseleave',()=>preview(false));button.addEventListener('focus',()=>preview(true));button.addEventListener('blur',()=>preview(false));
 for(const el of targets){el.addEventListener('mouseenter',()=>preview(true));el.addEventListener('mouseleave',()=>preview(false));el.addEventListener('focus',()=>preview(true));el.addEventListener('blur',()=>preview(false))}
}
const narrow=matchMedia('(max-width:850px)');
function placePartInfo(){const info=$('partInfo'),list=$('partList'),figure=$('figure');if(!info||!list||!figure)return;if(narrow.matches){figure.after(info)}else{list.before(info)}}
narrow.addEventListener('change',placePartInfo);
function atlasWhole(){
 const ids=visibleIds(),regions=AI_REGIONS[type],marks=WHOLE_MARKS[type];
 const image='<image href="'+aiImage(type)+'" width="724" height="724" pointer-events="none"/>';
 let out='<svg class="diagram ai-diagram atlas-whole" viewBox="0 0 724 724" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+TYPES[type].label+'の観察図">';
 if(staged){
  const shapes=ids.filter(id=>id!=='cyto'&&regions[id]).map(id=>'<g fill="white" stroke="white">'+regions[id].replaceAll('data-stroke="true"','data-stroke="true"')+'</g>').join('');
  out+='<defs><mask id="stage-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="724" height="724"><rect width="724" height="724" fill="black"/>'+shapes+'</mask></defs><g opacity=".20">'+image+'</g><g mask="url(#stage-mask)">'+image+'</g>';
 }else out+=image;
 for(const [id,shape] of Object.entries(regions)){if(!ids.includes(id))continue;out+='<g class="ai-hit" data-part="'+id+'" role="button" tabindex="0" aria-label="'+esc(labels?label(id):'構造 '+(TYPES[type].ids.indexOf(id)+1))+'" fill="transparent" stroke="transparent"><title>'+esc(labels?label(id):'構造 '+(TYPES[type].ids.indexOf(id)+1))+'</title>'+shape+'</g>'}
 for(const id of ids){if(!marks[id])continue;const [x,y]=marks[id],n=TYPES[type].ids.indexOf(id)+1;out+=pin(x,y,n,labels?label(id):'構造 '+n,'data-part="'+id+'" aria-hidden="true"',13)}
 return out+'</svg>';
}
const RATIOS={mito:833/1250,chl:833/1250,mem:625/1250,nuc:403/459,envelope:399/379,rer:80/121,ser:91/120,gol:91/116,lys:99/97,vac:100/94,wall:185/79,cent:80/111,cytoSk:79/116,rib:1,per:64/69,ves:53/61,nucleolus:111/110,pd:60/83,dna:185/262,plasmid:79/93,pili:111/160,flag:295/228,cyto:68/41};
function atlasDetail(asset,items){
 const H=1000*(RATIOS[asset]||1),W=1000,pad=35;
 // Keep narrow portrait crops from dominating the screen. The viewBox always
 // uses source-image coordinates and does not change when labels are toggled.
 let out='<svg class="diagram ai-diagram atlas-detail" style="--aspect:'+((W+2*pad)/(H+2*pad))+'" viewBox="'+(-pad)+' '+(-pad)+' '+(W+2*pad)+' '+(H+2*pad)+'" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+esc(labels?label(selected)+'の詳細図':'構造の詳細図')+'"><image href="'+aiImage(asset)+'" width="'+W+'" height="'+H+'" preserveAspectRatio="none" pointer-events="none"/>';
 if(labels&&NEW_CELL_CAPTIONS[asset])out+='<g class="art-captions" pointer-events="none">'+NEW_CELL_CAPTIONS[asset].map(([x,y,t,s])=>'<text x="'+x*W/724+'" y="'+y*H/724+'" font-size="'+s*W/724+'" text-anchor="middle" fill="#36413b" stroke="none">'+esc(t)+'</text>').join('')+'</g>';
 const placed=[],targets=items.map(([, ,x,y])=>x===null||y===null?null:[x*W/100,y*H/100]);
 items.forEach(([name,en,x,y],i)=>{
  if(x===null||y===null)return;
  const [ax,ay]=targets[i];
  const dirs=[[-1,-1],[1,-1],[-1,1],[1,1],[1,-1],[-1,1],[1,1],[-1,-1]];
  let [dx,dy]=dirs[i%dirs.length];if(x<12)dx=1;if(x>88)dx=-1;if(y<10)dy=1;if(y>90)dy=-1;
  const angle=Math.atan2(dy,dx),candidates=[];
  for(const radius of [44,65,88,112,140,174,210])for(const turn of [0,1,-1,2,-2,3,-3,4]){
   const a=angle+turn*Math.PI/4,bx=ax+radius*Math.cos(a),by=ay+radius*Math.sin(a);
   if(bx<0||bx>W||by<0||by>H)continue;
   const clearance=Math.min(...placed.map(([px,py])=>Math.hypot(px-bx,py-by)),Infinity);
   const targetClearance=Math.min(...targets.filter((t,j)=>t&&j!==i).map(([px,py])=>Math.hypot(px-bx,py-by)),Infinity);
   candidates.push({bx,by,clearance,targetClearance,score:Math.min(clearance,62)+Math.min(targetClearance,34)-radius*.1});
  }
  const chosen=candidates.find(c=>c.clearance>=62&&c.targetClearance>=34)||candidates.sort((a,b)=>b.score-a.score)[0]||{bx:ax,by:ay};
  const {bx,by}=chosen;placed.push([bx,by]);dx=bx>=ax?1:-1;dy=by>=ay?1:-1;const on=part===i;
  out+='<g class="detail-anchor '+(on?'current':'')+'" data-subpart="'+i+'" role="button" tabindex="0" aria-pressed="'+on+'" aria-label="'+esc(labels?name:'部位 '+(i+1))+'"><title>'+esc(labels?name:'部位 '+(i+1))+'</title><circle class="detail-halo" cx="'+ax+'" cy="'+ay+'" r="25"/><path class="leader" d="M'+ax+' '+ay+' L'+bx+' '+by+'"/><circle class="target-dot" cx="'+ax+'" cy="'+ay+'" r="4"/>'+pin(bx,by,i+1,labels?name:'部位 '+(i+1),'',17);
  if(on&&labels){const width=Math.min(390,Math.max(100,name.length*24+28)),tx=Math.max(6,Math.min(W-width-6,bx+dx*24-(dx<0?width:0))),ty=Math.max(6,Math.min(H-40,by-44));out+='<g class="selected-caption" pointer-events="none"><rect x="'+tx+'" y="'+ty+'" width="'+width+'" height="37" rx="9"/><text x="'+(tx+width/2)+'" y="'+(ty+25)+'" text-anchor="middle" font-size="23">'+esc(name)+'</text></g>'}
  out+='</g>';
 });
 return out+'</svg>';
}
function controlBar(container,detail){
 container.append(btn('−',()=>setZoom(zoom-.25)),btn('＋',()=>setZoom(zoom+.25)),btn('全体表示',()=>setZoom(1)));
 const z=document.createElement('span');z.id='zoomValue';container.append(z);
 const b=btn(labels?'名称を隠す':'名称を表示',()=>{labels=!labels;keepRender('nameToggle')},!labels);b.id='nameToggle';container.append(b);
 if(!detail){container.append(btn(staged?'段階的提示を終了':'段階的提示',()=>{staged=!staged;stage=0;keepRender()},staged))}
 const a=document.createElement('a');a.className='raw-link';a.href=aiImage(detail?aiDetailId(selected,type):type);a.download=(detail?selected:type)+(NEW_CELL_ART.has(detail?aiDetailId(selected,type):type)?'.svg':'.webp');a.textContent='原画を保存';container.append(a);
}
function render(){
 if(!['arch','yeast'].includes(type)&&!(type==='plant'&&selected==='pd')){
   location.replace('cell.html?v=atlas4#'+type+(mode===1?'/'+selected:''))
   return
 }
 const title=type==='plant'?'原形質連絡':TYPES[type].label
 document.title=title+'｜細胞図鑑｜見える生物学'
 $('specimen').textContent=title
 $('main-atlas').href='cell.html?v=atlas4'+(type==='plant'?'#plant':'')
 $('level').closest('.row').hidden=mode===4
 if(mode===4){
   extensionPhoto(EXT_MICROSCOPY[type])
   const link=document.createElement('a')
   link.href='#'+type
   link.textContent='観察図に戻る'
   work.prepend(link)
   return
 }
 if(mode===1){renderDetail();return}
 const ids=visibleIds(),marks=WHOLE_MARKS[type];
 work.innerHTML='<div class="atlas-heading"><div><span class="eyebrow">CELL ATLAS / 自由観察</span><h2>'+TYPES[type].label+'</h2></div><p>図の番号または構造名を選ぶと、詳細を観察できます。</p></div><div class="layout atlas-layout"><div class="panel artpanel"><div class="row atlas-tools" id="tools"></div><div id="stageControls"></div><div id="figure" tabindex="0" aria-label="細胞全体の観察図。拡大時はスクロールで移動できます。">'+atlasWhole()+'</div><p class="muted figcaption">'+(NEW_CELL_ART.has(type)?'学習用模式図':'学習用AI模式図')+'・縮尺不同。'+TYPES[type].note+'</p></div><aside class="panel atlas-side"><div class="eyebrow">STRUCTURES</div><h2>構造を選択</h2><p class="muted">気になる部位を選んで、形と働きの関係を学びましょう。</p><div id="legend" class="atlas-list"></div></aside></div>';
 controlBar($('tools'),false);
 const photo=document.createElement('a')
 photo.href='#'+type+'/photos'
 photo.textContent='顕微鏡写真'
 $('tools').append(photo)
// External reference only; no third-party content is embedded or copied.
// Terms checked 2026-12-13 (updated 2026-10-28), sections 3, 9, 17:
// https://app.astra-ai.co/terms-conditions
// The public Lab catalogue describes Cell 3D. Individual permission was not obtained.
 if(type==='plant'){
  const card=document.createElement('div');card.className='part-info';
  const a=document.createElement('a');a.href='https://app.astra-ai.co/ja-JP/lab/plant-cell-3d';a.target='_blank';a.rel='noopener noreferrer';a.textContent='3Dで観察する ― Astra AI（外部サイト）';a.style.cssText='display:inline-block;padding:10px 12px;background:#315e49;color:white;border-radius:8px;font-weight:700;text-decoration:none';
  const p=document.createElement('p');p.textContent='立体的な配置を、外部の3D教材で観察できます。提供：Astra AI／細胞3D。利用条件はリンク先でご確認ください。';
  const terms=document.createElement('a');terms.href='https://app.astra-ai.co/terms-conditions';terms.target='_blank';terms.rel='noopener noreferrer';terms.textContent='外部サービスの利用規約';terms.style.fontSize='12px';
  card.append(a,p,terms);$('legend').after(card);
 }

 if(staged){const row=$('stageControls');row.className='row study-control';const prev=btn('前へ',()=>{stage--;keepRender()});prev.disabled=stage===0;const next=btn('次へ',()=>{stage++;keepRender()});next.disabled=stage>=STAGES[type].length-1;row.append(prev,next,btn('最初から',()=>{stage=0;keepRender()}));const status=document.createElement('span');status.className='stage-status';status.textContent=(stage+1)+' / '+STAGES[type].length+'　未提示部位は薄く表示';row.append(status)}
 for(const id of ids){const n=TYPES[type].ids.indexOf(id)+1;const b=btn('',()=>select(id));b.id='legend-'+id;b.innerHTML='<span class="atlas-num">'+n+'</span><span>'+esc(labels?label(id):'構造 '+n)+(marks[id]?'':'<small>全体図では不明瞭</small>')+'</span><span class="arrow">›</span>';b.setAttribute('aria-label',labels?label(id):'構造 '+n);$('legend').append(b)}
 work.querySelectorAll('[data-part]').forEach(g=>keyAction(g,()=>select(g.dataset.part)));for(const id of ids)linkPreview($('legend-'+id),'[data-part="'+id+'"]');setZoom(zoom,false)
}
function renderDetail(){
 const id=selected,asset=aiDetailId(id,type),items=DETAIL_PARTS[asset]||[],i=TYPES[type].ids.indexOf(id),hasName=labels;
 const title=hasName?label(id):'構造の詳細';
 const mainText=hasName?(id==='archMem'?ETHER_TEXT+' 膜の安定性には炭化水素鎖や膜全体の構成も関わる。H. volcanii の二分子膜と、別のアーキアの一分子膜を区別して観察しよう。':[D[id][3],Number($('level').value)>0?D[id][3+Number($('level').value)]:null].filter(Boolean).join(' ')):'形態から名称と機能を考え、名称表示で答えを確認しましょう。';
 const context=asset==='yeast'?'独自の全体模式図（細胞質の位置観察用）':NEW_CELL_ART.has(asset)?'独自の科学模式図':AI_APPROVED.has(asset)?'採用原画':AI_CONTEXT.has(asset)?'全体図の部分拡大':'AI生成素材';
 work.innerHTML='<div class="row detail-nav" id="detailNav"></div><div class="atlas-heading"><div><span class="eyebrow">'+TYPES[type].label+' / 詳細観察 '+(i+1)+' / '+TYPES[type].ids.length+'</span><h2 id="detailTitle" tabindex="-1">'+esc(title)+'</h2></div><p>'+esc(mainText)+'</p></div><div class="layout atlas-layout"><div class="panel artpanel"><div id="tools" class="row atlas-tools"></div><div id="figure" tabindex="0" aria-label="詳細図。番号を選ぶと該当位置が強調されます。">'+atlasDetail(asset,items)+'</div><p class="muted figcaption">'+context+'・模式図（縮尺不同）。番号と引き出し線は原画と別に表示しています。'+(asset==='chl'?' チラコイド膜系は包膜と独立しています。':asset==='mem'?' 原画は動物細胞膜の例です。コレステロールは6員環3個・5員環1個の縮合環をもちます。植物細胞では主に植物ステロールが含まれます。':'')+'</p></div><aside class="panel atlas-side"><div class="eyebrow">DETAILS</div><h2>内部の部位</h2><div id="partInfo" class="part-info" aria-live="polite"></div><div class="atlas-list" id="partList"></div></aside></div>';
 const nav=$('detailNav'),back=btn('← 細胞全体に戻る',backToCell);back.id='backToCell';back.className='primary';const prev=btn('‹ 前の構造',()=>stepStructure(-1));prev.disabled=i===0;const next=btn('次の構造 ›',()=>stepStructure(1));next.disabled=i===TYPES[type].ids.length-1;nav.append(back);if(type!=='plant')nav.append(prev,next);
 controlBar($('tools'),true);
 const info=$('partInfo');if(part===null||!items[part]){info.innerHTML='<p>図の番号、または下の部位名を選択してください。選択した位置と働きがここに表示されます。</p>'}else{
  const [name,en,x,y,rawDescription]=items[part];const description=rawDescription+(type==='yeast'&&id==='rib'?' 酵母の細胞質リボソームは80S。':'')+(type==='arch'&&id==='rib'?' 古細菌の細胞質リボソームは70S。':'')+(type==='plant'&&id==='mem'&&en==='Cholesterol'?' この原画は動物細胞膜の例で、植物の細胞膜には主に植物ステロールが含まれる。':'');info.innerHTML='<small>部位 '+(part+1)+(x===null?' / 図では判別できない構造':' / 図中の位置')+'</small><h3>'+esc(hasName?name+($('english').checked?' / '+en:''):'名称を非表示にしています')+'</h3><p>'+esc(hasName?description:'名称表示で構造と働きを確認しましょう。')+'</p>';
 }
 items.forEach(([name,en,x,y],j)=>{const b=btn('',()=>{part=j;keepRender('part-'+j)},part===j);b.id='part-'+j;b.innerHTML='<span class="atlas-num">'+(j+1)+'</span><span>'+esc(hasName?name+($('english').checked?' / '+en:''):'部位 '+(j+1))+(x===null?'<small>原画では判別不可</small>':'')+'</span><span class="arrow">›</span>';b.setAttribute('aria-label',hasName?name:'部位 '+(j+1));$('partList').append(b)});
 work.querySelectorAll('[data-subpart]').forEach(g=>keyAction(g,()=>{part=Number(g.dataset.subpart);keepRender('part-'+part)}));items.forEach((_,j)=>linkPreview($('part-'+j),'[data-subpart="'+j+'"]'));placePartInfo();setZoom(zoom,false)
}
// Actual microscopy, separate from the independently created teaching schematics.
// Source metadata and image content checked 2026-12-13.
const EXT_MICROSCOPY={
 arch:{
 title:'Haloferax volcanii（古細菌）',
 url:'https://upload.wikimedia.org/wikipedia/commons/b/b6/Haloferax_volcanii.png',
 source:'https://commons.wikimedia.org/wiki/File:Haloferax_volcanii.png',
 credit:'Yejineun, Haloferax volcanii.png, 2013（Wikimedia Commons）',
 license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',
 method:'位相差顕微鏡。寒天パッド上の培養細胞。株名・撮影倍率は出典に記載なし。スケールバー：10 µm。',
 observation:'丸形・楕円形などの細胞の輪郭と大きさの違いに注目しよう。S層、細胞膜、核様体、リボソームはこの写真だけでは識別できない。',
 width:695,height:518
 },
 yeast:{
 title:'Saccharomyces cerevisiae（出芽酵母）',
 url:'https://wwwn.cdc.gov/phil/PHIL_Images/22980/22980_lores.jpg',
 source:'https://wwwn.cdc.gov/phil/Details.aspx?pid=22980',
 credit:'CDC / Dr. Hardin, 1965, Public Health Image Library (PHIL) ID 22980（CDCウェブサイトの無料提供画像）',
 license:'パブリックドメイン（出典・提供者を表示）',licenseUrl:'https://wwwn.cdc.gov/phil/Details.aspx?pid=22980',
 method:'位相差顕微鏡。原撮影倍率900倍。表示倍率は画面サイズにより異なる。株名・スケールバーは出典に記載なし。',
 observation:'丸形や楕円形の母細胞に小さな芽が付いている例を探そう。内部の個々の小器官はこの写真からは特定しない。',
 width:700,height:460
 }
};
function extensionPhoto(meta){
 work.innerHTML='<div class="panel"><h2>顕微鏡写真と模式図</h2><div class="layout"><div><h3>学習用模式図（縮尺不同）</h3>'+aiWhole(type,{interactive:false})+'<p class="muted">内部構造を説明するための模式図で、実際の写真ではありません。</p></div><div><h3>実際の顕微鏡写真：'+esc(meta.title)+'</h3><figure style="margin:0"><img class="photo" id="micrograph" width="'+meta.width+'" height="'+meta.height+'" style="height:auto;max-height:none" alt="'+esc(meta.title)+'の位相差顕微鏡写真" referrerpolicy="no-referrer" src="'+meta.url+'"><p id="photoError" hidden>写真を読み込めませんでした。下の原典から確認できます。</p><figcaption><small>'+esc(meta.credit)+' / <a href="'+meta.source+'" target="_blank" rel="noopener noreferrer">原典</a> / <a href="'+meta.licenseUrl+'" target="_blank" rel="noopener noreferrer">'+esc(meta.license)+'</a> / 加工なし（配信元の画像を表示用に縮小）</small></figcaption></figure><p>'+esc(meta.method)+'</p><p>'+esc(meta.observation)+'</p><label>模式図との違い・観察した構造<textarea placeholder="図では見えるが、写真では見えない構造は？"></textarea></label></div></div></div>';
 const image=$('micrograph');image.onerror=()=>{$('photoError').hidden=false;image.hidden=true};if(image.complete&&!image.naturalWidth)image.onerror();
}
$('level').onchange=()=>{if(mode<2)keepRender();else record()};
$('english').onchange=()=>{if(mode<3)keepRender();else record()};
 if(history.state?.atlas){restore(history.state)}else{parseRoute();render();record()}
