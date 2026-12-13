// Approved vector plates. Keep random sequences stable across views.
function microbes(){
const R=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
let seed=457;const random=()=>((seed=seed*16807%2147483647)/2147483647)
const group=(a,attr)=>'<g '+attr+'>'+a+'</g>',at=(x,y,s,r,a)=>group(a,'transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"')
function paint(x){return x.startsWith('@')?'url(#'+x.slice(1)+')':x}
function path(d,c='none',s='none',w=1){return '<path d="'+d+'" fill="'+paint(c)+'" stroke="'+paint(s)+'" stroke-width="'+w+'"/>'}
const L=(d,s,w)=>path(d,'none',s,w)
const E=(x,y,a,b,c,s='none',w=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+paint(c)+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const C=(x,y,r,c,s,w)=>E(x,y,r,r,c,s,w)
const rod=(d,c,w)=>L(d,c,w)+L(d,'#ffffff88',w*.36)
const grads={purple:'f6edff c1a3ec 7654aa',teal:'c4faf6 56bcbe 217576',sky:'f2ffff 99def1 358bba',amber:'fff5c1 ffb656 dd701b',water:'ffffff cfeee7 95d8ca',violet:'f6ddff d19be4 92569a',green:'aacd82 70ac64 326d4a',shell:'ebeaff bcaee8 665798',silver:'f8feff afccd7 547f90'}
const defs='<defs>'+Object.entries(grads).map(([key,col])=>'<radialGradient id="'+key+'" cx=".32" cy=".25" r=".78">'+col.split(' ').map((c,i)=>'<stop offset="'+i*.5+'" stop-color="#'+c+'"/>').join('')+'</radialGradient>').join('')+'</defs>'
function virus(){
 const outer='M600 94L695 143L694 301L600 355L506 301L505 143Z'
 const gap='M552 152L628 128L666 175L650 280L603 321L542 282Z'
 const petal=n=>R(n,i=>at(0,0,1,360*i/n,E(5,0,3.6,3.1,n===5?'@amber':'@purple',n===5?'#955123':'#68559a',.65)))+C(0,0,1.7,'#59447f')
 let shell='<defs><clipPath id="coat">'+path(outer,'white')+'</clipPath><clipPath id="open">'+path(gap,'white')+'</clipPath><g id="hex">'+petal(6)+'</g></defs>'+path(outer,'@shell','#514177',4)
 shell+=group(R(17,i=>R(11,j=>'<use href="#hex" x="'+(510+j*18+(i%2)*9)+'" y="'+(98+i*15.6)+'"/>')),'clip-path="url(#coat)"')
 shell+=path('M505 143L600 94L695 143L603 178Z','#ffffff60')+path('M603 178L695 143L694 301L600 355Z','#40327645')+L('M505 143L603 178L695 143M603 178L600 355M506 301L603 262L694 301','#483771',2)
 shell+=path(gap,'#322858','#e6dcff',6)
 let dna=''
 for(let i=0;i<22;i++){
 let x=561+random()*78,y=141+i*8
 dna+=rod('M'+x+' '+y+'c-76 -39 -56 44 5 15S685 '+(y-28)+' 645 '+(y+12)+'S550 '+(y+45)+' '+x+' '+y,i%2?'#e98050':'#f3b75d',3.5)
 }
 shell+=group(dna,'clip-path="url(#open)"')+L(gap,'#e8dfff',3)+L(outer,'#5d4888',2.5)+[[600,96],[506,143],[694,143],[506,301],[694,301]].map(([x,y])=>at(x,y,1.35,0,petal(5))).join('')
 let neck=R(3,i=>E(600,355+i*8,27+i*3,8,'@teal','#155e66',2))+[-1,1].map(s=>[1,2].map(i=>rod('M'+(600+s*26)+' 365l'+(s*i*23)+' 79','#40777f',4)).join('')).join('')
 let tail=path('M580 377H620V621H580Z','@silver','#3c697b',2)+R(23,i=>R(5,j=>E(579+j*10.4,381+i*10.45+3*Math.sin(j*1.1+i*.7),6.6,6.7,'@sky','#305f81',1.1)))
 let base=path('M558 614L585 607H617L642 614V634L615 645H582L558 634Z','@shell','#57447c',3)+E(600,616,42,9,'@purple','#57447c',2)+R(6,i=>C(565+i*14,629+4*Math.sin(i*.62),8,'@purple','#51477c',1.5))+R(5,i=>at(566+17*i,638,1,22-i*11,path('M-6 0L0 22L6 0Z','@teal','#22555c',2)))+path('M591 642L600 679L609 642Z','@amber','#99521e',2)
 function leg(s,x,y,endX,endY,front){
 const shade=front?'#235f76':'#678f9d',w=front?8:6
 return rod('M'+(600+s*27)+' 628L'+x+' '+y+'L'+endX+' '+endY,shade,w)+C(x,y,7,'@sky',shade,2)+[.43,.68,.89].map(t=>C(x+(endX-x)*t,y+(endY-y)*t,w*.64,'@silver',shade,1.4)).join('')+C(endX,endY,4,shade)
 }
 return leg(-1,525,484,473,676,false)+leg(1,675,484,731,676,false)+leg(-1,398,502,238,714,true)+leg(1,802,502,962,714,true)+leg(-1,454,523,318,785,true)+leg(1,746,523,882,785,true)+tail+base+neck+shell
}
function para(){
 const coords=[[-374,-20,-374,-110,-255,-91,-85,-110],[-85,-110,96,-129,201,-143,302,-82],[302,-82,417,-14,384,81,211,120],[211,120,106,145,30,104,-112,78],[-112,78,-264,50,-374,77,-374,-20]]
 const outline='M-374 -20'+coords.map(p=>'C'+p.slice(2).join(' ')).join('')+'Z'
 const fringe=coords.map((p,j)=>R([38,37,27,30,29][j],i=>{
 let t=i/[38,37,27,30,29][j],u=1-t
 const pos=k=>u*u*u*p[k]+3*u*u*t*p[k+2]+3*u*t*t*p[k+4]+t*t*t*p[k+6]
 const vel=k=>u*u*(p[k+2]-p[k])+2*u*t*(p[k+4]-p[k+2])+t*t*(p[k+6]-p[k+4])
 return at(pos(0),pos(1),.54+random()*.16+(pos(0)>356?.31:0),Math.atan2(vel(1),vel(0))*180/Math.PI-90,rod('M-2 0Q19 -4 32 7','#509c88',4.6)+C(-5,0,3,'#468b7d'))
 })).join('')
 const vac=(x,y,z)=>at(x,y,z,0,R(7,i=>at(0,0,1,i*360/7,path('M13 -4Q30 -11 55 0Q30 11 13 4Z','@amber','#bc671b',1.7)+L('M20 -2L43 0','#ffe4ad',2)))+C(0,0,18,'@amber','#b96118',2.5))
 const food=[[-307,-13,14],[-164,-65,11],[-126,8,12],[-86,-58,15],[-55,29,10],[134,-73,21],[177,83,11],[219,6,16],[285,-21,16]].map(([x,y,r])=>at(x,y,r/17,0,C(0,0,18,'#f6e2fd','#fff',5)+C(0,0,18,'none','#9655ad',1.8)+E(-6,4,5,3,'#96489a')+C(6,7,3,'#c0648a')+at(4,-5,1,33,E(0,0,6,2.7,'#84419e'))+C(-7,-7,2.5,'#c0648a'))).join('')
 const macro='M-45 9C-79-17 -16-102 70-89C112-83 107-35 71-35Q24-36 -2 5Q-25 32 -45 9Z'
 return group('<defs><clipPath id="para">'+path(outline,'white')+'</clipPath><clipPath id="mac">'+path(macro,'white')+'</clipPath></defs>'+fringe+path(outline,'@water','#377d67',9)+at(0,0,.979,0,L(outline,'#ffffff',6))+group(R(730,()=>C(random()*760-377,random()*270-135,random()*2.4+.4,random()<.5?'#5b9e7e65':'#ffffffb0')),'clip-path="url(#para)"')+vac(-220,-18,1.05)+vac(210,-69,.78)+food+path(macro,'@green','#366842',3)+group(R(155,()=>C(random()*162-63,random()*110-86,random()*2.8+.6,'#efffc346')),'clip-path="url(#mac)"')+C(40,-4,16,'@green','#346344',3)+
 path('M-125 74C-10 104 101 146 182 123Q93 87 166 34C214 0 182-2 146 12C66 20 5 72 -125 74Z','@teal','#458679',3)+path('M-78 75C49 84 92 3 193 12Q133 50 117 79Q37 58 -78 75Z','#227d7c','#459a89',2)+R(18,i=>at(4+i*8,59-i*2.4,1,-18,L('M0-4L5 6','#d0ffff',2.5)))+E(145,28,20,12,'@teal','#1b6252',3),'transform="matrix(0 1 1 0 600 480)"')
}
const phage=virus(),cell=para()
return {phage:defs+phage,para:defs+cell}
}
function specimens(){
let seed=1123,r=()=> (seed=seed*16807%2147483647)/2147483647
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const G=(x,y,angle,s)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+s+'</g>'
const p=c=>c.startsWith('@')?'url(#'+c.slice(1)+')':c
const e=(x,y,w,h,c,s='none',n=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+p(c)+'" stroke="'+s+'" stroke-width="'+n+'"/>'
const d=(a,c,s='none',n=1)=>'<path d="'+a+'" fill="'+p(c)+'" stroke="'+s+'" stroke-width="'+n+'"/>'
const grad={mint:'f1ffed 92e1c9 2f978f',sea:'ddfff4 87d6ba 3daba0',w:'fffafa f1ddec b582bb',n:'af83c9 78499c 46266c',g:'fff4f9 d792ae 985488',b:'f4faff 95c3ee 456da8',rim:'bddffa 7896d6 42559a',z:'fbc4cc b5619c 723778',gold:'fff4bf f5ad56 b76448'}
const defs='<defs>'+Object.entries(grad).map(([k,v])=>'<radialGradient id="'+k+'" cx=".37" cy=".27" r=".74">'+v.split(' ').map((c,i)=>'<stop offset="'+[0,.72,1][i]+'" stop-color="#'+c+'"/>').join('')+'</radialGradient>').join('')+'</defs>'
function scatter(n,w,h,f){return rep(n,i=>{let t=r()*6.2832,l=Math.sqrt(r());return G(Math.cos(t)*w*l,Math.sin(t)*h*l,360*r(),f(i))})}
function pill(w,h,c,s,n){return '<rect x="-'+w/2+'" y="-'+h/2+'" width="'+w+'" height="'+h+'" rx="'+h/2+'" fill="'+p(c)+'" stroke="'+s+'" stroke-width="'+n+'"/>'}
seed=902032045
let white=e(0,0,247,247,'@w','#956e9d',5)+e(-1,-2,240,240,'none','#fffaffbb',4)+scatter(970,237,236,i=>e(0,0,1+r()*3,1+r()*2.4,['#bf79a577','#b16b9555','#ffffffaa','#87529a55'][i%4]))+scatter(160,229,229,()=>e(0,0,3+r()*3,3+r()*2,'@g'))
let bridge='M-101 88C-10 98 -88 -104 -16 -67S22 43 122 72'
white+=d(bridge,'none','#472566',13)+d(bridge,'none','#8b5eb3',6)
for(let [x,y,a,w,h] of [[-118,42,17,66,108],[-12,-110,68,62,91],[114,46,-28,72,114]]){
let shape='M0 -101 C68 -107 81 -46 65 4 C48 53 81 93 13 105 C-44 115 -76 63 -74 7 C-72 -49 -68 -97 0 -101Z'
white+=G(x,y,a,'<g transform="scale('+w/74+' '+h/105+')">'+d(shape,'@n','#512b72',4)+scatter(240,53,90,()=>e(0,0,2+r()*7,1+r()*5,r()<.6?'#37205245':'#f3baff35'))+d('M-61 -34 Q-55 -82 -12 -90','none','#f7caff87',5)+'</g>')}
seed=1522810772
const whips=['M-213 -104 C-295 -192 -385 -77 -475 -164 S-606 -214 -687 -167','M-288 -38 C-380 -101 -405 23 -508 -39 S-678 -85 -730 -26','M-276 65 C-371 46 -388 191 -492 123 S-624 85 -682 143','M-92 112 C-188 132 -164 254 -289 217 S-411 224 -456 269','M56 -110 C-18 -150 -7 -251 -132 -222 S-256 -278 -306 -273','M224 -106 C318 -147 262 -240 392 -232 S486 -169 567 -218','M298 13 C399 14 381 -129 495 -94 S570 -6 659 -47','M199 115 C282 118 340 252 434 178 S570 110 645 174']
let bac=pill(594,230,'@mint','#196f68',6)+pill(579,215,'none','#e6fff298',5)+scatter(150,273,94,()=>e(0,0,1+r()*4,2,r()<.5?'#ffffff80':'#26735f40'))+d('M-266 -49 Q-238 -94 -178 -94 H42','none','#ffffffad',8)
bac=whips.map(a=>d(a,'none','#206f72',8)+d(a,'none','#79d7bb',3)).join('')+bac
const boundary='M-255 14 C-254 -35 -225 -51 -223 -92 S-169 -187 -122 -193 C-91 -197 -84 -223 -45 -217 C42 -201 50 -265 110 -252 C141 -246 123 -211 169 -221 C221 -233 215 -191 248 -172 C275 -156 324 -167 312 -127 C305 -104 262 -97 276 -72 C317 -16 238 -37 227 16 C219 56 249 78 208 123 S179 180 121 182 C71 183 80 219 15 216 C-37 213 -47 239 -108 211 Q-126 203 -164 201 C-232 196 -204 139 -239 116 C-295 81 -253 53 -255 14Z'
white='<defs><clipPath id="edge">'+d(boundary,'white')+'</clipPath></defs>'+d(boundary,'@w','#885d96',5)+'<g clip-path="url(#edge)"><g opacity=".25" transform="scale(.88)">'+white.replace(/^(<ellipse[^>]+>){2}/ ,'')+'</g>'+d(boundary,'none','#ffffffaa',16)+d('M60 -195 Q128 -178 152 -128 T249 -61 Q295 -42 272 -87 L315 -136 L283 -192 L213 -261 L91 -267Z','#ffffff36')+'</g>'+d(boundary,'none','#895e99',5)
const contour='M-145 -55 C-151 -86 -110 -117 -78 -128 C-52 -143 -65 -210 -38 -261 C-28 -282 -16 -274 -16 -251 C-20 -171 -6 -159 32 -151 C88 -141 81 -103 134 -138 C173 -164 202 -193 214 -181 C229 -166 161 -113 147 -71 C136 -40 170 -19 163 28 C161 59 217 68 247 95 C259 108 244 114 221 109 C132 85 135 110 97 137 Q65 159 46 157 C20 163 52 224 30 269 C22 286 10 271 9 247 C5 205 -20 147 -59 147 C-90 142 -108 117 -141 140 C-170 158 -225 198 -233 178 C-239 159 -147 109 -151 71 Q-171 34 -157 5 C-148 -30 -214 -40 -252 -85 C-268 -107 -244 -106 -216 -91 Q-156 -35 -145 -55Z'
let plate=d(contour,'@b','#405990',5)+'<g transform="scale(.965)">'+d(contour,'none','#ffffffa0',4)+'</g>'+scatter(420,143,137,()=>e(0,0,r()*3,2,r()<.55?'#fffaffaa':'#34569555'))
for(let [x,y,a] of [[75,-75,24],[-94,62,-111]])plate+=G(x,y,a,d('M-32 10 C-15 -21 -23 -96 1 -113 C25 -123 4 -37 27 8','@b','#4e6ca4',4)+d('M-14 -28 Q-9 -93 3 -104','none','#ffffffb5',5))
return {ecoli:defs+bac,platelet:defs+plate,neutrophil:defs+white}
}
const micro=microbes()
let blood
const frames={para:[600,480,.70],phage:[600,440,.79],cilia:[643,167,2.6],waterV:[582,260,2.6],macro:[565,508,2.55],groove:[590,557,1.65],capsid:[600,229,1.83],sheath:[600,557,1.02]}
export function position(key,x,y){
 const [cx,cy,k]=frames[key]
 return [400+(x-cx)*k,300+(y-cy)*k]
}
const svg=(box,body)=>'<svg class="model" style="overflow:hidden" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
export function observation(type,id,points){
 const key=id||type,[cx,cy,k]=frames[key]
 const targets=points.map(([name,x,y])=>'<circle data-spot="'+name+'" cx="'+x+'" cy="'+y+'" r="'+(id?17:28)+'" fill="transparent" cursor="pointer"/>').join('')
 return svg('0 0 800 600','<g transform="translate(400 300) scale('+k+') translate('+(-cx)+' '+(-cy)+')">'+micro[type]+targets+'</g>')
}
export function sizeImage(key){
 if(micro[key]){
  const para=key==='para'
  return svg(para?'64 -760 840 320':'65 -980 750 760','<g transform="rotate(-90)">'+micro[key]+'</g>')
 }
 const box={ecoli:'-770 -305 1470 610',platelet:'-280 -300 560 600',neutrophil:'-298 -277 640 530'}[key]
 if(box){blood??=specimens();return svg(box,blood[key])}
}
