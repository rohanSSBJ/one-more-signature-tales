/** Add less toy-like facial proportions, live expressions and deformable elbows
 * to the existing original Blender avatar rigs. Both renderers consume the same
 * meshes. This pass never changes root positions, pathing or puzzle actions. */
import * as THREE from './vendor/three/three.module.js';
const shadowDisc=new THREE.CircleGeometry(1,24);
const shadowMats=[.10,.13,.19].map(opacity=>new THREE.MeshBasicMaterial({color:0x344a3c,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
const FACES=new WeakMap(), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const axes={x:0,y:.114,z:.217};
function kindOf(actor,kind){return kind||actor.userData?.avatarKind||actor.userData?.kind||'student'}
function nodeName(o){return o.name.replace(/_/g,' ')}
function nameStarts(o,prefix){return nodeName(o).startsWith(prefix)}
function localCenter(mesh){
 mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(mesh.matrix)
}
function cloneColor(material,defaultColor){const m=material?.clone?.()||new THREE.MeshStandardMaterial({color:defaultColor});m.roughness=.83;return m}
function findByPrefixes(head,prefixes){return head.children.filter(m=>m.isMesh&&prefixes.some(n=>nameStarts(m,n)))}
function reparent(head,g,children){head.updateWorldMatrix(true,true);g.updateWorldMatrix(true,true);for(let o of children)g.attach(o)}
function makeStrip(n,mat,name,layer){let geom=new THREE.BufferGeometry(),xyz=new Float32Array(n*6),idx=[];for(let i=0;i<n-1;i++){let j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3)}geom.setAttribute('position',new THREE.BufferAttribute(xyz,3));geom.setIndex(idx);let m=new THREE.Mesh(geom,mat);m.name=name;m.userData.dynamic=true;if(layer!==undefined)m.userData.layer=layer;m.castShadow=false;m.frustumCulled=false;m.renderOrder=4;return m}
function paintMouth(face,width,open,smile){
 const strips=[face.mouth,face.teeth],n=15;
 for(let k=0;k<2;k++){
  let obj=strips[k],p=obj.geometry.attributes.position;
  for(let i=0;i<n;i++){
   let q=-1+2*i/(n-1),q2=k?q*.82:q;
   let x=q2*width,center=-.050+smile*q2*q2,half=(.0025+open)*(1-q2*q2),z=.253-.016*q2*q2;
   let low=k?center+half-.008*(1-q*q):center-half,high=k?center+half-.001:center+half;
   p.setXYZ(i*2,x,low,z+(k?.0015:0));p.setXYZ(i*2+1,x,high,z+(k?.0015:0));
  }
  p.needsUpdate=true;obj.geometry.computeVertexNormals()
 }
 face.teeth.visible=open>.012
}
function expressionBase(kind){return ({faculty:{smile:.003,open:.0015},clerk:{smile:.001,open:.001},senior:{smile:.015,open:.003},friend:{smile:.016,open:.002},sport:{smile:.012,open:.003},student:{smile:.004,open:.0015}})[kind]||{smile:.008,open:.002}}
/** Prepare only one actor instance. No shared GLTF geometry or material is
 * mutated, and the procedure is idempotent. */
export function prepareAvatarExpression(actor,kind){
 if(FACES.has(actor))return FACES.get(actor);
 const head=actor?.userData?.head||actor?.getObjectByName?.('HeadRig');if(!head)return null;
 const whites=findByPrefixes(head,['Bright cartoon eye']);if(whites.length!==2)return null;
 kind=kindOf(actor,kind);actor.userData.avatarKind=kind;
 // Less bobble-head proportions: scale around the actual neck joint, preserving
 // eye/mouth articulation and the skin join. Adults have a slightly smaller head.
 const adult=['faculty','clerk'].includes(kind), headFactor=adult?.85:.88;
 head.scale.multiplyScalar(headFactor);head.position.y-=.017;
 // Three nested diffuse contact shadows ground even the CPU-rendered characters.
 // Keep attached to the root rather than the bobbing body so they do not float.
 const contact=new THREE.Group();contact.name='Avatar ground contact';
 for(let i=0;i<3;i++){const m=new THREE.Mesh(shadowDisc,shadowMats[i]);m.rotation.x=-Math.PI/2;m.position.set(0,.018+i*.0015,.025);m.scale.set(.38-i*.055,.28-i*.041,1);m.userData.dynamic=true;m.castShadow=false;m.receiveShadow=false;contact.add(m)}
 actor.add(contact);
 const skinMesh=head.children.find(m=>m.isMesh&&nameStarts(m,'Smooth sculpted face'));
 const skin=skinMesh?.material?.color?.clone()||new THREE.Color(0xd29c75);
 const allEyes=findByPrefixes(head,['Eyelid outline','Bright cartoon eye','Warm iris','Deep pupil','Bright catchlight','Secondary catchlight']);
 const eyeSide=new Map(allEyes.map(m=>[m,Math.sign(localCenter(m).x)]));
 const eyes=[],brows=[];
 for(const side of [-1,1]){
  let cx=side*.105,group=new THREE.Group();group.name=side===1?'Natural right eye':'Natural left eye';group.position.set(cx,axes.y,axes.z);head.add(group);
  let eyeMeshes=allEyes.filter(m=>eyeSide.get(m)===side);
  reparent(head,group,eyeMeshes);
  for(let m of eyeMeshes){
   m.castShadow=false;
   if(nameStarts(m,'Eyelid outline')){m.material=cloneColor(m.material,0x77533e);m.material.color.copy(skin).multiplyScalar(.57);}
   if(nameStarts(m,'Bright cartoon eye')){m.material=cloneColor(m.material,0xffffff);m.material.color.multiplyScalar(.89);}
   if(nameStarts(m,'Secondary catchlight'))m.visible=false;
   if(nameStarts(m,'Bright catchlight')){m.material=cloneColor(m.material,0xe7dbbe);m.material.color.multiplyScalar(.66)}
  }
  let gaze=new THREE.Group();gaze.name='Subtle gaze';group.add(gaze);
  let gazeMeshes=eyeMeshes.filter(m=>/^(Warm iris|Deep pupil|Bright catchlight|Secondary catchlight)/.test(nodeName(m)));group.updateWorldMatrix(true,true);for(let m of gazeMeshes)gaze.attach(m);
  // Flatten the large round eyeballs into eyes that sit in the face. Staff's
  // pupils are a little narrower than students' broad expressive eyes.
  let yScale=adult?.53:.60;
  eyes.push({group,gaze,base:{x:.78,y:yScale,z:.48}});
  group.scale.set(.78,yScale,.48);
  let brow=new THREE.Group();brow.name='Expressive brow';brow.position.set(cx,.21,.248);head.add(brow);
  let bmesh=head.children.filter(m=>m.isMesh&&nameStarts(m,'Friendly eyebrow')&&Math.sign(localCenter(m).x)===side);reparent(head,brow,bmesh);
  brow.scale.set(.9,.73,.72);brows.push({brow,y:.199,z:.248,side});brow.position.y=.199;
 }
 let oldMouth=head.children.filter(m=>m.isMesh&&(nameStarts(m,'Friendly smile shape')||nameStarts(m,'Smile highlight')));
 let oldLip=oldMouth.find(m=>nameStarts(m,'Friendly smile shape'));
 let lipMat=cloneColor(oldLip?.material,0x60302a);lipMat.side=THREE.DoubleSide;
 let toothMat=new THREE.MeshStandardMaterial({color:0xe9d8bf,roughness:.9,side:THREE.DoubleSide});
 let layer=skinMesh?.userData.layer;
 oldMouth.forEach(m=>m.visible=false);
 let mouth=makeStrip(15,lipMat,'Articulated mouth',layer),teeth=makeStrip(15,toothMat,'Brief teeth highlight',layer);head.add(mouth,teeth);
 // Pull the rounded nose into the face instead of letting it read as a glued
 // ball. Rescale around each component's own center.
 for(let m of head.children.filter(o=>o.isMesh&&/^(Sculpted nose bridge|Rounded nose tip)/.test(nodeName(o)))){
   let c=localCenter(m),g=new THREE.Group();head.add(g);g.position.copy(c);reparent(head,g,[m]);g.scale.set(.9,.93,.72);g.position.z-=.006;
 }
 const f={actor,kind,head,eyes,brows,mouth,teeth,phase:Number(actor.userData.phase)||0,base:expressionBase(kind),elbows:null,lastBend:[0,0]};
 FACES.set(actor,f);paintMouth(f,.071,f.base.open,f.base.smile);return f
}

function prepareElbows(f){
 if(f.elbows)return f.elbows;
 f.elbows=(f.actor.userData.arms||[]).map(arm=>{
  let parts=[];arm.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;
   // GLTF rig vertices are joint-local. Clone before deforming; the source
   // asset remains intact for all other characters.
   o.geometry=o.geometry.clone();let p=o.geometry.attributes.position,n=o.geometry.attributes.normal;
   parts.push({mesh:o,base:Float32Array.from(p.array),norm:n?Float32Array.from(n.array):null});
  });return parts
 });return f.elbows
}
// Bends lower sleeve, forearm and hand at an actual implied elbow while keeping
// the upper arm steady. This creates legible bent-arm talking gestures without
// requiring heavyweight skeletal skinning or replacing the Blender source.
function flexArm(f,i,bend){
 if(!f.elbows&&Math.abs(bend)<.035)return;
 if(Math.abs(f.lastBend[i]-bend)<.023)return;
 const parts=prepareElbows(f)[i];if(!parts)return;f.lastBend[i]=bend;const elbow=-.176;
 for(let {mesh,base,norm} of parts){
  let pos=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal;
  for(let j=0;j<pos.count;j++){
   let k=j*3,x=base[k],y=base[k+1],z=base[k+2],weight=clamp((elbow+.025-y)/.08,0,1);weight=weight*weight*(3-2*weight);
   let a=-bend*weight,co=Math.cos(a),si=Math.sin(a),dy=y-elbow;
   pos.setXYZ(j,x,elbow+dy*co-z*si,dy*si+z*co);
   if(n&&norm){let ny=norm[k+1],nz=norm[k+2];n.setXYZ(j,norm[k],ny*co-nz*si,ny*si+nz*co)}
  }
  pos.needsUpdate=true;if(n)n.needsUpdate=true;
 }
}
/** Drive an actor with a timestamp in milliseconds. Use only for nearby actors
 * and cinematic participants; idle blinks remain cheap. */
