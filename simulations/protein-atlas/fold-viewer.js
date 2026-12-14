(function () {
  'use strict';
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, k) => a.map(v => v * k);
  const qmul = (a, b) => [
    a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
    a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
    a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
    a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
  ];
  const axis = (x, y, z, a) => [x*Math.sin(a/2), y*Math.sin(a/2), z*Math.sin(a/2), Math.cos(a/2)];
  const qnorm = q => {const n = Math.hypot(...q); return q.map(v=>v/n);};
  const rotate = (p, q) => {
    const [x,y,z]=p,[a,b,c,d]=q,tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);
    return [x+d*tx+b*tz-c*ty,y+d*ty+c*tx-a*tz,z+d*tz+a*ty-b*tx];
  };
  const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const f = n => Number(n).toFixed(2);
  const colors = ['#348b73','#d18561','#6c99bd','#9b7cb1'];
  function shade(hex, amount) {
    const c = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#348b73';
    const n = [1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    return '#' + n.map(v=>Math.round(clamp(amount>=0?v+(255-v)*amount:v*(1+amount),0,255)).toString(16).padStart(2,'0')).join('');
  }
  function mount(container, options) {
    if (!container || !window.ProteinFoldGeometry) throw new Error('立体模型を準備できませんでした。');
    if (container.foldViewer) container.foldViewer.destroy();
    const root = document.createElement('div');
    root.className = 'fx-viewer';
    root.innerHTML =
      '<div class="fx-heading"><div><p class="fx-kicker">TURN THE STRUCTURE</p><h3 class="fx-title"></h3></div><span class="fx-badge"></span></div>' +
      '<div class="fx-stage"><svg class="fx-scene" xmlns="http://www.w3.org/2000/svg" role="img" tabindex="0" aria-label=""></svg>' +
      '<span class="fx-orbit-note" aria-hidden="true">指で回して、奥行きを見る</span><span class="fx-spread-note" hidden>説明用に鎖を離した配置</span>' +
      '<div class="fx-zoom"><button type="button" data-fx-action="zoom-in" aria-label="立体模型を拡大">＋</button><button type="button" data-fx-action="zoom-out" aria-label="立体模型を縮小">−</button></div></div>' +
      '<div class="fx-actions"><p>1本指で回転 · 2本指で拡大</p><button type="button" data-fx-action="reset">全体に戻す</button></div>' +
      '<div class="fx-controls"><div class="fx-views" role="group" aria-label="模型を見る方向"><button type="button" data-fx-action="front">正面</button><button type="button" data-fx-action="side">横から</button><button type="button" data-fx-action="top">上から</button></div>' +
      '<button type="button" class="fx-explode" data-fx-action="explode" aria-pressed="false">鎖を少し離す</button></div>' +
      '<div class="fx-legend" role="group" aria-label="観察するポリペプチド鎖"></div>' +
      '<div class="fx-insight" role="status" aria-live="polite"><strong class="fx-insight-title"></strong><p class="fx-insight-copy"></p></div>' +
      '<p class="fx-note">構造の特徴を説明する模式模型です。形・色・太さは見分けやすく簡略化しています。</p>';
    container.replaceChildren(root);
    const $ = s => root.querySelector(s), svg = $('.fx-scene');
    let kind='tertiary', model, q=[0,0,0,1], zoom=1, exploded=false, selectedChain=null;
    let width=700,height=460,center=[0,0,0],radii=new Map(),dead=false,pending=0,gesture=null,moving=false;
    const pointers=new Map();
    const defaultRotation=()=>qmul(axis(1,0,0,-.16),axis(0,1,0,-.32));
    function requestRender(){if(!pending&&!dead)pending=requestAnimationFrame(()=>{pending=0;render();});}
    function info(){
      $('.fx-explode').hidden=kind!=='quaternary';
      $('.fx-legend').hidden=kind!=='quaternary';
      $('.fx-explode').setAttribute('aria-pressed',String(exploded));
      $('.fx-spread-note').hidden=!exploded;
      root.dataset.kind=kind;root.dataset.exploded=String(exploded);root.dataset.selectedChain=selectedChain||'';
      for(const button of root.querySelectorAll('[data-fx-chain]'))button.setAttribute('aria-pressed',String(button.dataset.fxChain===selectedChain));
      $('.fx-insight-title').textContent=kind==='tertiary'?'端から端まで、1本の鎖':selectedChain?'鎖 '+selectedChain+' を強調':'色ごとに、別々の鎖';
      $('.fx-insight-copy').textContent=kind==='tertiary'
        ?'N側からC側までつながった鎖が、全体として折り畳まれています。回転して、手前と奥のつながりを確かめましょう。'
        :exploded?'見分けやすいように、4本の鎖を説明用に離して表示しています。「全体に戻す」で集まった形に戻ります。'
        :selectedChain?'選んだ鎖を強調しています。ほかの鎖との位置関係を、回して観察しましょう。色のボタンをもう一度押すと、全体に戻ります。'
        :'それぞれが折り畳まれた4本の鎖が集まる例です。「鎖を少し離す」で、それぞれのサブユニットを見分けられます。';
    }
    function reset(){q=defaultRotation();zoom=1;exploded=false;selectedChain=null;info();requestRender();}
    function setKind(value){
      kind=value==='quaternary'?'quaternary':'tertiary';
      model=window.ProteinFoldGeometry.build(kind);
      const points=model.chains.flatMap(c=>c.points);
      const min=[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...points.map(p=>p[i])));
      center=mul(add(min,max),.5);
      radii=new Map(model.chains.map(c=>[c.id,Math.max(...c.points.map(p=>Math.hypot(...sub(p,c.center))))]));
      $('.fx-title').textContent=kind==='tertiary'?'1本の鎖の折り畳み':'複数の鎖が集まる形';
      $('.fx-badge').textContent=kind==='tertiary'?'ポリペプチド鎖 1本':'4本が集まる模式例';
      $('.fx-legend').innerHTML=model.chains.map((c,i)=>'<button type="button" data-fx-chain="'+escape(c.id)+'" aria-pressed="false"><i style="background:'+escape(c.color||colors[i%4])+'"></i>'+escape(c.label||'鎖 '+c.id)+'</button>').join('');
      svg.setAttribute('aria-label',(kind==='tertiary'?'三次構造。1本のポリペプチド鎖が折り畳まれた':'四次構造。4本のポリペプチド鎖が集まった')+'操作できる立体模式模型。ドラッグまたは矢印キーで回転、プラスとマイナスで拡大縮小、Homeで全体に戻します。');
      root.dataset.chains=String(model.chains.length);
      reset();resize();render();root.dataset.ready='true';container.dataset.foldKind=kind;
    }
    function resize(){
      if(dead)return;
      const r=svg.getBoundingClientRect();width=Math.max(240,r.width||container.clientWidth||700);height=Math.max(300,r.height||460);
      svg.setAttribute('viewBox','0 0 '+width+' '+height);requestRender();
    }
    function render(){
      if(dead||!model)return;
      const shifted=model.chains.map(c=>({
        ...c,
        points:c.points.map(p=>add(p,exploded?mul(sub(c.center,center),.65):[0,0,0]))
      }));
      const all=shifted.flatMap(c=>c.points),radius=Math.max(...all.map(p=>Math.hypot(...sub(p,center))));
      const fitPoints=all.map(p=>rotate(sub(p,center),defaultRotation()));
      const spanX=Math.max(...fitPoints.map(p=>p[0]))-Math.min(...fitPoints.map(p=>p[0]));
      const spanY=Math.max(...fitPoints.map(p=>p[1]))-Math.min(...fitPoints.map(p=>p[1]));
      const scale=Math.min((width-64)/Math.max(spanX,radius*1.65),(height-76)/Math.max(spanY,radius*1.65))*zoom;
      const project=p=>{const a=rotate(sub(p,center),q);return{x:width/2+a[0]*scale,y:height/2-a[1]*scale,z:a[2]};};
      const items=[],terminals=[];
      shifted.forEach((chain,ci)=>{
        const points=chain.points.map(project),color=chain.color||colors[ci%4],opacity=selectedChain && selectedChain!==chain.id ? .15 : 1;
        const tube=clamp(scale*radii.get(chain.id)*.075,4.2,17);
        const normals=points.map((p,i)=>{
          const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];
          const dx=after.x-before.x,dy=after.y-before.y,length=Math.hypot(dx,dy)||1;
          return{x:-dy/length,y:dx/length};
        });
        const offset=(i,k)=>({x:points[i].x+normals[i].x*tube*k,y:points[i].y+normals[i].y*tube*k});
        const quad=(i,left,right)=>{
          const p=[offset(i,left),offset(i,right),offset(i+1,right),offset(i+1,left)];
          return p.map(v=>f(v.x)+','+f(v.y)).join(' ');
        };
        for(let i=0;i<points.length-1;i++){
          const a=points[i],b=points[i+1],depth=(a.z+b.z)/2,light=clamp((depth/radius+1)*.5,0,1);
          items.push({z:depth,markup:'<g opacity="'+opacity+'" data-chain-id="'+escape(chain.id)+'">'+
            '<polygon points="'+quad(i,-.5,.5)+'" fill="'+shade(color,-.36+.17*light)+'"/>'+
            '<polygon points="'+quad(i,-.36,.36)+'" fill="'+shade(color,-.12+.28*light)+'"/>'+
            '<polygon points="'+quad(i,-.27,-.13)+'" fill="'+shade(color,.36+.18*light)+'" fill-opacity=".65"/></g>'});
        }
        [points[0],points[points.length-1]].forEach(p=>items.push({z:p.z+.01,markup:'<g opacity="'+opacity+'" data-chain-id="'+escape(chain.id)+'"><circle cx="'+f(p.x)+'" cy="'+f(p.y)+'" r="'+f(tube/2)+'" fill="'+shade(color,-.12)+'"/><circle cx="'+f(p.x)+'" cy="'+f(p.y)+'" r="'+f(tube*.35)+'" fill="'+shade(color,.16)+'"/></g>'}));
        if(kind==='tertiary'){
          [[points[0],'N'],[points[points.length-1],'C']].forEach(([p,end])=>{
            const side=p.x<width/2?-1:1,x=clamp(p.x+side*30,27,width-27),y=clamp(p.y-20,30,height-30);
            terminals.push('<g data-terminal="'+end+'"><line x1="'+f(p.x)+'" y1="'+f(p.y)+'" x2="'+f(x)+'" y2="'+f(y+7)+'" stroke="#728f7b" stroke-width="1.3"/><circle cx="'+f(p.x)+'" cy="'+f(p.y)+'" r="'+f(tube*.56)+'" fill="#f9fcf3" stroke="#315e49" stroke-width="1.6"/><rect x="'+f(x-21)+'" y="'+f(y-15)+'" width="42" height="24" rx="6" fill="#f9fcf3" fill-opacity=".92"/><text x="'+f(x)+'" y="'+f(y+2)+'" text-anchor="middle" fill="#3c6750" style="font:650 14px sans-serif">'+end+'側</text></g>');
          });
        }
      });
      items.sort((a,b)=>a.z-b.z);
      svg.innerHTML='<title>'+(kind==='tertiary'?'三次構造':'四次構造')+'の立体模式模型</title><desc>色のついた管はポリペプチド鎖のつながりを表します。</desc>'+
        '<rect width="'+width+'" height="'+height+'" fill="#f5f8ef"/><ellipse cx="'+width/2+'" cy="'+height/2+'" rx="'+Math.min(width*.43,height*.44)+'" ry="'+height*.43+'" fill="#eaf1e2" opacity=".65"/>'+
        items.map(i=>i.markup).join('')+terminals.join('');
    }
    function action(name){
      if(name==='reset')return reset();
      if(name==='zoom-in'||name==='zoom-out')zoom=clamp(zoom*(name==='zoom-in'?1.2:1/1.2),.55,4);
      if(name==='explode'&&kind==='quaternary'){exploded=!exploded;info();}
      if(name==='front')q=defaultRotation();
      if(name==='side')q=qmul(axis(0,1,0,Math.PI/2),defaultRotation());
      if(name==='top')q=qmul(axis(1,0,0,Math.PI/2),defaultRotation());
      requestRender();
    }
    root.addEventListener('click',event=>{
      const button=event.target.closest('[data-fx-action], [data-fx-chain]');
      if(!button)return;
      if(button.dataset.fxAction)action(button.dataset.fxAction);
      else{selectedChain=selectedChain===button.dataset.fxChain?null:button.dataset.fxChain;info();requestRender();}
    });
    const startGesture=()=>{gesture={points:[...pointers.values()].map(p=>({...p})),q:q.slice(),zoom};};
    svg.addEventListener('pointerdown',event=>{
      if(event.button!==0&&event.pointerType==='mouse')return;
      event.preventDefault();svg.focus({preventScroll:true});svg.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});moving=false;startGesture();root.classList.add('fx-dragging');
    });
    svg.addEventListener('pointermove',event=>{
      if(!pointers.has(event.pointerId)||!gesture)return;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      const now=[...pointers.values()],old=gesture.points;
      if(now.length>=2&&old.length>=2){
        const d=Math.hypot(now[0].x-now[1].x,now[0].y-now[1].y),d0=Math.hypot(old[0].x-old[1].x,old[0].y-old[1].y)||1;
        zoom=clamp(gesture.zoom*d/d0,.55,4);
      }else if(now.length&&old.length){
        q=qnorm(qmul(qmul(axis(0,1,0,(now[0].x-old[0].x)*.009),axis(1,0,0,(now[0].y-old[0].y)*.009)),gesture.q));
      }
      moving=true;event.preventDefault();requestRender();
    });
    const release=event=>{
      if(!pointers.has(event.pointerId))return;
      pointers.delete(event.pointerId);if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);
      if(pointers.size)startGesture();else{gesture=null;root.classList.remove('fx-dragging');}
    };
    svg.addEventListener('pointerup',release);svg.addEventListener('pointercancel',release);
    svg.addEventListener('wheel',event=>{event.preventDefault();zoom=clamp(zoom*Math.exp(-event.deltaY*.0015),.55,4);requestRender();},{passive:false});
    svg.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','Home'].includes(event.key))return;
      event.preventDefault();
      if(event.key==='Home')return reset();
      if(event.key==='+'||event.key==='=')return action('zoom-in');
      if(event.key==='-'||event.key==='_')return action('zoom-out');
      const horizontal=event.key==='ArrowLeft'||event.key==='ArrowRight',angle=(event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1)*.16;
      q=qnorm(qmul(axis(horizontal?0:1,horizontal?1:0,0,angle),q));requestRender();
    });
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;observer?.observe(svg);
    const api={
      setKind,resize,pause(){pointers.clear();gesture=null;root.classList.remove('fx-dragging');},
      getState(){return{kind,rotation:q.slice(),zoom,exploded,selectedChain,counts:{chains:model.chains.length,points:model.chains.reduce((n,c)=>n+c.points.length,0)}};},
      destroy(){dead=true;observer?.disconnect();if(pending)cancelAnimationFrame(pending);root.remove();if(container.foldViewer===api)delete container.foldViewer;delete container.dataset.foldKind;}
    };
    container.foldViewer=api;setKind(options&&options.kind);return api;
  }
  window.ProteinFoldViewer={mount};
})();
