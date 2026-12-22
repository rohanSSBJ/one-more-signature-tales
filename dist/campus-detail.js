/** V13 campus character: planted roof gardens, zoned lawns, an academic nook
 * and roadside amenities. Original static geometry; no navigation/collider edits. */
import * as THREE from 'three';
const TAU=2*Math.PI;
const P={ivory:0xe9e5cf,stone:0xc4cbbb,slate:0x91a6a0,terracotta:0xb17b58,wood:0xaa724a,soil:0x6f5e43,leaf:0x4f944c,leaf2:0x77ab56,leaf3:0x9abe62,leaf4:0x356f44,pink:0xd88cae,pink2:0xf0b4c3,white:0xf8f0dd,blue:0x367b89,teal:0x3d8178,navy:0x36546c,dark:0x4b5c64,metal:0x93a6a8,orange:0xd79849,mustard:0xe4c460,green:0x679959};
const R=i=>{let n=Math.sin(i*87.23+38.18)*43758.5453;return n-Math.floor(n)};
export function addCampusDetail(world){
 const root=new THREE.Group();root.name='Campus character and building-specific roof details';world.scene.add(root);
 const cpu=world.software,B=new THREE.BoxGeometry(1,1,1),C=new THREE.CylinderGeometry(1,1,1,cpu?8:14),I=new THREE.IcosahedronGeometry(1,cpu?0:1),Q=new THREE.IcosahedronGeometry(1,0);
 const batches=new Map(),dummy=new THREE.Object3D(),col=new THREE.Color();
 function shape(g,c,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0,layer=3){let k=g.uuid+'_'+layer,e=batches.get(k);if(!e)batches.set(k,e={g,layer,items:[]});e.items.push([c,x,y,z,sx,sy,sz,ry,rx,rz])}
 const box=(c,x,y,z,a,b,d,ry=0,rx=0,rz=0,layer=3)=>shape(B,c,x,y,z,a,b,d,ry,rx,rz,layer);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>shape(C,c,x,y,z,r,h,r,0,rx,rz);
 const leaf=(c,x,y,z,a,b,d,ry=0)=>shape(I,c,x,y,z,a,b,d,ry);
 const pathsX=[-13.4,-3.35,3.35],pathsZ=[-3.35,0,10.05];
 const occupied=(x,z,w,d)=>[...Object.values(world.approaches||{}),...(world.campusVignettes||[]).map(e=>e.group?.position).filter(Boolean)].some(v=>Math.abs(v.x-x)<w/2+.85&&Math.abs(v.z-z)<d/2+.85);
 const clear=(x,z,w,d)=>!occupied(x,z,w,d)&&[-.5,0,.5].every(a=>[-.5,0,.5].every(b=>!world.blocked(x+a*w,z+b*d)));
 const lawnClear=(x,z,w,d)=>clear(x,z,w,d)&&pathsX.every(a=>Math.abs(a-x)>w/2+.84)&&pathsZ.every(a=>Math.abs(a-z)>d/2+.84);
 const gardens=[];
 function oval(c,x,z,w,d,height=.132){
   const g=new THREE.CircleGeometry(1,cpu?18:32),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,roughness:1}));
   m.rotation.x=-Math.PI/2;m.position.set(x,height,z);m.scale.set(w/2,d/2,1);m.userData.layer=2;m.receiveShadow=true;root.add(m);return m;
 }
 function flower(x,z,i,s=1,base=.09){let h=.11+R(i+3)*.11;const c=[P.pink,P.pink2,P.mustard,P.white][i%4];
   cyl(P.leaf,x,base+h*s*.5,z,.014*s,h*s);shape(Q,c,x,base+h*s,z,.073*s,.058*s,.074*s);
 }
 function plant(x,z,i,s=.35,base=.12){
   leaf([P.leaf2,P.leaf,P.leaf3,P.leaf4][i%4],x,base+s*.75,z,s,s*.81,s*.83,i*.37);
   if(!cpu)leaf(P.leaf2,x+s*.35,base+s*.68,z-s*.16,s*.58,s*.64,s*.55,i*.7)
 }
 function island(x,z,w,d,i){
   if(!lawnClear(x,z,w,d))return false;
   oval(0x77a95d,x,z,w,d,.100);oval(0x99bd73,x,z,w*.87,d*.86,.106);oval(0x91b96d,x,z,w*.73,d*.75,.110);
   // Beds keep the center walkable and cluster low planting around just one end.
   let a=i*.81;for(let j=0;j<(cpu?7:11);j++){let th=a+j*.38,r=.35+R(i*j+8)*.06,px=x+Math.cos(th)*w*r,pz=z+Math.sin(th)*d*r;if(clear(px,pz,.14,.14)){
     if(j%3===0)plant(px,pz,i*9+j,.20+.09*R(j+i));else flower(px,pz,i*17+j,1.0)
   }}
   gardens.push({x,z,w,d});return true;
 }
 // The open lawns have intentionally irregular garden pockets instead of a
 // monotonous checkerboard. These are ground details, not blocked squares.
 [[-16.0,-9.0,2.8,3.4],[-15.7,-3.0,2.3,1.6],[-10.4,-4.8,2.3,1.6],[-10.4,6.5,3.2,3.5],[-9.4,12.7,2.3,2.8],[-6.3,-13.4,2.6,4.4],[-6.4,-5.8,2.1,2.5],[-6.2,3.6,2.3,2.6],[-.2,-5.6,3.5,2.2],[.1,5.4,3.5,3.4],[5.9,-9.1,2.9,3.5],[10.3,-10.3,2.8,2.7],[14.9,-5.8,2.2,2.6],[13.4,5.4,3.5,2.2],[13.4,14.3,2.4,3.5],[.5,16.8,2.4,2.3]].forEach((a,i)=>island(...a,i));
 // Flowering trees are recoloured individual existing canopies, so trunks and
 // walkability remain exactly where they were. Give the campus seasonal variety.
 const blossomSites=[[-16.415,-12.73],[-8.71,-15.41],[-15.41,-5.695],[15.4,-8.04],[-9.045,16.08],[-.335,16.415]];
 let blossomTrees=0;
 for(let [x,z] of blossomSites){
   const candidates=world.scene.children.filter(o=>o!==root&&Math.abs(o.position.x-x)<.55&&Math.abs(o.position.z-z)<.55);
   const tree=candidates.find(o=>o.children.length&&o.scale.x>1.7&&o.scale.x<2.6);if(!tree)continue;
   let changed=0;tree.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.material.color)return;const hsl={};o.material.color.getHSL(hsl);
     if(hsl.h>.16&&hsl.h<.42&&hsl.s>.15){o.material=o.material.clone();o.material.color.setHSL(.90+R(changed+blossomTrees)*.055,.40+R(changed+5)*.17,.58+R(changed+2)*.10);changed++}
   });
   if(changed)blossomTrees++;
 }
 // Rounded study pavilion: a small open-sided reading corner with actual
 // timber slats, shaded bench and vines. It sits off the paths.
 const nookCandidates=[[-7.0,-12.7],[-7.2,13.6],[5.5,-6.8],[-11.0,5.9],[-16.1,6.2]];
 let nook=null;
 for(let [x,z] of nookCandidates){if(lawnClear(x,z,2.35,2.2)){nook={x,z};break}}
 if(nook){let {x,z}=nook;oval(P.stone,x,z,3.1,2.65,.143);oval(P.ivory,x,z,2.87,2.4,.151);
   for(let X of [-.97,.97])for(let Z of [-.84,.84]){
     box(P.terracotta,x+X,.215,z+Z,.31,.22,.31);box(P.wood,x+X,.95,z+Z,.11,1.42,.11)
   }
   for(let X of [-1.05,1.05])box(P.wood,x+X,1.71,z,.16,.12,2.07);
   for(let j=0;j<7;j++)box(j%2?P.terracotta:P.wood,x-1.01+j*.337,1.80,z,.13,.09,2.14);
   // Back bench and low planter are visible through the opening.
   for(let X of [-.71,.71])box(P.stone,x+X,.32,z-.55,.16,.45,.37);
   for(let j=0;j<4;j++)box(P.wood,x,.57,z-.77+j*.10,1.65,.075,.08);
   for(let j=0;j<2;j++)box(P.wood,x,.73+j*.13,z-.82,1.65,.09,.06);
   for(let i=0;i<8;i++){let th=i*TAU/8;leaf(i%2?P.leaf:P.leaf2,x-.95+.18*Math.sin(th),1.50+R(i)*.37,z-.80+.22*Math.cos(th),.28,.20,.26,th)}
   for(let i=0;i<5;i++)flower(x-.9+R(i+7)*.3,z-.86+R(i+13)*.3,i,1.4,1.65);
 }
 // A roadside shelter by the entrance, beyond the outer play fence. The
 // scooter stop is pure scenery; no new collision is imposed on the player.
 const bx=-18.72,bz=5.8;
 box(P.stone,bx,-.34,bz,1.20,.15,2.75);
 for(let z of [-1.02,1.02]){box(P.dark,bx-.35,.35,bz+z,.10,1.28,.10);box(P.dark,bx+.39,.35,bz+z,.10,1.28,.10)}
 box(P.blue,bx,.98,bz,1.34,.15,2.60);
 box(P.ivory,bx+.67,.91,bz,.095,.23,2.56);
 box(P.teal,bx-.50,.47,bz,.055,.58,2.19);
 box(P.wood,bx-.30,.09,bz,.41,.09,1.84);
 for(let z of [-.68,.68])box(P.dark,bx-.30,-.11,bz+z,.12,.4,.12);
 for(let i=0;i<3;i++)box([P.white,P.mustard,P.orange][i],bx-.463,.52,bz-.63+i*.62,.025,.32,.45);
 // Roof accessories are deliberately different for each real service building.
 // Local dimensions match the existing authored Blender bases/parapets.
 function onRoof(k,lx,ly,lz){const o=world.objects[k];if(!o)return null;return {x:o.position.x+lx*o.scale.x,y:o.position.y+ly*o.scale.y,z:o.position.z+lz*o.scale.z,s:o.scale.x}}
 function rb(k,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){const p=onRoof(k,x,y,z);if(p)box(c,p.x,p.y,p.z,w*p.s,h*p.s,d*p.s,ry,rx,rz)}
 function rc(k,c,x,y,z,r,h){const p=onRoof(k,x,y,z);if(p)cyl(c,p.x,p.y,p.z,r*p.s,h*p.s)}
 function rp(k,c,x,y,z,a,b,d){const p=onRoof(k,x,y,z);if(p)leaf(c,p.x,p.y,p.z,a*p.s,b*p.s,d*p.s)}
 // Library roof garden and a small solar reader's terrace behind its book emblem.
 let y=1.945;
 for(let side of [-1,1]){
   rb('library',P.terracotta,side*.86,y+.07,-.26,.42,.14,.43);
   rb('library',P.soil,side*.86,y+.145,-.26,.36,.025,.36);
   for(let j=0;j<3;j++)rp('library',[P.leaf,P.leaf2,P.leaf3][j],side*.86-.10+j*.10,y+.23,-.26,.13,.15,.13);
 }
 for(let j=0;j<5;j++)rb('library',P.wood,-.35+j*.17,y+.025,-.48,.15,.045,.43);
 for(let X of [-.42,.42])rb('library',P.wood,X,y+.19,-.54,.045,.33,.045);
 rb('library',P.navy,0,y+.37,-.54,.92,.045,.30,0,.13);
 for(let i=0;i<3;i++)rb('library',P.metal,-.30+i*.3,y+.39,-.54,.018,.02,.29,0,.13);
 // Hostel has real service roof: tanks, rail, clothes drying and a terracotta
 // trellis. The roof now reads as a residence, not a duplicate office.
 y=2.735;for(let k=0;k<2;k++){let x=.54+k*.25;
   rc('hostel',P.dark,x,y+.135,-.35,.12,.27);rc('hostel',P.metal,x,y+.285,-.35,.122,.034);rc('hostel',P.dark,x,y+.317,-.35,.044,.022)
 }
 for(let X of [-.68,.68])rb('hostel',P.metal,X,y+.23,-.56,.033,.46,.033);
 rb('hostel',P.ivory,0,y+.445,-.56,1.4,.015,.015);
 for(let j=0;j<5;j++)rb('hostel',[P.teal,P.white,P.orange,P.pink,P.navy][j],-.5+j*.24,y+.335,-.56,.18,.20,.025,0,0,(j%2?.06:-.05));
 // Xerox and canteen roofs have recognizable small mechanical services.
 y=1.155;
 for(let k of ['copy','canteen']){
   rb(k,P.metal,.43,y+.09,-.36,.28,.18,.31);rb(k,P.dark,.43,y+.19,-.36,.19,.035,.19);
   for(let j=0;j<3;j++)rb(k,P.ivory,.32+j*.105,y+.095,-.19,.024,.13,.02);
 }
 rc('canteen',P.dark,-.53,y+.18,-.36,.10,.36);rc('canteen',P.metal,-.53,y+.385,-.36,.15,.049);
 // Accounts roof: tiny translucent looking skylight and neatly planted edge.
 rb('accounts',P.ivory,.46,y+.05,-.22,.45,.10,.45);
 rb('accounts',P.blue,.46,y+.126,-.22,.36,.055,.34);
 for(let d of [-.12,.0,.12])rb('accounts',P.ivory,.46+d,y+.16,-.22,.023,.02,.34);
 // Academic facade ivy accents near side/rear window pillars. They remain
 // against the wall inside the model footprint rather than changing its base.
 for(let [k,lx,h,z] of [['faculty',1.0,1.64,-.70],['library',1.22,1.55,-.66],['hostel',1.14,2.10,-.69]]){
   for(let i=0;i<(cpu?7:12);i++){let xx=lx+(i%2)*.04,yy=.22+(i/(cpu?6:11))*h,zz=z+.13*Math.sin(i*1.45);
     rp(k,[P.leaf,P.leaf2,P.leaf4][i%3],xx,yy,zz,.09,.14,.12);
   }
 }
 // A coloured patch on a real lecture forecourt recasts it as a club meeting
 // zone; the motif is entirely painted on the footway.
 for(let [k,c] of [['lecture',P.blue],['union',P.teal],['registrar',P.navy]]){
   let a=world.approaches[k];if(!a)continue;oval(c,a.x,a.z,.67,.67,.156);oval(P.ivory,a.x,a.z,.46,.46,.160);oval(c,a.x,a.z,.31,.31,.164)
 }
 let instances=0;
 for(const entry of batches.values()){const m=new THREE.InstancedMesh(entry.g,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86}),entry.items.length);
   m.userData.layer=entry.layer;m.castShadow=entry.layer===3;m.receiveShadow=true;
   for(let i=0;i<entry.items.length;i++){const [c,x,y,z,sx,sy,sz,ry,rx,rz]=entry.items[i];dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,col.setHex(c))}
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();root.add(m);instances+=entry.items.length
 }
 world.campusDetail=root;world.campusDetailStats={gardens:gardens.length,blossomTrees,nook:!!nook,instances};return root
}
