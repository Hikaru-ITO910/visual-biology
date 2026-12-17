// Reusable geometric primitives for the educational cell models.
// Coordinates and proportions are schematic, not measured reconstructions.
export function kit(T) {
  const V=T.Vector3, geometries=new Map();
  const vec=p=>p?.isVector3?p.clone():new V(...p);
  function mat(color,options={}) {
    const {segments,radialSegments,closed,...rest}=options;
    return new T.MeshPhongMaterial({color,shininess:48,specular:0x444444,side:T.DoubleSide,...rest});
  }
  function part(parent,id,pos=[0,0,0]) {
    const group=new T.Group();group.name=id;group.userData.partId=id;group.position.set(...pos);parent.add(group);return group;
  }
  function ellipsoid(parent,pos,size,color,options={}) {
    const n=options.segments||20,key='sphere'+n;
    if(!geometries.has(key))geometries.set(key,new T.SphereGeometry(1,n,Math.max(6,Math.round(n*.6))));
    const mesh=new T.Mesh(geometries.get(key),mat(color,options));mesh.position.set(...pos);mesh.scale.set(...size);parent.add(mesh);return mesh;
  }
  function tube(parent,points,radius,color,options={}) {
    const curve=new T.CatmullRomCurve3(points.map(vec),!!options.closed,'centripetal');
    const geometry=new T.TubeGeometry(curve,options.segments||Math.min(80,Math.max(16,points.length*5)),radius,options.radialSegments||8,!!options.closed);
    const mesh=new T.Mesh(geometry,mat(color,options));parent.add(mesh);return mesh;
  }
  function surface(parent,fn,nu,nv,color,options={}) {
    const vertices=[],indices=[];
    for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){const p=fn(u/nu,v/nv);vertices.push(...(p.isVector3?p.toArray():p));}
    for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const a=v*(nu+1)+u,b=a+1,c=a+nu+1,d=c+1;indices.push(a,c,b,b,c,d);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,mat(color,options));parent.add(mesh);return mesh;
  }
  function hollowTube(parent,a,b,outer,inner,color,radialSegments=12) {
    const A=vec(a),B=vec(b),len=A.distanceTo(B),vertices=[],indices=[],n=radialSegments;
    for(let ring=0;ring<4;ring++)for(let j=0;j<n;j++){const angle=j*2*Math.PI/n,r=ring<2?outer:inner,y=ring%2?len/2:-len/2;vertices.push(r*Math.cos(angle),y,r*Math.sin(angle));}
    for(let j=0;j<n;j++){const k=(j+1)%n;for(const [a,b,c,d] of [[j,k,n+j,n+k],[2*n+j,3*n+j,2*n+k,3*n+k],[j,2*n+j,k,2*n+k],[n+j,n+k,3*n+j,3*n+k]])indices.push(a,b,c,b,d,c);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,mat(color));mesh.position.copy(A).lerp(B,.5);mesh.quaternion.setFromUnitVectors(new V(0,1,0),B.sub(A).normalize());parent.add(mesh);return mesh;
  }
  function ribosome(parent,pos,size=.1,color='#cda2df',rotation=[0,0,0]) {
    const group=new T.Group();group.position.set(...pos);group.rotation.set(...rotation);parent.add(group);
    ellipsoid(group,[0,size*.24,0],[size,size*.67,size*.73],color,{segments:12});
    ellipsoid(group,[0,-size*.42,size*.08],[size*.8,size*.32,size*.58],new T.Color(color).multiplyScalar(.79),{segments:12});
    group.userData.subunits=2;return group;
  }
  function roundedBox(parent,pos,size,radius,color,options={}) {
    const [w,h,d]=size,x=w/2,y=h/2,r=Math.min(radius,w/4,h/4,d/3),s=new T.Shape();
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
    const depth=d-2*r,geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:r*.5,bevelThickness:r,curveSegments:8});geo.translate(0,0,-depth/2);
    const mesh=new T.Mesh(geo,mat(color,options));mesh.position.set(...pos);parent.add(mesh);return mesh;
  }
  return {mat,part,ellipsoid,tube,surface,hollowTube,ribosome,roundedBox};
}

export function partId(object) {
  for(let current=object;current;current=current.parent)if(current.userData.partId)return current.userData.partId;
  return null;
}
