// Educational morph. The native endpoint is the C-alpha trace in PDB 1UBQ.
const plus=(a,b)=>a.map((x,i)=>x+b[i]),minus=(a,b)=>a.map((x,i)=>x-b[i]),times=(a,b)=>a.map(x=>x*b);
const norm=a=>Math.hypot(...a),unit=a=>times(a,1/(norm(a)||1));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const lerp=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
function rot([x,y,z],ax,ay,az=0){
 const sx=Math.sin(ax),cx=Math.cos(ax),sy=Math.sin(ay),cy=Math.cos(ay),sz=Math.sin(az),cz=Math.cos(az);
 const q=cy*x+sy*z,r=cy*z-sy*x,j=cx*y-sx*r;
 return [cz*q-sz*j,sz*q+cz*j,y*sx+r*cx];
}
const screen=v=>[v[0],-v[1],v[2]]; // Y is positive upward in the 3D structure.
const native=protein.xyz.map(p=>rot(minus(p,[30,29,15]),.34,-1.36,.05));
const lengths=native.slice(1).map((p,i)=>norm(minus(p,native[i])));
const isSheet=i=>protein.sheet.find(([start,end])=>i>=start-1&&i<=end-1);
const isAlpha=i=>i>=22&&i<=33;
function shapeAt(f){
 if(f===1)return native;
 let a=[[0,0,0]];
 for(let i=1;i<76;i++){
  const j=i/75;
  const open=unit([1,-.61*Math.cos(3.2*Math.PI*j+.36),.3*Math.cos(7.5*Math.PI*j)]);
  const final=unit(minus(native[i],native[i-1]));
  // Adjacent backbone points retain their observed separation throughout the transition.
  const local=smooth((isAlpha(i)||isSheet(i))?.01:.21,(isAlpha(i)||isSheet(i))?.75:1,f);
  const twist=times([.16*Math.cos(5*j),Math.sin(13*j),Math.sin(19*j)],.42*Math.sin(Math.PI*local));
  a.push(plus(a[i-1],times(unit(plus(lerp(open,final,local),twist)),lengths[i-1])));
 }
 return a;
}
function getp(a,i){return a[clamp(i,0,a.length-1)]}
function hermite(a,index){
 const i=Math.floor(index),t=index-i;
 const A=getp(a,i-1),B=getp(a,i),C=getp(a,i+1),D=getp(a,i+2);
 return B.map((b,j)=>b+.5*t*(C[j]-A[j]+t*(2*A[j]-5*b+4*C[j]-D[j]+t*(3*b-A[j]-3*C[j]+D[j]))));
}
let turnY=0,turnX=0;
function drawFold(canvas,t,beads,labels){
 const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const f=smooth(51,58.3,t),strength=smooth(.06,.97,f),s=shapeAt(f),small=w<650;
 const xAngle=turnX+.12*Math.sin(.76*(t-57))*f;
 const yAngle=turnY+(t-58)*.24*f;
 let pts=s.map(x=>screen(rot(x,xAngle,yAngle)));
 const bounds=a=>[0,1,2].map(i=>{let z=a.map(p=>p[i]);return [Math.min(...z),Math.max(...z)]});
 const bb=bounds(pts),center=bb.map(([a,b])=>(a+b)/2);
 const scl=Math.min(w*.855/(bb[0][1]-bb[0][0]+3.8),h*.93/(bb[1][1]-bb[1][0]+4));
 pts=pts.map(p=>plus(times(minus(p,center),scl),[w/2,h/2,0]));
 const queue=[];
 const rgb=(c,x=1)=>'rgb('+c.map(v=>Math.round(clamp(v*x,0,255))).join(',')+')';
 const hue=i=>isAlpha(i)?[255,122,148]:isSheet(i)?[81,222,218]:[166,185,225];
 function segment(p,q,r,col){
  const z=(p[2]+q[2])/2;
  queue.push([z,()=>{
   let [x,y]=p,[u,v]=q;
   const l=Math.hypot(u-x,v-y)||1,dx=-(v-y)*r/l,dy=(u-x)*r/l;
   const g=ctx.createLinearGradient(x-dx,y-dy,x+dx,y+dy);
   const depth=1+.22*z/(scl*19);
   [0,.28,.48,.85,1].forEach((m,j)=>g.addColorStop(m,rgb(col,[.45,1,1.17,.72,.39][j]*depth)));
   ctx.strokeStyle=g;ctx.lineCap='round';ctx.lineWidth=2*r;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }]);
 }
 function ball(p,r,col){
   queue.push([p[2]+.18,()=>{
    let [x,y,z]=p;const g=ctx.createRadialGradient(x-r*.37,y-r*.43,r*.07,x,y,r);
    const v=1+z/(scl*95);
    g.addColorStop(0,rgb(col.map(a=>a*.5+128),v));g.addColorStop(.37,rgb(col,v));g.addColorStop(1,rgb(col,v*.46));
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   }])
 }
 const trace=pts.map((p,i)=>!beads&&isSheet(i)?lerp(p,lerp(getp(pts,i-1),getp(pts,i+1),.5),strength*.48):p);
 if(beads||f<.04){
  for(let i=0;i<76;i++){
   const r=Math.max(2.35,scl*1.59);
   if(i)segment(pts[i-1],pts[i],r*.36,[163,173,211]);
   ball(pts[i],r,hue(i));
  }
 }else{
  let prev=null,wide=null,pr=null,pl=null;
  const n=8;
  for(let k=0;k<=75*n;k++){
   const u=k/n,i=Math.round(u),p=hermite(trace,u);
   const e=unit(minus(hermite(trace,u+.07),hermite(trace,u-.07)));
   const sheet=isSheet(i),alpha=isAlpha(i),ribbon=sheet||alpha;
   let v0=wide||[0,1,0];
   if(alpha){v0=minus(hermite(trace,u+1.8),hermite(trace,u-1.8))}
   else if(sheet){
    const nativeE=unit(minus(getp(native,i+1),getp(native,i-1)));
    let v=cross(nativeE,[0,0,1]);if(norm(v)<.15)v=cross(nativeE,[1,0,0]);
    const nearby=protein.sheet.filter(a=>a!==sheet).flatMap(([a,b])=>native.slice(a-1,b-1));
    let best=8;
    for(let q of nearby){const dd=minus(q,native[i]),dist=norm(dd);if(dist<best&&Math.abs(dot(unit(dd),nativeE))<.56){best=dist;v=dd}}
    v0=screen(rot(v,xAngle,yAngle));
   }
   let v=unit(minus(v0,times(e,dot(e,v0))));
   if(norm(v)<.1)v=unit(cross(e,[1,.2,.1]));
   if(wide&&dot(wide,v)<0)v=times(v,-1);
   wide=wide?unit(lerp(wide,v,.28)):v;
   let width=1.39;
   if(sheet){const length=sheet[1]-.5-u;width=length<1.38?2.4*length/1.38:1.55}
   let half=scl*mix(.74,Math.max(.15,width),strength);
   let l=minus(p,times(wide,half)),r=plus(p,times(wide,half));
   if(prev){
    if(!ribbon||strength<.1)segment(prev,p,Math.max(1.5,scl*mix(1.12,.54,strength)),hue(i));
    else {
     const normal=unit(cross(e,wide)),light=.50+.59*Math.abs(dot(normal,[-.29,-.49,.82]))+.17*p[2]/(scl*16);
     const poly=[pl,pr,r,l];
     queue.push([(p[2]+prev[2])/2,()=>{
       const g=ctx.createLinearGradient(l[0],l[1],r[0],r[1]);
       const col=hue(i);
       g.addColorStop(0,rgb(col,light*1.23));g.addColorStop(.18,rgb(col,light*1.06));g.addColorStop(.87,rgb(col,light*.95));g.addColorStop(1,rgb(col,light*.61));
       ctx.lineJoin='round';ctx.strokeStyle=g;ctx.fillStyle=g;ctx.lineWidth=1.2;
       ctx.beginPath();ctx.moveTo(poly[0][0],poly[0][1]);for(const q of poly.slice(1))ctx.lineTo(q[0],q[1]);ctx.closePath();ctx.fill();ctx.stroke();
     }]);
    }
   }
   prev=p;pl=l;pr=r;
  }
 }
 queue.sort((a,b)=>a[0]-b[0]).forEach(item=>item[1]());
 if(labels){
  ctx.textAlign='center';ctx.font='600 '+(small?14:16)+'px system-ui';
  for(const [i,name,col] of [[0,'N末端',mint],[75,'C末端',lilac]]){
   const [x,y]=pts[i],xx=clamp(x+(x<w/2?-1:1)*(small?43:68),33,w-33),yy=clamp(y+(y<h/2?-33:33),20,h-14);
   ctx.strokeStyle=col;ctx.lineWidth=1.3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy+(yy>y?-18:8));ctx.stroke();
   ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,3,0,2*Math.PI);ctx.fill();
   ctx.lineWidth=5;ctx.strokeStyle='#f5f8f3';ctx.strokeText(name,xx,yy);ctx.fillText(name,xx,yy);
  }
 }
}
