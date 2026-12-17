// An educational 3D model. Dimensions and colours distinguish structures;
// they are not a reconstruction of one measured cell.
export function buildAnimal(T) {
  const root = new T.Group();
  root.name = 'animal-cell';
  const V = (p) => new T.Vector3(...p);
  const colour = {
    mem: '#df9abd', nuc: '#af73cd', nucleolus: '#8242a6',
    rer: '#73b2d6', rib: '#c6a0dc', mito: '#f59143',
    ser: '#79b9dc', gol: '#efb83d', lys: '#e9bb53', cent: '#aa82c8'
  };
  const makePart = (id) => {
    const g = new T.Group(); g.name = id; g.userData.partId = id;
    root.add(g); return g;
  };
  const groups = Object.fromEntries(Object.keys(colour).map(id => [id, makePart(id)]));
  const mat = (color, extra = {}) => new T.MeshPhongMaterial({
    color, specular: 0x4e4351, shininess: 43, side: T.DoubleSide, ...extra
  });
  const mesh = (parent, geometry, color, extra = {}) => {
    const m = new T.Mesh(geometry, mat(color, extra)); parent.add(m); return m;
  };
  const sphere = new T.SphereGeometry(1, 24, 16);
  const smallSphere = new T.SphereGeometry(1, 16, 10);
  function ellipsoid(parent, pos, scale, color, extra = {}, small = false) {
    const m = mesh(parent, small ? smallSphere : sphere, color, extra);
    m.position.set(...pos); m.scale.set(...scale); return m;
  }
  function tube(parent, points, radius, color, options = {}) {
    const curve = new T.CatmullRomCurve3(points.map(V), !!options.closed, 'centripetal');
    const m = mesh(parent, new T.TubeGeometry(curve, options.segments || Math.max(16, Math.min(84, points.length * 7)), radius, options.radialSegments || 8, !!options.closed), color, options.material || {});
    return m;
  }
  // Closed parameterised surfaces give ER/Golgi sacs actual depth.
  function surface(parent, fn, nu, nv, color, extra = {}) {
    const positions = [], indices = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) positions.push(...fn(i / nu, j / nv));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices); g.computeVertexNormals();
    return mesh(parent, g, color, extra);
  }
  function hollowTube(parent, a, b, outer, inner, color, segments = 12) {
    const va = V(a), vb = V(b), axis = vb.clone().sub(va), length = axis.length();
    const positions = [], indices = [];
    // Outer and inner walls plus annular end faces, all in one mesh.
    for (const [r, z] of [[outer, -length/2], [outer, length/2], [inner, -length/2], [inner, length/2]]) {
      for (let j = 0; j <= segments; j++) {
        const t = j * Math.PI * 2 / segments;
        positions.push(r * Math.cos(t), r * Math.sin(t), z);
      }
    }
    const n = segments + 1;
    const quad = (a,b,c,d) => indices.push(a,b,c,a,c,d);
    for (let j=0;j<segments;j++) {
      quad(j,j+1,n+j+1,n+j);
      quad(2*n+j,3*n+j,3*n+j+1,2*n+j+1);
      quad(j,2*n+j,2*n+j+1,j+1);
      quad(n+j,n+j+1,3*n+j+1,3*n+j);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    const m = mesh(parent,geo,color);
    m.position.copy(va).lerp(vb,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis.normalize());
    return m;
  }
  let ribosomeCount = 0;
  function ribosome(pos, scale=.1, rotation=[0,0,0]) {
    const g = new T.Group();
    g.name = 'ribosome-'+(++ribosomeCount);
    g.userData.subunits = 2;
    g.position.set(...pos); g.rotation.set(...rotation);
    // A domed large subunit and a distinctly flatter small subunit.
    ellipsoid(g,[0,.031,0],[scale,scale*.78,scale*.82],'#c69bdc',{},true);
    ellipsoid(g,[0,-scale*.63,scale*.025],[scale*.85,scale*.30,scale*.66],'#a87ac4',{},true);
    groups.rib.add(g); return g;
  }

  // Softly irregular cell surface, retaining the approved pink/lavender palette.
  const envelopeGeometry = new T.SphereGeometry(1,48,32);
  const ep = envelopeGeometry.attributes.position;
  for(let i=0;i<ep.count;i++){
    const x=ep.getX(i),y=ep.getY(i),z=ep.getZ(i);
    const wobble=1+.027*Math.sin(3*Math.atan2(y,x)+.5)*Math.sqrt(x*x+y*y)+.013*z*y;
    ep.setXYZ(i,5.03*x*wobble,3.47*y*wobble,2.17*z*(1+.035*x));
  }
  envelopeGeometry.computeVertexNormals();
  const membrane=mesh(groups.mem,envelopeGeometry,colour.mem,{shininess:67});
  membrane.userData.envelope=true; membrane.userData.shellCut=true;
  membrane.name='cell-membrane';
  const inside=mesh(groups.mem,envelopeGeometry.clone(),'#f4d4e1',{shininess:30});
  inside.scale.set(.982,.975,.967);
  inside.userData.envelope=true; inside.userData.shellCut=true;
  inside.name='inner-face-of-cell-membrane';

  // Nucleus: double envelope, a visible nucleolus and spatial chromatin loops.
  const nc=[-1.58,.30,-.05], nr=[1.48,1.53,1.24];
  for(const [scale,c] of [[1,colour.nuc],[.955,'#d3ade7']]){
    const n=ellipsoid(groups.nuc,nc,nr.map(v=>v*scale),c,{shininess:48});
    n.userData.shellCut=true; n.name='nuclear-envelope';
  }
  const nucleoplasm=ellipsoid(groups.nuc,nc,[1.35,1.40,1.1],'#d7b9e7',{transparent:true,opacity:.12,depthWrite:false,shininess:15});
  nucleoplasm.userData.shellCut=true;
  ellipsoid(groups.nucleolus,[-1.62,.20,.35],[.49,.53,.46],colour.nucleolus,{shininess:55});
  for(let k=0;k<4;k++){
    const points=[];
    for(let j=0;j<=52;j++){
      const t=j/52*Math.PI*2;
      points.push([nc[0]+(.82+.13*Math.sin(3*t+k)) * Math.cos(t+k*.9),
        nc[1]+(1.02+.08*Math.cos(5*t)) * Math.sin(t+k*.9),
        nc[2]+.63*Math.sin(2*t+k*.85)]);
    }
    tube(groups.nuc,points,.026,'#b98bd2',{closed:true,segments:64,radialSegments:6});
  }
  let pores=0;
  for(let i=0;i<13;i++){
    const angle=.83+i*(Math.PI*2-.55)/13;
    const radial=new T.Vector3(Math.cos(angle),Math.sin(angle),.20*Math.sin(2*angle)).normalize();
    const pos=new T.Vector3(nc[0]+radial.x*nr[0],nc[1]+radial.y*nr[1],nc[2]+radial.z*nr[2]);
    const a=pos.clone().addScaledVector(radial,-.083),b=pos.clone().addScaledVector(radial,.10);
    const pore=hollowTube(groups.nuc,a.toArray(),b.toArray(),.092,.049,'#955cb9',12);
    pore.name='nuclear-pore-'+(++pores); pore.userData.nuclearPore=true;
  }

  // Three broad flattened cisternae, connected to one another and the nuclear envelope.
  // Their ends are rounded caps, not disconnected parallel lines.
  const erRadii=[1.80,2.18,2.56], erWidths=[.19,.19,.18];
  const start=-1.55,end=.79;
  const erPoint=(r,theta,z=.08)=>[nc[0]+r*Math.cos(theta),nc[1]+r*.93*Math.sin(theta),z+.045*Math.sin(2*theta)];
  erRadii.forEach((r,layer)=>{
    const width=erWidths[layer],depth=.155+.012*layer;
    const sac=surface(groups.rer,(u,v)=>{
      const theta=start+(end-start)*u,phi=v*Math.PI*2;
      const r2=r+Math.cos(phi)*width;
      return erPoint(r2,theta,.08+depth*Math.sin(phi));
    },42,12,['#74b2d5','#79b8d9','#80bfdd'][layer]);
    sac.name='rough-er-cisterna-'+(layer+1);
    sac.userData.cisterna=layer+1;
    for(const theta of [start,end]){
      const cap=ellipsoid(groups.rer,erPoint(r,theta),[width,.12,depth],'#8cc9e4');
      cap.rotation.z=theta;
    }
    // Attach independent ribosomes to the cytosolic-facing outer surface.
    for(let j=0;j<10;j++){
      const theta=start+.15+(end-start-.30)*j/9;
      const p=erPoint(r+(j%2?.08:-.06),theta,.30+.02*Math.sin(j));
      ribosome(p,.088+((j+layer)%3)*.004,[.15,0,theta*.25]);
    }
  });
  // Broad neck is embedded in the outer nuclear membrane and the first cisterna.
  const neckStart=erPoint(1.39,.38,.08),neckEnd=erPoint(1.83,.38,.08);
  const neck=tube(groups.rer,[neckStart,erPoint(1.61,.38,.08),neckEnd],.205,colour.rer,{segments:14,radialSegments:12});
  neck.name='nuclear-envelope-to-er-neck'; neck.scale.z=.90;
  const erBridges=[];
  for(let i=0;i<2;i++)for(const theta of [-1.00,.43]){
    const points=[erPoint(erRadii[i]-.03,theta),erPoint((erRadii[i]+erRadii[i+1])/2,theta+.025),erPoint(erRadii[i+1]+.03,theta)];
    const bridge=tube(groups.rer,points,.15,colour.rer,{segments:14,radialSegments:12});
    bridge.name='er-intercisternal-bridge'; erBridges.push(points);
  }

  // A compact branched smooth ER network, continuous with the rough ER.
  const serPaths=[
    [erPoint(2.18,end),[.24,1.94,.02],[.56,2.03,.08],[.91,1.80,.16]],
    [[.56,2.03,.08],[.53,2.40,-.04],[.82,2.65,-.14]],
    [[.91,1.80,.16],[1.20,1.59,.14],[1.36,1.27,.11]],
    [[.56,2.03,.08],[.86,2.27,.22],[1.14,2.13,.14],[.91,1.80,.16]],
    [[.86,2.27,.22],[1.22,2.48,.18],[1.50,2.42,.06]],
    [[1.14,2.13,.14],[1.44,1.97,.02],[1.20,1.59,.14]],
    [[1.44,1.97,.02],[1.67,1.77,-.12]],
    [erPoint(1.80,end),[-.10,1.95,-.02],[.24,1.94,.02]]
  ];
  serPaths.forEach((p,i)=>{const m=tube(groups.ser,p,.105+(i%2)*.008,colour.ser,{segments:22,radialSegments:10});m.name='smooth-er-tubule';});
  for(const p of [serPaths[1].at(-1),serPaths[4].at(-1),serPaths[6].at(-1)]){
    ellipsoid(groups.ser,p,[.109,.109,.109],'#8cc8e3',{},true);
  }

  // The Golgi cis side faces the ER. Its trans side and budding vesicles face the cell edge.
  for(let layer=0;layer<5;layer++){
    const x=2.02+layer*.24,y=.02,half=[.93,1.11,1.19,1.11,.94][layer];
    const g=surface(groups.gol,(u,v)=>{
      const q=(u-.5)*2,phi=v*Math.PI*2;
      const round=Math.sqrt(Math.max(0,1-q*q));
      return [x+.28*q*q+Math.cos(phi)*(.07+.04*round),y+half*q,.25+Math.sin(phi)*(.11+.30*round)];
    },32,12,['#e6a92d','#efb837','#f4c149','#f7ca5b','#f5c85b'][layer]);
    g.name='golgi-cisterna-'+(layer+1);
    for(const sign of [-1,1]){
      const cap=ellipsoid(groups.gol,[x+.28,y+sign*half,.25],[.075,.10,.115],['#e6a92d','#efb837','#f4c149','#f7ca5b','#f5c85b'][layer],{},true);
      cap.name='closed-golgi-cisterna-end';
    }
  }
  const outgoing=[[3.51,.79,.28,.13],[3.63,.24,.49,.16],[3.58,-.39,.28,.12],[3.34,-.96,.18,.11],[3.87,-.16,-.06,.13]];
  outgoing.forEach(([x,y,z,s],i)=>ellipsoid(groups.gol,[x,y,z],[s,s*(.95+i*.025),s],'#f5c95c',{},true));
  [[1.65,.73,.22],[1.53,-.03,.24],[1.65,-.72,.13]].forEach(p=>ellipsoid(groups.gol,p,[.095,.095,.095],'#eebd55',{},true));

  // Open mitochondria show the folded inner membrane; shape and folds vary per instance.
  const mitochondria=[
    {p:[-2.53,2.35,-.16],s:[.76,.36,.34],r:[.18,-.1,.39],bend:.11,folds:5},
    {p:[2.72,2.16,-.28],s:[.91,.42,.38],r:[-.17,.16,-.25],bend:-.13,folds:7},
    {p:[3.02,-1.72,.05],s:[.92,.43,.40],r:[.10,-.16,.39],bend:.16,folds:6},
    {p:[-3.57,-1.38,-.26],s:[.75,.36,.33],r:[-.10,.15,-.91],bend:-.08,folds:5},
    {p:[.25,-2.63,.10],s:[.58,.28,.27],r:[.15,-.17,-.16],bend:.09,folds:4}
  ];
  mitochondria.forEach((cfg,idx)=>{
    const organelle=new T.Group(); organelle.name='mitochondrion-'+(idx+1);
    organelle.position.set(...cfg.p);organelle.rotation.set(...cfg.r);organelle.scale.set(...cfg.s);
    groups.mito.add(organelle);
    const halfGeo=new T.SphereGeometry(1,28,18,Math.PI,Math.PI);
    const halfPos=halfGeo.attributes.position;
    for(let i=0;i<halfPos.count;i++){
      const x=halfPos.getX(i);halfPos.setY(i,halfPos.getY(i)+cfg.bend*(x*x-.4));
    }
    halfGeo.computeVertexNormals();
    mesh(organelle,halfGeo,'#ed8738');
    const inner=mesh(organelle,halfGeo.clone(),'#ffd78b');inner.scale.set(.88,.80,.84);
    const rim=[];
    for(let j=0;j<48;j++){const a=j/48*Math.PI*2,x=Math.cos(a);rim.push([x,Math.sin(a)+cfg.bend*(x*x-.4),.005]);}
    tube(organelle,rim,.06,'#f59c48',{closed:true,segments:72,radialSegments:7});
    for(let j=0;j<cfg.folds;j++){
      const x=-.71+j*1.42/(cfg.folds-1),reach=Math.sqrt(1-x*x)*.72;
      const wave=.055*Math.sin(j*1.4+idx);
      const pts=[[x,-reach,.00],[x-.055,-reach*.45,.18+wave],[x+.08,reach*.17,.20-wave],[x-.04,reach*.62,.04],[x+.045,reach,.00]];
      tube(organelle,pts,.041+idx*.0015,'#f0923d',{segments:24,radialSegments:6});
    }
    organelle.userData.variant=idx;
  });

  // Small lysosomes with restrained contents, each slightly different.
  const lysosomes=[[-3.96,.31,.10,.24],[3.80,1.06,-.04,.25],[1.41,-2.24,.22,.23],[-.67,-2.64,.29,.22]];
  lysosomes.forEach(([x,y,z,s],i)=>{
    ellipsoid(groups.lys,[x,y,z],[s,s*(1+(i%2)*.10),s*.93],i===3?'#c79bdc':'#efbd56');
    for(let j=0;j<3;j++)ellipsoid(groups.lys,[x+s*.36*Math.cos(j*2.1),y+s*.30*Math.sin(j*2.1),z+s*.78],[s*.13,s*.14,s*.10],i===3?'#a976c3':'#d79835',{},true);
  });

  // Exactly two hollow centrioles. The approved compact barrel proportions are retained:
  // nine sectors, three tubes per sector, outer/inner radii .16/.10, spacing .29,
  // ring radius 1.11 and tube length 4.25, all scaled uniformly by .16.
  const centro=new T.Group();centro.position.set(1.25,1.24,.66);
  centro.rotation.set(.32,.19,-.22);groups.cent.add(centro);
  let microtubules=0;
  const scale=.16,barrels=[
    {name:'front',center:[0,-1.55,0],axis:[1,0,0],roll:Math.PI/18},
    {name:'rear',center:[.25,1.30,1.73],axis:[0,0,1],roll:Math.PI*24/180}
  ];
  barrels.forEach((b,bi)=>{
    const axis=V(b.axis),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
    for(let triplet=0;triplet<9;triplet++){
      const a=b.roll+triplet*Math.PI*2/9;
      const radial=new T.Vector3(Math.cos(a),Math.sin(a),0),tangent=new T.Vector3(-Math.sin(a),Math.cos(a),0);
      const blade=tangent.multiplyScalar(Math.cos(Math.PI/9)).add(radial.clone().multiplyScalar(Math.sin(Math.PI/9)));
      for(let sub=0;sub<3;sub++){
        const c=radial.clone().multiplyScalar(1.11).addScaledVector(blade,(sub-1)*.29).applyQuaternion(q).add(V(b.center)).multiplyScalar(scale);
        const p=c.clone().addScaledVector(axis,-4.25*scale/2),e=c.clone().addScaledVector(axis,4.25*scale/2);
        const tubeMesh=hollowTube(centro,p.toArray(),e.toArray(),.16*scale,.10*scale,['#9670b6','#a581c2','#b793d0'][sub],12);
        tubeMesh.name='centriole-'+b.name+'-triplet-'+(triplet+1)+'-'+['A','B','C'][sub];
        Object.assign(tubeMesh.userData,{centriole:bi+1,triplet:triplet+1,microtubule:['A','B','C'][sub],hollow:true});
        microtubules++;
      }
    }
  });

  // Separate free ribosomes distributed through the cytosol, not strings of beads.
  const freeRibosomes=[
    [-3.8,1.2,.1],[-3.40,1.83,-.25],[-3.94,-.26,.34],[-3.10,-2.27,.05],
    [-2.30,-2.63,.15],[-1.69,2.52,.17],[-.83,2.81,-.08],[-.12,2.92,-.1],
    [.32,-1.80,.61],[.88,-2.56,.04],[1.85,-1.49,.28],[2.14,-2.47,-.14],
    [3.42,-.84,.32],[4.11,.16,.03],[3.75,1.66,-.12],[2.00,2.64,-.17],
    [1.67,1.03,.30],[.57,.76,.65],[-2.9,.37,-1.06],[-.8,-1.82,-.86],
    [2.70,1.14,-.84],[3.13,-.46,-1.03],[-2.01,-2.19,-.83],[-1.22,2.20,-.86]
  ];
  freeRibosomes.forEach((p,i)=>ribosome(p,.081+(i%4)*.007,[.17*(i%3),.2*(i%2),.47*i]));

  // Fine cytoskeletal routes provide depth without dominating the organelles.
  const skeleton=new T.Group();skeleton.name='cytoskeleton';root.add(skeleton);
  const paths=[
    [[1.23,1.26,-.12],[.10,2.43,-.63],[-1.73,2.95,-.32],[-3.57,1.85,-.24]],
    [[1.23,1.26,-.16],[2.18,2.42,-.62],[3.40,1.92,-.38],[4.35,.79,-.23]],
    [[1.23,1.26,-.20],[2.16,.12,-1.06],[2.23,-1.83,-.85],[1.05,-3.06,-.16]],
    [[1.23,1.26,-.25],[.60,.18,-1.20],[-.87,-1.89,-1.03],[-2.25,-2.84,-.30]],
    [[1.23,1.26,-.28],[-1.07,1.30,-1.48],[-3.40,.75,-1.02],[-4.54,-.12,-.14]],
    [[1.23,1.26,-.31],[2.96,.40,-.82],[4.20,-.73,-.53],[3.49,-2.13,-.10]]
  ];
  paths.forEach(p=>tube(skeleton,p,.014,'#a2c7c7',{segments:42,radialSegments:5,material:{transparent:true,opacity:.35,depthWrite:false,shininess:8}}));

  const parts=[
    {id:'mem',name:'細胞膜',anchor:[-4.52,.78,.54],description:'細胞の内と外を隔てる薄い膜です。外側を開いた表示で、内部との位置関係を観察できます。'},
    {id:'nuc',name:'核',anchor:[-2.02,1.11,.60],description:'DNAの大部分を収める核です。核膜は二重で、外側の膜が小胞体の膜へ続きます。'},
    {id:'nucleolus',name:'核小体',anchor:[-1.62,.20,.83],detailKey:'nuc/core',description:'核の内部にある、膜に包まれていない領域です。リボソームのサブユニットの形成に関わります。'},
    {id:'rer',name:'粗面小胞体',anchor:[.24,-1.12,.34],description:'核膜から続く膜の網目のうち、リボソームが付いた部分です。扁平な袋が互いにつながる形で示しています。'},
    {id:'rib',name:'リボソーム',anchor:[-2.30,-2.63,.28],description:'大サブユニットと小サブユニットからなる、タンパク質をつくる構造です。細胞質中と粗面小胞体の表面に分けて配置しています。'},
    {id:'mito',name:'ミトコンドリア',anchor:[3.02,-1.72,.44],description:'細胞呼吸に関わる小器官です。二重膜と、内膜のひだを見分けやすく示しています。個々の形や大きさには変化を付けています。'},
    {id:'ser',name:'滑面小胞体',anchor:[1.14,2.13,.27],description:'表面にリボソームのない小胞体です。粗面小胞体とつながった、枝分かれする管として示しています。'},
    {id:'gol',name:'ゴルジ体',anchor:[2.77,.05,.71],description:'小胞体から届いた物質を加工・仕分けする小器官です。小胞体に近い側から受け取り、細胞膜に向く側へ小胞を送り出す配置です。'},
    {id:'lys',name:'リソソーム',anchor:[3.80,1.06,.20],description:'膜に包まれた小器官で、取り込んだ物質や不要になった成分を分解する酵素を含みます。'},
    {id:'cent',name:'中心体',anchor:[1.27,1.28,1.17],description:'ほぼ直交した2本の中心小体を示しています。各中心小体は9組の三連微小管からなり、筒の中央と各微小管の内側が開いています。'}
  ].map(p=>({...p,color:colour[p.id],detailKey:p.detailKey||p.id}));
  root.updateMatrixWorld(true);
  let triangles=0,meshes=0;
  root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;}});
  return {
    group:root,parts,radius:5.55,center:[0,0,0],
    note:'核をもつ動物細胞の模式模型です。色・大きさ・個数は学習用に調整しています。膜や小器官の一部を開いて内部を示します。',
    metrics:{centrioles:2,tripletsPerCentriole:9,microtubulesPerTriplet:3,microtubules,cartwheels:0,centrioleAxisAngle:90,roughERCisternae:3,erIntercisternalBridges:erBridges.length,nuclearERConnections:1,smoothERConnections:2,nuclearPores:pores,ribosomes:ribosomeCount,ribosomeSubunits:ribosomeCount*2,mitochondria:mitochondria.length,meshes,triangles}
  };
}
