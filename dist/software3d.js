// Lightweight live 3D compatibility renderer. Projects real mesh triangles on the CPU,
// preserving camera, movement and collisions on devices with no WebGL.
import * as THREE from 'three';
const temp=new THREE.Matrix4(), normalMat=new THREE.Matrix3(), colors=new Map();
function css(col,f){
 const hex=col?.getHex(THREE.SRGBColorSpace)??0xffffff,q=Math.round(f*15)/15,key=hex+':'+q;
 if(!colors.has(key)){let r=(hex>>16)&255,g=(hex>>8)&255,b=hex&255;colors.set(key,'rgb('+Math.min(255,Math.round(r*q))+','+Math.min(255,Math.round(g*q))+','+Math.min(255,Math.round(b*q))+')')};return colors.get(key)
}
export class SoftwareRenderer {
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});this.shadowMap={};this.ratio=1;this.w=1;this.h=1;this.last=0;this.cache=new WeakMap();this.vp=new THREE.Matrix4();this.back=document.createElement('canvas');this.backctx=this.back.getContext('2d',{alpha:false});this.staticKey='';this.marker='CPU 3D'}
 setPixelRatio(r){this.ratio=Math.min(1,r||1)}
 setSize(w,h){this.w=w;this.h=h;this.domElement.width=w;this.domElement.height=h;this.back.width=w;this.back.height=h;this.invalidate()}
 invalidate(){this.staticKey=''}
 setAnimationLoop(fn){const run=()=>{fn(performance.now());setTimeout(run,27)};setTimeout(run,27)}
 render(scene,camera){
   let now=performance.now();if(now-this.last<90)return;this.last=now;
   const ctx=this.ctx,w=this.w,h=this.h;if(w<2||h<2)return;
   scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const m=this.vp.elements;
   let faces=[];const sig=Array.from(m).map(v=>Math.round(v*100)).join(',');const needStatic=this.staticKey!==sig;
   const pushMesh=(o,matrix,instanceColor)=>{
    let g=o.geometry;if(!g?.attributes?.position)return;let pa=g.attributes.position.array,ix=g.index?.array,n=pa.length/3;let verts=new Float32Array(n*3),world=new Float32Array(n*3);let e=matrix.elements;
    for(let i=0;i<n;i++){let j=i*3,x=pa[j],y=pa[j+1],z=pa[j+2];let a=e[0]*x+e[4]*y+e[8]*z+e[12],b=e[1]*x+e[5]*y+e[9]*z+e[13],c=e[2]*x+e[6]*y+e[10]*z+e[14];world[j]=a;world[j+1]=b;world[j+2]=c;
     verts[j]=(m[0]*a+m[4]*b+m[8]*c+m[12]+1)*w/2;verts[j+1]=(1-(m[1]*a+m[5]*b+m[9]*c+m[13]))*h/2;verts[j+2]=m[2]*a+m[6]*b+m[10]*c+m[14]
    }
    let count=ix?ix.length:n,material=Array.isArray(o.material)?o.material[0]:o.material,col=instanceColor||material.color;
    for(let i=0;i<count-2;i+=3){let a=(ix?ix[i]:i)*3,b=(ix?ix[i+1]:i+1)*3,c=(ix?ix[i+2]:i+2)*3;
      let x0=verts[a],y0=verts[a+1],x1=verts[b],y1=verts[b+1],x2=verts[c],y2=verts[c+1];let area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);if(area>-.015&&material.side!==THREE.DoubleSide)continue;if(Math.abs(area)<.015)continue;if(Math.max(x0,x1,x2)<0||Math.min(x0,x1,x2)>w||Math.max(y0,y1,y2)<0||Math.min(y0,y1,y2)>h)continue;
      let ux=world[b]-world[a],uy=world[b+1]-world[a+1],uz=world[b+2]-world[a+2],vx=world[c]-world[a],vy=world[c+1]-world[a+1],vz=world[c+2]-world[a+2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
      let diff=Math.max(0,(-.32*nx+.85*ny+.40*nz)/l),f=material.isMeshBasicMaterial?1:.60+diff*.51;
      faces.push([ (verts[a+2]+verts[b+2]+verts[c+2])/3,x0,y0,x1,y1,x2,y2,css(col,f),o.userData.layer??3]);
    }
   };
   const collect=dynamic=>scene.traverseVisible(o=>{if(!o.isMesh||!!o.userData.dynamic!==dynamic)return;if(o.isInstancedMesh){let col=new THREE.Color();for(let i=0;i<o.count;i++){o.getMatrixAt(i,temp);const wm=new THREE.Matrix4().multiplyMatrices(o.matrixWorld,temp);o.getColorAt(i,col);pushMesh(o,wm,col)}}else pushMesh(o,o.matrixWorld)});
   const draw=(c,list)=>{list.sort((a,b)=>a[8]-b[8]||b[0]-a[0]);for(let f of list){c.beginPath();c.moveTo(f[1],f[2]);c.lineTo(f[3],f[4]);c.lineTo(f[5],f[6]);c.closePath();c.fillStyle=f[7];c.fill();c.strokeStyle=f[7];c.lineWidth=.55;c.stroke()}};
   if(scene.userData.room){if(needStatic){collect(false);this.roomFaces=faces;this.staticKey=sig}faces=[];collect(true);let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#9fd3d7');sky.addColorStop(1,'#a6d7ad');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);draw(ctx,(this.roomFaces||[]).concat(faces));return}
   if(needStatic){const sky=this.backctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#b1ebf4');sky.addColorStop(1,'#d1efc2');this.backctx.fillStyle=sky;this.backctx.fillRect(0,0,w,h);collect(false);draw(this.backctx,faces);this.staticKey=sig;}
   ctx.drawImage(this.back,0,0);faces=[];collect(true);draw(ctx,faces);
 }
}
