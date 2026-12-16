/* The bacterial scene uses the approved illustration as its source artwork.
 * Filaments rotate as rigid helices around fixed axes; the whole cell stays still.
 * Source for the biological motion: OpenStax Microbiology, section 3.3,
 * https://openstax.org/books/microbiology/pages/3-3-unique-characteristics-of-prokaryotic-cells
 */
(function () {
  'use strict';

  var W = 1536;
  var H = 1024;
  var TAU = Math.PI * 2;
  // Length refers to 3D centerline arc length, not the displayed wave amplitude.
  const FLAGELLUM_LENGTH_MULTIPLIER = 2;
  var HOOK_AXIAL_LENGTH = 34;
  var ORIGINAL_SEGMENT_COUNT = 144;
  var spriteCache = new WeakMap();
  var tailPatchCache = new WeakMap();
  var geometryCache = new WeakMap();

  // Bounding boxes measured from the purple two-subunit objects in the source.
  // The DNA, plasmids and purple plasma-membrane rim are excluded.
  var ribosomeBounds = [
    [911,325,944,361], [800,343,833,379], [573,367,606,404],
    [706,372,739,408], [999,374,1032,411], [883,387,916,423],
    [432,389,465,425], [507,418,541,454], [1067,438,1100,474],
    [970,443,1003,480], [391,460,425,497], [171,462,204,498],
    [231,507,265,544], [999,515,1033,551], [1068,548,1101,585],
    [103,579,136,616], [197,614,230,651], [809,639,842,676],
    [1040,641,1072,678], [127,676,160,712], [870,689,904,725],
    [683,694,716,731], [253,696,286,733], [954,703,987,739],
    [419,721,452,757], [606,729,640,766], [191,742,224,778],
    [497,742,530,778], [325,753,362,793]
  ];

  // Original painted tails, sampled only to replace their old stationary pixels.
  var oldTails = [
    [[1158,399],[1208,385],[1228,330],[1256,307],
     [1276,288],[1295,283],[1311,289],
     [1344,299],[1369,330],[1389,314],
     [1429,282],[1414,208],[1508,222]],
    [[1184,533],[1224,532],[1239,474],[1277,464],
     [1319,453],[1352,482],[1385,488],
     [1411,491],[1428,453],[1447,429],
     [1472,401],[1495,398],[1518,404]]
  ];

  // Rotation in 3D: P(s,t) = A + s*u + R(s)*(cos(ks+wt)*n + sin(ks+wt)*z).
  // The x/y projection is drawn, and z controls shading. The same angle wt is
  // applied to every point, so this is a rigid helix, not a bending cilium.
  var helices = [
    {x:1158,y:399,dx:337,dy:-144,radius:24,pitch:150,period:4.8,phase:0.25},
    {x:1183,y:533,dx:318,dy:-109,radius:23,pitch:145,period:5.4,phase:1.6}
  ];

  function cubic(a,b,c,d,t) {
    var u=1-t;
    return {
      x:u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],
      y:u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]
    };
  }

  function oldTailClip(ctx) {
    ctx.beginPath();
    oldTails.forEach(function (points) {
      for(var segment=0;segment<4;segment++) {
        for(var j=0;j<=20;j++) {
          var p=cubic(points[segment*3],points[segment*3+1],
            points[segment*3+2],points[segment*3+3],j/20);
          var radius=segment===0 ? 20 : 18;
          ctx.moveTo(p.x+radius,p.y);
          ctx.arc(p.x,p.y,radius,0,TAU);
        }
      }
    });
    ctx.clip();
  }

  function getTailPatch(assets) {
    var existing=tailPatchCache.get(assets.original);
    if(existing && existing.clean===assets.clean) return existing;
    var factory=assets.maskCanvasFactory;
    if(typeof factory!=='function') return null;
    try {
      var samples=[];
      var minX=W,minY=H,maxX=0,maxY=0;
      var feather=16;
      oldTails.forEach(function (points) {
        for(var segment=0;segment<4;segment++) {
          for(var j=0;j<=24;j++) {
            var p=cubic(points[segment*3],points[segment*3+1],
              points[segment*3+2],points[segment*3+3],j/24);
            p.core=segment===0 ? 20 : 18;
            var outer=p.core+feather;
            samples.push(p);
            minX=Math.min(minX,p.x-outer); maxX=Math.max(maxX,p.x+outer);
            minY=Math.min(minY,p.y-outer); maxY=Math.max(maxY,p.y+outer);
          }
        }
      });
      var x=Math.max(0,Math.floor(minX));
      var y=Math.max(0,Math.floor(minY));
      var width=Math.min(W,Math.ceil(maxX)+1)-x;
      var height=Math.min(H,Math.ceil(maxY)+1)-y;
      var canvas=factory(width,height);
      var patchContext=canvas.getContext('2d');
      patchContext.drawImage(assets.clean,x,y,width,height,0,0,width,height);
      var pixels=patchContext.getImageData(0,0,width,height);
      var sourceCanvas=factory(width,height);
      var sourceContext=sourceCanvas.getContext('2d');
      sourceContext.drawImage(assets.original,x,y,width,height,0,0,width,height);
      var source=sourceContext.getImageData(0,0,width,height).data;
      var mask=new Uint8Array(width*height);
      samples.forEach(function (p) {
        var outer=p.core+feather;
        var left=Math.max(0,Math.floor(p.x-x-outer));
        var right=Math.min(width-1,Math.ceil(p.x-x+outer));
        var top=Math.max(0,Math.floor(p.y-y-outer));
        var bottom=Math.min(height-1,Math.ceil(p.y-y+outer));
        for(var yy=top;yy<=bottom;yy++) {
          for(var xx=left;xx<=right;xx++) {
            var distance=Math.hypot(xx+x-p.x,yy+y-p.y);
            var opacity=Math.max(0,Math.min(1,(outer-distance)/feather));
            opacity=opacity*opacity*(3-2*opacity);
            var index=yy*width+xx;
            mask[index]=Math.max(mask[index],Math.round(255*opacity));
          }
        }
      });
      // The generated clean plate is a few levels darker in the white exterior.
      // Match only that near-white background to surrounding original pixels;
      // the green motor bases and cellular artwork keep their original colors.
      var differences=[0,0,0],count=0;
      for(var i=0;i<mask.length;i++) {
        var k=i*4;
        if(Math.min(source[k],source[k+1],source[k+2])>=241 &&
          Math.min(pixels.data[k],pixels.data[k+1],pixels.data[k+2])>=241) {
          for(var c=0;c<3;c++) differences[c]+=source[k+c]-pixels.data[k+c];
          count++;
        }
      }
      var offsets=differences.map(function (value) {
        return count ? Math.max(-6,Math.min(6,value/count)) : 0;
      });
      for(var i=0;i<mask.length;i++) {
        var k=i*4;
        var whiteWeight=Math.max(0,Math.min(1,
          (Math.min(pixels.data[k],pixels.data[k+1],pixels.data[k+2])-235)/12));
        for(var c=0;c<3;c++) {
          pixels.data[k+c]=Math.max(0,Math.min(255,
            Math.round(pixels.data[k+c]+offsets[c]*whiteWeight)));
        }
        pixels.data[k+3]=mask[i];
      }
      patchContext.putImageData(pixels,0,0);
      var result={clean:assets.clean,image:canvas,x:x,y:y};
      tailPatchCache.set(assets.original,result);
      return result;
    } catch(error) {
      return null;
    }
  }

  function ready(image) {
    return image && (image.naturalWidth || image.width || 0)>0;
  }

  function makePatch(factory,clean,b) {
    var pad=9;
    var x=b[0]-pad,y=b[1]-pad;
    var width=b[2]-b[0]+1+pad*2,height=b[3]-b[1]+1+pad*2;
    var canvas=factory(width,height);
    var ctx=canvas.getContext('2d');
    ctx.drawImage(clean,x,y,width,height,0,0,width,height);
    var pixels=ctx.getImageData(0,0,width,height);
    for(var yy=0;yy<height;yy++) {
      for(var xx=0;xx<width;xx++) {
        var distance=Math.min(xx,yy,width-1-xx,height-1-yy);
        var alpha=Math.min(1,distance/4);
        pixels.data[(yy*width+xx)*4+3]=Math.round(255*alpha);
      }
    }
    ctx.putImageData(pixels,0,0);
    return {image:canvas,x:x,y:y,width:width,height:height};
  }

  function makeSprite(factory,original,b) {
    var pad=3;
    var x=b[0]-pad,y=b[1]-pad;
    var width=b[2]-b[0]+1+pad*2,height=b[3]-b[1]+1+pad*2;
    var canvas=factory(width,height);
    var ctx=canvas.getContext('2d');
    ctx.drawImage(original,x,y,width,height,0,0,width,height);
    var pixels=ctx.getImageData(0,0,width,height);
    var data=pixels.data;
    var core=new Uint8Array(width*height);
    for(var k=0;k<core.length;k++) {
      var r=data[k*4],g=data[k*4+1],blue=data[k*4+2];
      core[k]=(blue>r+2 && r>g+5) ? 1 : 0;
    }
    // Include a fractional one-pixel edge to retain the painted antialiasing.
    for(var yy=0;yy<height;yy++) {
      for(var xx=0;xx<width;xx++) {
        var i=yy*width+xx;
        var alpha=core[i] ? 255 : 0;
        if(!alpha) {
          for(var dy=-1;dy<=1;dy++) {
            for(var dx=-1;dx<=1;dx++) {
              var nx=xx+dx,ny=yy+dy;
              if(nx>=0 && ny>=0 && nx<width && ny<height && core[ny*width+nx]) {
                alpha=Math.max(alpha,(dx===0 || dy===0) ? 205 : 105);
              }
            }
          }
        }
        data[i*4+3]=alpha;
      }
    }
    ctx.putImageData(pixels,0,0);
    return {image:canvas,x:x,y:y,width:width,height:height,
      cx:x+width/2,cy:y+height/2};
  }

  function getSprites(assets) {
    var existing=spriteCache.get(assets.original);
    if(existing && existing.clean===assets.clean) return existing;
    var factory=assets.maskCanvasFactory;
    if(typeof factory!=='function') return null;
    try {
      var value={clean:assets.clean,sprites:[],patches:[]};
      ribosomeBounds.forEach(function (b) {
        value.sprites.push(makeSprite(factory,assets.original,b));
        value.patches.push(makePatch(factory,assets.clean,b));
      });
      spriteCache.set(assets.original,value);
      return value;
    } catch(error) {
      // A non-readable image surface can still use the contour-clip fallback.
      return null;
    }
  }

  function ribosomeMotion(index,t) {
    var a=index*1.61803398875;
    var b=index*2.41421356237+0.8;
    var w=0.56+0.019*(index%11);
    return {
      x:1.65*(Math.sin(t*w+a)-Math.sin(a))+
        0.65*(Math.sin(t*w*1.73+b)-Math.sin(b)),
      y:1.5*(Math.cos(t*w*0.87+b)-Math.cos(b))+
        0.6*(Math.sin(t*w*1.41+a)-Math.sin(a)),
      angle:0.035*(Math.sin(t*w*0.6+a)-Math.sin(a))
    };
  }

  function drawRibosomes(ctx,assets,t) {
    var values=getSprites(assets);
    if(values) {
      values.patches.forEach(function (patch) {
        ctx.drawImage(patch.image,patch.x,patch.y);
      });
      values.sprites.forEach(function (sprite,index) {
        var m=ribosomeMotion(index,t);
        ctx.save();
        ctx.translate(sprite.cx+m.x,sprite.cy+m.y);
        ctx.rotate(m.angle);
        ctx.drawImage(sprite.image,-sprite.width/2,-sprite.height/2);
        ctx.restore();
      });
      return;
    }
    // Geometry-only fallback keeps all source art within the two-lobed outline.
    ribosomeBounds.forEach(function (b) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(b[0]-6,b[1]-6,b[2]-b[0]+13,b[3]-b[1]+13);
      ctx.clip();
      ctx.drawImage(assets.clean,0,0,W,H);
      ctx.restore();
    });
    ribosomeBounds.forEach(function (b,index) {
      var m=ribosomeMotion(index,t);
      var cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
      ctx.save();
      ctx.translate(cx+m.x,cy+m.y);
      ctx.rotate(m.angle);
      ctx.translate(-cx,-cy);
      ctx.beginPath();
      ctx.ellipse(cx,cy-6,(b[2]-b[0])/2+2,15.7,0,0,TAU);
      ctx.ellipse(cx,cy+12,(b[2]-b[0])/2+2,7.5,0,0,TAU);
      ctx.clip();
      ctx.drawImage(assets.original,0,0,W,H);
      ctx.restore();
    });
  }

  function calculateHelixGeometry(model) {
    var cached=geometryCache.get(model);
    if(cached) return cached;
    var originalAxisLength=Math.hypot(model.dx,model.dy);
    var k=TAU/model.pitch;
    // For the rigid helix, |dP/ds| = sqrt(1 + R'(s)^2 + (k R(s))^2).
    // The first 34 px retain the original smooth hook transition. Simpson's
    // rule integrates this short transition once; the remaining helix is exact.
    var intervals=1024;
    var step=HOOK_AXIAL_LENGTH/intervals;
    var hookSum=0;
    for(var j=0;j<=intervals;j++) {
      var q=j/intervals;
      var radius=model.radius*q*q*(3-2*q);
      var derivative=model.radius*(6*q-6*q*q)/HOOK_AXIAL_LENGTH;
      var speed=Math.sqrt(1+derivative*derivative+k*k*radius*radius);
      hookSum+=speed*(j===0||j===intervals ? 1 : j%2 ? 4 : 2);
    }
    var hookArcLength=hookSum*step/3;
    var bodyArcPerAxial=Math.sqrt(1+k*k*model.radius*model.radius);
    var originalArcLength=hookArcLength+
      (originalAxisLength-HOOK_AXIAL_LENGTH)*bodyArcPerAxial;
    var targetArcLength=originalArcLength*FLAGELLUM_LENGTH_MULTIPLIER;
    var axisLength=HOOK_AXIAL_LENGTH+
      (targetArcLength-hookArcLength)/bodyArcPerAxial;
    // Keep the root and the original endpoint height difference. The extra
    // length extends rightward, avoiding the illustration's title area.
    var dy=model.dy;
    var dx=Math.sqrt(axisLength*axisLength-dy*dy)*(model.dx<0?-1:1);
    var ux=dx/axisLength,uy=dy/axisLength;
    var nx=-uy,ny=ux;
    var c=-uy*HOOK_AXIAL_LENGTH/(6*ny*model.radius);
    var qPeak=(1+Math.sqrt(Math.max(0,1-4*c)))/2;
    var peakS=Math.max(0,Math.min(HOOK_AXIAL_LENGTH,qPeak*HOOK_AXIAL_LENGTH));
    var peakQ=peakS/HOOK_AXIAL_LENGTH;
    var peakRadius=model.radius*peakQ*peakQ*(3-2*peakQ);
    var maxY=Math.max(model.y,model.y+uy*peakS+ny*peakRadius);
    var bounds={
      minX:model.x,
      minY:model.y+dy-ny*model.radius,
      maxX:model.x+dx+nx*model.radius,
      maxY:maxY
    };
    cached={
      root:{x:model.x,y:model.y},
      radius:model.radius,pitch:model.pitch,period:model.period,
      hookAxialLength:HOOK_AXIAL_LENGTH,
      hookArcLength:hookArcLength,
      original:{dx:model.dx,dy:model.dy,axisLength:originalAxisLength,
        arcLength3D:originalArcLength,axisEnd:{x:model.x+model.dx,y:model.y+model.dy},
        segments:ORIGINAL_SEGMENT_COUNT},
      current:{dx:dx,dy:dy,axisLength:axisLength,arcLength3D:targetArcLength,
        axisEnd:{x:model.x+dx,y:model.y+dy},
        segments:Math.ceil(ORIGINAL_SEGMENT_COUNT*axisLength/originalAxisLength)},
      arcLengthRatio:targetArcLength/originalArcLength,
      centerlineBoundsAllPhases:bounds,
      safeDrawingBounds:{
        minX:Math.floor(bounds.minX-8),minY:Math.floor(bounds.minY-8),
        maxX:Math.ceil(bounds.maxX+8),maxY:Math.ceil(bounds.maxY+8)
      }
    };
    geometryCache.set(model,cached);
    return cached;
  }

  function helixPoints(model,t,useOriginal) {
    var geometry=calculateHelixGeometry(model);
    var definition=useOriginal ? geometry.original : geometry.current;
    var length=definition.axisLength;
    var ux=definition.dx/length,uy=definition.dy/length;
    var nx=-uy,ny=ux;
    var phase=TAU*t/model.period+model.phase;
    var points=[];
    var count=definition.segments;
    for(var i=0;i<=count;i++) {
      var fraction=i/count,s=length*fraction;
      // Fixed-radius transition is the short hook next to the motor.
      // Its geometry is constant in time; only phase rotates.
      var q=Math.min(1,s/HOOK_AXIAL_LENGTH);
      var ramp=q*q*(3-2*q);
      var radius=model.radius*ramp;
      var theta=TAU*s/model.pitch+phase;
      var lateral=radius*Math.cos(theta);
      var depth=radius*Math.sin(theta);
      points.push({
        x:model.x+ux*s+nx*lateral,
        y:model.y+uy*s+ny*lateral,
        z:depth,
        light:0.5+0.5*Math.sin(theta),
        axial:s,
        radius:radius
      });
    }
    return points;
  }

  function strokePoints(ctx,points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x,points[0].y);
    for(var i=1;i<points.length;i++) ctx.lineTo(points[i].x,points[i].y);
  }

  function drawHelix(ctx,model,t) {
    var points=helixPoints(model,t);
    ctx.save();
    ctx.lineCap='round';
    ctx.lineJoin='round';
    strokePoints(ctx,points);
    ctx.strokeStyle='#6996c7';
    ctx.lineWidth=12;
    ctx.stroke();
    for(var i=1;i<points.length;i++) {
      var p=points[i-1],q=points[i];
      var light=(p.light+q.light)/2;
      ctx.beginPath();
      ctx.moveTo(p.x,p.y);
      ctx.lineTo(q.x,q.y);
      ctx.lineWidth=7.8+2.2*light;
      ctx.strokeStyle='hsl(210 70% '+(68+16*light)+'%)';
      ctx.stroke();
    }
    // A fine continuous highlight gives the soft cylindrical treatment of the
    // original without making a second filament.
    ctx.translate(-1.3,-1.3);
    strokePoints(ctx,points);
    ctx.strokeStyle='rgba(239,248,255,0.62)';
    ctx.lineWidth=1.45;
    ctx.stroke();
    ctx.restore();
  }

  function drawFlagella(ctx,assets,t) {
    var patch=getTailPatch(assets);
    if(patch) {
      ctx.drawImage(patch.image,patch.x,patch.y);
    } else {
      ctx.save();
      oldTailClip(ctx);
      ctx.drawImage(assets.clean,0,0,W,H);
      ctx.restore();
    }
    helices.forEach(function (model) { drawHelix(ctx,model,t); });
  }

  window.CellScenes=window.CellScenes||{};
  window.CellScenes.bacteria={
    title:'細菌細胞',
    subtitle:'鞭毛の回転と、細胞質の中の動き',
    description:'らせん状の鞭毛が長軸のまわりに回転します。細胞本体の位置を固定し、回転を観察しやすい速さにしています。リボソームの小さな移動も、細胞質内の動きを示す模式表現です。',
    phenomena:[
      {id:'flagella',label:'鞭毛の回転'},
      {id:'diffusion',label:'リボソームの動き'}
    ],
    source:{
      label:'OpenStax Microbiology 3.3 — Flagella',
      url:'https://openstax.org/books/microbiology/pages/3-3-unique-characteristics-of-prokaryotic-cells'
    },
    motionModel:{
      ribosomeCount:ribosomeBounds.length,
      filamentMotion:'rigid-helix axial rotation',
      filamentLengthMultiplier:FLAGELLUM_LENGTH_MULTIPLIER,
      lengthMeasure:'3D centerline arc length; hook included',
      endpointHeightDifferencePreserved:true,
      rotationPeriods:[4.8,5.4],
      timeScale:'illustrative slow motion; not measured biological rates',
      fixedCellBody:true
    },
    // Read-only geometry data used by the shared renderer's verification step.
    sampleFlagella:function (t) {
      return helices.map(function (model) { return helixPoints(model,t); });
    },
    sampleOriginalFlagella:function (t) {
      return helices.map(function (model) { return helixPoints(model,t,true); });
    },
    flagellaGeometry:function () {
      return helices.map(function (model) { return calculateHelixGeometry(model); });
    },
    // Static composites use the same cleanup and the same long geometry at t=0.
    drawFlagella:function (ctx,assets,t) {
      if(!assets || !ready(assets.original) || !ready(assets.clean)) return;
      ctx.save();
      drawFlagella(ctx,assets,Number.isFinite(t)?t:0);
      ctx.restore();
    },
    draw:function (ctx,assets,t,flags) {
      if(!assets || !ready(assets.original) || !ready(assets.clean)) return;
      var f=flags||{};
      var time=Number.isFinite(t) ? t : 0;
      ctx.save();
      if(f.diffusion!==false) drawRibosomes(ctx,assets,time);
      // Stopping this phenomenon preserves the current long shape at t=0.
      drawFlagella(ctx,assets,f.flagella===false ? 0 : time);
      ctx.restore();
    }
  };
}());
