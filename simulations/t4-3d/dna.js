import * as T from './three.js'
const V=T.Vector3, tau=2*Math.PI, pitch=.34*10.5
// The binary holds one illustrative duplex axis, in units of 1/200 nm.
// Follow it with a rotation-minimising frame. Groove detail on the outer
// spool is simplified at this scale.
export function buildGenome(data,world){
 const count=new Uint32Array(data,0,5),points=new Int16Array(data,20)
 const packed=new T.Group()
 world.add(packed)
 const coords=i=>new V().fromArray(points,i*3).multiplyScalar(.005)
 let offset=0,s=0
 const colors=[0xff8c9a,0xf3738d,0xe86585,0xd75880,0xc84f77].map(c=>new T.Color(c))
 const startNormal=new V(0,1,0)
 for(let layer=0;layer<5;layer++){
  const size=count[layer],rings=size+(layer?1:0),K=layer===0?10:7,geom=new T.BufferGeometry()
  const pos=new Float32Array(K*rings*3),color=new Float32Array(pos.length),idx=new Uint32Array((rings-1)*K*6)
  let prevT,prevP,N=startNormal.clone(),rgb=colors[layer],l=0
  const t=new V(),bin=new V(),v=new V(),quaternion=new T.Quaternion()
  for(let j=0;j<rings;j++){
   const i=offset+j-(layer?1:0),p=coords(i)
   if(prevP)s+=p.distanceTo(prevP)
   t.subVectors(coords(Math.min(i+1,points.length/3-1)),coords(Math.max(0,i-1))).normalize()
   if(prevT)N.applyQuaternion(quaternion.setFromUnitVectors(prevT,t))
   bin.crossVectors(t,N).normalize()
   N.crossVectors(bin,t).normalize()
   const a=tau*s/pitch,osc=1+.048*Math.sin(.22*s)+.059*Math.sin(.072*s)
   for(let k=0;k<K;k++){
    const phi=k*tau/K,h=phi-a,ridge=Math.cos(2*h)+.19*Math.sin(h)
    const r=layer===0?.89+.119*ridge:layer===4?.93:.965
    const u=j*K+k
    v.copy(p).addScaledVector(N,Math.cos(phi)*r).addScaledVector(bin,Math.sin(phi)*r).toArray(pos,u*3)
    const c=rgb
    const q=osc*(layer===0?.84+.17*ridge+.12*Math.cos(h):1)
    color[3*u]=c.r*q;color[3*u+1]=c.g*q;color[3*u+2]=c.b*q
    if(j+1<rings){
     const w=j*K+(k+1)%K
     idx[l++]=u;idx[l++]=w;idx[l++]=u+K;idx[l++]=u+K;idx[l++]=w;idx[l++]=w+K
    }
   }
   prevP=p;prevT=t.clone()
  }
  offset+=size
  geom.setAttribute('position',new T.BufferAttribute(pos,3))
  geom.setAttribute('color',new T.BufferAttribute(color,3))
  geom.setIndex(new T.BufferAttribute(idx,1));geom.computeVertexNormals()
  const m=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.45}))
  m.userData.dna=true;m.userData.layer=layer;packed.add(m)
 }
 packed.visible=false
 return {packed}
}
