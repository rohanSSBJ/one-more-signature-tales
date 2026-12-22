// Two-shot conversations in the actual 3D campus, without moving the player or
// changing their normal camera. The CPU renderer gets a fixed composition;
// WebGL eases from exploration into the close shot.
import * as THREE from './vendor/three/three.module.js';
import {animateAvatarExpression,resetAvatarExpression} from './avatar-expression.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const yawFor=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const Y=V(0,1,0);

function actorRig(actor){
 if(!actor?.userData?.body||!actor.userData.arms?.length||!actor.userData.legs?.length)return null;
 return {root:actor,body:actor.userData.body,head:actor.userData.head||actor.getObjectByName('HeadRig'),arms:actor.userData.arms,legs:actor.userData.legs};
}
function snapshot(rig){
 return [rig.root,rig.body,rig.head,...rig.arms,...rig.legs].filter(Boolean).map(o=>({o,position:o===rig.root?null:o.position.clone(),rotation:o.rotation.clone()}));
}
function restore(nodes){for(const {o,position,rotation} of nodes){if(position)o.position.copy(position);o.rotation.copy(rotation)}}
function activePair(world,k){
 if(world.roomScene&&world.roomKey===k)return {scene:world.roomScene,baseCamera:world.roomCamera,player:world.roomPlayer,npc:world.roomNPC,inside:true};
 const npc=world.encounterActors?.[k]||world.objects?.[k];
 if(npc?.userData?.body)return {scene:world.scene,baseCamera:world.camera,player:world.player,npc,inside:false};
 return null
}
function viewport(world){
 const w=Math.max(1,world.el?.clientWidth||960),h=Math.max(1,world.el?.clientHeight||540);
 return {w,h,aspect:w/h}
}

// Keep the silhouettes separated in screen space while avoiding a building in
// the foreground. Room scenes favor the same cutaway opening as their original
// camera. Outdoors, the actual navigation boundaries score camera sightlines.
function pickSide(world,mid,axis,baseCamera,inside){
 const pref=baseCamera.position.clone().sub(mid);pref.y=0;if(pref.lengthSq()<.001)pref.set(1,0,1);pref.normalize();
 // The original room mesh has its two walls along Blender -X/-Y
 // (Three -X/+Z). The camera must stay on the open +X/-Z side.
 // Prefer the decorated back wall and preserve horizontal actor separation.
 if(inside){
  let best=null;
  for(const candidate of [[.07,-1],[.18,-1],[.36,-1],[.62,-1],[1,-.72],[1,-.36],[1,-.12]]){
   const d=V(candidate[0],0,candidate[1]).normalize();
   const separation=Math.sqrt(Math.max(0,1-axis.dot(d)**2));
   const score=separation*6-d.z*1.1+d.dot(pref)*.12;
   if(!best||score>best.score)best={d,score,obstruction:0}
  }
  return best
 }
 const perp=V(axis.z,0,-axis.x).normalize();let best=null;
 for(const sign of [1,-1])for(const offset of [0,.23,-.23,.42,-.42]){
  const d=perp.clone().multiplyScalar(sign).applyAxisAngle(Y,offset);
  let obstruction=0;
  if(typeof world.blocked==='function'){
   for(let i=1;i<=6;i++){let p=mid.clone().addScaledVector(d,i*.68);if(world.blocked(p.x,p.z))obstruction+=i<3?3:1}
  }
  // Favor a slightly oblique three-quarter two-shot rather than perfectly
  // axial alignment, while staying on the clear side of the campus.
  const score=d.dot(pref)*2.3-obstruction-Math.abs(Math.abs(offset)-.23)*1.1;
  if(!best||score>best.score)best={d,score,obstruction}
 }
 return best;
}

function cameraComposition(world,enc){
 const p=enc.player.root.getWorldPosition(V()),n=enc.npc.root.getWorldPosition(V()),mid=p.clone().lerp(n,.5);
 const axis=n.clone().sub(p);axis.y=0;
 const distance=Math.max(.72,axis.length());if(axis.lengthSq()<.003)axis.set(0,0,1);axis.normalize();
 const {d,obstruction}=pickSide(world,mid,axis,enc.baseCamera,enc.inside);
 const {aspect}=viewport(world);
 // Lower aim point keeps faces and shoulders above the bottom conversation
 // sheet on both landscape and mobile portrait viewports.
 const target=mid.clone();target.y=mid.y+(enc.inside?.64:.52);
 const horizontal=enc.inside?5.9:(obstruction>=5?3.7:5.5),vertical=enc.inside?2.75:(obstruction>=5?3.7:2.75);
 const position=target.clone().addScaledVector(d,horizontal).add(V(0,vertical,0));
 const pScale=enc.player.root.getWorldScale(V()),nScale=enc.npc.root.getWorldScale(V());
 const actorHeight=Math.max(pScale.y,nScale.y)*1.77;
 const actorWidth=Math.max(pScale.x,nScale.x)*.72;
 const halfHeight=Math.max(actorHeight*1.05,1.95,(distance+actorWidth+.38)/Math.max(.42,aspect*1.75));
 const camera=new THREE.OrthographicCamera(-halfHeight*aspect,halfHeight*aspect,halfHeight,-halfHeight,.1,90);
 camera.position.copy(position);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 return {camera,mid,p,n,d,halfHeight,aspect,target,position}
}

