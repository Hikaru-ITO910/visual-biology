const dna3=(()=>{
const T=THREE,V=T.Vector3,[atoms,edges,hb]=pdb1bna,seq='CGCGAATTCGCG',P=atoms.map(a=>new V(...a.slice(3))),dict=new Map(atoms.map(([r,b,n],i)=>[r+n,i]));
const el=id=>document.getElementById(id),stage=el('molecule'),canvas=el('atoms'),ctl=el('dnaTools'),get=(r,s)=>P[dict.get(r+s)];
const colors={O:'#ff564d',C:'#939ba9',N:'#4d8bff',H:'#ffffff',P:'#ffcb39'},bases={A:'#ed549b',G:'#ffa42b',C:'#41d899',T:'#6195ff'},rads={O:.46,C:.45,N:.46,P:.61,H:.26};
let gl=null;try{if(canvas.getContext('webgl2'))gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}catch(e){}
const scene=new T.Scene(),cam=new T.OrthographicCamera(-20,20,20,-20,.1,300),group=new T.Group(),Q=new T.Quaternion(),Y=new V(0,1,0),X=new V(1,0,0),zero=new V();
cam.position.z=100;scene.add(group,new T.AmbientLight(0xffffff,1.05));
for(let [x,y,z,n] of [[-4,6,5,2.15],[3,1,-3,1.3]]){let light=new T.DirectionalLight(0xffffff,n);light.position.set(x,y,z);scene.add(light)}
const sphere=new T.SphereGeometry(1,24,16),cyl=new T.CylinderGeometry(1,1,1,12),mat=new T.MeshPhongMaterial({shininess:38,specular:0x555555,side:T.DoubleSide});
let balls=[],sticks=[],plates=[],center=new V(),active=false,mode='atom',pair=0,scale=1,rotating=false,labels=[],w,h,px,frame,last=0;
const fallback=gl?null:canvas.getContext('2d');
function bonds(a,b,r,col){sticks.push([a,b,r,col])}
function build(){
 for(let m of [...group.children]){group.remove(m);if(m.userData.plate)m.material.dispose();m.dispose?.();if(m.geometry!==sphere&&m.geometry!==cyl)m.geometry.dispose()}
 balls=[];sticks=[];plates=[];labels=[];center.set(0,0,0);
 const visible=atoms.map(([r,b,n])=>(!pair||r===pair||r===25-pair)&&(el('hyd').checked||n[0]!=='H'));
 const baseMode=mode==='base';
 for(let [i,[r,b,n]] of atoms.entries()){
 if(!visible[i])continue;let e=n[0],isBase=!n.includes("'")&&!['P','OP1','OP2'].includes(n)&&e!=='H';
 const color=baseMode&&isBase?bases[b]:colors[e],radius=rads[e]*(baseMode?.74:1);
 balls.push([P[i],radius,color]);
 if(!pair&&((n==="O5'"&&(r===1||r===13))||(n==="O3'"&&(r===12||r===24))))labels.push([P[i],n[1]+'′']);
 }
 for(let [i,j] of edges)if(visible[i]&&visible[j]){let a=P[i],b=P[j];bonds(a,b,baseMode?.115:.135,'#bac4cc')}
 if(el('bridges').checked)for(let [i,j] of hb)if(visible[i]&&visible[j]){
 let u=i,v=j;
 if(el('hyd').checked){
  for(const [a,b] of edges)if((a===i||a===j)&&atoms[b][2][0]==='H'){
    const target=a===i?j:i;
    if(P[b].distanceTo(P[target])<P[a].distanceTo(P[target])-.45){u=b;v=target;break}
  }
 }
 let n=u===i?7:5;
 for(let k=0;k<n;k++)balls.push([P[u].clone().lerp(P[v],.18+k*.63/(n-1)),.085,'#ffcf58'])
}
 for(let r=1;r<=24;r++){
 if(pair&&r!==pair&&r!==25-pair)continue;
 const b=seq[(r-1)%12],rings=[['N1','C2','N3','C4','C5','C6']];if('AG'.includes(b))rings.push(['C4','C5','N7','C8','N9']);
 if(baseMode)for(let ring of rings)plates.push([ring.map(n=>get(r,n)),bases[b]]);
 if(pair){let v=new V();rings[0].forEach(n=>v.add(get(r,n)));labels.push([v.multiplyScalar(1/6),b])}
 }
 if(pair){let a=get(pair,"C1'"),b=get(25-pair,"C1'");center.copy(a).lerp(b,.5)}
 if(gl){
 for(let [arr,geo] of [[balls,sphere],[sticks,cyl]]){
 const m=new T.InstancedMesh(geo,mat,arr.length),tmp=new T.Object3D();
 arr.forEach((e,i)=>{if(geo===sphere){tmp.position.copy(e[0]);tmp.scale.setScalar(e[1])}else{let [a,b,r]=e;tmp.position.copy(a).lerp(b,.5);tmp.scale.set(r,a.distanceTo(b),r);tmp.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize())}
 tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);m.setColorAt(i,new T.Color(e.at(-1)))});
 group.add(m)}
 for(let [ps,col] of plates){const g=new T.BufferGeometry().setFromPoints(ps),indices=[];for(let j=2;j<ps.length;j++)indices.push(0,j-1,j);g.setIndex(indices);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));m.userData.plate=true;group.add(m)}
 }
 el('tags').replaceChildren(...labels.map(([p,t])=>{let a=document.createElement('span');a.textContent=t;if(pair)a.style.background=bases[t];return a}));
 el('legend').innerHTML=Object.entries(baseMode?bases:colors).filter(([k])=>k!=='H'||el('hyd').checked).map(([k,v])=>'<span><i style="background:'+v+'"></i>'+k+'</span>').join('');
 el('pairinfo').textContent=pair?seq[pair-1]+'–'+seq[12-pair]+'　水素結合 '+('AT'.includes(seq[pair-1])?2:3)+'本':'5′–CGCGAATTCGCG–3′';
 render()
}
function projected(p){return p.clone().sub(center).applyQuaternion(Q).multiplyScalar(px)}
function render(){
 if(!active||!w)return;
 px=(pair?Math.min(w/24,h/15):Math.min(w/29,h/50))*scale;
 if(gl){
 group.quaternion.copy(Q);group.position.copy(center).applyQuaternion(Q).negate();
 cam.left=-w/2/px;cam.right=-cam.left;cam.top=h/2/px;cam.bottom=-cam.top;cam.updateProjectionMatrix();gl.render(scene,cam)
 }else{
 const c=fallback;let queue=[];
 for(const [p,r,color] of balls){const a=projected(p);queue.push([a.z+r*px*.5,()=>{const R=r*px,g=c.createRadialGradient(a.x-R*.34,a.y+R*.4,0,a.x,a.y,R);g.addColorStop(0,'white');g.addColorStop(.38,color);g.addColorStop(1,'#252839');c.beginPath();c.arc(a.x,a.y,R,0,7);c.fillStyle=g;c.fill()}])}
 for(const [p,q,r,color] of sticks){const A=projected(p),B=projected(q);for(let k=0;k<4;k++){const a=A.clone().lerp(B,k/4),b=A.clone().lerp(B,(k+1)/4);queue.push([(a.z+b.z)/2,()=>{c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=2*r*px;c.stroke()}])}}
 for(let [ps,col] of plates){const pts=ps.map(projected);queue.push([pts.reduce((v,a)=>v+a.z,0)/pts.length,()=>{c.beginPath();pts.forEach(a=>c.lineTo(a.x,a.y));c.fillStyle=col;c.fill()}])}
 c.clearRect(-w/2,-h/2,w,h);queue.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]())
 }
 labels.forEach(([p,s],i)=>{let a=projected(p),tag=el('tags').children[i];tag.style.left=w/2+a.x+(pair?0:Math.sign(a.x)*22)+'px';tag.style.top=h/2-a.y+(pair?0:-Math.sign(a.y)*11)+'px'});
 const nm=px*10>w*.55?.2:1;el('nm').style.width=nm*10*px+'px';el('nm').textContent=nm+' nm'
}
function resize(){
 if(!active)return;w=stage.clientWidth;h=stage.clientHeight;
 const d=Math.min(2,window.devicePixelRatio||1);if(gl){gl.setPixelRatio(d);gl.setSize(w,h,false)}else{canvas.width=w*d;canvas.height=h*d;fallback.setTransform(d,0,0,-d,w*d/2,h*d/2);fallback.lineCap='round'}render()
}
function reset(){
 scale=1;el('zoom').value=1;
 if(!pair)Q.setFromAxisAngle(Y,-1.05);
 else{let a=get(pair,"C1'"),b=get(25-pair,"C1'"),u=b.clone().sub(a).normalize(),v=get(pair,'N3').clone().sub(a),n=u.clone().cross(v).normalize();v=n.clone().cross(u);Q.setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n).transpose())}
 render()
}
function rotate(dx,dy){Q.premultiply(new T.Quaternion().setFromAxisAngle(Y,dx)).premultiply(new T.Quaternion().setFromAxisAngle(X,dy)).normalize();render()}
function zoom(v){scale=Math.min(9,Math.max(1,v));el('zoom').value=scale;render()}
function tick(now){if(!rotating||!active)return;rotate(Math.min(50,now-last)*.00052,0);last=now;frame=requestAnimationFrame(tick)}
function auto(on){cancelAnimationFrame(frame);rotating=on;el('rotate').textContent=on?'回転を止める':'自動回転';if(on){last=performance.now();frame=requestAnimationFrame(tick)}}
const pts=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);auto(false);pts.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onpointermove=e=>{if(!pts.has(e.pointerId))return;const [x,y]=pts.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.entries()].find(([i])=>i!==e.pointerId)[1];zoom(scale*Math.hypot(x+dx-a,y+dy-b)/Math.max(1,Math.hypot(x-a,y-b)))}else rotate(dx*.009,dy*.009)};
canvas.onlostpointercapture=e=>pts.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.0015))};
canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();auto(false);rotate(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0,e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0)};
el('rotate').onclick=()=>auto(!rotating);
el('dnaReset').onclick=()=>{auto(false);reset()};
for(let k of ['hyd','bridges'])el(k).onchange=build;
for(let k of ['atom','base'])el(k+'Mode').onclick=()=>{mode=k;for(let n of ['atom','base'])el(n+'Mode').setAttribute('aria-pressed',k===n);build()};
for(let i=1;i<=12;i++)el('whichPair').add(new Option(i+'　'+seq[i-1]+'–'+seq[12-i],i));
el('whichPair').onchange=e=>{auto(false);pair=+e.target.value;build();reset()};
new ResizeObserver(resize).observe(stage);
return {zoom,show(on){auto(false);active=on;stage.hidden=ctl.hidden=!on;if(on){pair=0;el('whichPair').value=0;build();resize();reset()}},get scale(){return scale}}
})();
