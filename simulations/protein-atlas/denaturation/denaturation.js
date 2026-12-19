(function () {
  'use strict';
  const data = window.DENATURATION_MODEL;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1)), mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
  const distance=(a,b)=>Math.hypot(...sub(a,b));
  const center=ps=>{const mid=mul(ps.reduce(add,[0,0,0]),1/ps.length);return ps.map(p=>sub(p,mid));};
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const native = center(data.res.map(r=>r.p));
  const lengths=native.slice(1).map((p,i)=>distance(p,native[i]));
  const nativeDirs=native.slice(1).map((p,i)=>unit(sub(p,native[i])));
  const helix = data.res.map(r=>data.helices.findIndex(([a,b])=>r.i>=a&&r.i<=b));
  let randomSeed=16486;
  function rnd(){randomSeed=(Math.imul(1664525,randomSeed)+1013904223)>>>0;return randomSeed/4294967296;}
  // Fixed, reproducible flexible-chain illustration. Persistence and periodic
  // changes in direction produce an expanded irregular coil, not a straight rod.
  const targetDirs=[];
  let dir=unit([1,.2,.5]);
  for(let i=0;i<lengths.length;i++){
    const t=i/lengths.length;
    const drift=unit([.48+Math.cos(t*10)*.34,Math.sin(t*12)*.82,Math.cos(t*16)*.72]);
    const noise=unit([rnd()*2-1,rnd()*2-1,rnd()*2-1]);
    dir=unit(add(add(mul(dir,.41),mul(drift,.23)),mul(noise,.90)));
    targetDirs.push(dir);
  }
  function slerp(a,b,t){
    if(t<=0)return a;if(t>=1)return b;
    const d=clamp(dot(a,b),-1,1);
    if(d>.999)return unit(mix(a,b,t));
    if(d<-.999){
      const v=unit(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));
      return add(mul(a,Math.cos(Math.PI*t)),mul(v,Math.sin(Math.PI*t)));
    }
    const theta=Math.acos(d),s=Math.sin(theta);
    return add(mul(a,Math.sin((1-t)*theta)/s),mul(b,Math.sin(t*theta)/s));
  }
  const order=[.16,.02,.30,.10,.28,.38,.20,.08];
  function localUnfold(d,i){
    if(d<=0)return 0;if(d>=1)return 1;
    const offset=helix[i]>=0?order[helix[i]]:.10+(i%13)*.01;
    return smooth((d-offset)/(1-offset-.12));
  }
  function conformation(d){
    if(d<=0)return native.map(p=>p.slice());
    const points=[[0,0,0]];
    lengths.forEach((len,i)=>{
      const local=(localUnfold(d,i)+localUnfold(d,i+1))*.5;
      // Preserve every C-alpha to C-alpha step length through the whole morph.
      points.push(add(points[i],mul(slerp(nativeDirs[i],targetDirs[i],local),len)));
    });
    return center(points);
  }
  const colors=[[56,140,189],[65,163,136],[213,161,73],[185,105,103],[136,116,173]];
  function colorAt(t){
    const f=clamp(t,0,1)*(colors.length-1),i=Math.min(colors.length-2,Math.floor(f));
    return mix(colors[i],colors[i+1],f-i);
  }
  function catmull(p0,p1,p2,p3,t){
    const t2=t*t,t3=t2*t;
    return p1.map((v,i)=>.5*((2*v)+(-p0[i]+p2[i])*t+(2*p0[i]-5*v+4*p2[i]-p3[i])*t2+(-p0[i]+3*v-3*p2[i]+p3[i])*t3));
  }
  function makeMesh(points,d,steps=4){
    const spline=[], widths=[];
    for(let i=0;i<points.length-1;i++){
      const s0=helix[i]>=0?(1-localUnfold(d,i)):0, s1=helix[i+1]>=0?(1-localUnfold(d,i+1)):0;
      for(let j=0;j<steps;j++){
        const t=j/steps,m=s0+(s1-s0)*t;
        spline.push(catmull(points[Math.max(0,i-1)],points[i],points[i+1],points[Math.min(points.length-1,i+2)],t));
        widths.push(.55+.93*m);
      }
    }
    spline.push(points.at(-1));widths.push(.55);
    const rings=[], sides=8;
    let prior=null;
    for(let i=0;i<spline.length;i++){
      const a=spline[Math.max(0,i-1)],p=spline[i],b=spline[Math.min(spline.length-1,i+1)];
      const tangent=unit(sub(b,a));
      let n=unit(cross(sub(p,a),sub(b,p)));
      if(Math.hypot(...n)<.1)n=prior?unit(sub(prior,mul(tangent,dot(prior,tangent)))):unit(cross(tangent,Math.abs(tangent[0])<.8?[1,0,0]:[0,1,0]));
      if(prior&&dot(n,prior)<0)n=mul(n,-1);
      // Stabilize the ribbon frame so adjacent rings cannot flip.
      if(prior){
        const transported=unit(sub(prior,mul(tangent,dot(prior,tangent))));
        if(Math.hypot(...transported)>.1)n=unit(add(mul(n,.65),mul(transported,.35)));
      }
      if(Math.hypot(...n)<.1)n=unit(cross(tangent,Math.abs(tangent[0])<.8?[1,0,0]:[0,1,0]));
      const crossDir=unit(cross(tangent,n));n=unit(cross(crossDir,tangent));prior=n;
      const w=widths[i], h=.36;
      rings.push(Array.from({length:sides},(_,j)=>{
        const theta=2*Math.PI*j/sides;
        return add(p,add(mul(n,w*Math.cos(theta)),mul(crossDir,h*Math.sin(theta))));
      }));
    }
    const radius=Math.max(...points.map(p=>Math.hypot(...p)))+2;
    return {rings,points,colors:Array.from({length:rings.length-1},(_,i)=>colorAt(i/(rings.length-2))),radius};
  }
  const canvas=document.getElementById('molecule'), reference=document.getElementById('native-reference');
  const ctx=canvas.getContext('2d'), refContext=reference.getContext('2d');
  if(!ctx||!refContext){document.getElementById('view-state').textContent='この端末では模型を表示できません';return;}
  const $=id=>document.getElementById(id);
  let yaw=-.68,pitch=.32,zoom=1,spin=false,temperature=20,peak=20,ph=7,minPH=7,maxPH=7,damage=0,visibleDamage=0;
  const defaultYaw=-.68,defaultPitch=.32;
  let frame=0,last=0,mainMesh=makeMesh(native,0),refMesh=makeMesh(native,0,3);
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let thermalMotion=!reducedMotion, thermalPhase=0, viewVisible=true;
  const nativeRadius=mainMesh.radius;
  const lightDirection=unit([-.4,.65,.65]);
  // A few smooth, spatially varying modes illustrate thermal fluctuations.
  // They are deliberately exaggerated and are not a molecular-dynamics trajectory.
  // The thermal amplitude depends on CURRENT temperature, not on peak damage.
  const thermalStrength=t=>clamp((t-20)/80,0,1);
  function thermalAmplitude(t,radius=nativeRadius){
    return (.34+1.48*thermalStrength(t))*Math.sqrt(radius/nativeRadius);
  }
  function thermalOffset(s,phase,amplitude){
    const n=s*140;
    const x=.54*Math.sin(phase*4.5+n*.28)+.31*Math.sin(phase*7.9-n*.63)+.15*Math.sin(phase*12.4+n*1.36);
    const y=.58*Math.sin(phase*3.8-n*.23+1.2)+.29*Math.sin(phase*6.7+n*.48)+.13*Math.cos(phase*11.6-n*1.21);
    const z=.56*Math.cos(phase*4.1+n*.32-.7)+.30*Math.sin(phase*7.2-n*.55)+.14*Math.sin(phase*10.9+n*1.18);
    return [x*amplitude,y*amplitude,z*amplitude];
  }
  function updateThermalToggle(){
    $('thermal-motion').setAttribute('aria-pressed',String(thermalMotion));
    $('thermal-motion').textContent=thermalMotion?'熱運動：表示中':'熱運動：停止中';
  }
  function rotate(p,yaw,pitch){
    const [x,y,z]=p,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const u=cy*x+sy*z,w=-sy*x+cy*z;
    return [u,cp*y-sp*w,sp*y+cp*w];
  }
  function resizeCanvas(c){
    const rect=c.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
    return {w,h,dpr};
  }
  function draw(c,context,mesh,yaw,pitch,zoom,labels,fluctuate=false){
    const {w,h,dpr}=resizeCanvas(c);
    context.setTransform(dpr,0,0,dpr,0,0);
    context.clearRect(0,0,w,h);
    const pixels=Math.min(w,h)*(labels ? .43 : .46)/mesh.radius*zoom;
    const origin=[w*.5,h*.51];
    const amplitude=fluctuate?thermalAmplitude(temperature,mesh.radius):0;
    const offsetAt=s=>amplitude?thermalOffset(s,thermalPhase,amplitude):[0,0,0];
    // Every vertex of a ribbon cross-section shares the same local offset,
    // so the ribbon remains continuous while its segments gently fluctuate.
    const rings=mesh.rings.map((r,i)=>{
      const offset=offsetAt(i/(mesh.rings.length-1));
      return r.map(p=>rotate(add(p,offset),yaw,pitch));
    });
    const faces=[];
    for(let i=0;i<rings.length-1;i++){
      const r=rings[i],next=rings[i+1],base=mesh.colors[i];
      for(let j=0;j<r.length;j++){
        const k=(j+1)%r.length;
        const poly=[r[j],next[j],next[k],r[k]];
        const n=unit(cross(sub(poly[1],poly[0]),sub(poly[3],poly[0])));
        // Both faces retain shading; depth sorting gives solid 3D occlusion.
        const z=poly.reduce((s,p)=>s+p[2],0)/4;
        const light=.71+.32*Math.abs(dot(n,lightDirection))+.15*dot(n,[0,0,1]);
        faces.push({poly,z,base,light});
      }
    }
    faces.sort((a,b)=>a.z-b.z);
    const project=p=>[origin[0]+p[0]*pixels,origin[1]-p[1]*pixels];
    context.lineJoin='round';
    for(const f of faces){
      const pts=f.poly.map(project);
      const rgb=f.base.map(v=>Math.round(clamp(v*f.light+(f.light>1?(f.light-1)*70:0),0,255)));
      const fill='rgb('+rgb.join(',')+')';
      context.beginPath();context.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)context.lineTo(...pts[i]);context.closePath();
      context.fillStyle=fill;context.fill();
      context.strokeStyle=fill;context.lineWidth=.45;context.stroke();
    }
    if(labels){
      [[0,'N','#2d7199'],[mesh.points.length-1,'C','#785991']].forEach(([i,label,col])=>{
        const p=project(rotate(add(mesh.points[i],offsetAt(i/(mesh.points.length-1))),yaw,pitch));
        if(p[0]<13||p[0]>w-13||p[1]<13||p[1]>h-13)return;
        context.beginPath();context.arc(p[0],p[1],8.5,0,Math.PI*2);
        context.fillStyle=col;context.fill();context.lineWidth=1.5;context.strokeStyle='#fff';context.stroke();
        context.font='bold 11px system-ui,sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillStyle='white';context.fillText(label,p[0],p[1]+.5);
      });
    }
  }
  function redraw(){draw(canvas,ctx,mainMesh,yaw,pitch,zoom,true,thermalMotion);}
  function drawReference(){draw(reference,refContext,refMesh,defaultYaw,defaultPitch,1,false);}
  function schedule(){
    if(!frame&&viewVisible&&document.visibilityState!=='hidden')frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!viewVisible||document.visibilityState==='hidden'){last=0;return;}
    // Limit continuous Canvas redraws to about 30 fps to keep mobile devices responsive.
    if(last&&now-last<30){schedule();return;}
    const elapsed=last?Math.min(80,now-last):16;last=now;
    if(spin)yaw+=elapsed*.00037;
    if(thermalMotion)thermalPhase+=elapsed/1000*(.85+.75*thermalStrength(temperature));
    const diff=damage-visibleDamage;
    if(Math.abs(diff)>.0005){
      visibleDamage=reducedMotion?damage:visibleDamage+diff*(1-Math.exp(-elapsed/105));
      if(Math.abs(damage-visibleDamage)<.001)visibleDamage=damage;
      mainMesh=makeMesh(conformation(visibleDamage),visibleDamage);
    }
    redraw();
    if(thermalMotion||spin||Math.abs(damage-visibleDamage)>.0005)schedule();else last=0;
  }
  function damageFor(t){return smooth((t-45)/45);}
  // Classroom-only response: pH 7 is the model reference, not a measured
  // pH-stability curve for hemoglobin. Acid and alkali are treated symmetrically.
  function phDamageFor(p){return smooth((Math.abs(p-7)-1.5)/4.5);}
  function setConditions(t,p){
    temperature=clamp(Math.round(t),20,100);
    ph=clamp(Math.round(p*10)/10,0,14);
    peak=Math.max(peak,temperature);
    minPH=Math.min(minPH,ph);maxPH=Math.max(maxPH,ph);
    const heatHistory=damageFor(peak);
    const phHistory=Math.max(phDamageFor(minPH),phDamageFor(maxPH));
    // Retain the strongest previously experienced perturbation. No measured
    // interaction, additivity, acid/base kinetics, or renaturation is implied.
    damage=Math.max(heatHistory,phHistory);
    const currentHeat=damageFor(temperature),currentPH=phDamageFor(ph);
    const currentDamage=Math.max(currentHeat,currentPH);

    $('temperature').value=temperature;
    $('temperature-value').innerHTML=temperature+'<span>°C</span>';
    $('max-temp').textContent=peak+'°C';
    $('thermal-level').textContent=temperature<40?'小':temperature<70?'中':'大';
    canvas.dataset.thermalLevel=temperature<40?'low':temperature<70?'medium':'high';

    const phText=ph.toFixed(1);
    const phKind=ph<7?'acid':ph>7?'base':'neutral';
    $('ph').value=phText;
    $('ph').setAttribute('aria-valuetext','pH '+phText+'、'+(phKind==='acid'?'酸性':phKind==='base'?'アルカリ性':'中性'));
    $('ph-value').textContent=phText;
    $('ph-condition').textContent=phKind==='acid'?'酸性':phKind==='base'?'アルカリ性':'中性';
    $('ph-condition').dataset.kind=phKind;
    $('ph-value').dataset.kind=phKind;
    $('ph-range').textContent=minPH===maxPH?minPH.toFixed(1):minPH.toFixed(1)+'–'+maxPH.toFixed(1);
    $('ph-note').textContent=phKind==='acid'?'酸性側：側鎖などのプロトン化が進む。':phKind==='base'?'アルカリ性側：側鎖などの脱プロトン化が進む。':'pHによって側鎖などの電荷状態が変わります。';
    canvas.dataset.ph=phText;
    const percent=Math.round(damage*100);
    $('denat-percent').textContent=percent+'%';
    $('denat-fill').style.width=percent+'%';
    document.querySelector('.denat-track').setAttribute('aria-valuenow',String(percent));

    let title,copy;
    if(damage===0){
      title='天然構造';copy='αヘリックスなどの二次構造が折りたたまれています。天然構造でも、分子の各部分は常に熱運動しています。';
    }else if(currentDamage<damage-.0005){
      if(heatHistory>0&&phHistory===0){
        title='冷却後も変性が残る';copy='温度が下がると熱運動は小さくなりますが、ほどけた構造は元に戻りません。';
      }else if(phHistory>0&&heatHistory===0){
        title='pHを戻しても変性が残る';copy='pHをもとの値に近づけても、この不可逆変性モデルでは、ほどけた立体構造は元に戻りません。';
      }else{
        title='条件を戻しても変性が残る';copy='温度やpHをもとに戻しても、このモデルでは変性した立体構造が残ります。';
      }
    }else if(damage>=1){
      title='大きく変性した構造';copy=currentPH>currentHeat?'pHの変化で側鎖などの電荷状態が変わり、立体構造を維持する相互作用が乱れます。鎖はつながったままです。':'規則的なαヘリックスや折りたたみが大きく失われています。鎖自体は切断されていません。';
    }else if(currentHeat>0&&currentPH>0){
      title='変性が進行中';copy='熱とpHは立体構造の維持に関わる相互作用に影響します。このモデルは強い方の変化を表示します。';
    }else if(currentPH>0){
      title='pHによる変性が進行中';copy='側鎖などのプロトン化状態が変わり、イオン間の相互作用や水素結合が変化して、折りたたみが乱れます。';
    }else{
      title='熱変性が進行中';copy='熱運動が大きくなると、立体構造を維持する相互作用が乱れ、二次構造や全体の形が変わります。';
    }
    $('view-state').textContent=title;
    $('view-state').dataset.phase=damage?'changed':'native';
    $('structure-state').textContent=title;
    $('structure-copy').textContent=copy;
    document.querySelector('.heat-explanation').dataset.phase=damage?'changed':'native';
    canvas.dataset.phase=damage?'changed':'native';
    canvas.dataset.damage=damage.toFixed(5);
    schedule();
  }
  function setTemp(t){setConditions(t,ph);}
  function setPH(p){setConditions(temperature,p);}
  function resetView(){yaw=defaultYaw;pitch=defaultPitch;zoom=1;schedule();}
  function changeZoom(f){zoom=clamp(zoom*f,.55,3.4);schedule();}
  $('temperature').addEventListener('input',e=>setTemp(+e.target.value));
  $('cool').addEventListener('click',()=>setTemp(20));
  $('ph').addEventListener('input',e=>setPH(+e.target.value));
  $('neutral').addEventListener('click',()=>setPH(7));
  $('reset').addEventListener('click',()=>{
    peak=20;ph=7;minPH=7;maxPH=7;visibleDamage=0;damage=0;mainMesh=makeMesh(native,0);spin=false;
    $('spin').setAttribute('aria-pressed','false');resetView();setTemp(20);
  });
  $('view-reset').addEventListener('click',resetView);
  $('zoom-in').addEventListener('click',()=>changeZoom(1.18));
  $('zoom-out').addEventListener('click',()=>changeZoom(1/1.18));
  $('spin').addEventListener('click',()=>{spin=!spin;$('spin').setAttribute('aria-pressed',String(spin));schedule();});
  $('thermal-motion').addEventListener('click',()=>{
    thermalMotion=!thermalMotion;updateThermalToggle();schedule();
  });
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{
      viewVisible=entries[0].isIntersecting;
      if(viewVisible){last=0;schedule();}
    });
    io.observe(canvas);
  }
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden'){last=0;schedule();}});
  const pointers=new Map();let pinchDistance=0;
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===2)pinchDistance=distance(...pointers.values());
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const old=pointers.get(e.pointerId),next=[e.clientX,e.clientY];pointers.set(e.pointerId,next);
    if(pointers.size===1){yaw+=(next[0]-old[0])*.008;pitch+=(next[1]-old[1])*.008;schedule();}
    else if(pointers.size===2){const d=distance(...pointers.values());if(pinchDistance>0&&d>0)changeZoom(d/pinchDistance);pinchDistance=d;}
  });
  const release=e=>{pointers.delete(e.pointerId);if(pointers.size!==2)pinchDistance=0;};
  canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('wheel',e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0012));},{passive:false});
  canvas.addEventListener('keydown',e=>{
    switch(e.key){
      case 'ArrowLeft':yaw-=.13;break;case 'ArrowRight':yaw+=.13;break;
      case 'ArrowUp':pitch-=.13;break;case 'ArrowDown':pitch+=.13;break;
      case '+':case '=':changeZoom(1.15);break;case '-':changeZoom(1/1.15);break;
      case 'Home':resetView();break;default:return;
    }
    e.preventDefault();schedule();
  });
  window.addEventListener('resize',()=>{drawReference();schedule();});
  if('ResizeObserver'in window){const ro=new ResizeObserver(()=>{drawReference();schedule();});ro.observe(canvas);ro.observe(reference);}
  updateThermalToggle();drawReference();setTemp(20);
  // The test hook is read-only mathematical state, not a control exposed to visitors.
  window.DenaturationMath=Object.freeze({conformation,damageFor,phDamageFor,thermalAmplitude,thermalOffset,lengths:Object.freeze(lengths.slice())});
})();
