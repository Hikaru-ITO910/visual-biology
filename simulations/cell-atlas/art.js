// Shared anatomical drawings. Positions are specified in the model's coordinates.
let seed=1, deep=false
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const run=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const round=v=>Math.round(v*100)/100
const paint=v=>v?.startsWith('@')?'url(#'+v.slice(1)+')':v
const style=(f,s,w,a=1)=>'fill="'+paint(f)+'"'+(s?' stroke="'+paint(s)+'" stroke-width="'+w+'"':'')+(a!==1?' opacity="'+a+'"':'')
const path=(d,...a)=>'<path d="'+d+'" '+style(...a)+'/>'
const line=(d,c,w,a)=>path(d,'none',c,w,a)
const oval=(x,y,w,h,...a)=>'<ellipse cx="'+round(x)+'" cy="'+round(y)+'" rx="'+round(w)+'" ry="'+round(h)+'" '+style(...a)+'/>'
const dot=(x,y,r,...a)=>oval(x,y,r,r,...a)
const group=(child,props='')=>'<g '+props+'>'+child+'</g>'
const at=(x,y,s,r,child,sy=s)=>group(child,'transform="translate('+x+' '+y+') rotate('+r+') scale('+s+' '+sy+')"')
const tag=(id,child)=>group(child,'data-spot="'+id+'"')
const part=(id,child)=>deep?tag(id,child):child
const gloss=(x,y,r)=>oval(x-r*.27,y-r*.42,r*.34,r*.18,'#fff',null,0,.63)
function sphere(x,y,r,f='@gold',s='#be7832',w=.9){return dot(x,y,r,f,s,w)+gloss(x,y,r)}
function gradient(name,colors,linear=false){
 const t=linear?'linearGradient':'radialGradient'
 const attrs=linear?'x1="0" y1="0" x2="'+(linear===2?1:0)+'" y2="1"':'cx=".37" cy=".27" r=".77"'
 return '<'+t+' id="'+name+'" '+attrs+'>'+colors.split(' ').map((c,i,a)=>'<stop offset="'+(i/(a.length-1))+'" stop-color="#'+c+'"/>').join('')+'</'+t+'>'
}
function defs(){
 let rad={plasma:'fafdf8 e3f6f4 d5f0ee b7e2e3 80c7cc',sap:'ffffef f7fce2 e7f4cf c5e5b4',nuc:'eee4fe d6c3f3 b99bdf 9174cf',nbody:'ebdcff 9f76d1 7953b5 503a96',nmem:'efe7ff c1a6e6 9e7ace 8063bc',gold:'fff0ac ffd769 ffba46 ec8733',lys:'fff8c9 fee386 eca43c d28528',ribo:'abbfd7 54779b 2d507b 273e6a',drop:'f8ffff 96deda 63bcb8 449e9f',pink:'ffe4d1 fda37e f58569 d95852',mat:'fffee5 fff2b9 ffda88',stroma:'faffcd e5f7a6 b7de77 86c15b',top:'daf693 9fd354 74bb53',vac:'f6feff d5f5fb b6e8f4 95d8e5 75c4dc',hydro:'d7eefa 8cccea 6499d2 3b72b3'}
 let lin={edge:'a6e6dc 5dc2bc 3e9ea7 2b8596',wall:'d2eb82 92c659 579e40',rim:'8c69c5 ccb0e9 9374ce 6147ac',mouter:'ffb18d f6825e e4553e b73d32',minner:'ffefd2 ff9667 e9553f',sac:'fff7bb ffd477 ffac43 e37b2b',blue:'aedffd 72b7e8 3b86cd 2f67ad',ser:'beeeff 85cfe8 3ba9cc 3480b3',leaf:'b0de6b 70bd4b 358f4d 25754f',disk:'c8e879 69b942 3e9140 277437',tube:'fff2ab f3b953 df832a',unit:'f0e6ff b090d8 6b53ab',hydr:'dcfaff 8fdbed 459fc1'}
 return '<defs>'+Object.entries(rad).map(([k,v])=>gradient(k,v)).join('')+Object.entries(lin).map(([k,v])=>gradient(k,v,1)).join('')+
 '<pattern id="grain" width="103" height="107" patternUnits="userSpaceOnUse">'+run(295,i=>dot(rand()*103,rand()*107,rand()*.82+.2,i%3?'#19405c':'#ffffff',null,0,i%3?.09:.55))+'</pattern></defs>'
}
function scatter(x,y,rx,ry,n,r,colors,alpha=1){
 return run(n,i=>{const t=rand()*6.283,u=Math.sqrt(rand())
 return dot(x+Math.cos(t)*rx*u,y+Math.sin(t)*ry*u,(.3+rand()*.8)*r,colors[i%colors.length],null,0,round(alpha*(.38+rand()*.62)))})
}
function rim(d,edge,face,high,w=2.6){
 return line(d,edge,w+2)+line(d,face,w)+line(d,high,w*.36,.9)
}
function mito(){
 const out='M-94 4C-96-29-59-44-25-41C-2-40 16-33 38-36C76-41 96-25 95 1C94 33 57 47 17 41C-7 37-19 36-39 38C-73 42-93 29-94 4Z'
 const inn='M-86 5C-87-5-85-11-78-17C-73-21-73 3-66 6S-59-1-63-13C-67-27-62-29-52-31C-42-33-45-25-42-14C-39-4-38 5-33 4C-25 3-33-16-34-24C-36-34-33-34-22-33C-15-33-14-29-12-20C-9-7-6-2-2-4C4-6-3-18-4-23C-5-30-3-30 6-28C14-27 14-25 17-14C19-5 20 2 26 1S28-14 26-21C25-27 28-28 37-28C44-28 44-24 47-15C49-5 52 9 58 6S59-11 56-20C52-30 59-30 67-27C79-23 89-14 86 1C85 7 81 13 78 9C75 6 76-6 70-5C64-4 70 11 69 15C70 22 61 27 52 28C48 28 46 26 44 15C42 2 38-5 34-3C28 0 35 16 35 23C36 33 30 34 22 33C15 33 14 25 12 13C10 2 7-3 3 0C-4 3 5 22 3 27C2 31-7 29-15 28C-22 26-22 19-24 11C-24 4-29 5-29 10C-29 15-26 22-31 26C-33 31-44 30-50 29C-55 28-54 21-56 14C-58 10-63 11-64 15S-59 28-69 25C-79 22-85 14-86 5Z'
 const ring='M-17 10C-20 6-15 0-11 4C-8 6-11 11-6 13C-1 18-9 23-13 19Q-18 16-17 10Z'
 return part('outer',at(0,6,1,0,path(out,'@mouter','#ac4431',1.4))+path(out,'@minner','#c95032',1.5)+line(out,'#e76b41',2.3))+
 part('gap',at(0,0,.963,0,path(out,'#ff9776','#fff0bd',1.3),.92))+
 part('matrix',path(inn,'@mat')+scatter(-.5,2,80,21,100,.64,['#d86e47','#fff5ae'],.6))+
 part('inner',rim(inn,'#b43a29','#f3633c','#ffb482',2.2))+
 part('fold',rim('M-52-31C-42-33-45-25-42-14C-39-4-38 5-33 4C-25 3-33-16-34-24C-36-34-33-34-22-33','#b43a29','#f3633c','#ffb482',2.2))+
 (deep?part('dna',line(ring,'#a04869',1.3)+at(.4,.8,1,0,line(ring,'#c9778f',.55))):'')
}
function chl(){
 const d='M-112 1C-112-41-62-56-8-56C51-56 111-40 112-3C115 27 73 56 1 56C-61 56-113 39-112 1Z'
 const disks=(x,y,n)=>at(x,y,1,0,run(n,i=>at(0,-i*5.4,1,0,path('M-17 0Q-17-5 0-5Q17-5 17 0V4C17 11-17 11-17 4Z','@disk','#2d7739',.87)+oval(0,-.1,17,5.4,'@top','#3b8a38',.82)+line('M-15-1Q-7-7 11-4','#e5ffa0',.7))))
 return part('outer',at(0,7,1,0,path(d,'@leaf','#236d4b',1.8))+path(d,'#acd967','#377b38',1.9))+
 part('inner',at(0,0,.946,0,path(d,'#d3ee8f','#3b903e',2),.89))+
 part('stroma',at(0,0,.927,0,path(d,'@stroma','#e5ffb4',1.6),.85)+scatter(0,0,97,43,95,.95,['#407e3e','#fff9b0']))+
 part('lamella',rim('M-82 5Q-67-8-50-10T-10-17Q25-16 40-8T85-5M-72 12Q-52 5-40 12T-6 17Q14 10 40 17T77 5M-32-22Q-34 11-15 17M27-17Q21 7 44 16','#368140','#6ab94a','#b0df64',3.5))+
 part('granum',disks(-75,10,4)+disks(-36,-6,6)+disks(17,-10,6)+disks(70,2,5)+disks(-42,30,4)+disks(7,32,6)+disks(49,24,4))+
 part('thylakoid',disks(-36,-38.4,1))
}
function nuc(){
 const n=part('envelope',oval(0,6,114,104,'@rim','#6d55a3',2)+oval(0,0,114,103,'@nmem','#7156aa',2.2)+oval(0,0,110,99,'none','#f5eaff',2.8)+oval(0,0,101,91,'#e1c4f4','#7852b0',2.5))
 const chromatin=run(15,i=>{
   let t=i*Math.PI*2/15, r=i%2?63:71
   let d='M-16 0C-17-13-12-20 0-15C17-8 3 9-10 8S-20-7-6-9C13-10 16-20 20-7S5 2 8 14S22 17 27 5'
   return at(round(Math.sin(t)*r),round(Math.cos(t)*r*.91),round(.79+rand()*.36),round(-t*57.3),line(d,'#8c5cba',2.2,.67)+line(d,'#b489db',.88,.75))
 })
 const pores=run(13,i=>{let t=i*2*Math.PI/13;return at(round(107*Math.sin(t)),round(-96*Math.cos(t)),1,round(t*57.3),path('M-6-5Q0-11 6-5L5 5Q0 9-5 5Z','#9770cd','#6550a0',1.35)+oval(0,-4,7,4.7,'#dcbaf6','#7051af',1.5)+oval(0,-4,4,2.6,'#62429a')+line('M-3 0L-3 4M3 0L3 4','#d6b5ef',1.9))})
 const core=sphere(0,3,39,'@nbody','#7250ab',2)+scatter(0,3,35,35,120,2,['#795bbd','#e7bbff','#472888'],.5)
 return n+part('fluid',oval(0,0,97.5,88,'@nuc','#f3ddff',2)+scatter(0,0,94,85,500,1.5,['#7046ae','#fdf6ff'],.6))+
 part('chromatin',chromatin)+part('pore',pores)+tag(deep?'core':'nucleolus',core)
}
function rib(x,y,r=3){return dot(x,y,r,'@ribo','#253e61',.55)+dot(x-r*.2,y-r*.3,r*.38,'#93c4dd')}
function rough(){
 const sheets=[
 'M-108-75C-151-21-141 70-67 103C18 140 120 86 126 20C128 2 122-31 116-38',
 'M-125-86C-170-12-153 79-74 122C12 166 135 111 145 23C151-7 137-58 127-63',
 'M-150-83C-191-9-171 76-107 128C-61 166 71 182 143 83C167 47 172 5 162-25',
 'M-174-75C-218-9-186 103-97 158C-54 185 58 184 102 151',
 'M-166 112C-112 197 22 209 73 180']
 const spots=[[-109,-81],[-123,-62],[-132,-42],[-135,-17],[-133,0],[-126,23],[-119,45],[-115,58],[-99,78],[-82,94],[-64,105],[-43,113],[-16,118],[2,117],[22,114],[53,103],[70,97],[91,78],[105,62],[115,42],[125,20],[125,-10],[119,-34],
 [-129,-87],[-144,-65],[-150,-43],[-155,-20],[-154,10],[-147,39],[-132,68],[-113,92],[-90,112],[-67,126],[-40,135],[-10,138],[21,137],[44,131],[62,124],[87,109],[106,93],[126,73],[138,48],[145,23],[147,1],[144,-20],[138,-45],[127,-65],
 [-148,-80],[-164,-54],[-171,-27],[-173,1],[-166,29],[-160,53],[-145,77],[-129,104],[-111,123],[-84,143],[-61,151],[-41,156],[-12,159],[21,160],[39,156],[69,146],[97,130],[123,108],[145,80],[159,54],[166,27],[166,1],[160,-24],
 [-176,-73],[-190,-44],[-193,-10],[-191,17],[-182,51],[-171,77],[-154,102],[-127,132],[-99,153],[-69,166],[-36,173],[-6,177],[22,174],[49,172],[79,162],[101,151],[-163,117],[-143,139],[-113,159],[-79,179],[-49,188],[-15,193],[13,195],[44,191],[71,180]]
 return part('sheet',sheets.map((d,i)=>at(0,4,1,0,line(d,'#3474b0',16))+line(d,'#2867a2',16)+line(d,'@blue',13.5)+at(0,-3,1,0,line(d,'#c4edff',3.8,.9))).join(''))+
 part('bound',spots.map(([x,y],i)=>rib(x+(i%3-1)*2,y+(i%4-2)*2,3.6)).join(''))
}
function smooth(){
 let d='M-85 29C-60 22-73-12-45-20S-1-16-4-43Q-6-57-27-62M-60 3C-43-5-31 10-12 4S10-21 33-22S70-10 83-28M-41-18C-36-46-54-30-68-53M-39 6C-32 32-8 31-16 52M-7 0C5 20 15 7 31 13S42 28 31 46C28 54 39 64 54 54M26 10C19-13 42-21 51-39S71-59 79-51M-28 24C-50 22-46 56-63 53M-68-2Q-80-28-94-17M37 34Q50 24 69 31T91 21M-3-40C15-46 11-69 30-66Q48-65 50-37'
 const cuts=[[-85,29],[-27,-62],[83,-28],[-68,-53],[-16,52],[54,54],[79,-51],[-63,53],[-94,-17],[91,21]]
 return part('tubule',at(0,4,1,0,line(d,'#2e85ad',16))+line(d,'#318db2',17)+line(d,'@ser',14)+at(-1,-3,1,0,line(d,'#d1f7ff',4.2,.78)))+
 part('lumen',cuts.map(([x,y])=>oval(x,y,7.4,6.7,'#9be4f9','#388eb6',1.3)+oval(x,y,4.9,4.3,'#2d82aa')).join(''))
}
function golgi(){
 let stack=run(6,i=>{
 let d='M-81 7C-80-7-66-9-48-5C-19 2 12 3 45-6C64-12 81-10 81 6C80 17 64 8 48 12Q-1 27-49 12C-61 7-80 19-81 7Z'
 let sheet=at([2,-2,1,0,-3,4][i],-55+i*19,[.72,.95,1.08,1,.87,.61][i],i*.65-2,path(d,'@sac','#bd602c',1.55)+line('M-77 3Q-70-8-50-2Q0 12 49-3Q68-10 76 0','#fff7ca',2.7,.9))
 return part(i===0?'entry':i===5?'exit':'cisterna',sheet)
 })
 let ves=[[-61,-65,7],[46,-77,9],[16,-68,4],[-86,-42,5],[87,-31,7],[100,0,5],[-101,-3,6],[-91,33,8],[88,37,6],[-65,64,9],[68,61,5],[35,81,7],[-26,80,4]]
 return stack+part('vesicle',ves.map(([x,y,r])=>sphere(x,y,r,'@gold','#c87432',1.3)).join(''))
}

