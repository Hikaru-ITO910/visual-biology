'use strict';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
function smooth(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const C='#465970',N='#245eab',O='#b73748',H='#44534c',mint='#1d7767',amber='#a56b13',pink='#b73750',blue='#2c649c',lilac='#7d54a4';
const inks={C,N,O,H};
const palette={
 C:['#c1d1e2','#7186a2','#3c536e','#24374e'],
 N:['#91d3ff','#458df6','#2456c8','#152c80'],
 O:['#ffacaa','#ff5c67','#d62a45','#801835'],
 H:['#ffffff','#f2f8ff','#b6cade','#839ab9'],
 Gly:['#a9ffec','#43d4be','#15998d','#145259'],
 Ala:['#f8dbff','#c28bfa','#8654ce','#51348c']
};
function sphereDef(id,arr){
 return '<radialGradient id="g'+id+'" cx="36%" cy="27%" r="77%">'+arr.map((c,i)=>'<stop offset="'+[0,.39,.81,1][i]+'" stop-color="'+c+'"/>').join('')+'</radialGradient>';
}
const defs='<defs>'+Object.entries(palette).map(p=>sphereDef(...p)).join('')+
'<radialGradient id="shine" cx="50%" cy="50%" r="50%"><stop stop-color="white" stop-opacity=".85"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>'+
'<linearGradient id="bar" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#546783"/><stop offset=".19" stop-color="#d1dbeb"/><stop offset=".36" stop-color="#afc2d9"/><stop offset=".86" stop-color="#546985"/><stop offset="1" stop-color="#435670"/></linearGradient>'+
'<linearGradient id="cn" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#f9ab52"/><stop offset=".27" stop-color="#fff5b7"/><stop offset=".72" stop-color="#ffcd5a"/><stop offset="1" stop-color="#e28527"/></linearGradient>'+
'<filter id="halo" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="8"/></filter></defs>';
function txt(x,y,t,col='#203c32',size=20,weight=600,anchor='middle',extra=''){
 return '<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" dominant-baseline="central" '+extra+'>'+t+'</text>'
}
function circle(x,y,r,fill,extra=''){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>'}
function rect(x,y,w,h,r,fill,extra=''){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+extra+'/>'}
function path(d,col,width=2,extra=''){return '<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>'}
function group(s,alpha=1,transform=''){return alpha<=0?'':'<g opacity="'+clamp(alpha)+'" transform="'+transform+'">'+s+'</g>'}
function solidBall(x,y,r,type,symbol,fs=r*.95,ink='#fff'){
 return '<g transform="translate('+x+' '+y+')">'+circle(0,r*.09,r+1,'#213c3230')+circle(0,0,r,'url(#g'+type+')','stroke="#ffffff48" stroke-width="1.1"')+
 '<ellipse cx="0" cy="'+(-.66*r)+'" rx="'+.56*r+'" ry="'+.26*r+'" fill="url(#shine)" transform="rotate(-31)" opacity=".69"/>'+
 path('M'+(-.58*r)+' '+(.63*r)+' Q0 '+(1.16*r)+' '+(.7*r)+' '+(.51*r),'#ffffff35',1.25)+
 (symbol?txt(0,.5,symbol,ink,fs,700,'middle','style="font-family:Arial,sans-serif;paint-order:stroke;stroke:#1d304022;stroke-width:.8"'):'')+'</g>'
}
function rod(a,b,dbl=false,hot=false,flat=false,w=11){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),sw=flat?(hot?7:3.6):(dbl?w*.66:w);
 let s='';for(const ofs of (dbl?[-7,7]:[0]))s+=rect(0,ofs-sw/2,len,sw,sw/2,flat?(hot?amber:'#687b81'):'url(#'+(hot?'cn':'bar')+')');
 return group(s,1,'translate('+a[0]+' '+a[1]+') rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')');
}
function tag(x,y,label,color,fs=21){
 const w=label.length*fs+fs*1.45,h=fs*1.88;
 return rect(x-w/2,y-h/2,w,h,h*.47,'#ffffff','stroke="'+color+'" stroke-opacity=".68" stroke-width="1.4"')+txt(x,y-1,label,color,fs,650);
}
function lead(x,y,endX,endY,color){return path('M'+x+' '+y+'V'+mix(y,endY,.4)+'L'+endX+' '+endY,color,1.6)+circle(endX,endY,3.3,color)}
function mark(x,y,w,h,r,c,dashed=true){return rect(x,y,w,h,r,c+'10','stroke="'+c+'" stroke-opacity=".8" stroke-width="2.1" '+(dashed?'stroke-dasharray="6 6"':''))}
function sceneMolecule(time,flat,labels,mob){
 const back=time>=64,p=back?1-smooth(66,72.4,time):smooth(7,14.2,time),
 water=smooth(.12,.60,p),join=smooth(mob?.31:.48,.94,p),cn=smooth(.80,.98,p),split=1-smooth(.11,.23,p);
 const X=mob?325:550,Y=mob?310:210;
 const lx=mix(mob?215:253,X-136,join),ly=mix(mob?163:Y,Y,join);
 const rx=mix(mob?451:805,X+136,join),ry=mix(mob?471:Y,Y,join);
 const a=(x,y)=>[lx+x,ly+y],b=(x,y)=>[rx+x,ry+y];
 const at={},edges=[];
 function put(id,k,pos,base='',opt={}){at[id]=[pos,k,opt];if(base)edges.push([base,id,opt])}
 put('a','C',a(0,0));put('r1','H',a(0,-85),'a',{side:'Gly'});put('ha','H',a(0,80),'a');
 put('na','N',a(-94,0),'a');put('h1','H',a(-155,-51),'na');put('h2','H',a(-155,51),'na');
 put('co','C',a(94,0),'a');put('oxo','O',a(94+41*(1-join),-78),'co',{dbl:true});
 put('b','C',b(0,0));put('nb','N',b(-94,0),'b');put('nh','H',b(-94-61*(1-join)-12*join,-51-34*join),'nb');
 put('hb','H',b(0,80),'b');put('r2','C',b(17*join,-84),'b',{side:'Ala'});
 [[-66,-84],[0,-148],[66,-84]].forEach(([x,y],i)=>put('m'+i,'H',b(x+17*join,y),'r2',{side:'Ala'}));
 put('c2','C',b(94,0),'b');put('o2','O',b(135,-78),'c2',{dbl:true});
 put('oh2','O',b(144,68),'c2');put('ho2','H',b(210,68),'oh2');
 const wx=X,wy=Y+(mob?154:101);
 const w=water;
 const bx=(a,b,c,d)=>(1-w)**3*a+3*(1-w)**2*w*b+3*(1-w)*w*w*c+w**3*d;
 const posO=mob?[bx(359,88,167,wx),bx(231,286,579,wy)]:[mix(397,wx,w),mix(278,wy,w)];
 const posH=mob?[bx(296,284,377,wx+54),bx(522,615,553,wy+42)]:[mix(650,wx+54,w),mix(261,wy+42,w)];
 const angle=w*(Math.PI-Math.atan2(42,54)),len=mix(66,Math.hypot(42,54),w);
 put('wo','O',posO,'co',{alpha:split});
 put('wh','H',[posO[0]+Math.cos(angle)*len,posO[1]+Math.sin(angle)*len],'wo');
 put('wh2','H',posH,'nb',{alpha:split});
 edges.push(['wo','wh2',{alpha:smooth(.47,.62,p)}],['co','nb',{alpha:cn,hot:true}]);
 let under='',over='',bonds='',atoms='';
 const ready=1-smooth(.04,.24,p),fs=mob?25:21;
 if(labels){
  const guide=back?ready:1-smooth(5.95,6.15,time);
  const end=cn;
  const side1=mark(lx-36,ly-121,72,72,36,mint,false);
  const side2=mark(rx-93,ry-178,186,136,48,lilac,false);
  under+=group(side1+side2,ready);
  let sideText=path('M'+(lx-38)+' '+(ly-85)+'h-35l-24 -34h-26',mint,1.7)+txt(lx-152,ly-121,'側鎖',mint,fs)+
   path('M'+(rx+94)+' '+(ry-100)+'l23 -25h15',lilac,1.7)+txt(rx+162,ry-127,'側鎖',lilac,fs);
  if(mob)sideText=txt(lx-92,ly-93,'側鎖',mint,fs)+txt(rx+145,ry-151,'側鎖',lilac,fs);
  over+=group(sideText,ready);
  const carb='M'+(lx+107)+' '+(ly-111)+' q64 -24 66 36 l-29 72 20 34 48 3 q60 6 32 60 q-6 13 -41 11 l-75 -2 Q'+(lx+101)+' '+(ly+103)+' '+(lx+64)+' '+(ly+20)+' q-15 -30 9 -72 Z';
  const amin='M'+(rx-140)+' '+(ry-81)+' q-60 -16 -51 46 q13 35 0 70 q-8 66 52 44 l71 -51 q28 -27 0 -56 Z';
  const outline=(d,col)=>'<path d="'+d+'" stroke="'+col+'" stroke-opacity=".85" fill="'+col+'0c" stroke-width="2.2" stroke-dasharray="6 6" stroke-linejoin="round"/>';
  under+=group(outline(carb,pink)+outline(amin,blue),guide);
  if(!mob){
    over+=group(lead(436,63,lx+141,ly-110,pink)+tag(436,44,'カルボキシ基',pink,fs)+lead(646,63,rx-144,ry-80,blue)+tag(646,44,'アミノ基',blue,fs),guide);
  }else{
    over+=group(path('M397 117l49 -24h21',pink)+tag(544,92,'カルボキシ基',pink,fs)+path('M256 471H200',blue)+tag(133,471,'アミノ基',blue,fs),guide);
  }
  const labelName=(x,y,t,abbr,c)=>txt(x-22,y,t,'#203c32',mob?29:24,650)+txt(x+(mob?68:61),y+1,abbr,c,mob?24:19,600);
  over+=group(labelName(mob?169:lx,ly+(mob?131:147),'グリシン','Gly',mint)+labelName(mob?480:rx,ry+(mob?123:147),'アラニン','Ala',lilac),ready);
  over+=group(lead(X,Y-(mob?171:148),X,Y-16,amber)+tag(X,Y-(mob?195:166),'ペプチド結合',amber,fs),end);
  if(back||time>=6){
   let accent=smooth(5.7,6.15,time)*(1-smooth(.12,.23,p));
   if(back)accent*=1-smooth(72.4,73.45,time);
   under+=group(mark(lx+109,ly+31,133,73,36,amber)+mark(rx-185,ry+21,60,60,30,amber),accent);
   const ty=mob?102:41;
   over+=group(tag(mob?529:440,ty,'OH',amber,fs)+lead(mob?529:440,ty+20,lx+226,ly+37,amber)+tag(mob?129:601,mob?425:ty,'H',amber,fs)+
    (mob?path('M150 435L267 517',amber):lead(601,ty+20,rx-179,ry+29,amber)),accent*(back?(1-ready):smooth(6.55,7.35,time)));
   over+=group(txt(wx+125,wy+31,'水 H₂O','#265d86',fs,600),smooth(.52,.65,p));
  }
 } 
 const plusX=mob?292:X; over+=group(path('M'+(plusX-14)+' '+Y+'h28M'+plusX+' '+(Y-14)+'v28','#6c8282',3.5),ready);
 if(cn>0)under+=group(rect(X-46,Y-12,92,24,12,'#ffbf3b','filter="url(#halo)"'),.58*cn);
 for(const [i,j,opt] of edges)bonds+=group(rod(at[i][0],at[j][0],opt.dbl,opt.hot,flat,opt.hot?16:12),opt.alpha??1);
 for(const [[x,y],k,opt] of Object.values(at)){
  const r={H:18,C:29,O:26,N:28}[k],s=opt.side,hi=labels&&ready>.5;
  const ink=s&&hi?(s==='Gly'?mint:lilac):inks[k];
  if(flat)atoms+=circle(x,y,k==='H'?18:23,'#f4f8f2')+txt(x,y,k,ink,k==='H'?32:40,650);
  else atoms+=solidBall(x,y,r,hi&&s&&k==='C'?s:k,k,k==='H'?21:26,k==='H'?'#23354d':'#fff');
 }
 return defs+under+bonds+atoms+over;
}
// A second condensation keeps the first peptide bond in view.
function growPeptide(sec,flat,labels,mob){
 const enter=smooth(0,1.65,sec),arrive=smooth(.7,2.2,sec),free=smooth(2.7,4.9,sec),move=smooth(4.7,6.8,sec),
       link=smooth(6.08,6.9,sec),show=1-smooth(2.6,3.35,sec),K=mix(680,408,move);
 const x=mix(mob?325:550,mob?350:550,enter),y=mix(mob?310:210,mob?295:190,enter);
 const scale=mix(1,mob?.549:.86,enter)+move*(mob?.107:.086),dx=-(300-135*move)*enter;
 const matrix='translate('+x+' '+y+') scale('+scale+') translate('+dx+' 0)';
 let sticks='',spheres='',high='',notes='';
 function unitAtom(k,px,py,base=null,hot=false,dbl=false,op=1,bondOp=op){
  let pos=[px,py],r={H:18,C:29,O:26,N:28}[k];
  if(base)sticks+=group(rod(base,pos,dbl,hot,flat,hot?16:12),bondOp);
  spheres+=group(flat?circle(px,py,k==='H'?18:23,'#f4f8f2')+txt(px,py,k,inks[k],k==='H'?32:40,650):solidBall(px,py,r,k,k,k==='H'?21:26,k==='H'?'#23354d':'#fff'),op);
  return pos;
 }
 const h=(x,y,b)=>unitAtom('H',x,y,b);
 let g1=unitAtom('C',-136,0),n1=unitAtom('N',-230,0,g1);
 h(-291,-51,n1);h(-291,51,n1);h(-136,-85,g1);h(-136,80,g1);
 let c1=unitAtom('C',-42,0,g1);
 unitAtom('O',-42,-78,c1,false,true);
 let n2=unitAtom('N',42,0,c1,true);h(30,-85,n2);
 let c2=unitAtom('C',136,0,n2),m=unitAtom('C',153,-84,c2);
 h(87,-84,m);h(153,-148,m);h(219,-84,m);h(136,80,c2);
 let o2=unitAtom('C',230,0,c2);unitAtom('O',271-7*move,-78,o2,false,true);
 const offset=mob?53:0,level=mix(101+offset,135,enter);
 let w1=unitAtom('O',0,level);
 h(-54,level+42,w1);h(54,level+42,w1);
 let ox=mix(280,272,free),oy=mix(68,135,free);
 let w2=unitAtom('O',ox,oy,o2,false,false,1,1-smooth(.01,.2,free));
 const a=free*(Math.PI-Math.atan2(42,54)),l=mix(66,Math.hypot(42,54),free);
 h(ox+Math.cos(a)*l,oy+Math.sin(a)*l,w2);
 let n3=unitAtom('N',K-94,0,o2,true,false,arrive,link);
 unitAtom('H',K-155+61*move,-51-27*move,n3,false,false,arrive);
 let q=unitAtom('H',mix(525,326,free),mix(51,177,free),n3,false,false,arrive,arrive*(1-smooth(.01,.2,free)));
 sticks+=group(rod(w2,q,false,false,flat,12),smooth(.76,.99,free));
 const gly=unitAtom('C',K,0,n3,false,false,arrive);
 for(const v of [-85,80])unitAtom('H',K,v,gly,false,false,arrive);
 const co=unitAtom('C',K+94,0,gly,false,false,arrive);
 unitAtom('O',K+135,-78,co,false,true,arrive);
 const oh=unitAtom('O',K+144,68,co,false,false,arrive);
 unitAtom('H',K+210,68,oh,false,false,arrive);
 const glow=x=>rect(x-46,-12,92,24,12,'#ffbf3b','filter="url(#halo)" opacity=".58"');
 high+=glow(0)+group(glow(272),link);
 if(labels){
  const fs=mob?36:22;
  high+=group(mark(245,31,133,73,36,amber)+mark(495,21,60,60,30,amber),arrive*show);
  notes+=group(lead(0,-148,0,-16,amber)+tag(0,-166,'ペプチド結合',amber,21)+txt(125,level+31,'水 H₂O','#265d86',21),1-enter);
  notes+=group(txt(-136,-150,'Gly',mint,fs)+txt(136,mob?-197:-186,'Ala',lilac,fs),enter);
  notes+=group(txt(K,-150,'Gly',mint,fs),arrive);
  notes+=group(path('M416 0h28M430 -14v28','#6c8282',4),arrive*show);
  notes+=group(lead(0,-122,0,-17,amber)+tag(0,-147,'1本目',amber,fs),enter);
  notes+=group(lead(293,-124,293,-41,amber)+path('M293 -41L272 -16',amber)+circle(272,-16,3,amber)+tag(293,-147,'2本目',amber,fs),link);
 }
 return defs+group(high+sticks+spheres+notes,1,matrix);
}
