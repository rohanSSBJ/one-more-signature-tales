"""Procedurally build a fictional Indian college in Blender, then render a game-ready map."""
import bpy, math, os, json, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from random import Random
R=Random(42)
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,rough=.8):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough
    return m
cream=mat('Warm plaster',(.72,.48,.27));light=mat('Cream trim',(.94,.76,.49));terracotta=mat('Terracotta',(.48,.16,.09));roof=mat('Roof shadow',(.26,.08,.05));glass=mat('Blue glass',(.055,.21,.25),.3);wood=mat('Dark teak',(.19,.085,.045));green=mat('Deep green',(.06,.26,.18));leaf1=mat('Neem green',(.19,.38,.13));leaf2=mat('Neem light',(.32,.48,.16));soil=mat('Earth',(.25,.24,.13));grass=mat('Courtyard green',(.35,.43,.22));grass2=mat('Courtyard patch',(.41,.48,.25));pave=mat('Sandstone',(.68,.60,.43));pave2=mat('Sandstone pale',(.81,.72,.53));stone=mat('Wall stone',(.47,.48,.39));steel=mat('Galvanized',(.44,.55,.55),.4);yellow=mat('Yellow',(.86,.56,.1));red=mat('Red',(.65,.15,.1));white=mat('Paper',(.91,.86,.68));navy=mat('Navy',(.07,.12,.15));skin=mat('Skin',(.52,.28,.15))
def material(o,m):o.data.materials.append(m);return o
def cube(name,x,y,z,w,d,h,m,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);material(o,m)
    if bevel:
        b=o.modifiers.new('Soft edges','BEVEL');b.width=bevel;b.segments=2
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def ico(name,x,y,z,r,m,scale=(1,1,1),sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=(x,y,z));o=bpy.context.object;o.name=name;o.scale=scale;return material(o,m)
def cyl(name,x,y,z,r,h,m,verts=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=h,location=(x,y,z));o=bpy.context.object;o.name=name;return material(o,m)
def tree(x,y,s=1):
    cyl('Neem trunk',x,y,.27*s,.055*s,.54*s,wood,8)
    for dx,dy,dz,rr in [(-.12,-.08,.57,.27),(.13,.07,.64,.27),(0,0,.86,.25),(.12,-.16,.72,.22)]:
        ico('Neem canopy',x+dx*s,y+dy*s,dz*s,rr*s,leaf1 if dx<0 else leaf2,(1,1,.9),2)
def bench(x,y):
    for j in [-.27,.27]:cube('Bench leg',x+j,y,.08,.06,.18,.16,steel)
    cube('Bench seat',x,y,.18,.75,.24,.065,wood,.018);cube('Bench back',x,y-.10,.34,.75,.06,.23,wood,.012)
def lamp(x,y):
    cyl('Lamp post',x,y,.47,.027,.94,steel,8);cube('Lamp top',x,y,.94,.15,.15,.07,green,.02);cube('Lamp pane',x,y,.88,.1,.1,.08,white)
def sign(x,y,title='NOTICE'):
    cube('Sign leg',x-.19,y,.37,.046,.055,.72,wood);cube('Sign leg',x+.19,y,.37,.046,.055,.72,wood)
    cube('Notice frame',x,y,.65,.63,.08,.43,wood,.015);cube('Notice board',x,y+.045,.65,.56,.02,.35,light)
    for j in range(4):cube('Circular',x-.18+j*.12,y+.06,.66+(j%2)*.04,.09,.006,.13,white)
def human(x,y,m):
    for dx in [-.045,.045]:cube('Student leg',x+dx,y,.12,.055,.07,.24,navy,.01)
    cube('Student shirt',x,y,.31,.19,.13,.26,m,.025);ico('Student head',x,y,.51,.092,skin,sub=2);ico('Student hair',x,y,.552,.087,navy,(1,1,.6),2);cube('Backpack',x,y-.09,.32,.13,.08,.19,wood,.025)
def building(name,x,y,w=1.36,d=1.3,h=1.0,wall=cream,awning=False):
    cube(name+' foundation',x,y,.045,w+.17,d+.17,.09,stone,.02)
    cube(name+' walls',x,y,h/2+.09,w,d,h,wall,.018)
    # two visible facades (front +y, side +x)
    for side in ('front','side'):
        for u in [-.38,0,.38]:
            if side=='front' and u==0:continue
            if side=='front':
                X,Y=x+u,y+d/2+.013
                cube('Window surround',X,Y,.57,.27,.055,.42,light,.015)
                cube('Window glass',X,Y+.033,.57,.21,.02,.35,glass,.006)
                cube('Mullion',X,Y+.049,.57,.022,.012,.35,light)
                cube('Sill',X,Y+.055,.39,.31,.13,.04,light)
            else:
                X,Y=x+w/2+.013,y+u
                cube('Window surround',X,Y,.57,.055,.27,.42,light,.015)
                cube('Window glass',X+.033,Y,.57,.02,.21,.35,glass,.006)
                cube('Mullion',X+.049,Y,.57,.012,.022,.35,light)
    cube('Main doorway',x,y+d/2+.018,.34,.32,.05,.60,wood,.012)
    cube('Door lintel',x,y+d/2+.05,.66,.40,.14,.08,light,.006)
    cube('Door step',x,y+d/2+.1,.045,.49,.32,.09,stone,.018)
    for xx in [-w/2+.065,w/2-.065]:
        cube('Facade trim column',x+xx,y+d/2+.038,h/2+.09,.10,.10,h,light,.01)
    cube('Cornice',x,y,h+.105,w+.12,d+.12,.09,light,.012)
    cube('Flat roof',x,y,h+.185,w+.17,d+.17,.1,terracotta,.018)
    for j in [-1,1]:
        cube('Roof parapet',x+j*(w/2+.045),y,h+.27,.09,d+.18,.13,roof,.01)
        cube('Roof parapet',x,y+j*(d/2+.045),h+.27,w+.18,.09,.13,roof,.01)
    # raised rooftop water tank and AC unit
    if name in ['HOD','Faculty','Accounts']:
        cyl('Roof tank',x-.30,y-.28,h+.37,.15,.34,navy,12)
        cube('AC',x+.45,y-.28,h+.30,.21,.22,.16,steel,.02)
    if awning:
        for i in range(8):
            cube('Awning stripe',x-.57+i*.16,y+d/2+.25,.77,.16,.54,.035,red if i%2 else white)
        for a in [-.55,.55]:cyl('Awning post',x+a,y+d/2+.48,.39,.025,.78,steel,8)
    cube('Office sign',x,y+d/2+.035,.84,.58,.03,.11,green,.01)
