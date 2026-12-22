import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';
import { places } from './engine.js';
import {SoftwareRenderer} from './software3d.js';
import {blocked,findGridPath} from './navigation.js';
import {createCampusScenes,animateCampusScenes} from './campus-scenes.js';
import {addCampusLandscape} from './campus-landscape.js';
import {addCampusDetail} from './campus-detail.js';
import {renderEncounter,endEncounter} from './encounter-cinematic.js';
import {prepareAvatarExpression} from './avatar-expression.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const S=3.35, toWorld=p=>V((p.x-5)*S,0,(p.y-5)*S);
const buildings=['faculty','hod','accounts','coordinator','copy','registrar','canteen','library','hostel','lecture','union'];
const height={faculty:2.1,hod:2.6,accounts:2.1,coordinator:1.98,copy:1.6,registrar:2.2,canteen:1.55,gate:1.7,notice:1.15,friends:1.5,senior:1.5,library:2.9,hostel:3.5,sports:1.6,lecture:2.6,union:2.7};
const hues={grass:0x82bd69,grass2:0x8cc572,path:0xd5d6c7,path2:0xe3e3d8,stone:0x9baa95,earth:0x8e684a,water:0x32bed4,red:0xeb5a45,blue:0x3478c7,skin:0xf4bd83,hair:0x47352c};
const materials={};const mat=c=>materials[c]??=(new THREE.MeshStandardMaterial({color:c,roughness:.85,flatShading:false}));
const cubeGeo=new THREE.BoxGeometry(1,1,1), sphereGeo=new THREE.SphereGeometry(1,9,6), cylGeo=new THREE.CylinderGeometry(1,1,1,12);
function mesh(geo,c,x,y,z,sx=1,sy=1,sz=1){let m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;return m}
function box(c,x,y,z,w,h,d){return mesh(cubeGeo,c,x,y,z,w,h,d)}
function ball(c,x,y,z,r,sx=1,sy=1,sz=1){return mesh(sphereGeo,c,x,y,z,r*sx,r*sy,r*sz)}
function cyl(c,x,y,z,r,h){return mesh(cylGeo,c,x,y,z,r,h,r)}
function character(color=0xe8623e,style=0){
 let root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const skin=style===2?0xd7a075:hues.skin;
 // large head with rosy cheeks; backpack; little arms and shoes.
 body.add(ball(color,0,.68,0,.29,.92,1.12,.68));
 body.add(ball(skin,0,1.12,.03,.34,1,1.06,.99));
 body.add(ball(hues.hair,0,1.29,-.025,.335,1,.69,1));
 body.add(ball(hues.hair,-.20,1.18,.06,.13,1,.95,.95));
 if(style===1){body.add(ball(0x493326,.02,1.02,-.27,.19,.65,1.25,.72));body.add(ball(0xef9b46,.02,1.12,-.33,.07))}
 if(style===2){for(let sign of [-1,1]){let g=new THREE.Mesh(new THREE.TorusGeometry(.061,.013,6,16),mat(0x35434c));g.position.set(sign*.108,1.14,.355);body.add(g)}body.add(box(0x35434c,0,1.14,.36,.10,.019,.025))}
 if(style===3){body.add(ball(0xe96555,0,1.33,.01,.35,1,.48,1));body.add(ball(0xe96555,0,1.28,.26,.23,1,.22,.8))}

 for(let sign of [-1,1]){
  body.add(ball(0x252c3c,sign*.108,1.14,.328,.044,.82,1.16,.75));
  body.add(ball(0xfff7ed,sign*.108-.012,1.155,.356,.013));
  body.add(ball(0xef8c75,sign*.185,1.04,.29,.046,1,.62,.45));
  body.add(ball(skin,sign*.316,1.10,.025,.075,1,1.05,.8));
 }
 body.add(ball(0x9b5546,0,1.015,.332,.046,1,.35,.5));
 body.add(box(0x754634,0,.66,-.235,.38,.41,.19));
 body.add(box(0xffd37b,0,.7,.21,.22,.10,.04)); 
 let arms=[],legs=[];
 for(let sign of [-1,1]){
  let a=new THREE.Group();a.position.set(sign*.245,.78,0);let b=ball(color,0,-.12,0,.12,.66,1.3,.72);let h=ball(skin,0,-.23,.015,.092);a.add(b,h);body.add(a);arms.push(a);
  let l=new THREE.Group();l.position.set(sign*.12,.45,0);l.add(ball(0x355276,0,-.13,0,.11,.8,1.35,.85),ball(0x593e38,0,-.31,.055,.12,.95,.58,1.45));body.add(l);legs.push(l)
 }
 root.userData={body,arms,legs,phase:Math.random()*6.28};root.traverse(o=>{if(o.isMesh)o.userData.dynamic=true});return root
}
export class World3D{
 constructor(container,onMove,onArrive,onNearby,canMove,onError){
  this.el=container;this.onMove=onMove;this.onArrive=onArrive;this.onNearby=onNearby;this.canMove=canMove;this.onError=onError;this.keys={};this.touch={x:0,z:0};this.path=[];this.target=null;this.hover=null;this.angle=Math.PI/4;this.follow=true;this.zoom=1.25;this.lead=null;this.near=null;this.last=0;this.walkPhase=0;this.distance=0;this.disposed=false;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0xbfe7df);this.scene.fog=new THREE.Fog(0xbfe7df,38,94);
  try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){this.renderer=new SoftwareRenderer();this.software=true;container.classList.add('software3d');}
  this.quality='crisp';this.el.classList.toggle('crisp',this.quality==='crisp');this.renderer.setPixelRatio(this.software?1:Math.min(1.5,window.devicePixelRatio||1));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;container.prepend(this.renderer.domElement);this.renderer.domElement.className='worldcanvas';this.renderer.domElement.setAttribute('aria-label','Live 3D campus world');
  this.camera=new THREE.OrthographicCamera(-15,15,10,-10,.1,120);
  this.camTarget=V();this.camGoal=V();this.pan=V();this.dragging=false;
  this.scene.add(new THREE.HemisphereLight(0xe8f5ff,0xb9b98c,2.3));let sun=new THREE.DirectionalLight(0xffe8c6,2.35);sun.position.set(-15,23,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;sun.shadow.radius=3;this.scene.add(sun);this.sun=sun;let fill=new THREE.DirectionalLight(0xc8e5ff,.55);fill.position.set(20,10,-14);this.scene.add(fill);
  this.loader=new GLTFLoader();this.colliders=[];this.objects={};this.npcs=[];this.anchors={};this.approaches={};
  this.ground=new THREE.Group();this.scene.add(this.ground);
  this.createTerrain();
  this.player=character(0xef6746);this.player.position.copy(toWorld(places.gate));this.player.scale.setScalar(1.22);this.player.rotation.y=.8;this.scene.add(this.player);
  this.ring=new THREE.Mesh(new THREE.RingGeometry(.45,.53,36),new THREE.MeshBasicMaterial({color:0xffff91,side:THREE.DoubleSide,transparent:true,opacity:.95}));this.ring.userData.dynamic=true;this.ring.rotation.x=-Math.PI/2;this.scene.add(this.ring);
  this.destination=new THREE.Mesh(new THREE.RingGeometry(.35,.45,32),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true,opacity:.9}));this.destination.userData.dynamic=true;this.destination.rotation.x=-Math.PI/2;this.destination.visible=false;this.scene.add(this.destination);
  this.leadBeacon=new THREE.Group();let gem=new THREE.Mesh(new THREE.OctahedronGeometry(.27,0),new THREE.MeshBasicMaterial({color:0xffd44a}));gem.userData.dynamic=true;this.leadBeacon.add(gem);this.leadBeacon.visible=false;this.scene.add(this.leadBeacon);
  this.leadRing=new THREE.Mesh(new THREE.RingGeometry(.58,.72,36),new THREE.MeshBasicMaterial({color:0xffe18a,side:THREE.DoubleSide,transparent:true,opacity:.82}));this.leadRing.userData.dynamic=true;this.leadRing.rotation.x=-Math.PI/2;this.leadRing.visible=false;this.scene.add(this.leadRing);
  this.pathDots=new THREE.Group();this.pathDotGeo=new THREE.CircleGeometry(.065,8);this.pathDotMat=new THREE.MeshBasicMaterial({color:0xffe6a0,transparent:true,opacity:.68,side:THREE.DoubleSide});this.pathDots.visible=false;this.scene.add(this.pathDots);


  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.flat=new THREE.Plane(V(0,1,0),0);
  this.setupControls();
  this.resize();new ResizeObserver(()=>this.resize()).observe(this.el);
  this.populate().then(()=>{this.ready=true;this.renderer.invalidate?.();this.el.classList.remove('loading');this.el.querySelector('#loading3d')?.remove()}).catch(e=>{console.error('Campus asset load failed',e);onError(e);});
  this.renderer.setAnimationLoop(t=>this.loop(t));
 }
 createTerrain(){
  // Surround the college with a continuous landscape rather than a floating board.
  let meadow=box(0x79ad6b,0,-.78,0,100,.2,100);meadow.userData.layer=-2;this.ground.add(meadow);
  let road=box(0x81948a,-24,-.64,0,14,.08,4.1);road.userData.layer=-1;this.ground.add(road);
  for(let i=0;i<7;i++){let stripe=box(0xe6d8a4,-30+i*2,-.59,0,.85,.025,.07);stripe.userData.layer=-1;this.ground.add(stripe)}
  // Four-lane visual perimeter with campus crosswalk and curbs, outside the play fence.
  for(let side of [-1,1]){
    let r1=box(0x687477,side*20.4,-.61,0,4.0,.09,44.8),r2=box(0x687477,0,-.61,side*20.4,44.8,.085,4.0);r1.userData.layer=-1;r2.userData.layer=-1;this.ground.add(r1,r2);
    for(let j=0;j<20;j++){let a=-20+j*2.05;let l1=box(0xf4ead0,side*20.4,-.55,a,.07,.02,.86),l2=box(0xf4ead0,a,-.55,side*20.4,.86,.02,.07);l1.userData.layer=-1;l2.userData.layer=-1;this.ground.add(l1,l2)}
    for(let edge of [-1,1]){let c1=box(0xc9d3cb,side*20.4+edge*2.1,-.56,0,.18,.10,44.8),c2=box(0xc9d3cb,0,-.56,side*20.4+edge*2.1,44.8,.10,.18);c1.userData.layer=-1;c2.userData.layer=-1;this.ground.add(c1,c2)}
  }
  for(let i=0;i<6;i++){let stripe=box(0xf8efd4,-18.8-i*.62,-.53,.0,.28,.021,3.25);stripe.userData.layer=-1;this.ground.add(stripe)}

  const base=box(hues.earth,0,-.52,0,38.2,.95,38.2);let slab=box(hues.grass,0,-.07,0,38.0,.16,38.0);base.userData.layer=0;slab.userData.layer=0;this.ground.add(base,slab);
  // Continuous turf, not a tiled checkerboard. The lawn's color and ambient
  // planting give a continuous campus garden under the paths.
  const turf=box(0x82bd69,0,.015,0,36.9,.07,36.9);turf.userData.layer=1;this.ground.add(turf);
  // Stone footpaths and sidewalks instead of a checkerboard of giant tiles.
  for(let x of [1,4,6]){let p=toWorld({x,y:5}),road=box(0xd3d5c8,p.x,.075,0,1.62,.05,36.9);road.userData.layer=2;this.ground.add(road);for(let side of [-1,1]){let curb=box(0xedead9,p.x+side*.865,.10,0,.12,.05,36.9);curb.userData.layer=2;this.ground.add(curb)}}
  for(let y of [4,5,8]){let p=toWorld({x:5,y}),road=box(0xd8dacd,0,.083,p.z,36.9,.05,1.62);road.userData.layer=2;this.ground.add(road);for(let side of [-1,1]){let curb=box(0xedead9,0,.11,p.z+side*.865,36.9,.05,.12);curb.userData.layer=2;this.ground.add(curb)}}
  // Fine paver seams along the main courtyard promenade.
  for(let i=0;i<31;i++){let x=-17.5+i*1.13;let tile=box(0xa5aea5,x,.115,0,.023,.018,1.53);tile.userData.layer=2;this.ground.add(tile)}

  // Alternate rectangular courtyard pavers and curbed lawn beds add real campus texture.
  for(let x of [-3.85,2.85])for(let z of [-.5]){let edge=box(0xc4ceaf,x,.14,z,.14,.14,7.45);edge.userData.layer=2;this.ground.add(edge)}
  for(let i=0;i<8;i++){let paver=box(0xb8c4b3,-.5,.127,-3.72+i*.92,6.50,.012,.023);paver.userData.layer=2;this.ground.add(paver)}
  // Painted crossing stripes at the pedestrian junctions, with deliberate scale.
  for(let [x,z] of [[-13.4,-3.35],[-3.35,0],[3.35,10.05]])for(let i=0;i<5;i++){let cross=box(0xf2f3dc,x-.58+i*.29,.127,z,.14,.012,1.04);cross.userData.layer=2;this.ground.add(cross)}
  // Paved central square, rocks, flower tufts, tiny colorful pennants.
  let plaza=box(0xe0dfd2,-.5,.07,-.5,7.5,.1,7.5);plaza.userData.layer=2;this.ground.add(plaza);
  for(let i=0;i<(this.software?13:28);i++){let x=-17+((i*17)%34),z=-17+((i*13+5)%34);if(Math.abs(x)<4&&Math.abs(z)<4)continue;let b=ball(0x5fae3b,x,.1,z,.14,1,.7,1);this.ground.add(b);if(i%3===0){this.ground.add(ball([0xf9d540,0xe86ba6,0xffffff][i%3],x,.25,z,.08))}}
  for(let i=0;i<=10;i++){let p=toWorld({x:i,y:0});this.ground.add(box(0xc49e6f,p.x,.24,-18.4,S-.05,.50,.28),box(0xded0a1,p.x,.56,-18.4,.32,.32,.38));}
  // Actual campus geography: sports court, paved courtyard, landscaped border.
  const sp=toWorld(places.sports),court=box(0x7eac45,sp.x,.095,sp.z,6.5,.11,3.8);court.userData.layer=2;this.ground.add(court);
  const stripes=[[0,0,.045,3.65],[-3.1,0,.045,3.65],[3.1,0,.045,3.65],[0,-1.82,6.2,.045],[0,1.82,6.2,.045]];
  for(let [x,z,w,d] of stripes){let l=box(0xe8e9c8,sp.x+x,.162,sp.z+z,w,.015,d);l.userData.layer=2;this.ground.add(l)}
  let circle=new THREE.Mesh(new THREE.RingGeometry(.55,.59,36),mat(0xe8e9c8));circle.rotation.x=-Math.PI/2;circle.position.set(sp.x,.172,sp.z);circle.userData.layer=2;this.ground.add(circle);
  for(let i=0;i<10;i++){let x=-16+i*3.5;for(let z of [-17.8,17.8]){let b=ball(0x387e47,x,.28,z,.45,1.8,.65,.8);this.ground.add(b)}}
  for(let i=0;i<11;i++){let z=-16.8+i*3.35;for(let x of [-18.35,18.35]){if(x<0&&Math.abs(z)<2.5)continue;this.ground.add(box(0xb79c6d,x,.28,z,.24,.56,3.27),box(0xe2cc93,x,.65,z,.38,.26,.38))}}

 }
 async populate(){
  let assets=[...buildings,'gate','tree','tree_tall','tree_round','bench','notice','lamp','fountain','bikes','planter','interior_office','interior_faculty','interior_hod','interior_coordinator','interior_accounts','interior_registrar','interior_library','interior_copy','interior_canteen','avatar_student','avatar_friend','avatar_senior','avatar_faculty','avatar_clerk','avatar_sport','bleachers','stage','shuttle','bins','wayfinding','cloud','bird','flag'];let entries=await Promise.all(assets.map(async k=>[k,(await this.loader.loadAsync('assets/'+(this.software?'soft/':'')+k+'.glb')).scene]));let prefab=Object.fromEntries(entries);this.prefabs=prefab;
  let original=this.player;this.player=this.makeAvatar('student',0xef6746);this.player.position.copy(original.position);this.player.rotation.copy(original.rotation);this.player.scale.copy(original.scale);this.scene.remove(original);this.scene.add(this.player);

  function configure(o){o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o}
  for(let k of buildings){let p=toWorld(places[k]);let o=configure(prefab[k].clone(true));let scale=['library','hostel','faculty','hod','registrar'].includes(k)?1.55:['lecture','union'].includes(k)?1.36:1.72;o.scale.setScalar(scale);o.position.copy(p);this.scene.add(o);this.objects[k]=o;o.updateMatrixWorld(true);let bounds=new THREE.Box3().setFromObject(o);let hx=Math.max(p.x-bounds.min.x,bounds.max.x-p.x),hz=Math.max(p.z-bounds.min.z,bounds.max.z-p.z);this.colliders.push({x:p.x,z:p.z,hx,hz});if(this.software)this.contactShadow(p.x+.25,p.z+.12,hx*1.05,hz*.95,0x779758);this.approaches[k]=V(p.x,0,p.z+hz+.35);this.anchors[k]=V(p.x,bounds.max.y+.46,p.z);
  let front=this.approaches[k],roads=[-3.35,0,10.05],target=roads.reduce((a,b)=>Math.abs(b-front.z)<Math.abs(a-front.z)?b:a,roads[0]);let len=Math.max(.55,Math.abs(target-front.z));let walk=box(0xd7dacd,p.x,.076,(front.z+target)/2,1.05,.04,len);walk.userData.layer=2;this.scene.add(walk);
}

  for(let k of ['gate','notice']){let p=toWorld(places[k]),o=configure(prefab[k].clone(true));o.position.copy(p);o.scale.setScalar(1.65);this.scene.add(o);this.objects[k]=o;this.anchors[k]=p.clone().add(V(0,height[k]+.46,0));}
  // The security guard is a real conversation partner at the edge of the gate.
  this.encounterActors={};let guard=this.makeAvatar('clerk',0x467eae,2);guard.position.copy(toWorld(places.gate)).add(V(.6,0,-.54));guard.scale.setScalar(1.08);guard.rotation.y=.45;this.scene.add(guard);this.npcs.push(guard);this.encounterActors.gate=guard;
  for(let k of ['friends','senior','sports']){let p=toWorld(places[k]),bench=configure(prefab.bench.clone(true));bench.position.copy(p.clone().add(V(-.45,0,-.42)));this.scene.add(bench);
   let ch=this.makeAvatar(k==='friends'?'friend':k==='sports'?'sport':'senior',k==='friends'?0x34b5a3:0x9871db,k==='senior'?2:1);ch.scale.setScalar(1.20);ch.position.copy(p);ch.rotation.y=.6;this.scene.add(ch);this.npcs.push(ch);this.objects[k]=ch;this.anchors[k]=p.clone().add(V(0,2.35,0));
   if(k==='friends'){let pal=this.makeAvatar('sport',0xf7b843,2);pal.scale.setScalar(1.08);pal.position.copy(p.clone().add(V(.65,0,-.28)));pal.rotation.y=-.5;this.scene.add(pal);this.npcs.push(pal)}
  }
  const decorations=[[.1,1.2],[3.4,.4],[9.4,.3],[9.8,2.6],[.4,3.3],[.1,6.5],[2.3,9.8],[9.8,9.7],[8.6,6.6],[5.4,6.4],[2.2,4.2],[1.5,2.9],[5.4,.5],[0,7.8],[10,5.5],[.2,.3],[10,.1],[3,2.8],[.1,9.8],[6.8,0],[5.9,9.9]];
  for(let [x,y] of decorations){let p=toWorld({x,y}),o=configure(prefab[['tree','tree_round','tree_tall'][Math.floor((x+y)*10)%3]].clone(true));o.position.copy(p);o.scale.setScalar(1.8+((x+y)%1)*.55);this.scene.add(o);this.colliders.push({x:p.x,z:p.z,hx:.50,hz:.50});if(this.software)this.contactShadow(p.x+.25,p.z-.17,.68,.45);}
  for(let [x,y] of [[2,5],[5.9,5.2],[4,8.1],[8.8,3.6]]){let o=configure(prefab.lamp.clone(true));o.position.copy(toWorld({x,y}));this.scene.add(o)}
  let font=configure(prefab.fountain.clone(true));font.position.copy(V(0,.13,-.5));font.scale.setScalar(1.7);this.scene.add(font);this.colliders.push({x:0,z:-.5,hx:1.05,hz:1.05});
  // Off-campus forest belt and a few surrounding garden trees.
  for(let i=0;i<(this.software?22:40);i++){let side=i%4,t=-23+((i*7.1)%46),x=side<2?(side===0?-24.8:24.8):t,z=side<2?t:(side===2?-24.8:24.8);if(x<0&&Math.abs(z)<4)continue;let o=configure(prefab[['tree','tree_round','tree_tall'][i%3]].clone(true));o.position.set(x,-.5,z);o.scale.setScalar(2+(i%3)*.25);this.scene.add(o)}
  // Bicycle parking, flowerbeds, and seating around the central court.
  for(let [key,x,y] of [['bikes',2.1,1.9],['bikes',8.0,7.2],['planter',3.2,3.3],['planter',5.6,3.3],['planter',3.2,5.7],['planter',5.7,5.7],['planter',2.7,1.7],['planter',6.6,1.8],['planter',8.5,7.6],['planter',3.35,9.1],['bench',2.8,4.5],['bench',6.8,6.2]]){let o=configure(prefab[key].clone(true));o.position.copy(toWorld({x,y}));o.scale.setScalar(1.36);this.scene.add(o)}
  // Campus landmarks and props from the Blender reference-inspired collection.
  let sportP=toWorld(places.sports),stands=configure(prefab.bleachers.clone(true));stands.position.copy(sportP.clone().add(V(0,0,2.2)));stands.scale.setScalar(1.20);this.scene.add(stands);this.colliders.push({x:sportP.x,z:sportP.z+2.55,hx:2.2,hz:.6});
  for(let side of [-1,1]){let gx=sportP.x+side*3.0;for(let zz of [-.51,.51])this.scene.add(box(0xf5e8ce,gx,.45,sportP.z+zz,.057,.9,.057));this.scene.add(box(0xf5e8ce,gx,.90,sportP.z,.055,.055,1.1));}
  let stage=configure(prefab.stage.clone(true));stage.position.copy(toWorld({x:3.35,y:7.2}));stage.scale.setScalar(1.18);this.scene.add(stage);let stageP=stage.position;this.colliders.push({x:stageP.x,z:stageP.z,hx:1.52,hz:.95});
  this.shuttle=configure(prefab.shuttle.clone(true));this.shuttle.position.set(-20.4,-.54,0);this.shuttle.rotation.y=Math.PI/2;this.shuttle.scale.setScalar(1.65);this.scene.add(this.shuttle);this.shuttle.traverse(o=>{if(o.isMesh)o.userData.dynamic=true});
  for(let [key,x,y] of [['bins',2.3,5.4],['bins',6.6,3.7],['bins',8.9,8.9],['bins',9.1,2.6],['wayfinding',1.2,4.7],['wayfinding',5.7,5.4],['wayfinding',4.1,8.2],['wayfinding',7.8,2.8]]){let o=configure(prefab[key].clone(true));o.position.copy(toWorld({x,y}));o.scale.setScalar(1.3);this.scene.add(o)}
  // A football bounced between classmates, plus animated study groups.
  this.football=ball(0xfff0d4,sportP.x,.30,sportP.z,.17);this.football.userData.dynamic=true;this.scene.add(this.football);this.sportCenter=sportP;
  for(let i=0;i<(this.software?1:3);i++){let c=this.makeAvatar(i%2?'friend':'sport',i%2?0x52c2a1:0xe4bb46,i%2?1:3);c.scale.setScalar(.85);c.userData.soccer=i+1;c.position.copy(sportP.clone().add(V(-1+i*.8,0,.4)));this.scene.add(c);this.npcs.push(c)}
  // A little wandering classmate, animated independently.
  let extra=this.makeAvatar('sport',0xe4bb46,2);extra.scale.setScalar(1.08);this.scene.add(extra);extra.userData.wander=true;this.npcs.push(extra);
  for(let i=0;i<(this.software?2:5);i++){let c=this.makeAvatar(['senior','student','friend','sport','clerk'][i],0x4e9fdb,i?3:1);c.scale.setScalar(1.03);c.userData.wanderPath=i+1;this.scene.add(c);this.npcs.push(c)}
  this.water=[];for(let i=0;i<4;i++){let drop=ball(0x8df4ff,0,.6,0,.055);drop.userData.dynamic=true;this.scene.add(drop);this.water.push(drop)}
  // Quiet sky life. Clouds drift away from the central quest paths; birds flap in the sky.
  this.clouds=[];for(let i=0;i<(this.software?2:4);i++){let c=configure(prefab.cloud.clone(true));c.scale.setScalar(.85+i*.12);c.userData.base=[V(-18.6,4.7,-2.4),V(10.8,6.2,-13.5),V(22,6.6,8),V(-23,7.0,15)][i];c.position.copy(c.userData.base);c.traverse(o=>{if(o.isMesh){o.userData.dynamic=true;o.castShadow=false}});this.scene.add(c);this.clouds.push(c)}
  this.birds=[];for(let i=0;i<(this.software?2:4);i++){let b=configure(prefab.bird.clone(true));b.scale.setScalar(.82);b.traverse(o=>{if(o.isMesh){o.userData.dynamic=true;o.castShadow=false}});b.userData.wings=['LeftWing','RightWing'].map(n=>b.getObjectByName(n));this.scene.add(b);this.birds.push(b)}
  this.flags=[];for(let [x,y] of [[1.65,5.0],[4.75,1.15],[7.4,8.6]]){let f=configure(prefab.flag.clone(true));f.scale.setScalar(1.32);f.position.copy(toWorld({x,y}));let banner=f.getObjectByName('BannerMesh');if(banner){banner.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.userData.original=Float32Array.from(o.geometry.attributes.position.array);o.userData.dynamic=true;this.flags.push(o)}})}this.scene.add(f)}
  // Seated classmates at the benches; they bob or turn their heads rather than march.
  for(let i=0;i<(this.software?1:3);i++){let a=this.makeAvatar(i%2?'senior':'friend',0x68bc84);let p=toWorld([{x:2.8,y:4.5},{x:6.8,y:6.2},{x:3,y:6.25}][i]);a.position.copy(p).add(V(0,.06,.12));a.scale.setScalar(.85);a.userData.seated=true;a.userData.legs.forEach(l=>l.rotation.x=-1.35);a.rotation.y=Math.PI/2;this.scene.add(a);this.npcs.push(a)}
  this.configureCrowd();
  createCampusScenes(this);
  addCampusLandscape(this);
  addCampusDetail(this);


 }
 configureCrowd(){
  const routes=[
   [[1,5],[1,4],[4,4],[4,5]],
   [[4,5],[6,5],[6,8],[4,8]],
   [[1,8],[4,8],[4,5],[1,5]],
   [[6,4],[6,2],[4,2],[4,4]],
   [[8,8],[6,8],[6,5],[8,5]],
   [[1,5],[1,1],[4,1],[4,5]]
  ];
  let j=0;for(let n of this.npcs){let v=n.userData;if(!v.wander&&!v.wanderPath)continue;let points=routes[j++%routes.length].map(([x,y])=>toWorld({x,y})).filter(p=>!this.blocked(p.x,p.z));if(points.length<2)continue;let route=[];for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length],part=findGridPath(a,b,(x,z)=>this.blocked(x,z));route.push(...part.map(p=>V(p.x,0,p.z)))}if(route.length<2)continue;n.position.copy(points[0]);v.crowdRoute=route;v.crowdIndex=0;v.crowdSpeed=1.25+(j%3)*.19;}
 }
 walkCrowd(n,dt,t){let v=n.userData;if(!v.crowdRoute?.length)return;let target=v.crowdRoute[v.crowdIndex],delta=target.clone().sub(n.position);delta.y=0;let len=delta.length();if(len<.09){v.crowdIndex=(v.crowdIndex+1)%v.crowdRoute.length;return}let move=delta.normalize().multiplyScalar(Math.min(len,v.crowdSpeed*dt)),x=n.position.x+move.x,z=n.position.z+move.z;if(!this.blocked(x,z)){n.position.x=x;n.position.z=z;n.rotation.y=Math.atan2(move.x,move.z);v.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*.009+i*Math.PI)*.45);v.arms.forEach((a,i)=>a.rotation.x=-Math.sin(t*.009+i*Math.PI)*.36)}else{v.crowdIndex=(v.crowdIndex+1)%v.crowdRoute.length}}
 contactShadow(x,z,rx,rz,col=0x527b4a){for(let i=0;i<8;i++){let g=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:0x385740,side:THREE.DoubleSide,transparent:true,opacity:.028,depthWrite:false}));g.rotation.x=-Math.PI/2;g.position.set(x+.065*i,.106+i*.0003,z-.045*i);let a=1.01+i*.065;g.scale.set(rx*a,rz*a,1);g.userData.layer=2;this.scene.add(g)}}
 makeAvatar(kind,color,style=0){const tpl=this.prefabs?.['avatar_'+kind];if(!tpl)return character(color,style);let root=tpl.clone(true),body=root.getObjectByName('BodyBob'),arms=['LeftArm','RightArm'].map(n=>root.getObjectByName(n)),legs=['LeftLeg','RightLeg'].map(n=>root.getObjectByName(n));if(!body||arms.some(x=>!x)||legs.some(x=>!x))return character(color,style);root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.dynamic=true}});root.userData={body,arms,legs,head:root.getObjectByName('HeadRig'),phase:Math.random()*6.28,avatarKind:kind};prepareAvatarExpression(root,kind);return root}
 enterOffice(k){
  if(this.roomScene&&this.roomKey===k)return;
  if(!this.ready||!['faculty','hod','accounts','coordinator','registrar','library','copy','canteen','hostel','lecture','union'].includes(k))return;
  let name=k==='library'?'interior_library':k==='copy'?'interior_copy':k==='canteen'||k==='hostel'||k==='union'?'interior_canteen':['faculty','hod','coordinator','accounts','registrar'].includes(k)?'interior_'+k:'interior_office';
  let room=new THREE.Scene();room.userData.room=true;room.background=new THREE.Color(0x234b40);
  room.add(new THREE.HemisphereLight(0xffeec9,0x97a276,2.5));let sun=new THREE.DirectionalLight(0xffe3bd,2.7);sun.position.set(3,8,6);room.add(sun);
  let asset=this.prefabs[name].clone(true);asset.traverse(o=>{if(o.isMesh){let n=(o.name+' '+(o.parent?.name||'')).toLowerCase();if(/cutaway|parquet|floor.tile|back.wall|side.wall/.test(n))o.userData.layer=/floor.tile/.test(n)?1:0;else o.userData.layer=2}});room.add(asset);
  let player=this.makeAvatar('student',0xef6746),person=this.makeAvatar(k==='hostel'?'senior':['faculty','coordinator','library'].includes(k)?'faculty':'clerk',k==='hod'?0xa780d3:0x467eae,2);player.position.set(.55,.12,-1.15);player.rotation.y=-.35;person.position.set(-.94,.12,.70);person.rotation.y=2.55;for(let actor of [player,person])actor.traverse(o=>{if(o.isMesh)o.userData.layer=2});room.add(player,person);
  this.roomScene=room;this.roomKey=k;this.roomNPC=person;this.roomPlayer=player;this.path=[];this.target=null;this.destination.visible=false;this.pathDots.visible=false;this.el.classList.add('inside');this.renderer.invalidate?.();
  this.roomCamera=new THREE.OrthographicCamera(-5.6,5.6,3.5,-3.5,.1,60);this.roomCamera.position.set(8,9,-10);this.roomCamera.lookAt(0,.45,0);
 }
 exitOffice(){endEncounter(this);if(!this.roomScene)return;this.roomScene=null;this.roomKey=null;this.roomNPC=null;this.roomPlayer=null;this.el.classList.remove('inside');this.renderer.invalidate?.();}
 approach(k){if(this.approaches[k])return this.approaches[k].clone();let pos=toWorld(places[k]);if(buildings.includes(k))pos.z+=2.0;else if(k==='friends'||k==='senior'||k==='sports')pos.z+=1.05;else if(k==='notice')pos.z+=.6;return pos}
 reset(){this.exitOffice();this.pathDots.visible=false;this.follow=true;this.pan.set(0,0,0);this.zoom=1.25;this.resize();this.player?.position.copy(toWorld(places.gate));this.path=[];this.target=null;this.near=null;this.distance=0;this.destination&&(this.destination.visible=false);this.keys={};this.touch={x:0,z:0};this.camTarget.copy(this.follow?(this.player?.position||V()):V());}
 blocked(x,z){return blocked(x,z,this.colliders,18.6)}
 pathTo(goal){return findGridPath(this.player.position,goal,(x,z)=>this.blocked(x,z)).map(p=>V(p.x,0,p.z))}
 go(k){if(!this.ready||!this.canMove())return;this.moveTo(this.approach(k),k)}
 moveTo(goal,k=null){if(this.blocked(goal.x,goal.z)){if(!k)return}this.path=this.pathTo(goal);this.target=k;if(this.path.length){this.pan.set(0,0,0);this.destination.visible=true;this.destination.position.copy(goal).add(V(0,.12,0));this.pathDots.clear();let from=this.player.position.clone();for(let to of this.path){let d=from.distanceTo(to),n=Math.min(20,Math.floor(d/.72));for(let i=1;i<=n;i++){let p=from.clone().lerp(to,i/(n+1));let dot=new THREE.Mesh(this.pathDotGeo,this.pathDotMat);dot.rotation.x=-Math.PI/2;dot.position.set(p.x,.15,p.z);dot.userData.dynamic=true;this.pathDots.add(dot)}from=to}
 this.pathDots.visible=true}}
 interact(){if(!this.canMove())return;if(this.near){this.path=[];this.target=null;this.destination.visible=false;this.pathDots.visible=false;this.onArrive(this.near)}}
 rotate(d){this.angle+=d*Math.PI/4}
 toggleQuality(){this.quality=this.quality==='pixel'?'crisp':'pixel';this.el.classList.toggle('crisp',this.quality==='crisp');this.resize();return this.quality}
 setZoom(d){this.zoom=Math.min(2.1,Math.max(.65,this.zoom+d));this.resize()}
 toggleFollow(){this.follow=!this.follow;this.pan.set(0,0,0);this.zoom=this.follow?1.25:.72;this.resize();return this.follow}
 resize(){if(!this.renderer)return;let w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h)return;let scale=this.quality==='crisp'?(this.software?Math.min(.90,1200/w):Math.min(1,1600/w)):Math.min(.70,900/w);this.renderer.setSize(Math.max(360,Math.round(w*scale)),Math.max(220,Math.round(h*scale)),false);let a=w/h,view=13.8/this.zoom;this.camera.left=-view*a;this.camera.right=view*a;this.camera.top=view;this.camera.bottom=-view;this.camera.updateProjectionMatrix()}
 setupControls(){
  let keys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
  addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(keys.includes(k)&&this.canMove()){e.preventDefault();this.keys[k]=true;}if((k==='e'||(k==='enter'&&!(e.target instanceof HTMLButtonElement)))&&this.canMove()){e.preventDefault();this.interact()}})
  addEventListener('keyup',e=>{delete this.keys[e.key.toLowerCase()]});addEventListener('blur',()=>{this.keys={};this.touch={x:0,z:0}});
  const canvas=this.renderer.domElement;let lastHover=0,drag=null;
  const projectPointer=(e)=>{const r=canvas.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.raycaster.setFromCamera(this.pointer,this.camera)};
  canvas.addEventListener('pointerdown',e=>{if(!this.ready||!this.canMove()||e.button!==0)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId)
  });
  canvas.addEventListener('pointermove',e=>{
   if(drag&&drag.id===e.pointerId){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;
    if(drag.moved){const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY,pixel=2*13.8/this.zoom/Math.max(1,this.el.clientHeight);
     const right=V(Math.cos(this.angle),0,-Math.sin(this.angle)),down=V(Math.sin(this.angle),0,Math.cos(this.angle));
     this.pan.addScaledVector(right,-dx*pixel).addScaledVector(down,-dy*pixel*1.70);
     const origin=this.follow?this.player.position.clone().multiplyScalar(.70):V();
     this.pan.x=THREE.MathUtils.clamp(this.pan.x,-20-origin.x,20-origin.x);this.pan.z=THREE.MathUtils.clamp(this.pan.z,-20-origin.z,20-origin.z);
     this.dragging=true;canvas.style.cursor='grabbing';this.renderer.invalidate?.()
    }drag.lastX=e.clientX;drag.lastY=e.clientY;return
   }
   if(e.pointerType!=='mouse'||!this.ready||!this.canMove()||performance.now()-lastHover<120)return;
   lastHover=performance.now();projectPointer(e);canvas.style.cursor=this.raycaster.intersectObjects(Object.values(this.objects),true).length?'pointer':'grab'
  });
  const stopDrag=e=>{if(!drag||drag.id!==e.pointerId)return;const moved=drag.moved;drag=null;this.dragging=false;canvas.style.cursor='grab';if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
   if(moved||e.type==='pointercancel'||!this.ready||!this.canMove())return;
   projectPointer(e);const roots=Object.values(this.objects),hit=this.raycaster.intersectObjects(roots,true)[0];
   if(hit){let node=hit.object;while(node&&!roots.includes(node))node=node.parent;if(node){const k=Object.keys(this.objects).find(key=>this.objects[key]===node);if(k){if(this.near===k)this.interact();else this.go(k);return}}}
   let p=V();if(this.raycaster.ray.intersectPlane(this.flat,p))this.moveTo(p)
  };
  canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
  this.renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();this.setZoom(e.deltaY>0?-.12:.12)},{passive:false});
 }
 screenInput(){
  let x=(this.keys.d||this.keys.arrowright?1:0)-(this.keys.a||this.keys.arrowleft?1:0)+this.touch.x;let z=(this.keys.s||this.keys.arrowdown?1:0)-(this.keys.w||this.keys.arrowup?1:0)+this.touch.z;let right=V(Math.cos(this.angle),0,-Math.sin(this.angle)),down=V(Math.sin(this.angle),0,Math.cos(this.angle));let v=right.multiplyScalar(x).add(down.multiplyScalar(z));if(v.length()>1)v.normalize();return v
 }
 loop(t){
  if(!this.renderer||this.disposed||document.body.classList.contains('playing-intro'))return;let dt=Math.min(.16,(t-this.last)/1000||.016);this.last=t;
  if(this.roomScene){let a=this.el.clientWidth/this.el.clientHeight,range=4.45;this.roomCamera.left=-range*a;this.roomCamera.right=range*a;this.roomCamera.top=range;this.roomCamera.bottom=-range;this.roomCamera.updateProjectionMatrix();this.roomNPC.userData.body.position.y=Math.sin(t*.002)*.025;this.roomPlayer.userData.body.position.y=Math.sin(t*.0023)*.018;if(renderEncounter(this,t,dt))return;this.renderer.render(this.roomScene,this.roomCamera);return}
  let p=this.player?.position;if(!p)return;
  let move=V(),active=this.ready&&this.canMove();
  if(active){let direct=this.screenInput();if(direct.lengthSq()>.01){this.pan.set(0,0,0);this.path=[];this.target=null;this.destination.visible=false;this.pathDots.visible=false;move=direct}
   else if(this.path.length){let step=this.path[0],v=step.clone().sub(p);v.y=0;if(v.length()<.18){this.path.shift();if(!this.path.length){this.destination.visible=false;this.pathDots.visible=false;let k=this.target;this.target=null;if(k){this.near=k;this.onNearby(k);this.onArrive(k)}}}else move=v.normalize()}
  }
  let moving=move.lengthSq()>.01;if(moving){let speed=6.6,maxStep=speed*dt;if(this.path.length)maxStep=Math.min(maxStep,p.distanceTo(this.path[0]));let dx=move.x*maxStep,dz=move.z*maxStep,old=p.clone(),sub=Math.max(1,Math.ceil(maxStep/.15));for(let j=0;j<sub;j++){if(!this.blocked(p.x+dx/sub,p.z))p.x+=dx/sub;if(!this.blocked(p.x,p.z+dz/sub))p.z+=dz/sub;}let delta=p.distanceTo(old);this.distance+=delta;if(delta>.0001){this.onMove(delta);let ang=Math.atan2(move.x,move.z),diff=Math.atan2(Math.sin(ang-this.player.rotation.y),Math.cos(ang-this.player.rotation.y));this.player.rotation.y+=diff*Math.min(1,dt*13)}} 
  this.walkPhase+=dt*(moving?10:2.1);let phase=this.walkPhase;this.player.userData.body.position.y=moving?Math.abs(Math.sin(phase))*0.047:Math.sin(phase)*0.012;this.player.userData.legs.forEach((l,i)=>l.rotation.x=moving?Math.sin(phase+i*Math.PI)*.65:THREE.MathUtils.lerp(l.rotation.x,0,.15));this.player.userData.arms.forEach((a,i)=>a.rotation.x=moving?-Math.sin(phase+i*Math.PI)*.5:THREE.MathUtils.lerp(a.rotation.x,0,.12));
  for(let n of this.npcs){let v=n.userData;let f=t*.002+v.phase;v.body.position.y=(v.seated?-.18:0)+Math.sin(f)*.014;if(v.head){v.head.rotation.y=Math.sin(f*.54)*.11;v.head.rotation.x=Math.sin(f*.72)*.035}v.arms.forEach((a,i)=>a.rotation.z=Math.sin(f+i)*.07);if(v.wander||v.wanderPath)this.walkCrowd(n,dt,t);
  if(v.soccer){let f3=t*.0012+v.soccer*1.6;n.position.x=this.sportCenter.x+Math.sin(f3)*1.7;n.position.z=this.sportCenter.z+Math.cos(f3)*.8;n.rotation.y=f3;v.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*.008+i*Math.PI)*.48)}
  }
  animateCampusScenes(this,t);
  if(this.football){let f=t*.0015;this.football.position.set(this.sportCenter.x+Math.sin(f)*1.65,.22+Math.abs(Math.cos(f*2))*.26,this.sportCenter.z+Math.cos(f)*.75);this.football.rotation.x=f}
  if(this.clouds)for(let i=0;i<this.clouds.length;i++){let c=this.clouds[i],b=c.userData.base;let f=t*.00004+i*2;c.position.set(b.x+Math.sin(f)*3.0,b.y+Math.sin(f*.7)*.14,b.z+Math.cos(f)*1.6);c.rotation.y=.17*Math.sin(f*.5)}
  if(this.birds)for(let i=0;i<this.birds.length;i++){let b=this.birds[i],f=t*.00045+i*1.75;b.position.set(Math.cos(f)*15+Math.sin(f*.45)*2,4.3+i*.44+Math.sin(f*2)*.25,Math.sin(f)*13);b.rotation.y=-f;let wings=b.userData.wings||[];wings.forEach((w,j)=>{if(w)w.rotation.z=Math.sin(t*.011+i)*(j?-.65:.65)})}
  if(this.flags)for(let o of this.flags){let p=o.geometry.attributes.position,base=o.userData.original;for(let i=0;i<p.count;i++){let x=base[i*3];p.array[i*3+2]=base[i*3+2]+Math.sin(t*.003+x*8)*Math.max(0,x)*.09}p.needsUpdate=true;if(!this.software)o.geometry.computeVertexNormals()}
  if(this.shuttle){let f=(t*.000055)%4,q=f%1,a=20.4;let segment=Math.floor(f);if(segment===0){this.shuttle.position.set(-a,-.54,-a+2*a*q);this.shuttle.rotation.y=-Math.PI/2}else if(segment===1){this.shuttle.position.set(-a+2*a*q,-.54,a);this.shuttle.rotation.y=0}else if(segment===2){this.shuttle.position.set(a,-.54,a-2*a*q);this.shuttle.rotation.y=Math.PI/2}else{this.shuttle.position.set(a-2*a*q,-.54,-a);this.shuttle.rotation.y=Math.PI}}
  if(this.near&&this.objects[this.near]?.userData?.arms){let actor=this.objects[this.near];actor.userData.arms[0].rotation.z=-.7+Math.sin(t*.005)*.26}

  if(this.water)for(let i=0;i<this.water.length;i++){let d=this.water[i],f=((t*.001+i*.22)%1);d.position.set(Math.cos(i*1.57)*f*.32,.65+Math.sin(f*Math.PI)*.46,-.5+Math.sin(i*1.57)*f*.32)}
  this.ring.position.set(p.x,.12,p.z);
  const anchor=this.lead?this.anchors[this.lead]:null;let show=!!anchor&&this.near!==this.lead&&this.ready;
  this.leadBeacon.visible=show;this.leadRing.visible=show;
  if(show){let a=this.approach(this.lead);this.leadRing.position.set(a.x,.14,a.z);this.leadBeacon.position.copy(anchor).add(V(0,.55+Math.sin(t*.003)*.18,0));this.leadBeacon.rotation.y=t*.0015;}

  let nearest=null,min=1.30;for(let k in places){let d=p.distanceTo(this.approach(k));if(d<min){min=d;nearest=k}}
  if(nearest!==this.near){this.near=nearest;this.onNearby(nearest)}
  const target=(this.follow?p.clone().multiplyScalar(.70):V()).add(this.pan);target.y=.4;if(this.dragging)this.camTarget.copy(target);else if(this.software){if(!this.follow||this.pan.lengthSq()>.001)this.camTarget.copy(target);else if(this.camTarget.distanceTo(target)>1.5)this.camTarget.copy(target)}else this.camTarget.lerp(target,1-Math.exp(-dt*4));let pos=this.camTarget.clone().add(V(Math.sin(this.angle)*24,23,Math.cos(this.angle)*24));this.camera.position.copy(pos);this.camera.lookAt(this.camTarget);this.camera.updateMatrixWorld();
  if(renderEncounter(this,t,dt))return;
  this.renderer.render(this.scene,this.camera);
  const edge=document.getElementById('edgeHint');if(edge){let a=show?anchor.clone().project(this.camera):null;let off=a&&(Math.abs(a.x)>.92||Math.abs(a.y)>.86);edge.classList.toggle('visible',!!off);if(off){let x=Math.max(-.90,Math.min(.90,a.x)),y=Math.max(-.84,Math.min(.84,a.y));edge.style.left=((x+1)/2*this.el.clientWidth)+'px';edge.style.top=((1-y)/2*this.el.clientHeight)+'px';edge.textContent='➤';edge.style.transform='translate(-50%,-50%) rotate('+Math.atan2(-a.y,a.x)+'rad)';}}

  if(!this.software||!this.labelUpdate||t-this.labelUpdate>110){this.updateLabels();this.labelUpdate=t}const you=document.getElementById('you');if(you){let v=p.clone().add(V(0,1.7,0)).project(this.camera);let px=Math.round((v.x+1)/2*this.el.clientWidth),py=Math.round((1-v.y)/2*this.el.clientHeight);if(you.dataset.x!==String(px)){you.dataset.x=px;you.style.left=px+'px'}if(you.dataset.y!==String(py)){you.dataset.y=py;you.style.top=py+'px'}you.style.visibility=this.ready?'visible':'hidden'}
 }
 setTime(minutes){if(!this.sun)return;let f=Math.max(0,Math.min(1,(minutes-540)/225));this.sun.color.setHex(f<.4?0xffeac9:0xfff1dc);this.sun.intensity=2.22+f*.35}
 setLead(k){this.lead=k||null}
 updateLabels(){if(!this.ready)return;let w=this.el.clientWidth,h=this.el.clientHeight;for(let k in this.anchors){let a=this.anchors[k].clone().project(this.camera),b=document.getElementById('m-'+k);if(!b)continue;b.style.left=((a.x+1)/2*w)+'px';b.style.top=((1-a.y)/2*h)+'px';b.style.visibility=(Math.abs(a.x)>1.03||Math.abs(a.y)>1.07)?'hidden':'visible';b.classList.toggle('near',this.near===k)}}
}
