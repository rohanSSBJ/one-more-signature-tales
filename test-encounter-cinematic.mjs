import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from './dist/vendor/three/three.module.js';
import {beginEncounter,renderEncounter,setEncounterSpeaker,endEncounter} from './dist/encounter-cinematic.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function actor(x,z,scale=1){
 const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),arms=[new THREE.Group(),new THREE.Group()],legs=[new THREE.Group(),new THREE.Group()];
 root.position.set(x,0,z);root.scale.setScalar(scale);head.name='HeadRig';head.position.y=1.29;body.add(head,...arms,...legs);root.add(body);
 root.userData={body,head,arms,legs};return root
}
function mock(software=false){
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-18,18,10,-10,.1,120);
 camera.position.set(24,23,24);camera.lookAt(0,.4,0);camera.updateMatrixWorld(true);
 const player=actor(0,1.1,1.22),npc=actor(0,0,1.2);scene.add(player,npc);
 const classes=new Set(),calls=[];
 const world={scene,camera,player,ready:true,zoom:1.25,pan:V(1,0,1),follow:true,software,objects:{friends:npc},blocked:()=>false,el:{clientWidth:1440,clientHeight:810,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}},renderer:{render:(s,c)=>calls.push([s,c,c.matrixWorld.clone(),c.projectionMatrix.clone()]),invalidate(){}},ring:{visible:true},leadBeacon:{visible:true},leadRing:{visible:true},destination:{visible:false},pathDots:{visible:false}};
 return {world,player,npc,classes,calls}
}
for(const software of [true,false])test('cinematic encounter frames faces, animates the real rigs, preserves normal camera ('+(software?'CPU':'GPU')+')',()=>{
 const {world,player,npc,classes,calls}=mock(software);
 const base=world.camera.clone(),origin=player.position.clone(),npcOrigin=npc.position.clone(),pan=world.pan.clone();
 assert.ok(beginEncounter(world,'friends','Hey, how are you?'));
 assert.ok(classes.has('encounter'));
 assert.equal(world.ring.visible,false);
 for(let t=0;t<1100;t+=34)assert.equal(renderEncounter(world,t,.034),true);
 const camera=world.cinematicEncounter.camera;
 for(const a of [player,npc]){
  const top=V(0,1.63,0);a.localToWorld(top);top.project(camera);
  assert.ok(Math.abs(top.x)<.86,'face cropped horizontally');
  assert.ok(top.y>.16&&top.y<.93,'face should sit prominently above bottom dialogue');
 }
 assert.equal(calls.at(-1)[0],world.scene);
 assert.equal(world.camera.position.distanceTo(base.position),0);
 assert.ok(world.camera.quaternion.angleTo(base.quaternion)<1e-6);
 assert.equal(world.camera.left,base.left);assert.equal(world.camera.right,base.right);
 assert.equal(world.zoom,1.25);assert.equal(world.pan.distanceTo(pan),0);
 assert.equal(player.position.distanceTo(origin),0);assert.equal(npc.position.distanceTo(npcOrigin),0);
 assert.notEqual(npc.userData.arms[0].rotation.x,0);
 if(software){assert.deepEqual(calls[0][2].elements,calls.at(-1)[2].elements);assert.deepEqual(calls[0][3].elements,calls.at(-1)[3].elements)}
 // Resize to phone portrait: both heads remain visible above the bottom sheet.
 world.el.clientWidth=390;world.el.clientHeight=840;renderEncounter(world,1500,.034);
 for(const a of [player,npc]){const top=a.localToWorld(V(0,1.63,0)).project(camera);assert.ok(Math.abs(top.x)<.9&&top.y>.1&&top.y<.95)}
 // A user choice gives the player a quick reply gesture then hands off.
 setEncounterSpeaker(world,'player','Can you tell me about the circular?');
 setEncounterSpeaker(world,'npc','Go ask the coordinator.');
 renderEncounter(world,1600,.034);assert.equal(world.cinematicEncounter.speaker,'player');
 renderEncounter(world,2300,.034);assert.equal(world.cinematicEncounter.speaker,'npc');
 assert.ok(endEncounter(world));assert.ok(!classes.has('encounter'));assert.ok(world.ring.visible);assert.equal(player.position.distanceTo(origin),0);
 assert.equal(player.rotation.y,0);assert.equal(npc.rotation.y,0);assert.equal(npc.userData.arms[0].rotation.x,0);
 assert.equal(world.cinematicEncounter,null);assert.equal(renderEncounter(world,2400),false);
});
test('office camera and outdoor sign-only interactions degrade safely',()=>{
 const {world,classes,calls}=mock(true);
 assert.equal(beginEncounter(world,'notice'),false);assert.equal(classes.has('encounter'),false);
 world.roomScene=new THREE.Scene();world.roomKey='faculty';world.roomCamera=new THREE.OrthographicCamera(-6,6,4,-4,.1,60);world.roomCamera.position.set(8,9,-10);world.roomCamera.lookAt(0,.5,0);
 world.roomPlayer=actor(.55,-1.15);world.roomNPC=actor(-.94,.7);world.roomScene.add(world.roomPlayer,world.roomNPC);
 assert.ok(beginEncounter(world,'faculty','The coordinator can handle it.'));assert.ok(renderEncounter(world,100,.016));assert.equal(calls.at(-1)[0],world.roomScene);
 const room=world.roomScene;world.roomScene=null;assert.equal(renderEncounter(world,200,.016),false);assert.equal(world.cinematicEncounter,null);assert.ok(!classes.has('encounter'));assert.ok(room);
});
test('office shot stays on open cutaway side, shows both faces and removes temporary paperwork after close',()=>{
 const {world}=mock(true);
 world.roomScene=new THREE.Scene();world.roomKey='accounts';world.roomCamera=new THREE.OrthographicCamera(-6,6,4,-4,.1,60);world.roomCamera.position.set(8,9,-10);world.roomCamera.lookAt(0,.5,0);
 world.roomPlayer=actor(.55,-1.15);world.roomNPC=actor(-.94,.7);world.roomScene.add(world.roomPlayer,world.roomNPC);
 assert.ok(beginEncounter(world,'accounts','Please submit your form.'));
 for(let t=0;t<1200;t+=31)renderEncounter(world,t,.031);
 const enc=world.cinematicEncounter,d=enc.goal.d;
 assert.ok(d.x>=0&&d.z<0,'camera is on an exterior wall side');
 const elevation=Math.atan2(enc.goal.position.y-enc.goal.target.y,Math.hypot(enc.goal.position.x-enc.goal.target.x,enc.goal.position.z-enc.goal.target.z));
 assert.ok(elevation>.39&&elevation<.49,'close shot is not a near-overhead view');
 for(const a of [world.roomPlayer,world.roomNPC]){
  a.updateWorldMatrix(true,true);
  const head=a.userData.head,front=V(0,0,1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
  const toLens=enc.goal.position.clone().sub(head.getWorldPosition(V()));toLens.y=0;toLens.normalize();front.y=0;front.normalize();
  assert.ok(front.dot(toLens)>.55,'an encounter actor has a rear/side-facing head')
 }
 assert.ok(enc.folder.parent===world.roomScene);assert.ok(endEncounter(world));assert.equal(enc.folder.parent,null);
});
test('outdoor encounter isolates participants without changing prior crowd visibility',()=>{
 const {world,player,npc}=mock(true),crowd=actor(1,1),hidden=actor(-1,1),vignetteActor=actor(2,2),group=new THREE.Group();
 hidden.visible=false;group.add(vignetteActor);world.scene.add(crowd,hidden,group);
 world.npcs=[npc,crowd,hidden];world.campusVignettes=[{group}];assert.ok(beginEncounter(world,'friends','Hey!'));
 assert.ok(player.visible&&npc.visible);assert.ok(!crowd.visible&&!hidden.visible&&!vignetteActor.visible);
 renderEncounter(world,0,.03);assert.ok(!crowd.visible&&!vignetteActor.visible);
 endEncounter(world);assert.equal(crowd.visible,true);assert.equal(hidden.visible,false);assert.equal(vignetteActor.visible,true);assert.ok(npc.visible&&player.visible)
});
test('conversation weight shift keeps articulated shoe contact above floor and gaze directed toward partner',()=>{
 const {world,player,npc}=mock(true);
 // Reproduce authored avatar joint offsets and shoe toe/heel extents.
 for(const a of [player,npc])a.userData.legs.forEach((leg,i)=>leg.position.set(i?.116:-.116,.626,0));
 world.scene.updateMatrixWorld(true);assert.ok(beginEncounter(world,'friends','Could you show me the paperwork?'));
 for(let t=0;t<7200;t+=43){
  renderEncounter(world,t,.043);
  for(const a of [player,npc])for(const leg of a.userData.legs){
   for(const z of [-.10,.21]){
    const point=leg.localToWorld(V(0,-.616,z));
    assert.ok(point.y>=-.004,'shoe fell below ground during posture shift')
   }
  }
 }
 for(const [a,b] of [[player,npc],[npc,player]]){
  const head=a.userData.head,front=V(0,0,1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
  const towards=b.getWorldPosition(V()).sub(a.getWorldPosition(V()));towards.y=0;towards.normalize();front.y=0;front.normalize();
  assert.ok(front.dot(towards)>.40,'outdoor conversational gaze does not aim toward partner')
 }
 endEncounter(world)
});
