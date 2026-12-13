'use strict';
// Original sectional drawings: each membrane is a boundary, except molecular close-ups.
// All paths are vector artwork; per-organelle SVG groups are also the interaction regions.
const V3={
  line:'#303840', nu:'#C4B5E3', chrom:'#8064A2', nucfill:'#eee8f5',
  er:'#8DB9D8', erfill:'#dcebf4', mito:'#F2B179', matrix:'#fff0dd',
  chl:'#83B88A', stroma:'#e6f2e3', thyl:'#76a880', cyto:'#F7F6F0',
  om:'#8c9db5', peri:'#eef1f6', pg:'#63805A', mem:'#568F91'
};
const vPath=(d,f='none',a='')=>P(d,f,a);
const vGroup=(x,y,s,v,ang=0)=>G(x,y,s,v,ang);
const vDot=(x,y,r=1.7,f=C('rib'))=>E(x,y,r,r,f,'stroke="none"');
const vRib=(x,y,s=1,ang=0)=>G(x,y,s,P('M-3.6 0Q-4 -3 0 -3.4Q4 -3 4 0L2.8 1H-2.8Z',C('rib'),'stroke="none"')+P('M-2.6 1Q0 .1 2.6 1Q3.1 3 -1 3Q-3 2.8 -2.6 1Z',C('rib'),'stroke="none"'),ang);
const circlePoint=(r,a)=>[+(r*Math.cos(a*Math.PI/180)).toFixed(2),+(r*Math.sin(a*Math.PI/180)).toFixed(2)];
const arcPart=(r,a,b)=>{const p=circlePoint(r,a),q=circlePoint(r,b);return 'M'+p.join(' ')+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+q.join(' ')};
const ringArcs=(r,gaps)=>{let a=gaps[0][1],v='';for(let i=1;i<=gaps.length;i++){let b=gaps[i%gaps.length][0]+(i===gaps.length?360:0);v+=P(arcPart(r,a,b),'none','stroke-width="1.5"');a=gaps[i%gaps.length][1]+(i===gaps.length?360:0)}return v};
function vNuc(){
 const gaps=[[22,29],[92,99],[155,162],[221,228],[283,290],[334,341]];
 let v=E(0,0,61,61,V3.erfill,'stroke="none"')+E(0,0,53,53,V3.nucfill,'stroke="none"');
 // Nuclear interior contains chromatin fibers (not individually resolved chromosomes).
 const fibers=['M-39 -9C-46 -24 -24 -41 -12 -32S-26 -9 -12 -3S12 -22 6 -32','M-40 5C-31 -6 -25 11 -31 20S-16 39 -4 32S-8 18 2 13','M7 -43C21 -38 9 -25 23 -23S43 -37 40 -10S26 4 34 14','M-3 41C11 29 31 42 39 27S26 17 18 23','M-34 -30Q-25 -47 -12 -44M-46 15Q-43 33 -28 37M39 -23Q49 -14 45 1'];
 v+=fibers.map((d,i)=>P(d,'none','stroke="'+(i<4?'#987eaf':'#b6a3ce')+'" stroke-width="'+(i<4?2.2:1.6)+'"')).join('');
 v+=ringArcs(53,gaps);
 // Outer nuclear envelope is open at top where ER lumen branches (270°).
 v+=ringArcs(61,[[22,29],[92,99],[155,162],[221,228],[260,280],[283,290],[334,341]]);
 for(const [a,b] of gaps){const m=(a+b)/2;v+='<g transform="rotate('+m+')">'+P('M51 -4L63 -4L63 4L51 4Z',V3.cyto,'stroke="none"')+P('M53 -4Q57 -2 61 -4M53 4Q57 2 61 4','none','stroke="#5e4a76" stroke-width="2"')+R(51,-6,12,3,1,V3.nu,'stroke-width=".7"')+R(51,3,12,3,1,V3.nu,'stroke-width=".7"')+'</g>'}
 return v;
}
function vNucleolus(){return P('M-19 -5C-20 -17 -6 -24 7 -20S24 -7 21 7S7 23 -8 19S-24 7 -19 -5Z',V3.chrom)+dots(pts(27,16,15),1.1,'#c4b5e3')+P('M-12 -6Q-6 -13 2 -10T12 -3M-11 8Q1 14 10 6','none','stroke="#a68dbf" stroke-width="2"')}
function vER(){
 // A connected lumen network. All outlines drawn first, then lumen strokes:
 // connections are open, and there are no artificial end walls at branches.
 const roughs=['M-10 -60Q-12 -76 -38 -82C-77 -88 -100 -64 -105 -36Q-109 -12 -91 7',
 'M-38 -82Q-13 -99 22 -91C54 -85 78 -68 83 -41',
 'M-105 -36Q-124 -57 -110 -83C-94 -112 -45 -119 -7 -113',
 'M-91 7Q-104 30 -79 48Q-66 58 -48 65',
 'M-110 -83Q-125 -112 -90 -128C-64 -140 -34 -139 -18 -132',
 'M22 -91Q48 -110 80 -94Q106 -77 107 -58'];
 const smooths=['M83 -41Q102 -26 115 -43Q128 -62 150 -44Q170 -26 150 -12Q134 -1 149 17',
 'M115 -43Q111 -71 137 -80Q164 -91 175 -64',
 'M150 -12Q183 -18 190 5Q196 29 173 41',
 'M149 17Q126 34 142 51Q155 67 178 55',
 'M137 -80Q145 -107 175 -101'];
 let v=roughs.map(d=>P(d,'none','stroke="'+V3.line+'" stroke-width="12"')).join('')+smooths.map(d=>P(d,'none','stroke="'+V3.line+'" stroke-width="9"')).join('');
 v+=roughs.map(d=>P(d,'none','stroke="'+V3.erfill+'" stroke-width="9"')).join('')+smooths.map(d=>P(d,'none','stroke="'+V3.erfill+'" stroke-width="6.5"')).join('');
 // Ribs are placed on the cytosolic faces of selected cisternal cross sections.
 const ribPoints=[[-43,-89],[-55,-90],[-67,-87],[-78,-81],[-88,-73],[-97,-63],[-104,-51],[-112,-38],[-112,-24],[-105,-10],[-88,15],[-96,32],[-87,44],[-76,54],[-64,60],[-50,70],[-6,-121],[-20,-123],[-33,-123],[-46,-123],[-60,-120],[-72,-116],[-84,-110],[-95,-101],[-115,-90],[-121,-77],[-124,-64],[-121,-51],[-28,-138],[-41,-143],[-55,-143],[-70,-141],[-83,-137],[-97,-131],[-109,-120],[9,-98],[22,-98],[36,-96],[48,-91],[60,-86],[70,-78],[80,-69],[88,-56],[90,-43],[46,-109],[59,-108],[73,-104],[87,-96],[99,-85],[108,-72]];
 return {rough:v.split('___')[0],ribs:ribPoints.map(([x,y])=>vRib(x,y,.77)).join(''),roughPaths:roughs,smoothPaths:smooths};
}
function vERParts(){
 const e=vER(),r=e.roughPaths,s=e.smoothPaths;
 // Draw full network in one group to preserve junctions; transparent overlaid paths
 // identify the smooth region separately, without drawing another boundary.
 const art=e.rough+e.ribs;
 return {art,roughHit:r.map(d=>P(d,'none','stroke="transparent" stroke-width="17" pointer-events="stroke"')).join(''),smoothHit:s.map(d=>P(d,'none','stroke="transparent" stroke-width="15" pointer-events="stroke"')).join(''),smoothOverlay:s.map(d=>P(d,'none','stroke="#BAD7E8" stroke-width="6" pointer-events="none"')).join('')};
}
function vMito(variant=0){
 let outer=variant===1?'M-64 -7C-65 -33 -42 -43 -12 -34Q8 -27 31 -36C56 -43 70 -25 65 2C61 28 35 37 10 30Q-11 24 -31 34C-54 44 -64 19 -64 -7Z':'M-67 -2C-68 -26 -40 -39 -4 -37C36 -39 66 -22 67 2C68 27 41 40 3 37C-40 39 -67 26 -67 -2Z';
 let inner=variant===1?'M-57 -6C-58 -23 -48 -29 -37 -30L-34 -8Q-33 2 -27 2Q-21 2 -22 -8L-24 -31Q-12 -31 -4 -26L0 11Q1 21 8 20Q15 20 13 10L9 -24Q19 -25 28 -28L30 -8Q32 1 38 0Q44 -1 42 -9L40 -30Q61 -29 58 0Q55 18 41 24L38 13Q35 7 30 10Q25 13 28 29Q14 30 3 26L-1 20Q-6 13 -11 19L-13 26Q-25 24 -34 28L-39 10Q-43 2 -49 8L-49 19Q-58 10 -57 -6Z':'M-60 -2C-61 -18 -50 -26 -39 -29L-36 -3Q-34 8 -27 8Q-20 8 -21 -3L-24 -32Q-15 -33 -6 -32L-3 11Q-2 22 5 22Q13 22 11 11L8 -32Q17 -33 27 -30L26 -5Q25 5 32 6Q40 6 40 -6L41 -25Q60 -17 60 3Q58 20 46 24L44 13Q42 6 37 8Q31 10 33 29Q24 32 15 31L12 24Q7 18 3 25L2 31Q-10 32 -19 31L-20 19Q-21 12 -27 12Q-33 13 -34 28Q-45 25 -50 20L-49 10Q-50 2 -55 5Q-57 6 -57 10Q-60 5 -60 -2Z';
 // Inner line is one closed path, including every crista invagination.
 return P(outer,V3.mito)+P(inner,V3.matrix)+P('M-48 -14C-55 -19 -44 -25 -38 -18Q-33 -12 -42 -11Q-49 -12 -48 -14Z','none','stroke="#8064A2" stroke-width="1.35"')+dots([[-42,4],[-10,-15],[18,12],[48,3],[-9,27]],1.3);
}
function vChl(){
 let v=P('M-78 0C-78 -29 -44 -43 2 -43C48 -43 80 -23 79 1C78 28 43 43 -2 43C-46 42 -78 27 -78 0Z',V3.chl)+P('M-71 0C-71 -23 -39 -36 2 -36C42 -36 72 -20 72 0C72 23 40 36 -2 36C-42 35 -71 22 -71 0Z',V3.stroma);
 // Each thin green shape is a thylakoid cross section (membrane + lumen).
 const stacks=[[-45,-9,23,5],[-11,-5,27,6],[25,-12,25,5],[54,4,19,4]];
 for(const [x,y,w,n] of stacks)for(let j=0;j<n;j++){const yy=y+(j-(n-1)/2)*5.5;v+=R(x-w/2,yy,w,4.7,2.2,'#abd0aa','stroke="#476e4b" stroke-width="1.1"')}
 // Continuous stromal lamellae connect selected thylakoid sacs, not the envelope.
 for(const [x1,y1,x2,y2] of [[-33.5,-9,-24.5,-7.75],[2.5,-2.25,12.5,-1],[37.5,-12,44.5,-4.25]]){
 v+=P('M'+x1+' '+y1+' C'+(x1+4)+' '+y1+' '+(x2-4)+' '+y2+' '+x2+' '+y2+' L'+x2+' '+(y2+4.7)+' C'+(x2-4)+' '+(y2+4.7)+' '+(x1+4)+' '+(y1+4.7)+' '+x1+' '+(y1+4.7)+'Z','#abd0aa','stroke="none"');
 v+=P('M'+x1+' '+y1+' C'+(x1+4)+' '+y1+' '+(x2-4)+' '+y2+' '+x2+' '+y2+' M'+x1+' '+(y1+4.7)+' C'+(x1+4)+' '+(y1+4.7)+' '+(x2-4)+' '+(y2+4.7)+' '+x2+' '+(y2+4.7),'none','stroke="#476e4b" stroke-width="1.1"');
 }
 return v+E(-25,23,14,6,'#f7f2d8','stroke="#75835e"')+P('M12 24q-7 -6 1 -9q10 -2 7 5q-1 6 -8 4Z','none','stroke="#8064A2" stroke-width="1.2"')+dots([[-54,13],[-8,28],[42,23],[18,28],[-57,-23],[46,-23]],1.3);
}
function vGol(){
 let v='';for(let i=0;i<6;i++){const y=-35+i*14,x=55-i*3;v+=P('M-'+x+' '+y+' C-'+(x*.7)+' '+(y+9)+' -13 '+(y+20)+' 8 '+(y+18)+' S'+(x*.75)+' '+(y+7)+' '+x+' '+y+' Q'+(x+10)+' '+(y-3)+' '+(x+7)+' '+(y+6)+' C'+(x*.7)+' '+(y+23)+' 8 '+(y+29)+' -12 '+(y+27)+' S-'+(x*.7)+' '+(y+18)+' -'+(x+4)+' '+(y+9)+' Q-'+(x+10)+' '+(y+2)+' -'+x+' '+y+'Z',C('gol'))}
 return v;
}
function vVes(x,y,s=1){return G(x,y,s,E(0,0,8,8,'#f5d9e2')+E(-1,1,2,2,'#a64f70','stroke="none"'))}
function vCent(){return G(-15,5,1,R(-22,-9,44,18,3,C('cent'))+E(-22,0,4,9,C('cent'))+P('M-19 -5H21M-19 0H21M-19 5H21'))+G(15,-9,1,R(-9,-23,18,46,3,C('cent'))+E(0,-23,9,4,C('cent'))+P('M-5 -20V22M0 -20V22M5 -20V22'),-10)}
const vM=(x,y,s,a=0,k=0)=>G(x,y,s,vMito(k),a),vCh=(x,y,s,a=0)=>G(x,y,s,vChl(),a);
const vDna=()=>P('M-113 -7C-126 -32 -103 -54 -74 -38S-57 1 -90 8S-124 44 -86 48S-38 29 -49 9S-85 -22 -54 -41S-8 -26 -15 -5S-50 37 -18 45S21 15 5 -3S-32 -35 -1 -45S46 -28 32 -4S0 37 31 43S72 24 58 3S30 -31 61 -43S108 -22 88 -7S60 28 87 39S125 19 116 -6S83 -29 62 -15S25 30 -4 16S-39 -12 -62 -1S-99 31 -113 -7Z','none','stroke="#8064A2" stroke-width="2.4"');
function vNucSystem(x,y,s,add){
 const e=vERParts();add('rer',G(x,y,s,e.art),x-85*s,y-85*s);
 add('nuc',G(x,y,s,vNuc()),x+33*s,y-15*s);
 add('nucleolus',G(x+9*s,y+10*s,s,vNucleolus()),x+9*s,y+10*s);
 add('ser',G(x,y,s,e.smoothOverlay+e.smoothHit),x+150*s,y-12*s);
}
function vCell(t,opt={}){
 const items=[], add=(id,v,x,y)=>items.push({id,v,x,y});
 const bg=V3.cyto;
 if(t==='animal'){
  const d='M73 320C61 234 102 160 171 109C253 49 374 40 488 62C609 51 727 96 793 171C861 249 845 378 773 462C696 553 589 571 475 560C349 585 204 549 127 478C77 431 61 376 73 320Z';
  add('cyto',P(d,bg),116,375);
  const fil=['M494 292C540 228 658 139 763 183','M494 292Q620 267 799 335','M494 292Q573 451 699 509','M494 292Q426 450 296 532','M494 292Q268 397 137 407','M494 292Q464 144 391 78','M494 292Q389 172 230 100','M494 292Q562 133 629 104'];
  add('cytoSk',fil.map(z=>P(z,'none','stroke="#8494A7" stroke-width="1.9"')).join('')+P('M88 310Q104 421 198 475M152 140Q249 73 360 72M591 82Q747 106 803 238M783 416Q716 509 602 535','none','stroke="#a5b2be" stroke-width="2.7" stroke-dasharray="8 4"'),720,465);
  add('mem',P(d,'none','stroke="#303840" stroke-width="5"')+P(d,'none','stroke="'+C('mem')+'" stroke-width="2.6"'),799,409);
  vNucSystem(342,277,1.42,add);
  add('cent',G(495,292,.92,vCent()),495,292);
  add('gol',G(620,350,1.18,vGol(),-26),627,350);
  add('ves',vVes(557,304,.82)+vVes(586,277,.62)+vVes(672,403,.8)+vVes(706,408,.65)+vVes(691,449,.85),706,408);
  add('mito',vM(159,300,.67,-63,1)+vM(194,447,.85,27)+vM(414,473,.88,-11,1)+vM(721,238,.84,64)+vM(749,385,.56,-55,1),414,473);
  add('lys',at('lys',582,480,1.02)+at('lys',748,319,.72),582,480);
  add('per',at('per',500,410,.9)+at('per',225,361,.77),500,410);
  let rib=[];for(let i=0;i<62;i++){let a=i*2.39996,rx=310*Math.sqrt((i+.5)/62),ry=220*Math.sqrt((i+.5)/62),x=450+Math.cos(a)*rx,y=320+Math.sin(a)*ry;if((x>250&&x<615&&y<370)||(x>110&&x<236&&y>250&&y<500)||(x>360&&x<505&&y>425)||(x>560&&y>265&&y<490)||(x>680&&y<275))continue;rib.push(vRib(x,y,.55,i*37))}
  add('rib',rib.join(''),565,118);
 }else if(t==='plant'){
  const out='M108 61L289 45L511 53L730 78Q779 83 795 122L811 440Q813 492 775 526L650 565L267 572L116 552Q77 545 70 501L65 156Q66 95 108 61Z';
  const inside='M119 81L289 64L509 73L723 97Q759 100 776 133L792 439Q794 481 763 506L643 545L270 551L123 532Q96 527 90 496L84 158Q85 111 119 81Z';
  add('wall',P(out,'#b1c4a4')+P('M110 70L289 54L510 63L727 88M80 162L85 498Q90 538 123 542L269 561L647 555L770 516','none','stroke="#63805A" stroke-width="2"')+P('M25 104L65 156M22 540L70 501M811 440L877 473M795 122L866 95','none','stroke="#a1b99a" stroke-width="3"'),77,304);
  add('cyto',P(inside,bg),116,315);
  add('mem',P(inside,'none','stroke="#303840" stroke-width="4"')+P(inside,'none','stroke="'+C('mem')+'" stroke-width="2"'),89,416);
  const vac='M264 163C304 131 350 135 395 132L653 141Q717 144 728 199L739 400Q735 462 687 487L616 503L325 506Q269 505 253 466L253 404Q269 369 265 336Q255 305 241 283Q214 248 235 198Z';
  add('vac',P(vac,C('vac')),503,320);
  add('cytoSk',P('M117 161Q154 110 235 102M292 113Q474 96 651 116M752 172Q773 254 768 350M758 457Q722 505 644 523M316 524Q217 525 164 506','none','stroke="#8494A7" stroke-width="1.8"'),523,106);
  vNucSystem(174,308,.62,add);
  add('chl',vCh(153,126,.62,-26)+vCh(318,103,.68,2)+vCh(524,106,.70,2)+vCh(708,131,.59,27)+vCh(767,265,.55,86)+vCh(768,397,.58,83)+vCh(663,525,.58,-12)+vCh(421,530,.66,-3)+vCh(188,504,.66,13)+vCh(118,414,.54,-83),524,106);
  add('mito',vM(235,157,.43,-22,1)+vM(739,204,.46,69)+vM(735,465,.45,-38,1)+vM(534,524,.42,10)+vM(122,221,.44,-80),235,157);
  add('gol',G(175,423,.59,vGol(),22),175,423);
  add('ves',vVes(210,450,.65)+vVes(138,445,.5)+vVes(227,425,.45),210,450);
  add('per',at('per',311,526,.60)+at('per',752,340,.55),752,340);
  add('rib',[[109,191],[118,175],[126,191],[220,106],[238,114],[393,107],[402,117],[609,113],[626,119],[742,161],[757,229],[749,305],[765,322],[757,434],[700,488],[594,521],[376,522],[277,523],[246,504],[231,476],[119,344],[112,358],[131,370]].map(([x,y],i)=>vRib(x,y,.54,i*29)).join(''),403,117);
  // Plasmodesmata crossing the side wall; the detailed view shows the adjacent cell.
  add('pd',G(78,227,1,R(-10,-5,25,10,2,C('mem'))+P('M-10 0H15','none','stroke="'+C('rer')+'" stroke-width="3"'))+G(801,317,1,R(-9,-5,27,10,2,C('mem'))+P('M-9 0H18','none','stroke="'+C('rer')+'" stroke-width="3"')),78,227);
 }else{
  // E. coli-like diderm model. Peptidoglycan is thin and inside the periplasm.
  const capsule=(x,y,w,h)=>R(x,y,w,h,h/2,V3.peri);
  // External appendages are drawn behind the envelope; bases are added above it.
  let pili='';for(const [x,y,a] of [[195,174,-115],[240,150,-100],[295,147,-83],[365,147,-88],[438,147,-70],[519,147,-100],[601,151,-65],[665,177,-45],[695,227,-20],[696,338,15],[655,414,48],[590,438,60],[490,441,92],[393,441,95],[307,441,100],[232,435,120],[172,399,145],[147,338,174],[147,263,185]]){
   pili+=G(x,y,1,P('M0 0Q20 -3 35 2','none','stroke="#65788a" stroke-width="2.2"'),a)}
  add('pili',pili,519,116);
  let flags=P('M216 170C184 114 152 100 114 110S64 117 42 73','none','stroke="#687d90" stroke-width="3.7"')+P('M589 152C607 110 635 92 672 95S724 95 748 46S812 17 858 46','none','stroke="#687d90" stroke-width="3.7"')+P('M669 397C716 430 758 395 774 445S817 514 869 477','none','stroke="#687d90" stroke-width="3.7"')+P('M271 440C260 483 221 495 191 480S128 489 111 534','none','stroke="#687d90" stroke-width="3.7"');
  add('flag',flags,776,445);
  add('peri',capsule(145,145,556,300),426,153);
  add('om',R(145,145,556,300,150,'none','stroke="#303840" stroke-width="7"')+R(145,145,556,300,150,'none','stroke="'+V3.om+'" stroke-width="4"'),425,145);
  add('pg',R(156,156,534,278,139,'none','stroke="'+V3.pg+'" stroke-width="3.2" stroke-dasharray="4 2"'),423,156);
  add('cyto',R(173,173,500,244,122,bg,'stroke="none"'),217,292);
  add('mem',R(173,173,500,244,122,'none','stroke="#303840" stroke-width="5"')+R(173,173,500,244,122,'none','stroke="'+C('mem')+'" stroke-width="2.8"'),426,173);
  add('dna',G(424,292,1.55,vDna())+G(424,292,1.5,P('M-93 -17Q-70 -54 -38 -10T20 2T81 -30M-88 24Q-45 48 -20 9T46 -5T92 18','none','stroke="#a38ab8" stroke-width="1.4"')),427,286);
  add('plasmid',G(247,239,1.2,E(0,0,13,8,'none','stroke="#8064A2" stroke-width="2.5"'),-18)+G(592,353,1,E(0,0,11,8,'none','stroke="#8064A2" stroke-width="2.5"'),35),247,239);
  let rb=[];for(let i=0;i<100;i++){let a=i*2.39996,rr=Math.sqrt((i+.5)/100),x=423+Math.cos(a)*222*rr,y=295+Math.sin(a)*104*rr;if(Math.abs(x-423)<150&&Math.abs(y-295)<67)continue;rb.push(vRib(x,y,.65,i*37))}add('rib',rb.join(''),605,253);
 }
 let body=items.map(o=>{const dim=opt.selected&&opt.selected!==o.id&&!['cyto','mem','wall','peri','nuc','rer','ser','om','pg'].includes(o.id);const interactive=opt.interactive!==false;
 return '<g class="part '+(dim?'dim ':'')+(opt.selected===o.id?'selected':'')+'" data-structure="'+o.id+'" '+(interactive?'data-part="'+o.id+'" tabindex="0" role="button" aria-label="'+D[o.id][0]+'"':'')+'>'+o.v+'</g>'}).join('');
 if(opt.selected&&opt.label!==false){const a=items.find(o=>o.id===opt.selected);if(a){let top=a.y<310,tx=a.x<450?22:878,ty=top?25:601,anchor=a.x<450?'start':'end';body+=P('M'+a.x+' '+a.y+'L'+a.x+' '+(top?35:580)+'H'+tx,'none','stroke-width="1.1" pointer-events="none"')+E(a.x,a.y,3,3,'white','pointer-events="none"')+T(tx,ty,D[a.id][0],'font-size="17" text-anchor="'+anchor+'" style="paint-order:stroke;stroke:white;stroke-width:5px" pointer-events="none"')}}
 return S(body,900,620).replace('stroke-width="1.7"','stroke-width="1.65"');
}
// Major close-ups use separate artwork, with numbered leaders outside the outlines.
// Coordinates are in the artwork's own local coordinate system.
function vDetail(id,show=true){
 let v='',L=[],add=(n,x,y,dx=0,dy=0)=>L.push([n,x,y,dx,dy]), g=(x,y,s,art)=>G(x,y,s,art);
 if(id==='nuc'||id==='rer'||id==='ser'){
  const e=vERParts();v=g(270,319,2.05,e.art+vNuc()+G(9,10,1,vNucleolus())+e.smoothOverlay);
  add('外核膜',270,444,-26,23);add('内核膜',290,428,42,14);add('核膜孔',380,371,24,17);add('クロマチン',201,300,-33,-9);add('核小体',289,340);add('核膜間腔から小胞体内腔への接続',251,194,-48,7);add('粗面小胞体の内腔',92,203,-22,-16);add('付着リボソーム',132,88,-31,-14);add('滑面小胞体',565,233,17,-26);
 }else if(id==='mito'){
  v=g(300,290,3.9,vMito());add('外膜',300,146,-38,-35);add('内膜（境界部）',330,168,30,-25);add('膜間腔',279,154,-72,-4);add('クリステ（内膜のひだ）',331,329,50,14);add('マトリックス',260,262,-24,-21);add('ミトコンドリアDNA',123,228,-24,-20);add('クリステ内腔',194,286,-34,36);
 }else if(id==='chl'){
  v=g(300,285,3.35,vChl());add('外包膜',300,141,-28,-25);add('内包膜',300,164,42,-19);add('包膜間腔',276,152,-55,0);add('ストロマ',263,193,-34,-8);add('グラナ（積層）',149,250,-34,-10);add('チラコイド膜',263,257,-25,32);add('グラナ間をつなぐ膜',320,285,12,28);add('チラコイド内腔',384,250,15,-28);add('デンプン粒',216,362,-20,25);add('葉緑体DNA',350,347,12,27);
 }else if(id==='gol'){
  v=g(302,245,3.4,vGol())+vVes(110,144,1.7)+vVes(157,104,1.4)+vVes(470,448,1.6)+vVes(430,484,1.5)+vVes(493,400,1.25);
  v+=P('M154 48V87M148 79L154 87L160 79M449 503V544M443 536L449 544L455 536','none','stroke="#8064A2" stroke-width="2"');
  add('cis側（受け取り側）',301,188,26,-28);add('扁平な袋（シス槽）',301,289,32,5);add('trans側（送り出し側）',301,419,27,20);add('小胞体由来の輸送小胞',157,104,-27,-6);add('送り出される輸送小胞',470,448,26,16);
 }else if(['om','pg','peri','bactEnvelope'].includes(id)){
  // Molecular cutaway: exterior at top, cytosol below. Both membranes are bilayers.
  v=R(45,75,520,90,0,'#fff','stroke="none"')+R(45,164,520,190,0,V3.peri,'stroke="none"')+R(45,410,520,110,0,V3.cyto,'stroke="none"');
  for(let i=0;i<19;i++){let x=60+i*27;v+=E(x,145,6,6,V3.om)+E(x,173,6,6,V3.om)+P('M'+(x-2)+' 151v8m4 -8v8M'+(x-2)+' 167v-8m4 8v-8','none','stroke-width="1"')+E(x,371,6,6,C('mem'))+E(x,399,6,6,C('mem'))+P('M'+(x-2)+' 377v8m4 -8v8M'+(x-2)+' 393v-8m4 8v-8','none','stroke-width="1"');if(i%2===0)v+=P('M'+x+' 139v-14q-5 -4 0 -8t0 -8t0 -8','none','stroke="#687c97" stroke-width="2"')+E(x,99,3,3,'#8c9db5')}
  for(let i=0;i<17;i++){let x=65+i*30;v+=R(x,246,25,11,3,'#b1c4a4')+R(x,274,25,11,3,'#b1c4a4')+P('M'+(x+12)+' 257v17','none','stroke="#63805A" stroke-width="2"')}
  v+=R(206,132,36,55,12,'#9b8bb5')+P('M224 136V183','none','stroke="white" stroke-width="7"')+R(386,360,34,49,11,'#9b8bb5')+P('M403 364V405','none','stroke="white" stroke-width="6"')+P('M310 180V246','none','stroke="#8c9db5" stroke-width="4"');
  add('細胞外',95,63);add('LPS（外膜外葉）',114,112,-12,-18);add('外膜（脂質二重層）',505,159,36,-21);add('ポリン',224,160,-21,-36);add('ペリプラズム',149,220,-27,-12);add('ペプチドグリカン層（薄い）',349,260,28,-23);add('細胞膜（脂質二重層）',500,385,33,22);add('細胞質基質',240,466);
 }else if(id==='pd'){
  // Two adjacent cells with the plasma membrane and ER continuing through the wall.
  v=R(40,75,535,455,0,V3.cyto,'stroke="none"')+R(245,75,125,455,0,'#b1c4a4')+P('M307 75V530','none','stroke="#63805A" stroke-width="3"');
  v+=P('M236 75V258Q236 270 248 270H367Q379 270 379 258V75M236 530V352Q236 340 248 340H367Q379 340 379 352V530','none','stroke="#303840" stroke-width="6"')+P('M236 75V258Q236 270 248 270H367Q379 270 379 258V75M236 530V352Q236 340 248 340H367Q379 340 379 352V530','none','stroke="'+C('mem')+'" stroke-width="3"')+R(245,273,125,64,0,V3.cyto,'stroke="none"');
  v+=P('M63 306Q120 266 173 301L244 306H370L429 301Q480 266 551 306','none','stroke="#303840" stroke-width="12"')+P('M63 306Q120 266 173 301L244 306H370L429 301Q480 266 551 306','none','stroke="'+V3.erfill+'" stroke-width="8"');
  add('隣接する細胞Aの細胞質',135,135);add('細胞壁・中葉',306,162);add('連続する細胞膜',306,270,-34,-24);add('細胞質の通路',325,328,24,22);add('デスモ小管（小胞体と連続）',306,306,-38,13);add('隣接する細胞Bの細胞質',480,135);
 }else if(id==='pili'||id==='flag'){
  v=R(100,70,395,430,0,V3.peri,'stroke="none"')+R(100,70,18,430,0,V3.om)+R(135,70,5,430,0,V3.pg)+R(185,70,12,430,0,C('mem'))+R(197,70,298,430,0,V3.cyto,'stroke="none"');
  if(id==='pili'){v+=P('M103 290Q56 268 21 281','none','stroke="#687d90" stroke-width="5"')+R(105,278,22,24,4,'#8c9db5');add('線毛（接着などに関与）',55,279);add('外膜の基部',113,288);add('細胞膜',190,350)}
  else{v+=R(166,275,59,32,10,'#8c9db5')+R(102,283,80,16,6,'#8494A7')+E(135,291,7,18,'#8494A7')+E(109,291,7,18,'#8494A7')+P('M102 291Q65 291 68 255Q69 225 38 220Q15 214 26 175','none','stroke="#687d90" stroke-width="7"');add('基部（膜を貫く）',199,291,25,-19);add('フック',68,270,-20,8);add('鞭毛繊維',34,218,-12,-15);add('外膜',109,140);add('ペプチドグリカン層',137,190);add('細胞膜',190,350)}
 }else if(id==='dna'){
  v=g(296,295,2.25,vDna());add('染色体DNAの折りたたみ',290,250,30,-22);add('核膜のない領域（核様体）',210,410); 
 }else return show?detailArtPrevious(id):detailArtPrevious(id).replace(/<text\b[^>]*>[\s\S]*?<\/text>/g,'');
 if(show)v+=L.map(([n,x,y,dx,dy],i)=>{let cx=x+dx,cy=y+dy,yy=55+i*Math.min(48,490/Math.max(1,L.length-1));return (dx||dy?P('M'+x+' '+y+'L'+cx+' '+cy,'none','stroke-width="1.25"')+E(x,y,2.2,2.2,'white'):'')+E(cx,cy,10,10,'white','stroke-width="1.3"')+T(cx,cy+4,String(i+1),'text-anchor="middle" font-size="12" font-weight="700"')+E(624,yy,11,11,'#edf3eb','stroke-width="1"')+T(624,yy+4,String(i+1),'text-anchor="middle" font-size="12"')+T(642,yy+5,n,'font-size="14"')}).join('');
 return S(v,900,580).replace('stroke-width="1.7"','stroke-width="1.25"');
}
const detailArtPrevious=detailArt;
cellArt=vCell;detailArt=vDetail;
