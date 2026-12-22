// Small, diegetic student-life moments. These actors are intentionally not quest
// targets or colliders: the paperwork routes remain unchanged.
import * as THREE from './vendor/three/three.module.js';
import {places} from './engine.js';

const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const TAU=Math.PI*2;
const SQUARE=new THREE.BoxGeometry(1,1,1);
const CYLINDER=new THREE.CylinderGeometry(1,1,1,8);
const COLORS=new Map();
const material=color=>{if(!COLORS.has(color))COLORS.set(color,new THREE.MeshStandardMaterial({color,roughness:.85}));return COLORS.get(color)};
function block(parent,color,x,y,z,sx,sy,sz,geo=SQUARE,dynamic=false){
 const mesh=new THREE.Mesh(geo,material(color));mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData.dynamic=dynamic;parent.add(mesh);return mesh
}
function root(world,tag,p){
 const g=new THREE.Group();g.name=tag;g.position.copy(p);world.scene.add(g);return g
}
function face(a,x,z){a.rotation.y=Math.atan2(x-a.position.x,z-a.position.z)}
function actor(world,parent,kind,color,x,z,scale=1.01){
 const a=world.makeAvatar(kind,color);a.position.set(x,.04,z);a.scale.setScalar(scale);parent.add(a);
 a.traverse(o=>{if(o.isMesh){o.userData.dynamic=true;o.castShadow=!world.software}});
 return a
}
function gesture(a,t,dance=false){
 let u=a.userData,sw=Math.sin(t),sw2=Math.cos(t*.78);
 u.arms[0].rotation.set(-.45-.32*sw,.10,-.28-.16*sw2);
 u.arms[1].rotation.set(-.16-.24*sw2,0,.14+.14*sw);
 u.body.rotation.y=.06*sw;u.body.rotation.x=.035*sw2;u.body.position.y=dance?.025+.05*Math.abs(sw):.012*Math.sin(t*.8)
}
// Test both body slots and clearance from actionable entrances. Fallbacks are
// ordered from the most visible spot near the main promenade to quieter lawns.
function choose(world,candidates,offsets,occupied){
 const approaches=Object.keys(places).map(k=>world.approach(k));
 for(const [x,z] of candidates){
  const p=V(x,0,z);
  if(occupied.some(o=>o.distanceTo(p)<2.6))continue;
  if(offsets.every(([dx,dz])=>{
   const q=p.clone().add(V(dx,0,dz));
   return !world.blocked(q.x,q.z)&&approaches.every(a=>a.distanceTo(q)>1.95)
  })){occupied.push(p);return p}
 }
 return null
}
function phone(parent,x,y,z,dynamic=false){
 const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
 block(g,0x202938,0,0,0,.19,.35,.048,SQUARE,dynamic);
 block(g,0x80bbd8,0,0,.027,.162,.299,.009,SQUARE,dynamic);
 block(g,0x151925,-.045,.108,-.026,.055,.065,.014,SQUARE,dynamic);
 block(g,0xd9e2dd,-.045,.108,-.035,.028,.035,.005,SQUARE,dynamic);
 return g
}
function notebook(parent,x,z,color,rot=0){
 let g=new THREE.Group();g.position.set(x,.81,z);g.rotation.y=rot;parent.add(g);
 block(g,color,0,0,0,.27,.055,.36);
 block(g,0xf8efd3,0,.03,0,.247,.019,.333);
 for(let i=0;i<3;i++)block(g,0x7c8892,0,.043,-.09+i*.066,.16,.008,.009);
 return g
}

