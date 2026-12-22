"""Original modular chibi characters. Joint empties are animated live in Three.js."""
import bpy, os, math
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
def mat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.8;return m
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def group(name,pos=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=pos
 if parent:o.parent=parent
 return o
def link(o,m,parent=None):
 o.data.materials.append(m)
 if parent:
  bpy.context.view_layer.update();mx=o.matrix_world.copy();o.parent=parent;o.matrix_world=mx
 for poly in o.data.polygons:poly.use_smooth=True
 return o
def sphere(n,x,y,z,r,m,scale=(1,1,1),parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r,location=(x,y,z));o=bpy.context.object;o.name=n;o.scale=scale;return link(o,m,parent)
def cube(n,x,y,z,w,d,h,m,parent=None,bev=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=n;o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);link(o,m,parent)
 if bev:
  b=o.modifiers.new('Rounded toy edges','BEVEL');b.width=bev;b.segments=2;o.modifiers.new('Soft weighted normals','WEIGHTED_NORMAL')
 return o
def torus(n,x,y,z,rad,tube,m,parent=None):
 bpy.ops.mesh.primitive_torus_add(major_radius=rad,minor_radius=tube,major_segments=14,minor_segments=6,location=(x,y,z),rotation=(math.pi/2,0,0));o=bpy.context.object;o.name=n;return link(o,m,parent)
skin=mat('warm skin',(.84,.47,.25));skin2=mat('warm umber',(.62,.32,.16));hair=mat('dark chocolate hair',(.12,.075,.045));eye=mat('graphite eyes',(.035,.055,.065));white=mat('ivory highlight',(.98,.93,.78));rose=mat('rose cheek tint',(.96,.32,.25));mouth=mat('smile',(.39,.13,.10));denim=mat('blue jeans',(.09,.23,.46));shoe=mat('caramel trainers',(.31,.15,.09));sole=mat('light shoe soles',(.88,.76,.53));bag=mat('canvas backpack',(.30,.13,.06));gold=mat('gold zipper',(.98,.62,.12));frame=mat('spectacle frames',(.05,.15,.18));navy=mat('navy',(.07,.14,.28))
# A more human (but still friendly/cartoon) silhouette: shoulders, neck,
# slender limbs, distinguishable outfits and hairstyles, and articulated head.
offwhite=mat('offwhite cotton',(.93,.88,.76));coal=mat('dark charcoal trousers',(.08,.10,.13));olive=mat('olive chinos',(.37,.31,.19));sneaker=mat('white canvas sneakers',(.84,.84,.77));brown=mat('deep black brown hair',(.055,.032,.022));hair2=mat('warm auburn',(.22,.10,.045));iris=mat('dark brown iris',(.12,.065,.027));lip=mat('natural lip',(.58,.27,.19));zipper=mat('zipper',(.51,.53,.51));teal=mat('teal school lanyard',(.06,.36,.43));silver=mat('metal jewellery',(.78,.75,.60));book=mat('notebook green',(.13,.38,.30))
def avatar(name,shirtc,style,sk=skin):
 clear();shirt=mat(name+' outfit',shirtc);root=group('AvatarRoot');body=group('BodyBob',parent=root);head=group('HeadRig',(0,0,1.29),body)
 # Human proportions and garment shape, without losing the toy-like charm.
 pants=coal if style in ['faculty','clerk'] else olive if style=='sport' else denim
 hairm=brown if style in ['friend','clerk'] else hair2 if style=='senior' else hair
 sphere('Fitted shirt torso',0,0,.85,.275,shirt,(.94,.59,1.12),body)
 sphere('Shoulder shaping',0,0,1.002,.26,shirt,(1.04,.57,.49),body)
 sphere('Waist',0,0,.66,.24,shirt,(.79,.63,.53),body)
 sphere('Neck',0,0,1.115,.105,sk,(.75,.8,1.18),body)
 # Facial features sit on a real sculpted mesh, not just a colored sphere.
 sphere('Oval head',0,-.016,1.36,.266,sk,(.93,.94,1.13),head)
 sphere('Jaw and chin',0,-.054,1.22,.19,sk,(.92,.88,.66),head)
 sphere('Hair cap',0,.012,1.51,.263,hairm,(1.03,.98,.57),head)
 if style in ['friend','clerk']:
  for side in [-1,1]:sphere('Side hair',side*.202,.015,1.35,.13,hairm,(.58,.91,1.70),head)
  sphere('Low ponytail' if style=='friend' else 'Neat bun',.04,.24,1.30,.142,hairm,(.86,.86,1.45 if style=='friend' else .85),head)
  sphere('Hair tie',.038,.27,1.40,.057,gold,parent=head)
 elif style=='senior':
  for x,y,z in [(-.15,-.04,1.56),(-.04,-.085,1.60),(.08,-.075,1.58),(.18,-.015,1.52)]:sphere('Curly hair shape',x,y,z,.12,hairm,(1,.94,.88),head)
 else:
  for x,y,z in [(-.155,-.083,1.50),(-.065,-.1,1.58),(.065,-.1,1.57),(.17,-.06,1.51)]:sphere('Side swept hair',x,y,z,.112,hairm,(1,.88,.75),head)
 for side in [-1,1]:
  sphere('Ear',side*.244,-.007,1.34,.066,sk,(.75,.66,1.07),head)
  sphere('Eye socket',side*.091,-.24,1.38,.043,white,(1.03,.39,.72),head)
  sphere('Iris',side*.091,-.257,1.38,.030,iris,(.87,.48,1.03),head)
  sphere('Pupil',side*.091,-.272,1.38,.017,eye,(.84,.32,1.1),head)
  sphere('Eye reflection',side*.091-.009,-.280,1.39,.010,white,parent=head)
  brow=cube('Eyebrow',side*.093,-.248,1.445,.077,.022,.021,hairm,head,.006);brow.rotation_euler.y=side*.11
  if style in ['friend','clerk']:sphere('Stud earring',side*.254,-.026,1.291,.019,silver,parent=head)
 sphere('Nose',0,-.266,1.325,.043,sk,(.66,.74,1.0),head)
 sphere('Natural smile',0,-.232,1.257,.046,lip,(1.16,.38,.34),head)
 if style=='senior':sphere('Light beard',0,-.13,1.217,.145,hairm,(.90,.65,.34),head)
 if style in ['faculty','clerk']:
  for side in [-1,1]:torus('Glasses rim',side*.092,-.283,1.38,.052,.009,frame,head)
  cube('Glasses bridge',0,-.287,1.38,.075,.017,.015,frame,head,.005)
  for side in [-1,1]:
   c=cube('Folded shirt collar',side*.072,-.135,1.04,.13,.055,.10,offwhite,body,.009);c.rotation_euler.y=side*.30
  cube('Shirt button placket',0,-.172,.86,.027,.024,.29,offwhite,body,.005)
  for z in [.79,.90,.99]:sphere('Shirt button',0,-.19,z,.013,white,parent=body)
  for side in [-1,1]:
   l=cube('ID lanyard ribbon',side*.053,-.164,.91,.028,.021,.25,teal,body,.003);l.rotation_euler.y=side*.35
  cube('ID badge',0,-.19,.77,.125,.027,.11,offwhite,body,.008);cube('ID stripe',0,-.208,.797,.10,.009,.025,teal,body,.003)
 elif style=='sport':
  sphere('Cricket cap',0,-.005,1.55,.267,shirt,(1.02,.95,.41),head);sphere('Brim',0,-.235,1.50,.19,shirt,(1.18,.85,.18),head)
  cube('Sports jersey panel',0,-.158,.82,.22,.026,.12,offwhite,body,.008)
 else:
  if style=='student':
   cube('Hoodie zipper',0,-.173,.86,.025,.023,.31,zipper,body,.005)
   for side in [-1,1]:cube('Hood drawstring',side*.052,-.165,.99,.018,.022,.17,offwhite,body,.004)
   sphere('Folded hood',0,.105,1.045,.19,shirt,(.97,.55,.65),body)
  else:
   cube('Chest pocket',.125,-.153,.89,.11,.032,.11,shirt,body,.01)
  cube('Backpack',0,.203,.84,.36,.25,.49,bag,body,.055);cube('Backpack pocket',0,.339,.78,.25,.057,.20,shirt,body,.02);cube('Backpack zipper',0,.374,.83,.205,.023,.018,gold,body,.006)
  for side in [-1,1]:cube('Shoulder strap',side*.159,-.155,.83,.043,.044,.42,bag,body,.015)
 # Separate arms with upper arm/sleeve, exposed forearm and articulated legs.
 for side,n in [(-1,'Left'),(1,'Right')]:
  arm=group(n+'Arm',(side*.257,0,1.00),body)
  sleeve=sphere('Upper sleeve',side*.26,0,.896,.112,shirt,(.72,.79,1.31),arm)
  sphere('Forearm',side*.272,-.008,.743,.083,sk,(.74,.78,1.45),arm)
  if style=='student':sphere('Long sleeve',side*.272,0,.751,.087,shirt,(.8,.84,1.42),arm)
  sphere('Palm',side*.274,-.016,.627,.068,sk,(.83,.73,1.06),arm)
  sphere('Thumb',side*.226,-.037,.645,.033,sk,(.75,.85,1.0),arm)
  if style=='clerk' and side==1:torus('Bracelet',side*.272,0,.688,.06,.009,silver,arm)
  leg=group(n+'Leg',(side*.114,0,.626),body)
  sphere('Upper trouser',side*.114,0,.47,.118,pants,(.83,.91,1.63),leg)
  sphere('Tapered trouser',side*.114,0,.255,.096,pants,(.85,.88,1.78),leg)
  cube('Trouser cuff',side*.114,0,.14,.145,.148,.07,pants,leg,.015)
  sphere('Trainer',side*.114,-.043,.085,.118,sneaker if style not in ['faculty','clerk'] else shoe,(.85,1.44,.58),leg);cube('Trainer sole',side*.114,-.04,.036,.185,.28,.042,sole,leg,.012)
  if style not in ['faculty','clerk']:
   for y in [-.09,-.04]:cube('Shoelace',side*.114,y,.14,.102,.017,.012,white,leg,.002)
 if style=='friend':
  cube('Notebook',.31,-.064,.67,.15,.045,.20,book,body,.012);cube('Notebook page block',.31,-.087,.67,.13,.015,.18,offwhite,body,.003)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)
avatar('avatar_student',(.79,.21,.13),'student')
avatar('avatar_friend',(.12,.47,.43),'friend')
avatar('avatar_senior',(.40,.23,.66),'senior',skin2)
avatar('avatar_faculty',(.26,.39,.64),'faculty')
avatar('avatar_clerk',(.31,.56,.32),'clerk',skin2)
avatar('avatar_sport',(.91,.48,.09),'sport')
print('BLENDER AVATARS COMPLETE')
