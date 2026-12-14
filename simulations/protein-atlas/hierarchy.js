(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const stageButtons = [...document.querySelectorAll('[data-stage]')];
  const modeButtons = [...document.querySelectorAll('[data-mode]')];
  let stage = 0;
  let secondary = 'alpha';
  let explorer = null;
  let mounting = null;
  let mode = 'hierarchy';
  let modeVersion = 0;
  const stages = [
    {
      name:'一次構造', english:'PRIMARY STRUCTURE', headline:'アミノ酸が並ぶ順序',
      summary:'アミノ酸がペプチド結合でつながった鎖を、ポリペプチド鎖といいます。どのアミノ酸が、どの順序で並ぶかが一次構造です。',
      conceptLabel:'隣り合うアミノ酸をつなぐ', concept:'ペプチド結合',
      note:'鎖には向きがあり、アミノ末端（N末端）からカルボキシ末端（C末端）へ配列を表します。',
      caption:'丸はアミノ酸残基、線は主鎖のつながりを表します。配列は模式例です。', example:'amylase', action:'実際の分子を観察 →'
    },
    {
      name:'二次構造', english:'SECONDARY STRUCTURE', headline:'鎖の一部分がつくる形',
      summary:'主鎖のC=OとN–Hの間にできる水素結合によって、αヘリックスやβシートなどの規則的な形が安定します。',
      conceptLabel:'主鎖の間で形を支える', concept:'水素結合',
      note:'αヘリックスはらせん状、βシートは伸びた部分が並んだ形です。上のボタンで比べてみましょう。',
      caption:'金色の点線は主鎖間の水素結合を模式的に示します。原子の位置は省略しています。', example:'amylase', action:'アミラーゼの形を観察 →'
    },
    {
      name:'三次構造', english:'TERTIARY STRUCTURE', headline:'1本の鎖がつくる立体構造',
      summary:'αヘリックスやβシート、規則的でない部分を含む1本のポリペプチド鎖が、全体としてまとまった立体構造をつくります。',
      conceptLabel:'注目するまとまり', concept:'1本のポリペプチド鎖',
      note:'離れた位置のアミノ酸どうしも空間的には近づきます。側鎖どうしの相互作用などが、この形を支えます。',
      caption:'N末端からC末端まで、一本につながった鎖を描いています。', example:'amylase', action:'アミラーゼで確かめる →'
    },
    {
      name:'四次構造', english:'QUATERNARY STRUCTURE', headline:'複数の鎖が集まった構造',
      summary:'それぞれが立体構造をもつ複数のポリペプチド鎖が、サブユニットとして組み合わさった構造です。',
      conceptLabel:'組み合わさる単位', concept:'サブユニット',
      note:'図は4本の鎖が集まる例です。「四次」は鎖の本数を表す言葉ではなく、2本などの組み合わせもあります。',
      caption:'別々のポリペプチド鎖を、異なる色で示しています。', example:'hemoglobin', action:'ヘモグロビンで確かめる →'
    }
  ];
  const svgStart = (label, extra = '') => `<svg viewBox="0 0 720 470" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="chainGradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#76c6ad"/><stop offset=".55" stop-color="#298d77"/><stop offset="1" stop-color="#0b574c"/></linearGradient><filter id="softShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#204e40" flood-opacity=".10"/></filter><marker id="smallArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#7b9388"/></marker>${extra}</defs><ellipse cx="360" cy="245" rx="286" ry="180" fill="#f0f5eb"/>`;
  const label = (x,y,text,cls='diagram-label',anchor='middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${text}</text>`;
  function primaryDiagram() {
    const names = ['Ala','Gly','Ser','Val','Lys','Leu','Asp','Phe'];
    const colors = ['#f7cd8f','#b9d7a5','#a9d6cf','#c3b5df','#f0b6a3','#c3b5df','#a6cadd','#f7cd8f'];
    const points = names.map((_,i)=>[94+i*76,236+Math.sin(i*.95)*27]);
    let svg=svgStart('一次構造。八つのアミノ酸残基がペプチド結合で順につながる模式例。');
    svg+=label(360,90,'アミノ酸の「種類」と「順序」');
    svg+=`<path d="${points.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ')}" fill="none" stroke="#496f60" stroke-width="9" stroke-linecap="round"/>`;
    svg+=points.map(([x,y],i)=>`<g filter="url(#softShadow)"><circle cx="${x}" cy="${y}" r="29" fill="${colors[i]}" stroke="#496f60" stroke-width="2.5"/>${label(x,y+6,names[i],'residue-label')}</g>`).join('');
    svg+=`<path d="M94 324H626" fill="none" stroke="#91a69a" stroke-width="2" marker-end="url(#smallArrow)"/>`;
    svg+=label(93,364,'N末端','diagram-label')+label(626,364,'C末端','diagram-label');
    svg+=label(360,353,'配列を表す向き','diagram-small');
    svg+=`<path d="M283 253L283 160L365 160" class="callout-line"/>`+label(375,167,'ペプチド結合','diagram-small','start');
    svg+=label(360,416,'アミノ酸残基：鎖に組み込まれたアミノ酸の部分','diagram-small');
    return svg+'</svg>';
  }
  function alphaDiagram() {
    const p=[];
    const residues=26;
    for(let i=0;i<residues;i++){
      const angle=i*2*Math.PI/3.6;
      p.push([360+82*Math.cos(angle),90+i*11.8+20*Math.sin(angle),Math.sin(angle)]);
    }
    let svg=svgStart('二次構造のαヘリックス。一本の主鎖がらせんをつくり、らせんに沿う水素結合で安定する模式図。');
    svg+=`<path d="M360 84V393" stroke="#d6e3d8" stroke-width="1.5" stroke-dasharray="5 8"/>`;
    for(let i=0;i<residues-4;i+=2){
      svg+=`<path d="M${p[i][0]} ${p[i][1]}L${p[i+4][0]} ${p[i+4][1]}" fill="none" stroke="#bf923f" stroke-width="2.5" stroke-dasharray="5 6" opacity=".82"/>`;
    }
    for(let i=0;i<p.length-1;i++){
      svg+=`<path d="M${p[i][0]} ${p[i][1]}L${p[i+1][0]} ${p[i+1][1]}" fill="none" stroke="${p[i][2]>.0?'#318b75':'#9ec9b7'}" stroke-width="13" stroke-linecap="round"/>`;
    }
    svg+=`<circle cx="${p[0][0]}" cy="${p[0][1]}" r="10" fill="#1b6958"/><circle cx="${p.at(-1)[0]}" cy="${p.at(-1)[1]}" r="10" fill="#1b6958"/>`;
    svg+=label(157,180,'らせん状の主鎖','diagram-label')+`<path d="M231 185H264L296 207" class="callout-line"/>`;
    svg+=label(555,300,'水素結合','diagram-label')+`<path d="M494 303H458L412 275" class="callout-line gold"/>`;
    svg+=label(360,435,'αヘリックス','diagram-title');
    return svg+'</svg>';
  }
  function betaDiagram() {
    let svg=svgStart('二次構造のβシート。伸びた主鎖の部分が並び、その間に水素結合ができる模式図。');
    const left=166,right=554,ys=[148,242,336];
    svg+=`<path d="M${right-2} 148C636 148 636 242 ${right-2} 242M${left+2} 242C84 242 84 336 ${left+2} 336" fill="none" stroke="#527d72" stroke-width="8" stroke-linecap="round"/>`;
    for(let row=0;row<2;row++)for(let x=215;x<535;x+=61)svg+=`<path d="M${x} ${ys[row]+22}V${ys[row+1]-22}" stroke="#bf923f" stroke-width="2.5" stroke-dasharray="5 6"/>`;
    for(let i=0;i<ys.length;i++){
      const y=ys[i];
      const path=i===1?`M${right} ${y-18}H${left+38}V${y-32}L${left-12} ${y}L${left+38} ${y+32}V${y+18}H${right}Z`:`M${left} ${y-18}H${right-38}V${y-32}L${right+12} ${y}L${right-38} ${y+32}V${y+18}H${left}Z`;
      svg+=`<path d="${path}" fill="${i===1?'#a9cec8':'#81b6ac'}" stroke="#457c71" stroke-width="2.5"/>`;
      const points=[];for(let j=0;j<10;j++)points.push([194+j*35.5,y+(j%2?6:-6)]);
      svg+=`<path d="${points.map((p,j)=>(j?'L':'M')+p.join(' ')).join(' ')}" fill="none" stroke="#397c6f" stroke-width="3" opacity=".7"/>`;
    }
    svg+=label(360,77,'伸びた主鎖の部分が、隣り合って並ぶ');
    svg+=label(613,201,'水素結合','diagram-small')+`<path d="M574 209H551L520 195" class="callout-line gold"/>`;
    svg+=label(360,414,'βシート','diagram-title');
    svg+=label(360,445,'矢印は、主鎖の N末端 → C末端 の向き','diagram-small');
    return svg+'</svg>';
  }
  const foldPath='M170 320C110 318 111 237 163 226C205 218 222 270 191 285C161 300 145 253 179 239C232 218 271 278 241 307C215 333 190 300 211 279C244 246 278 229 253 198C225 165 192 199 218 219C248 242 295 205 286 171C276 134 243 157 266 183C307 231 345 220 355 174C364 126 327 119 327 153C327 205 398 186 405 148C413 106 372 111 384 147C400 194 455 187 460 237C466 284 412 298 399 266C383 225 450 213 471 257C495 306 449 351 412 327C379 305 422 277 446 301C468 322 437 361 396 357C349 353 358 303 378 290C413 266 400 219 364 224C327 230 337 273 366 270C394 266 373 320 334 313C294 306 323 273 299 252C273 231 254 270 280 285C314 305 300 356 339 372C390 393 423 375 477 359';
  function tertiaryDiagram() {
    let svg=svgStart('三次構造。N末端からC末端まで一本につながったポリペプチド鎖が、全体として折りたたまれた模式図。');
    svg+=`<ellipse cx="333" cy="259" rx="202" ry="158" fill="#dfeee1" opacity=".7"/><g filter="url(#softShadow)"><path d="${foldPath}" fill="none" stroke="#1f6253" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="${foldPath}" fill="none" stroke="url(#chainGradient)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    svg+=`<circle cx="170" cy="320" r="13" fill="#f8fcf6" stroke="#1e6c57" stroke-width="3"/><circle cx="477" cy="359" r="13" fill="#f8fcf6" stroke="#1e6c57" stroke-width="3"/>`;
    svg+=label(143,355,'N末端','diagram-small')+label(515,385,'C末端','diagram-small');
    svg+=label(360,73,'全体をつくるのは、1本の鎖');
    svg+=label(582,205,'折りたたまれた','diagram-small')+label(582,229,'主鎖','diagram-small')+`<path d="M526 238L489 241" class="callout-line"/>`;
    return svg+'</svg>';
  }
  function quaternaryDiagram() {
    const units=[{x:255,y:166,r:-13,color:'#3a9c81',light:'#9ed7b9',label:'鎖 A'},{x:442,y:168,r:19,color:'#d47e59',light:'#f1c3a5',label:'鎖 B'},{x:271,y:320,r:169,color:'#719ec5',light:'#b4d0e3',label:'鎖 C'},{x:454,y:320,r:193,color:'#9a7db7',light:'#d3bfdf',label:'鎖 D'}];
    const path='M-65 22C-103 10-94-53-57-56C-20-59-14-18-45-16C-78-14-69-49-39-41C-3-32-13 18-40 9C-64 1-31-19-11-9C15 5 21-12 11-32C-3-58 24-76 43-56C63-35 22-21 32 1C47 32 83 1 68-19C51-42 33-6 55 12C84 36 54 67 22 55C-10 43 9 16 25 31C49 52 0 66-16 44C-34 19-47 51-20 67C0 80 30 71 57 59';
    let svg=svgStart('四次構造。別々のポリペプチド鎖A、B、C、Dがサブユニットとして集まる模式例。');
    svg+=label(360,58,'それぞれが立体構造をもつ鎖が集まる');
    svg+=`<ellipse cx="358" cy="251" rx="217" ry="154" fill="#e9efdf"/>`;
    for(const u of units){
      svg+=`<g transform="translate(${u.x} ${u.y}) rotate(${u.r})" filter="url(#softShadow)"><path d="${path}" fill="none" stroke="${u.color}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${u.light}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }
    svg+=label(150,147,'鎖 A','diagram-label')+label(571,149,'鎖 B','diagram-label')+label(151,351,'鎖 C','diagram-label')+label(574,352,'鎖 D','diagram-label');
    svg+=label(360,441,'4本の鎖が組み合わさる例','diagram-small');
    return svg+'</svg>';
  }
  function setHash(hash) {
    if(location.hash!=='#'+hash)history.replaceState(null,'','#'+hash);
  }
  function selectStage(value, updateHash=true) {
    stage=Math.max(0,Math.min(3,Number(value)));
    const item=stages[stage];
    stageButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===stage)));
    $('#stage-kicker').textContent=item.english;
    $('#stage-title').textContent=item.name;
    $('#stage-headline').textContent=item.headline;
    $('#stage-summary').textContent=item.summary;
    $('#concept-label').textContent=item.conceptLabel;
    $('#concept-value').textContent=item.concept;
    $('#stage-note').textContent=item.note;
    $('#figure-caption').textContent=item.caption;
    $('#figure-index').textContent=`0${stage+1} / 04`;
    $('#stage-count').textContent=`${stage+1} / 4`;
    $('#stage-prev').disabled=stage===0;
    $('#stage-next').disabled=stage===3;
    $('#observe-example').textContent=item.action;
    $('#secondary-choices').hidden=stage!==1;
    $('#hierarchy-scene').innerHTML=stage===0?primaryDiagram():stage===1?(secondary==='alpha'?alphaDiagram():betaDiagram()):stage===2?tertiaryDiagram():quaternaryDiagram();
    $('#hierarchy-scene').dataset.stage=String(stage+1);
    if(updateHash&&mode==='hierarchy')setHash(['primary','secondary','tertiary','quaternary'][stage]);
  }
  async function ensureExplorer(protein) {
    if(mounting)return mounting;
    if(explorer)return explorer;
    mounting=(async()=>{
      if(!window.ProteinExplorer?.mount)throw new Error('分子表示のプログラムを読み込めませんでした。');
      const mounted=window.ProteinExplorer.mount($('#protein-explorer'),protein?{protein}:{});
      explorer=await Promise.resolve(mounted);
      if(explorer.ready)await explorer.ready;
      return explorer;
    })();
    try{return await mounting;}catch(error){
      mounting=null;
      explorer=null;
      const notice=document.createElement('div');notice.className='viewer-fallback';
      const message=document.createElement('p');message.textContent='分子の表示を読み込めませんでした。ページを再読み込みしてお試しください。';
      const retry=document.createElement('button');retry.textContent='もう一度読み込む';retry.onclick=()=>setMode('molecules');
      notice.append(message,retry);$('#protein-explorer').replaceChildren(notice);
      return null;
    }
  }
  async function setMode(next, protein=null, updateHash=true) {
    mode=next==='molecules'?'molecules':'hierarchy';
    const current=++modeVersion;
    modeButtons.forEach(button=>{const selected=button.dataset.mode===mode;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});
    $('#panel-hierarchy').hidden=mode!=='hierarchy';
    $('#panel-molecules').hidden=mode!=='molecules';
    if(updateHash)setHash(mode==='hierarchy'?['primary','secondary','tertiary','quaternary'][stage]:protein||'molecules');
    if(mode==='molecules'){
      const api=await ensureExplorer(protein);
      if(api&&current===modeVersion){
        api.resize?.();
        if(protein&&api.getState().protein!==protein)await api.selectProtein(protein);
        requestAnimationFrame(()=>api.resize?.());
      }
    }else explorer?.pause?.();
  }
  stageButtons.forEach(button=>button.addEventListener('click',()=>selectStage(Number(button.dataset.stage)-1)));
  document.querySelectorAll('[data-secondary]').forEach(button=>button.addEventListener('click',()=>{
    secondary=button.dataset.secondary;
    document.querySelectorAll('[data-secondary]').forEach(choice=>choice.setAttribute('aria-pressed',String(choice===button)));
    selectStage(1);
  }));
  $('#stage-prev').addEventListener('click',()=>selectStage(stage-1));
  $('#stage-next').addEventListener('click',()=>selectStage(stage+1));
  $('#observe-example').addEventListener('click',()=>setMode('molecules',stages[stage].example));
  modeButtons.forEach(button=>{
    button.addEventListener('click',()=>setMode(button.dataset.mode));
    button.addEventListener('keydown',event=>{
      if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
        event.preventDefault();
        const i=event.key==='Home'?0:event.key==='End'?1:1-modeButtons.indexOf(button);
        modeButtons[i].focus();setMode(modeButtons[i].dataset.mode);
      }
    });
  });
  function restoreHash() {
    const hash=location.hash.slice(1);
    const index=['primary','secondary','tertiary','quaternary'].indexOf(hash);
    if(index>=0){selectStage(index,false);setMode('hierarchy',null,false);}
    else if(['molecules','amylase','hemoglobin'].includes(hash))setMode('molecules',hash==='molecules'?null:hash,false);
    else {selectStage(0,false);setMode('hierarchy',null,false);}
  }
  window.addEventListener('hashchange',restoreHash);
  selectStage(0,false);
  restoreHash();
})();