export function createCampusScenes(world){
 if(world.campusVignettes)return world.campusVignettes;
 const scenes=[],occupied=[];
 // A pair of adult students take a quiet moment beside the garden. The
 // synchronized lean makes it legible as a quick, affectionate kiss.
 let p=choose(world,[[-10.15,3.9],[-10.9,5.8],[-6.7,-4.7],[-15.1,4.4],[-13.4,9.4]],[[-.65,0],[.65,0]],occupied);
 if(p){
  const group=root(world,'Campus life: garden couple',p);group.rotation.y=.3;
  const a=actor(world,group,'friend',0x35bdab,-.63,0,1.02),b=actor(world,group,'senior',0x9369ce,.63,0,1.02);
  face(a,0,0);face(b,0,0);
  scenes.push({kind:'couple',group,a,b,phase:1.7})
 }
 // Gossip, a funny anecdote, and a friend's response near the promenade.
 p=choose(world,[[-5.45,1.9],[-9.0,-1.6],[-6.0,5.65],[-1.4,7.0],[-11.3,-1.8]],[[-.5,.2],[.5,.2],[0,-.62]],occupied);
 if(p){
  const group=root(world,'Campus life: chatting classmates',p);
  const a=actor(world,group,'student',0xe87354,-.55,.34),b=actor(world,group,'sport',0xe4bb46,.55,.34);
  let c=world.software?null:actor(world,group,'friend',0x34b5a3,0,-.62,.97);
  for(const s of [a,b,c].filter(Boolean))face(s,0,0);
  scenes.push({kind:'chat',group,actors:[a,b,c].filter(Boolean),phase:2.1})
 }
 // A phone reel shoot: tripod, bright vertical phone screen, a posing
 // performer and a directing friend. No overlay or fake cutscene.
 p=choose(world,[[-2.15,5.7],[.9,7.3],[-6.0,8.6],[-2.1,-5.5],[4.7,2.1]],[[-.95,.48],[0,-.7],[.8,.52],[0,.7]],occupied);
 if(p){
  const group=root(world,'Campus life: filming a reel',p);group.rotation.y=.5;
  const dancer=actor(world,group,'sport',0xe5aa35,0,-.73,1.03);face(dancer,0,.65);
  const director=actor(world,group,'friend',0x34b5a3,-.95,.53,1.0);face(director,0,-.73);
  let friend=world.software?null:actor(world,group,'student',0xe97655,.85,-.10,.98);if(friend)face(friend,0,-.73);
  const tripod=new THREE.Group();tripod.position.set(.12,0,.83);group.add(tripod);
  block(tripod,0x374759,0,.62,0,.035,1.18,.035);
  for(let i=0;i<3;i++){
   let angle=i*TAU/3;
   let leg=block(tripod,0x455261,Math.cos(angle)*.14,.30,Math.sin(angle)*.14,.027,.58,.027);
   let top=V(0,.57,0),foot=V(Math.cos(angle)*.29,.04,Math.sin(angle)*.29);
   leg.quaternion.setFromUnitVectors(V(0,1,0),top.sub(foot).normalize())
  }
  phone(tripod,0,1.28,0,true);
  const recording=block(tripod,0xf75245,.047,1.406,.035,.033,.033,.015,SQUARE,true);
  scenes.push({kind:'reel',group,dancer,director,friend,recording,phase:.75})
 }
 // Students studying with books and a laptop at an outdoor study table.
 p=choose(world,[[4.8,8.1],[1.35,8.55],[7.9,2.5],[-8.1,8.1],[-14.4,6.8]],[[-.92,0],[.92,0],[0,.4],[0,-.4]],occupied);
 if(p){
  const group=root(world,'Campus life: group study',p);group.rotation.y=.17;
  block(group,0x8e633d,0,.76,0,1.5,.12,.78);
  for(let x of [-.56,.56])for(let z of [-.24,.24])block(group,0x575e55,x,.4,z,.09,.65,.09);
  for(let x of [-1.02,1.02]){
   block(group,0xb18251,x,.42,0,.45,.10,.55);
   block(group,0x586459,x,.23,0,.22,.39,.22)
  }
  const laptop=new THREE.Group();laptop.position.set(.08,.83,-.15);laptop.rotation.y=-Math.PI/2;group.add(laptop);
  block(laptop,0x687482,0,0,0,.34,.035,.25);
  let lid=block(laptop,0x26364b,0,.13,-.12,.34,.25,.025);lid.rotation.x=-.16;
  let screen=block(laptop,0x8bc2ba,0,.133,-.10,.295,.202,.01);screen.rotation.x=-.16;
  notebook(group,-.4,.08,0x2284bc,.14);
  notebook(group,.44,.1,0xd56737,-.4);
  block(group,0xefd39d,.42,.865,-.20,.085,.13,.085,CYLINDER);
  const a=actor(world,group,'senior',0x9369ce,-1.02,0,.97),b=actor(world,group,'student',0xe87354,1.02,0,.97);
  face(a,0,0);face(b,0,0);
  for(let s of [a,b]){s.position.y=-.18;for(let l of s.userData.legs)l.rotation.x=-1.35}
  scenes.push({kind:'study',group,a,b,phase:3.7})
 }
 world.campusVignettes=scenes;
 return scenes
}

