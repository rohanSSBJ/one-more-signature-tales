"""Detailed original stylized college buildings for the immersive 3D village."""
import bpy, os, math
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
src=open(os.path.join(root,'art','build_campus.py')).read().split('# Base and courtyard')[0]
exec(compile(src,'build_campus.py','exec'),globals())
soft=bool(os.environ.get('SIG_SOFT_ARCH'))
if soft:
 out=os.environ.get('SIG_SOFT_OUT',os.path.join(root,'dist','assets','soft'));os.makedirs(out,exist_ok=True)
 # Fast exact boxes, no bevel decimation artifacts in the software renderer.
 def cube(name,x,y,z,w,d,h,m,bevel=0):
  a,b,c=w/2,d/2,h/2
  verts=[(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
  faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location=(x,y,z);material(o,m);return o

def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def color(m,c):
 m.diffuse_color=(*c,1);m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
plaster=mat('sand plaster',(.80,.56,.31));trim=mat('cream concrete',(.96,.83,.57));brick=mat('warm brick',(.58,.22,.12));dark=mat('dark window recess',(.08,.18,.23));windowglass=mat('blue gray glass',(.09,.36,.45),.28);shutter=mat('timber',(.24,.12,.07));rail=mat('charcoal rail',(.18,.24,.22));tileRoof=mat('terracotta roof',(.60,.18,.10));roofTrim=mat('roof edge',(.31,.11,.065));paving=mat('stone paving',(.51,.53,.47));signMat=mat('campus sign',(.09,.36,.25));letter=mat('cream letters',(.98,.91,.70));plantMat=mat('garden leaf',(.18,.40,.15));tankMat=mat('water tank',(.09,.13,.14));solar=mat('solar cells',(.055,.16,.27),.35)
def export(name):
 if soft:
  meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];bpy.ops.object.select_all(action='DESELECT')
  for o in meshes:o.select_set(True)
  bpy.context.view_layer.objects.active=meshes[0];bpy.ops.object.join();joined=bpy.context.object;joined.name=name+' low-poly batched'
 bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)
def letter_board(name,x,y,z,w,side=-1):
 cube('Painted sign',x,y,z,w,.06,.21,signMat,.012)
 bpy.ops.object.text_add(location=(x,y+side*.041,z),rotation=(math.pi/2 if side<0 else -math.pi/2,0,0))
 o=bpy.context.object;o.name='Lettered campus sign';o.data.body=name;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=min(.13,w/(max(len(name),5)*.63));o.data.extrude=.002;o.data.materials.append(letter)
 if side>0:o.rotation_euler.z=math.pi
 bpy.ops.object.convert(target='MESH')
def frontwindow(x,y,z,w=.34,h=.44,side=-1):
 cube('Deep window frame',x,y,z,w+.085,.08,h+.08,trim,.01)
 cube('Window recess',x,y+side*.053,z,w,.025,h,dark)
 cube('Window glass',x,y+side*.071,z,w-.055,.018,h-.055,windowglass)
 for dx in [-w/6,w/6]:cube('Vertical window frame',x+dx,y+side*.085,z,.021,.02,h-.03,trim)
 cube('Horizontal window frame',x,y+side*.087,z,w-.03,.02,.021,trim)
 cube('Window awning',x,y+side*.10,z+h/2+.045,w+.14,.20,.045,trim,.006)
 cube('Concrete sill',x,y+side*.085,z-h/2-.04,w+.13,.15,.055,trim,.006)
def sidewindow(x,y,z,w=.34,h=.44,side=1):
 cube('Side recessed frame',x,y,z,.08,w+.08,h+.08,trim,.01)
 cube('Side window',x+side*.055,y,z,.025,w,h,dark)
 cube('Side window glass',x+side*.072,y,z,.02,w-.055,h-.055,windowglass)
 for dy in [-w/6,w/6]:cube('Mullion',x+side*.085,y+dy,z,.018,.019,h,trim)
 cube('Window hood',x+side*.095,y,z+h/2+.045,.18,w+.13,.045,trim,.004)
