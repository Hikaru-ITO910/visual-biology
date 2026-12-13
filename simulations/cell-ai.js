'use strict';
// AI artwork is separate from editable coordinate overlays. Coordinates use the
// original 724 x 724 panel space; the SVG image and hits share the same viewBox.
const aiPath=(d)=>'<path d="'+d+'"/>';
const aiOval=(x,y,rx,ry,rot=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" transform="rotate('+rot+' '+x+' '+y+')"/>';
const aiCircle=(x,y,r)=>aiOval(x,y,r,r);
const aiDots=(p,r=10)=>p.map(([x,y])=>aiCircle(x,y,r)).join('');
const aiStroke=(d,w=16)=>'<path d="'+d+'" fill="none" stroke-width="'+w+'" data-stroke="true"/>';
const AI_REGIONS={};
const AI_DETAIL_IDS=new Set(['mito','chl','mem','nuc','rer','ser','gol','lys','vac','wall','cent','cytoSk','rib','per','ves','nucleolus','pd','dna','plasmid','pili','flag','cyto','envelope']);
const AI_APPROVED=new Set(['mito','chl','mem']);
const AI_CONTEXT=new Set(['nucleolus','pd','per','ves','wall','dna','plasmid','pili','flag','cyto']);
function aiImage(id){const rev='?v=20261214-2';if(id==='rib')return 'new-art/ribAtlas.svg'+rev;if(id==='yeast')return 'new-art/yeastAtlas.svg'+rev;return typeof NEW_CELL_ART!=='undefined'&&NEW_CELL_ART.has(id)?'new-art/'+id+'.svg'+rev:'ai-images/'+id+'.webp'}
function aiDetailId(id,cell){const custom=typeof newDetailAsset==='function'?newDetailAsset(id,cell):null;if(custom)return custom;return (['om','pg','peri','bactEnvelope'].includes(id)||(id==='mem'&&cell==='bacteria'))?'envelope':id}
function aiWhole(t,opt={}){
 if(primaryModels[t]){
  const svg=drawPrimary(t,null).replace('class="model" aria-hidden="true"', 'class="diagram" aria-label="'+primaryModels[t].name+'"').replaceAll('id="','id="'+t+'-').replaceAll('url(#','url(#'+t+'-');
  return opt.interactive===false?svg:svg.replaceAll('data-spot=', 'role="button" tabindex="0" style="cursor:pointer" data-part=')
 }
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

