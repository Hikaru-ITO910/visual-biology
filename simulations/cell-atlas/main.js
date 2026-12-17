import {cells,organs,plates} from './data.js?v=approved1'
import {drawing,point} from './art.js?v=rib3'
import {observation,position} from './approved.js?v=atlas16'
import {illustration,illustrations} from './cell-illustrations.js?v=approved1'
const icons={
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2M12 17h.01"/>',
 book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14"/>',
 click:'<path d="m8 8 12 5-5 2 4 4-2 2-4-4-2 5zM4 4l1.8 1.8M10 2v2M2 10h2M14 6l2-2M4 16l2-2"/>',
 scope:'<path d="M5 21h15M9 18h5a7 7 0 0 0 1-14M4 14h9M11 18a4 4 0 0 0-4 3"/><path d="m6 10 3-8 5 2-3 8zM8 11l-.9 2"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 shrink:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 reset:'<path d="M3 8V4a1 1 0 0 1 1-1h4m8 0h4a1 1 0 0 1 1 1v4m0 8v4a1 1 0 0 1-1 1h-4m-8 0H4a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="4"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.2"/>',
 animal:'<path d="M3 10Q4 4 11 3c6-1 11 4 10 10s-6 9-12 8q-8-2-6-11Z"/><circle cx="10" cy="11" r="3.6"/><path d="M16 8h.1m-1 8q2 0 2-3M9 17h.1"/>',
 bacteria:'<rect x="2" y="7" width="16" height="10" rx="5" transform="rotate(-30 10 12)"/><path d="M16 8c4-2 0-6 6-5M7 13l2-1 1 1 3-3"/>',
 para:'<ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(35 12 12)"/><circle cx="10" cy="10" r="2"/><path d="M15 12l2 3m-3-1 4-1"/>',
 phage:'<path d="M6 4l6-3 6 3v6l-6 3-6-3zM12 13v6m-2-4h4m-4 2h4m-2 2-6 2v2m6-4 6 2v2m-6-4v4"/>',
 plant:'<path d="M3 7 8 3h10l3 4v10l-5 4H6l-3-4Z"/><path d="M6 9q1-4 5-3h5l2 3v6l-3 3H9q-4-1-3-6Z"/><circle cx="10" cy="10" r="2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/>',
 down:'<path d="m6 9 6 6 6-6"/>',search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/>'
}
const icon=id=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>'
const $=id=>document.getElementById(id)
const all=(q,p=document)=>Array.from(p.querySelectorAll(q))
const small=matchMedia('(max-width:780px)')
all('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
all('[data-pop]').forEach(b=>b.onclick=()=>$(b.dataset.pop).showModal())
all('dialog').forEach(d=>d.onclick=e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
let type,id,pins,current,zoom=1,dx=0,dy=0,labels=true,drag=null,suppressClick=false,focus='',scale0=1
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n))
const zoomSteps=[.75,1,1.25,1.5,1.75,2,2.5,3]
const canvas=$('canvas'),body=document.body
function reset(){zoom=1;dx=dy=0;layout()}
function route(target,restore=false){
 if(body.classList.contains('enlarged'))exitFull()
 history.pushState({returnView:restore},'', '#'+target)
 build()
}
function goBack(){
 if(history.state?.returnView)history.back()
 else route(type)
}
function choose(key){
 if(id){
  if(!pins.some(p=>p.key===key))return
  current=key
  history.replaceState(history.state,'','#'+type+'/'+id+'/'+key)
  explain()
  layout()
  if(small.matches){
   const r=$('reading').getBoundingClientRect()
   if(r.bottom>window.innerHeight-2)$('reading').scrollIntoView({block:'end',behavior:'instant'})
  }
 }else if((plates[type]||cells[type]).pins.some(p=>p[0]===key)){
  const el=organs[key]
  history.replaceState({...history.state,zoom,dx,dy,labels,focusKey:key,offset:scrollY},'')
  route(type+'/'+(el.target?el.target+'/'+el.part:key),true)
 }
}
function build(back=false){
 let [a,b,c]=location.hash.slice(1).split('/')
 const page=document.body.dataset.plate
 const destinations={para:'protist-observe.html',phage:'viruses.html'}
 if(Object.hasOwn(destinations,a)&&a!==page){
  location.replace(destinations[a]+location.hash)
  return
 }
 if(page&&a!==page){
  a=page;b=c=undefined
 }
 const title=a==='para'?'見える原生生物':'見えるウイルス'
 // Keep bookmarks for additional species and specialist views.
 if(['arch','yeast'].includes(a) ||
    (a==='plant' && b==='pd')){
  location.replace('cell-lab.html'+location.hash)
  return
 }
 const isPlate=Object.hasOwn(plates,a)
 const catalog=isPlate?{[a]:plates[a]}:cells
 type=Object.hasOwn(catalog,a)?a:'animal'
 body.classList.toggle('plate',isPlate)
 $('scaleLink').hidden=!isPlate
 $('scaleLink').href='cell-size.html?v=rib3#'+type
 $('other').hidden=isPlate
 if(['compare','photos','size','quiz'].includes(b)){history.replaceState(null,'','#'+type);b=null}
 if(type==='bacteria'){
  if(['om','peri','bactEnvelope'].includes(b)){c=b;b='pg'}
  if(b==='plasmid'){b='dna';c='extra'}
 }
 if(b==='nucleolus'){
  b='nuc'
  c='core'
  history.replaceState(history.state,'','#'+type+'/nuc/core')
 }
 const cell=catalog[type]
 id=cell.pins.some(p=>p[0]===b)&&organs[b]?.parts?b:null
 const motionNames={animal:'動物細胞',plant:'植物細胞',bacteria:'細菌細胞'}
 const motionName=motionNames[type]
 const motionCallout=$('motionCallout'),motionLink=$('cellMotionLink'),motionLabel=$('cellMotionLabel'),motionRelated=$('cellMotionRelated')
 if(motionCallout)motionCallout.hidden=!!id||isPlate||!motionName
 if(motionLink&&motionName)motionLink.href='cell-motion/#'+type
 if(motionLabel&&motionName)motionLabel.textContent=motionName+'の動きを見る'
 if(motionRelated)motionRelated.href='cell-motion/#'+(motionName?type:'animal')
 let item=organs[id]
 if(isPlate&&id){
  const titles={macro:'大核と小核',groove:'餌の取り込み',capsid:'頭部の断面',sheath:'尾部と基盤'}
  if(titles[id])item={...item,name:titles[id]}
 }
 if(type==='bacteria'&&id==='mem')item={...item,intro:'細胞質を囲む膜です。大腸菌では呼吸の電子伝達系がここにあります。図の上は細胞壁の側、下は細胞質の側です。',parts:item.parts.filter(p=>p[0]!=='protein')}
 $('external').hidden=type!=='plant'||!!id
 body.classList.toggle('detail',!!id)
 body.classList.toggle('approved-cells',!isPlate&&!id)
 let st=back?history.state:null
 zoom=st?.zoom||1;dx=st?.dx||0;dy=st?.dy||0;drag=null;focus=''
 labels=st?.labels??true
 if(!id){
 if(isPlate){
  const home=type==='para'?'<a class="species-home" href="protists.html?v=split1#para">← 原生生物一覧</a>':''
  const en=type==='para'?'Protist Atlas':'Virus Atlas'
  $('heading').innerHTML='<div class="hero"><div class="title-line"><h1>'+title+'</h1><span class="en" lang="en">'+en+'</span></div><div class="subject">'+home+icon(type)+cell.name+'</div></div>'
 }else{
 $('heading').innerHTML='<div class="hero"><div class="title-line"><h1>細胞図鑑</h1><span class="en" lang="en">Cell Atlas</span></div><div class="tabs" role="group" aria-label="細胞の種類">'+Object.entries(catalog).map(([key,el])=>'<button data-cell="'+key+'" aria-pressed="'+(type===key)+'">'+icon(key)+el.name+'</button>').join('')+'</div></div>'
 }
 all('[data-cell]').forEach(b=>b.onclick=()=>{if(type!==b.dataset.cell){const next=b.dataset.cell,byKey=b.matches(':focus-visible');route(next);if(byKey)document.querySelector('[data-cell="'+next+'"]').focus()}})
 }else{
 $('heading').innerHTML='<div class="hero"><div class="way"><button id="back">'+icon('grid')+'細胞全体に戻る</button><span> /　'+cell.name+'</span></div><div class="title-line"><h1>'+item.name+'</h1><span class="en" lang="en">'+item.en+'</span></div><label class="drawer"><select aria-label="観察する構造を切り替える"><option value="">他の構造を見る</option>'+cell.pins.filter(([k])=>k!==id).map(([k])=>'<option value="'+k+'">'+organs[k].name+'</option>').join('')+'</select>'+icon('down')+'</label><p class="intro">'+item.intro+'</p></div>'
 if(isPlate)$('back').lastChild.textContent='全体に戻る'
 $('back').onclick=goBack
 document.querySelector('select').onchange=e=>{const k=e.target.value;if(!k)return
 let el=organs[k]
 history.replaceState(history.state,'','#'+type+'/'+(el.target?el.target+'/'+el.part:k))
 build()}
 }

 document.title=(item||cell).name+(isPlate?'｜'+title:'｜細胞図鑑')+'｜見える生物学'
 $('mode').innerHTML=icon(id?'search':'scope')+(id?'拡大観察':'自由観察')
 $('hint').textContent=id?'部位を選ぶと、下に解説が表示されます。':'図や名称を選ぶと、内部を観察できます。'
 $('art').innerHTML=isPlate?observation(type,id,item?item.parts.map(([k,l,x,y])=>[k,x,y]):cell.pins):id?drawing(type,id):illustration(type)
 $('canvas').setAttribute('aria-label',(item||cell).name+'の模式図')
 $('reading').hidden=!id
 $('note').innerHTML=icon('info')+(id?'学習用の模式図です。色や大きさの比率は実際とは異なります。':cell.note+' 図は模式図で、各構造の縮尺は統一していません。')
 const data=item?item.parts.map(([k,label,x,y,desc])=>[k,x,y,label,desc]):cell.pins
 pins=data.map(([key,x,y,label,desc],i)=>{
  let [px,py]=isPlate?position(id||type,x,y):point(id,x,y)
  let right=i>=Math.ceil(data.length/2)
  if(isPlate)right=px>400
  if(!id&&type==='phage')right=['genome','portal','longFiber','spike'].includes(key)
  if(id==='groove')right=key!=='foodV'
  if(id==='sheath')right=['longFiber','spike'].includes(key)
  if(id==='flag')right=i===2
  if(id==='cent')right=i===2
  if(id==='mem')right=i>=2
  if(id==='lys')right=i===2
  const color=!isPlate&&!id?illustrations[type].colors?.[key]||organs[key].color:(item||organs[key]).color
  return {key,x:px,y:py,label:label||organs[key].name,desc,right,color}
 })
 if(id){
  let order={cent:['mt','centriole','material']}
  if(order[id])pins.sort((a,b)=>order[id].indexOf(a.key)-order[id].indexOf(b.key))
  current=pins.some(p=>p.key===c)?c:pins[0].key
 }else current=null
 $('labels').innerHTML=pins.map((p,i)=>'<button class="hit" style="--swatch:'+p.color+'" data-key="'+p.key+'"><span class="swatch"></span><b aria-hidden="true">'+(i+1)+'</b>'+p.label+'</button>').join('')
 $('marks').innerHTML=pins.map((p,i)=>'<span class="pin" data-key="'+p.key+'">'+(i+1)+'</span>').join('')
 $('leaders').innerHTML=pins.map(p=>'<g data-key="'+p.key+'"><path class="connector"/><circle class="anchor" r="5" fill="#315e54" stroke="white" stroke-width="2.1"/><circle fill="transparent" r="10" pointer-events="all" cursor="pointer"/></g>').join('')
 pins.forEach((p,i)=>{
  p.btn=$('labels').children[i];p.mark=$('marks').children[i];p.line=$('leaders').children[i]
  p.btn.onclick=()=>choose(p.key)
  p.btn.onfocus=()=>hover(p.key)
  p.btn.onblur=()=>hover('')
 })
 for(let right of [false,true]){
  let list=pins.filter(p=>p.right===right)
  if(isPlate||!id)list.sort((a,b)=>a.y-b.y)
  list.forEach((p,i)=>{p.index=i;p.count=list.length})
 }
 toggleLabels()
 if(id)explain()
 layout()
 window.scrollTo(0,st?.offset||0)
 if(st?.focusKey&&labels&&document.activeElement===body){let b=pins.find(p=>p.key===st.focusKey)?.btn;b?.focus({preventScroll:true})}
}
function explain(){
 let p=pins.find(p=>p.key===current)
 $('reading').innerHTML='<h3>'+p.label+'</h3><p>'+p.desc+'</p>'
 pins.forEach(t=>{
  t.btn.setAttribute('aria-pressed',String(t===p))
  t.btn.classList.toggle('active',t===p)
  t.mark.classList.toggle('active',t===p)
 })
 highlight()
}
function highlight(){
 for(let p of pins){
  let on=p.key===focus
  p.btn.classList.toggle('hover',on)
  p.line.classList.toggle('hot',on||p.key===current)
 }
 for(let el of all('[data-spot]',$('art')))el.classList.toggle('lit',el.dataset.spot===focus)
}
function hover(k){if(k!==focus){focus=k;highlight()}}
function toggleLabels(){
 $('toggle').setAttribute('aria-checked',String(labels))
 body.classList.toggle('nolabel',!labels)
}
function layout(){
 const isPlate=Object.hasOwn(plates,type)
 if(!pins)return
 const w=canvas.clientWidth,h=canvas.clientHeight,mobile=small.matches
 if(!w||!h)return
 const reserve=mobile?0:w>1100?398:w>920?345:298
 scale0=Math.min((w-reserve)/800,h/600)
 const scale=scale0*zoom
 const maxX=Math.max(0,scale*400-w/2+reserve/2+10)
 const maxY=Math.max(0,scale*300-h/2+10)
 dx=zoom>1?clamp(dx,-maxX,maxX):0;dy=zoom>1?clamp(dy,-maxY,maxY):0
 const model=$('art').firstElementChild
 model.style.width=800*scale0+'px';model.style.height=600*scale0+'px'
 model.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')'
 $('percent').textContent=Math.round(zoom*100)+'%'
 $('in').disabled=zoom>=3;$('out').disabled=zoom<=.75
 canvas.classList.toggle('drag',zoom>1);$('board').classList.toggle('zoomed',zoom>1)
 if(!labels)return
 const dims=pins.map(p=>p.btn.offsetWidth)
 const margin=Math.max(14,Math.min(w*.112,(w-800*scale0)*.5-(w>=1050?161:146)))
 let spots=[]
 const shifts={envelope:[-1,-1],pore:[1,-1],chromatin:[-1,.4],core:[1,.5],fluid:[0,1],outer:[-.8,-1],inner:[-.48,1],gap:[-1,-.65],dna:[.5,1],fold:[-.7,-1],matrix:[1,-.7],thylakoid:[.55,-1],granum:[-.4,1],stroma:[.44,1],lamella:[.22,-1],head:[-.55,-1],tail:[-.42,1],protein:[-1,-1],channel:[0,1],bilayer:[.7,1],skin:[-1,-1],tonoplast:[-1,-.6],mt:[.2,-1],centriole:[-.6,1],material:[1,-.8],entry:[-1,-1],exit:[.6,1],vesicle:[.8,-.7],bound:[1,.6],sheet:[-1,.4],lumen:[0,1],tubule:[-.65,-1],bridge:[.55,-1],fiber:[-.25,-1],middle:[-.85,.45],chain:[.94,-.45],rna:[.4,1]}
 pins.forEach((p,i)=>{
  const x=w*.5+dx+(p.x-400)*scale,y=h*.5+dy+(p.y-300)*scale
  const off=x<=5||x>=w-5||y<=5||y>=h-5
  if(mobile){
   p.btn.removeAttribute('data-off')
   let [rx,ry]=id?(shifts[p.key]||[p.right?1:-1,p.y>300?.66:-.66]):[0,0]
   if(id==='wall'&&p.key==='matrix'){rx=.57;ry=1}
   let px=clamp(x+rx*31,15,w-15),py=clamp(y+ry*31,15,h-15)
   if(isPlate&&!id){
    px=clamp(x+(p.right?1:-1)*36,15,w-15)
    py=clamp(y,15,h-15)
   }
   if(!off){
    for(let c=0;c<10;c++){
     const near=spots.find(q=>Math.hypot(px-q[0],py-q[1])<26)
     if(!near)break
     let a=Math.atan2(py-near[1],px-near[0])
     px=clamp(near[0]+Math.cos(a)*27,14,w-14);py=clamp(near[1]+Math.sin(a)*27,14,h-14)
    }
    spots.push([px,py])
   }
   p.line.style.visibility=(off||(!isPlate&&!id))?'hidden':'visible'
   p.line.firstElementChild.setAttribute('d','M'+px+' '+py+'L'+x+' '+y)
   for(let c of p.line.querySelectorAll('circle')){c.setAttribute('cx',x);c.setAttribute('cy',y)}
   p.mark.style.cssText='left:'+px+'px;top:'+py+'px;'+(off?'display:none':'')
   return
  }
  let ratio=(p.index+.5)/p.count
  const t=p.count===1?.5:((p.index/(p.count-1))-.5)*(id?.57:p.count===6?.76:.714)+.5
  let ly=h*t
  if(id==='nuc'&&p.key==='core')ly=h*.57
  if(id==='mem')ly=h*({head:.31,tail:.71,protein:.115,channel:.76,bilayer:.415}[p.key]||t)
  if(id==='mito')ly=h*({outer:.27,gap:.54,inner:.805,matrix:.21,fold:.48,dna:.76}[p.key]||t)
  let inset=margin+Math.max(0,Math.abs(ratio-.5)-.17)*Math.max(0,Math.min(155,(w-800*scale0-340)*.53))
  const width=dims[i]
  inset=Math.min(inset,Math.max(12,(w-800*scale0)*.5-width+10))
  p.btn.style.top=ly+'px'
  p.btn.style.left=p.right?'auto':inset+'px';p.btn.style.right=p.right?inset+'px':'auto'
  let start=p.right?w-inset-width+3:inset+width-3
  let dir=p.right?-1:1
  const bend=x-dir*Math.min(Math.abs(y-ly)*.95,Math.max(0,(x-start)*dir-19),112)
  p.line.style.visibility=off||((x-start)*dir<-4&&zoom>1)?'hidden':'visible'
  p.line.firstElementChild.setAttribute('d','M'+start+' '+ly+'H'+bend+'L'+x+' '+y)
  for(let c of p.line.querySelectorAll('circle')){c.setAttribute('cx',x);c.setAttribute('cy',y)}
 })
}
function changeZoom(inc){
 const old=zoom
 zoom=zoomSteps[clamp(zoomSteps.indexOf(old)+inc,0,zoomSteps.length-1)]
 dx*=zoom/old;dy*=zoom/old;layout()
}
$('toggle').onclick=()=>{labels=!labels;toggleLabels();hover('');layout()}
$('out').onclick=()=>changeZoom(-1)
$('in').onclick=()=>changeZoom(1)
$('reset').onclick=reset
function fullscreen(on){
 body.classList.toggle('enlarged',on)
 const b=$('fullscreen')
 b.title=on?'全画面を終了':'全画面で観察';b.setAttribute('aria-label',b.title)
 b.innerHTML=icon(on?'shrink':'expand')
 layout()
}
function exitFull(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 fullscreen(false)
}
$('fullscreen').onclick=async()=>{
 if(body.classList.contains('enlarged'))return exitFull()
 fullscreen(true)
 try{await $('board').requestFullscreen?.()}catch{}
}
document.addEventListener('fullscreenchange',()=>fullscreen(!!document.fullscreenElement))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&body.classList.contains('enlarged'))exitFull()
})
function keyOf(node){return node.closest('[data-key]')?.dataset.key||node.closest('[data-spot]')?.dataset.spot||''}
document.querySelector('.space').addEventListener('pointerover',e=>{if(!drag&&e.pointerType!=='touch')hover(keyOf(e.target))})
document.querySelector('.space').addEventListener('pointerleave',()=>hover(''))
canvas.addEventListener('click',e=>{
 if(suppressClick){suppressClick=false;return}
 let k=keyOf(e.target);if(k)choose(k)
})
canvas.addEventListener('pointerdown',e=>{
 suppressClick=false
 if(zoom>1&&e.isPrimary&&e.button===0)drag={x:e.clientX,y:e.clientY,dx,dy}
})
canvas.addEventListener('pointermove',e=>{
 if(!drag||!e.isPrimary)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(!suppressClick&&Math.hypot(x,y)<5)return
 if(!suppressClick){canvas.setPointerCapture(e.pointerId);hover('');canvas.classList.add('busy')}
 suppressClick=true
 dx=drag.dx+x;dy=drag.dy+y
 layout()
})
for(let event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,()=>{drag=null;canvas.classList.remove('busy')})
window.addEventListener('popstate',()=>{if(body.classList.contains('enlarged'))exitFull();build(true)})
window.addEventListener('pageshow',e=>{
 if(e.persisted) for(const d of all('dialog[open]'))d.close()
})
history.scrollRestoration='manual'
build()
new ResizeObserver(layout).observe(canvas)
small.addEventListener('change',layout)
document.fonts.ready.then(layout)
