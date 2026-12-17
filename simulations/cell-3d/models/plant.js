import {kit} from '../geometry.js';

/** A leaf-cell teaching model. Coordinates describe volume, not a picture plane. */
export function buildPlant(THREE) {
  const k=kit(THREE), group=new THREE.Group();
  group.name='植物細胞・立体模型';
  const palette={wall:'#a3bd68',mem:'#c6d993',nuc:'#aa73c3',nucleolus:'#8551a5',rer:'#79b7da',ser:'#80c4e0',gol:'#f0bc4b',chl:'#79a843',vac:'#9bd7ed',rib:'#c6a0d6',mito:'#f09a50'};
  const objects={};
  const makePart=id=>(objects[id]=k.part(group,id));
  ['wall','mem','nuc','nucleolus','rer','ser','gol','chl','vac','rib','mito'].forEach(makePart);
  let ribosomeCount=0;
  const rib=(parent,p,s=.066,rotation=[0,0,0])=>{
    const r=k.ribosome(parent,p,s,palette.rib,rotation);
    r.userData.partId='rib';ribosomeCount++;return r;
  };
  const wall=k.roundedBox(objects.wall,[0,0,0],[10.1,7.35,4.65],.72,palette.wall,{shininess:45});
  wall.userData.envelope=true;wall.userData.shellCut=true;
  const membrane=k.roundedBox(objects.mem,[0,0,0],[9.77,7.02,4.31],.68,palette.mem,{shininess:60});
  membrane.userData.envelope=true;membrane.userData.shellCut=true;
  // The very faint inner body indicates the peripheral cytoplasm without filling the vacuole.
  const cytoplasm=k.roundedBox(objects.mem,[0,0,-.08],[9.57,6.82,4.10],.65,'#eaf0bf',{transparent:true,opacity:.045,depthWrite:false});
  cytoplasm.userData.shellCut=true;
  cytoplasm.userData.skipPick=true;

  // Vacuole occupies the central volume, leaving a thin layer for organelles.
  const vac=k.ellipsoid(objects.vac,[1.83,.02,-.05],[2.65,2.60,1.77],palette.vac,{transparent:true,opacity:.69,depthWrite:false,shininess:75});
  vac.name='中央液胞と液胞膜';
  k.ellipsoid(objects.vac,[1.81,.02,-.08],[2.59,2.54,1.70],'#c0e9f1',{transparent:true,opacity:.12,depthWrite:false,shininess:45});

  // Double nuclear envelope and short tubular nuclear pores.
  const nc=[-2.72,.34,.08];
  const nuc=k.ellipsoid(objects.nuc,nc,[1.12,1.25,1.02],palette.nuc,{shininess:50});
  const nuclearInner=k.ellipsoid(objects.nuc,nc,[1.04,1.17,.94],'#c09bd5',{shininess:35});
  nuc.userData.shellCut=true;nuclearInner.userData.shellCut=true;
  k.ellipsoid(objects.nuc,[-2.72,.34,-.32],[.98,1.10,.58],'#cfb0df',{transparent:true,opacity:.22,depthWrite:false});
  k.ellipsoid(objects.nucleolus,[-2.85,.13,.29],[.43,.45,.41],palette.nucleolus,{shininess:52});
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9+.12;
    const p=new THREE.Vector3(nc[0]+1.105*Math.cos(a),nc[1]+1.235*Math.sin(a),nc[2]+.07);
    const n=new THREE.Vector3(Math.cos(a),Math.sin(a),.14).normalize();
    const pore=k.hollowTube(objects.nuc,p.clone().addScaledVector(n,-.075).toArray(),p.clone().addScaledVector(n,.09).toArray(),.086,.049,'#9864b6',10);
    pore.name='核膜孔・短い筒';
  }
  // A few chromatin paths distributed through the nuclear volume.
  for(let j=0;j<3;j++){
    const pts=[];
    for(let i=0;i<25;i++){
      const a=i*.43+j*2.1;
      pts.push([nc[0]+.73*Math.cos(a)*(.7+.18*Math.sin(i*.67)),nc[1]+.85*Math.sin(a),-.22+.26*Math.sin(i*.83+j)]);
    }
    k.tube(objects.nuc,pts,.021,'#b087c6',{segments:65,radialSegments:5});
  }

  // Three continuous, shallow cisternae. Their broad depth and closed edge are visible on rotation.
  const erR=[1.23,1.49,1.75], start=-1.38, end=1.39;
  const erCenter=[nc[0],nc[1]-.02];
  function erPoint(r,a,phi){
    const radial=r+.105*Math.cos(phi);
    return [erCenter[0]+radial*Math.cos(a),erCenter[1]+radial*1.05*Math.sin(a),.07+.61*Math.sin(phi)+.055*Math.sin(a*2)];
  }
  erR.forEach((r,j)=>{
    const membraneSurface=k.surface(objects.rer,(u,v)=>erPoint(r,start+(end-start)*u,v*Math.PI*2),34,12,palette.rer,{shininess:58});
    membraneSurface.name='連続した粗面小胞体の槽 '+(j+1);
    for(const a of [start,end]){
      const pts=Array.from({length:17},(_,i)=>erPoint(r,a,i*Math.PI*2/16));
      k.tube(objects.rer,pts,.036,'#5f9fc7',{closed:true,segments:24,radialSegments:6});
      // A flattened sac cap closes each visible end.
      const cap=k.ellipsoid(objects.rer,[erCenter[0]+r*Math.cos(a),erCenter[1]+r*1.05*Math.sin(a),.07+.055*Math.sin(a*2)],[.10,.075,.61],'#91c8e3',{shininess:45});
      cap.rotation.z=a;
    }
    for(let i=0;i<8+j;i++){
      const a=start+.13+(end-start-.26)*i/(7+j);
      const p=erPoint(r,a,Math.PI/2);
      rib(objects.rer,[p[0]+.024*Math.cos(a),p[1]+.024*Math.sin(a),p[2]+.07],.061,[.1,a*.35,.15]);
    }
  });
  // Broad necks merge with the outer nuclear membrane. Intercisternal bridges keep the ER connected.
  for(const a of [.52,-.42]){
    k.tube(objects.rer,[
      [nc[0]+1.06*Math.cos(a),nc[1]+1.19*Math.sin(a),-.10],
      [nc[0]+1.18*Math.cos(a),nc[1]+1.27*Math.sin(a),-.10],
      [erCenter[0]+erR[0]*Math.cos(a),erCenter[1]+erR[0]*1.05*Math.sin(a),-.10]
    ],.115,palette.rer,{segments:14,radialSegments:10});
  }
  for(let j=0;j<2;j++){
    for(const a of [-1.16,1.18]){
      k.tube(objects.rer,[[erCenter[0]+erR[j]*Math.cos(a),erCenter[1]+erR[j]*1.05*Math.sin(a),-.10],[erCenter[0]+(erR[j]+erR[j+1])*.5*Math.cos(a),erCenter[1]+(erR[j]+erR[j+1])*.525*Math.sin(a),-.08],[erCenter[0]+erR[j+1]*Math.cos(a),erCenter[1]+erR[j+1]*1.05*Math.sin(a),-.10]],.105,palette.rer,{segments:14,radialSegments:8});
    }
  }

  // Branched smooth ER shares a thick continuous junction with the rough ER and nuclear envelope.
  const serPaths=[
    [[-2.31,1.55,-.08],[-2.18,1.88,-.04],[-1.88,2.10,.02],[-1.48,2.14,.03],[-1.19,2.39,.03]],
    [[-2.18,1.88,-.04],[-2.38,2.14,-.04],[-2.25,2.42,-.01],[-1.91,2.48,.02],[-1.48,2.14,.03]],
    [[-1.88,2.10,.02],[-1.82,1.74,.06],[-1.46,1.67,.10],[-1.18,1.89,.10],[-1.48,2.14,.03]],
    [[-1.18,1.89,.10],[-.91,2.10,.10],[-.67,2.05,.09]],
    [[-1.91,2.48,.02],[-1.69,2.71,.06],[-1.31,2.62,.08]],
    [[-2.25,2.42,-.01],[-2.47,2.62,-.04],[-2.60,2.81,-.05]]
  ];
  serPaths.forEach(p=>k.tube(objects.ser,p,.105,palette.ser,{segments:24,radialSegments:9}));
  // Nuclear continuity joins the SER mesh at a broad neck; the ER lumen is one connected system.
  k.tube(objects.ser,[[-2.45,1.50,-.08],[-2.36,1.68,-.06],[-2.18,1.88,-.04]],.11,palette.ser,{segments:14,radialSegments:9});

  // A Golgi stack near the ER, with its trans side toward the lower peripheral cytoplasm.
  const gp=k.part(objects.gol,'gol',[-2.24,-2.43,.25]);
  gp.rotation.z=-.15;
  for(let i=0;i<5;i++){
    const y=(i-2)*.18;
    k.surface(gp,(u,v)=>{
      const a=(u-.5)*2.1, z=(v-.5)*.93;
      return [a,y+.15*a*a+.035*Math.cos(v*Math.PI*2),z+.05*Math.sin(u*Math.PI)];
    },26,8,i%2?'#f4c75b':palette.gol,{shininess:65});
    k.tube(gp,[[-1.04,y+.16,-.46],[-.52,y+.04,-.48],[0,y,-.48],[.52,y+.04,-.48],[1.04,y+.16,-.46]],.055,'#dca12f',{segments:30,radialSegments:7});
    k.tube(gp,[[-1.04,y+.16,.46],[-.52,y+.04,.48],[0,y,.48],[.52,y+.04,.48],[1.04,y+.16,.46]],.055,'#f7d277',{segments:30,radialSegments:7});
  }
  [[-3.35,-2.83,.37],[-3.10,-3.10,.13],[-1.20,-2.86,.10],[-1.02,-2.54,.39]].forEach((p,i)=>k.ellipsoid(objects.gol,p,[.10+i*.012,.10+i*.012,.10+i*.012],palette.gol,{shininess:65}));

  function backHalf(parent,size,color){
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,14,Math.PI,Math.PI),k.mat(color,{side:THREE.DoubleSide,shininess:55}));
    m.scale.set(...size);parent.add(m);return m;
  }
  const ellipse=(sx,sy,z=0,n=40)=>Array.from({length:n+1},(_,i)=>{const a=i*Math.PI*2/n;return [sx*Math.cos(a),sy*Math.sin(a),z];});
  function chloroplast(pos,size,rotation,variant){
    const g=k.part(objects.chl,'chl',pos);g.rotation.set(...rotation);
    g.scale.set(...size);
    backHalf(g,[1,.43,.34],variant%2?'#80ac48':'#75a540');
    backHalf(g,[.94,.375,.295],'#d5e4a1');
    k.tube(g,ellipse(1,.43,.005),.043,'#689439',{closed:true,segments:48,radialSegments:7});
    k.tube(g,ellipse(.92,.35,.024),.016,'#9fc668',{closed:true,segments:40,radialSegments:6});
    const stackCenters=[[-.57,-.055],[-.20,.055],[.20,-.055],[.57,.035]];
    const disksPerStack=variant%2?5:6;
    const geo=new THREE.CylinderGeometry(1,1,1,14,1),mat=k.mat('#80b543',{shininess:50});
    const disks=new THREE.InstancedMesh(geo,mat,stackCenters.length*disksPerStack);
    disks.name='グラナを作る積層チラコイド';disks.userData.partId='chl';
    const dummy=new THREE.Object3D();let di=0;
    for(let j=0;j<stackCenters.length;j++){
      const [x,y]=stackCenters[j];
      for(let d=0;d<disksPerStack;d++){
        dummy.position.set(x,y,-.085+d*.038);
        dummy.rotation.set(Math.PI/2,.04*Math.sin(j+variant),0);
        dummy.scale.set(.142+.013*Math.cos(j+variant),.026,.142+.01*Math.sin(j));dummy.updateMatrix();
        disks.setMatrixAt(di,dummy.matrix);disks.setColorAt(di,new THREE.Color(d%2?'#6a9e35':'#98c55a'));di++;
      }
    }
    disks.instanceMatrix.needsUpdate=true;g.add(disks);
    for(let j=0;j<stackCenters.length-1;j++){
      const [x,y]=stackCenters[j],[xx,yy]=stackCenters[j+1];
      k.surface(g,(u,v)=>[x+(xx-x)*u,y+(yy-y)*u+(v-.5)*.11,-.045+.018*Math.sin(u*Math.PI)],14,2,'#a1c965',{shininess:42});
    }
  }
  chloroplast([-3.78,2.53,.15],[.91,.97,1.0],[.07,-.12,.22],0);
  chloroplast([1.48,3.08,-.05],[1.06,.89,1.08],[-.08,.16,-.02],1);
  chloroplast([4.36,1.84,.11],[.91,.94,1.04],[.02,-.18,-1.03],2);
  chloroplast([3.37,-2.86,-.02],[1.03,.92,.98],[-.13,.06,.21],3);
  chloroplast([-3.98,-2.07,-.35],[.76,.88,1.0],[.02,.21,1.08],4);

  function mitochondrion(pos,size,angle,variant){
    const g=k.part(objects.mito,'mito',pos);g.rotation.set(.06*(variant-1),.12*variant,angle);g.scale.set(...size);
    backHalf(g,[1,.47,.36],palette.mito);
    backHalf(g,[.90,.38,.28],'#ffe2a4');
    k.tube(g,ellipse(.98,.46,.008),.055,'#e58b39',{closed:true,segments:40,radialSegments:7});
    for(let i=0;i<5;i++){
      const x=-.61+i*.30;
      k.surface(g,(u,v)=>{
        const y=(u-.5)*.61;
        return [x+.055*Math.sin(u*Math.PI*2+variant),y,-.12+v*.23+.04*Math.cos(u*Math.PI)];
      },10,3,'#eea253',{shininess:55});
      k.tube(g,[[x,-.30,.08],[x+.05,-.12,.12],[x-.035,.09,.10],[x,.29,.08]],.032,'#de8433',{segments:18,radialSegments:5});
    }
  }
  mitochondrion([-.86,2.96,.36],[.66,.78,.90],.28,0);
  mitochondrion([-.05,-2.98,.34],[.62,.80,.84],-.27,1);
  mitochondrion([4.45,-1.58,.05],[.62,.79,.92],1.22,2);

  // Individual two-subunit ribosomes, in the peripheral cytoplasm rather than inside the vacuole.
  const freeRibs=[[-4.48,1.04,.61],[-4.39,.36,.24],[-4.45,-.50,.15],[-4.13,-1.18,.72],[-3.75,1.48,.62],[-3.20,2.90,.32],[-2.48,2.98,-.02],[-.25,3.10,.20],[.43,2.93,.64],[2.91,2.99,.34],[3.58,2.73,-.15],[4.49,.86,.35],[4.55,.15,-.32],[4.47,-.66,.33],[4.43,-2.42,-.03],[2.04,-3.13,.14],[1.35,-3.10,-.15],[.64,-3.13,.26],[-.82,-3.08,.16],[-3.65,-3.11,.04],[-4.29,-2.91,.24],[-1.35,-1.66,.62],[-1.28,-1.10,.73],[-1.14,.81,.71],[-1.64,1.35,.75],[-3.99,.15,-.92],[-3.54,-1.05,-1.12],[3.55,.59,-1.55],[2.44,2.21,-1.24],[.24,-2.40,-1.10]];
  freeRibs.forEach((p,i)=>rib(objects.rib,p,.064+(i%4)*.005,[.2*Math.sin(i),.3*Math.cos(i),i*.37]));

  const descriptions={
    wall:['細胞壁',[-5.41,.1,.03],'細胞膜の外側にある丈夫な構造です。この模型では、葉の細胞の外形を角の丸い立体で表しています。'],
    mem:['細胞膜',[5.225,-.16,.04],'細胞壁の内側で細胞を包み、物質の出入りに関わります。外側を開くと、細胞壁との位置関係を確かめられます。'],
    nuc:['核',[-3.22,.98,.60],'DNAの大部分を収める構造です。核膜の外側は小胞体と連続しています。'],
    nucleolus:['核小体',[-2.85,.13,.70],'膜に包まれていない領域です。リボソームRNAをつくり、リボソームの大小のサブユニットを組み立てます。'],
    rer:['粗面小胞体',[-1.18,-.27,.76],'膜がつながった扁平な袋の集まりです。核膜とのつながりと、細胞質側に付着するリボソームを示しています。'],
    ser:['滑面小胞体',[-1.86,2.25,.13],'表面にリボソームをもたない、枝分かれした管状の小胞体です。粗面小胞体や核膜に続く膜のつながりを示しています。'],
    gol:['ゴルジ体',[-2.11,-2.42,.80],'扁平な袋が重なった構造です。小胞体から届いた物質の加工や仕分けを行い、小胞で送り出します。'],
    chl:['葉緑体',[1.48,3.08,.20],'光合成を行う構造です。開いた例では、チラコイドが重なったグラナと、その間をつなぐ膜を見られます。'],
    vac:['液胞',[1.83,.10,1.74],'液胞膜に囲まれた大きな空間です。内部は細胞液で満たされ、物質の蓄積などに関わります。'],
    rib:['リボソーム',[-4.39,.37,.28],'タンパク質を合成します。1つずつが大サブユニットと小サブユニットの組で、細胞質中と粗面小胞体の表面にあります。'],
    mito:['ミトコンドリア',[-.05,-2.98,.62],'細胞呼吸に関わる構造です。開いた例では、内膜の折れ込みを示しています。']
  };
  const order=['wall','nuc','nucleolus','rer','gol','ser','mem','chl','vac','rib','mito'];
  const parts=order.map(id=>({id,name:descriptions[id][0],color:palette[id],anchor:descriptions[id][1],description:descriptions[id][2],detailKey:id}));
  let meshes=0,triangles=0,instances=0;
  group.traverse(o=>{if(o.isMesh){meshes++;const n=o.isInstancedMesh?o.count:1;instances+=n;triangles+=((o.geometry.index?.count||o.geometry.attributes.position.count)/3)*n;}});
  return {group,parts,radius:6.6,center:[0,0,0],note:'葉緑体と大きな液胞をもつ葉の細胞の模式模型です。核や細胞小器官の内部は、観察用に開いた形で示しています。色・比率・個数は学習用に調整しています。',metrics:{roughERLayers:3,nuclearERContinuous:true,intercisternalConnections:4,chloroplastCount:5,granaPerChloroplast:4,mitochondrionCount:3,ribosomeCount,ribosomeSubunits:2,centrioles:0,meshes,triangles,instances}};
}