function lys(){
 const enzyme=(x,y,a)=>at(x,y,1,a,path('M-1-3Q-5-1-4 2Q-3 6 2 4Q6 2 4-2L1 0Z','#de773d','#b1562b',.6))
 return part('skin',dot(0,0,34,'@lys','#aa6a19',1.6)+dot(0,0,31,'none','#fffac3',1))+
 part('acid',dot(0,0,29,'@lys','#d89832',.8)+scatter(0,0,26,26,45,1,['#ec8d39','#fff7d2']))+
 part('enzyme',enzyme(-13,-9,14)+enzyme(10,-13,45)+enzyme(12,7,-70)+enzyme(-10,14,110)+enzyme(-4,2,-20))
}
function barrel(){
 return part('mt',run(9,i=>{let a=i*Math.PI*2/9;let y=18*Math.sin(a)
 return at(0,round(y),1,0,path('M-30-4H32C39-4 39 4 32 4H-30Z','@tube','#ae6a27',.85)+line('M-30-2H33','#fff8b5',1,.7))}))+
 part('centriole',oval(-30,0,11,22,'#ffc756','#a66921',1)+oval(-30,0,6.8,14.4,'#ba7127')+
 run(9,i=>{let a=i*Math.PI*2/9;return at(round(-30+9*Math.cos(a)),round(18*Math.sin(a)),1,round(a*57.296),deep?run(3,j=>dot((j-1)*2.32,(j-1)*.8,1.46,'#ffe6a2','#a35e22',.56)):oval(0,0,3,3.7,'#ffdd82','#b57522',.8))}))
}
function center(){return part('material',oval(0,0,62,50,'#fed280',null,0,.25)+scatter(0,0,58,49,75,1.7,['#dc993e','#fadb76']))+at(-18,-13,1,-61,barrel())+at(20,16,1,29,barrel())}
function membrane(bacterial=false){
 let phospholipids=run(22,i=>{let x=23*i-242
 if(x>40&&x<116)return ''
 return [1,-1].map(s=>at(x,0,1,0,part('tail',line('M-4-57V-24L-9-10L-7-5M4-57V-6','#407e89',6)+line('M-4-57V-24L-9-10L-7-5M4-57V-6','#82d1cb',3.5))+part('head',sphere(0,-60,10.5,'@drop','#30868e',1.6)),s)).join('')})
 let channel='M-31-83C-60-96-41-30-43-5C-48 28-66 81-32 84C-10 86-7 67-13 33Q-18 3-11-23C-6-53-6-77-31-83Z'
 return part('bilayer',path('M-250-60H250V60H-250Z','#ddf4eb'))+phospholipids+
 part('channel',at(75,0,1,0,path('M-21-78H21V78H-21Z','#e5f7ff')+path(channel,'@unit','#664ca3',2.5)+at(0,0,-1,0,path(channel,'@unit','#664ca3',2.5),1)+[-121,-96,-54,3,41,91].map(y=>sphere(0,y,7)).join('')))+
 (bacterial?'':part('protein',at(-89,0,1,0,path('M-53-57Q-53-90-18-88C31-100 52-75 40-40C17-5 43 16 39 50Q32 92-12 81C-38 83-60 58-43 21Q-31-19-53-57Z','@nmem','#6756ad',2.5)+line('M-15-87Q-16-109-26-128L-51-140M-21-116L6-144','#48864c',5)+[[6,-144],[-51,-140],[-21,-116]].map(([x,y])=>sphere(x,y,10,'@top','#47894a',1.5)).join(''))))
}
function ribosome(isolated=false){
 return part('large',path('M-112 12Q-144-16-112-59Q-123-98-67-110C-53-146 24-146 42-109Q86-119 101-78C148-63 153-6 112 17Q74 40 16 24Q-52 19-112 12Z','@hydro','#2e5e96',3))+
 (isolated?'':part('chain',line('M-2-49C5-89 13-103-7-135S-37-172-34-207','#cd603c',4)+run(10,i=>sphere(-2+15*Math.sin(i*.57)-i*2,-54-i*16,8.4,'@pink','#b65135',1.4))))+
 part('small',path('M-97 50C-49 19-19 35 42 35C106 35 134 83 87 113Q51 143 4 119C-60 144-139 114-97 50Z','@ribo','#274775',3))+
 (isolated?'':part('rna',line('M-191-1C-83 44 64 3 191 48','#238686',10)+run(22,i=>line('M'+(-181+i*17)+' '+round(3+20*Math.sin(i/20*Math.PI/1.8)+20*(i/22)**6)+'v-11',['#48b493','#f09d51','#e68570','#8a76c3'][i%4],7))))
}
function wall(){
 const face=(x,y,w,h,f,s)=>path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',f,s,2)
 let fibers=run(14,i=>at(0,-95+i*14,1,0,line('M-218 0Q-96-10 0 0T217 0','#579444',6)+line('M-218-1Q-96-11 0-1T217-1','#bfe678',3)))
 return part('matrix',face(-227,-109,454,218,'#e4f1a5','#75a35f'))+
 part('fiber',fibers+run(14,i=>at(-216+i*26,0,1,0,line('M0 102L92-101','#539048',5,.7)+line('M-1 102L91-101','#cded95',1.8))))+
 part('middle',face(-227,-12,454,24,'#ffe6a3','#daa849'))+
 part('bridge',[-120,77].map(x=>at(x,0,1,0,face(-19,-110,38,220,'#dafafa','#31988b')+line('M0-115V115','#599cc4',9))).join('')+
 line('M-227-110H-139M-101-110H58M96-110H227M-227 110H-139M-101 110H58M96 110H227','#31988b',6))
}
function vac(){
 const d='M-164 11C-159-87-124-115-57-114Q-6-113 61-119C149-126 181-74 170-14C154 72 171 107 89 114Q11 122-75 114C-145 107-179 85-164 11Z'
 return part('tonoplast',path(d,'@hydr','#328ea7',3)+at(0,0,.976,0,path(d,'#abebee','#d6fcfe',2),.96))+
 part('sap',at(0,0,.96,0,path(d,'@vac','#50afc3',1.8),.94)+line('M-137 6Q-122-92-41-85','#fff',12,.63)+scatter(0,0,140,92,115,3.5,['#67c3d3','#fff','#82cfdf'],.68))
}
function body(type){
 const animal=type==='animal'
 const d=animal?'M38 302C31 226 75 180 130 127C192 65 279 26 373 31C454 30 517 45 587 76C668 111 722 156 746 237C773 328 755 396 705 454C650 519 546 537 453 552C363 570 232 576 164 530C103 490 53 413 38 302Z':'M60 113Q60 67 109 67L322 47L653 53Q696 53 712 97L749 235L731 458Q724 505 679 514L468 547L151 538Q89 537 73 479L49 264Z'
 const wallArt=animal?'':tag('wall',at(0,7,1,0,line(d,'#497c43',56))+line(d,'#538946',55)+line(d,'@wall',51)+line(d,'#d3f49b',38)+line(d,'#a4d66a',34)+line(d,'#ceea87',28)+line(d,'#91c95b',21)+line(d,'#c4e484',14)+line(d,'#aad669',10))
 const membrane=tag('mem',at(0,animal?10:4,1,0,group(path(d,'@edge','#237e83',animal?17:10),'pointer-events="visibleStroke"'))+
 line(d,'#287f87',animal?18:9)+line(d,'@edge',animal?15:6)+line(d,'#b4eee2',animal?8:3)+
 line(d,'#ffffff',animal?2.8:1,.85))
 const inner=at(400,300,animal?.983:.99,0,at(-400,-300,1,0,path(d,animal?'@plasma':'@sap',animal?'#3c999b':'#409f91',2.3)+path(d,'@grain')),animal?.975:.988)
 return wallArt+membrane+inner+'<clipPath id="boundary"><path d="'+d+'"/></clipPath>'+
 group(scatter(400,302,385,288,1120,2.75,animal?['#70b7bd','#fefefa','#439ea1','#fff']:['#87ba69','#ffffff','#74b58f'],.52)+
 run(85,i=>{
 let x=round(rand()*700+50),y=round(55+rand()*472)
 return dot(x,y,rand()*2.5+1,'#fff',null,0,.7)
 })+run(65,i=>{let x=round(rand()*670+62),y=round(80+rand()*424);return tag('rib',at(x,y,1,rand()*360,run(2+(i%5),j=>dot(j*6,Math.sin(j)*4,1.9,'#456a89',null,0,.72))))})+
 run(16,i=>at(rand()*750+40,rand()*540+25,1,rand()*360,line('M-90-26Q14-39 99 24',animal?'#6196ae':'#6aa076',2,.29)+line('M-88-21Q12-34 98 29','#fff',2,.7))), 'clip-path="url(#boundary)"')+
 tag('mem',line(d,'#000',animal?21:13,0))
}
function capsule(x,y,w,h,fill,stroke,sw=2){
 return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+h/2+'" '+style(fill,stroke,sw)+'/>'
}
function fibre(d,c='#368e90',w=6){
 return line(d,c,w)+line(d,'#edffff',w*.33,.67)
}
function coil(){
 const d='M-138 0C-158-66-53-86-99-9S-24 71-44 6S56-84 20-4S108 80 86 7S177-45 136 9S19 85 62 4S-61-77-13 6S-113 74-70 9S-162 67-138 0Z'
 return line(d,'#70409d',7)+line(d,'#ac80de',4.6)+line(d,'#efe2ff',1.5)
}
function ring(){
 return oval(0,0,27,18,'none','#bb5239',6)+oval(0,0,27,18,'none','#ffa778',3)
}
function bacterium(){
 let a=tag('flag',fibre('M275 0Q327 0 342-37C361-87 383-75 400-82S442-117 459-78S395-9 433 20S454 80 402 93S355 142 399 172','#26778c',10))
 a+=tag('pili',run(10,i=>at(-175+i*39,0,1,0,fibre('M0-149Q2-180 0-'+(210-i%3*8)+' M0 149q-3 27 5 '+(40+i%3*8),'#518999',4)))+
 run(8,i=>at(-160,0,1,104+i*22,fibre('M150 0q26-5 53 3','#518999',4)))+
 run(5,i=>at(160,0,1,-72+i*36,i===2?'':fibre('M150 0q26-5 53 3','#518999',4))))
 a+=tag('pg',capsule(-316,-156,632,312,'@edge','#226c78',4)+capsule(-308,-148,616,296,'#e2f8f3','#e0fffb')+capsule(-301,-141,602,282,'@wall','#569d57',2)+capsule(-290,-130,580,260,'#dbf1dc','#518b5b'))
 a+=tag('mem',capsule(-284,-124,568,248,'@edge','#28777b',3))
 a+=tag('cyto',capsule(-275,-115,550,230,'@plasma','#459697',2)+capsule(-275,-115,550,230,'@grain','none')+scatter(0,0,268,112,600,2.6,['#338c91','#fff','#ceedee'],.6))
 a+=tag('dna',coil())+tag('plasmid',at(-188,55,1,-25,ring())+at(184,-35,.83,30,ring()))
 a+=tag('rib',[[132,-84],[-227,13],[-207,-39],[-171,-74],[193,39],[214,17],[243,-26],[-120,80],[-65,-91],[49,-78],[79,-88],[100,-72],[63,91],[-12,83],[-176,1],[10,-93],[145,52],[-236,-13],[-102,-87],[218,65],[184,78],[-49,80]].map(([x,y])=>rib(x,y,6)).join(''))
 return at(341,322,.9,-22,a)
}
function envelope(){
 const band=(y)=>capsule(80,y,640,58,'#f9edc3','#af955b')+run(31,i=>at(100+20*i,y,1,0,line('M-4 9v39M4 9v39','#c29144',3)+sphere(0,5,9,'@drop','#277d85')+sphere(0,53,9,'@drop','#277d85')))
 return tag('peri',capsule(82,145,636,310,'@plasma','none'))+
 tag('om',band(115))+tag('pgLayer',run(3,i=>at(0,250+i*24,1,0,line('M103 0H695','#488442',6)+run(25,j=>sphere(110+j*24,0,10,j%2?'@top':'@wall','#4d873e')+(i<2&&j%3===0?line('M'+(110+j*24)+' 9v6','#428758',4):'')))))+tag('innerMem',band(420))
}
function genetics(){
 return tag('chromosome',at(371,262,2.06,-12,coil()))+tag('extra',at(590,435,3.1,-24,ring()))
}
function fluidView(){
 return tag('solution',capsule(80,110,640,380,'@plasma','#388c91',4)+scatter(400,300,300,180,540,4,['#fff','#6abcbf','#278086'],.64))+
 tag('particles',[[220,215],[310,350],[540,280],[457,418],[510,225],[597,345],[387,168]].map(([x,y])=>rib(x,y,22)).join(''))
}
function flagellum(){
 return capsule(95,375,610,116,'@plasma','#88c9c8')+capsule(90,378,620,21,'@edge','#347779')+capsule(90,316,620,18,'@wall','#679549')+capsule(90,258,620,21,'@edge','#347779')+
 tag('motor',capsule(217,247,36,202,'@blue','#285486')+run(3,i=>capsule(176,249+i*64,118,32,'@unit','#67429c'))+oval(235,425,65,29,'@rim','#67429c',3))+
 tag('hook',fibre('M235 248Q233 145 335 145','#d28736',28))+
 tag('filament',fibre('M335 145C403 145 414 76 488 114S568 213 678 125','#247d91',20))
}
function fimbria(){
 return tag('base',capsule(88,391,624,78,'@plasma','#68a7a6')+capsule(84,375,632,27,'@edge','#256e73'))+
 tag('shaft',run(5,i=>at(183+i*107,384,1,(i-2)*7,run(17,j=>oval(0,-j*14,14,10,'@hydr','#28718e',1.5)))))
}
const draws={pg:envelope,dna:genetics,flag:flagellum,pili:fimbria,cyto:fluidView,nuc,mito,chl,gol:golgi,rer:rough,ser:smooth,cent:center,mem:membrane,lys,rib:ribosome,wall,vac}
function put(id,x,y,s,r=0){
 return tag(id,at(x+1,y+3,s,r,draws[id]()))
}
function polysome(x,y,rot){
 return tag('rib',at(x,y,1,rot,line('M-29 4Q-5-14 26 4','#6aa0a9',1.9)+run(6,i=>rib(i*10-26,4-9*Math.sin(.63*i),4.1))+oval(0,0,33,14,'#000',null,0,0)))
}
function animalCell(){
 return body('animal')+
 put('mito',188,128,.55,-30)+put('mito',529,108,.81,14)+put('mito',123,371,.66,54)+put('mito',591,466,.68,-28)+
 put('lys',386,99,.62)+put('lys',686,272,.67)+put('lys',669,396,.78)+put('lys',217,477,.54)+
 put('ser',558,220,.86,-9)+put('rer',321,260,.95,7)+
 put('nuc',321,260,.98,6)+put('gol',565,330,.91,-19)+put('cent',442,468,.9,-7)+
 polysome(299,482,-12)+polysome(273,99,14)+polysome(95,253,-64)+polysome(709,315,-12)+polysome(482,400,18)+polysome(362,522,-11)
}
function plantCell(){
 return body('plant')+put('vac',462,290,1,-13)+
 put('chl',437,111,.73,0)+put('chl',663,192,.64,66)+put('chl',640,424,.71,-46)+put('chl',316,462,.73,24)+
 put('mito',584,101,.53,-26)+put('mito',467,481,.68,-8)+put('mito',156,473,.58,35)+put('mito',274,98,.51,8)+
 put('ser',247,353,.59,-33)+put('rer',197,196,.63,16)+put('nuc',197,196,.65,10)+put('gol',140,366,.56,21)+
 polysome(224,424,-20)+polysome(325,141,-29)+polysome(678,329,-64)+polysome(146,99,10)
}
const scales={pg:[0,0,1,0],dna:[0,0,1,0],flag:[0,0,1,0],pili:[0,0,1,0],cyto:[0,0,1,0],nuc:[400,291,2.28,0],mito:[400,287,3.59,-20],chl:[400,291,3.14,-12],gol:[400,296,2.75,-13],rer:[415,201,1.7,0],ser:[400,309,3.27,-8],cent:[400,302,4.36,0],lys:[400,300,6.9,0],mem:[400,331,1.38,0],rib:[400,354,1.49,0],wall:[400,300,1.46,0],vac:[400,296,1.81,-7]}
export function point(id,x,y){
 if(!id)return [x,y]
 const [dx,dy,s,rot]=scales[id], a=rot*Math.PI/180
 return [round(dx+s*(x*Math.cos(a)-y*Math.sin(a))),round(dy+s*(x*Math.sin(a)+y*Math.cos(a)))]
}
export function drawing(type,id){
 seed=35;deep=!!id
 const defsText=defs()
 let content=''
 if(id){
   const [x,y,s,r]=scales[id]
   let body=id==='mem'?membrane(type==='bacteria'):draws[id]()
   if(id==='rer'){
     deep=false
     body=at(0,0,.95,0,nuc()).replaceAll('data-spot="nucleolus"','opacity="1"')+body
   }
   content=at(x,y,s,r,body)
 }else content=type==='animal'?animalCell():type==='bacteria'?bacterium():plantCell()
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" stroke-linecap="round" stroke-linejoin="round" class="model" aria-hidden="true">'+defsText+content+'</svg>'
}


