"""Three distinct Blender-modeled low-poly trees, with natural faceted canopy.
Single convex crowns avoid depth artifacts in the software renderer."""
import bpy, math, os, random, shutil
from mathutils import Vector
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'));out=os.path.join(root,'dist','assets')
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def m(name,c):
 v=bpy.data.materials.new(name);v.diffuse_color=(*c,1);v.use_nodes=True;v.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);return v
bark=m('warm trunk',(.24,.12,.047));darkbark=m('trunk shadow',(.15,.075,.032))
greens=[m('leaf tone '+str(i),c) for i,c in enumerate([(.13,.40,.045),(.22,.57,.065),(.35,.65,.07),(.24,.50,.044),(.42,.69,.10)])]
def tree(name,seed,height,sx,sy,sz):
 random.seed(seed);clear()
 bpy.ops.mesh.primitive_cone_add(vertices=7,radius1=.126,radius2=.064,depth=.9,location=(0,0,.45));o=bpy.context.object;o.name='Tapering tree trunk';o.data.materials.append(bark);o.data.materials.append(darkbark)
 for i,p in enumerate(o.data.polygons):p.material_index=i%4==0
 # Single faceted organic crown, with carefully varied vertex scale.
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(0,0,height))
 o=bpy.context.object;o.name='Faceted tree canopy'
 for v in o.data.vertices:
  f=1+random.uniform(-.07,.07);v.co.x*=sx*f;v.co.y*=sy*f;v.co.z*=sz*f
 for g in greens:o.data.materials.append(g)
 for p in o.data.polygons:
  p.material_index=random.choices([0,1,2,3,4],[12,36,30,18,4])[0]
 # the lower crown meets its trunk, without a group of intersecting leaf spheres.
 bpy.ops.object.select_all(action='SELECT');p=os.path.join(out,name+'.glb')
 bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_apply=True)
 shutil.copyfile(p,os.path.join(out,'soft',name+'.glb'))
tree('tree',81,1.04,.52,.53,.60)
tree('tree_tall',42,1.12,.39,.42,.77)
tree('tree_round',17,.99,.64,.59,.49)
print('Campus trees complete')
