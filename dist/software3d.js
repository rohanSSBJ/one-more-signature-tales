// A real depth-buffered, orthographic software rasterizer for devices without
// WebGL. Static geometry is cached; dynamic actors share the same depth buffer,
// so people walk behind trees and buildings instead of floating over them.
import * as THREE from './vendor/three/three.module.js';
const temp=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),vp=new THREE.Matrix4();
const staticSceneIds=new WeakMap();let nextId=1;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const pack=(r,g,b)=>((255<<24)|(Math.round(clamp(b,0,255))<<16)|(Math.round(clamp(g,0,255))<<8)|Math.round(clamp(r,0,255)))>>>0;
function channel(hex,s){return hex>>s&255}

// Rasterize one triangle into RGBA and Z buffers. Interpolating the exported
// mesh normals' light values produces shaded curved forms, not triangle outlines.
export function rasterTriangle(colors,depth,w,h,verts,a,b,c,hex,shade,opacity=1,bias=0){
 const ax=verts[a],ay=verts[a+1],az=verts[a+2]-bias;
 const bx=verts[b],by=verts[b+1],bz=verts[b+2]-bias;
 const cx=verts[c],cy=verts[c+1],cz=verts[c+2]-bias;
 const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
 if(Math.abs(area)<.025)return;
 const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
 const minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
 if(maxX<minX||maxY<minY)return;
 const inv=1/area,stepB=(cy-ay)*inv,stepC=-(by-ay)*inv;
 const rr=channel(hex,16),gg=channel(hex,8),bb=channel(hex,0);
 const sa=shade[a/3],sb=shade[b/3],sc=shade[c/3],dzB=bz-az,dzC=cz-az,dsB=sb-sa,dsC=sc-sa;
 for(let y=minY;y<=maxY;y++){
  let px=minX+.5,py=y+.5;
  let b0=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))*inv,c0=((bx-ax)*(py-ay)-(by-ay)*(px-ax))*inv;
  let idx=y*w+minX;
  for(let x=minX;x<=maxX;x++,idx++,b0+=stepB,c0+=stepC){
   if(b0<-.0001||c0<-.0001||b0+c0>1.0001)continue;
   const z=az+b0*dzB+c0*dzC;if(z>=depth[idx]||z< -1||z>1)continue;
   const f=sa+b0*dsB+c0*dsC;
   const r=Math.min(255,rr*f),g=Math.min(255,gg*f),blu=Math.min(255,bb*f);
   if(opacity>=.995){depth[idx]=z;colors[idx]=pack(r,g,blu)}
   else {let k=1-opacity,prev=colors[idx];colors[idx]=pack(r*opacity+(prev&255)*k,g*opacity+((prev>>>8)&255)*k,blu*opacity+((prev>>>16)&255)*k)}
  }
 }
}

