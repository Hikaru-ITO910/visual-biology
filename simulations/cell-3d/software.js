// A software projection of the same 3D meshes for devices without WebGL.
// Geometry, clipping, instance colours and picking remain unchanged.
export class SoftwareRenderer {
  constructor(T,canvas){
    this.T=T;this.canvas=canvas;this.context=canvas.getContext('2d');this.width=1;this.height=1;this.pixelRatio=1;
    this.geometryCache=new WeakMap();this.meshCache=new WeakMap();this.paletteCache=new Map();
    this.facePool=[];this.order=[];this.faceCount=0;this.pv=new T.Matrix4();
    this.lastPV=new Float64Array(16).fill(NaN);this.projectionVersion=0;
    this.normalMatrix=new T.Matrix3();this.instanceMatrix=new T.Matrix4();this.instanceColor=new T.Color();
  }
  setPixelRatio(value){this.pixelRatio=Math.min(1.5,value);}
  setSize(w,h){
    if(this.width!==w||this.height!==h)this.projectionVersion++;
    this.width=w;this.height=h;this.canvas.width=Math.round(w*this.pixelRatio);this.canvas.height=Math.round(h*this.pixelRatio);this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';
  }
  dispose(){this.geometryCache=new WeakMap();this.meshCache=new WeakMap();this.paletteCache.clear();this.facePool.length=0;this.order.length=0;}
  geometryData(geo){
    const p=geo.attributes?.position;if(!p)return null;const n=geo.attributes.normal,index=geo.index;
    let data=this.geometryCache.get(geo);
    if(data&&data.position===p&&data.pVersion===p.version&&data.normal===n&&data.nVersion===(n?.version||0)&&data.index===index&&data.iVersion===(index?.version||0))return data;
    const read=a=>{
      if(!a)return null;if(!a.isInterleavedBufferAttribute&&a.itemSize===3&&!a.normalized)return a.array;
      const result=new Float64Array(a.count*3);for(let i=0;i<a.count;i++){result[i*3]=a.getX(i);result[i*3+1]=a.getY(i);result[i*3+2]=a.getZ(i);}return result;
    };
    data={position:p,pVersion:p.version,normal:n,nVersion:n?.version||0,index,iVersion:index?.version||0,positions:read(p),normals:read(n),indices:index?.array||null,count:p.count,triangles:(index?.count||p.count)/3};
    this.geometryCache.set(geo,data);return data;
  }
  stateFor(mesh,instance,data){
    let states=this.meshCache.get(mesh);if(!states){states=[];this.meshCache.set(mesh,states);}
    let state=states[instance];
    if(!state||state.data!==data){
      state={data,world:new Float64Array(data.count*3),screen:new Float64Array(data.count*3),shade:new Float64Array(data.count),lastMatrix:new Float64Array(16).fill(NaN),projectionVersion:-1,planeValues:[],distances:[]};states[instance]=state;
    }
    return state;
  }
  palette(material,instanceColor){
    const c=material.color||{r:1,g:1,b:1},e=material.emissive||{r:0,g:0,b:0},i=instanceColor||{r:1,g:1,b:1};
    const values=[c.r*i.r,c.g*i.g,c.b*i.b,e.r,e.g,e.b,material.opacity??1],key=values.join(',');
    let palette=this.paletteCache.get(key);
    if(!palette){
      if(this.paletteCache.size>=192)this.paletteCache.delete(this.paletteCache.keys().next().value);
      palette={values,styles:new Map()};this.paletteCache.set(key,palette);
    }
    return palette;
  }
  style(palette,light){
    const p=palette.values;
    const byte=x=>Math.round(255*Math.max(0,Math.min(1,x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055)));
    // Linear-light shading followed by sRGB conversion; no shade quantisation.
    const r=byte(p[0]*light+p[3]),g=byte(p[1]*light+p[4]),b=byte(p[2]*light+p[5]),key=(r<<16)|(g<<8)|b;
    let style=palette.styles.get(key);if(style===undefined){style='rgba('+r+','+g+','+b+','+p[6]+')';palette.styles.set(key,style);}return style;
  }
  face(){
    const n=this.faceCount++;let f=this.facePool[n];
    if(!f){f={screen:null,a:0,b:0,c:0,points:null,z:0,style:'',seam:false};this.facePool[n]=f;}
    this.order.push(n);return f;
  }
  render(scene,camera){
    const T=this.T,ctx=this.context,w=this.width,h=this.height;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const pve=this.pv.elements;let changed=false;
    for(let i=0;i<16;i++)if(this.lastPV[i]!==pve[i]){changed=true;break;}
    if(changed){this.lastPV.set(pve);this.projectionVersion++;}
    this.faceCount=0;this.order.length=0;
    const projectPoint=p=>{
      const x=p[0],y=p[1],z=p[2],q=1/(pve[3]*x+pve[7]*y+pve[11]*z+pve[15]);
      return [(pve[0]*x+pve[4]*y+pve[8]*z+pve[12])*q*w/2+w/2,-(pve[1]*x+pve[5]*y+pve[9]*z+pve[13])*q*h/2+h/2,(pve[2]*x+pve[6]*y+pve[10]*z+pve[14])*q];
    };
    const clip=(vertices,plane)=>{
      const output=[],n=plane.normal;const distance=p=>n.x*p[0]+n.y*p[1]+n.z*p[2]+plane.constant;
      for(let j=0;j<vertices.length;j++){
        const a=vertices[j],b=vertices[(j+1)%vertices.length],da=distance(a),db=distance(b);
        if(da>=0)output.push(a);
        if((da<0)!==(db<0)){const t=da/(da-db);output.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}
      }
      return output;
    };
    const collect=(mesh,matrix,instanceColor,instance=0)=>{
      const data=this.geometryData(mesh.geometry);if(!data)return;
      const material=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;if(!material||material.visible===false||material.opacity<=.01)return;
      const state=this.stateFor(mesh,instance,data),me=matrix.elements,world=state.world,screen=state.screen,shade=state.shade;
      let worldChanged=false;for(let i=0;i<16;i++)if(state.lastMatrix[i]!==me[i]){worldChanged=true;break;}
      if(worldChanged){
        state.lastMatrix.set(me);const pos=data.positions,norm=data.normals,nm=this.normalMatrix.getNormalMatrix(matrix).elements;
        for(let i=0;i<data.count;i++){
          const k=i*3,x=pos[k],y=pos[k+1],z=pos[k+2];
          world[k]=me[0]*x+me[4]*y+me[8]*z+me[12];world[k+1]=me[1]*x+me[5]*y+me[9]*z+me[13];world[k+2]=me[2]*x+me[6]*y+me[10]*z+me[14];
          if(norm){
            const a=norm[k],b=norm[k+1],c=norm[k+2],nx=nm[0]*a+nm[3]*b+nm[6]*c,ny=nm[1]*a+nm[4]*b+nm[7]*c,nz=nm[2]*a+nm[5]*b+nm[8]*c,length=Math.hypot(nx,ny,nz)||1;
            // Keep the signed diffuse term: DoubleSide inner surfaces need the flipped normal.
            shade[i]=(-nx*.35+ny*.55+nz*.76)/length;
          }else shade[i]=.5;
        }
      }
      if(worldChanged||state.projectionVersion!==this.projectionVersion){
        state.projectionVersion=this.projectionVersion;
        for(let k=0;k<world.length;k+=3){
          const x=world[k],y=world[k+1],z=world[k+2],q=1/(pve[3]*x+pve[7]*y+pve[11]*z+pve[15]);
          screen[k]=(pve[0]*x+pve[4]*y+pve[8]*z+pve[12])*q*w/2+w/2;screen[k+1]=-(pve[1]*x+pve[5]*y+pve[9]*z+pve[13])*q*h/2+h/2;screen[k+2]=(pve[2]*x+pve[6]*y+pve[10]*z+pve[14])*q;
        }
      }
      const planes=material.clippingPlanes||[],values=state.planeValues;let planeChanged=values.length!==planes.length*4;
      for(let pi=0;pi<planes.length;pi++){
        const plane=planes[pi],n=plane.normal,j=pi*4;
        if(values[j]!==n.x||values[j+1]!==n.y||values[j+2]!==n.z||values[j+3]!==plane.constant)planeChanged=true;
        values[j]=n.x;values[j+1]=n.y;values[j+2]=n.z;values[j+3]=plane.constant;
      }
      values.length=planes.length*4;
      if(planeChanged||worldChanged)for(let pi=0;pi<planes.length;pi++){
        const plane=planes[pi],n=plane.normal;let distances=state.distances[pi];
        if(!distances||distances.length!==data.count)distances=state.distances[pi]=new Float64Array(data.count);
        for(let i=0;i<data.count;i++){const k=i*3;distances[i]=n.x*world[k]+n.y*world[k+1]+n.z*world[k+2]+plane.constant;}
      }
      const index=data.indices,palette=this.palette(material,instanceColor),frontOnly=material.side===T.FrontSide;
      for(let j=0;j<data.triangles*3;j+=3){
        const ia=index?index[j]:j,ib=index?index[j+1]:j+1,ic=index?index[j+2]:j+2,a=ia*3,b=ib*3,c=ic*3;
        let crossing=false,outside=false;
        for(let pi=0;pi<planes.length;pi++){
          const ds=state.distances[pi],da=ds[ia],db=ds[ib],dc=ds[ic];
          if(da<0&&db<0&&dc<0){outside=true;break;}if(da<0||db<0||dc<0)crossing=true;
        }
        if(outside)continue;const diffuse=(shade[ia]+shade[ib]+shade[ic])/3;
        const lighting=area=>.64+.48*Math.max(0,diffuse*(material.side===T.DoubleSide&&area>0?-1:1));
        if(!crossing){
          const ax=screen[a],ay=screen[a+1],az=screen[a+2],bx=screen[b],by=screen[b+1],bz=screen[b+2],cx=screen[c],cy=screen[c+1],cz=screen[c+2];
          if(((az<-1||az>1)&&(bz<-1||bz>1)&&(cz<-1||cz>1))||(ax<0&&bx<0&&cx<0)||(ax>w&&bx>w&&cx>w)||(ay<0&&by<0&&cy<0)||(ay>h&&by>h&&cy>h))continue;
          const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<.12||(frontOnly&&area>0))continue;
          const f=this.face();f.screen=screen;f.a=a;f.b=b;f.c=c;f.points=null;f.z=(az+bz+cz)/3;f.style=this.style(palette,lighting(area));f.seam=material.opacity>=.999&&Math.abs(area)>14;
        }else{
          // Allocate polygon points only where a triangle crosses a clipping plane.
          let polygon=[[world[a],world[a+1],world[a+2]],[world[b],world[b+1],world[b+2]],[world[c],world[c+1],world[c+2]]];
          for(const plane of planes){polygon=clip(polygon,plane);if(polygon.length<3)break;}if(polygon.length<3)continue;
          const points=polygon.map(projectPoint);
          if(points.every(p=>p[2]<-1||p[2]>1)||points.every(p=>p[0]<0)||points.every(p=>p[0]>w)||points.every(p=>p[1]<0)||points.every(p=>p[1]>h))continue;
          const area=(points[1][0]-points[0][0])*(points[2][1]-points[0][1])-(points[1][1]-points[0][1])*(points[2][0]-points[0][0]);if(Math.abs(area)<.12||(frontOnly&&area>0))continue;
          const f=this.face();f.points=points;f.screen=null;f.z=points.reduce((sum,p)=>sum+p[2],0)/points.length;f.style=this.style(palette,lighting(area));f.seam=material.opacity>=.999&&Math.abs(area)>14;
        }
      }
    };
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      if(mesh.isInstancedMesh){
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,this.instanceMatrix);this.instanceMatrix.premultiply(mesh.matrixWorld);this.instanceColor.setRGB(1,1,1);
          if(mesh.instanceColor)mesh.getColorAt(i,this.instanceColor);collect(mesh,this.instanceMatrix,this.instanceColor,i);
        }
      }else collect(mesh,mesh.matrixWorld,null);
    });
    const pool=this.facePool;this.order.sort((a,b)=>pool[b].z-pool[a].z);
    ctx.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);ctx.clearRect(0,0,w,h);ctx.lineJoin='round';
    for(const index of this.order){
      const face=pool[index];ctx.beginPath();
      if(face.points){const points=face.points;ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);}
      else{const p=face.screen;ctx.moveTo(p[face.a],p[face.a+1]);ctx.lineTo(p[face.b],p[face.b+1]);ctx.lineTo(p[face.c],p[face.c+1]);}
      ctx.closePath();ctx.fillStyle=face.style;ctx.fill();
      // Close anti-alias seams on large opaque triangles, without darkening translucent surfaces.
      if(face.seam){ctx.strokeStyle=face.style;ctx.lineWidth=.55;ctx.stroke();}
    }
  }
}