// Tight, horizontal view boxes for measurements in the size simulator.
// Ribofuranose in Haworth orientation. N9 and C5′ are on the same face.
function atp(detail){
 const blue='#154e80',purple='#603d92',ink='#233e48'
 const label=(x,y,t,c=ink,s=21)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'" font-family="Arial, sans-serif" font-size="'+s+'" font-weight="bold">'+t+'</text>'
 const vertex=(x,y,t,c)=>dot(x,y,13,'#ffffff')+label(x,y,t,c)
 const weight=detail?4:8
 const base=path('M440 97L398 111L372 75L398 39L440 53L478 31L516 53V97L478 119Z',detail?'#d4ebff':'@blue',blue,weight)+line('M440 53V97',blue,weight)
 const sugar=path('M369 168L345 216H278L254 168L312 144Z',detail?'#e7ddfa':'@unit',purple,weight)+line('M278 216H345',purple,weight+3)
 const link=line('M398 111L369 168',detail?'#b43f22':ink,detail?6:9)
 const chain=line('M254 168L232 108H27',ink,weight)+run(3,i=>sphere(27+58*i,108,23,'@gold','#ae6216',detail?2:4))
 if(!detail)return base+sugar+link+chain+dot(398,111,8,blue)+dot(369,168,8,purple)
 return base+sugar+link+chain+
 line('M432 59V91M398 54L383 75M478 31V14M478 41L502 55M507 92L486 104',blue,3)+
 vertex(398,111,'N',blue)+label(411,120,'9',blue,17)+vertex(398,39,'N',blue)+vertex(516,53,'N',blue)+vertex(478,119,'N',blue)+label(478,3,'NH₂',blue)+
 vertex(312,144,'O',purple)+capsule(209,94,47,28,'#fff','none')+label(232,108,'CH₂',purple)+vertex(183,108,'O',purple)+
 line('M278 216V244M345 216V244',purple,4)+label(278,260,'OH',purple)+label(345,260,'OH',purple)+
 label(390,171,'1′',purple)+label(364,217,'2′',purple,18)+label(258,217,'3′',purple,18)+label(233,172,'4′',purple,18)+label(232,82,'5′',purple)+
 run(3,i=>label(27+58*i,108,'P','#783d04',24))
}
export function scaleArt(key){
 seed=91;deep=false
 const paintDefs=defs()+gradient('red','fbb393 f79c7e e86852 cd392f f46c5b fd9680 da493b 972728').replace('cx=".37" cy=".27" r=".77"','cx=".5" cy=".5" r=".5"')+
 gradient('yolk','fff5a6 ffd451 ffab21 f28314 cb570c')+
 gradient('toad','b69572 705139 382723 1d1b1b')
 const wrap=(view,art)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" stroke-linecap="round" stroke-linejoin="round">'+paintDefs+art+'</svg>'
 if(key==='animal')return wrap('28 19 740 566',animalCell())
 if(key==='mito')return wrap('-97 -44 194 94',mito())
 if(key==='chl')return wrap('-114 -58 228 124',chl())
 if(key==='atom')return wrap('-100 -100 200 200',dot(0,0,99,'@nuc','#9678bb',2)+gloss(0,0,90))
 if(key==='water')return wrap('-100 -70 200 140',sphere(0,-14,55,'@pink','#bf5344',1.5)+[-1,1].map(s=>sphere(65*s,35,34,'@plasma','#69afa7',1.5)).join(''))
 if(key==='atp')return wrap('-2 17 524 212',atp(false))
 if(key==='atpDetail')return wrap('-4 -15 544 300',atp(true))
 if(key==='phage')return wrap('0 0 300 176',run(3,i=>at(202,89,1,0,line('M0 0L47 '+(30+i*25)+'L95 '+(11+i*24),'#4a5391',5)+line('M0 0L47 -'+(30+i*25)+'L95 -'+(11+i*24),'#4a5391',5)))+run(13,i=>oval(102+i*8,89,7,14,'@hydr','#336780',2))+capsule(199,64,12,50,'@blue','#2a5a90')+path('M2 60L53 30L105 60V117L53 147L2 117Z','@unit','#59498d',3)+line('M2 60L53 91L105 60M53 91V147M53 91V30M2 117L53 91L105 117','#f1eeff',2,.8))
 if(key==='red')return wrap('-101 -101 202 202',dot(0,0,99,'@red','#b83a30',2)+oval(0,0,96,96,'none','#ffc0a8',2,.65)+line('M-80-35Q-46-102 27-86','#fff',5,.48)+scatter(0,0,93,93,440,1.2,['#fff0e0','#97251f'],.32))
 if(key==='para'){
  const d='M-243-12C-221-108 64-101 200-51C293-17 226 60 115 79C-36 106-269 72-243-12Z'
  return wrap('-258 -100 516 206',run(128,i=>{let t=i*Math.PI/64;return line('M'+(240*Math.cos(t))+' '+(85*Math.sin(t))+'l'+(13*Math.cos(t+.23))+' '+(13*Math.sin(t+.23)),'#589790',1.6)})+path(d,'@plasma','#398982',4)+path(d,'@grain','#94d5ca',1.6)+scatter(-6,0,212,72,170,3,['#3f9484','#64acab','#f9feff'],.7)+oval(-22,-23,54,27,'@nuc','#7756a0',2)+sphere(26,7,9,'@nbody','#613ca2')+line('M-91 64Q-77 19 42 37T187 25','#439591',10)+line('M-91 64Q-77 19 42 37T187 25','#d4fff9',5)+[-158,146].map(x=>at(x,-14,1,0,run(9,i=>at(0,0,1,i*40,line('M0 0L27 0','#319baf',4)))+sphere(0,0,13,'@vac','#217b93'))).join('')+run(8,i=>sphere(-115+31*i,-53+15*Math.cos(i*2),6+i%3,'@gold','#bb8550')))
 }
 if(key==='egg')return wrap('-100 -100 200 200',dot(0,0,98,'@plasma','#539e9a',2)+dot(0,0,84,'@mat','#d9a266',3)+scatter(0,0,79,79,360,2,['#dfa765','#fff','#bf8362'],.65)+sphere(-18,14,23,'@nuc','#8967b5',2)+sphere(-22,17,7,'@nbody','#735294',1))
 if(key==='frog')return wrap('-100 -100 200 200',dot(0,0,99,'@mat','#806f55',2)+path('M-99 0A99 99 0 0 1 99 0Q6 55-99 0Z','@toad','#43342d',1)+scatter(0,0,95,95,700,1.5,['#fae8bf','#745232'],.35)+gloss(-12,-12,86))
 return wrap('-100 -100 200 200',dot(0,0,99,'@yolk','#c77e23',2)+scatter(0,0,93,93,780,1,['#f47913','#fff8ae'],.38)+line('M-90-21Q-77-74-23-90','#fff8ce',6,.6)+oval(-10,-10,10,7,'#fff5bc','#ffda6a',2)+oval(-10,-10,4,3,'#fffef5'))
}
