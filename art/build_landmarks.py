"""Extra signature landmarks: academic halls, library, hostel, garden furniture."""
import bpy, os, math
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
out=os.path.join(root,'dist','assets')
src=open(os.path.join(root,'art','build_campus.py')).read().split('# Base and courtyard')[0]
exec(compile(src,'build_campus.py','exec'),globals())
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def col(m,c):
    m.diffuse_color=(*c,1);m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True)
col(cream,(.86,.55,.28));col(light,(.98,.79,.44));col(glass,(.055,.29,.47));col(wood,(.26,.12,.06));col(terracotta,(.65,.19,.10))
def window(x,y,z,w=.28,h=.32):
    cube('Cream window frame',x,y,z,w+.06,.05,h+.06,light,.008)
    cube('Window pane',x,y+.035,z,w,.025,h,glass,.004)
    cube('Cross mullion',x,y+.053,z,.018,.013,h,light)
    cube('Window ledge',x,y+.041,z-h/2-.03,w+.13,.14,.04,light)
def hall(name,w,d,floors,tone,roofcol,center=True):
    clear();col(cream,tone);col(terracotta,roofcol);h=floors*.60
    cube('Foundation',0,0,.06,w+.25,d+.28,.12,stone,.04)
    cube('Warm campus facade',0,0,h/2+.12,w,d,h,cream,.025)
    for floor in range(floors):
        zz=.47+floor*.60
        for xx in [i*.40 for i in range(-int((w-.35)/.8),int((w-.35)/.8)+1)]:
            if floor==0 and abs(xx)<.25:continue
            window(xx,d/2+.016,zz)
        if floor>0:cube('Balcony cornice',0,0,.12+floor*.60,w+.11,d+.11,.06,light,.01)
    for xx in [-w/2+.10,w/2-.10]:cube('Stone columns',xx,d/2+.07,h/2+.12,.13,.13,h,light,.02)
    # Entrance arch and portico
    cube('Entry door',0,d/2+.038,.38,.48,.06,.63,wood,.01)
    cube('Portico canopy',0,d/2+.24,.79,.87,.56,.12,terracotta,.018)
    for xx in [-.34,.34]:cyl('Portico pillar',xx,d/2+.46,.41,.06,.73,light,10)
    for i in range(3):cube('Entrance step',0,d/2+.48-i*.08,.035+i*.04,.9-i*.1,.45-i*.07,.07+i*.08,stone,.012)
    cube('Roof edging',0,0,h+.16,w+.16,d+.17,.08,light,.015)
    cube('Roof cap',0,0,h+.25,w+.10,d+.10,.14,terracotta,.026)
    # parapet and small turret
    for side in [-1,1]:
        cube('Roof parapet',side*w/2,0,h+.35,.09,d+.12,.18,terracotta,.015)
        cube('Roof parapet',0,side*d/2,h+.35,w+.12,.09,.18,terracotta,.015)
    if center:
        cube('Clock turret',0,-.15,h+.51,.55,.50,.45,light,.02)
        cyl('Clock turret roof',0,-.15,h+.78,.33,.10,terracotta,12)
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.16,depth=.03,location=(0,.111,h+.54),rotation=(math.pi/2,0,0));material(bpy.context.object,white)
        cube('Clock hand',0,.14,h+.58,.022,.02,.10,wood);cube('Clock hand',.04,.14,h+.54,.08,.02,.018,wood)
    cube('Office sign',0,d/2+.095,.99,.76,.04,.15,green,.01)
    export(name)
hall('faculty',2.0,1.5,2,(.90,.61,.34),(.67,.21,.12))
hall('hod',1.9,1.5,2,(.92,.72,.44),(.36,.24,.55))
hall('registrar',2.0,1.6,2,(.78,.67,.45),(.15,.36,.66))
hall('library',2.6,1.55,2,(.76,.66,.38),(.18,.48,.40))
hall('hostel',2.5,1.5,3,(.95,.68,.43),(.62,.22,.12),False)
clear()
# bike rack with three colorful bicycles, stylized
for ix,c in enumerate([red,glass,yellow]):
    x=(ix-1)*.58
    for dy in [-.29,.29]:
        bpy.ops.mesh.primitive_torus_add(major_radius=.17,minor_radius=.026,major_segments=12,minor_segments=6,location=(x,dy,.18),rotation=(0,math.pi/2,0));material(bpy.context.object,navy)
    cube('Bike frame',x,0,.30,.04,.58,.05,c,.012);cube('Bike seat',x,-.15,.46,.14,.13,.05,wood,.015);cyl('Handlepost',x,.29,.39,.032,.26,steel,8);cube('Handlebar',x,.29,.52,.26,.035,.035,steel,.01)
export('bikes')
clear()
cube('Flagstone planter',0,0,.14,.65,.65,.28,terracotta,.06);cube('Soil',0,0,.285,.52,.52,.035,soil,.02)
for i,(x,y) in enumerate([(-.16,.1),(.13,.13),(.05,-.15),(-.1,-.1)]):
    ico('Flower shrub',x,y,.46,.18,leaf1,(1,1,.9),2);ico('Flower',x,y,.59,.075,[yellow,red,white,red][i],sub=1)
export('planter')
print('COLLEGE LANDMARKS COMPLETE')