def roof(w,d,z,gabled=False):
 cube('Roof cornice',0,0,z+.015,w+.24,d+.24,.10,trim,.012)
 if gabled:
  # Roof with double-pitched tile edges and ridge.
  v=[(-w/2-.17,-d/2-.17,z+.10),(w/2+.17,-d/2-.17,z+.10),(w/2+.17,d/2+.17,z+.10),(-w/2-.17,d/2+.17,z+.10),(-w/2-.17,0,z+.55),(w/2+.17,0,z+.55)]
  faces=[(0,1,5,4),(3,4,5,2),(0,4,3),(1,2,5),(0,3,2,1)];mesh=bpy.data.meshes.new('Terracotta pitched roof');mesh.from_pydata(v,[],faces);mesh.update();obj=bpy.data.objects.new('Pitched tile roof',mesh);bpy.context.collection.objects.link(obj);material(obj,tileRoof);b=obj.modifiers.new('Roof bevel','BEVEL');b.width=.0 if soft else .025;b.segments=1 if soft else 2
  # Individual clay ridge caps and eave beams.
  cyl('Roof ridge',0,0,z+.55,.045,w+.36,roofTrim,10).rotation_euler.y=math.pi/2
  for side in [-1,1]:cube('Roof fascia',0,side*(d/2+.18),z+.10,w+.36,.10,.08,roofTrim,.01)
 else:
  cube('Flat terrace',0,0,z+.14,w+.14,d+.14,.14,tileRoof,.015)
  for side in [-1,1]:
   cube('Terrace parapet',side*(w/2+.045),0,z+.28,.10,d+.16,.18,trim,.012)
   cube('Terrace parapet',0,side*(d/2+.045),z+.28,w+.16,.10,.18,trim,.012)
  cyl('Rooftop water tank',-w*.28,d*.20,z+.42,.16,.36,tankMat,14)
  cube('Solar panel rack',w*.25,-d*.16,z+.29,.55,.42,.055,solar,.015)
  for r in range(3):cube('Solar panel grid',w*.25-.19+r*.19,-d*.16,z+.324,.012,.40,.012,trim)