export function animateAvatarExpression(actor,t,opts={}){
 const f=prepareAvatarExpression(actor,opts.kind);if(!f)return false;
 const sec=t*.001+f.phase*.37,period=3.45+(f.phase%1)*1.16,cycle=((sec%period)+period)%period;
 let blink=cycle<.18?Math.sin(cycle/.18*Math.PI)**1.25:0;
 let speaking=!!opts.speaking,listener=!!opts.listener,concern=opts.emotion==='concerned'||opts.emotion==='thinking',warm=opts.emotion==='happy';
 for(let {group,gaze,base} of f.eyes){
   group.scale.set(base.x,base.y*(1-blink*.96)*(concern?.86:1),base.z);
   gaze.position.x=.008*Math.sin(sec*1.13)+(listener?.006:0);
   gaze.position.y=concern?-.004:.003*Math.sin(sec*.86);
 }
 for(let {brow,y,side} of f.brows){let tilt=concern?side*.16:warm?-side*.045:(speaking?.065*Math.sin(sec*3.9+side):0);
   brow.rotation.z=tilt;brow.position.y=y+(concern?.006:warm?.011:speaking?.007*Math.sin(sec*5.5+side):0)
 }
 // Mouth cadence includes rests, round vowels and tighter plosive shapes.
 let syllable=Math.max(0,Math.sin(sec*10.7)+.48*Math.sin(sec*16.2)-.10);
 let articulation=speaking?clamp(syllable,0,1):0;
 let width=.064+(warm?.013:0)+(speaking?.009*Math.sin(sec*5.5):0);
 let smile=f.base.smile+(warm?.014:0)-(concern?.012:0);
 let opening=f.base.open+articulation*(speaking?.025:0);
 paintMouth(f,width,opening,smile);
 if(opts.gestures){
   // Asymmetric bent elbows, with a small pause on every phrase.
   let main=opts.mainHand??(f.kind==='student'?1:0);
   let wave=.5+.5*Math.sin(sec*4.2+.4);
   for(let i=0;i<2;i++){let bend=speaking?(i===main?.58+.36*wave:.17+.07*wave):listener?(i===main?.17:.08):.03;flexArm(f,i,bend)}
 }else if(f.elbows){flexArm(f,0,0);flexArm(f,1,0)}
 return true
}
export function resetAvatarExpression(actor){
 const f=FACES.get(actor);if(!f)return false;
 for(let {group,gaze,base} of f.eyes){group.scale.set(base.x,base.y,base.z);gaze.position.set(0,0,0)}
 for(let {brow,y} of f.brows){brow.position.y=y;brow.rotation.z=0}
 paintMouth(f,.067,f.base.open,f.base.smile);if(f.elbows){flexArm(f,0,0);flexArm(f,1,0)}
 return true
}
