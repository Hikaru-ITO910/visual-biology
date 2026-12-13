'use strict';
// AI artwork is separate from editable coordinate overlays. Coordinates use the
// original 724 x 724 panel space; the SVG image and hits share the same viewBox.
const aiPath=(d)=>'<path d="'+d+'"/>';
const aiOval=(x,y,rx,ry,rot=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" transform="rotate('+rot+' '+x+' '+y+')"/>';
const aiCircle=(x,y,r)=>aiOval(x,y,r,r);
const aiDots=(p,r=10)=>p.map(([x,y])=>aiCircle(x,y,r)).join('');
const aiStroke=(d,w=16)=>'<path d="'+d+'" fill="none" stroke-width="'+w+'" data-stroke="true"/>';
const AI_REGIONS={
 animal:{
  cyto:aiOval(359,364,327,325),
  mem:aiStroke('M360 29C551 15 701 150 701 353C708 547 551 709 362 706C167 720 13 559 13 364C10 174 168 29 360 29Z',16),
  cytoSk:aiStroke('M70 290Q130 120 299 57M530 110Q579 156 639 200M616 481Q653 432 665 388M75 522Q143 613 282 651M349 665Q410 641 461 637',14),
  nuc:aiOval(272,237,121,110),
  nucleolus:aiCircle(272,234,43),
  rer:aiPath('M84 243Q98 204 139 209L145 281Q183 330 284 345Q358 350 399 300L409 220L451 208Q499 277 461 345L415 383L413 432Q338 474 208 463L175 440L179 400Q88 396 81 335Z'),
  ser:aiPath('M416 182Q434 165 453 190L480 218L482 199Q512 177 528 205Q558 197 576 191Q616 179 609 222L579 234Q626 226 635 252Q635 275 600 273L576 307Q599 329 564 343L539 350Q510 403 480 389L450 375L475 333Q477 304 463 289L449 260Z'),
  gol:aiPath('M372 522Q377 489 424 485Q460 450 492 448Q526 438 544 465L563 475L561 512Q576 546 550 583Q529 616 467 624Q418 634 394 609L372 572Z'),
  mito:aiOval(433,109,77,45,-20)+aiOval(125,465,50,76,-31)+aiOval(589,401,75,45,-26),
  lys:aiCircle(148,167,22)+aiCircle(628,303,30)+aiCircle(298,606,29),
  per:aiCircle(500,162,24)+aiCircle(185,565,23),
  cent:aiPath('M221 538L273 473Q289 467 301 487L291 521L323 505Q342 509 342 532L278 575Q251 576 222 558Z'),
  ves:aiDots([[452,422],[464,435],[419,472],[463,471],[389,508],[591,500],[578,550],[515,602],[397,619],[358,585]],14),
  rib:aiDots([[315,64],[346,76],[290,103],[217,117],[115,194],[62,330],[48,374],[204,471],[227,500],[326,635],[351,647],[556,583],[600,464],[662,342],[648,236],[558,175],[399,180],[421,442]],8)
 },
 plant:{
  cyto:aiPath('M163 75H552Q580 76 596 112L662 235L661 518Q654 579 571 634L160 640Q58 591 56 512L51 242Z'),
  wall:aiStroke('M136 28L152 43Q160 56 214 56H535Q570 53 588 27L609 40L613 95L698 233L695 538L587 658L567 697L151 698L130 665L33 585L45 545L32 238L119 98Z',22),
  mem:aiStroke('M183 72H542Q573 70 593 107L665 241V506Q658 569 590 620Q568 645 520 644H179Q146 643 111 614Q59 570 55 516L51 243Q83 187 125 110Q148 71 183 72Z',9),
  vac:aiPath('M391 227Q426 190 479 201Q528 209 546 272L585 337Q609 392 570 445Q551 473 500 488Q467 500 416 547Q376 590 318 570Q251 563 224 510Q199 473 209 416Q214 366 264 340Q342 299 391 227Z'),
  nuc:aiOval(199,208,87,76),
  nucleolus:aiCircle(198,204,28),
  rer:aiPath('M84 189L112 164L107 218Q103 274 151 286Q217 313 273 275L288 250L288 217L310 171L324 186Q346 229 316 270L279 313Q251 354 199 352Q125 348 82 299L70 249Z')+aiStroke('M207 105Q268 95 320 143M271 94Q300 95 328 125',18),
  ser:aiPath('M329 206Q345 191 353 210L349 232Q369 203 380 208Q394 220 372 248L359 263Q349 296 320 294Q298 317 289 304Q281 290 304 277L320 247Z'),
  gol:aiPath('M79 349Q107 336 129 347Q172 344 187 372L188 402Q183 427 150 436L105 435Q76 421 75 396Z'),
  chl:aiOval(428,138,89,51)+aiOval(603,261,53,88,-4)+aiOval(162,528,94,59,38)+aiOval(535,556,100,56,-29),
  mito:aiOval(550,126,32,46,-38)+aiOval(620,436,30,48,25)+aiOval(308,602,56,31,5),
  ves:aiDots([[89,342],[113,342],[153,349],[72,367],[197,376],[65,396],[80,423],[104,432],[161,440],[186,425]],10),
  pd:aiPath('M343 35H367V86H343Z M19 222L65 231L63 253L15 244Z M15 434L64 429L67 454L14 460Z M651 351H705V377H651Z M371 632H396V693H371Z'),
  rib:aiDots([[187,94],[166,114],[245,89],[355,162],[420,203],[395,185],[570,217],[602,159],[635,191],[637,326],[619,361],[637,376],[570,474],[634,490],[411,588],[390,616],[300,645],[248,625],[264,559],[187,457],[195,399],[64,319]],8)
 },
 bacteria:{
  cyto:aiPath('M127 402L414 250Q480 210 522 260Q570 324 504 401L225 554Q153 589 116 526Q79 461 127 402Z'),
  om:aiStroke('M83 399Q104 367 147 342L400 198Q477 154 535 193Q587 226 578 301Q577 379 517 426L250 583Q170 630 103 603Q41 577 47 498Q46 445 83 399Z',17),
  peri:aiStroke('M96 413Q112 381 154 357L413 212Q481 173 529 211Q575 246 558 306Q556 371 507 410L241 567Q175 605 120 580Q68 557 68 501Q67 453 96 413Z',17),
  pg:aiStroke('M111 422Q125 395 163 373L426 225Q478 206 515 237Q555 273 538 324Q524 372 488 400L231 550Q169 588 125 555Q83 526 90 480Q94 445 111 422Z',9),
  mem:aiStroke('M122 430Q135 403 170 383L429 239Q476 219 508 248Q544 282 525 327Q512 370 479 391L225 540Q171 574 132 544Q96 518 102 479Q106 449 122 430Z',8),
  dna:aiOval(316,405,122,61,-30),
  plasmid:aiCircle(171,498,26)+aiCircle(449,300,24),
  rib:aiDots([[437,261],[399,283],[374,308],[331,321],[290,341],[201,393],[174,423],[149,443],[126,482],[218,512],[250,519],[293,493],[322,477],[371,448],[418,420],[454,387],[468,346],[499,320],[491,369]],8),
  pili:aiStroke('M101 352L75 331M159 318L132 277M199 293L180 251M259 270L234 225M288 246L275 193M339 222L316 177M394 193L383 153M445 177L445 139M576 334L619 345M554 390L596 409M520 438L542 477M481 480L499 515M408 521L435 559M348 554L370 598M286 586L309 634M222 610L234 659M138 608L126 651M94 578L59 623M61 531L14 550M50 478L10 479M61 416L24 398',13),
  flag:aiStroke('M523 197Q549 174 551 147Q553 112 599 106Q636 100 646 72Q667 57 700 47M550 232Q584 202 597 176Q614 161 652 158Q679 146 680 119Q692 95 709 86M573 277Q612 268 624 241Q643 215 682 215Q710 206 710 154',18)
 }
};
const AI_DETAIL_IDS=new Set(['mito','chl','mem','nuc','rer','ser','gol','lys','vac','wall','cent','cytoSk','rib','per','ves','nucleolus','pd','dna','plasmid','pili','flag','cyto','envelope']);
const AI_APPROVED=new Set(['mito','chl','mem']);
const AI_CONTEXT=new Set(['nucleolus','pd','per','ves','wall','dna','plasmid','pili','flag','cyto']);
function aiImage(id){const rev='?v=20261214-2';if(id==='rib')return 'new-art/ribAtlas.svg'+rev;if(id==='yeast')return 'new-art/yeastAtlas.svg'+rev;return typeof NEW_CELL_ART!=='undefined'&&NEW_CELL_ART.has(id)?'new-art/'+id+'.svg'+rev:'ai-images/'+id+'.webp'}
function aiDetailId(id,cell){const custom=typeof newDetailAsset==='function'?newDetailAsset(id,cell):null;if(custom)return custom;return (['om','pg','peri','bactEnvelope'].includes(id)||(id==='mem'&&cell==='bacteria'))?'envelope':id}
function aiWhole(t,opt={}){
 const regions=AI_REGIONS[t], interactive=opt.interactive!==false, selected=opt.selected;
 let a='<svg class="diagram ai-diagram" viewBox="0 0 724 724" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="'+TYPES[t].label+'のAI模式図"><image href="'+aiImage(t)+'" x="0" y="0" width="724" height="724" pointer-events="none"/>';
 if(interactive)for(const [id,shape] of Object.entries(regions)){
  if(!TYPES[t].ids.includes(id))continue;
  a+='<g class="ai-hit '+(selected===id?'ai-selected':'')+'" data-structure="'+id+'" data-part="'+id+'" role="button" tabindex="0" aria-label="'+(opt.label===false?'構造':D[id][0])+'" fill="transparent" stroke="transparent">'+shape+'</g>';
 }
 return a+'</svg>';
}
function aiDetailPanel(id,cell,labels){
 const a=aiDetailId(id,cell);
 if(!AI_DETAIL_IDS.has(a))return '';
 const status=AI_APPROVED.has(a)?'採用原画（確認用改良版）':AI_CONTEXT.has(a)?'AI全体図からの部分拡大（暫定）':'AI生成素材からの切り出し（暫定）';
 const markers={
  mito:[[114,674,'外膜'],[320,772,'膜間腔'],[672,529,'内膜・クリステ'],[844,488,'マトリックス'],[864,493,''],[850,490,'']],
  chl:[[135,511,'外包膜'],[170,517,'内包膜'],[880,485,'ストロマ'],[746,230,'グラナ'],[975,521,'連結膜'],[805,789,'DNA']],
  mem:[[603,168,'糖鎖'],[93,417,'親水性頭部'],[94,530,'疎水性尾部'],[830,525,'チャネルタンパク質'],[200,523,'コレステロール（模式）']]
 };
 // Original artwork stays untouched. Labels are only in the separate structural
 // diagram and explanatory panel, avoiding ambiguous marker placement on the raster.
 const note=a==='mem'?'動物細胞膜の模式図。コレステロールの縮合環・向きは略記しています。実際は6員環3個と5員環1個からなる構造です。':a==='chl'?'グラナとストロマラメラは包膜と独立した膜系です。生成図の一部の接続表現は下の構造確認用SVGで補ってください。':a==='mito'?'ATP合成酵素の触媒部はマトリックス側。クリステ内腔は膜間腔と連続します。':a==='envelope'?'グラム陰性菌の外被。外膜・ペプチドグリカン層・細胞膜の順序を下の構造確認用SVGでも確認してください。':'AIのイラストは形態の観察用です。詳細な膜構造・区画・名称は下の構造確認用SVGを参照してください。';
 return '<div class="ai-detail-art '+(AI_APPROVED.has(a)?'':'ai-preview-crop')+'"><img class="ai-detail-img" src="'+aiImage(a)+'" alt="'+(labels?D[id]?.[0]||'細菌外被':'構造の原画')+'" /><p class="muted ai-status">'+status+(labels?'｜'+note:'')+'</p></div>';
}
const AI_QUIZ=[
 ['animal','核膜に連続する膜系はどれですか？',['粗面小胞体','ゴルジ体','ミトコンドリア'],0,'外核膜は小胞体膜と連続します。'],
 ['animal','ATP合成酵素の触媒部が向く区画は？',['膜間腔','マトリックス','細胞質基質'],1,'ミトコンドリアのATP合成酵素は内膜に埋まり、触媒部はマトリックス側です。'],
 ['plant','グラナとは何ですか？',['包膜の重なり','チラコイドの積層','細胞壁の層'],1,'チラコイドが積み重なった構造をグラナと呼びます。'],
 ['plant','成熟した葉肉細胞で核や小器官が周辺にある主な理由は？',['大きな中央液胞がある','核膜がない','外膜がある'],0,'中央液胞が発達すると細胞質は周辺に分布します。'],
 ['bacteria','グラム陰性菌の細胞外被を外側から並べると？',['細胞膜→外膜→細胞壁','外膜→ペプチドグリカン層→細胞膜','ペプチドグリカン層→核膜→外膜'],1,'外膜と細胞膜の間のペリプラズムに薄いペプチドグリカン層があります。'],
 ['bacteria','核様体と真核細胞の核の違いは？',['核様体は核膜をもたない','核様体にDNAがない','真核細胞にリボソームがない'],0,'核様体は膜で囲まれていないDNA領域です。']
];
let aiQuizIndex=0,aiQuizScore=0,aiQuizAnswered=false;
function aiQuiz(){
 if(aiQuizIndex>=AI_QUIZ.length){work.innerHTML='<div class="panel"><h2>結果：'+aiQuizScore+' / '+AI_QUIZ.length+'</h2><p>図鑑に戻って構造を復習しましょう。</p><div id="aiQuizButtons" class="row"></div></div>';$('aiQuizButtons').append(btn('もう一度',()=>{aiQuizIndex=aiQuizScore=0;aiQuizAnswered=false;aiQuiz()}),btn('図鑑へ',()=>change(0)));return}
 const [t,q,answers,correct,reason]=AI_QUIZ[aiQuizIndex];work.innerHTML='<div class="layout"><div class="panel">'+(artMode==='ai'?aiWhole(t,{interactive:false}):cellArt(t,{interactive:false}))+'</div><div class="panel"><small>問題 '+(aiQuizIndex+1)+' / '+AI_QUIZ.length+'</small><h2>'+q+'</h2><div id="aiAnswers" class="answers"></div><p id="aiQuizFeedback" aria-live="polite"></p><div id="aiQuizNext"></div></div></div>';
 aiQuizAnswered=false;answers.forEach((s,i)=>$('aiAnswers').append(btn(s,()=>{if(aiQuizAnswered)return;aiQuizAnswered=true;if(i===correct)aiQuizScore++;$('aiQuizFeedback').textContent=(i===correct?'正解。':'正答：'+answers[correct]+'。')+reason;$('aiAnswers').querySelectorAll('button').forEach(b=>b.disabled=true);$('aiQuizNext').append(btn('次へ',()=>{aiQuizIndex++;aiQuiz()}));})));
}

