'use strict';
const $=id=>document.getElementById(id), work=$('work');
const MODES=['自由観察','拡大観察','比較','大きさの比較','顕微鏡写真'];
let type='animal',mode=0,selected=null,zoom=1,labels=true,staged=false,stage=0;
const STAGES={animal:[['cyto','mem'],['nuc','nucleolus','rer','ser'],['gol','ves'],['mito'],['rib'],['lys','per'],['cent','cytoSk']],plant:[['wall','cyto','mem'],['vac'],['nuc','nucleolus','rer','ser'],['chl','mito'],['gol','ves'],['rib','per'],['cytoSk','pd']],bacteria:[['peri','om','pg','cyto','mem'],['dna'],['rib'],['plasmid'],['pili','flag']]};
const visibleIds=()=>staged?STAGES[type].slice(0,stage+1).flat():TYPES[type].ids;
const label=id=>D[id][0]+($('english').checked?' / '+D[id][1]:'');
const btn=(s,fn,p)=>{let b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=fn;if(p!==undefined)b.setAttribute('aria-pressed',String(p));return b};
const change=m=>{mode=m;zoom=1;if(m!==0)staged=false;if(m===1&&!selected)selected=type==='bacteria'?'dna':'nuc';render()};
const choose=t=>{type=t;stage=0;selected=mode===1?(t==='bacteria'?'dna':'nuc'):null;zoom=1;render()};
function select(id){if(!visibleIds().includes(id))return;selected=id;zoom=1;render('legend-'+id)}
function setZoom(n){zoom=Math.max(1,Math.min(3,n));const figure=$('figure');if(figure){figure.firstElementChild.style.width=(zoom*100)+'%';figure.firstElementChild.style.maxWidth='none';if(zoom===1){figure.scrollLeft=0;figure.scrollTop=0}}if($('zoomValue'))$('zoomValue').textContent=Math.round(zoom*100)+'%'}
function render(focus){
$('cells').replaceChildren(...Object.keys(TYPES).map(t=>btn(TYPES[t].label,()=>choose(t),type===t)));
$('modes').replaceChildren(...MODES.map((m,i)=>btn(m,()=>change(i),mode===i)));
if(mode===2){compare();return}if(mode===3){work.innerHTML='<h2>図で比べる大きさ</h2><p>各段の図は同じ縮尺です。段が変わると拡大率も変わります。値は代表例で、実際の長さ・直径には幅があります。</p>'+sizeArt();return}if(mode===4){photos();return}
let ids=mode===0?visibleIds():TYPES[type].ids;if(selected&&!ids.includes(selected))selected=null;
if(mode===1&&!selected)selected=ids[0];
let art=mode===1?(type==='bacteria'&&selected==='mem'?detailArt('bactEnvelope',labels):detailArt(selected,labels)):cellArt(type,{selected,label:labels,visible:ids,name:label});
let body=selected&&!labels?'<h2>名称を非表示にしています</h2><p>形態と位置から構造の名前・役割を説明してみましょう。名称表示で答えを確認できます。</p>':selected?'<small>選択した構造</small><h2>'+label(selected)+'</h2><p>'+D[selected][3+Number($('level').value)]+'</p><p><b>構成：</b>'+D[selected][6].split('|').join('・')+'</p>':'<h2>細胞全体を観察</h2><p>図や構造名を選ぶと、形と機能が対応して表示されます。全体を見てから、気になる小器官を拡大しましょう。</p>';
work.innerHTML='<div class="notice">'+TYPES[type].note+' 模式図・縮尺不同。</div><div class="layout"><div class="panel artpanel"><div class="row" id="tools"></div><div id="figure" tabindex="0" aria-label="図の表示領域。拡大時はスクロールで移動できます。">'+art+'</div><p class="muted figcaption">膜は原則として1枚を1本の境界線で略記。二重膜は2枚の膜、リン脂質二重層は1枚の膜の分子構造です。細胞膜の詳細図で分子構造を観察できます。</p></div><aside class="panel" aria-live="polite">'+body+'<div id="detailControls" class="row"></div><h3>構造一覧</h3><div class="legend" id="legend"></div></aside></div>';
let tools=$('tools');tools.append(btn('−',()=>setZoom(zoom-.25)),btn('＋',()=>setZoom(zoom+.25)),btn('全体表示',()=>setZoom(1)));let z=document.createElement('span');z.id='zoomValue';tools.append(z);
tools.append(btn(labels?'名称を隠す':'名称を表示',()=>{labels=!labels;render()},!labels));
if(mode===0){tools.append(btn('強調解除',()=>{selected=null;render()}),btn(staged?'段階的提示を終了':'段階的提示',()=>{staged=!staged;stage=0;selected=null;render()},staged));if(staged){
 const row=document.createElement('div');row.className='row study-control';const back=btn('前へ',()=>{stage--;selected=null;render()});back.disabled=stage===0;
 const next=btn('次へ',()=>{stage++;selected=null;render()});next.disabled=stage>=STAGES[type].length-1;
 row.append(back,next,btn('最初から',()=>{stage=0;selected=null;render()}));const status=document.createElement('span');status.className='stage-status';status.textContent=(stage+1)+' / '+STAGES[type].length+'　関連する膜系は同時に表示';row.append(status);tools.after(row);
}}
const fig=$('figure');if(mode===1){const key=fig.querySelector('.detail-key');if(key){const ol=document.createElement('ol');ol.className='detail-list';key.querySelectorAll('.detail-name').forEach(n=>{const li=document.createElement('li');li.textContent=n.textContent;ol.append(li)});key.remove();fig.querySelector('svg').setAttribute('viewBox','0 0 600 580');fig.after(ol);}}
const dl=document.createElement('button');dl.textContent='名称なしSVGを保存';dl.onclick=()=>{let raw=mode===1?(type==='bacteria'&&selected==='mem'?detailArt('bactEnvelope',false):detailArt(selected,false)):cellArt(type,{interactive:false,label:false});const blob=new Blob([raw],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(mode===1?selected:type)+'-unlabelled.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};tools.append(dl);
$('detailControls').append(btn(mode===1?'細胞全体に戻る':'内部構造を見る',()=>change(mode===1?0:1)));
ids.forEach((id,i)=>{let b=btn(labels?label(id):'構造 '+(i+1),()=>select(id),selected===id);b.id='legend-'+id;let sw=document.createElement('span');sw.className='dot';sw.style.background=C(id);b.prepend(sw);$('legend').append(b)});
work.querySelectorAll('[data-part]').forEach(g=>{g.onclick=()=>select(g.dataset.part);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(g.dataset.part)}}});
setZoom(zoom);if(focus&&$(focus))$(focus).focus({preventScroll:true});
}
function compare(){work.innerHTML='<div class="panel"><h2>3種類の細胞の比較</h2><p>それぞれの形態・境界・内部区画を観察してください。縮尺はそろえていません。</p><div class="compare">'+Object.entries(TYPES).map(([t,v])=>'<div class="panel"><h3>'+v.label+'</h3>'+cellArt(t,{interactive:false})+'<small>'+v.note+'</small></div>').join('')+'</div><div class="tablewrap"><table><thead><tr><th>構造</th>'+Object.values(TYPES).map(v=>'<th>'+v.label+'</th>').join('')+'</tr></thead><tbody>'+Object.keys(D).map(id=>'<tr><th>'+label(id)+'</th>'+Object.values(TYPES).map(v=>'<td>'+(v.ids.includes(id)?'図にあり':'図になし')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="muted">図になし：この模式例に描いていない構造。細菌にも細胞骨格タンパク質は存在します。すべての植物細胞に葉緑体があるわけではありません。核は膜に囲まれた区画、核様体は膜で囲まれないDNA領域です。細菌のペプチドグリカンと植物の細胞壁は異なる物質です。</p></div>'}
const PHOTOS={
animal:['Microscopic_Image_of_Human_Cheek_Cells.jpg','Aholderfield','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','ヒトの頬の上皮細胞','細胞の輪郭と核を探す。光学顕微鏡ではミトコンドリアなどの内部構造を識別しにくい。'],
plant:['Cloroplasti_Elodea.jpg','Cimice50','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','コカナダモ（Elodea canadensis）の葉','細胞壁と緑色の葉緑体を探す。中央の明るい部分と液胞の関係を考える。'],
bacteria:['E.coli_image.jpg','Peter Highton (1968)','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/','大腸菌（透過型電子顕微鏡・薄切片）','桿状の輪郭、細胞外被とDNAを含む明るい領域を観察します。切断方向や固定・染色によって見え方が異なり、各膜やペプチドグリカンを個別に判別できるとは限りません。']
};
function photos(){let [file,author,lic,license,title,note]=PHOTOS[type], source='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file),img=({animal:'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Microscopic_Image_of_Human_Cheek_Cells.jpg/960px-Microscopic_Image_of_Human_Cheek_Cells.jpg',plant:'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Cloroplasti_Elodea.jpg/960px-Cloroplasti_Elodea.jpg',bacteria:'https://upload.wikimedia.org/wikipedia/commons/e/e4/E.coli_image.jpg'})[type];work.innerHTML='<div class="panel"><h2>顕微鏡写真と模式図</h2><div class="layout"><div><h3>模式図（縮尺不同）</h3>'+cellArt(type,{interactive:false})+'</div><div><h3>'+title+'</h3><img class="photo" alt="'+title+'の観察写真" src="'+img+'" referrerpolicy="no-referrer"><p id="photoError" hidden>写真を読み込めませんでした。下の出典を開いて確認してください。</p><small>撮影：'+author+' / <a href="'+source+'" target="_blank" rel="noopener">Wikimedia Commons 原典</a> / <a href="'+license+'" target="_blank" rel="noopener">'+lic+'</a> / 加工なし（表示用縮小）</small><p>'+note+'</p><label>模式図との違い・観察した構造<textarea placeholder="図では見えるが、写真では見えない構造は？"></textarea></label></div></div></div>';let p=work.querySelector('img');p.onerror=()=>{$('photoError').hidden=false;p.hidden=true};if(p.complete&&!p.naturalWidth)p.onerror()}
$('level').onchange=()=>{if(mode<2)render()};$('english').onchange=()=>{if(mode<3)render()};render();