def building(name,label,w,d,floors,palette,roofcolor,gabled=False,balconies=False,awning=False,large=False):
 clear();color(plaster,palette);color(tileRoof,roofcolor);color(signMat,(roofcolor[0]*.48+.06,roofcolor[1]*.55+.12,roofcolor[2]*.55+.10))
 h=floors*.88
 cube('Stone plinth',0,0,.055,w+.20,d+.23,.11,paving,.035)
 cube('Campus building shell',0,0,h/2+.11,w,d,h,plaster,.025)
 # windows on all facades, not just the hidden side.
 count=max(2,int(w/.49));xs=[(i-(count-1)/2)*(w-.47)/(count-1) for i in range(count)]
 scount=max(2,int(d/.52));ys=[(i-(scount-1)/2)*(d-.48)/(scount-1) for i in range(scount)]
 for floor in range(floors):
  z=.57+floor*.88
  for side in [-1,1]:
   for x in xs:
    if floor==0 and abs(x)<.32 and side==-1:continue
    frontwindow(x,side*(d/2+.008),z,w=.30 if w<2 else .34,h=.43,side=side)
   for y in ys:sidewindow(side*(w/2+.008),y,z,w=.30,h=.43,side=side)
   if floor>0 and balconies:
    cube('Continuous balcony',0,-d/2-.13,.18+floor*.88,w+.03,.34,.08,trim,.018)
    for j in range(count*2+1):
     x=-w/2+.06+j*(w-.12)/(count*2);cube('Balcony baluster',x,-d/2-.29,.37+floor*.88,.022,.024,.31,rail)
    cube('Balcony rail',0,-d/2-.29,.54+floor*.88,w-.05,.045,.045,rail,.005)
  if floor>0:cube('Stone floor belt',0,0,.12+floor*.88,w+.10,d+.10,.075,trim,.01)
 for xx in [-w/2+.06,w/2-.06]:
  for yy in [-d/2-.035,d/2+.035]:cube('Corner pilaster',xx,yy,h/2+.11,.13,.13,h,trim,.01)
 # Entry is on the camera-facing facade, with real stairs and veranda.
 cube('Recessed entrance',0,-d/2-.028,.48,.53,.06,.75,shutter,.022)
 cube('Glass door',0,-d/2-.066,.50,.43,.024,.62,windowglass,.015)
 cube('Door center rail',0,-d/2-.084,.49,.024,.018,.66,trim);cube('Brass handle',.105,-d/2-.10,.47,.023,.018,.095,letter)
 cube('Covered entrance lintel',0,-d/2-.07,.94,.70,.15,.12,trim,.02)
 for j in range(3):cube('Entrada steps',0,-d/2-.34+j*.08,.045+j*.035,.92-j*.09,.45-j*.08,.08+j*.067,paving,.015)
 if awning:
  for i in range(10):cube('Striped cloth canopy',-w*.47+i*w*.094,-d/2-.30,.94,w*.094,.62,.04,brick if i%2 else trim,.008)
  for xx in [-w*.43,w*.43]:cyl('Awning pillar',xx,-d/2-.55,.48,.026,.91,rail,8)
 else:
  cube('Veranda canopy',0,-d/2-.29,.99,.95,.61,.105,tileRoof,.022)
  for xx in [-.39,.39]:cyl('Veranda column',xx,-d/2-.53,.51,.061,.95,trim,10)
 letter_board(label,0,-d/2-.09,1.15,min(w-.28,1.55))
 # Rear sign/AC/concrete service window.
 for xx in [-w*.33,w*.33]:cube('AC condenser',xx,d/2+.12,.78,.19,.22,.17,steel,.014)
 roof(w,d,h+.11,gabled)
 if large:
  cube('Clock tower',0,d*.12,h+.53,.49,.46,.52,trim,.03)
  cyl('Clock tower cap',0,d*.12,h+.84,.30,.13,tileRoof,12)
  bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.155,depth=.032,location=(0,d*.12-.25,h+.54),rotation=(math.pi/2,0,0));material(bpy.context.object,letter)
  cube('Clock hand',0,d*.12-.28,h+.59,.027,.02,.10,dark);cube('Clock hand',.04,d*.12-.28,h+.54,.08,.02,.018,dark)
 export(name)
building('faculty','ACADEMIC',2.12,1.60,2,(.84,.59,.35),(.62,.18,.11),large=True)
building('hod','HOD OFFICE',1.90,1.49,2,(.89,.70,.47),(.38,.24,.48),large=True)
building('coordinator','COORDINATOR',1.65,1.43,1,(.91,.71,.41),(.66,.28,.11),gabled=True)
building('accounts','ACCOUNTS',1.72,1.48,1,(.72,.79,.52),(.16,.43,.32),gabled=True)
building('registrar','ADMIN BLOCK',2.12,1.57,2,(.83,.68,.48),(.19,.35,.61),large=True)
building('library','CENTRAL LIBRARY',2.56,1.64,2,(.76,.68,.42),(.15,.44,.40),large=True)
building('hostel','STUDENT HOSTEL',2.40,1.54,3,(.92,.65,.38),(.62,.21,.11),balconies=True)
building('copy','XEROX',1.48,1.34,1,(.88,.68,.42),(.14,.41,.68),gabled=True,awning=True)
building('canteen','CANTEEN',1.68,1.38,1,(.94,.76,.46),(.72,.23,.17),gabled=True,awning=True)
# Campus gateway with stone piers, brass college sign and wide arch.
clear()
for side in [-1,1]:
 x=side*.72;cube('Stone gate pier',x,0,.70,.33,.36,1.40,brick,.04);cube('Cornice',x,0,1.40,.44,.45,.12,trim,.018);cube('Pier cap',x,0,1.52,.39,.40,.12,plaster,.018)
cube('Gate beam',0,0,1.48,1.73,.25,.28,trim,.028);letter_board('COLLEGE',0,-.16,1.49,1.45)
export('gate')
print('DETAILED CAMPUS ARCHITECTURE COMPLETE')
