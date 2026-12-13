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
function vNuc(connected=true){
 const gaps=[[22,29],[92,99],[155,162],[221,228],[283,290],[334,341]];
 let v=E(0,0,61,61,V3.erfill,'stroke="none"')+E(0,0,53,53,V3.nucfill,'stroke="none"');
 // Nuclear interior contains chromatin fibers (not individually resolved chromosomes).
 const fibers=['M-39 -9C-46 -24 -24 -41 -12 -32S-26 -9 -12 -3S12 -22 6 -32','M-40 5C-31 -6 -25 11 -31 20S-16 39 -4 32S-8 18 2 13','M7 -43C21 -38 9 -25 23 -23S43 -37 40 -10S26 4 34 14','M-3 41C11 29 31 42 39 27S26 17 18 23','M-34 -30Q-25 -47 -12 -44M-46 15Q-43 33 -28 37M39 -23Q49 -14 45 1'];
 v+=fibers.map((d,i)=>P(d,'none','stroke="'+(i<4?'#987eaf':'#b6a3ce')+'" stroke-width="'+(i<4?2.2:1.6)+'"')).join('');
 v+=ringArcs(53,gaps);
 // Outer nuclear envelope is open at top where ER lumen branches (270°).
 v+=ringArcs(61,connected?[[22,29],[92,99],[155,162],[221,228],[264,276],[283,290],[334,341]]:gaps);
 for(const [a,b] of gaps){const m=(a+b)/2;v+='<g transform="rotate('+m+')">'+P('M51 -4L63 -4L63 4L51 4Z',V3.cyto,'stroke="none"')+P('M53 -4Q57 -2 61 -4M53 4Q57 2 61 4','none','stroke="#5e4a76" stroke-width="2"')+R(51,-6,12,3,1,V3.nu,'stroke-width=".7"')+R(51,3,12,3,1,V3.nu,'stroke-width=".7"')+'</g>'}
 return v;
}
function vNucleolus(){return P('M-19 -5C-20 -17 -6 -24 7 -20S24 -7 21 7S7 23 -8 19S-24 7 -19 -5Z',V3.chrom)+dots(pts(27,16,15),1.1,'#c4b5e3')+P('M-12 -6Q-6 -13 2 -10T12 -3M-11 8Q1 14 10 6','none','stroke="#a68dbf" stroke-width="2"')}
function vER(){
 // A connected lumen network. All outlines drawn first, then lumen strokes:
 // connections are open, and there are no artificial end walls at branches.
 const roughs=['M0 -58Q0 -76 -38 -82C-77 -88 -100 -64 -105 -36Q-109 -12 -91 7',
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
 return {rough:v,ribs:ribPoints.map(([x,y])=>vRib(x,y,.77)).join(''),roughPaths:roughs,smoothPaths:smooths};
}
function vERParts(){
 const e=vER(),r=e.roughPaths,s=e.smoothPaths;
 const paint=(paths,outer,inner,fill)=>paths.map(d=>P(d,'none','stroke="'+V3.line+'" stroke-width="'+outer+'"')).join('')+paths.map(d=>P(d,'none','stroke="'+fill+'" stroke-width="'+inner+'"')).join('');
 const rough=paint(r,12,9,V3.erfill)+e.ribs;
 // At the junction, a short lumen patch removes the artificial end-wall between the regions.
 const smooth=paint(s,9,6.5,'#BAD7E8')+P('M81 -45Q83 -38 88 -37','none','stroke="#BAD7E8" stroke-width="6"');
 return {art:rough+smooth,roughArt:rough,smoothArt:smooth,smoothOverlay:''};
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
 const joins=[[0,2,1,2],[1,3,2,4],[2,2,3,0]];
 const omitted=new Set(joins.flatMap(([i,j,k,l])=>[i+':'+j,k+':'+l]));
 const layer=(i,j)=>{const [x,y,w,n]=stacks[i];return [x-w/2,y+(j-(n-1)/2)*5.5,x+w/2]};
 for(let i=0;i<stacks.length;i++)for(let j=0;j<stacks[i][3];j++){
  if(omitted.has(i+':'+j))continue;const [x,y,xx]=layer(i,j);v+=R(x,y,xx-x,4.7,2.2,'#abd0aa','stroke="#476e4b" stroke-width="1.05"');
 }
 for(const [i,j,k,l] of joins){
  const [a,b,c]=layer(i,j),[d,e,f]=layer(k,l),h=4.7;
  const p='M'+(a+2.3)+' '+b+'H'+c+' C'+(c+4)+' '+b+' '+(d-4)+' '+e+' '+d+' '+e+'H'+(f-2.3)+'Q'+f+' '+e+' '+f+' '+(e+h/2)+'Q'+f+' '+(e+h)+' '+(f-2.3)+' '+(e+h)+'H'+d+' C'+(d-4)+' '+(e+h)+' '+(c+4)+' '+(b+h)+' '+c+' '+(b+h)+'H'+(a+2.3)+'Q'+a+' '+(b+h)+' '+a+' '+(b+h/2)+'Q'+a+' '+b+' '+(a+2.3)+' '+b+'Z';
  v+=P(p,'#abd0aa','stroke="#476e4b" stroke-width="1.05"');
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
 const e=vERParts();add('rer',G(x,y,s,e.roughArt),x-85*s,y-85*s);
 add('nuc',G(x,y,s,vNuc()),x+33*s,y-15*s);
 add('nucleolus',G(x+9*s,y+10*s,s,vNucleolus()),x+9*s,y+10*s);
 add('ser',G(x,y,s,e.smoothArt),x+150*s,y-12*s);
}
function vCell(t,opt={}){
 const items=[], add=(id,v,x,y)=>items.push({id,v,x,y});
 const bg=V3.cyto;
 if(t==='animal'){
  const d='M73 320C61 234 102 160 171 109C253 49 374 40 488 62C609 51 727 96 793 171C861 249 845 378 773 462C696 553 589 571 475 560C349 585 204 549 127 478C77 431 61 376 73 320Z';
  add('cyto',P(d,bg),116,375);
  const fil=['M460 340C540 228 658 139 763 183','M460 340Q620 267 799 335','M460 340Q573 451 699 509','M460 340Q426 450 296 532','M460 340Q268 397 137 407','M460 340Q464 144 391 78','M460 340Q389 172 230 100','M460 340Q562 133 629 104'];
  add('cytoSk',fil.map(z=>P(z,'none','stroke="#8494A7" stroke-width="1.9"')).join('')+P('M88 310Q104 421 198 475M152 140Q249 73 360 72M591 82Q747 106 803 238M783 416Q716 509 602 535','none','stroke="#a5b2be" stroke-width="2.7" stroke-dasharray="8 4"'),720,465);
  add('mem',P(d,'none','stroke="#303840" stroke-width="5"')+P(d,'none','stroke="'+C('mem')+'" stroke-width="2.6"'),799,409);
  vNucSystem(340,280,1.28,add);
  add('cent',G(460,340,.86,vCent()),460,340);
  add('gol',G(646,408,.96,vGol(),-22),646,408);
  add('ves',vVes(582,352,.67)+vVes(606,334,.62)+vVes(683,465,.8)+vVes(718,456,.65)+vVes(670,491,.75),718,456);
  add('mito',vM(159,300,.67,-63,1)+vM(194,447,.85,27)+vM(414,473,.88,-11,1)+vM(721,238,.84,64)+vM(768,350,.47,-55,1),414,473);
  add('lys',at('lys',548,486,.9)+at('lys',748,319,.72),548,486);
  add('per',at('per',500,410,.9)+at('per',225,361,.77),500,410);
  let rib=[];for(let i=0;i<62;i++){let a=i*2.39996,rx=310*Math.sqrt((i+.5)/62),ry=220*Math.sqrt((i+.5)/62),x=450+Math.cos(a)*rx,y=320+Math.sin(a)*ry;if((x>250&&x<615&&y<370)||(x>110&&x<236&&y>250&&y<500)||(x>360&&x<505&&y>425)||(x>560&&y>265&&y<490)||(x>680&&y<275))continue;rib.push(vRib(x,y,.55,i*37))}
  add('rib',rib.join(''),565,118);
 }else if(t==='plant'){
  const out='M108 61L289 45L511 53L730 78Q779 83 795 122L811 440Q813 492 775 526L650 565L267 572L116 552Q77 545 70 501L65 156Q66 95 108 61Z';
  const inside='M119 81L289 64L509 73L723 97Q759 100 776 133L792 439Q794 481 763 506L643 545L270 551L123 532Q96 527 90 496L84 158Q85 111 119 81Z';
  add('wall',P(out,'#b1c4a4')+P('M110 70L289 54L510 63L727 88M80 162L85 498Q90 538 123 542L269 561L647 555L770 516','none','stroke="#63805A" stroke-width="2"')+P('M25 104L65 156M22 540L70 501M811 440L877 473M795 122L866 95','none','stroke="#a1b99a" stroke-width="3"'),77,304);
  add('cyto',P(inside,bg),116,315);
  add('mem',P(inside,'none','stroke="#303840" stroke-width="4"')+P(inside,'none','stroke="'+C('mem')+'" stroke-width="2"'),89,416);
  const vac='M285 161C313 131 354 135 395 132L653 141Q706 144 718 200L731 400Q727 456 682 481L616 494L326 500Q274 500 264 460L276 411Q302 366 302 332Q303 286 279 257Q256 218 285 161Z';
  add('vac',P(vac,C('vac')),503,320);
  add('cytoSk',P('M117 161Q154 110 235 102M292 113Q474 96 651 116M752 172Q773 254 768 350M758 457Q722 505 644 523M316 524Q217 525 164 506','none','stroke="#8494A7" stroke-width="1.8"'),523,106);
  vNucSystem(171,308,.57,add);
  add('chl',vCh(153,126,.62,-26)+vCh(318,101,.55,2)+vCh(524,104,.55,2)+vCh(708,131,.59,27)+vCh(755,265,.46,86)+vCh(756,397,.46,83)+vCh(650,516,.44,-12)+vCh(421,524,.50,-3)+vCh(188,500,.56,13)+vCh(118,414,.54,-83),524,106);
  add('mito',vM(235,157,.43,-22,1)+vM(739,204,.46,69)+vM(742,462,.40,-38,1)+vM(534,524,.42,10)+vM(117,217,.36,-80),235,157);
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
  
  add('peri',capsule(145,145,556,300),426,153);
  add('om',R(145,145,556,300,150,'none','stroke="#303840" stroke-width="7"')+R(145,145,556,300,150,'none','stroke="'+V3.om+'" stroke-width="4"'),425,145);
  add('pg',R(156,156,534,278,139,'none','stroke="'+V3.pg+'" stroke-width="3.2" stroke-dasharray="4 2"'),423,156);
  add('cyto',R(173,173,500,244,122,bg,'stroke="none"'),217,292);
  add('mem',R(173,173,500,244,122,'none','stroke="#303840" stroke-width="5"')+R(173,173,500,244,122,'none','stroke="'+C('mem')+'" stroke-width="2.8"'),426,173);
  add('flag',flags+P('M216 170L235 196M589 152L579 176M669 397L646 376M271 440L278 415','none','stroke="#687d90" stroke-width="3"')+E(235,196,4,3,'#8494A7')+E(579,176,4,3,'#8494A7')+E(646,376,4,3,'#8494A7')+E(278,415,4,3,'#8494A7'),776,445);
  add('dna',G(424,292,1.42,vDna()),427,286);
  add('plasmid',G(233,315,1.05,E(0,0,13,8,'none','stroke="#8064A2" stroke-width="2.5"'),-18)+G(605,362,1,E(0,0,11,8,'none','stroke="#8064A2" stroke-width="2.5"'),35),233,315);
  let rb=[];for(let i=0;i<160;i++){let a=i*2.39996,rr=Math.sqrt((i+.5)/160),x=423+Math.cos(a)*222*rr,y=295+Math.sin(a)*104*rr;if(Math.abs(x-423)<150&&Math.abs(y-295)<67)continue;rb.push(vRib(x,y,.65,i*37))}add('rib',rb.join(''),605,253);
 }
 let body=items.map(o=>{const dim=opt.selected&&opt.selected!==o.id&&!['cyto','mem','wall','peri','om','pg'].includes(o.id);const hidden=opt.visible&&!opt.visible.includes(o.id);const interactive=opt.interactive!==false&&!hidden;
 return '<g class="part '+(dim?'dim ':'')+(opt.selected===o.id?'selected':'')+'" data-structure="'+o.id+'" '+(hidden?'data-stage-hidden="true" style="visibility:hidden"':'')+' '+(interactive?'data-part="'+o.id+'" tabindex="0" role="button" aria-label="'+D[o.id][0]+'"':'')+'>'+o.v+'</g>'}).join('');
 if(opt.selected&&opt.label!==false){const a=items.find(o=>o.id===opt.selected);if(a){let top=a.y<310,tx=a.x<450?22:878,ty=top?25:601,anchor=a.x<450?'start':'end';body+=P('M'+a.x+' '+a.y+'L'+a.x+' '+(top?35:580)+'H'+tx,'none','stroke-width="1.1" pointer-events="none"')+E(a.x,a.y,3,3,'white','pointer-events="none"')+T(tx,ty,(opt.name?opt.name(a.id):D[a.id][0]),'font-size="17" text-anchor="'+anchor+'" style="paint-order:stroke;stroke:white;stroke-width:5px" pointer-events="none"')}}
 return S(body,900,620).replace('stroke-width="1.7"','stroke-width="1.65"');
}
// Major close-ups use separate artwork, with numbered leaders outside the outlines.
// Coordinates are in the artwork's own local coordinate system.
function vDetail(id,show=true){
 let v='',L=[],add=(n,x,y,dx=0,dy=0)=>L.push([n,x,y,dx,dy]), g=(x,y,s,art)=>G(x,y,s,art);
 if(id==='nuc'||id==='rer'||id==='ser'){
  const e=vERParts(),x=253,y=321,s=1.67;v=g(x,y,s,e.art+vNuc()+G(9,10,1,vNucleolus())+e.smoothOverlay);
  const A=(n,u,w,dx=0,dy=0)=>add(n,x+u*s,y+w*s,dx,dy);
  A('外核膜',0,61,-24,24);A('内核膜',15,Math.sqrt(53*53-225),29,14);
  const pore=circlePoint(57,25.5);A('核膜孔',...pore,23,17);A('クロマチン',-35,-9,-26,-9);A('核小体',9,10);A('核膜間腔と小胞体内腔の接続',0,-61,32,-19);A('粗面小胞体の内腔',-105,-36,-28,-7);A('付着リボソーム',-55,-90,-23,-17);A('滑面小胞体',150,-12,25,-24);
  const inset=G(430,467,1,R(-70,-27,47,54,0,V3.erfill,'stroke="none"')+R(23,-27,47,54,0,V3.erfill,'stroke="none"')+P('M-70 -29H-23Q-12 -29 -12 -15V15Q-12 29 -23 29H-70M70 -29H23Q12 -29 12 -15V15Q12 29 23 29H70','none','stroke="#303840" stroke-width="2.4"')+R(-17,-19,9,38,3,V3.nu)+R(8,-19,9,38,3,V3.nu)+P('M0 -38V-20M0 20V38','none','stroke="#8064A2" stroke-width="1.6"'));
  v+=R(345,414,170,106,8,'white','stroke="#9aaab2" stroke-width="1"')+inset;add('核膜孔の断面（拡大）',430,467,24,5);
 }else if(id==='mito'){
  const x=300,y=290,s=3.9;v=g(x,y,s,vMito());
  const A=(n,u,w,dx=0,dy=0)=>add(n,x+u*s,y+w*s,dx,dy);
  A('外膜',-4,-37,-25,-28);A('内膜（境界部）',-6,-32,42,-19);A('膜間腔',-13,-35,-53,1);A('クリステ（内膜のひだ）',-3,11,46,9);A('マトリックス',-13,-15,-23,-15);A('ミトコンドリアDNA',-44,-18,-32,-22);A('クリステ内腔',5,14,20,47);
  v+=R(165,461,270,86,8,'white','stroke="#9aaab2" stroke-width="1"')+P('M180 488H265Q276 488 276 501V522Q276 534 290 534Q304 534 304 522V501Q304 488 315 488H420','none','stroke="#303840" stroke-width="2"')+P('M180 480H420','none','stroke="#b38353" stroke-width="2"')+P('M280 510H265M300 519H315','none','stroke="#a16b37" stroke-width="2"')+E(261,510,4,5,'#F2B179')+E(319,519,4,5,'#F2B179');add('クリステ接合部と内膜の拡大',290,490,0,24);add('ATP合成酵素（模式）',319,519,36,8);
 }else if(id==='chl'){
  const x=300,y=260,s=3.35;v=g(x,y,s,vChl());
  const A=(n,u,w,dx=0,dy=0)=>add(n,x+u*s,y+w*s,dx,dy);
  A('外包膜',2,-43,-28,-22);A('内包膜',2,-36,40,-18);A('包膜間腔',-7,-39,-49,-1);A('ストロマ',-11,-27,-29,-9);A('グラナ（積層）',-45,-15,-32,-10);A('チラコイド膜',-11,-13.25,5,-28);A('グラナ間をつなぐ膜',7,-.5,13,33);A('チラコイド内腔',25,-9.65,36,-28);A('デンプン粒',-25,23,-20,28);A('葉緑体DNA',15,22,25,28);
  v+=R(140,423,321,105,8,'white','stroke="#9aaab2" stroke-width="1"')+P('M160 451H210Q225 451 225 464T253 476H310Q324 476 324 463T350 451H440Q448 451 448 459Q448 467 440 467H350Q338 467 338 480T310 492H253Q237 492 237 479T210 467H160Q152 467 152 459Q152 451 160 451Z','#abd0aa','stroke="#476e4b" stroke-width="1.6"')+R(152,429,88,12,6,'#abd0aa','stroke="#476e4b"')+R(357,429,91,12,6,'#abd0aa','stroke="#476e4b"');
  add('チラコイドと連結膜の拡大断面',294,482,0,26);
 }else if(id==='gol'){
  v=g(302,245,3.4,vGol())+vVes(110,144,1.7)+vVes(157,104,1.4)+vVes(470,448,1.6)+vVes(430,484,1.5)+vVes(493,400,1.25);
  v+=P('M154 48V87M148 79L154 87L160 79M449 503V544M443 536L449 544L455 536','none','stroke="#8064A2" stroke-width="2"');
  add('cis側（受け取り側）',301,188,26,-28);add('扁平な袋（シス槽）',301,289,32,5);add('trans側（送り出し側）',301,419,27,20);add('小胞体由来の輸送小胞',157,104,-27,-6);add('送り出される輸送小胞',470,448,26,16);
 }else if(['om','pg','peri','bactEnvelope'].includes(id)){
  // Molecular cutaway: exterior at top, cytosol below. Both membranes are bilayers.
  v=R(45,75,520,90,0,'#fff','stroke="none"')+R(45,173,520,198,0,V3.peri,'stroke="none"')+R(45,399,520,121,0,V3.cyto,'stroke="none"');
  for(let i=0;i<19;i++){let x=60+i*27;v+=E(x,145,6,6,V3.om)+E(x,173,6,6,V3.om)+P('M'+(x-2)+' 151v8m4 -8v8M'+(x-2)+' 167v-8m4 8v-8','none','stroke-width="1"')+E(x,371,6,6,C('mem'))+E(x,399,6,6,C('mem'))+P('M'+(x-2)+' 377v8m4 -8v8M'+(x-2)+' 393v-8m4 8v-8','none','stroke-width="1"');if(i%2===0)v+=P('M'+x+' 139v-14q-5 -4 0 -8t0 -8t0 -8','none','stroke="#687c97" stroke-width="2"')+E(x,99,3,3,'#8c9db5')}
  for(let i=0;i<17;i++){let x=65+i*30;v+=R(x,246,25,11,3,i%2?'#b1c4a4':'#d3dfcc')+R(x,274,25,11,3,i%2?'#d3dfcc':'#b1c4a4')+(i<16?P('M'+(x+25)+' 251.5h5M'+(x+25)+' 279.5h5','none','stroke="#63805A" stroke-width="1.7"'):'')+(i%2===0?P('M'+(x+12)+' 257l8 17','none','stroke="#63805A" stroke-width="2"'):'')}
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
 }else if(id==='mem'){
  v=R(38,80,524,170,0,'#f4f7f9','stroke="none"')+R(38,332,524,155,0,V3.cyto,'stroke="none"');
  for(let i=0;i<19;i++){let x=54+i*27;v+=E(x,235,7,7,C('mem'))+E(x,325,7,7,C('mem'))+P('M'+(x-3)+' 242v30m6 -30q4 10 0 20t0 10M'+(x-3)+' 318v-30m6 30q-4 -10 0 -20t0 -10','none','stroke="#4c696a" stroke-width="1.3"')}
  v+=R(175,213,54,135,18,'#b9aad0')+P('M202 220V341','none','stroke="white" stroke-width="10"')+P('M342 238Q365 217 380 242T372 286T392 327H342Q319 302 336 282T342 238Z','#b9aad0')+E(420,346,24,11,'#b9aad0')+P('M449 226Q445 211 453 198L445 185M453 198L466 184','none','stroke="#8494A7" stroke-width="2"')+E(445,185,4,4,'#DB96AB')+E(466,184,4,4,'#DB96AB');
  add('細胞外',93,125);add('親水性頭部',81,235,-15,-27);add('疎水性の尾部',107,272,-24,-17);add('脂質二重層（膜1枚）',530,279,24,5);add('チャネルタンパク質',202,279,-28,-19);add('膜貫通タンパク質',360,289,23,20);add('表在性タンパク質',420,346,24,23);add('糖鎖（真核細胞膜の例）',453,198,24,-23);add('細胞質基質',110,440);
 }else if(id==='cent'){
  v=G(207,225,3.05,vCent())+E(451,260,93,93,'#f9f4de');for(let i=0;i<9;i++){let ang=i*40-90;const [u,w]=circlePoint(65,ang);v+=G(451+u,260+w,1,E(-7,0,5.2,5.2,'#e6cb73')+E(3,0,5.2,5.2,'#e6cb73')+E(13,0,5.2,5.2,'#e6cb73'),ang+90)}
  add('一対の中心小体',216,217,-25,27);add('中心小体の縦断模式',142,248,-31,30);add('中心小体の横断模式',451,260);add('9組の三連微小管',451,195,35,-27);
 }else if(id==='rib'){
  v=G(304,255,11,organ('rib'))+P('M84 268H526','none','stroke="#8064A2" stroke-width="4"')+P('M310 133Q316 109 329 100T351 76','none','stroke="#DB96AB" stroke-width="3"')+dots([[310,133],[315,114],[329,100],[341,88],[351,76]],6,'#DB96AB');
  add('大サブユニット',304,159,-35,-8);add('小サブユニット',304,324,33,18);add('mRNA',471,268,24,-24);add('伸長中のポリペプチド（模式）',341,88,22,-18);
 }else if(id==='vac'){
  v=R(53,69,497,447,45,'#b1c4a4')+R(73,89,457,407,32,V3.cyto)+R(78,94,447,397,28,'none','stroke="'+C('mem')+'" stroke-width="2.3"')+P('M161 141Q180 122 214 122H452Q495 122 495 162V421Q495 462 450 462H211Q161 462 161 411V141Z',C('vac'))+G(117,306,.51,vNuc(false))+G(121,310,.40,vNucleolus());
  add('細胞壁',64,180,-24,-11);add('細胞膜',78,240,-26,-14);add('液胞膜（膜1枚）',161,190,-24,-20);add('細胞液',328,280);add('周辺の細胞質',117,391,-27,22);add('核（周辺に位置する例）',121,310,-28,-13);
 }else if(id==='cytoSk'){
  // Cross-section examples; different fibers are not drawn to identical scales.
  v=P('M90 110Q237 80 460 110','none','stroke="#8494A7" stroke-width="17"')+P('M90 110Q237 80 460 110','none','stroke="#edf1f5" stroke-width="10"')+E(460,110,9,9,'#8494A7')+E(460,110,4.6,4.6,'white');
  for(let i=0;i<19;i++){let x=94+i*20;v+=E(x,256+Math.sin(i*.8)*5,7,7,'#9aabc0')+E(x+8,268-Math.sin(i*.8)*5,7,7,'#b6c3d0')}
  v+=P('M95 413Q120 384 145 413T195 413T245 413T295 413T345 413T395 413T445 413M95 413Q120 442 145 413T195 413T245 413T295 413T345 413T395 413T445 413','none','stroke="#8494A7" stroke-width="5"');
  add('微小管（中空の管）',460,110,27,20);add('アクチンフィラメント（2本の鎖）',246,258,25,-25);add('中間径フィラメント（動物細胞の例）',246,413,23,-27);
 }else if(id==='dna'){
  v=g(296,295,2.25,vDna());add('染色体DNAの折りたたみ',290,250,30,-22);add('核膜のない領域（核様体）',210,410); 
 }else return show?detailArtPrevious(id):detailArtPrevious(id).replace(/<ellipse\b[^>]*fill="white"[^>]*stroke-width="1\.3"[^>]*\/>/g,'').replace(/<ellipse\b[^>]*fill="#edf3eb"[^>]*\/>/g,'').replace(/<text\b[^>]*>[\s\S]*?<\/text>/g,'');
 if(show){
  v+='<g class="detail-markers">'+L.map(([n,x,y,dx,dy],i)=>{let cx=x+dx,cy=y+dy;return (dx||dy?P('M'+x+' '+y+'L'+cx+' '+cy,'none','stroke-width="1.15"')+E(x,y,2,2,'white'):'')+E(cx,cy,9,9,'white','stroke-width="1.2"')+T(cx,cy+4,String(i+1),'text-anchor="middle" font-size="11" font-weight="700" fill="#303840" stroke="none"')}).join('')+'</g>';
  v+='<g class="detail-key">'+L.map(([n],i)=>{let yy=47+i*Math.min(46,494/Math.max(1,L.length-1));return E(624,yy,10,10,'#edf3eb','stroke-width="1"')+T(624,yy+4,String(i+1),'text-anchor="middle" font-size="11" stroke="none"')+T(642,yy+4,n,'font-size="13" class="detail-name" fill="#303840" stroke="none"')}).join('')+'</g>';
 }

 return S(v,show?900:600,580).replace('stroke-width="1.7"','stroke-width="1.25"');
}
const detailArtPrevious=detailArt;
cellArt=vCell;detailArt=vDetail;

// All specimens in one row use the same representative physical scale.
// Cell-body silhouettes intentionally omit external appendages; molecular row compares membrane thickness.
sizeArt=function(){
 const row=(title,desc,body,h=300)=>'<section class="panel sizepanel"><h3>'+title+'</h3><p class="muted">'+desc+'</p>'+S(body,760,h)+'</section>';
 const lab=(x,y,s)=>T(x,y,s,'text-anchor="middle" font-size="14" fill="#303840" stroke="none"');
 let a=R(30,30,300,190,24,'#b1c4a4')+R(35,35,290,180,20,V3.cyto)+P('M95 67H285Q305 67 305 88V178Q305 196 286 196H95Q75 196 75 178V88Q75 67 95 67Z',C('vac'))+G(57,134,.22,vNuc(false))+G(59,136,.20,vNucleolus())+vCh(121,52,.17)+vCh(202,52,.17)+vCh(273,52,.17)+vCh(154,205,.13)+vCh(247,205,.13);
 a+=E(445,124,50,43,V3.cyto,'stroke="'+C('mem')+'" stroke-width="2"')+G(436,121,.18,vNuc(false))+G(438,122,.15,vNucleolus())+vM(468,145,.105,-20)+R(573,121,10,5,2.5,V3.om,'stroke-width=".9"')+lab(180,250,'植物細胞：60 µm')+lab(445,250,'動物細胞：20 µm')+lab(590,156,'細菌：2 µm');
 let b=G(100,115,128/122,vNuc(false))+G(110,123,128/122,vNucleolus())+vCh(286,115,96/157)+vM(458,115,48/134)+R(600,107,32,16,8,V3.om)+R(602,109,28,12,6,V3.cyto)+lab(100,215,'核：8 µm')+lab(286,215,'葉緑体：6 µm')+lab(458,215,'ミトコンドリア：3 µm')+lab(616,215,'細菌：2 µm');
 let c=G(185,118,100/36,organ('rib'));for(let i=0;i<11;i++){let x=405+i*24;c+=E(x,101,4,4,C('mem'))+E(x,125,4,4,C('mem'))+P('M'+(x-2)+' 105v8m4 -8v8M'+(x-2)+' 121v-8m4 8v-8','none','stroke-width="1.2"')}
 c+=lab(185,212,'リボソーム：25 nm')+lab(525,212,'細胞膜の厚さ：8 nm');
 return row('細胞レベル','同じ縮尺で細胞本体の代表的な長径を比較（細菌の付属器を除く）。',a,280)+row('細胞小器官レベル','この段では同じ縮尺。上段より3.2倍拡大。',b,255)+row('分子・膜レベル','同じ縮尺でリボソームの代表的な幅と脂質二重層1枚の厚さを比較。膜の横方向の長さは任意。',c,245);
};