function applyProjection(camera,frame){
 camera.left=frame.left;camera.right=frame.right;camera.top=frame.top;camera.bottom=frame.bottom;
 camera.updateProjectionMatrix();
}
function copyFrame(camera){
 return {position:camera.position.clone(),quaternion:camera.quaternion.clone(),left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom};
}
function snapFrame(camera,frame){
 camera.position.copy(frame.position);camera.quaternion.copy(frame.quaternion);applyProjection(camera,frame);camera.updateMatrixWorld(true)
}

function hideWorldHints(world,enc){
 if(enc.inside)return;
 for(const [o] of enc.hints){if(o)o.visible=false}
}

function crowdSnapshot(world,enc){
 if(enc.inside)return [];
 const actors=new Set([...(world.npcs||[]),...Object.values(world.objects||{}),...Object.values(world.encounterActors||{})]);
 for(const v of world.campusVignettes||[])v.group?.traverse(o=>{if(o.userData?.body)actors.add(o)});
 actors.delete(enc.player.root);actors.delete(enc.npc.root);
 return [...actors].filter(o=>o?.userData?.body).map(o=>[o,o.visible]);
}
function hideCrowd(enc){for(const [o] of enc.crowd||[])o.visible=false}
function createFolder(enc){
 // A tangible claim folder/receipt rather than an abstract menu interaction.
 // It is independent of the hand deformation mesh and follows the wrist.
 const folder=new THREE.Group();folder.name='Player paperwork folder';
 const make=(name,size,col,x,y,z)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({color:col,roughness:.9}));
  m.name=name;m.position.set(x,y,z);m.userData.dynamic=true;if(enc.inside)m.userData.layer=2;
  m.castShadow=false;m.receiveShadow=true;folder.add(m)
 };
 make('Manila folder',[.29,.34,.024],0xe7b65b,0,0,0);
 make('Folder tab',[.10,.045,.026],0xe7b65b,-.08,.18,0);
 make('White claim form',[.247,.30,.01],0xfff9e9,0,.022,.019);
 make('Form heading',[.17,.018,.003],0x315669,0,.114,.027);
 for(let i=0;i<3;i++)make('Form text',[.15-i*.014,.009,.003],0x73808a,0,.060-i*.055,.027);
 enc.scene.add(folder);enc.folder=folder;
}
function positionFolder(enc,t){
 const folder=enc.folder;if(!folder)return;
 const root=enc.player.root,arm=enc.player.arms[0];
 root.updateWorldMatrix(true,true);
 // A conservative wrist coordinate inside the left forearm, with the folder
 // extending above/in front of the grip; no changes to actor root positions.
 const hand=arm.localToWorld(V(-.014,-.362,.06));
 const q=root.getWorldQuaternion(new THREE.Quaternion());
 folder.position.copy(hand).add(V(.035,.085,.042).applyQuaternion(q));
 folder.quaternion.copy(q);folder.rotateX(-.12);folder.rotateZ(-.12);
 folder.updateMatrixWorld(true)
}

// text is optional: longer lines animate longer, then settle into breathing and
// attentive eye/head movement. A player's reply can hand off to the NPC.
export function setEncounterSpeaker(world,speaker='npc',text=''){
 const enc=world.cinematicEncounter;if(!enc)return false;
 if(speaker!=='player'&&speaker!=='npc')return false;
 const duration=clamp(1.05+String(text||'').length*.026,1.4,5.1)*1000;
 if(speaker==='npc'&&enc.speaker==='player'&&enc.speechStart===null){
  enc.pending={speaker,duration};enc.duration=650;return true
 }
 enc.pending=null;enc.speaker=speaker;enc.speechStart=null;enc.duration=duration;enc.emotion=/sorry|not available|wrong|rejected|deadline|mistake|unfortunately|missing|not sure|need/i.test(text)?'concerned':/thanks|exactly|approved|accepted|yes|laugh|bro|legend/i.test(text)?'happy':'neutral';
 return true
}

