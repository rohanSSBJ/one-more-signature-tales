/* Original landscaped open spaces for the 3D campus. The geometry is shared by
   WebGL and the CPU fallback, so the gardens aren't an image or an overlay. */
import * as THREE from 'three';

const TAU=Math.PI*2, V=(x,y,z)=>new THREE.Vector3(x,y,z);
const P={limestone:0xe3e0ce,stoneEdge:0xc3c8b9,ivory:0xeee9d7,slate:0x95a9a6,brick:0xb78468,brickPale:0xd7aa88,soil:0x74523c,leafDark:0x3e7841,leafLight:0x79aa4a,leafMid:0x568f43,grass:0x84b84f,rose:0xf18d79,marigold:0xf8bb56,cream:0xffefd1,teal:0x448b86,metal:0x3e5357,wood:0xb97d48};
const deterministic=i=>{let n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)};

export function addCampusLandscape(world){
  const group=new THREE.Group();group.name='Campus landscaping and real-life props';world.scene.add(group);
  const cpu=!!world.software,B= new THREE.BoxGeometry(1,1,1), C=new THREE.CylinderGeometry(1,1,1, cpu?8:12), CONE=new THREE.CylinderGeometry(.05,1,1,cpu?6:10), SP=new THREE.IcosahedronGeometry(1,cpu?0:1), FL=new THREE.IcosahedronGeometry(1,0);
  const batches=new Map(),dummy=new THREE.Object3D(), color=new THREE.Color();
  function inst(g,c,x,y,z,sx,sy,sz,rot=0,layer=3,rx=0,rz=0){
    let key=g.uuid+'|'+layer,entry=batches.get(key);if(!entry)batches.set(key,entry={g,layer,items:[]});entry.items.push([c,x,y,z,sx,sy,sz,rot,rx,rz]);
  }
  const box=(c,x,y,z,w,h,d,r=0,l=3)=>inst(B,c,x,y,z,w,h,d,r,l);
  const ball=(c,x,y,z,w,h,d,r=0)=>inst(SP,c,x,y,z,w,h,d,r);
  const cyl=(c,x,y,z,r,h,rz=0,rx=0)=>inst(C,c,x,y,z,r,h,r,0,3,rx,rz);
  function roundShape(w,d,r){let s=new THREE.Shape(),x=-w/2,y=-d/2;r=Math.min(r,w/2,d/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
  function rounded(c,x,z,w,d,r,y=.14,h=.015){const g=new THREE.ExtrudeGeometry(roundShape(w,d,r),{depth:h,bevelEnabled:false,curveSegments:cpu?3:6});let mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:.93}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.castShadow=h>.09;mesh.userData.layer=h>.06?3:2;group.add(mesh);return mesh;}
  function ring(c,x,z,inner,outer,y=.15,segments=48){let g=new THREE.RingGeometry(inner,outer,cpu?Math.min(segments,32):segments);let m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:.91,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.x=-Math.PI/2;m.receiveShadow=true;m.userData.layer=2;group.add(m);return m;}
  // Practical clearance check: treat any building, fountain, and tree root as occupied.
  const actorClear=(x,z,w,d)=>!(world.campusVignettes||[]).some(v=>Math.abs(v.group.position.x-x)<w/2+1.05&&Math.abs(v.group.position.z-z)<d/2+1.05);
  const safe=(x,z,w,d)=>actorClear(x,z,w,d)&&[-.5,0,.5].every(a=>[-.5,0,.5].every(b=>!world.blocked(x+w*a,z+d*b)));
  const pathsX=[-13.4,-3.35,3.35],pathsZ=[-3.35,0,10.05];
  const gardenClear=(x,z,w,d)=>safe(x,z,w,d)&&pathsX.every(a=>Math.abs(a-x)>w/2+1.05)&&pathsZ.every(a=>Math.abs(a-z)>d/2+1.05);
  function flower(x,z,i,s=.9){const c=[P.marigold,P.cream,P.rose,0xe65e73][i%4];let h=(.18+.12*deterministic(i+99))*s;cyl(P.leafMid,x,.30+h/2,z,.016*s,h);inst(FL,c,x,.31+h,z,.084*s,.063*s,.084*s);inst(FL,P.leafDark,x+.06*s,.33+h*.4,z,.07*s,.028*s,.025*s,.42);}
  function shrub(x,z,i,s=.5){ball([P.leafDark,P.leafMid,P.leafLight][i%3],x,.24+s*.52,z,s*.93,s*.78,s*.85,i*.17);ball(P.leafLight,x-.17*s,.28+s*.80,z+.10*s,s*.60,s*.58,s*.53,i*.54);}
  function bed(x,z,w,d,i,density=1){
    if(!gardenClear(x,z,w,d))return false;
    rounded(P.stoneEdge,x,z,w,d,.40,.055,.18);rounded(P.soil,x,z,w-.16,d-.16,.28,.234,.015);
    let count=Math.max(3,Math.floor(w*2.8*density));for(let j=0;j<count;j++){
      let t=(j+.5)/count,xx=x+(t-.5)*(w-.35),zz=z+(j%2?-.16:.16)*Math.min(1.4,d);
      shrub(xx,zz,i+j,.27+.11*deterministic(j+i));
      if(!cpu||j%2===0)flower(xx+.08,zz+.23,i*17+j,.9);
      if(d>.95)flower(xx-.15,zz-.24,i*9+j,.8);
    }return true;
  }
  // Grand entrance: deliberately designed, patterned sandstone vestibule with
  // low garden beds either side. Paving never changes pathfinding.
  rounded(P.limestone,-13.4,0,7.4,3.12,.50,.126,.022);
  rounded(P.slate,-13.4,0,6.86,2.72,.43,.149,.008);
  rounded(0xd3d8cf,-13.4,0,6.57,2.42,.38,.158,.008);
  for(let k=0;k<10;k++)box(0xaeb8ad,-16.37+k*.66,.173,0,.025,.008,2.38,0,2);
  for(let side of [-1,1]){
    box(P.ivory,-13.4,.175,side*1.06,6.30,.009,.14,0,2);
    for(let x of [-16.0,-10.9]){
      if(safe(x,side*1.84,.56,.56)){cyl(P.limestone,x,.23,side*1.84,.28,.19);cyl(P.brick,x,.45,side*1.84,.245,.27);ball(P.leafDark,x,.72,side*1.84,.30,.33,.30);ball(P.leafLight,x-.11,.91,side*1.84,.20,.19,.22);}
    }
  }
  // A mosaic medallion around the central fountain, with sunburst paving.
  // The broad annulus makes a campus focal point at a glance from any camera.
  ring(P.brickPale,0,-.5,1.08,2.45,.151);ring(P.limestone,0,-.5,1.18,2.35,.157);ring(P.slate,0,-.5,2.12,2.27,.166);ring(P.ivory,0,-.5,1.27,1.41,.166);
  for(let i=0;i<24;i++){let a=i*TAU/24,x=Math.sin(a)*1.76,z=-.5+Math.cos(a)*1.76;box(i%2?0xc1bbb0:0xd5c9b7,x,.172,z,.024,.008,.76,a,2);}
  // Sloping edge beds and curved planted islands between offices, never on primary paths.
  let candidates=[[-15.65,-2.7,2.20,.94],[-15.7,2.62,2.28,.95],[-10.6,2.78,2.42,1.04],[-8.3,3.9,1.68,1.14],[-6.0,3.25,1.94,1.35],[-6.0,-5.55,1.87,1.02],[-1.35,4.25,2.24,1.15],[-.4,7.3,2.65,1.15],[6.0,2.2,1.72,.94],[11.68,4.28,2.02,1.17],[13.75,6.35,2.10,.95],[15.45,-4.8,2.22,1.05],[8.4,-7.2,2.0,1.2],[-5.95,-16.6,2.65,1.08],[1.0,-16.6,2.1,1.1],[-8.0,12.95,2.6,1.18],[-15.6,14.2,2.12,1.2],[2.0,16.9,2.0,1.0]];
  let actualBeds=0;candidates.forEach((a,i)=>{if(bed(...a,i+12,cpu?.78:1.05))actualBeds++});
  // Lush hedges in the thin perimeter strip outside the usable path network.
  for(let side of [-1,1])for(let i=0;i<(cpu?10:18);i++){
    let v=-16.1+i*32.2/(cpu?9:17);if(side<0&&Math.abs(v)<2)continue;
    let x=v,z=side*17.8;if(!world.blocked(x,z))shrub(x,z,32+i,.42);
    x=side*17.75;z=v;if(!(side<0&&Math.abs(z)<2.5)&&!world.blocked(x,z))shrub(x,z,68+i,.43);
  }
  // Little benches: stone legs and wood slats, with stainless bin next to each.
  function bench(x,z,angle=0){if(!safe(x,z,1.45,.78))return;const tx=(a,b)=>[x+Math.cos(angle)*a+Math.sin(angle)*b,z-Math.sin(angle)*a+Math.cos(angle)*b];
    function b(c,a,y,d,w,h,l){let [xx,zz]=tx(a,d);box(c,xx,y,zz,w,h,l,angle)}
    for(let side of [-1,1]){b(P.stoneEdge,side*.57,.30,0,.17,.53,.43);b(P.metal,side*.57,.65,-.17,.055,.41,.07)}
    for(let j=0;j<4;j++)b(P.wood,0,.60,-.15+j*.10,1.5,.075,.082);
    for(let j=0;j<3;j++)b(j%2?0xb87e4c:P.wood,0,.74+j*.105,-.21,1.50,.078,.066);
    let [xx,zz]=tx(.95,-.20);cyl(P.teal,xx,.29,zz,.16,.53);cyl(P.metal,xx,.575,zz,.18,.06);
  }
  bench(-8.1,-1.77,.04);bench(-5.25,5.5,Math.PI/2);bench(9.1,6.8,Math.PI/2);bench(-7.4,13.22,Math.PI/2);
  // Common hangout: tea-and-snack counter, patterned pavement and round cafe tables.
  // Tiny details: stack of cups, kettle spout/handle, striped sunshade, snack jars.
  let teaX=10.5,teaZ=-6.2;
  if(!safe(teaX,teaZ,2.4,1.65)){teaX=11.8;teaZ=-7.25;}
  const teaPlaced=safe(teaX,teaZ,2.4,1.65);
  if(teaPlaced){
    rounded(P.brickPale,teaX,teaZ,3.45,2.78,.35,.126,.018);rounded(P.limestone,teaX,teaZ,3.18,2.51,.3,.146,.015);
    for(let i=0;i<5;i++)box(0xc8bca1,teaX-1.3+i*.65,.168,teaZ,.025,.006,2.40,0,2);
    box(0xaf6f45,teaX,.49,teaZ-.18,1.55,.83,.71);box(P.ivory,teaX,.94,teaZ-.18,1.80,.085,.91);
    // Painted front panels and hand-made wood trim.
    for(let i=0;i<3;i++)box(i===1?P.marigold:P.teal,teaX-.48+i*.48,.53,teaZ+.19,.38,.42,.026);
    for(let side of [-1,1])for(let z of [-.44,.19]){box(P.wood,teaX+side*.81,1.45,teaZ+z,.07,1.04,.07);}
    for(let j=0;j<9;j++){let x=teaX-.91+j*.225;box(j%2?P.cream:0xb95642,x,1.99,teaZ-.12,.226,.085,1.22,0);box(j%2?P.cream:0xb95642,x,1.91,teaZ+.49,.226,.18,.055);}
    const kx=teaX-.46,kz=teaZ-.14;cyl(0xadb8b8,kx,1.11,kz,.155,.30);ball(0xbdc8c7,kx,1.27,kz,.155,.065,.15);ball(P.metal,kx,1.36,kz,.045,.045,.045);inst(C,0xbfc8c7,kx-.19,1.17,kz,.032,.23,.032,0,3,0,-.94);
    let handle=new THREE.Mesh(new THREE.TorusGeometry(.125,.022,6,12),new THREE.MeshStandardMaterial({color:P.metal,roughness:.68}));handle.rotation.y=Math.PI/2;handle.position.set(kx+.145,1.14,kz);group.add(handle);
    for(let i=0;i<4;i++){let x=teaX-.07+i*.12;cyl(P.cream,x,1.03,teaZ+.13,.047,.15);cyl(0x936448,x,1.108,teaZ+.13,.038,.012)}
    for(let i=0;i<2;i++){let x=teaX+.45+i*.19;cyl(i?0xcba35c:0xcb855a,x,1.12,teaZ-.18,.079,.28);cyl(P.metal,x,1.273,teaZ-.18,.087,.045)}
  }
  function cafeTable(x,z){if(!safe(x,z,1.65,1.65))return false;rounded(P.limestone,x,z,1.85,1.85,.76,.127,.016);cyl(P.metal,x,.38,z,.075,.71);cyl(P.wood,x,.765,z,.39,.08);cyl(P.metal,x,.135,z,.20,.095);
    for(let i=0;i<3;i++){let a=i*TAU/3,xx=x+Math.sin(a)*.62,zz=z+Math.cos(a)*.62;cyl(P.metal,xx,.29,zz,.065,.39);cyl(i%2?P.teal:P.brick,xx,.50,zz,.20,.08)}
    let a=x+.12,b=z-.08;cyl(P.cream,a,.85,b,.046,.085);cyl(0xa46339,a,.898,b,.037,.01);
    cyl(P.metal,x,1.54,z,.036,1.50);
    // A striped fabric umbrella, genuine polygonal canopy.
    let n=cpu?8:12,positions=[];for(let i=0;i<n;i++){let a=i*TAU/n,b=(i+1)*TAU/n;positions.push(x,2.34,z,x+Math.cos(a)*.80,1.95,z+Math.sin(a)*.80,x+Math.cos(b)*.80,1.95,z+Math.sin(b)*.80);}
    // CPU renderer doesn't use per-vertex color, so use small material-specific sectors instead.
    for(let i=0;i<n;i++){let gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(positions.slice(i*9,i*9+9),3));gg.computeVertexNormals();let m=new THREE.Mesh(gg,new THREE.MeshStandardMaterial({color:i%2?P.cream:P.teal,side:THREE.DoubleSide,roughness:1}));m.castShadow=true;group.add(m)}return true;
  }
  cafeTable(13.2,-4.4);if(!cpu)cafeTable(9.8,-9.1);
  // Render-friendly campus scooters at the parking edge, including mirrors and lamps.
  function scooter(x,z,a,c){if(!safe(x,z,.95,.60))return false;function tr(dx,dz){return[x+Math.cos(a)*dx+Math.sin(a)*dz,z-Math.sin(a)*dx+Math.cos(a)*dz]};function part(g,col,dx,y,dz,w,h,d,rx=0,rz=0){let [xx,zz]=tr(dx,dz);inst(g,col,xx,y,zz,w,h,d,a,3,rx,rz)}
    for(let dz of [-.37,.38]){part(C,0x2d3235,0,.23,dz,.205,.11,.205,0,Math.PI/2);part(C,0xc3caca,.062,.23,dz,.10,.035,.10,0,Math.PI/2)}
    part(SP,c,0,.48,.13,.205,.24,.37);part(B,0x343a3c,0,.35,-.13,.26,.07,.40);part(B,0x292b34,0,.70,.16,.26,.13,.42);part(B,c,0,.60,-.35,.25,.38,.14,.10);part(B,0xc0d0cc,0,.83,-.42,.065,.36,.07,.13);part(B,0x2e363a,0,1.01,-.42,.49,.065,.07);part(SP,P.cream,0,.93,-.485,.10,.09,.036);part(B,0xcc4d40,0,.57,.47,.16,.07,.03);for(let s of [-1,1]){part(B,P.metal,s*.19,1.10,-.42,.025,.19,.025,0,s*.22);part(SP,0xb6cfc9,s*.24,1.20,-.42,.09,.055,.025)}return true
  }
  // Marked two-wheeler stand: light markings on a rounded hardstanding.
  const park=[[-10.25,4.95],[-15.2,6.6],[-10.35,9.3],[-15.2,9.3]].find(([x,z])=>safe(x,z,2.7,2));
  if(park){const [px,pz]=park;rounded(0xbac5bd,px,pz,2.70,2.00,.18,.132,.023);
  for(let i=0;i<4;i++)box(P.cream,px-1.19+i*.80,.162,pz,.035,.007,1.55,0,2);
  scooter(px-.8,pz,-.13,0xb45a52);scooter(px,pz,-.14,0x4d9296);scooter(px+.8,pz,-.13,0xe2aa54);}
  // Sports lawn: alternating freshly mowed strips, regulation-style goal area
  // markings, and corner pennants make this read as a proper football pitch.
  const sx=9.38,sz=15.41;
  for(let i=0;i<8;i++)box(i%2?0x80b34b:0x76a945,sx-2.8+i*.8,.154,sz,.80,.005,3.56,0,2);
  for(let side of [-1,1]){
    let x=sx+side*2.84;
    box(P.cream,x,.176,sz-.72,.55,.009,.035,0,2);
    box(P.cream,x,.176,sz+.72,.55,.009,.035,0,2);
    box(P.cream,sx+side*2.57,.176,sz,.035,.009,1.47,0,2);
    box(P.cream,sx+side*2.28,.176,sz,.055,.009,.055,0,2);
    for(let y of [-1.76,1.76]){
      const fx=sx+side*3.04,fz=sz+y;cyl(P.metal,fx,.34,fz,.018,.48);box(P.marigold,fx+side*.11,.53,fz,.20,.12,.026,0);
    }
  }
  // Flush all repeated objects as a few static instanced meshes; preserves both
  // the campus's detailed silhouette and the software renderer's low overhead.
  let instances=0;
  for(let entry of batches.values()){
    let mesh=new THREE.InstancedMesh(entry.g,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),entry.items.length);mesh.userData.layer=entry.layer;mesh.castShadow=entry.layer===3;mesh.receiveShadow=true;
    for(let i=0;i<entry.items.length;i++){let [c,x,y,z,sx,sy,sz,r,rx,rz]=entry.items[i];dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,r,rz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setHex(c));}
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);instances+=entry.items.length;
  }
  world.landscape=group;world.landscapeStats={beds:actualBeds,teaStall:teaPlaced,instances,meshes:group.children.length};
  return group;
}
