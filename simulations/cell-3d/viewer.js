import {buildAnimal} from './models/animal.js';
import {buildPlant} from './models/plant.js';
import {buildBacteria} from './models/bacteria.js';
import {partId} from './geometry.js';
import {SoftwareRenderer} from './software.js';

const $=id=>document.getElementById(id), names={animal:'動物細胞',plant:'植物細胞',bacteria:'細菌細胞'},factories={animal:buildAnimal,plant:buildPlant,bacteria:buildBacteria};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function init(){
 const T=window.THREE;if(!T){$('loading').textContent='模型を読み込めませんでした。ページを再読み込みしてください。';return;}
 let canvas=$('scene'),renderer,software=false;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});renderer.setClearColor(0xffffff,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.localClippingEnabled=true;}
 catch(error){const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;renderer=new SoftwareRenderer(T,canvas);software=true;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));$('stage').dataset.engine=software?'software':'webgl';
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,6,-6,.1,100),turntable=new T.Group();scene.add(turntable);camera.position.set(0,0,24);camera.lookAt(0,0,0);
 scene.add(new T.HemisphereLight(0xffffff,0x60735f,1.4));const key=new T.DirectionalLight(0xfff8ed,2.0);key.position.set(-6,9,12);scene.add(key);const fill=new T.DirectionalLight(0xdbeeff,.9);fill.position.set(7,2,-5);scene.add(fill);
 const ray=new T.Raycaster(),pointer=new T.Vector2(),clipPlane=new T.Plane(new T.Vector3(0,0,-1),.25);
 let type='animal',model=null,meshes=[],selected=null,isolated=false,mode='cut',labels=true,zoom=1,width=800,height=520,span=12,pending=0,dead=false;
 let center=new T.Vector3(),focusCenter=new T.Vector3(),pan=new T.Vector3(),focusBounds=new T.Box3(),baseFit={span:12},pointers=new Map(),gesture=null,moved=false;
 const modes={cut:'内部を見る',outer:'外形を見る',clear:'透かして見る'};
 const defaultQ=()=>new T.Quaternion().setFromEuler(new T.Euler(-.14,.24,-.025));
 const requestRender=()=>{if(!pending&&!dead)pending=requestAnimationFrame(()=>{pending=0;render();});};
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function dispose(){if(!model)return;const geos=new Set(),mats=new Set();model.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());turntable.remove(model.group);}
 function loadCell(key,writeHash=false){
  if(!factories[key])key='animal';if(writeHash&&location.hash!=='#'+key){location.hash=key;return;}
  type=key;selected=null;isolated=false;mode='cut';zoom=1;pan.set(0,0,0);pointers.clear();dispose();
  model=factories[type](T);turntable.add(model.group);turntable.quaternion.identity();turntable.position.set(0,0,0);model.group.position.set(0,0,0);scene.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(model.group);box.getCenter(center);const size=box.getSize(new T.Vector3());baseFit={span:Math.max(size.y*1.25,size.x/(width/height)*1.16,size.z*1.6)};focusCenter.copy(center);focusBounds.copy(box);span=baseFit.span;
  meshes=[];model.group.traverse(o=>{if(!o.isMesh)return;const originals=Array.isArray(o.material)?o.material:[o.material];o.material=originals.map(m=>m.clone());if(!Array.isArray(originals)||o.material.length===1)o.material=o.material[0];const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{m.userData.base={opacity:m.opacity,transparent:m.transparent,color:m.color.clone(),emissive:m.emissive?.clone()||new T.Color(0),depthWrite:m.depthWrite};});meshes.push(o);});
  turntable.quaternion.copy(defaultQ());$('cellName').textContent=names[type];document.title=names[type]+'｜見える3D細胞｜見える生物学';canvas.setAttribute('aria-label',names[type]+'の3D模型。ドラッグまたは矢印キーで回転できます。');
  $('stage').dataset.cell=type;$('stage').dataset.triangles=String(meshes.reduce((n,o)=>n+((o.geometry.index?.count||o.geometry.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1),0));
  for(const button of document.querySelectorAll('[data-cell]')){if(button.tagName!=='BUTTON')continue;const active=button.dataset.cell===type;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;}$('explorer').setAttribute('aria-labelledby','tab-'+type);
  $('parts').innerHTML=model.parts.map((p,i)=>'<button class="part-button" data-part="'+escape(p.id)+'" aria-pressed="false" style="--part-color:'+escape(p.color)+'"><span class="part-number">'+(i+1)+'</span><span>'+escape(p.name)+'</span><i class="part-swatch" aria-hidden="true"></i></button>').join('');
  $('labels').innerHTML=model.parts.map((p,i)=>'<button type="button" class="model-label" data-label="'+escape(p.id)+'" aria-label="模型の '+(i+1)+' '+escape(p.name)+'" aria-pressed="false">'+(i+1)+'</button>').join('');
  $('atlasTop').href=$('atlasBottom').href='../cell.html#'+type;$('loading').hidden=true;updateUI();applyMaterials();requestRender();
 }
 function updateUI(){
  const p=model.parts.find(p=>p.id===selected);$('partName').textContent=p?.name||'奥行きを確かめよう';$('partDescription').textContent=p?.description||'指で回すと、手前と奥の位置関係が変わります。気になる構造を選んでみましょう。';
  $('isolate').disabled=!p;$('isolate').setAttribute('aria-pressed',String(isolated));$('isolate').textContent=isolated?'細胞全体を見る':'この部位だけを見る';$('clearSelection').hidden=!p;$('detailLink').hidden=!p;
  if(p)$('detailLink').href='../cell.html#'+type+'/'+(p.detailKey||p.id);
  for(const b of $('parts').querySelectorAll('[data-part]'))b.setAttribute('aria-pressed',String(b.dataset.part===selected));
  for(const b of document.querySelectorAll('button[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  $('labelsToggle').setAttribute('aria-pressed',String(labels));$('stageBadge').textContent=isolated?p.name+'を観察':modes[mode];$('stage').dataset.mode=mode;$('stage').dataset.selected=selected||'';$('stage').dataset.isolated=String(isolated);
  $('modelNote').textContent=isolated?'選んだ部位を取り出して表示しています。回して、形を観察しましょう。':(mode==='cut'?'観察のため、膜の手前側を開いています。':mode==='clear'?'外側の膜を透かし、内部との位置関係を示しています。':'細胞を包む外形を示しています。')+' '+(model.note||'');
 }
 function applyMaterials(){
  for(const mesh of meshes){const id=partId(mesh);mesh.visible=!isolated||id===selected;const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   for(const m of mats){const base=m.userData.base;m.color.copy(base.color);m.emissive?.copy(base.emissive);m.opacity=base.opacity;m.transparent=base.transparent;m.depthWrite=base.depthWrite;
    if(mesh.userData.envelope){m.opacity=mode==='clear'?.12:1;m.transparent=m.opacity<1;m.depthWrite=m.opacity>.3;}
    if(selected&&id===selected)m.emissive?.setHex(0x183b19);else if(selected&&!isolated&&!mesh.userData.envelope){m.color.multiplyScalar(.78);}
    const wasClipped=m.clippingPlanes?.length||0;m.clippingPlanes=mesh.userData.shellCut&&mode==='cut'&&(!isolated||selected==='nuc')?[clipPlane]:[];if(wasClipped!==m.clippingPlanes.length)m.needsUpdate=true;
   }
  }
 }
 function localBounds(id=null){
  const box=new T.Box3();scene.updateMatrixWorld(true);
  for(const mesh of meshes){if(id&&partId(mesh)!==id)continue;let shape;
   if(mesh.isInstancedMesh){mesh.computeBoundingBox();shape=mesh.boundingBox.clone();}else{mesh.geometry.computeBoundingBox();shape=mesh.geometry.boundingBox.clone();}
   const transform=new T.Matrix4();for(let o=mesh;o&&o!==model.group;o=o.parent)transform.premultiply(o.matrix);box.union(shape.applyMatrix4(transform));
  }return box;
 }
 function fit(reset=true){
  const box=localBounds(isolated?selected:null);if(box.isEmpty())return;focusBounds.copy(box);box.getCenter(focusCenter);const size=box.getSize(new T.Vector3());span=Math.max(size.y*1.2,size.x/(width/height)*1.16,size.z*1.5,.8);
  if(reset){zoom=1;pan.set(0,0,0);}requestRender();
 }
 function select(id){if(!model.parts.some(p=>p.id===id))return;selected=selected===id&&!isolated?null:id;if(isolated&&!selected)isolated=false;updateUI();applyMaterials();if(isolated)fit();requestRender();}
 function render(){
  if(!model||!width||!height)return;model.group.position.copy(focusCenter).multiplyScalar(-1);turntable.position.copy(pan);turntable.updateMatrixWorld(true);
  const modelMatrix=model.group.matrixWorld;clipPlane.set(new T.Vector3(0,0,-1),.25).applyMatrix4(modelMatrix);
  let needed=span;for(const x of [focusBounds.min.x,focusBounds.max.x])for(const y of [focusBounds.min.y,focusBounds.max.y])for(const z of [focusBounds.min.z,focusBounds.max.z]){const p=new T.Vector3(x,y,z).sub(focusCenter).applyQuaternion(turntable.quaternion);needed=Math.max(needed,Math.abs(p.x)*2.15/(width/height),Math.abs(p.y)*2.15);}const half=needed/zoom/2;camera.left=-half*width/height;camera.right=half*width/height;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  renderer.render(scene,camera);$('stage').dataset.orientation=turntable.quaternion.toArray().map(n=>n.toFixed(3)).join(',');$('stage').dataset.zoom=zoom.toFixed(2);
  for(const p of model.parts){const label=$('labels').querySelector('[data-label="'+p.id+'"]');const allowed=labels&&(!isolated||p.id===selected)&&(mode!=='outer'||isolated||['mem','wall','pg','pili','flag'].includes(p.id));label.hidden=!allowed;if(!allowed)continue;const v=new T.Vector3(...p.anchor);model.group.localToWorld(v);v.project(camera);label.style.left=(v.x*.5+.5)*width+'px';label.style.top=(-v.y*.5+.5)*height+'px';label.hidden=v.z<-1||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;label.classList.toggle('selected',p.id===selected);label.setAttribute('aria-pressed',String(p.id===selected));}
 }
 function resize(){const rect=$('stage').getBoundingClientRect();width=rect.width;height=rect.height;renderer.setSize(width,height,false);if(model)fit(false);requestRender();}
 function rotate(dx,dy){const qx=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),dx*.008),qy=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),dy*.008);turntable.quaternion.premultiply(qx).premultiply(qy).normalize();requestRender();}
 function pick(x,y){const r=canvas.getBoundingClientRect();pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const intersections=ray.intersectObjects(meshes.filter(m=>m.visible&&!m.userData.skipPick&&(partId(m)!=='cyto'||isolated)&&(!m.userData.envelope||mode==='outer'||isolated)),false);const hit=intersections.find(h=>partId(h.object)&&(!(h.object.userData.shellCut&&mode==='cut'&&(!isolated||selected==='nuc'))||clipPlane.distanceToPoint(h.point)>=-.001));if(hit)select(partId(hit.object));}
 canvas.addEventListener('pointerdown',e=>{if(e.button>0)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};moved=false;canvas.classList.add('dragging');});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),all=[...pointers.values()];pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)>5)moved=true;
  if(pointers.size===1)rotate(e.clientX-old.x,e.clientY-old.y);else{moved=true;const next=[...pointers.values()],a=Math.hypot(all[0].x-all[1].x,all[0].y-all[1].y),b=Math.hypot(next[0].x-next[1].x,next[0].y-next[1].y);if(a>1)zoom=clamp(zoom*b/a,.6,4.5);pan.x+=(e.clientX-old.x)*span/height/zoom*.5;pan.y-=(e.clientY-old.y)*span/height/zoom*.5;requestRender();}
 });
 const end=e=>{if(!pointers.has(e.pointerId))return;const click=!moved&&pointers.size===1;pointers.delete(e.pointerId);if(!pointers.size){canvas.classList.remove('dragging');gesture=null;}if(click&&e.type==='pointerup')pick(e.clientX,e.clientY);};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.6,4.5);requestRender();},{passive:false});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();rotate(e.key==='ArrowLeft'?-14:e.key==='ArrowRight'?14:0,e.key==='ArrowUp'?-14:e.key==='ArrowDown'?14:0);}if(e.key==='+'||e.key==='=')$('zoomIn').click();if(e.key==='-')$('zoomOut').click();if(e.key.toLowerCase()==='r')$('resetView').click();});
 for(const b of document.querySelectorAll('button[data-cell]')){b.addEventListener('click',()=>loadCell(b.dataset.cell,true));b.addEventListener('keydown',e=>{const tabs=[...document.querySelectorAll('button[data-cell]')],i=tabs.indexOf(b);if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;tabs[j].focus();loadCell(tabs[j].dataset.cell,true);}});}
 $('parts').addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(b)select(b.dataset.part);});
 $('labels').addEventListener('click',e=>{const b=e.target.closest('[data-label]');if(b)select(b.dataset.label);});
 for(const b of document.querySelectorAll('button[data-mode]'))b.addEventListener('click',()=>{mode=b.dataset.mode;if(isolated){isolated=false;fit();}updateUI();applyMaterials();requestRender();});
 for(const b of document.querySelectorAll('button[data-view]'))b.addEventListener('click',()=>{const angles={front:[0,0,0],side:[0,-Math.PI/2,0],back:[0,Math.PI,0],top:[Math.PI/2,0,0]}[b.dataset.view];turntable.quaternion.setFromEuler(new T.Euler(...angles));requestRender();});
 $('labelsToggle').addEventListener('click',()=>{labels=!labels;updateUI();requestRender();});$('zoomIn').addEventListener('click',()=>{zoom=clamp(zoom*1.2,.6,4.5);requestRender();});$('zoomOut').addEventListener('click',()=>{zoom=clamp(zoom/1.2,.6,4.5);requestRender();});
 $('resetView').addEventListener('click',()=>{turntable.quaternion.copy(defaultQ());fit();requestRender();});$('isolate').addEventListener('click',()=>{if(!selected)return;isolated=!isolated;applyMaterials();updateUI();fit();});$('clearSelection').addEventListener('click',()=>{selected=null;isolated=false;applyMaterials();updateUI();fit();});
 const expanded=()=>{$('explorer').classList.toggle('expanded');$('fullscreen').textContent=$('explorer').classList.contains('expanded')?'戻す':'全画面';$('explorer').scrollIntoView({block:'start'});resize();};
 $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('explorer').requestFullscreen)await $('explorer').requestFullscreen();else expanded();}catch{expanded();}requestRender();});
 new ResizeObserver(resize).observe($('stage'));document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'戻す':'全画面';resize();});
 window.addEventListener('hashchange',()=>loadCell(location.hash.slice(1)));window.addEventListener('pagehide',()=>{dead=true;if(pending)cancelAnimationFrame(pending);pending=0;});window.addEventListener('pageshow',()=>{dead=false;requestRender();});
 resize();loadCell(location.hash.slice(1)||'animal');
}
if(window.THREE)init();else window.addEventListener('load',init,{once:true});