# Base and courtyard
cube('Raised campus base',4.7,4.7,-.15,10.5,10.5,.30,soil,.08)
cube('Lawn',4.7,4.7,.008,10.3,10.3,.025,grass,.02)
for x in range(10):
  for y in range(10):
    ispath=x in [1,4,6] or y in [4,5,8]
    cube('Paving' if ispath else 'Grass tile',x,y,.035,.985,.985,.035,pave if ispath and (x+y)%2 else pave2 if ispath else grass2 if (x+y)%2 else grass)
cube('Central plaza',4.5,4.5,.068,2.3,2.3,.06,pave,.018)
for x in range(4):
  for y in range(4):
    cube('Plaza paver',3.65+x*.55,3.65+y*.55,.106,.515,.515,.025,pave2,.006)
# Offices
places={'gate':(1,5),'faculty':(2,1),'hod':(7,1),'accounts':(8,5),'coordinator':(5,2),'copy':(1,8),'friends':(3,6),'senior':(6,8),'notice':(4,4),'registrar':(9,8),'canteen':(7,4)}
heights={'faculty':1.0,'hod':1.4,'accounts':1.05,'coordinator':.93,'copy':.72,'registrar':.95,'canteen':.66}
for name in heights:
    x,y=places[name];building(name.title(),x,y,h=heights[name],wall=light if name=='coordinator' else stone if name in ['accounts','registrar'] else cream,awning=name in ['copy','canteen'])
# Entrance, courtyard walls and students
for x in [.48,1.52]:cube('Gate pillar',x,4.99,.57,.20,.22,1.14,light,.02)
cube('Campus gate board',1,4.99,1.12,1.25,.18,.2,green,.015)
for x,y in [(.4,.4),(3.6,.4),(9.3,.4),(9.5,3.0),(.45,3.1),(.45,6.6),(2.5,9.3),(4.4,9.4),(9.3,9.4),(8.6,6.6),(5.4,6.4),(2.2,4.2)]:tree(x,y,R.uniform(.78,1.03))
for x,y in [(2.1,5.3),(5.9,5.2),(4.0,8.1),(8.9,3.6)]:lamp(x,y)
for x,y in [(3,6.25),(6,8.28),(3.2,3.35)]:bench(x,y)
for x,y,m in [(2.75,6,green),(3.2,6,yellow),(5.85,8,red),(6.18,8,glass),(7.4,3.2,navy)]:human(x,y,m)
sign(4,4)
# planter and fountain
cyl('Planter',4.8,5.0,.14,.34,.20,terracotta,12);cyl('Planter soil',4.8,5.0,.25,.31,.04,soil,12);ico('Bougainvillea',4.8,5.0,.43,.26,leaf1,sub=2)
# studio
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.world.color=(.18,.18,.17)
bpy.ops.object.light_add(type='AREA',location=(2,-3,13));l=bpy.context.object;l.name='Soft morning sunlight';l.data.energy=2400;l.data.shape='DISK';l.data.size=8;l.rotation_euler=(0,0,0)
l.rotation_euler=(Vector((4.7,4.7,0))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='SUN',location=(8,3,10));l=bpy.context.object;l.name='Sun';l.data.energy=1.8;l.rotation_euler=(math.radians(28),math.radians(-26),math.radians(-45))
bpy.ops.object.camera_add(location=(17,17,16));cam=bpy.context.object;cam.name='Isometric gameplay camera';cam.rotation_euler=(Vector((4.7,4.7,.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=16.2;scene.camera=cam
scene.render.resolution_x=1400;scene.render.resolution_y=910;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
bpy.context.view_layer.update()
def pt(x,y,z=0):
    v=world_to_camera_view(scene,cam,Vector((x,y,z)));return [round(v.x*1000,3),round((1-v.y)*650,3)]
data={'origin':pt(0,0),'x':pt(1,0),'y':pt(0,1),'z':pt(0,0,1),'markers':{k:pt(x,y,heights.get(k,.75)+.35 if k in heights else .85) for k,(x,y) in places.items()}}
with open(os.path.join(out,'projection.json'),'w') as f:json.dump(data,f)
# Portable editable Blender asset
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root,'art','campus.blend'))
scene.render.filepath=os.path.join(out,'campus.png')
bpy.ops.render.render(write_still=True)
print('CAMPUS_RENDER_COMPLETE')