export function beginEncounter(world,k,text=''){
 if(world.cinematicEncounter?.key===k&&world.cinematicEncounter.scene===(world.roomScene||world.scene)){
  // Ask-another-question within the same visit doesn't recreate the camera.
  setEncounterSpeaker(world,'npc',text);return true
 }
 if(world.cinematicEncounter)endEncounter(world);
 if(!world.ready)return false;
 const pair=activePair(world,k);
 if(!pair||!pair.scene||!pair.baseCamera)return false;
 const player=actorRig(pair.player),npc=actorRig(pair.npc);if(!player||!npc||player.root===npc.root)return false;
 pair.scene.updateMatrixWorld(true);pair.baseCamera.updateMatrixWorld(true);
 const original=copyFrame(pair.baseCamera);
 const enc={...pair,key:k,player,npc,original,camera:new THREE.OrthographicCamera(original.left,original.right,original.top,original.bottom,.1,90),startT:null,speaker:'npc',speechStart:null,duration:2000,pending:null,
  originalTransforms:[...snapshot(player),...snapshot(npc)],
  hints:[world.ring,world.leadBeacon,world.leadRing,world.destination,world.pathDots].filter(Boolean).map(o=>[o,o.visible]),
  lights:[]};
 enc.goal=cameraComposition(world,enc);enc.goalFrame=copyFrame(enc.goal.camera);
 snapFrame(enc.camera,world.software?enc.goalFrame:original);
 world.cinematicEncounter=enc;
 world.el?.classList.add('encounter');hideWorldHints(world,enc);
 enc.crowd=crowdSnapshot(world,enc);hideCrowd(enc);
 createFolder(enc);positionFolder(enc,0);
 if(!world.software){
  // Soft key light for the expressive eyes; no shadow casting or heavy
  // post-processing. It disappears with the conversation.
  const light=new THREE.DirectionalLight(0xffe8cf,.58);
  light.position.copy(enc.goal.position).add(V(0,1.8,0));light.target.position.copy(enc.goal.mid);
  enc.scene.add(light,light.target);enc.lights.push(light,light.target)
 }
 setEncounterSpeaker(world,'npc',text);world.renderer.invalidate?.();
 return true
}

function poseTalk(enc,who,t,dt,talking){
 const rig=enc[who],other=enc[who==='player'?'npc':'player'];
 const p=rig.root.getWorldPosition(V()),n=other.root.getWorldPosition(V());
 let towards=yawFor(p,n);
 if(p.distanceToSquared(n)<.02)towards=who==='player'?Math.PI:0;
 const lens=yawFor(p,enc.goal.position);
 const relative=angleDiff(lens,towards);
 // Orient the *stance* toward the conversation partner, not toward the lens.
 // A readable stage-style three-quarter head turn is used only when the
 // camera would otherwise see the back of the face. When the partner is
 // already in the visible hemisphere, the character looks directly at them.
 const target=lens+clamp(relative,-1.27,1.27);
 rig.root.rotation.y+=angleDiff(rig.root.rotation.y,target)*(1-Math.exp(-dt*10));
 const phase=t*.001+(who==='player'?.6:0);
 const voice=talking?1:0,staff=enc.inside&&who==='npc';
 const f=Math.sin(phase*6.9),f2=Math.cos(phase*5.4);
 let weight=Math.sin(phase*.82+(who==='player'?.4:1.7));
 // Modest weight transfer and a desk-side lean. Torso tilt is about eight
 // degrees at most; the legs counter it, keeping shoes upright on the floor.
 const forward=staff?.085+.035*voice+.014*Math.sin(phase*2):.035+.025*voice+.012*Math.sin(phase*2.1);
 const roll=.032*weight+.015*voice*f2;
 rig.body.rotation.x=forward;rig.body.rotation.z=roll;
 rig.body.rotation.y=.018*Math.sin(phase*1.7);
 rig.body.position.y=.012+.006*Math.sin(phase*2.2)+Math.abs(roll)*.12+forward*.035+voice*.004*Math.abs(f);
 let headYaw=rig.root.rotation.y+rig.body.rotation.y;
 if(rig.head){
  const readableLimit=.89+(talking?0:.025);
  const headTarget=lens+clamp(relative,-readableLimit,readableLimit);
  rig.head.rotation.y=clamp(angleDiff(headYaw,headTarget),-.48,.48)+.017*Math.sin(phase*1.9);
  headYaw+=rig.head.rotation.y;
  let eyeHeight=(other.head?other.head.getWorldPosition(V()).y:n.y+1.3)-(rig.head.getWorldPosition(V()).y);
  const gazePitch=clamp(-Math.atan2(eyeHeight,Math.max(.6,p.distanceTo(n))),-.11,.11);
  // Quiet listening nods, brief glances at the documents on the counter.
  const listenNod=talking?.019*Math.sin(phase*5.7):.034*Math.max(0,Math.sin(phase*2.1))**2;
  const paperGlance=staff&&!talking?.045*Math.max(0,Math.cos(phase*.9))**4:0;
  rig.head.rotation.x=gazePitch+listenNod+paperGlance-forward*.50;
  rig.head.rotation.z=-roll*.42+.016*Math.sin(phase*1.55)
 }
 rig.arms.forEach((arm,i)=>{
  const armSign=i?1:-1,main=(who==='player'?i===1:i===0);
  // Staff's speaking hand rises above the counter instead of sweeping through
  // it. Listener elbows stay relaxed; the player can hold up the paperwork.
  let armX=staff?(main?-.31:-.11):-.065;
  armX+=voice*(main?(staff?-.48:-.38)-.13*f:(who==='player'?-.23:-.11)-.055*f2);
  arm.rotation.x=armX+.022*f;
  arm.rotation.z=armSign*(.07+.025*f2+voice*(main?.16+.055*f:.025));
  arm.rotation.y=voice*(main?armSign*.11:0)
 });
 for(let i=0;i<rig.legs.length;i++){
  const leg=rig.legs[i],sign=i?1:-1;
  // Stance rather than marching: compensate torso pitch/roll and permit only
  // a very small different knee angle. No root translation or floor clipping.
  leg.rotation.x=-forward+sign*.024*weight;
  leg.rotation.z=-roll+sign*.014;
  leg.rotation.y=sign*.06-.025*weight
 }
 animateAvatarExpression(rig.root,t,{speaking:talking,listener:!talking,gestures:true,mainHand:who==='player'?1:0,emotion:enc.emotion||'neutral'});
 // Direct the actual eye pupils toward the other person's position. The
 // avatar helper animates blinking and mouths; this overrides only gaze.
 if(rig.head){
  const eyeTurn=clamp(Math.sin(angleDiff(headYaw,towards))*.015,-.015,.015);
  const glanceDown=staff&&!talking?-.006*Math.max(0,Math.cos(phase*.9))**3:0;
  rig.head.traverse(o=>{if(o.name==='Subtle gaze'){o.position.x=eyeTurn+.002*Math.sin(phase*1.2);o.position.y=glanceDown}})
 }
}