export class SoftwareRenderer {
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});this.shadowMap={};this.ratio=1;this.w=1;this.h=1;this.last=0;this.staticKey='';this.marker='Depth-buffered CPU 3D';this.tint=1}
 setPixelRatio(r){this.ratio=Math.min(1,r||1)}
 setSize(w,h){this.w=w;this.h=h;this.domElement.width=w;this.domElement.height=h;this.img=this.ctx.createImageData(w,h);this.frame=new Uint32Array(this.img.data.buffer);this.depth=new Float32Array(w*h);this.staticColor=new Uint32Array(w*h);this.staticDepth=new Float32Array(w*h);this.invalidate()}
 invalidate(){this.staticKey=''}
 setAnimationLoop(fn){const run=()=>{fn(performance.now());setTimeout(run,16)};setTimeout(run,16)}
 sky(){const {w,h,staticColor}=this;for(let y=0;y<h;y++){const f=y/h,r=169+32*f,g=221+10*f,b=231-36*f;staticColor.fill(pack(r,g,b),y*w,(y+1)*w)}}
 render(scene,camera){
  const now=performance.now();if(now-this.last<53||!this.frame)return;this.last=now;
  const {w,h}=this;if(w<2||h<2)return;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const m=vp.elements;
  if(!staticSceneIds.has(scene))staticSceneIds.set(scene,nextId++);
  // Quantization avoids re-rasterizing during minute camera jitter. Panning
  // still updates immediately at normal movement distances.
  const sig=staticSceneIds.get(scene)+':'+Array.from(m).map(v=>Math.round(v*180)).join(',');
  const renderPass=(isDynamic,colors,zbuf)=>{
   const transparent=[];
   const pushMesh=(o,matrix,instanceColor)=>{
    const g=o.geometry,pa=g?.attributes?.position?.array;if(!pa)return;
    const ix=g.index?.array,n=pa.length/3,ns=g.attributes.normal?.array;
    const verts=new Float32Array(n*3),shade=new Float32Array(n);const e=matrix.elements;
    normalMatrix.getNormalMatrix(matrix);const nn=normalMatrix.elements;
    const material=Array.isArray(o.material)?o.material[0]:o.material;if(!material?.visible)return;
    const hex=(instanceColor||material.color)?.getHex(THREE.SRGBColorSpace)??0xffffff;
    let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
    for(let i=0;i<n;i++){
     let j=i*3,x=pa[j],y=pa[j+1],z=pa[j+2],ax=e[0]*x+e[4]*y+e[8]*z+e[12],ay=e[1]*x+e[5]*y+e[9]*z+e[13],az=e[2]*x+e[6]*y+e[10]*z+e[14];
     let sx=(m[0]*ax+m[4]*ay+m[8]*az+m[12]+1)*w*.5,sy=(1-(m[1]*ax+m[5]*ay+m[9]*az+m[13]))*h*.5;
     verts[j]=sx;verts[j+1]=sy;verts[j+2]=m[2]*ax+m[6]*ay+m[10]*az+m[14];
     minx=Math.min(minx,sx);maxx=Math.max(maxx,sx);miny=Math.min(miny,sy);maxy=Math.max(maxy,sy);
     if(material.isMeshBasicMaterial||!ns){shade[i]=1;continue}
     const nx=ns[j],ny=ns[j+1],nz=ns[j+2],u=nn[0]*nx+nn[3]*ny+nn[6]*nz,v=nn[1]*nx+nn[4]*ny+nn[7]*nz,q=nn[2]*nx+nn[5]*ny+nn[8]*nz;
     const l=Math.hypot(u,v,q)||1;
     const sunlight=Math.max(0,(-.46*u+.79*v+.40*q)/l),sky=Math.max(0,v/l);
     // Soft studio-like sun with bounced daylight, more color on shaded faces.
     shade[i]=.62+.25*sky+.26*sunlight;
    }
    if(maxx<0||minx>w||maxy<0||miny>h)return;
    const count=ix?ix.length:n,alpha=material.transparent?material.opacity:1,bias=(o.userData.layer??0)*.000008;
    for(let i=0;i<count-2;i+=3){
     const a=(ix?ix[i]:i)*3,b=(ix?ix[i+1]:i+1)*3,c=(ix?ix[i+2]:i+2)*3;
     const area=(verts[b]-verts[a])*(verts[c+1]-verts[a+1])-(verts[b+1]-verts[a+1])*(verts[c]-verts[a]);
     if(Math.abs(area)<.025||area>0&&material.side===THREE.FrontSide||area<0&&material.side===THREE.BackSide)continue;
     if(alpha<.995){transparent.push([verts,a,b,c,hex,shade,alpha,bias,(verts[a+2]+verts[b+2]+verts[c+2])/3]);continue}
     rasterTriangle(colors,zbuf,w,h,verts,a,b,c,hex,shade,1,bias);
    }
   };
   scene.traverseVisible(o=>{
    if(!o.isMesh||!!o.userData.dynamic!==isDynamic)return;
    if(o.isInstancedMesh){const col=new THREE.Color(),wm=new THREE.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,temp);wm.multiplyMatrices(o.matrixWorld,temp);o.getColorAt(i,col);pushMesh(o,wm,col)}}
    else pushMesh(o,o.matrixWorld);
   });
   transparent.sort((a,b)=>b[8]-a[8]);
   for(const f of transparent)rasterTriangle(colors,zbuf,w,h,f[0],f[1],f[2],f[3],f[4],f[5],f[6],f[7]);
  };
  if(this.staticKey!==sig){this.sky();this.staticDepth.fill(Infinity);renderPass(false,this.staticColor,this.staticDepth);this.staticKey=sig;}
  this.frame.set(this.staticColor);this.depth.set(this.staticDepth);renderPass(true,this.frame,this.depth);
  this.ctx.putImageData(this.img,0,0);
 }
}
