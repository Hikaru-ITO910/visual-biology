import {software} from './cpu.js?v=2'
import {buildGenome} from './dna.js?v=3'
import * as T from './three.js'
const $=s=>document.querySelector(s),cv=$('canvas'),V=T.Vector3,pi=Math.PI
const steps=[
['全体','VIRION','T4ファージ','頭部の長さ 約115 nm','大腸菌に感染するウイルスです。青い頭部から下に伸びる尾部をたどり、基盤から広がる6本の長尾繊維を回して見てみましょう。',0,-4,324,330,'7VS5 · 9MKB · 2XGF ＋ 模式補完'],
['頭部','CAPSID','頭部のタンパク質殻','約115 × 86 nm','細長い多面体をつくる青い部分は主にgp23の六量体です。薄紫の頂点にはgp24の五量体があり、尾部とつながる頂点にはDNAが通るポータルがあります。',0,78,145,118,'7VS5 · 9MKB'],
['首部','NECK','頭部と尾部の接続','ポータルと首部','頭部の一つの頂点にあるポータルと尾部を、複数のタンパク質がつなぎます。金色の部分は首の周囲に集まるフィブリチンの一部です。',0,20,52,50,'9MKB'],
['尾部','TAIL','尾鞘と尾管','伸長した尾鞘 約93 nm','青緑の尾鞘は、6分子ずつの輪が少しずつ回転しながら23段重なっています。尾鞘を外すと、その内側にある細い尾管を観察できます。',0,-37,128,76,'9MKB'],
['基盤','BASEPLATE','基盤と短尾繊維','六角形の基盤','尾部の末端を下からのぞくと、中心を囲む6つの区画が見えます。サーモン色の短尾繊維は基盤の周囲に折り畳まれています。',0,-94,74,80,'9MKB'],
['長尾繊維','LONG TAIL FIBRE','長尾繊維の先端','全長 約140 nm ／ 先端 約20 nm','金色の針の部分がgp37の先端です。細い軸の末端が少し膨らんでいます。そこにつながる柄の形と折れ角は論文に基づく模式表現です。',0,0,37,39,'2XGF ＋ 模式補完']]
let idx=0,zoom=1,px=0,py=0,auto=false,last=0,ready=false,ren,scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,1500),root=new T.Group(),world=new T.Group(),fibers=new T.Group(),items=[],tip=new V(),span,frame
scene.add(root);root.add(world);world.add(fibers);cam.position.z=600
const buttons=steps.map((d,i)=>{let b=document.createElement('button');b.textContent=d[0];b.onclick=()=>focus(i);$('nav').append(b);return b})
const genomeInfo=[
 ['DNA PACKING','頭部に収まる二本鎖DNA','1分子で約17万塩基対','ピンクのひも全体が、ひと続きの二本鎖DNAです。殻の内側に沿って、密に巻かれています。'],
 ['SECTION','殻の内側と中心部','外側の約4層は規則的な配置','DNAの手前側も隠しました。外側は層状に、中心部はより不規則に折り畳まれると考えられています。中心部にあるタンパク質は省略しています。'],
]
let dna,mode=0,back=0
const parts=[...document.querySelectorAll('#dnaModes button')]
const isDNA=()=>$('#cut').checked&&idx===1
function explain(){
 const d=steps[idx],family=isDNA(),[en,title,dim,desc]=family?genomeInfo[mode]:[d[1],d[2],d[3],d[4]]
 const source=family?'配置の推定モデル · Wu ほか（2020）':'PDB　'+d[9]
 for(let [k,s] of Object.entries({part:en,tag:en,title,dim,text:desc,source}))$('#'+k).textContent=s
 $('#dnaModes').hidden=!family;$('.hud').hidden=family;$('#scene').classList.toggle('active',family)
 parts.forEach((b,j)=>b.setAttribute('aria-pressed',mode===j))
}
function focus(i,view=0){
 idx=i;mode=view
 if(i>1)$("#cut").checked=false
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 explain()
 if(i===5)$('#fib').checked=true
 world.position.copy(i===5?tip:new V(steps[i][5],steps[i][6],0)).multiplyScalar(-1)
 root.rotation.set(i===4?-1.19:i===0?.155:isDNA()?(mode===1?.2:.15):.09,i===5?-.222:i===0?.035:isDNA()?0:.48,0,'XYZ')
 zoom=1;px=py=0;draw()
}
parts.forEach((b,j)=>b.onclick=()=>{play(false);focus(1,j)})
function draw(){if(!ready)return
const w=cv.clientWidth,h=cv.clientHeight,aspect=w/h;if(!w||!h)return
const cut=$('#cut').checked
span=(isDNA()?Math.max(150+17*(h<550),114/aspect):Math.max(steps[idx][7],steps[idx][8]/aspect))/zoom
let k=span/h
Object.assign(cam,{left:-span*aspect/2-px,right:span*aspect/2-px,top:span/2+py,bottom:-span/2+py});cam.updateProjectionMatrix()
fibers.visible=$('#fib').checked;items[2].visible=!$('#tube').checked;
dna.packed.visible=cut;
for(const m of dna.packed.children)m.material.clippingPlanes=mode===1?[plane]:null
plane.constant=new V(0,78.4,0).add(world.position).applyQuaternion(root.quaternion).z;items[0].material.clippingPlanes=$('#cut').checked?[plane]:null
let nm=[100,50,20,10,5,2,1,.5,.2,.1].find(n=>n/k<Math.min(100,w*.235))||.1
$('#nm').textContent=nm+' nm';$('#ruler').style.width=nm/k+'px';ren.render(scene,cam)}
const plane=new T.Plane(new V(0,0,-1),0)
function resize(){if(ready){ren.setSize(cv.clientWidth,cv.clientHeight,false);draw()}}
function mesh(g){return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide}))}
function rod(a,b,r,s,color){let d=b.clone().sub(a),m=new T.Mesh(new T.CylinderGeometry(s,r,d.length()+.09,12),new T.MeshStandardMaterial({color}));m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());m.position.lerpVectors(a,b,.5);fibers.add(m)}
function addFibers(){
for(let j=0;j<6;j++){
let t=-.22247+j*pi/3,dir=a=>new V(Math.cos(t)*Math.cos(a),-Math.sin(a),Math.sin(t)*Math.cos(a)),a=.085+.065*Math.sin(4*j),b=a+.35+.034*Math.cos(3*j),A=dir(0).multiplyScalar(16.3);A.y=-85.8
let B=A.clone().addScaledVector(dir(a),70),C=B.clone().addScaledVector(dir(b),50)
for(let [u,v,N] of [[A,B,20],[B,C,15]])for(let k=0;k<N;k++){let p=u.clone().lerp(v,k/N),q=u.clone().lerp(v,(k+1)/N),r=k===0?2.2:1.18+.24*Math.sin(k*2);rod(p,q,r,1.04,k%4===0?0xe0a66d:0xf7c58a)}
let m=items[5].clone();m.position.copy(C);m.quaternion.setFromUnitVectors(new V(1,0,0),dir(b));fibers.add(m);if(!j)tip.copy(C).addScaledVector(dir(b),9)
}}
async function load(){
let [res,genome]=await Promise.all([fetch('surface.dat'),fetch('dna.bin')]);if(!res.ok||!genome.ok)throw Error('data')
let buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),off=0
function take(C,n){let b=new C(buf.slice(off,off+n*C.BYTES_PER_ELEMENT));off+=b.byteLength;return b}
for(let k=0;k<6;k++){let [i,n,l]=take(Uint32Array,3),p=take(Int16Array,n*3),col=take(Uint8Array,n*3),f=take(Int32Array,l)
let xyz=new Float32Array(n*3),rgb=new Float32Array(n*3)
for(let a=0;a<p.length;a++){if(a>=3)p[a]+=p[a-3];xyz[a]=p[a]/160;rgb[a]=(col[a]/255)**2.2}
for(let a=1;a<l;a++)f[a]+=f[a-1]
let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(new T.BufferAttribute(new Uint32Array(f.buffer),1));g.computeVertexNormals()
items[i]=mesh(g);if(i<5)world.add(items[i])}
addFibers()
dna=buildGenome(await genome.arrayBuffer(),world)
try{ren=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true})}catch{ren=software(cv,world,items)};ren.setPixelRatio(Math.min(devicePixelRatio,1.7));ren.localClippingEnabled=true
scene.add(new T.HemisphereLight(0xe9faff,0x8795bd,1.3))
for(let [x,y,z,c,s] of [[-4,6,4,0xfff8ea,2.45],[3,1,-2,0x83d9ff,2.9],[2,-3,3,0xd8eeff,.7]]){let l=new T.DirectionalLight(c,s);l.position.set(x,y,z);scene.add(l)}
focus(idx,mode);ready=true;resize();$('#loading').remove();$('#still').remove();new ResizeObserver(resize).observe(cv)}
function scale(r){zoom=Math.min(10,Math.max(.38,zoom*r));draw()}
function spin(t){if(!auto)return;root.rotation.y+=Math.min(t-last,70)*.00045;last=t;draw();frame=requestAnimationFrame(spin)}
function play(on){cancelAnimationFrame(frame);auto=on;$('#play').textContent=on?'停止':'自動回転';$('#play').setAttribute('aria-pressed',on);if(on){last=performance.now();spin(last)}}
$('#play').onclick=()=>play(!auto);$('#reset').onclick=()=>{play(false);document.querySelectorAll('input').forEach(e=>e.checked=e.id==='fib');focus(0)}
$('#less').onclick=()=>scale(.8);$('#more').onclick=()=>scale(1.25)
document.querySelectorAll('input').forEach(e=>e.onchange=()=>{if(idx===5&&!$('#fib').checked)focus(0);draw()})
$('#cut').onchange=()=>{
 play(false)
 if($('#cut').checked){back=idx;focus(1)}
 else focus(idx===0?0:back)
}
cv.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))};const ptr=new Map()
cv.onpointerdown=e=>{play(false);cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY])}
cv.onpointermove=e=>{if(!ptr.has(e.pointerId)||!ready)return;let [x,y]=ptr.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y
ptr.set(e.pointerId,[e.clientX,e.clientY])
if(ptr.size===2||e.shiftKey){let k=span/cv.clientHeight/ptr.size;px+=dx*k;py+=dy*k;if(ptr.size===2){let [a,b]=[...ptr].find(([i])=>i!==e.pointerId)[1];scale(Math.hypot(e.clientX-a,e.clientY-b)/Math.max(1,Math.hypot(x-a,y-b)))}}
else{root.rotation.y+=dx*.009;root.rotation.x+=dy*.009}draw()}
cv.onlostpointercapture=cv.onpointerup=cv.onpointercancel=e=>ptr.delete(e.pointerId)
cv.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();root.rotation.y+=e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0;root.rotation.x+=e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0;draw()}}
focus(0);load().catch(e=>{console.error(e);window.failed()})
