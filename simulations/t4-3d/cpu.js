export function software(cv,world,items){
const ctx=cv.getContext('2d'),ds=[],pt=new Float32Array(180000*6)
let ratio=1,w,h,buf,zbuf,tm,prev=0
world.traverse(m=>{
 if(!m.isMesh)return
 let g=m.geometry,p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color?.array,b=m.material.color,f=g.index.array
 let rgb=new Float32Array(p.length)
 for(let i=0;i<p.length;i++)rgb[i]=255*Math.sqrt(c?c[i]:[b.r,b.g,b.b][i%3])
 g.computeBoundingSphere();ds.push({m,p,n,rgb,f})
})
return {setPixelRatio(r){ratio=Math.min(1.3,r)},setSize(x,y){w=cv.width=Math.round(x*ratio);h=cv.height=Math.round(y*ratio);buf=ctx.createImageData(w,h);zbuf=new Float32Array(w*h)},render(scene,cam,final=false){
clearTimeout(tm);let now=performance.now(),fast=!final&&now-prev<190;prev=now
if(fast)tm=setTimeout(()=>this.render(scene,cam,true),210)
let k=w/(cam.right-cam.left),dx=-cam.left*k,dy=cam.top*k,data=buf.data
zbuf.fill(-10000);data.fill(0);scene.updateMatrixWorld()
for(let {m,p,n,rgb,f} of ds){
 if(!m.visible||!m.parent.visible)continue
 const a=m.matrixWorld.elements,cut=m.material.clippingPlanes?.[0]?.constant??1e5,sign=items.includes(m)||m.geometry===items[5].geometry?-1:1
 const sphere=m.geometry.boundingSphere,ctr=sphere.center,sx=(a[0]*ctr.x+a[4]*ctr.y+a[8]*ctr.z+a[12])*k+dx,sy=dy-(a[1]*ctr.x+a[5]*ctr.y+a[9]*ctr.z+a[13])*k
 if(sx<-sphere.radius*k||sx>w+sphere.radius*k||sy<-sphere.radius*k||sy>h+sphere.radius*k)continue
 const points=fast&&p.length>20000
 const dna=m.userData.dna
 let step=points?(dna?9:6):3
 for(let j=0,b=0;j<p.length;j+=step,b+=2*step){
 let x=p[j],y=p[j+1],z=p[j+2],X=(a[0]*x+a[4]*y+a[8]*z+a[12])*k+dx,Y=dy-(a[1]*x+a[5]*y+a[9]*z+a[13])*k,Z=a[2]*x+a[6]*y+a[10]*z+a[14]
 pt[b]=X;pt[b+1]=Y;pt[b+2]=Z
 if(points&&(X<0||Y<0||X>=w||Y>=h||Z>cut))continue
 x=n[j];y=n[j+1];z=n[j+2]
 let u=sign*(a[0]*x+a[4]*y+a[8]*z),v=sign*(a[1]*x+a[5]*y+a[9]*z),l=sign*(a[2]*x+a[6]*y+a[10]*z)
 if(l<0){u=-u;v=-v;l=-l}
 let light=.42+.68*Math.max(0,-.48*u+.64*v+.6*l)+.5*Math.max(0,.8*u+.13*v-.56*l)
 let R=pt[b+3]=rgb[j]*light,G=pt[b+4]=rgb[j+1]*light,B=pt[b+5]=rgb[j+2]*light
 if(points){
 let r=Math.min(8,Math.ceil(k*(dna?.69:.85)))
 for(let yy=Math.max(0,(Y|0)-r);yy<=Math.min(h-1,(Y|0)+r);yy++)for(let xx=Math.max(0,(X|0)-r);xx<=Math.min(w-1,(X|0)+r);xx++){
 let e=yy*w+xx;if(Z<=zbuf[e])continue;zbuf[e]=Z;data[e*4]=R;data[e*4+1]=G;data[e*4+2]=B;data[e*4+3]=255}}
 }
 if(points)continue
 for(let j=0;j<f.length;j+=3){
 let A=f[j]*6,B=f[j+1]*6,C=f[j+2]*6,x=pt[A],y=pt[A+1],x1=pt[B],y1=pt[B+1],x2=pt[C],y2=pt[C+1]
 let l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(w-1,Math.max(x,x1,x2)),t=Math.max(0,Math.ceil(Math.min(y,y1,y2))),b=Math.min(h-1,Math.max(y,y1,y2));if(l>r||t>b)continue
 let u=x1-x,v=y1-y,s=x2-x,q=y2-y,D=u*q-v*s;if(!D)continue
 for(let yy=t;yy<=b;yy++)for(let xx=l;xx<=r;xx++){
 let m1=((xx-x)*q-(yy-y)*s)/D,m2=((yy-y)*u-(xx-x)*v)/D,m0=1-m1-m2
 if(m0<0||m1<0||m2<0)continue
 let e=yy*w+xx,Z=m0*pt[A+2]+m1*pt[B+2]+m2*pt[C+2];if(Z<=zbuf[e]||Z>cut)continue
 zbuf[e]=Z;for(let c=3;c<=5;c++)data[e*4+c-3]=m0*pt[A+c]+m1*pt[B+c]+m2*pt[C+c];data[e*4+3]=255
 }}
}
ctx.putImageData(buf,0,0)
}}
}
