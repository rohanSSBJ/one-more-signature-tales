"""Blender GLB prefab generator for the live cartoon campus."""
import bpy, os, math
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
os.makedirs(out,exist_ok=True)
# Define all geometry functions and materials from the original procedural campus.
src=open(os.path.join(root,'art','build_campus.py')).read().split('# Base and courtyard')[0]
exec(compile(src,'build_campus.py','exec'),globals())
def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
def color(m,c):
    m.diffuse_color=(*c,1);m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
color(cream,(.95,.68,.30));color(light,(1,.86,.52));color(terracotta,(.77,.18,.10));color(roof,(.42,.075,.035));color(leaf1,(.12,.54,.13));color(leaf2,(.31,.72,.15));color(wood,(.30,.12,.05));color(glass,(.04,.34,.52))
def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)
def pitched(x,y,w,d,z,h,m):
    # Cute roof: a broad overhanging gable, with ridge along the x axis.
    v=[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z),(x-w/2,y,z+h),(x+w/2,y,z+h)]
    faces=[(0,1,5,4),(3,4,5,2),(0,4,3),(1,2,5),(0,3,2,1)]
    mesh=bpy.data.meshes.new('Cartoon roof');mesh.from_pydata(v,[],faces);mesh.update();o=bpy.data.objects.new('Cartoon roof',mesh);bpy.context.collection.objects.link(o);material(o,m)
    b=o.modifiers.new('Soft ridge','BEVEL');b.width=.025;b.segments=2
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
def office(name,wallc,roofc,h,awning=False,gable=True):
    clear();color(cream,wallc);color(terracotta,roofc);color(roof,tuple(c*.55 for c in roofc));building(name,0,0,w=1.45,d=1.36,h=h,wall=cream,awning=awning)
    if gable:
        pitched(0,0,1.75,1.65,h+.24,.33,terracotta)
    # two steps and cartoon door trim
    cube('Front plinth',0,.84,.045,.64,.37,.09,stone,.04)
    cube('Door hood',0,.76,.76,.48,.24,.12,light,.03)
    export(name)
office('faculty',(.96,.64,.25),(.77,.18,.09),.91)
office('hod',(.88,.71,.39),(.52,.16,.62),1.22)
office('accounts',(.79,.86,.59),(.12,.50,.31),.94)
office('coordinator',(.94,.73,.40),(.84,.32,.07),.88)
office('copy',(.91,.62,.35),(.08,.47,.7),.62,True)
office('registrar',(.89,.76,.48),(.25,.32,.73),1.06)
office('canteen',(.96,.83,.44),(.72,.19,.10),.64,True)
clear();tree(0,0,1.2);export('tree')
clear();bench(0,0);export('bench')
clear();sign(0,0);export('notice')
clear();lamp(0,0);export('lamp')
clear()
for x in [-.68,.68]:cube('Gate pillar',x,0,.64,.23,.26,1.28,light,.024)
cube('Gate board',0,0,1.25,1.6,.22,.25,green,.03);export('gate')
clear();cyl('Plinth',0,0,.09,.62,.18,stone,24);cyl('Bowl',0,0,.26,.54,.28,light,24);cyl('Water',0,0,.43,.46,.03,glass,24);cyl('Fountain nozzle',0,0,.51,.075,.2,stone,12);export('fountain')
print('ALL PREFABS READY')
