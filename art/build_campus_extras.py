"""Original campus life props and additional landmarks, modeled in Blender."""
import bpy,math,os,shutil
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
src=open(os.path.join(root,'art','build_campus.py')).read().split('# Base and courtyard')[0];exec(compile(src,'build_campus.py','exec'),globals())
def clear():bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def cube(name,x,y,z,w,d,h,m,bevel=0):
 a,b,c=w/2,d/2,h/2
 verts=[(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
 faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location=(x,y,z);material(o,m);return o
concrete=mat('warm concrete',(.71,.73,.64));cream=mat('ivory paint',(.96,.90,.72));graphite=mat('graphite',(.14,.20,.18));teal=mat('blue teal',(.08,.47,.48));purple=mat('student union violet',(.48,.22,.57));gold=mat('saffron',(.90,.56,.12));glass2=mat('window glass',(.07,.29,.38),.25);white2=mat('sign letters',(.98,.94,.74));navy2=mat('wheel rubber',(.07,.085,.095));terracotta=mat('roof tile',(.62,.21,.10));green2=mat('green bin',(.12,.51,.24))
def export(name):
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];bpy.ops.object.select_all(action='DESELECT')
 for o in meshes:o.select_set(True)
 bpy.context.view_layer.objects.active=meshes[0];bpy.ops.object.join();bpy.context.object.name=name
 p=os.path.join(out,name+'.glb');bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_apply=True);shutil.copyfile(p,os.path.join(out,'soft',name+'.glb'))
def signtext(txt,x,y,z,w,m):
 cube('Color sign board',x,y,z,w,.085,.25,m)
 bpy.ops.object.text_add(location=(x,y-.053,z),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.body=txt;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=min(.17,w/max(6,len(txt)*.67));o.data.extrude=.003;o.data.materials.append(white2);bpy.ops.object.convert(target='MESH')
def window(x,y,z,w=.36,h=.45):
 cube('Window frame',x,y,z,w+.07,.07,h+.07,cream);cube('Glazing',x,y-.041,z,w,.025,h,glass2);cube('Mullion',x,y-.055,z,.024,.018,h,cream)
# Lecture theatre: modern stepped glass auditorium
clear();cube('Limestone base',0,0,.065,2.70,1.94,.13,concrete);cube('Lecture hall',0,0,.77,2.5,1.72,1.42,graphite)
for x in [-.8,-.25,.30,.85]:window(x,-.89,.78,.39,.85)
cube('Glass door',0,-.895,.42,.44,.07,.66,glass2)
for x in [-1.18,1.18]:cube('Blue entrance column',x,-.91,.8,.12,.18,1.4,teal)
cube('Angular roof overhang',0,0,1.54,2.75,1.96,.14,concrete)
cube('Raised lecture roof',0,.37,1.80,2.46,1.08,.45,cream)
for x in [-.95,0,.95]:cube('Skylight',x,.35,2.04,.60,.59,.04,glass2)
signtext('LECTURE HALL',0,-.96,1.43,1.95,teal)
for i in range(3):cube('Wide entrance step',0,-1.13+i*.06,.045+i*.03,1.35-i*.1,.35-i*.06,.08+i*.06,concrete)
export('lecture')
# Student union, glass balcony and café awning
clear();cube('Union plinth',0,0,.065,2.19,1.65,.13,concrete);cube('Union building',0,0,.83,2.02,1.49,1.53,cream)
for z in [.53,1.18]:
 for x in [-.68,0,.68]:window(x,-.77,z,.43,.46)
cube('Purple floor band',0,0,.91,2.10,1.58,.075,purple);cube('Union balcony',0,-.86,1.04,2.02,.35,.09,teal)
for i in range(10):cube('Balcony baluster',-.9+i*.2,-1.03,1.18,.035,.035,.24,graphite)
cube('Balcony rail',0,-1.03,1.32,2.02,.06,.05,graphite)
cube('Roof',0,0,1.67,2.22,1.68,.16,concrete);signtext('STUDENT UNION',0,-.84,1.74,1.85,purple)
for side in [-1,1]:cube('Door post',side*.32,-.8,.44,.09,.11,.73,teal)
for i in range(8):cube('Striped awning',-.85+i*.24,-1.03,.86,.24,.52,.045,purple if i%2 else cream)
export('union')
# Sports stands with tiered seating and roof canopy
clear()
for i in range(5):
 cube('Concrete bleacher step',0,i*.22,.09+i*.11,3.75,.25,.16+i*.22,concrete)
 for x in [-1.3,-.65,0,.65,1.3]:cube('Colored seat',x,i*.22-.04,.19+i*.22,.32,.16,.06,teal if i%2 else gold)
for x in [-1.83,1.83]:cube('Stadium roof post',x,.93,1.2,.07,.08,2.35,graphite)
cube('Stadium shade roof',0,.69,2.30,3.97,1.32,.09,cream)
for x in [-1.35,-.45,.45,1.35]:cube('Roof joist',x,.69,2.24,.055,1.32,.055,graphite)
export('bleachers')
# Stage and stepped amphitheatre
clear();cube('Stage base',0,0,.11,2.6,1.75,.22,concrete);cube('Stage platform',0,.25,.27,2.3,1.20,.20,wood)
for i in range(3):cube('Stage step',0,-.63+i*.10,.07+i*.06,1.05,.30,.12+i*.10,cream)
for x in [-1.02,1.02]:
 cube('Speaker cabinet',x,.52,.66,.32,.27,.66,graphite)
 for z in [.52,.81]:cyl('Speaker cone',x,.362,z,.103,.045,navy2,12).rotation_euler.x=math.pi/2
cube('Stage backdrop',0,.79,.75,2.3,.10,.95,teal);export('stage')
# Campus shuttle with wheels and front windscreen
clear();cube('Campus shuttle body',0,0,.58,2.12,.86,.85,cream);cube('Shuttle lower band',0,0,.32,2.15,.89,.27,teal)
cube('Shuttle roof',0,0,1.04,2.18,.92,.13,teal);cube('Windshield',1.077,0,.75,.05,.69,.35,glass2)
for side in [-1,1]:
 for x in [-.67,-.22,.23,.68]:cube('Shuttle side window',x,side*.446,.78,.34,.026,.32,glass2)
 for x in [-.70,.70]:cyl('Rubber wheel',x,side*.44,.25,.23,.13,navy2,14).rotation_euler.x=math.pi/2
for side in [-1,1]:cube('Headlight',1.10,side*.24,.39,.06,.16,.11,gold)
export('shuttle')
# Recycling stations and campus wayfinding boards
clear()
for j,(c,x) in enumerate([(green2,-.32),(teal,0),(gold,.32)]):
 cube('Waste bin',x,0,.25,.27,.32,.49,c);cube('Bin lid',x,-.02,.51,.30,.35,.055,graphite)
 cube('Waste slot',x,-.17,.38,.17,.018,.055,graphite);cube('Recycling symbol',x,-.178,.25,.075,.018,.08,cream)
export('bins')
clear();cyl('Wayfinding post',0,0,.52,.045,1.04,graphite,8)
for i in range(3):
 x=.12 if i%2 else -.12;cube('Wayfinding arrow',x,0,.68+i*.16,.43,.06,.12,teal if i%2 else gold)
export('wayfinding')
print('CAMPUS EXTRAS COMPLETE')
