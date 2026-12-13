'use strict';
const $=id=>document.getElementById(id), work=$('work');
let type='animal',mode=0,selected='nuc',step=1,reveal=false,quiz=0,answered=false,score=0,timer=null,frame=0,zoom=1;
const name=id=>D[id][0]+($('english').checked?' / '+D[id][1]:'');
const button=(label,fn,pressed)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(pressed!==undefined)b.setAttribute('aria-pressed',pressed);return b};
const svg=(body,view='0 0 600 400')=>'<svg class="diagram" xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" role="group" aria-label="細胞の模式図" stroke="#303840" stroke-width="1.8" stroke-linejoin="round">'+body+'</svg>';
const ellipse=(x,y,rx,ry,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'"/>';
const path=(d,f='none',extra='')=>'<path d="'+d+'" fill="'+f+'" '+extra+'/>';
const rect=(x,y,w,h,rx,f)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+f+'"/>';
const dot=(x,y,r=2,f='#384B68')=>ellipse(x,y,r,r,f);
const text=(x,y,s)=>'<text x="'+x+'" y="'+y+'" font-size="14" text-anchor="middle">'+s+'</text>';
const color=id=>D[id][2];
function icon(id,x,y,s=1){
let v='',c=color(id);
switch(id){
case 'nuc':v=ellipse(0,0,42,36,c)+ellipse(0,0,38,32,'none')+path('M-24 -13q18 -15 28 0t22 0M-25 15q12 -14 25 0t23 -2','none','stroke-width="1"')+[-25,0,25].map(a=>dot(a,-33,2,'white')).join('');break;
case 'nucleolus':v=ellipse(0,0,13,12,c);break;
case 'mito':v=ellipse(0,0,36,17,c)+ellipse(0,0,32,13,'#fff0dd')+path('M-24 -9v14q5 8 10 0v-12q5 -8 10 0v12q5 8 10 0v-12q5 -8 10 0v12q5 8 10 0v-12', 'none','stroke-width="2"');break;
case 'chl':v=ellipse(0,0,43,22,c)+ellipse(0,0,39,18,'#e0f0df')+[-24,0,24].map(a=>[ -7,-2,3,8].map(b=>rect(a-8,b,16,4,2,c)).join('')).join('')+path('M-16 5H-8M8 -3H16');break;
case 'rer':v=[-20,-7,6,19].map(b=>path('M-36 '+b+' Q0 '+(b-10)+' 36 '+b+' L36 '+(b+6)+' Q0 '+(b-4)+' -36 '+(b+6)+'Z',c)+[-28,-12,4,20,32].map(a=>dot(a,b-3,2)).join('')).join('');break;
case 'ser':v=path('M-34 12 Q-46 -9 -23 -9 T-2 9 T20 -7 T36 9 M-23 -9 Q-12 -30 8 -18 T32 -19','none','stroke="'+c+'" stroke-width="10" stroke-linecap="round"')+path('M-34 12 Q-46 -9 -23 -9 T-2 9 T20 -7 T36 9 M-23 -9 Q-12 -30 8 -18 T32 -19','none','stroke="#303840" stroke-width="1.5"');break;
case 'gol':v=[-18,-8,2,12].map((b,i)=>path('M'+(-34+i*3)+' '+b+' Q0 '+(b+15)+' '+(34-i*3)+' '+b+' Q0 '+(b+25)+' '+(-34+i*3)+' '+b+'Z',c)).join('')+dot(40,12,5,c)+dot(-39,-10,4,c);break;
case 'rib':v=ellipse(0,-3,6,5,c)+ellipse(0,4,4,3,c);break;
case 'lys':case 'per':case 'ves':v=ellipse(0,0,15,14,c)+dot(-5,-3,2,'#fff')+dot(5,4,2,'#fff')+dot(3,-6,2,'#fff');break;
case 'cent':v=rect(-19,-8,30,13,3,c)+rect(8,-19,12,30,3,c)+path('M-15 -5H5M-15 0H5M12 -15V7M16 -15V7');break;
case 'dna':v=path('M-48 5 C-70 -28 -5 -40 7 -18 S-30 25 13 25 S67 -24 36 -23 S-14 10 20 17 S53 -8 36 -15','none','stroke="'+c+'" stroke-width="5" stroke-linecap="round"')+path('M-48 5 C-70 -28 -5 -40 7 -18 S-30 25 13 25 S67 -24 36 -23 S-14 10 20 17 S53 -8 36 -15','none','stroke-width="1"');break;
case 'plasmid':v=ellipse(0,0,13,10,'none');break;
case 'cytoSk':v=path('M-38 22Q0 -28 42 15M-38 -12Q0 35 38 -20','none','stroke="'+c+'" stroke-width="4"');break;
case 'pd':v=rect(-14,-5,28,10,2,c)+path('M-14 0H14');break;
case 'flag':v=path('M0 0Q20 -30 42 0T84 0T126 0','none','stroke-width="3"');break;
default:v=ellipse(0,0,24,16,c);
}return '<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>';
}
function diagram(t,opts={}){
const ids=TYPES[t].ids, parts={}, put=(id,v)=>parts[id]=(parts[id]||'')+v;
if(t==='animal'){
put('cyto',path('M102 200C90 92 172 53 291 59C421 39 507 102 510 203C529 304 426 349 300 342C166 355 96 306 102 200Z',color('cyto')));
put('mem',path('M102 200C90 92 172 53 291 59C421 39 507 102 510 203C529 304 426 349 300 342C166 355 96 306 102 200Z','none','stroke="'+color('mem')+'" stroke-width="7"')+path('M102 200C90 92 172 53 291 59C421 39 507 102 510 203C529 304 426 349 300 342C166 355 96 306 102 200Z'));
put('cytoSk',icon('cytoSk',205,290,1.5));put('nuc',icon('nuc',269,180,1.65));put('nucleolus',icon('nucleolus',281,182,1.25));
put('mito',icon('mito',176,130,.95)+icon('mito',421,268,1.05)+icon('mito',305,310,.7));
put('rer',icon('rer',348,121,1));put('ser',icon('ser',426,155,.85));put('gol',icon('gol',398,211,1.1));
put('rib',[[153,195],[180,218],[222,100],[323,252],[465,216],[250,270],[450,105]].map(p=>icon('rib',...p,.65)).join(''));
put('lys',icon('lys',157,259,.9));put('per',icon('per',462,290,.85));put('cent',icon('cent',328,207,.9));put('ves',icon('ves',464,189,.45)+icon('ves',437,236,.45));
}else if(t==='plant'){
put('wall',rect(83,45,434,310,28,color('wall')));put('cyto',rect(95,57,410,286,20,color('cyto')));put('mem',rect(95,57,410,286,20,'none').replace('stroke','stroke')+rect(99,61,402,278,18,'none'));
put('vac',rect(235,110,190,195,35,color('vac')));
put('nuc',icon('nuc',169,220,1.16));put('nucleolus',icon('nucleolus',175,220,.9));
put('mito',icon('mito',174,300,.72)+icon('mito',458,205,.72));
put('chl',icon('chl',162,94,.85)+icon('chl',275,82,.85)+icon('chl',441,83,.85)+icon('chl',462,307,.75));
put('rer',icon('rer',161,159,.69));put('ser',icon('ser',463,145,.55));put('gol',icon('gol',280,325,.65));put('rib',[[212,115],[212,275],[442,248],[350,320],[115,264]].map(p=>icon('rib',...p,.65)).join(''));
put('per',icon('per',444,255,.65));put('pd',icon('pd',90,130,.75)+icon('pd',510,260,.75));put('ves',icon('ves',328,324,.4));
}else{
put('wall',rect(82,118,380,165,82,color('wall')));put('cyto',rect(94,130,356,141,70,color('cyto')));put('mem',rect(94,130,356,141,70,'none')+rect(99,135,346,131,65,'none'));
put('dna',icon('dna',268,197,1.65));put('plasmid',icon('plasmid',164,168,.85)+icon('plasmid',367,235,.85));
put('rib',[[139,208],[176,235],[203,155],[225,243],[319,153],[372,172],[405,211],[307,247],[397,249],[130,183]].map(p=>icon('rib',...p,.7)).join(''));
put('flag',icon('flag',457,201,1));
}
const layerOrder=t==='plant'||t==='bacteria'?['wall','cyto','mem',...ids.filter(i=>!['wall','cyto','mem'].includes(i))]:ids;
let allowed=opts.allowed||ids;
let result=layerOrder.filter(id=>allowed.includes(id)).map(id=>{
let dim=opts.selected&&opts.selected!==id&&!['cyto','wall','mem'].includes(id);
let interactive=opts.interactive!==false;
return '<g class="part '+(dim?'dim':'')+' '+(opts.selected===id?'selected':'')+'" '+(interactive?'data-part="'+id+'" tabindex="0" role="button" aria-label="'+(opts.hide?'構造を選択':name(id))+'"':'')+'>'+parts[id]+'</g>';
}).join('');
if(opts.labels&&!opts.hide){let list=allowed.filter(i=>ids.includes(i));result+=list.map((id,i)=>{let col=i%3,row=Math.floor(i/3);return '<g transform="translate('+(105+col*195)+' '+(365+row*20)+')">'+dot(-86,-4,5,color(id))+text(0,0,D[id][0])+'</g>'}).join('')}
return svg(result,opts.labels&&!opts.hide?'0 0 600 '+(380+Math.ceil(allowed.length/3)*20):'0 0 600 400');
}
function detailIcon(id){
let body='',c=color(id), labels=D[id][6].split('|');
if(id==='mem'){body=Array.from({length:11},(_,i)=>{let x=65+i*27;return dot(x,80,7,c)+dot(x,155,7,c)+path('M'+(x-3)+' 87v27m6 -27v27M'+(x-3)+' 148v-27m6 27v-27')}).join('')+rect(190,65,34,105,12,'#C4B5E3')}
else if(id==='vac'){body=rect(95,45,230,145,28,c)+rect(101,51,218,133,25,'none')}
else if(id==='wall'){body=rect(70,55,280,35,4,c)+rect(70,90,280,10,1,color('mem'))+rect(70,100,280,90,4,color('cyto'))}
else if(id==='rib'){body=ellipse(210,92,64,40,c)+ellipse(210,145,42,20,'#8DB9D8')+path('M70 126H350','none','stroke-width="3"')}
else if(id==='nuc'){body=icon(id,210,115,1.85)+icon('nucleolus',225,120,1.6)}
else if(id==='flag'){body=rect(65,80,40,70,5,color('mem'))+dot(100,115,12,c)+icon(id,110,115,1.6)}
else if(id==='pd'){body=rect(175,35,65,160,4,color('wall'))+rect(155,105,105,17,4,color('mem'))+path('M155 113H260')}
else if(id==='cyto'){body=rect(70,35,280,160,10,c)+Array.from({length:14},(_,i)=>dot(90+(i*37)%250,55+(i*23)%120,3,'#8DB9D8')).join('')}
else body=icon(id,210,115,id==='dna'?2:2.5);
return svg(body+labels.map((l,i)=>text(210,224+i*23,(i+1)+'  '+l)).join(''),'0 0 420 '+(240+labels.length*23));
}
function stop(){if(timer!==null)clearInterval(timer);timer=null}
function change(m){stop();mode=m;reveal=false;step=1;frame=0;zoom=1;render()}
function choose(t){type=t;selected=TYPES[t].ids.includes('nuc')?'nuc':TYPES[t].ids.includes('dna')?'dna':TYPES[t].ids[0];step=1;reveal=false;render()}
function selectPart(id){selected=id;reveal=false;render()}
function bindParts(){work.querySelectorAll('[data-part]').forEach(g=>{g.onclick=()=>selectPart(g.dataset.part);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPart(g.dataset.part)}}})}
function render(){
$('cells').replaceChildren(...Object.keys(TYPES).map(t=>button(TYPES[t].label,()=>choose(t),t===type)));
$('modes').replaceChildren(...MODES.map((m,i)=>button((i+1)+' '+m,()=>change(i),mode===i)));
if(mode===2)return compare();
if(mode===5)return quizView();
if(mode===6)return animation();
if(mode===7)return drawing();
if(mode===8)return scales();
if(mode===9)return photos();
let ids=TYPES[type].ids,allowed=mode===3?ids.slice(0,step):ids;
if(!allowed.includes(selected))selected=allowed[allowed.length-1];
let hidden=mode===4&&!reveal, show=mode===1?detailIcon(selected):diagram(type,{allowed,selected,hide:hidden,labels:false});
work.innerHTML='<div class="notice">'+TYPES[type].note+' 図は模式図・縮尺不同です。</div><div id="controls" class="row"></div><div class="layout"><div class="panel"><div id="figure">'+show+'</div><div class="legend" id="legend"></div></div><aside class="panel" aria-live="polite"><small>選択した構造</small><h2>'+ (hidden?'名称を思い出そう':name(selected))+'</h2><p>'+ (hidden?'形と位置を手掛かりに、名前と機能を説明してから答えを表示しましょう。':D[selected][3+Number($('level').value)])+'</p>'+ (hidden?'': '<h3>構造と機能</h3><p>'+D[selected][4]+'</p><p><small>主な構成：</small>'+D[selected][6].split('|').join('・')+'</p>')+'<div class="row" id="detailControls"></div></aside></div>';
const controls=$('controls');if(mode===3){const p=button('前へ',()=>{step--;selected=ids[step-1];render()});p.disabled=step===1;const n=button('次へ',()=>{step++;selected=ids[step-1];render()});n.disabled=step===ids.length;controls.append(p,n,button('リセット',()=>{step=1;render()}),document.createTextNode(step+' / '+ids.length))}
if(mode===4)controls.append(button(reveal?'名称を隠す':'答えを表示',()=>{reveal=!reveal;render()}));
if(mode===1){controls.append(button('縮小',()=>{zoom=Math.max(1,zoom-.25);applyZoom()}),button('拡大',()=>{zoom=Math.min(3,zoom+.25);applyZoom()}));applyZoom()}
allowed.forEach((id,i)=>{let b=button(hidden?'構造 '+(i+1):name(id),()=>selectPart(id),selected===id);let sw=document.createElement('span');sw.className='dot';sw.style.background=color(id);b.prepend(sw);$('legend').append(b)});
$('detailControls').append(button(mode===1?'全体図に戻る':'内部構造を見る',()=>change(mode===1?0:1)));
if(mode===4){$('detailControls').replaceChildren()}
bindParts();
}
function applyZoom(){let el=$('figure');if(!el)return;el.style.overflow='auto';el.firstElementChild.style.width=(zoom*100)+'%';el.firstElementChild.style.maxWidth='none'}
function compare(){work.innerHTML='<div class="panel"><h2>3種類の細胞を比較</h2><p>同じ色は対応する構造を表します。大きさは同じ縮尺ではありません。</p><div class="compare">'+Object.entries(TYPES).map(([t,v])=>'<div class="panel"><h3>'+v.label+'</h3>'+diagram(t,{interactive:false})+'<small>'+v.note+'</small></div>').join('')+'</div><div class="tablewrap"><table><thead><tr><th>構造</th>'+Object.values(TYPES).map(v=>'<th>'+v.label+'</th>').join('')+'</tr></thead><tbody>'+Object.keys(D).map(id=>'<tr><th>'+name(id)+'</th>'+Object.values(TYPES).map(v=>'<td>'+(v.ids.includes(id)?'図にあり':'図になし')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="muted">「図になし」はこの模式例についての記述です。細菌にも細胞骨格タンパク質が存在します。</p></div>'}
function quizView(){if(quiz>=QUIZ.length){work.innerHTML='<div class="panel"><h2>結果 '+score+' / '+QUIZ.length+'</h2><p>誤答した内容は図鑑に戻って確認しよう。</p><div id="qbuttons"></div></div>';$('qbuttons').append(button('もう一度',()=>{quiz=score=0;answered=false;quizView()}));return}let q=QUIZ[quiz];work.innerHTML='<div class="layout"><div class="panel">'+diagram(q[0],{interactive:false})+'</div><div class="panel"><small>問題 '+(quiz+1)+' / '+QUIZ.length+'</small><h2>'+q[1]+'</h2><div class="answers" id="answers"></div><p id="feedback" class="feedback" aria-live="polite"></p><div id="next"></div></div></div>';answered=false;q[2].forEach(a=>$('answers').append(button(a,()=>{if(answered)return;answered=true;let correct=a===q[3];if(correct)score++;$('feedback').textContent=(correct?'正解。':'正答：'+q[3]+'。')+q[4];$('answers').querySelectorAll('button').forEach(b=>b.disabled=true);$('next').append(button('次の問題',()=>{quiz++;quizView()}))})))}
const stages=['粗面小胞体：リボソームで合成されるタンパク質が内腔へ移る。','輸送小胞：小胞体から出芽し、ゴルジ体へ運ぶ。','ゴルジ体：積荷が修飾・仕分けされる。','分泌小胞：細胞膜へ移動する。','膜融合：細胞膜と融合し、積荷を細胞外へ放出する。'];
function animation(){work.innerHTML='<div class="panel"><h2>タンパク質の分泌経路</h2><p>開始を押すと順に進みます。各段階は模式化しています。</p><div id="anim"></div><p id="stage" aria-live="polite"></p><div id="animcontrols" class="row"></div></div>';let a=$('animcontrols');a.append(button('開始',()=>{if(timer!==null)return;if(frame===4)frame=0;drawFrame();timer=setInterval(()=>{if(frame<4){frame++;drawFrame()}else stop()},1600)}),button('停止',stop),button('リセット',()=>{stop();frame=0;drawFrame()}),button('1段階進む',()=>{stop();frame=Math.min(4,frame+1);drawFrame()}));drawFrame()}
function drawFrame(){let x=[90,185,285,395,545][frame],y=[155,155,155,155,115][frame];$('anim').innerHTML=svg(icon('rer',90,155,1.2)+icon('gol',285,155,1.3)+path('M485 65V260','none','stroke="'+color('mem')+'" stroke-width="8"')+path('M125 155H470','none','stroke-dasharray="6 5"')+icon('ves',185,155,.8)+icon('ves',395,155,.8)+ellipse(x,y,9,9,'#8064A2')+text(90,230,'粗面小胞体')+text(285,230,'ゴルジ体')+text(480,285,'細胞膜')+text(545,75,'細胞外'),'0 0 600 300');$('stage').textContent=(frame+1)+' / 5　'+stages[frame]}
function drawing(){work.innerHTML='<div class="layout"><div class="panel"><h2>記憶から描く</h2><p>細胞の輪郭、主要構造、名称を書き込もう。</p><canvas class="draw" id="canvas" width="750" height="500" aria-label="描画欄"></canvas><div class="row" id="drawButtons"></div><label>図を使った説明（キーボードでも回答可能）<textarea placeholder="例：構造と機能を結び付けて説明する"></textarea></label></div><div class="panel"><h2>模範図と比較</h2><div id="model" class="hidden">'+diagram(type,{interactive:false,labels:true})+'</div><div id="modelButton"></div><div class="checks">'+['輪郭と境界を区別できた','主要構造を正しい位置関係で描いた','二重膜・一重膜・膜なしを区別した','構造名を書いた','機能を構造と関連づけて説明できた'].map(s=>'<label><input type="checkbox"> '+s+'</label>').join('')+'</div></div></div>';let c=$('canvas'),ctx=c.getContext('2d'),active=false,last=null;ctx.lineWidth=3;ctx.lineCap='round';ctx.strokeStyle='#303840';let point=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};c.onpointerdown=e=>{active=true;last=point(e);c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!active)return;let p=point(e);ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...p);ctx.stroke();last=p};c.onpointerup=c.onpointercancel=()=>{active=false};$('drawButtons').append(button('消去',()=>ctx.clearRect(0,0,c.width,c.height)));$('modelButton').append(button('模範図を表示／非表示',()=>$('model').classList.toggle('hidden')))}
function scales(){work.innerHTML='<div class="panel"><h2>大きさを比べる</h2><p>代表値の比較です。実際のサイズは種類・測定方向で変わります。</p><label>基準 <select id="scaleMode"><option value="log">対数目盛（0.001–100 µm）</option><option value="linear">線形目盛（0–60 µm）</option></select></label><div id="bars"></div><p>1 µm = 1,000 nm。線形表示で小さすぎて見えない構造は対数表示で確認できます。</p></div>';const draw=()=>{$('bars').innerHTML=SIZES.map(([n,v])=>{let w=$('scaleMode').value==='log'?(Math.log10(v)+3)/5*100:v/60*100;return '<div class="scale-row"><span>'+n+'<br><b>'+v+' µm</b></span><div class="track"><span style="width:'+Math.max(0,w)+'%"></span></div></div>'}).join('')};$('scaleMode').onchange=draw;draw()}
function photos(){work.innerHTML='<div class="panel"><h2>実際の観察像と模式図</h2><p>写真の利用条件が確認できる公開教材へ移動し、対応する構造を探しましょう。写真は外部サイトで表示されます。</p><div class="layout"><div>'+diagram(type,{interactive:false})+'</div><div><h3>'+TYPES[type].label+'</h3><p>'+({animal:'核・細胞質・細胞境界を観察する。光学顕微鏡では小器官の詳細は分解できない場合があります。',plant:'細胞壁、葉緑体、液胞に対応する領域を観察する。',bacteria:'細胞の形と大きさを観察する。電子顕微鏡像と模式図の違いを考える。'}[type])+'</p><p><a target="_blank" rel="noopener" href="https://openstax.org/books/biology-2e/pages/'+(type==='bacteria'?'4-2-prokaryotic-cells':'4-3-eukaryotic-cells')+'">OpenStax Biology 2e の観察画像を開く</a></p><small>出典：OpenStax Biology 2e。本文の一般ライセンスは CC BY 4.0、個別画像のクレジット・例外は原ページを確認。未確認の画像は転載していません。</small><label>見つけた構造と、模式図との違い<textarea placeholder="観察できた構造／観察できなかった構造"></textarea></label></div></div></div>'}
$('level').onchange=()=>{if(mode<5)render()};$('english').onchange=()=>{if(mode<5)render()};render();
