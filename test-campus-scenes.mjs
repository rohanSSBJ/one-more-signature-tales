import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from './dist/vendor/three/three.module.js';
import {places} from './dist/engine.js';
import {blocked} from './dist/navigation.js';
import {createCampusScenes,animateCampusScenes} from './dist/campus-scenes.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const offices=['faculty','hod','accounts','coordinator','copy','registrar','canteen','library','hostel','lecture','union'];
function worldMock(software){
 const approach={},colliders=[],pos=k=>V((places[k].x-5)*3.35,0,(places[k].y-5)*3.35);
 for(const k in places){let p=pos(k);if(['friends','senior','sports'].includes(k))p.z+=1.05;else if(k==='notice')p.z+=.6;approach[k]=p}
 for(let k of offices){
  const f=fs.readFileSync(new URL('./dist/assets/soft/'+k+'.glb',import.meta.url));const n=f.readUInt32LE(12),g=JSON.parse(f.subarray(20,20+n).toString());let hx=0,hz=0;
  for(const m of g.meshes)for(const p of m.primitives){let a=g.accessors[p.attributes.POSITION];hx=Math.max(hx,Math.abs(a.min[0]),Math.abs(a.max[0]));hz=Math.max(hz,Math.abs(a.min[2]),Math.abs(a.max[2]))}
  let scale=['library','hostel','faculty','hod','registrar'].includes(k)?1.55:['lecture','union'].includes(k)?1.36:1.72;
  hx*=scale;hz*=scale;let p=pos(k);colliders.push({x:p.x,z:p.z,hx,hz});approach[k]=V(p.x,0,p.z+hz+.35)
 }
 for(let [x,y] of [[.1,1.2],[3.4,.4],[9.4,.3],[9.8,2.6],[.4,3.3],[.1,6.5],[2.3,9.8],[9.8,9.7],[8.6,6.6],[5.4,6.4],[2.2,4.2],[1.5,2.9],[5.4,.5],[0,7.8],[10,5.5],[.2,.3],[10,.1],[3,2.8],[.1,9.8],[6.8,0],[5.9,9.9]])colliders.push({x:(x-5)*3.35,z:(y-5)*3.35,hx:.50,hz:.50});
 colliders.push({x:0,z:-.5,hx:1.05,hz:1.05},{x:(places.sports.x-5)*3.35,z:(places.sports.y-5)*3.35+2.55,hx:2.2,hz:.6},{x:(3.35-5)*3.35,z:(7.2-5)*3.35,hx:1.52,hz:.95});
 function makeAvatar(){const a=new THREE.Group(),b=new THREE.Group();let arms=[new THREE.Group(),new THREE.Group()],legs=[new THREE.Group(),new THREE.Group()];a.add(b);b.add(...arms,...legs);const h=new THREE.Group();h.name='HeadRig';b.add(h);a.userData={body:b,arms,legs};return a}
 return {scene:new THREE.Scene(),colliders,objects:{},blocked:(x,z)=>blocked(x,z,colliders,18.6),approach:k=>approach[k],makeAvatar,software}
}
for(const software of [true,false])test('all four campus scenes animate and preserve quest routes, '+(software?'CPU':'GPU'),()=>{
 const world=worldMock(software),old=JSON.stringify(world.colliders);
 const scenes=createCampusScenes(world);
 assert.deepEqual(scenes.map(s=>s.kind),['couple','chat','reel','study']);
 assert.equal(createCampusScenes(world),scenes,'creation must be idempotent');
 for(let t=0;t<12000;t+=73){
  animateCampusScenes(world,t);world.scene.updateMatrixWorld(true);
  for(let v of scenes)for(let a of v.group.children.filter(c=>c.userData.body)){
   const p=a.getWorldPosition(V());assert.ok(!world.blocked(p.x,p.z),v.kind+' actor in scenery');
   for(const k in places)assert.ok(world.approach(k).distanceTo(p)>1.3,v.kind+' actor in quest approach');
   for(const n of [a,a.userData.body,...a.userData.arms,...a.userData.legs])assert.ok([n.rotation.x,n.rotation.y,n.rotation.z,n.position.x,n.position.y,n.position.z].every(Number.isFinite),v.kind+' corrupt transform')
  }
 }
 assert.equal(JSON.stringify(world.colliders),old);
 assert.deepEqual(world.objects,{});
 const couple=scenes[0];animateCampusScenes(world,0);let relaxed=couple.b.position.x-couple.a.position.x;
 animateCampusScenes(world,1800);assert.ok(couple.b.position.x-couple.a.position.x<relaxed,'brief kiss moves students closer');
});

test('all original character meshes retain animated joint names and bounded CPU geometry',()=>{
 for(const name of ['student','friend','senior','faculty','clerk','sport']){
  const counts=[];
  for(const dir of ['','soft/']){
   const raw=fs.readFileSync(new URL('./dist/assets/'+dir+'avatar_'+name+'.glb',import.meta.url));
   assert.equal(raw.toString('utf8',0,4),'glTF');
   const gltf=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
   for(const n of ['AvatarRoot','BodyBob','HeadRig','LeftArm','RightArm','LeftLeg','RightLeg'])assert.ok(gltf.nodes.some(g=>g.name===n),name+' lacks '+n);
   let triangleCount=0;
   for(const m of gltf.meshes)for(const p of m.primitives)triangleCount+=gltf.accessors[p.indices??p.attributes.POSITION].count/3;
   counts.push(triangleCount)
  }
  assert.ok(counts[0]>counts[1],name+' high and CPU meshes should differ');
  assert.ok(counts[1]<5000,name+' fallback triangle budget exceeded');
 }
});
