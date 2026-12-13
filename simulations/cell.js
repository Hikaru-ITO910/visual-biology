'use strict';
const $=id=>document.getElementById(id), work=$('work');
const MODES=['自由観察','拡大観察','比較','大きさの比較','顕微鏡写真'];
let type='animal',mode=0,selected=null,zoom=1,labels=true;
const label=id=>D[id][0]+($('english').checked?' / '+D[id][1]:'');
const btn=(s,fn,p)=>{let b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=fn;if(p!==undefined)b.setAttribute('aria-pressed',String(p));return b};
const change=m=>{mode=m;zoom=1;if(m===1&&!selected)selected=type==='bacteria'?'dna':'nuc';render()};
const choose=t=>{type=t;selected=mode===1?(t==='bacteria'?'dna':'nuc'):null;zoom=1;render()};
function select(id){selected=id;zoom=1;render('legend-'+id)}
function setZoom(n){zoom=Math.max(1,Math.min(3,n));const figure=$('figure');if(figure){figure.firstElementChild.style.width=(zoom*100)+'%';figure.firstElementChild.style.maxWidth='none';if(zoom===1){figure.scrollLeft=0;figure.scrollTop=0}}if($('zoomValue'))$('zoomValue').textContent=Math.round(zoom*100)+'%'}
function render(focus){
$('cells').replaceChildren(...Object.keys(TYPES).map(t=>btn(TYPES[t].label,()=>choose(t),type===t)));
$('modes').replaceChildren(...MODES.map((m,i)=>btn(m,()=>change(i),mode===i)));
if(mode===2){compare();return}if(mode===3){work.innerHTML='<h2>図で比べる大きさ</h2><p>各段の図は同じ縮尺です。段が変わると拡大率も変わります。値は代表例で、実際の長さ・直径には幅があります。</p>'+sizeArt();return}if(mode===4){photos();return}
let ids=TYPES[type].ids;if(selected&&!ids.includes(selected))selected=null;
if(mode===1&&!selected)selected=ids[0];
let art=mode===1?detailArt(selected):cellArt(type,{selected,label:labels});
let body=selected?'<small>選択した構造</small><h2>'+label(selected)+'</h2><p>'+D[selected][3+Number($('level').value)]+'</p><p><b>構成：</b>'+D[selected][6].split('|').join('・')+'</p>':'<h2>細胞全体を観察</h2><p>図や構造名を選ぶと、形と機能が対応して表示されます。全体を見てから、気になる小器官を拡大しましょう。</p>';
work.innerHTML='<div class="notice">'+TYPES[type].note+' 模式図・縮尺不同。</div><div class="layout"><div class="panel artpanel"><div class="row" id="tools"></div><div id="figure" tabindex="0" aria-label="図の表示領域。拡大時はスクロールで移動できます。">'+art+'</div><p class="muted figcaption">膜は原則として1枚を1本の境界線で略記。二重膜は2枚の膜、リン脂質二重層は1枚の膜の分子構造です。細胞膜の詳細図で分子構造を観察できます。</p></div><aside class="panel" aria-live="polite">'+body+'<div id="detailControls" class="row"></div><h3>構造一覧</h3><div class="legend" id="legend"></div></aside></div>';
let tools=$('tools');tools.append(btn('−',()=>setZoom(zoom-.25)),btn('＋',()=>setZoom(zoom+.25)),btn('全体表示',()=>setZoom(1)));let z=document.createElement('span');z.id='zoomValue';tools.append(z);
if(mode===0)tools.append(btn('選択名を表示',()=>{labels=!labels;render()},labels),btn('強調解除',()=>{selected=null;render()}));
$('detailControls').append(btn(mode===1?'細胞全体に戻る':'内部構造を見る',()=>change(mode===1?0:1)));
ids.forEach(id=>{let b=btn(label(id),()=>select(id),selected===id);b.id='legend-'+id;let sw=document.createElement('span');sw.className='dot';sw.style.background=C(id);b.prepend(sw);$('legend').append(b)});
work.querySelectorAll('[data-part]').forEach(g=>{g.onclick=()=>select(g.dataset.part);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(g.dataset.part)}}});
setZoom(zoom);if(focus&&$(focus))$(focus).focus({preventScroll:true});
}
function compare(){work.innerHTML='<div class="panel"><h2>3種類の細胞の比較</h2><p>それぞれの形態・境界・内部区画を観察してください。縮尺はそろえていません。</p><div class="compare">'+Object.entries(TYPES).map(([t,v])=>'<div class="panel"><h3>'+v.label+'</h3>'+cellArt(t,{interactive:false})+'<small>'+v.note+'</small></div>').join('')+'</div><div class="tablewrap"><table><thead><tr><th>構造</th>'+Object.values(TYPES).map(v=>'<th>'+v.label+'</th>').join('')+'</tr></thead><tbody>'+Object.keys(D).map(id=>'<tr><th>'+label(id)+'</th>'+Object.values(TYPES).map(v=>'<td>'+(v.ids.includes(id)?'図にあり':'図になし')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="muted">図になし：この模式例に描いていない構造。細菌にも細胞骨格タンパク質は存在します。すべての植物細胞に葉緑体があるわけではありません。</p></div>'}
const PHOTOS={
animal:['Microscopic_Image_of_Human_Cheek_Cells.jpg','Aholderfield','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','ヒトの頬の上皮細胞','細胞の輪郭と核を探す。光学顕微鏡ではミトコンドリアなどの内部構造を識別しにくい。'],
plant:['Cloroplasti_Elodea.jpg','Cimice50','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','コカナダモ（Elodea canadensis）の葉','細胞壁と緑色の葉緑体を探す。中央の明るい部分と液胞の関係を考える。'],
bacteria:['Bacillus_subtilis_(2).jpg','Kookaburra','Public domain','https://commons.wikimedia.org/wiki/Commons:Public_domain','枯草菌（位相差顕微鏡）','桿状の細胞を探す。核様体やリボソームなどの詳細がこの倍率で見えるとは限らない。']
};
function photos(){let [file,author,lic,license,title,note]=PHOTOS[type], source='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file),img=({animal:'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Microscopic_Image_of_Human_Cheek_Cells.jpg/960px-Microscopic_Image_of_Human_Cheek_Cells.jpg',plant:'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Cloroplasti_Elodea.jpg/960px-Cloroplasti_Elodea.jpg',bacteria:'https://upload.wikimedia.org/wikipedia/commons/6/6a/Bacillus_subtilis_%282%29.jpg'})[type];work.innerHTML='<div class="panel"><h2>顕微鏡写真と模式図</h2><div class="layout"><div><h3>模式図（縮尺不同）</h3>'+cellArt(type,{interactive:false})+'</div><div><h3>'+title+'</h3><img class="photo" alt="'+title+'の観察写真" src="'+img+'" referrerpolicy="no-referrer"><p id="photoError" hidden>写真を読み込めませんでした。下の出典を開いて確認してください。</p><small>撮影：'+author+' / <a href="'+source+'" target="_blank" rel="noopener">Wikimedia Commons 原典</a> / <a href="'+license+'" target="_blank" rel="noopener">'+lic+'</a> / 加工なし（表示用縮小）</small><p>'+note+'</p><label>模式図との違い・観察した構造<textarea placeholder="図では見えるが、写真では見えない構造は？"></textarea></label></div></div></div>';let p=work.querySelector('img');p.onerror=()=>{$('photoError').hidden=false;p.hidden=true};if(p.complete&&!p.naturalWidth)p.onerror()}
$('level').onchange=()=>{if(mode<2)render()};$('english').onchange=()=>{if(mode<3)render()};render();
