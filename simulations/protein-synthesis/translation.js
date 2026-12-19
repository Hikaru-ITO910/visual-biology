const aa={
 M:['Met','メチオニン','AUG'],Q:['Gln','グルタミン','CAG'],I:['Ile','イソロイシン','AUU'],F:['Phe','フェニルアラニン','UUU'],
 V:['Val','バリン','GUU'],K:['Lys','リシン','AAG'],T:['Thr','トレオニン','ACC'],L:['Leu','ロイシン','CUG'],
 G:['Gly','グリシン','GGU'],E:['Glu','グルタミン酸','GAA'],P:['Pro','プロリン','CCU'],S:['Ser','セリン','UCU'],
 D:['Asp','アスパラギン酸','GAU'],N:['Asn','アスパラギン','AAC'],A:['Ala','アラニン','GCU'],R:['Arg','アルギニン','CGU'],
 Y:['Tyr','チロシン','UAC'],H:['His','ヒスチジン','CAC']
};
const res=protein.seq.split('').map(l=>aa[l]),codons=res.map(a=>a[2]).concat('UAA');
const complement={A:'U',U:'A',G:'C',C:'G'};
const colors={M:'Gly',Q:'Ala',I:'O',F:'N',V:'O',K:'N',T:'Gly',L:'Ala',G:'Gly',E:'O',P:'Ala',S:'Gly',D:'O',N:'Ala',A:'Ala',R:'N',Y:'N',H:'Gly'};
function translationState(t){
 const start=t<26.5?19.5:t<31.5?26.5:31.5;
 let n=t<26.5?1:t<31.5?2:3;
 let f=clamp((t-start)/[0,7,5,4][n]),fast=t>=35.5&&t<44.5,end=t>=44.5;
 if(fast||end){n=Math.min(76,4+Math.floor(smooth(35.5,44.5,t)*72));f=0}
 const dock=smooth(.01,.3,f),bind=smooth(.4,.58,f),shift=smooth(.65,.86,f),exit=smooth(.82,1,f);
 const release=smooth(46.5,49,t),count=n+(bind>.55?1:0);
 return {n,dock,bind,shift,exit,fast,end,count,release}
}
function translation(t,table,labels,mob){
 const {n,dock,bind,shift,exit,fast,end,count,release}=translationState(t);
 const W=mob?700:1100,mid=W/2,fs=mob?24:20;
 const textLine='アミノ酸 '+count+' / 76　   ペプチド結合 '+(count-1)+' 個';
 if(table){
  let s=txt(mid,30,textLine,'#203c32',fs);
  const cols=mob?8:13,rows=Math.ceil(76/cols),width=(W-36)/cols,rh=mob?55:54;
  for(let i=0;i<76;i++){
   const x=18+(i%cols+.5)*width,y=77+Math.floor(i/cols)*rh;
   let cur=i===count-1;
   s+=rect(x-width/2+2,y-24,width-4,49,7,cur?'#d4e9db':i<count?'#e5ede2':'#f8fbf7','stroke="'+(cur?mint:'#cad8ce')+'"');
   s+=txt(x,y-10,res[i][2],i<count?mint:'#607567',mob?20:17,550)+txt(x,y+11,labels?res[i][0]:'?',i<count?'#203c32':'#576b60',mob?20:17,600);
  }
  const x=18+(76%cols+.5)*width,y=77+Math.floor(76/cols)*rh;
  s+=rect(x-width/2+2,y-24,width-4,49,7,'#f9e5e9','stroke="'+pink+'"')+txt(x,y-10,'UAA',pink,mob?20:17)+txt(x,y+11,labels?'終止':'?',pink,mob?19:16);
  return defs+s;
 }
 let s=defs+'<defs><linearGradient id="rib" x2=".1" y2="1"><stop stop-color="#8eb6a4" stop-opacity=".5"/><stop offset=".46" stop-color="#b0cbb5" stop-opacity=".42"/><stop offset="1" stop-color="#93b6a2" stop-opacity=".83"/></linearGradient></defs>';
 const stop=smooth(44.6,46.3,t),step=116,px=mid-step*shift,ax=px+step,vy=mob?96:0;
 const k=fast?smooth(35.5,36.2,t)*(1-smooth(43.9,44.5,t)):0;
 const showFast=fast&&k>.4&&n<76;
 s+=txt(mid,mob?34:19,textLine,'#203c32',fs,600);
 const g=(a,dy=0,x=mid)=>'translate('+x+' '+(vy+dy)+')';
 let rib=path('M-216 286 Q-246 235 -224 198 Q-213 176 -189 179 Q-173 136 -138 142 Q-112 95 -46 110 Q-17 100 16 123 Q49 126 66 116 Q113 89 155 125 Q205 116 213 176 Q254 209 220 285 Q135 302 0 284 Q-145 300 -216 286Z','#648b79',1.9,'style="fill:url(#rib)"');
 rib+=path('M-186 189Q-170 150 -132 153 Q-116 119 -68 119M103 119Q137 114 150 136Q193 131 202 169','#ffffff99',4);
 rib+=path('M-217 343Q-237 377 -164 380Q-91 405 -33 378Q44 400 122 382 Q210 388 225 343Q150 330 0 337Q-141 331 -217 343Z','#648b79',1.8,'style="fill:url(#rib)"');
 for(let i=-1;i<=1;i++)rib+=txt(i*step,361,['E','P','A'][i+1],i===0?mint:i===1?amber:'#38594a',20,700);
 s+=group(rib,1-release*.65,g(0,release*6));
 // The message passes through the ribosome one codon at a time.
 let mrna=path('M'+(-W/2+10)+' 320H'+(W/2-10),'#479b90',6);
 if(!showFast){
  for(let i=Math.max(0,n-6);i<=Math.min(76,n+5);i++){
   const x=(i-n+1-shift)*step;if(Math.abs(x)>W/2-49)continue;
   const active=i===n-1||i===n;
   const color=i===76?pink:i===n-1?mint:amber;
   mrna+=rect(x-50,300,100,40,9,active?'#ffffff':'#f9faf7','stroke="'+(active?color:'#b2c9ba')+'" stroke-width="'+(active?2.2:1.4)+'"')+
   txt(x,319,codons[i],active?color:'#526b5c',24,700,'middle','letter-spacing="3" font-family="monospace"');
  }
 }else{
  for(let i=-5;i<=5;i++)mrna+=rect((i-.5)*step,301,103,38,9,'#dcece3','stroke="#8cb4a0"');
  mrna+=rect(-145,300,290,41,10,'#eaf0e6')+txt(0,320,'コドンを順に読む',mint,22);
 }
 if(labels)mrna+=txt(-W/2+28,361,'5′','#226d5c',fs)+txt(W/2-28,361,'3′','#226d5c',fs)+txt(-W/2+50,282,'mRNA',mint,fs);
 s+=group(mrna,1-release*.68,g(0,20*release));
 function trna(i,x,y,alpha,attached,col){
  let p=path('M-7 180V207Q-45 179 -47 213T-12 230L-9 250H9L12 230Q49 249 47 213T7 207V180Z',col,4,'fill-opacity=".18" style="fill:'+col+'"')+path('M-7 189h14m-14 11h14m-17 34h20m-20 8h20',col,2);
  p+=group(path('M0 177V151',col,5),attached);
  p+=rect(-42,251,84,35,8,'#fff','stroke="'+col+'" stroke-width="2"')+txt(0,268,showFast?'•••':codons[i].split('').map(x=>complement[x]).join(''),col,22,650,'middle','letter-spacing="3" font-family="monospace"');
  if(y===0)p+=path('M-18 289v7M0 289v7M18 289v7',col,2.2);
  return group(p,alpha*(1-release),g(0,y,x))
 }
 s+=trna(n-1,px-exit*140,-exit*66,(1-exit)*(1-.06*k),1-bind,mint);
 if(showFast)s+=trna(n,ax,-10*(1-Math.cos(t*6)),.75,0,amber);
 if(!end&&!fast)s+=trna(n,ax+140*(1-dock),-88*(1-dock),smooth(0,.65,dock),1,amber);
 if(end){
  const rf=path('M-36 280Q-52 256 -22 228T-16 175Q0 144 28 178T37 232Q65 272 28 285Z',pink,3,'style="fill:#f6dce4"')+txt(0,226,'RF','#8f2944',22);
  s+=group(rf,stop*(1-release),g(0,-90*(1-stop),ax+80*(1-stop)));
 }
 const growing=(u,n)=>{
  const len=Math.min(1,(n-1)/9),u1=(1-u)*len;
  const span=(mob?265:369)*len;
  return [mid-span*(1-u),151-79*Math.min(1,u1*2.65)+Math.sin(u1*5.8*Math.PI)*32*Math.min(1,u1*4)];
 };
 let pts=[];
 const total=(fast||end)?n:n+1;
 
 for(let i=0;i<total;i++){
  let j=n-1-i;
  let x=px+bind*63,y=151-bind*29;
  if(j<0){x=ax+140*(1-dock);y=151-88*(1-dock)}
  else if(j>0){
   x-=Math.min(6,j)*53;y-=Math.min(2,j)*28+Math.sin(j*1.5)*8;
   if(j>5){x=mid-255-28*Math.sin((j-5)*.55);y=99-(j-5)*25}
  }
  if(fast||end){
   const spread=smooth(4,12,n);
   const u=i/Math.max(1,n-1);
   const [xp,yp]=growing(u,n);
   const compress=spread;
   x=mix(x,xp,compress);y=mix(y,yp,compress);
   if(end){
    x=mix(x,(u-.5)*(W*.82)+mid,release);
    y=mix(y,110+45*Math.sin(u*3.15*Math.PI+.36),release);
   }
  }
  pts.push([x,y]);
 }
 let chain='';
 const r=(fast||end)?Math.max(4.3+release*1.15,Math.min(25,(mob?164:202)/(n-1))):25;
 for(let i=1;i<pts.length;i++)chain+=group(rod(pts[i-1],pts[i],false,true,false,Math.min(10,r)),i===n?bind:1);
 for(let i=0;i<pts.length;i++){
  let rad=r;
  chain+=group(solidBall(...pts[i],rad,colors[protein.seq[i]],r>=21?res[i][0]:'',17),i===n?smooth(0,.65,dock):1);
 }
 s+=group(chain,1,g(0,0,0));
 if(labels){
  if(!mob){
   s+=group(lead(144,162,mid-215,197,blue)+tag(144,144,'リボソーム',blue),1-release);
   if(n===1&&dock<.01)s+=group(path('M845 220H'+(mid+56),mint)+tag(895,220,'tRNA',mint));
   if(!fast&&!end)s+=group(path('M910 217H'+(ax+162)+'L'+(ax+54)+' 208',amber)+tag(958,217,'tRNA',amber),dock*(1-exit));
   if(end)s+=group(path('M885 218H'+(ax+57),pink)+tag(944,218,'解離因子',pink),stop*(1-release));
  }else{
   s+=group(txt(161,544,'リボソーム',blue,fs)+path('M161 516L197 480',blue)+(end?txt(530,544,'解離因子（RF）',pink,fs):''),1-release);
   if(!end&&!fast&&n===1&&dock<.1)s+=group(path('M610 240H535L'+(px+57)+' 296',mint)+txt(611,210,'tRNA',mint,fs),1-exit);
  }
  if(showFast)s+=txt(mid+140,mob?144:71,'伸長を早送り中',amber,fs);
  if(release>.82)s+=group(txt(69,vy+182,'N末端',mint,fs)+txt(W-69,vy+174,'C末端',lilac,fs),smooth(.82,1,release));
 }
 return s;
}