export function renderEncounter(world,t,dt=.016){
 const enc=world.cinematicEncounter;if(!enc)return false;
 if((enc.inside&&world.roomScene!==enc.scene)||(!enc.inside&&world.roomScene)){
  endEncounter(world);return false
 }
 if(enc.startT===null)enc.startT=t;
 if(enc.speechStart===null)enc.speechStart=t;
 if(enc.pending&&t-enc.speechStart>=enc.duration){
  enc.speaker=enc.pending.speaker;enc.duration=enc.pending.duration;enc.pending=null;enc.speechStart=t
 }
 const speaking=t-enc.speechStart<enc.duration;
 const {aspect}=viewport(world);
 if(Math.abs(aspect-enc.goal.aspect)>.005){
  enc.goal=cameraComposition(world,enc);enc.goalFrame=copyFrame(enc.goal.camera);
  world.renderer.invalidate?.()
 }
 hideWorldHints(world,enc);hideCrowd(enc);
 poseTalk(enc,'player',t,dt,speaking&&enc.speaker==='player');
 poseTalk(enc,'npc',t,dt,speaking&&enc.speaker==='npc');
 positionFolder(enc,t);
 const a=world.software?1:ease((t-enc.startT)/470);
 const c=enc.camera,s=enc.original,g=enc.goalFrame;
 if(a===1){snapFrame(c,g)}
 else{
  c.position.copy(s.position).lerp(g.position,a);c.quaternion.copy(s.quaternion).slerp(g.quaternion,a);
  applyProjection(c,{left:THREE.MathUtils.lerp(s.left,g.left,a),right:THREE.MathUtils.lerp(s.right,g.right,a),top:THREE.MathUtils.lerp(s.top,g.top,a),bottom:THREE.MathUtils.lerp(s.bottom,g.bottom,a)});
  c.updateMatrixWorld(true)
 }
 world.renderer.render(enc.scene,c);
 return true
}

export function endEncounter(world){
 const enc=world.cinematicEncounter;
 if(!enc){world.el?.classList.remove('encounter');return false}
 world.cinematicEncounter=null;resetAvatarExpression(enc.player.root);resetAvatarExpression(enc.npc.root);restore(enc.originalTransforms);
 for(const [o,visible] of enc.hints)o.visible=visible;
 for(const [o,visible] of enc.crowd||[])o.visible=visible;
 if(enc.folder){enc.scene.remove(enc.folder);enc.folder.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}
 for(const light of enc.lights)enc.scene.remove(light);
 world.el?.classList.remove('encounter');world.renderer.invalidate?.();
 return true
}
