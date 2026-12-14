(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const stageButtons = [...document.querySelectorAll('.stage-picker [data-stage]')];
  const modeButtons = [...document.querySelectorAll('[data-mode]')];
  let stage = 0;
  let secondary = 'alpha';
  let secondaryViewer = null;
  let foldViewer = null;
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
      note:'原子名を見ながら回転させ、C=OとN–Hの向きや、R（側鎖）が突き出す方向を確かめましょう。βシートは逆平行の例です。',
      caption:'主鎖の原子と水素結合を示す理想化モデルです。Rは側鎖をまとめた記号です。', example:'amylase', action:'アミラーゼの形を観察 →'
    },
    {
      name:'三次構造', english:'TERTIARY STRUCTURE', headline:'1本の鎖がつくる立体構造',
      summary:'αヘリックスやβシート、規則的でない部分を含む1本のポリペプチド鎖が、全体としてまとまった立体構造をつくります。',
      conceptLabel:'注目するまとまり', concept:'1本のポリペプチド鎖',
      note:'N末端からC末端まで、1本の鎖として続いています。回して、鎖が手前と奥を行き来する形を確かめましょう。',
      caption:'1本のポリペプチド鎖の折り畳みを、簡略化した立体模型で示しています。', example:'amylase', action:'アミラーゼで確かめる →'
    },
    {
      name:'四次構造', english:'QUATERNARY STRUCTURE', headline:'複数の鎖が集まった構造',
      summary:'それぞれが立体構造をもつ複数のポリペプチド鎖が、サブユニットとして組み合わさった構造です。',
      conceptLabel:'組み合わさる単位', concept:'サブユニット',
      note:'模型は4本の鎖が集まる例です。「四次」は鎖の本数を表す言葉ではなく、2本などの組み合わせもあります。',
      caption:'4本の別々のポリペプチド鎖が集まる模式例です。鎖ごとに色を変えています。', example:'hemoglobin', action:'ヘモグロビンで確かめる →'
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
    $('.structure-layout').dataset.stage=String(stage+1);
    $('.structure-layout').classList.toggle('interactive-structure',stage>0);
    $('#figure-type').textContent=stage>0?'回して観察する'+item.name+'の立体模型':'構造の階層を説明する模式図';
    const scene=$('#hierarchy-scene');
    scene.dataset.stage=String(stage+1);
    if(stage!==1){secondaryViewer?.destroy();secondaryViewer=null;}
    if(stage<2){foldViewer?.destroy();foldViewer=null;}
    if(stage===1){
      if(!secondaryViewer){
        scene.replaceChildren();
        secondaryViewer=window.ProteinSecondaryViewer.mount(scene,{kind:secondary});
      }else if(secondaryViewer.getState().kind!==secondary){
        secondaryViewer.setKind(secondary);
      }
      requestAnimationFrame(()=>secondaryViewer?.resize());
    }else if(stage>=2){
      const kind=stage===2?'tertiary':'quaternary';
      if(!foldViewer){
        scene.replaceChildren();
        foldViewer=window.ProteinFoldViewer.mount(scene,{kind});
      }else if(foldViewer.getState().kind!==kind){
        foldViewer.setKind(kind);
      }
      requestAnimationFrame(()=>foldViewer?.resize());
    }else scene.innerHTML=primaryDiagram();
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
    }else {
      explorer?.pause?.();
      if(stage===1)requestAnimationFrame(()=>secondaryViewer?.resize());
      if(stage>=2)requestAnimationFrame(()=>foldViewer?.resize());
    }
    if(mode!=='hierarchy'){secondaryViewer?.pause?.();foldViewer?.pause?.();}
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