export function animateCampusScenes(world,t){
 for(const v of world.campusVignettes||[]){
  const u=t/1000+v.phase;
  if(v.kind==='couple'){
   // Every 9 seconds, approach gently, touch cheeks/lips briefly, then relax.
   const cycle=((u%9)+9)%9;
   const rise=Math.min(1,Math.max(0,(cycle-2.2)/.65));
   const fall=Math.min(1,Math.max(0,(5.0-cycle)/.65));
   const k=Math.min(rise,fall);const smooth=k*k*(3-2*k);
   const span=.65-.245*smooth;
   v.a.position.x=-span;v.b.position.x=span;
   for(let i=0;i<2;i++){
    const s=i?v.b:v.a,b=s.userData.body;face(s,0,0);
    b.rotation.x=.13*smooth;b.rotation.z=(i?1:-1)*.025*smooth;b.position.y=.008*Math.sin(u*2);
    const head=s.getObjectByName('HeadRig');if(head){head.rotation.z=(i?1:-1)*.055*smooth;head.rotation.y=(i?1:-1)*.035*smooth}
    s.userData.arms[i].rotation.x=-.75*smooth;
    s.userData.arms[i].rotation.z=(i?1:-1)*(.14+.17*smooth)
   }
  }else if(v.kind==='chat'){
   const speaker=Math.floor(u/3.4)%v.actors.length;
   v.actors.forEach((a,i)=>{
    const b=a.userData.body;
    const head=a.getObjectByName('HeadRig');if(head){head.rotation.x=.07*Math.sin(u*4+i);head.rotation.y=.13*Math.sin(u*1.7+i)}
    if(i===speaker){gesture(a,u*3.6);b.rotation.x=.025*Math.sin(u*7)}
    else{
     b.position.y=.009*Math.sin(u*2+i);b.rotation.x=.04*Math.sin(u*4+i);
     a.userData.arms[0].rotation.x=-.08+.03*Math.sin(u*3+i);
     a.userData.arms[1].rotation.x=-.08-.03*Math.sin(u*3+i)
    }
   })
  }else if(v.kind==='reel'){
   const beat=u*4.0,sw=Math.sin(beat),s=v.dancer.userData;
   v.dancer.rotation.y=.3*Math.sin(u*1.3);const head=v.dancer.getObjectByName('HeadRig');if(head)head.rotation.y=.14*Math.sin(u*2.2);
   s.body.position.y=.05+.13*Math.max(0,sw);s.body.rotation.z=.13*Math.cos(beat);
   s.arms[0].rotation.set(-.8-.32*sw,0,-.95-.22*Math.cos(beat));
   s.arms[1].rotation.set(-.38+.4*sw,0,.89-.22*Math.cos(beat));
   s.legs[0].rotation.x=.22*sw;s.legs[1].rotation.x=-.22*sw;
   gesture(v.director,u*1.85);if(v.friend)gesture(v.friend,u*3+.8,true);
   v.recording.visible=(u%1.4)<.96
  }else if(v.kind==='study'){
   const typing=Math.sin(u*8),talk=Math.sin(u*2.5);
   for(let [i,s] of [v.a,v.b].entries()){
    s.userData.body.rotation.x=.07+.025*talk;const head=s.getObjectByName('HeadRig');if(head)head.rotation.x=.15+.06*Math.sin(u*2+i);
    s.userData.arms[0].rotation.x=-.83+.13*typing*(i?1:-1);
    s.userData.arms[1].rotation.x=-.73-.10*typing*(i?1:-1)
   }
  }
 }
}
