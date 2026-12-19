'use strict';
const byId=id=>document.getElementById(id);
const player=byId('player'),scene=byId('scene'),canvas=byId('fold'),visual=byId('visual'),playBtn=byId('playBtn'),progress=byId('progress'),labelsBtn=byId('labels'),popup=byId('popup');
const chapters=Array.from(document.querySelectorAll('[data-jump]'));
const duration=83,points=[0,3,6,7.9,10.4,14.2,17,19.4,21.9,24.1,...[17,19.5,21.8,23.6,25.8,28.1,29.5,31.5,32.9,34,35.5,40,44.5,46.3,49.3,50,54,56,58.5,61,64,66,69,71.7,74].map(n=>n+9)];
let t=0,playing=false,labels=true,mode=[0,0,0],raf=0,lastFrame=null,current=-1,lastLegend='',lastCap='',wasSmall=false;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const modeLabels=[['球棒模型','構造式'],['翻訳の動き','配列一覧'],['リボン模型','球モデル']];
const stepOf=t=>t<6?0:t<26?1:t<59?2:t<73?3:4;
const viewOf=ch=>ch===2?1:ch===3?2:0;
function dust(){
 let seed=2900,ran=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let z='<defs><filter id="far"><feGaussianBlur stdDeviation="2.2"/></filter></defs>';
 for(let i=0;i<150;i++){let a=ran();z+=circle(ran()*1180,ran()*510,.45+2*a*a,'#8aaa91','opacity="'+(.035+ran()*.16)+'"')}
 for(const [x,y,v,angle] of [[9,120,1.1,35],[1172,382,1.1,-24],[111,432,.82,-70],[1061,93,.78,76],[561,448,.45,43],[525,74,.41,-22]]){
  let a=path('M-54 2L-10 -14L28 18L66 -4M-10 -14L-14 -61M28 18L33 63','#7d9c86',5);
  for(let [px,py,r] of [[-54,2,10],[-10,-14,15],[28,18,11],[66,-4,12],[-14,-61,9],[33,63,9]])a+=circle(px,py,r,'#8eab94');
  z+=group('<g filter="url(#far)">'+a+'</g>',.065,'translate('+x+' '+y+') scale('+v+') rotate('+angle+')');
 }
 byId('dust').innerHTML='<svg viewBox="0 0 1180 510" preserveAspectRatio="none">'+z+'</svg>';
}
function captionAt(t){
 if(t<3)return 'グリシンとアラニンを比べよう。違うのは、中央の炭素に結合した<em>側鎖（R）</em>です。';
 if(t<6)return '左の<span class="pink">カルボキシ基</span>と、右の<span class="blue">アミノ基</span>に注目しよう。どの原子が水になるでしょう？';
 if(t<9.4)return 'カルボキシ基の<span class="gold"> OH </span>とアミノ基の<span class="gold"> H </span>が、水1分子分にあたります。';
 if(t<12)return 'OH と H が水になり、残った<em>炭素 C</em> と<em>窒素 N</em> が近づきます。';
 if(t<17)return '新しくできた<span class="gold"> C−N の結合</span>がペプチド結合です。グリシンとアラニンがつながり、ジペプチドができました。';
 if(t<19.5)return '次は、ユビキチンを例にした<em>翻訳</em>です。開始コドン AUG にはメチオニン（Met）を運ぶ tRNA が結合します。';
 if(t<35.5){
  const {n,dock,bind,shift}=translationState(t);
  if(shift>.1)return 'リボソームが<em>3塩基分</em>進み、空になった tRNA が離れます。';
  if(bind>.05)return 'P部位の tRNA から A部位のアミノ酸に鎖が移り、<span class="gold">ペプチド結合</span>ができます。';
  if(n===1&&dock>=1)return 'ここでは、アミノ酸が tRNA に結合しています。鎖を伸ばすときに<em>水は出ません</em>。';
  return 'コドン <em>'+codons[n]+'</em> に対応する'+res[n][1]+'（'+res[n][0]+'）が、tRNA によって A部位に運ばれます。';
 }
 if(t<39)return 'mRNA を 5′ から 3′ の向きに読み、<em>アミノ酸を1個ずつ</em>つなぎます。ここからは早送りです。';
 if(t<44.5)return 'アミノ酸の並び順を<em>一次構造</em>といいます。「配列一覧」でコドンとアミノ酸の対応を見てみよう。';
 if(t<46.6)return '<span class="pink">終止コドン UAA</span> には解離因子が結合します。ここで新たなアミノ酸は加わりません。';
 if(t<50)return '鎖が tRNA から切り離されます。アミノ酸が76個つながった1本の鎖には、<em>75個のペプチド結合</em>があります。';
 if(t<54)return 'ユビキチンの鎖が折りたたまれます。形が変わっても、<em>アミノ酸の順序</em>は同じです。';
 if(t<58.25)return '<span class="pink">αヘリックス</span>や<em>βシート</em>などの二次構造が組み合わさり、立体構造ができます。';
 if(t<64)return 'ユビキチンの<em>三次構造</em>です。分子をドラッグして、裏側も見てみよう。';
 if(t<67)return '最初のジペプチドに戻ります。消化では、タンパク質分解酵素が<em>加水分解</em>を促します。';
 if(t<71.6)return '水を使って<span class="gold">ペプチド結合</span>を切ります。C 側に OH、N 側に H が加わります。';
 return 'グリシンとアラニンに戻りました。1か所のペプチド結合の加水分解には、<em>水1分子</em>が必要です。';
}
const key=(c,t)=>'<span><i style="background:'+c+'"></i>'+t+'</span>';
function legendAt(v,alt,t){
 if(v===0)return key('#849cb9','炭素 C')+key('#548ef9','窒素 N')+key('#fc5a68','酸素 O')+key('#ffffff','水素 H');
 if(v===1){
  if(alt)return '<span>上段　コドン</span><span>下段　アミノ酸</span><span>左上から右へ</span>';
  return '<span>E　退出部位</span><span style="color:'+mint+'">P　鎖を保持</span><span style="color:'+amber+'">A　次の受け入れ</span>';
 }
 return key('#ff7995','αヘリックス')+key('#51deda','βシート')+key('#a6b9e1','その他')+'<span>'+(t<58.25?'変化は模式図':'PDB 1UBQ')+'</span>';
}
function render(){
 const clockT=t>=26?t-9:t;
 const ch=stepOf(t),view=viewOf(ch),alt=mode[view],mob=visual.clientWidth<660&&visual.clientHeight>222;
 if(ch!==current||wasSmall!==mob){
  chapters.forEach((e,i)=>{if(i===ch)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
  [0,1].forEach(i=>{const btn=byId('mode'+i);btn.querySelector('span').textContent=modeLabels[view][i];btn.querySelector('use').setAttribute('href',((view===2)===!!i)?'#atom':'#formula')});
  canvas.hidden=view!==2;scene.toggleAttribute("hidden",view===2);
  current=ch;wasSmall=mob;
 }
 for(const i of [0,1])byId('mode'+i).setAttribute('aria-pressed',i===alt?'true':'false');
 labelsBtn.setAttribute('aria-pressed',labels?'true':'false');
 const lg=legendAt(view,alt,clockT);
 if(lg!==lastLegend){byId('legend').innerHTML=lg;lastLegend=lg}
 const cap=t>=17&&t<26?(t<20?'ここにグリシンをもう1個加えます。どこに<em>2本目のペプチド結合</em>ができるでしょう？':t<23.1?'鎖の端のカルボキシ基と、次のアミノ酸のアミノ基から、もう1分子の<em>水</em>ができます。':'3個のアミノ酸がつながり、<em>トリペプチド</em>ができました。ペプチド結合は2個、水は2分子です。'):captionAt(clockT);if(cap!==lastCap){byId('caption').innerHTML=cap;lastCap=cap;scene.setAttribute('aria-label',byId('caption').textContent)}
 progress.value=t;progress.parentNode.style.setProperty('--pct',(t/duration*100)+'%');
 byId('now').textContent=clock(t);
 byId('prevBtn').disabled=t<.01;byId('nextBtn').disabled=t>=duration;
 if(view===2)drawFold(canvas,clockT,alt,labels);
 else{
  scene.setAttribute('viewBox',mob?'0 0 700 620':'0 0 1100 395');
  const frameKey=[view,alt,mob,labels,t<5.7?0:t>=14.2&&t<17?14.2:t>=73&&t<=75?73:t>=81.4?83:t].join('/');
  if(scene.dataset.frame!==frameKey){
   scene.dataset.frame=frameKey;
   scene.innerHTML=view===1?translation(clockT,alt,labels,mob):t>=17&&t<26?growPeptide(t-17,alt,labels,mob):sceneMolecule(clockT,alt,labels,mob);
  }
 }
}
function setT(v){t=clamp(v,0,duration);render()}
function setPlay(on){
 playing=on;cancelAnimationFrame(raf);lastFrame=null;
 if(playing&&t>=duration)setT(0);
 playBtn.querySelector('use').setAttribute('href',playing?'#pause':'#play');
 const title=playing?'一時停止':t>=duration?'もう一度再生':'再生';
 playBtn.title=title;playBtn.setAttribute('aria-label',title);
 if(playing)raf=requestAnimationFrame(tick)
}
function tick(now){
 if(!playing)return;
 if(lastFrame!==null&&now-lastFrame<30){raf=requestAnimationFrame(tick);return}
 const dt=lastFrame===null?0:(now-lastFrame)/1000;
 lastFrame=now;
 setT(t+dt*Number(byId('speed').value));
 if(t>=duration)setPlay(false);else raf=requestAnimationFrame(tick)
}
function jump(x){setT(x);setPlay(false)}
function skip(dir){
 const list=dir>0?points:points.slice().reverse();
 const val=list.find(v=>(v-t)*dir>.08);
 jump(val??(dir>0?duration:0));
}
function reset(){turnX=turnY=0;mode=[0,0,0];labels=true;jump(0)}
chapters.forEach(b=>b.onclick=()=>jump(Number(b.dataset.jump)));
byId('ticks').innerHTML=chapters.slice(1).map(b=>'<i style="left:'+b.dataset.jump/duration*100+'%"></i>').join('');
[0,1].forEach(i=>byId('mode'+i).onclick=()=>{mode[viewOf(stepOf(t))]=i;render()});
playBtn.onclick=()=>setPlay(!playing);byId('prevBtn').onclick=()=>skip(-1);byId('nextBtn').onclick=()=>skip(1);
progress.oninput=()=>jump(Number(progress.value));
byId('restart').onclick=reset;
labelsBtn.onclick=()=>{labels=!labels;render()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlay(false)});
let drag=null;
canvas.onpointerdown=e=>{if(drag)return;setPlay(false);canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,turnX,turnY,e.pointerId]};
canvas.onpointermove=e=>{if(!drag||e.pointerId!==drag[4])return;turnX=drag[2]+(e.clientY-drag[1])*.012;turnY=drag[3]+(e.clientX-drag[0])*.012;render()};
canvas.onlostpointercapture=()=>drag=null;
function updateFull(){
 const active=document.fullscreenElement||player.classList.contains('cinema');
 const b=byId('full');b.title=active?'全画面を終了':'全画面';b.setAttribute('aria-label',b.title);
 b.querySelector('use').setAttribute('href',active?'#shrink':'#expand');
 requestAnimationFrame(render)
}
byId('full').onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(player.classList.contains('cinema')){player.classList.remove('cinema');updateFull();return}
 try{await player.requestFullscreen()}catch{player.classList.add('cinema')}updateFull()
};
document.addEventListener('fullscreenchange',updateFull);
document.addEventListener('keydown',e=>{
 if(popup.open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'&&player.classList.contains('cinema')){player.classList.remove('cinema');updateFull();return}
 if(e.target.matches('select,summary,input,a'))return;
 if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();setPlay(!playing)}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();skip(e.key==='ArrowLeft'?-1:1)}
});
const body=byId('popBody');
function show(title,html){
 setPlay(false);byId('popTitle').textContent=title;body.innerHTML=html;
 if(!popup.open)popup.showModal();popup.scrollTop=0;
}
byId('close').onclick=()=>popup.close();
popup.onclick=e=>{if(e.target===popup){const r=popup.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close()}};
byId('help').onclick=()=>{
 show('使い方','<h3>動きを止めて見比べる</h3><p>再生ボタンで全5場面を続けて見られます。両隣のボタンで、結合ができる前後など、動きの節目に移動できます。再生バーを動かすと、好きな瞬間で止められます。</p><h3>場面を選んで観察する</h3><p>上の場面名を選ぶと、各場面の最初で止まります。「球棒模型」と「構造式」を切り替えて、結合する原子を見つけましょう。ラベルを消すと、官能基を自分で探せます。「配列一覧」ではアミノ酸名を隠して、コドンから予想する練習ができます。</p><h3>立体構造を回す</h3><p>「折りたたみ」で再生を進め、分子を指やマウスでドラッグすると回転できます。</p><button class="do" id="got">観察に戻る</button>');
 byId('got').onclick=()=>popup.close();
};
const quiz=[
 ['ジペプチドをつくるとき、ペプチド結合をつくる2原子はどれ？',['炭素と酸素','炭素と窒素','窒素と水素','炭素と炭素'],1,'カルボキシ基の炭素とアミノ基の窒素が結合します。加水分解では、この C−N 結合が切れます。'],
 ['リボソームのA部位に終止コドンが来ると、何が起こる？',['水が1分子出る','次のアミノ酸が加わる','解離因子が結合する','鎖がすべて分解される'],2,'終止コドンはアミノ酸を指定しません。解離因子が働き、できた鎖が tRNA から切り離されます。'],
 ['成熟インスリンのA鎖は21残基、B鎖は30残基です。2本の鎖に含まれるペプチド結合は合計いくつ？',['48個','49個','50個','51個'],1,'A鎖は 21 − 1 ＝ 20 個、B鎖は 30 − 1 ＝ 29 個です。合わせて <em>49個</em>。黄色の S−S 結合は数えません。遊離アミノ酸からの脱水縮合として計算すると、水49分子分に相当します。<br><br>実際のインスリンは1本の前駆体として合成され、一部が切り取られて2本の鎖になります。']
];
function insulin(){
 let u='';
 const p=(row,i)=>[row===0?112+(i-1)*18:58+(i-1)*18,row===0?68:142];
 for(let j=0;j<2;j++){
  let [x,y]=p(j,1),[end]=p(j,j?30:21);
  u+=txt(24,y,j?'B鎖':'A鎖',j?lilac:mint,20)+path('M'+x+' '+y+'H'+end,'#82978a',4);
 }
 const a=p(0,6)[0],a2=p(0,11)[0];
 u+=path('M'+a+' 68V31H'+a2+'V68',amber,4);
 for(const [i,j] of [[7,7],[20,19]])u+=path('M'+p(0,i).join(' ')+' L'+p(1,j).join(' '),amber,4);
 for(let j=0;j<2;j++)for(let i=1;i<=(j?30:21);i++)u+=circle(...p(j,i),7,j?lilac:mint);
 return '<svg role="img" aria-label="A鎖とB鎖の間に2か所、A鎖内に1か所のジスルフィド結合を示す模式図" viewBox="0 0 600 191">'+u+txt(300,179,'黄色の線は S−S 結合',amber,19)+'</svg>'
}
let score=0;
function ask(i){
 const [q,choices,key,why]=quiz[i];
 show('確認問題','<div class="kicker">'+(i+1)+' / 3</div><h3>'+q+'</h3>'+(i===2?insulin():'')+'<div class="answers">'+choices.map(s=>'<button>'+s+'</button>').join('')+'</div><div id="result" aria-live="polite"></div>');
 const btns=body.querySelectorAll('.answers button');
 btns.forEach((b,j)=>b.onclick=()=>{
  btns.forEach(e=>e.disabled=true);btns[key].className='correct';
  if(j!==key)b.className='wrong';else score++;
  byId('result').innerHTML='<p><em>'+(j===key?'正解です。':'正解は「'+choices[key]+'」です。')+'</em> '+why+'</p><button class="do" id="further">'+(i===2?'結果を見る':'次の問題')+'</button>';
  byId('further').onclick=()=>{
   if(i<2){ask(i+1);return}
   show('確認問題の結果','<h3>3問中 <em>'+score+'問</em> 正解</h3><p>枝分かれのない直鎖では、ペプチド結合の総数はアミノ酸の総数から鎖の本数を引いた値です。</p><button class="do" id="retake">もう一度解く</button><button class="do" id="return">観察に戻る</button>');
   byId('retake').onclick=()=>{score=0;ask(0)};byId('return').onclick=()=>popup.close()
  };byId('further').focus({preventScroll:true});byId('further').scrollIntoView({block:'nearest'})
 });
}
byId('quizBtn').onclick=()=>{score=0;ask(0)};
dust();render();
new ResizeObserver(()=>render()).observe(visual);
