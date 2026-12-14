'use strict';
const $=id=>document.getElementById(id), work=$('work'), keys=Object.keys(PROTISTS);
let id='para',stageNo=0,selected=-1,zoom=1,names=true;
let paraMotion=null,protistMotion=null;
const paraMotionState={running:null,time:0};
const protistMotionStates={amo:{running:null,time:0},chl:{running:null,time:0}};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const button=(label,fn,pressed)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));return b};
function route(){const [a,b]=location.hash.slice(1).split('/');id=PROTISTS[a]?a:'para';stageNo=Math.min(PROTISTS[id].stages.length-1,Math.max(0,Number.parseInt(b,10)||0));selected=-1;zoom=1}
function navigate(next,n=0){id=next;stageNo=n;selected=-1;zoom=1;history.pushState(null,'','#'+id+'/'+stageNo);render()}
window.addEventListener('popstate',()=>{route();render()});
function diagram(stage){
 let out='<svg class="diagram" viewBox="0 0 724 724" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+esc(stage.name)+'の観察図"><image href="new-art/'+stage.asset+'.svg?v=violet1" width="724" height="724" pointer-events="none"/>';
 if(names&&stage.asset==='volCell')out+='<g pointer-events="none"><text x="202" y="633" font-size="22" text-anchor="middle" fill="#36413b">体細胞（模式）</text><text x="510" y="633" font-size="22" text-anchor="middle" fill="#36413b">生殖細胞（模式）</text></g>';
 const used=[];
 stage.parts.forEach((p,i)=>{const directions=[[-1,-1],[1,-1],[-1,1],[1,1],[1,-1],[-1,1]];let chosen=null;
 for(const radius of [37,53,70,92]){for(let j=0;j<8;j++){const a=(i+j)*Math.PI/4,bx=p.x+Math.cos(a)*radius,by=p.y+Math.sin(a)*radius;if(bx<24||bx>700||by<24||by>700||used.some(([x,y])=>Math.hypot(bx-x,by-y)<44)||stage.parts.some((q,k)=>k!==i&&Math.hypot(bx-q.x,by-q.y)<22))continue;chosen=[bx,by];break}if(chosen)break}
 const [x,y]=chosen||[Math.min(700,Math.max(24,p.x+30)),Math.min(700,Math.max(24,p.y-30))];used.push([x,y]);out+='<g class="target '+(selected===i?'current':'')+'" data-part="'+i+'" role="button" tabindex="0" aria-label="'+esc(names?p.name:'部位 '+(i+1))+'" aria-pressed="'+(selected===i)+'"><title>'+esc(names?p.name:'部位 '+(i+1))+'</title><circle class="halo" cx="'+p.x+'" cy="'+p.y+'" r="22"/><path class="leader" d="M'+p.x+' '+p.y+'L'+x+' '+y+'"/><circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#315e49" stroke="white"/><circle cx="'+x+'" cy="'+y+'" r="25" fill="transparent"/><circle class="disc" cx="'+x+'" cy="'+y+'" r="16"/><text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" font-size="17">'+(i+1)+'</text></g>';
 });
 return out+'</svg>';
}
function select(i){const can=$('figure'),x=can.scrollLeft,y=can.scrollTop,p=window.scrollY;selected=i;render(false);$('figure').scrollLeft=x;$('figure').scrollTop=y;window.scrollTo(0,p)}
function setZoom(z){zoom=Math.max(1,Math.min(3,z));const f=$('figure');f.classList.toggle('zoomed',zoom>1);f.firstElementChild.style.width=zoom*100+'%';$('zoomValue').textContent=Math.round(zoom*100)+'%';if(zoom===1){f.scrollLeft=0;f.scrollTop=0}}
const narrow=matchMedia('(max-width:900px)');
function placeInfo(){const box=$('partInfo');if(!box)return;if(narrow.matches)$('figure').after(box);else $('partList').before(box)}
narrow.addEventListener('change',placeInfo);
function render(rebuildNav=true){
 const o=PROTISTS[id],st=o.stages[stageNo];
 const animated=id==='para'&&st.asset==='para';
 const motionKind=(id==='amo'&&st.asset==='amo')||(id==='chl'&&st.asset==='chlProto')?id:null;
 paraMotion?.destroy();paraMotion=null;
 protistMotion?.destroy();protistMotion=null;
 if(rebuildNav){$('species').replaceChildren(...keys.map(k=>{const b=button('',()=>navigate(k),k===id);b.dataset.species=k;b.innerHTML='<img src="new-art/'+PROTISTS[k].stages[0].asset+'.svg?v=violet1" alt=""><span>'+PROTISTS[k].name+'</span>';return b}))}
 work.innerHTML='<div class="heading"><div><span class="eyebrow">'+esc(o.group)+'</span><h2>'+esc(o.name)+'</h2><i>'+esc(o.latin)+'</i></div><div><b>'+esc(o.size)+'</b><p class="muted">大きさは代表例。各図は縮尺不同。</p></div></div><div class="row stages" id="stages"></div><div class="layout"><article class="panel"><div class="row tools" id="tools"></div><div class="canvas" id="figure" tabindex="0">'+diagram(st)+'</div><p class="caption">'+esc(st.lead)+'　学習用の独自模式図。実際の観察写真ではありません。</p></article><aside class="panel"><span class="eyebrow">STRUCTURES</span><h3 style="margin:0">構造を観察</h3><div id="partInfo" class="part-info" aria-live="polite"></div><div id="partList" class="partlist"></div><div id="detailLink"></div></aside></div><div class="facts">'+[['生息環境',o.habitat],['運動',o.movement],['栄養獲得',o.nutrition],['増殖・生殖',o.reproduction],['識別・観察のポイント',o.observe]].map(([title,body])=>'<article class="panel fact"><h3>'+title+'</h3><p>'+esc(body)+'</p></article>').join('')+'</div><details class="panel sources"><summary>参照資料・大きさの根拠</summary><ul>'+o.sources.map(k=>'<li><a target="_blank" rel="noopener" href="'+PROTO_SOURCES[k][1]+'">'+esc(PROTO_SOURCES[k][0])+'</a></li>').join('')+'</ul><p>図は本文・図の説明を参照して独自に模式化しています。個体差や発達段階、観察条件で形態・大きさは変わります。</p></details>';
 if(o.stages.length>1){o.stages.forEach((s,n)=>{const b=button(s.name,()=>navigate(id,n),n===stageNo);b.dataset.stage=n;$('stages').append(b)});if(id==='dic'||id==='sap'){const lastAsexual=id==='sap'?o.stages.length-2:o.stages.length-1;const next=button(stageNo>=lastAsexual?'単細胞・栄養体へ戻る →':'次の段階 →',()=>navigate(id,stageNo>=lastAsexual?0:stageNo+1));$('stages').append(next)}}
 $('tools').append(button('−',()=>setZoom(zoom-.25)),button('＋',()=>setZoom(zoom+.25)),button('全体表示',()=>setZoom(1)));const z=document.createElement('span');z.id='zoomValue';$('tools').append(z,button(names?'名称を隠す':'名称を表示',()=>{names=!names;render(false)},!names));
 if(animated){
  const motionButton=button('動きを準備中',()=>{});motionButton.id='para-motion-toggle';motionButton.disabled=true;$('tools').append(motionButton);
  const motionNote=document.createElement('p');motionNote.id='para-motion-note';motionNote.className='para-motion-note';$('tools').after(motionNote);
 }
 if(motionKind){
  const motionButton=button('動きを準備中',()=>{});motionButton.id='protist-motion-toggle';motionButton.disabled=true;$('tools').append(motionButton);
  const motionNote=document.createElement('p');motionNote.id='protist-motion-note';$('tools').after(motionNote);
 }
 if(id==='para'){
  const open=document.createElement('a');open.href='protist-observe.html#para';open.textContent='自由観察・拡大図へ →';$('tools').append(open)
 }
 const a=document.createElement('a');a.href='new-art/'+st.asset+'.svg?v=violet1';a.download=st.asset+'.svg';a.textContent='原図を保存';$('tools').append(a);
 if(animated){const source=document.createElement('li');source.innerHTML='<a href="organism-sources.html">繊毛・収縮胞の動き：表現の説明と参照資料</a>';$('work').querySelector('.sources ul').append(source)}
 if(motionKind){const source=document.createElement('li');source.innerHTML='<a href="organism-sources.html#protist-motion">仮足・鞭毛の動き：表現の説明と参照資料</a>';$('work').querySelector('.sources ul').append(source)}
 const info=$('partInfo');
 if(selected>=0&&st.parts[selected]){const p=st.parts[selected];info.innerHTML='<small>部位 '+(selected+1)+'</small><h3>'+esc(names?p.name:'名称を非表示')+'</h3><p>'+esc(names?p.desc:'図の位置と機能を考え、名称表示で確認しましょう。')+'</p>'}
 else info.innerHTML='<p>図中の番号または部位名を選ぶと、位置と働きが対応して表示されます。</p>';
 st.parts.forEach((p,i)=>{const b=button('',()=>select(i),selected===i);b.id='part-'+i;b.innerHTML='<span class="num">'+(i+1)+'</span><span>'+esc(names?p.name:'部位 '+(i+1))+'</span>';b.setAttribute('aria-label',names?p.name:'部位 '+(i+1));const marker=work.querySelector('[data-part="'+i+'"]');const preview=on=>{b.classList.toggle('preview',on);marker.classList.toggle('preview',on)};for(const el of [b,marker]){el.onmouseenter=()=>preview(true);el.onmouseleave=()=>preview(false);el.onfocus=()=>preview(true);el.onblur=()=>preview(false)}marker.onclick=()=>select(i);marker.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i)}};$('partList').append(b)});
 if(id==='vol'&&stageNo===0)$('detailLink').append(button('構成細胞を詳しく観察 →',()=>navigate('vol',1)));else if(id==='vol')$('detailLink').append(button('← 群体全体に戻る',()=>navigate('vol',0)));
 placeInfo();setZoom(zoom);
 if(animated){
  if(window.ParameciumMotion)paraMotion=window.ParameciumMotion.mount({diagram:$('figure').querySelector('.diagram'),button:$('para-motion-toggle'),note:$('para-motion-note'),state:paraMotionState});
  else{$('para-motion-toggle').textContent='静止図を表示';$('para-motion-note').textContent='動きを読み込めませんでした。静止図で観察できます。'}
 }
 if(motionKind){
  if(window.ProtistMotion)protistMotion=window.ProtistMotion.mount({kind:motionKind,diagram:$('figure').querySelector('.diagram'),button:$('protist-motion-toggle'),note:$('protist-motion-note'),state:protistMotionStates[motionKind]});
  else{$('protist-motion-toggle').textContent='静止図を表示';$('protist-motion-note').textContent='動きを読み込めませんでした。静止図で観察できます。'}
 }
}
route();history.replaceState(null,'','#'+id+'/'+stageNo);render();
