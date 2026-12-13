'use strict';
// Original cross-section drawings. Each membrane is abbreviated as one outline.
const C=id=>D[id][2], ink='#303840';
const P=(d,f='none',a='')=>'<path d="'+d+'" fill="'+f+'" '+a+'/>';
const E=(x,y,rx,ry,f,a='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" '+a+'/>';
const R=(x,y,w,h,rad,f,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+f+'" '+a+'/>';
const G=(x,y,s,v,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+s+')">'+v+'</g>';
const T=(x,y,t,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+t+'</text>';
const S=(v,w=720,h=470)=>'<svg xmlns="http://www.w3.org/2000/svg" class="diagram" viewBox="0 0 '+w+' '+h+'" stroke="'+ink+'" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-label="学習用模式図" role="group">'+v+'</svg>';
const dots=(pts,r=1.7,f=C('rib'))=>pts.map(([x,y])=>E(x,y,r,r,f,'stroke="none"')).join('');
const pts=(n,rx,ry)=>Array.from({length:n},(_,i)=>[Math.cos(i*2.39996)*rx*Math.sqrt((i+.5)/n),Math.sin(i*2.39996)*ry*Math.sqrt((i+.5)/n)]);
const tub=(d,w=10,f=C('ser'))=>P(d,'none','stroke="'+ink+'" stroke-width="'+(w+2.5)+'"')+P(d,'none','stroke="'+f+'" stroke-width="'+w+'"');
const ribDots=(xs,y)=>dots(xs.map(x=>[x,y]),2.1);
const arc=(r,a,b)=>{const q=t=>[r*Math.cos(t*Math.PI/180),r*Math.sin(t*Math.PI/180)];return 'M'+q(a).join(' ')+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+q(b).join(' ')};
function nucleus(){
let v=P('M-52 -14A54 54 0 1 0 -37 -39C-58 -61 -78 -53 -84 -34Q-91 -10 -52 -14Z',C('ser'));
v+=E(0,0,47,47,'#e8dff4');
v+=['M-37 -13C-25 -38 -9 -19 -21 -6S-6 16 -4 -1S12 -34 27 -23','M-32 19C-39 34 -12 38 -13 19S11 5 13 23S37 33 37 8','M-6 -37Q10 -22 22 -36M-37 6Q-19 2 -30 -12M26 -10Q41 -4 29 12'].map(d=>P(d,'none','stroke="#8064A2" stroke-width="2"')).join('');
v+=dots([[-87,-32],[-83,-46],[-74,-54],[-61,-56],[-81,-13],[-69,-10]],2.1);
for(const a of [25,80,145,265,320])v+='<g transform="rotate('+a+')">'+P('M44 -2H57V2H44Z','#f7f6f0','stroke="none"')+P('M47 -2H54M47 2H54','none','stroke-width="1.8"')+'</g>';
return v;
}
function mito(){
return P('M-51 0C-53 -23 -28 -31 6 -28C38 -28 55 -14 53 5C50 28 22 32 -12 28C-39 26 -51 17 -51 0Z',C('mito'))+
P('M-44 0C-45 -14 -32 -20 -23 -21L-20 6Q-18 15 -13 6L-15 -21Q-7 -23 0 -22L3 10Q5 19 10 10L8 -22Q17 -22 23 -19L20 -1Q18 9 24 10Q29 9 30 -1L33 -15Q46 -7 45 5Q42 17 31 19L29 3Q27 -4 23 4L23 22Q15 24 8 23L6 14Q3 8 -1 16L-2 23Q-10 24 -17 21L-18 13Q-22 7 -26 13L-27 18Q-42 13 -44 0Z','#fff0dd')+
E(-33,-4,5,3,'none','stroke="#8064A2" stroke-width="1.4"')+dots([[-35,8],[-5,-9],[14,15],[36,6]],1.2);
}
function chloroplast(){
let v=E(0,0,57,32,C('chl'))+E(0,0,50,26,'#e6f2e3');
for(let y of [-15,-10,0,5])for(let x of [-30,0,30])v+=R(x-11,y,22,4,2,'#a4cda6');
v+=P('M-41 -5H-19Q-17 -5 -17 -4H-13Q-13 -5 -11 -5H11Q13 -5 13 -4H17Q17 -5 19 -5H41Q44 -5 44 -3Q44 -1 41 -1H19Q17 -1 17 -2H13Q13 -1 11 -1H-11Q-13 -1 -13 -2H-17Q-17 -1 -19 -1H-41Q-44 -1 -44 -3Q-44 -5 -41 -5Z','#a4cda6');
v+=E(19,17,12,5,'#f8f5dc')+E(-29,15,5,3,'none','stroke="#8064A2"')+dots([[0,16],[-15,19],[39,8]],1.1);return v;
}
function rough(){
let v='';
for(let i=0;i<4;i++){let y=-22+i*14;v+=P('M-54 '+y+' C-27 '+(y-12)+' 8 '+(y-7)+' 46 '+(y-2)+' Q55 '+(y+2)+' 48 '+(y+6)+' C10 '+(y+2)+' -23 '+(y-4)+' -53 '+(y+7)+' Q-61 '+(y+4)+' -54 '+y+'Z',C('rer'));
v+=dots(Array.from({length:9},(_,j)=>[-51+j*12,y-4-7*Math.sin(j*Math.PI/8)]),2.2);}
return v;
}
function smooth(){
let v='';for(const d of ['M-53 10Q-39 -13 -26 0T0 0T26 0T53 -12','M-35 -3Q-30 -28 -8 -21T15 -8Q28 -18 40 -25','M-12 5Q-5 30 19 19T47 19','M17 -7Q35 8 26 22'])v+=tub(d,8);return v;
}
function golgi(){
let v='';for(let i=0;i<5;i++){let y=-27+i*13,x=44-i*3;v+=P('M-'+x+' '+y+' Q0 '+(y+28)+' '+x+' '+y+' Q'+(x+8)+' '+(y+4)+' '+x+' '+(y+10)+' Q0 '+(y+39)+' -'+x+' '+(y+10)+' Q-'+(x+8)+' '+(y+4)+' -'+x+' '+y+'Z',C('gol'))}
return v+E(-59,-20,7,6,C('ves'))+E(59,-8,5,5,C('ves'))+E(43,46,8,7,C('ves'))+E(-26,48,6,6,C('ves'));
}
function organ(id){
const c=C(id);switch(id){
case 'nuc':return nucleus();
case 'nucleolus':return P('M-17 -2Q-21 -15 -6 -19Q7 -23 16 -11Q25 4 14 16Q-3 24 -15 13Q-22 5 -17 -2Z',c)+dots(pts(16,13,12),1.3,'#b7a1d0');
case 'mito':return mito();case 'chl':return chloroplast();case 'rer':return rough();case 'ser':return smooth();case 'gol':return golgi();
case 'rib':return P('M-12 -2Q-18 -10 -9 -16Q3 -24 13 -14Q20 -9 13 -1Z',c)+P('M-10 2Q0 -2 10 2Q15 8 7 12Q-7 15 -12 7Z','#637d9b');
case 'lys':return E(0,0,20,19,c)+P('M-12 4l6 -10 7 6 -3 10Z','#f9eac1')+dots([[-8,-9],[9,-7],[12,5],[-4,11]],2.1,'#8a703d');
case 'per':return E(0,0,17,16,c)+dots(pts(12,12,11),1.6,'#718641');
case 'ves':return E(0,0,12,12,'#f6dce3')+dots([[-3,-2],[3,3]],2,'#a64f70');
case 'cent':return R(-20,-8,37,16,3,c)+P('M-17 -4H12M-17 0H12M-17 4H12')+E(-20,0,3,8,c)+R(8,-27,16,38,3,c)+P('M12 -24V8M16 -24V8M20 -24V8')+E(16,-27,8,3,c);
case 'dna':return P('M-76 -4C-88 -40 -30 -50 -15 -22S-45 25 -5 33S64 22 72 -7S35 -43 13 -25S43 14 4 8S-50 -13 -47 12S-2 49 37 28S85 -15 41 -28S-26 -42 -55 -24S-88 14 -76 -4Z','none','stroke="#8064A2" stroke-width="3"');
case 'plasmid':return E(0,0,12,8,'none','stroke="#8064A2" stroke-width="2.5"');
case 'flag':return P('M0 0Q13 -19 24 0T48 0T72 0T96 0','none','stroke="#8494A7" stroke-width="3"');
case 'pd':return R(-12,-4,24,8,1,c)+P('M-12 0H12','none','stroke="#f7f6f0"');
case 'vac':return E(0,0,57,35,c);
case 'cytoSk':return P('M-45 -30Q-10 -15 45 30M-45 15Q-4 0 45 -20M-25 35Q3 -5 15 -35','none','stroke="#8494A7" stroke-width="2.4"');
default:return E(0,0,25,15,c);
}}
const at=(id,x,y,s=1,a=0)=>G(x,y,s,organ(id),a);
const animalEdge='M96 230C88 142 136 76 239 57C348 29 469 54 548 114C610 161 629 247 586 315C543 387 448 422 326 414C220 420 123 372 102 308Q87 266 96 230Z';
const plantEdge='M85 72Q87 53 110 52L609 52Q632 54 636 76L639 389Q637 414 612 415L108 418Q83 416 83 390Z';
function cellArt(t,opt={}){
let items=[],add=(id,v,x,y)=>items.push({id,v,x,y}), edge=(d,c)=>P(d,'none','stroke="'+ink+'" stroke-width="6"')+P(d,'none','stroke="'+c+'" stroke-width="3"');
if(t==='animal'){
add('cyto',P(animalEdge,C('cyto')),200,340);
add('cytoSk',P('M390 193Q468 112 553 146M390 193Q510 214 584 295M390 193Q412 350 506 368M390 193Q274 312 154 295M390 193Q340 100 292 70M128 256Q139 334 224 376M137 175Q159 110 222 92','none','stroke="#8494A7" stroke-width="2.2"'),510,324);
add('mem',edge(animalEdge,C('mem')),582,320);
add('nuc',at('nuc',291,204,1.32),279,177);
add('nucleolus',at('nucleolus',296,215,1.05),296,215);
// ER connection drawn from the outer nuclear envelope. One continuous lumen.
add('rer',G(291,204,1.32,P('M-51 -18C-77 -34 -87 -60 -48 -70C-15 -80 26 -72 45 -60L42 -53C12 -67 -23 -67 -44 -62C-74 -51 -68 -32 -49 -24Z',C('rer'))+P('M-66 -25C-94 -47 -84 -80 -48 -87Q-2 -100 47 -77L44 -70Q-5 -91 -46 -79C-75 -72 -84 -49 -62 -32Z',C('rer'))+dots([[-74,-35],[-80,-51],[-75,-68],[-59,-82],[-40,-90],[-20,-94],[0,-95],[20,-91],[39,-82]],2.1))+at('rer',199,244,.70,-70),234,102);
add('ser',tub('M350 130Q381 118 397 142T433 140M397 142Q401 106 430 111T460 97M433 140Q463 151 462 178',9),426,140);
add('cent',at('cent',392,199,.85,12),392,199);
add('gol',at('gol',467,269,1.03,-20),469,270);
add('mito',at('mito',150,205,.56,-70)+at('mito',334,346,.77,13)+at('mito',543,207,.68,60)+at('mito',231,333,.63,-18),334,346);
add('lys',at('lys',545,315,.83),545,315);add('per',at('per',180,300,.73),180,300);
add('ves',at('ves',525,274,.63)+at('ves',433,329,.55)+at('ves',490,190,.55),525,274);
add('rib',dots([[160,242],[148,260],[177,226],[224,288],[244,302],[368,285],[380,302],[489,113],[509,128],[521,146],[525,158],[415,369],[398,352],[302,96],[317,92],[324,105]],2.3),509,128);
}else if(t==='plant'){
add('wall',P(plantEdge,C('wall'))+P('M92 79L629 78M91 393L630 392','none','stroke="#a2b99b" stroke-width="2"'),85,250);
const p='M102 84Q103 72 119 72H600Q617 72 619 88L620 381Q620 398 600 398L120 399Q103 399 103 380Z';
add('cyto',P(p,C('cyto')),120,240);add('cytoSk',P('M116 174Q123 139 149 129M226 333Q245 359 306 368M555 132Q572 154 575 175M555 271Q567 278 585 278M336 102Q399 102 467 103','none','stroke="#8494A7" stroke-width="2"'),245,353);add('mem',edge(p,C('mem')),102,260);
add('vac',P('M272 135Q290 112 332 111L505 113Q543 117 550 155L552 302Q551 349 515 357L293 357Q249 351 248 312L249 170Q250 146 272 135Z',C('vac')),420,238);
add('nuc',at('nuc',184,246,.86),174,228);add('nucleolus',at('nucleolus',190,248,.72),190,248);
add('rer',G(184,246,.86,P('M-49 -23Q-80 -38 -57 -61Q-25 -86 28 -68L26 -61Q-21 -78 -49 -56Q-68 -38 -46 -29Z',C('rer'))+dots([[-62,-57],[-46,-71],[-26,-78],[-7,-77],[15,-73]],2.2)),162,189);
add('ser',tub('M206 188Q220 173 233 187T239 217M233 187Q240 164 253 166',6),234,187);
add('chl',at('chl',159,109,.65,10)+at('chl',338,89,.64,0)+at('chl',536,90,.60,-8)+at('chl',586,205,.62,88)+at('chl',419,377,.58,-4)+at('chl',166,367,.64,14),338,89);
add('mito',at('mito',208,144,.56,-15)+at('mito',585,310,.59,82)+at('mito',268,377,.54,0),208,144);
add('gol',at('gol',180,312,.58,12),180,312);
add('per',at('per',579,356,.65),579,356);
add('ves',at('ves',224,320,.48),224,320);
add('rib',dots([[121,185],[130,205],[214,275],[228,288],[567,143],[577,158],[563,265],[305,374],[318,385],[493,383]],2.2),577,158);
add('pd',at('pd',93,179,.85)+at('pd',628,280,.85),93,179);
}else{
const w='M95 235C95 158 150 122 217 122H475C550 122 581 169 581 235S546 347 475 347H217C150 347 95 310 95 235Z', p='M111 235C111 170 157 139 217 139H475C536 139 565 177 565 235S535 330 475 330H217C157 330 111 300 111 235Z';
add('wall',P(w,C('wall'))+P('M220 128H470M220 340H470','none','stroke="#a2b99b" stroke-width="2" stroke-dasharray="6 4"'),95,235);add('cyto',P(p,C('cyto')),160,229);add('mem',edge(p,C('mem')),111,235);
add('dna',at('dna',333,235,1.66),330,235);
add('plasmid',at('plasmid',202,190,1.05,-20)+at('plasmid',470,284,.85,25),202,190);
add('rib',dots([[154,204],[165,254],[189,281],[211,260],[233,163],[260,182],[300,163],[338,160],[381,174],[445,165],[484,178],[521,210],[512,248],[490,315],[422,312],[375,305],[318,309],[267,307],[242,286],[160,229],[530,270]],3),484,178);
add('flag',E(558,235,11,9,'#8494A7')+R(559,230,21,10,2,'#8494A7')+P('M580 235Q590 225 596 244T631 248T666 248T701 248','none','stroke="#8494A7" stroke-width="4"'),650,246);
}
let v=items.map(o=>{let dim=opt.selected&&opt.selected!==o.id&&!['cyto','wall','mem','rer','ser','nuc'].includes(o.id);let active=opt.interactive!==false;return '<g class="part '+(dim?'dim':'')+' '+(opt.selected===o.id?'selected':'')+'" '+(active?'data-part="'+o.id+'" tabindex="0" role="button" aria-label="'+D[o.id][0]+'"':'')+'>'+o.v+'</g>'}).join('');
if(opt.selected&&opt.label!==false){const o=items.find(a=>a.id===opt.selected);if(o){let tx=o.x<360?18:702,anchor=o.x<360?'start':'end',ty=o.y<235?24:450;v+=P('M'+o.x+' '+o.y+'L'+o.x+' '+(ty+(ty===24?7:-17))+'H'+(o.x<360?22:698),'none','stroke="#303840" stroke-width="1.2" pointer-events="none"')+E(o.x,o.y,3,3,'white','pointer-events="none"')+T(tx,ty,D[o.id][0],'font-size="16" text-anchor="'+anchor+'" paint-order="stroke" style="stroke:white;stroke-width:4px;stroke-linejoin:round" pointer-events="none"')}}
return S(v);
}
// Detail diagram: one numbered target per feature, labels in a separate column.
function detailArt(id){
let v='', labels=[], set=(a)=>labels=a;
if(id==='nuc'){
v=at('nuc',250,215,2.45)+at('nucleolus',260,230,2.1);
set([['外核膜',250,83,-30,-20],['内核膜',250,100,32,-12],['核膜孔',362,267],['クロマチン',174,190],['核小体',260,230],['外核膜と小胞体の連続部',122,181],['小胞体内腔',67,137]]);
}else if(id==='mito'){
v=at(id,220,211,3.45);set([['外膜',220,114,-28,-22],['内膜（境界部）',220,135,32,-15],['膜間腔',208,123,-54,4],['クリステ（内膜のひだ）',230,245],['マトリックス',176,207],['ミトコンドリアDNA',106,197]]);
}else if(id==='chl'){
v=at(id,220,210,3.25);set([['外包膜',220,106,-35,-20],['内包膜',220,126,30,-12],['ストロマ',220,155],['グラナ（積層）',123,174],['チラコイド膜',220,178],['グラナ間の膜（連結部）',269,200],['デンプン粒',282,265],['包膜間の空間',205,116,-58,4],['チラコイド内腔',318,207,44,23]]);
}else if(id==='rer'||id==='ser'){
v=G(185,190,2.1,rough())+G(365,205,1.35,smooth())+tub('M285 196Q308 194 323 203',11);set([['粗面小胞体の膜',110,147],['内腔',174,183],['細胞質側のリボソーム',159,135],['粗面・滑面の連続部',306,198],['滑面小胞体の管',365,205]]);
}else if(id==='gol'){
v=at(id,225,190,2.9)+P('M105 70H340M105 70l12 -6m-12 6l12 6','none','stroke="#8064A2" stroke-width="2"')+T(225,55,'小胞体から受け取る方向','text-anchor="middle" font-size="13"')+T(225,390,'送り出し側（細胞膜などへ）','text-anchor="middle" font-size="13"');set([['cis側（受け取り側）',225,150],['扁平な袋（シス槽）',225,222],['trans側（送り出し側）',225,289],['輸送小胞',350,323]]);
}else if(id==='mem'){
v=Array.from({length:13},(_,i)=>{let x=43+i*28;return E(x,145,8,8,C(id))+E(x,222,8,8,C(id))+P('M'+(x-3)+' 153v25m6 -25v25M'+(x-3)+' 214v-25m6 25v-25')}).join('')+R(181,127,42,115,15,'#C4B5E3')+P('M202 139V231','none','stroke="white" stroke-width="5"');set([['親水性頭部',71,145],['疎水性尾部',99,177],['膜タンパク質',202,180]]);
}else if(id==='vac'){
v=P('M58 106Q58 78 91 78H356Q390 78 390 112V309Q390 339 356 339H91Q58 339 58 309Z',C(id));set([['液胞膜（一重膜）',220,78],['細胞液',221,210]]);
}else if(id==='wall'){
v=R(52,93,340,65,2,C(id))+Array.from({length:6},(_,i)=>P('M60 '+(102+i*9)+'Q175 '+(95+i*9)+' 385 '+(105+i*9),'none','stroke="#a6bc9c"')).join('')+R(52,158,340,8,1,C('mem'))+R(52,166,340,130,1,C('cyto'));set([['細胞壁（模式的な層）',180,130],['細胞膜',180,162],['細胞質基質',180,240]]);
}else if(id==='rib'){
v=at(id,220,193,7)+P('M83 195H354','none','stroke="#8064A2" stroke-width="3"');set([['大サブユニット',220,120],['小サブユニット',220,250],['mRNA',340,195]]);
}else if(id==='pd'){
v=R(170,70,100,255,2,C('wall'))+R(163,70,7,255,1,C('mem'))+R(270,70,7,255,1,C('mem'))+R(153,190,134,20,2,C('mem'))+P('M153 200H287','none','stroke="#f7f6f0" stroke-width="8"');set([['細胞壁',220,110],['細胞膜',166,125],['連絡通路',220,200]]);
}else if(id==='flag'){
v=R(80,100,20,180,2,C('wall'))+R(62,100,8,180,1,C('mem'))+E(80,190,25,12,'#8494A7')+P('M80 190H130Q150 190 150 213T185 223T240 223T295 223T350 223','none','stroke="#8494A7" stroke-width="7"');set([['基部',80,190],['フック',147,202],['繊維',285,223]]);
}else if(id==='cyto'){
v=R(65,90,310,220,4,C(id))+G(220,200,1,dots(pts(35,135,90),3,'#8DB9D8'));set([['細胞質基質',220,170],['溶けた成分の模式表現',267,220]]);
}else{
let sc={nucleolus:5,lys:5,per:5,ves:7,cent:4,dna:2.1,plasmid:6,cytoSk:3}[id]||3;v=at(id,220,200,sc);
let targets={nucleolus:[['膜のない核小体',220,200]],lys:[['一重膜',220,105],['分解される物質・酵素',190,200],['内腔',252,238]],per:[['一重膜',220,120],['酸化酵素など',220,200]],ves:[['一重膜',220,116],['積荷',241,221]],cent:[['中心小体',194,200],['もう一方の中心小体',284,139]],dna:[['染色体DNA（核膜なし）',190,152]],plasmid:[['環状DNA',220,152]],cytoSk:[['繊維状構造',220,200]]};set(targets[id]||[]);
}
v+=labels.map(([l,x,y,dx=0,dy=0],i)=>{let yy=31+i*Math.min(51,360/Math.max(1,labels.length-1)),cx=x+dx,cy=y+dy;return (dx||dy?P('M'+x+' '+y+'L'+cx+' '+cy,'none','stroke-width="1.1"')+E(x,y,2,2,'white','stroke-width="1"'):'')+E(cx,cy,8,8,'white','stroke-width="1.3"')+T(cx,cy+4,String(i+1),'text-anchor="middle" font-size="11" font-weight="700"')+E(456,yy,10,10,'#edf3eb')+T(456,yy+4,String(i+1),'text-anchor="middle" font-size="11"')+T(474,yy+4,l,'font-size="13"')}).join('');
return S(v,720,420).replace('stroke-width="1.7"','stroke-width="1.1"');
}
// A common physical scale within each panel; small objects become visible on the next panel.
function sizeArt(){
const row=(heading,desc,shapes,w=720,h=275)=>'<section class="panel sizepanel"><h3>'+heading+'</h3><p class="muted">'+desc+'</p>'+S(shapes,w,h)+'</section>';
const label=(x,y,s)=>T(x,y,s,'font-size="14" text-anchor="middle"');
let a=R(26,26,300,185,20,C('wall'))+R(32,32,288,173,16,C('cyto'))+R(100,52,174,131,24,C('vac'))+at('nuc',75,137,.37)+at('chl',75,65,.27)+at('chl',288,178,.27)+E(419,118,50,46,C('cyto'),'stroke="#568F91" stroke-width="2.5"')+at('nuc',412,115,.37)+at('mito',443,139,.14)+R(530,114,10,5,2,C('wall'))+label(176,238,'植物細胞 60 µm')+label(419,238,'動物細胞 20 µm')+label(565,150,'細菌 2 µm');
let b=E(125,110,64,64,C('nuc'))+at('nucleolus',125,110,.8)+at('chl',295,110,48/57)+at('mito',445,110,24/52)+R(546,102,32,16,8,C('wall'))+label(125,202,'核 8 µm')+label(295,202,'葉緑体 6 µm')+label(445,202,'ミトコンドリア 3 µm')+label(570,202,'細菌 2 µm');
let c=at('rib',170,114,100/36)+label(170,215,'リボソーム 25 nm')+Array.from({length:9},(_,i)=>{let x=380+i*24;return E(x,101,4,4,C('mem'))+E(x,125,4,4,C('mem'))+P('M'+(x-2)+' 105v8m4 -8v8M'+(x-2)+' 121v-8m4 8v-8')}).join('')+label(476,215,'細胞膜の厚さ 8 nm');
return row('細胞レベル','同じ縮尺。細菌は小さな桿状に見えます。',a,720,260)+row('細胞小器官レベル','同じ縮尺。細胞レベルより3.2倍拡大。',b,720,230)+row('分子・膜レベル','同じ縮尺。膜は厚さのみを比較し、横方向は任意です。',c,720,235);
}
