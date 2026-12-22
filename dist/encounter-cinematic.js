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
 const perp=V(axis.z,0,-axis.x).normalize();let best=null;
 for(const sign of [1,-1])for(const offset of [0,.23,-.23,.42,-.42]){
  const d=perp.clone().multiplyScalar(sign).applyAxisAngle(Y,offset);
  let obstruction=0;
  if(!inside&&typeof world.blocked==='function'){
   for(let i=1;i<=6;i++){let p=mid.clone().addScaledVector(d,i*.68);if(world.blocked(p.x,p.z))obstruction+=i<3?3:1}
  }
  const score=d.dot(pref)*(inside?7:2.3)-obstruction-Math.abs(offset)*1.5;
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
 const target=mid.clone();target.y=mid.y+.42;
 const horizontal=obstruction>=5?3.7:5.5,vertical=obstruction>=5?4.8:(enc.inside?4.0:3.45);
 const position=target.clone().addScaledVector(d,horizontal).add(V(0,vertical,0));
 const pScale=enc.player.root.getWorldScale(V()),nScale=enc.npc.root.getWorldScale(V());
 const actorHeight=Math.max(pScale.y,nScale.y)*1.77;
 const actorWidth=Math.max(pScale.x,nScale.x)*.72;
 const halfHeight=Math.max(actorHeight*1.14,2.15,(distance+actorWidth+.38)/Math.max(.42,aspect*1.75));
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
 // Cheat the two profiles just enough toward the shot to read their faces.
 const target=towards+angleDiff(towards,lens)*.31;
 rig.root.rotation.y+=angleDiff(rig.root.rotation.y,target)*(1-Math.exp(-dt*11));
 const phase=t*.001+(who==='player'?.6:0);
 const talk=talking?1:0;
 const f=Math.sin(phase*6.9),f2=Math.cos(phase*5.4);
 rig.body.position.y=.009*Math.sin(phase*2.2)+talk*.014*Math.abs(f);
 rig.body.rotation.x=.015*Math.sin(phase*2.1)+talk*.018*f2;
 rig.body.rotation.z=.012*Math.sin(phase*1.5)+talk*.013*f2;
 rig.body.rotation.y=.025*Math.sin(phase*1.7);
 if(rig.head){
  rig.head.rotation.y=clamp(angleDiff(rig.root.rotation.y,towards)*.34,-.28,.28)+.035*Math.sin(phase*2.0);
  rig.head.rotation.x=(talk?-.025:.035)+.035*Math.sin(phase*(talk?5.7:2.3));
  rig.head.rotation.z=.026*Math.sin(phase*1.8)
 }
 rig.arms.forEach((arm,i)=>{
  // One hand accompanies speech, the other remains relaxed. No arm flailing.
  const armSign=i?1:-1,main=(who==='player'?i===1:i===0);
  arm.rotation.x=-.06+.03*f+talk*(main?-.47-.22*f:-.13-.09*f2);
  arm.rotation.z=armSign*(.07+.025*f2+talk*(main?.24+.08*f:.06));
  arm.rotation.y=talk*(main?armSign*.13:0)
 });
 for(const leg of rig.legs)leg.rotation.x*=.74;
 animateAvatarExpression(rig.root,t,{speaking:talking,listener:!talking,gestures:true,mainHand:who==='player'?1:0,emotion:enc.emotion||'neutral'});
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
 hideWorldHints(world,enc);
 poseTalk(enc,'player',t,dt,speaking&&enc.speaker==='player');
 poseTalk(enc,'npc',t,dt,speaking&&enc.speaker==='npc');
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
 for(const light of enc.lights)enc.scene.remove(light);
 world.el?.classList.remove('encounter');world.renderer.invalidate?.();
 return true
}
